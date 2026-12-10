import { z } from 'zod';
import { Product } from '../models/Product.js';
import { Review } from '../models/Review.js';
import { ReviewAnalysis } from '../models/ReviewAnalysis.js';
import { Comparison } from '../models/Comparison.js';
import { ChatSession } from '../models/ChatSession.js';
import { AIUsageLog } from '../models/AIUsageLog.js';
import { env } from '../config/env.js';
import { AppError, asyncHandler } from '../utils/errors.js';
import { escapeRegex } from '../utils/sanitize.js';
import {
  analyzeProductReviews,
  generateComparisonReport,
  runShoppingAssistant,
} from '../services/geminiService.js';
import { BILLABLE_AI_STATUSES, reserveMonthlyAiQuota } from '../services/aiQuotaService.js';

export const compareSchema = z.object({
  productIds: z.array(z.string().min(1)).min(2, 'Select at least 2 products').max(4, 'Compare up to 4 products'),
  priorities: z.array(z.string().trim().min(1).max(40)).min(1).max(6).default(['value', 'rating', 'price']),
});

export const assistantChatSchema = z.object({
  sessionId: z.string().optional(),
  message: z.string().trim().min(2, 'Message is required').max(1000),
  budgetMax: z.coerce.number().min(0).optional(),
  preferredCategory: z.string().trim().max(80).optional(),
});

export const analyzeReviewsController = asyncHandler(async (req, res) => {
  const { productId } = req.params;
  const forceRefresh = req.query.refresh === 'true';

  const product = await Product.findById(productId);
  if (!product || !product.isActive) {
    throw new AppError('Product not found', 404, 'PRODUCT_NOT_FOUND');
  }

  const reviews = await Review.find({
    product: product._id,
    moderationStatus: { $ne: 'hidden' },
  })
    .sort({ createdAt: -1 })
    .lean();

  const latestReviewTs = reviews[0]?.updatedAt ? new Date(reviews[0].updatedAt).getTime() : 0;
  const cacheKey = `${product._id.toString()}:${reviews.length}:${latestReviewTs}`;

  if (!forceRefresh) {
    const cacheQuery = {
      product: product._id,
      cacheKey,
      ...(env.geminiApiKey
        ? {
            $or: [
              { providerMode: 'gemini' },
              { createdAt: { $gte: new Date(Date.now() - 60 * 1000) } },
            ],
          }
        : {}),
    };
    const cached = await ReviewAnalysis.findOne(cacheQuery)
      .sort({ createdAt: -1 })
      .lean();
    if (cached) {
      await AIUsageLog.create({
        user: req.user?._id,
        feature: 'review_analyzer',
        model: cached.modelUsed || 'cache',
        status: 'cached',
        latencyMs: 2,
      });

      // Also save a personal reference if logged in user hasn't saved this cacheKey yet
      if (req.user) {
        const userHasIt = await ReviewAnalysis.exists({
          product: product._id,
          user: req.user._id,
          cacheKey,
        });
        if (!userHasIt) {
          const { _id, createdAt, updatedAt, ...copy } = cached;
          await ReviewAnalysis.create({ ...copy, user: req.user._id });
        }
      }

      return res.json({
        success: true,
        data: {
          analysis: cached,
          fromCache: true,
        },
      });
    }
  }

  const quotaReservation = await reserveMonthlyAiQuota({
    user: req.user,
    feature: 'review_analyzer',
  });

  let result;
  try {
    const rawResult = await analyzeProductReviews({
      product,
      reviews,
      userId: req.user?._id,
    });
    const { usageStatus, ...analysisFields } = rawResult;
    if (!BILLABLE_AI_STATUSES.includes(usageStatus)) {
      await quotaReservation.release();
    }
    result = analysisFields;
  } catch (err) {
    await quotaReservation.release();
    throw err;
  }

  const saved = await ReviewAnalysis.create({
    product: product._id,
    user: req.user?._id,
    cacheKey,
    ...result,
    reviewCountAnalyzed: reviews.length,
  });

  res.json({
    success: true,
    data: {
      analysis: saved,
      fromCache: false,
    },
  });
});

export const getProductAnalysisHistory = asyncHandler(async (req, res) => {
  const analyses = await ReviewAnalysis.find({ product: req.params.productId })
    .sort({ createdAt: -1 })
    .limit(10)
    .lean();

  res.json({
    success: true,
    data: { analyses },
  });
});

export const getUserAnalyses = asyncHandler(async (req, res) => {
  const analyses = await ReviewAnalysis.find({ user: req.user._id })
    .populate('product', 'name brand currentPrice currency images averageRating')
    .sort({ createdAt: -1 })
    .limit(25)
    .lean();

  res.json({
    success: true,
    data: { analyses },
  });
});

export const compareProductsController = asyncHandler(async (req, res) => {
  const { productIds, priorities } = req.body;
  const uniqueIds = [...new Set(productIds)];
  if (uniqueIds.length < 2) {
    throw new AppError('Please select at least 2 distinct products to compare', 400, 'INVALID_COMPARISON');
  }

  const products = await Product.find({ _id: { $in: uniqueIds }, isActive: true }).lean();
  if (products.length < 2) {
    throw new AppError('Could not load enough active products to compare', 404, 'PRODUCT_NOT_FOUND');
  }

  // Gather all unique specification keys across selected products
  const specKeysSet = new Set();
  for (const p of products) {
    if (p.specifications) {
      for (const key of Object.keys(p.specifications)) {
        specKeysSet.add(key);
      }
    }
  }

  const quotaReservation = await reserveMonthlyAiQuota({
    user: req.user,
    feature: 'comparison',
  });

  let aiReport;
  try {
    aiReport = await generateComparisonReport({
      products,
      priorities,
      userId: req.user?._id,
    });
    if (!BILLABLE_AI_STATUSES.includes(aiReport.usageStatus)) {
      await quotaReservation.release();
    }
  } catch (err) {
    await quotaReservation.release();
    throw err;
  }

  const { providerMode, modelUsed, usageStatus: _usageStatus, ...reportFields } = aiReport;

  let savedComparison = null;
  if (req.user) {
    savedComparison = await Comparison.create({
      user: req.user._id,
      products: products.map((p) => p._id),
      priorities,
      aiReport: reportFields,
      providerMode,
      modelUsed,
    });
  }

  res.json({
    success: true,
    data: {
      comparisonId: savedComparison?._id || null,
      products,
      specificationKeys: [...specKeysSet],
      priorities,
      aiReport: reportFields,
      providerMode,
      modelUsed,
    },
  });
});

export const getComparisonHistory = asyncHandler(async (req, res) => {
  const comparisons = await Comparison.find({ user: req.user._id })
    .populate('products', 'name brand currentPrice currency images averageRating')
    .sort({ createdAt: -1 })
    .limit(15)
    .lean();

  res.json({
    success: true,
    data: { comparisons },
  });
});

export const listChatSessions = asyncHandler(async (req, res) => {
  const sessions = await ChatSession.find({ user: req.user._id })
    .select('title budgetMax preferredCategory lastActivityAt messages')
    .sort({ lastActivityAt: -1 })
    .limit(20)
    .lean();

  res.json({
    success: true,
    data: {
      sessions: sessions.map((s) => ({
        _id: s._id,
        title: s.title,
        budgetMax: s.budgetMax,
        preferredCategory: s.preferredCategory,
        lastActivityAt: s.lastActivityAt,
        messageCount: s.messages?.length || 0,
      })),
    },
  });
});

export const getChatSession = asyncHandler(async (req, res) => {
  const session = await ChatSession.findOne({
    _id: req.params.id,
    user: req.user._id,
  }).lean();

  if (!session) {
    throw new AppError('Chat session not found', 404, 'SESSION_NOT_FOUND');
  }

  res.json({
    success: true,
    data: { session },
  });
});

export const deleteChatSession = asyncHandler(async (req, res) => {
  const deleted = await ChatSession.findOneAndDelete({
    _id: req.params.id,
    user: req.user._id,
  });

  if (!deleted) {
    throw new AppError('Chat session not found', 404, 'SESSION_NOT_FOUND');
  }

  res.json({
    success: true,
    message: 'Conversation deleted',
  });
});

export const chatWithAssistant = asyncHandler(async (req, res) => {
  const { sessionId, message, budgetMax, preferredCategory } = req.body;

  let session;
  if (sessionId) {
    session = await ChatSession.findOne({ _id: sessionId, user: req.user._id });
    if (!session) {
      throw new AppError('Chat session not found', 404, 'SESSION_NOT_FOUND');
    }
  } else {
    session = new ChatSession({
      user: req.user._id,
      title: message.slice(0, 60),
      budgetMax,
      preferredCategory: preferredCategory || '',
      messages: [],
    });
  }

  if (budgetMax !== undefined) session.budgetMax = budgetMax;
  if (preferredCategory !== undefined) session.preferredCategory = preferredCategory;

  const quotaReservation = await reserveMonthlyAiQuota({
    user: req.user,
    feature: 'assistant',
  });

  let aiResult;
  let catalogById;
  try {
    const catalogFilter = { isActive: true };
    if (session.preferredCategory) {
      catalogFilter.categoryName = { $regex: escapeRegex(session.preferredCategory), $options: 'i' };
    }

    // Extract meaningful search terms so assistant searches across all 500+ products
    const assistantTokens = message
      .toLowerCase()
      .split(/[^a-z0-9]+/)
      .filter((t) => t.length >= 3 && !/^(the|for|and|with|under|below|less|than|max|budget|best|good|great|need|want|find|compare|inr|usd)$/.test(t))
      .slice(0, 5);

    const scopedFilter = { ...catalogFilter };
    if (session.budgetMax && session.budgetMax > 0) {
      scopedFilter.currentPrice = { $lte: session.budgetMax };
    }
    if (assistantTokens.length > 0) {
      const tokenRegex = assistantTokens.map((t) => new RegExp(escapeRegex(t), 'i'));
      scopedFilter.$or = [
        { name: { $in: tokenRegex } },
        { brand: { $in: tokenRegex } },
        { categoryName: { $in: tokenRegex } },
        { tags: { $in: tokenRegex } },
      ];
    }

    let catalog = await Product.find(scopedFilter)
      .sort({ averageRating: -1, reviewCount: -1, currentPrice: 1 })
      .limit(35)
      .lean();

    // Fallback to broader budget/category pool if keyword intersection was narrow
    if (catalog.length < 10) {
      const broadFilter = {
        ...catalogFilter,
        ...(session.budgetMax && session.budgetMax > 0 ? { currentPrice: { $lte: session.budgetMax } } : {}),
        ...(catalog.length > 0 ? { _id: { $nin: catalog.map((p) => p._id) } } : {}),
      };
      let extra = await Product.find(broadFilter)
        .sort({ averageRating: -1, reviewCount: -1, createdAt: -1 })
        .limit(35 - catalog.length)
        .lean();
      if (catalog.length === 0 && extra.length === 0 && session.budgetMax) {
        extra = await Product.find(catalogFilter)
          .sort({ currentPrice: 1, averageRating: -1 })
          .limit(35)
          .lean();
      }
      catalog = [...catalog, ...extra];
    }

    catalogById = new Map(catalog.map((p) => [p._id.toString(), p]));

    const rawAiResult = await runShoppingAssistant({
      message,
      budgetMax: session.budgetMax,
      history: session.messages,
      catalog,
      userId: req.user._id,
    });
    const { usageStatus, ...assistantFields } = rawAiResult;
    if (!BILLABLE_AI_STATUSES.includes(usageStatus)) {
      await quotaReservation.release();
    }
    aiResult = assistantFields;
  } catch (err) {
    await quotaReservation.release();
    throw err;
  }

  const recommendedProducts = (aiResult.recommendedIds || [])
    .map((id) => catalogById.get(id))
    .filter(Boolean)
    .map((p) => ({
      productId: p._id,
      name: p.name,
      brand: p.brand,
      price: p.currentPrice,
      currency: p.currency || 'INR',
      rating: p.averageRating,
      reason: aiResult.recommendationReasons?.[p._id.toString()] || 'Strong catalog match',
    }));

  const alternatives = (aiResult.alternativeIds || [])
    .map((id) => catalogById.get(id))
    .filter(Boolean)
    .map((p) => ({
      productId: p._id,
      name: p.name,
      price: p.currentPrice,
      currency: p.currency || 'INR',
      tradeoff: aiResult.alternativeTradeoffs?.[p._id.toString()] || 'Alternative option to consider',
    }));

  session.messages.push({ role: 'user', content: message });
  session.messages.push({
    role: 'assistant',
    content: aiResult.reply,
    recommendedProducts,
    alternatives,
    providerMode: aiResult.providerMode,
  });
  session.lastActivityAt = new Date();
  await session.save();

  res.json({
    success: true,
    data: {
      session,
      latestMessage: session.messages[session.messages.length - 1],
    },
  });
});
