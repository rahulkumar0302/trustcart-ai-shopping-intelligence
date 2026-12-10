import { GoogleGenAI } from '@google/genai';
import { z } from 'zod';
import { env } from '../config/env.js';
import { logger } from '../config/logger.js';
import { AIUsageLog } from '../models/AIUsageLog.js';
import { formatCurrency } from '../utils/currency.js';

const reviewAnalysisOutputSchema = z.object({
  summary: z.string().min(10),
  sentiment: z.object({
    label: z.enum(['positive', 'mixed', 'negative']),
    score: z.number().min(0).max(100),
    positivePct: z.number().min(0).max(100),
    neutralPct: z.number().min(0).max(100),
    negativePct: z.number().min(0).max(100),
  }),
  pros: z.array(z.string()).max(8),
  cons: z.array(z.string()).max(8),
  commonComplaints: z
    .array(
      z.object({
        topic: z.string(),
        frequency: z.enum(['low', 'medium', 'high']),
        detail: z.string(),
      })
    )
    .max(6),
  suspiciousPatterns: z.object({
    riskLevel: z.enum(['low', 'moderate', 'elevated']),
    indicators: z.array(z.string()).max(6),
    flaggedReviewCount: z.number().int().min(0),
  }),
  buyingVerdict: z.object({
    verdict: z.enum(['Strong Buy', 'Recommended', 'Consider Alternatives', 'Caution Advised']),
    confidence: z.number().min(0).max(100),
    summary: z.string(),
    idealFor: z.array(z.string()).max(5),
    avoidIf: z.array(z.string()).max(5),
  }),
});

const comparisonOutputSchema = z.object({
  executiveSummary: z.string().min(10),
  winnerProductId: z.string(),
  winnerName: z.string(),
  personalizedReasoning: z.string(),
  categoryWinners: z
    .array(
      z.object({
        category: z.string(),
        productName: z.string(),
        reason: z.string(),
      })
    )
    .max(6),
  productBreakdown: z
    .array(
      z.object({
        productId: z.string(),
        name: z.string(),
        pros: z.array(z.string()).max(5),
        cons: z.array(z.string()).max(5),
        bestFor: z.string(),
      })
    )
    .max(4),
  tradeoffs: z.array(z.string()).max(6),
});

const assistantOutputSchema = z.object({
  reply: z.string().min(5),
  recommendedIds: z.array(z.string()).max(4).default([]),
  recommendationReasons: z.record(z.string(), z.string()).default({}),
  alternativeIds: z.array(z.string()).max(3).default([]),
  alternativeTradeoffs: z.record(z.string(), z.string()).default({}),
});

const SUSPICIOUS_DISCLAIMER =
  'Automated pattern indicators highlight statistical or linguistic anomalies only and do not prove that any review is definitively fake.';

async function logAiUsage({ userId, feature, status, latencyMs, errorMessage = '' }) {
  try {
    await AIUsageLog.create({
      user: userId || undefined,
      feature,
      model: env.geminiModel,
      status,
      latencyMs,
      errorMessage: errorMessage.slice(0, 300),
    });
  } catch (err) {
    logger.warn('Failed to write AIUsageLog', { error: err.message });
  }
}

async function callGeminiStructured({ prompt, schema, userId, feature }) {
  const startedAt = Date.now();
  if (!env.geminiApiKey) {
    await logAiUsage({
      userId,
      feature,
      status: 'fallback',
      latencyMs: Date.now() - startedAt,
      errorMessage: 'GEMINI_API_KEY not configured',
    });
    return { ok: false, reason: 'not_configured', usageStatus: 'fallback' };
  }

  const ai = new GoogleGenAI({ apiKey: env.geminiApiKey });
  const maxAttempts = 2;

  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), env.geminiTimeoutMs);

    try {
      const response = await ai.models.generateContent({
        model: env.geminiModel,
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
          temperature: 0.25,
          abortSignal: controller.signal,
        },
      });
      clearTimeout(timer);

      const text = response?.text?.trim();
      if (!text) {
        throw new Error('Empty response from Gemini');
      }

      const cleaned = text.replace(/^```json\s*/i, '').replace(/```$/i, '').trim();
      const parsedJson = JSON.parse(cleaned);
      const validated = schema.parse(parsedJson);

      const latencyMs = Date.now() - startedAt;
      await logAiUsage({ userId, feature, status: 'success', latencyMs });
      return { ok: true, data: validated, latencyMs, usageStatus: 'success' };
    } catch (err) {
      clearTimeout(timer);
      const msg = err?.message || String(err);
      const isTransient503 = /503|UNAVAILABLE|high demand/i.test(msg);

      if (isTransient503 && attempt < maxAttempts) {
        await new Promise((r) => setTimeout(r, 600));
        continue;
      }

      const latencyMs = Date.now() - startedAt;
      let status = 'error';
      if (err?.name === 'AbortError' || /abort|timeout/i.test(msg)) {
        status = 'timeout';
      } else if (/429|quota|resource_exhausted|rate/i.test(msg)) {
        status = 'quota_exceeded';
      }

      logger.warn('Gemini request fell back to deterministic analysis', {
        feature,
        status,
        error: msg,
      });
      await logAiUsage({ userId, feature, status, latencyMs, errorMessage: msg });
      return { ok: false, reason: status, latencyMs, usageStatus: status };
    }
  }
}

function heuristicReviewAnalysis(product, reviews) {
  const total = reviews.length;
  if (total === 0) {
    return {
      summary: `No customer reviews are available yet for ${product.name}. Check specifications and price history before deciding.`,
      sentiment: {
        label: 'mixed',
        score: 50,
        positivePct: 0,
        neutralPct: 100,
        negativePct: 0,
      },
      pros: ['Listed specifications available for inspection'],
      cons: ['No verified customer feedback yet'],
      commonComplaints: [],
      suspiciousPatterns: {
        riskLevel: 'low',
        disclaimer: SUSPICIOUS_DISCLAIMER,
        indicators: [],
        flaggedReviewCount: 0,
      },
      buyingVerdict: {
        verdict: 'Consider Alternatives',
        confidence: 45,
        summary: 'Insufficient review volume to issue a strong confidence verdict.',
        idealFor: ['Early adopters comfortable comparing raw specifications'],
        avoidIf: ['You rely heavily on peer-tested long-term feedback'],
      },
    };
  }

  const posCount = reviews.filter((r) => r.rating >= 4).length;
  const neuCount = reviews.filter((r) => r.rating === 3).length;
  const negCount = reviews.filter((r) => r.rating <= 2).length;

  const positivePct = Math.round((posCount / total) * 100);
  const neutralPct = Math.round((neuCount / total) * 100);
  const negativePct = Math.max(0, 100 - positivePct - neutralPct);

  const avgRating = reviews.reduce((s, r) => s + r.rating, 0) / total;
  const flaggedReviews = reviews.filter(
    (r) => (r.suspiciousScore || 0) >= 60 || r.moderationStatus === 'flagged'
  );
  const verifiedCount = reviews.filter((r) => r.verifiedPurchase).length;

  // Compute sentiment score weighted down slightly if suspicious pattern cluster exists
  const rawScore = Math.round((avgRating / 5) * 100);
  const score = Math.max(15, Math.min(98, rawScore - flaggedReviews.length * 4));

  const label = score >= 72 ? 'positive' : score >= 52 ? 'mixed' : 'negative';

  const positiveReviews = reviews.filter((r) => r.rating >= 4 && (r.suspiciousScore || 0) < 60);
  const negativeReviews = reviews.filter((r) => r.rating <= 3);

  const pros =
    positiveReviews.length > 0
      ? positiveReviews.slice(0, 4).map((r) => r.title)
      : ['Strong overall rating among submitted reviews'];

  const cons =
    negativeReviews.length > 0
      ? negativeReviews.slice(0, 4).map((r) => r.title)
      : ['Limited critical feedback in current review sample'];

  const commonComplaints = negativeReviews.slice(0, 3).map((r) => ({
    topic: r.title.slice(0, 48),
    frequency: negativeReviews.length >= 2 ? 'medium' : 'low',
    detail: r.comment.slice(0, 140),
  }));

  const indicators = [];
  if (flaggedReviews.length > 0) {
    indicators.push(
      `${flaggedReviews.length} review(s) exhibit repetitive promotional phrasing or unverified burst characteristics.`
    );
  }
  if (verifiedCount < total * 0.5) {
    indicators.push('Fewer than 50% of reviews carry verified-purchase status.');
  }

  const riskLevel =
    flaggedReviews.length >= 3 ? 'elevated' : flaggedReviews.length >= 1 ? 'moderate' : 'low';

  let verdict = 'Recommended';
  if (riskLevel === 'elevated' && verifiedCount > 0) {
    const verifiedAvg =
      reviews.filter((r) => r.verifiedPurchase).reduce((s, r) => s + r.rating, 0) / verifiedCount;
    verdict = verifiedAvg < 3.5 ? 'Caution Advised' : 'Consider Alternatives';
  } else if (score >= 82 && riskLevel === 'low') {
    verdict = 'Strong Buy';
  } else if (score < 60) {
    verdict = 'Caution Advised';
  }

  return {
    summary: `Analysis of ${total} customer reviews (${verifiedCount} verified) for ${product.name} shows an average rating of ${avgRating.toFixed(
      1
    )}/5. Verified reviewers highlight ${pros[0]?.toLowerCase() || 'core product strengths'}${
      negativeReviews.length > 0
        ? `, while noting concerns around ${negativeReviews[0].title.toLowerCase()}.`
        : '.'
    }`,
    sentiment: {
      label,
      score,
      positivePct,
      neutralPct,
      negativePct,
    },
    pros,
    cons,
    commonComplaints,
    suspiciousPatterns: {
      riskLevel,
      disclaimer: SUSPICIOUS_DISCLAIMER,
      indicators,
      flaggedReviewCount: flaggedReviews.length,
    },
    buyingVerdict: {
      verdict,
      confidence: Math.min(92, 55 + total * 5),
      summary:
        riskLevel === 'elevated'
          ? 'Elevated review pattern anomalies detected; prioritize verified-purchase feedback before buying.'
          : `Overall ${label} consensus based on ${total} reviews at ${formatCurrency(product.currentPrice, product.currency || 'INR')}.`,
      idealFor: [`Shoppers looking for ${product.brand} ${product.categoryName.toLowerCase()}`],
      avoidIf:
        negativeReviews.length > 0
          ? [`Sensitive to: ${negativeReviews[0].title}`]
          : ['Looking for budget alternatives below this price tier'],
    },
  };
}

export async function analyzeProductReviews({ product, reviews, userId }) {
  const reviewDigest = reviews.map((r, i) => ({
    idx: i + 1,
    rating: r.rating,
    verified: r.verifiedPurchase,
    title: r.title,
    comment: r.comment,
    heuristicScore: r.suspiciousScore || 0,
  }));

  const prompt = `You are a neutral shopping intelligence analyst for TrustCart.
Analyze the following product and its actual customer reviews.
RULES:
- Rely ONLY on the provided product and review text. Never invent specs or reviews.
- NEVER claim any review is definitively fake; describe only observable linguistic or statistical pattern indicators.
- Return valid JSON matching this exact structure:
{
  "summary": "string (2-3 concise sentences)",
  "sentiment": { "label": "positive|mixed|negative", "score": 0-100, "positivePct": 0-100, "neutralPct": 0-100, "negativePct": 0-100 },
  "pros": ["string"],
  "cons": ["string"],
  "commonComplaints": [{ "topic": "string", "frequency": "low|medium|high", "detail": "string" }],
  "suspiciousPatterns": { "riskLevel": "low|moderate|elevated", "indicators": ["string"], "flaggedReviewCount": number },
  "buyingVerdict": { "verdict": "Strong Buy|Recommended|Consider Alternatives|Caution Advised", "confidence": 0-100, "summary": "string", "idealFor": ["string"], "avoidIf": ["string"] }
}

PRODUCT: ${product.name} by ${product.brand} (${formatCurrency(product.currentPrice, product.currency || 'INR')})
REVIEWS: ${JSON.stringify(reviewDigest)}`;

  const aiRes = await callGeminiStructured({
    prompt,
    schema: reviewAnalysisOutputSchema,
    userId,
    feature: 'review_analyzer',
  });

  if (aiRes.ok) {
    return {
      ...aiRes.data,
      suspiciousPatterns: {
        ...aiRes.data.suspiciousPatterns,
        disclaimer: SUSPICIOUS_DISCLAIMER,
      },
      providerMode: 'gemini',
      modelUsed: env.geminiModel,
      latencyMs: aiRes.latencyMs,
      usageStatus: aiRes.usageStatus,
    };
  }

  const fallback = heuristicReviewAnalysis(product, reviews);
  return {
    ...fallback,
    providerMode: 'heuristic_fallback',
    modelUsed: 'heuristic-analyzer-v1',
    latencyMs: aiRes.latencyMs || 5,
    usageStatus: aiRes.usageStatus,
  };
}

function toPlainSpecs(specs) {
  if (!specs) return {};
  if (specs instanceof Map) return Object.fromEntries(specs);
  if (typeof specs === 'object') return specs;
  return {};
}

function heuristicCompareProducts(products, priorities) {
  const scored = products.map((p) => {
    const ratingScore = (p.averageRating || 3.5) * 20;
    const maxPrice = Math.max(...products.map((x) => x.currentPrice), 1);
    const priceScore = ((maxPrice - p.currentPrice) / maxPrice) * 100;
    const discountPct =
      p.originalPrice && p.originalPrice > p.currentPrice
        ? ((p.originalPrice - p.currentPrice) / p.originalPrice) * 100
        : 0;

    let total = ratingScore * 0.45 + priceScore * 0.35 + discountPct * 0.2;
    if (priorities.includes('price') || priorities.includes('budget')) {
      total = priceScore * 0.55 + ratingScore * 0.3 + discountPct * 0.15;
    } else if (priorities.includes('rating') || priorities.includes('quality')) {
      total = ratingScore * 0.65 + priceScore * 0.2 + discountPct * 0.15;
    }
    return { product: p, score: total };
  });

  scored.sort((a, b) => b.score - a.score);
  const winner = scored[0].product;
  const cheapest = [...products].sort((a, b) => a.currentPrice - b.currentPrice)[0];
  const highestRated = [...products].sort((a, b) => b.averageRating - a.averageRating)[0];

  const displayCurrency = products[0]?.currency || 'INR';
  return {
    executiveSummary: `Comparing ${products.map((p) => p.name).join(' vs ')} across pricing (${formatCurrency(cheapest.currentPrice, cheapest.currency || displayCurrency)}–${formatCurrency(Math.max(
      ...products.map((p) => p.currentPrice)
    ), displayCurrency)}), specifications, and ratings. Based on your priorities (${priorities.join(
      ', '
    )}), ${winner.name} ranks #1 overall.`,
    winnerProductId: winner._id.toString(),
    winnerName: winner.name,
    personalizedReasoning: `${winner.name} (${formatCurrency(winner.currentPrice, winner.currency || displayCurrency)}, ${winner.averageRating}/5 rating) offers the strongest alignment with your selected priorities: ${priorities.join(', ')}.`,
    categoryWinners: [
      {
        category: 'Best Price',
        productName: cheapest.name,
        reason: `Lowest current price at ${formatCurrency(cheapest.currentPrice, cheapest.currency || displayCurrency)}.`,
      },
      {
        category: 'Highest Rated',
        productName: highestRated.name,
        reason: `Leads customer satisfaction at ${highestRated.averageRating}/5 across ${highestRated.reviewCount} reviews.`,
      },
    ],
    productBreakdown: products.map((p) => {
      const specs = Object.entries(toPlainSpecs(p.specifications));
      return {
        productId: p._id.toString(),
        name: p.name,
        pros: [
          `Rated ${p.averageRating}/5 (${p.reviewCount} reviews)`,
          ...specs.slice(0, 2).map(([k, v]) => `${k}: ${v}`),
        ],
        cons: [
          p.currentPrice === Math.max(...products.map((x) => x.currentPrice))
            ? 'Highest upfront price in this comparison'
            : 'Check detailed spec tradeoffs vs flagship alternatives',
        ],
        bestFor: p._id.toString() === cheapest._id.toString() ? 'Value-focused buyers' : 'Feature-focused buyers',
      };
    }),
    tradeoffs: [
      `${cheapest.name} saves ${formatCurrency(Math.max(...products.map((p) => p.currentPrice)) - cheapest.currentPrice, displayCurrency)} compared to the priciest option.`,
      `${highestRated.name} holds the highest peer rating (${highestRated.averageRating}/5).`,
    ],
  };
}

export async function generateComparisonReport({ products, priorities, userId }) {
  const payload = products.map((p) => ({
    id: p._id.toString(),
    name: p.name,
    brand: p.brand,
    category: p.categoryName,
    currency: p.currency || 'INR',
    currentPrice: p.currentPrice,
    originalPrice: p.originalPrice,
    lowestRecordedPrice: p.lowestRecordedPrice,
    averageRating: p.averageRating,
    reviewCount: p.reviewCount,
    availabilityStatus: p.availabilityStatus || 'In Stock',
    specifications: toPlainSpecs(p.specifications),
  }));

  const prompt = `You are a TrustCart product comparison specialist.
Compare ONLY the products provided below without inventing specs or prices.
Use each product's listed currency (${products[0]?.currency || 'INR'}) when referencing prices.
USER PRIORITIES: ${priorities.join(', ')}
Return strict JSON matching:
{
  "executiveSummary": "string",
  "winnerProductId": "exact id from input",
  "winnerName": "exact name from input",
  "personalizedReasoning": "string explaining why winner fits user priorities",
  "categoryWinners": [{ "category": "string", "productName": "string", "reason": "string" }],
  "productBreakdown": [{ "productId": "string", "name": "string", "pros": ["string"], "cons": ["string"], "bestFor": "string" }],
  "tradeoffs": ["string"]
}
PRODUCTS: ${JSON.stringify(payload)}`;

  const aiRes = await callGeminiStructured({
    prompt,
    schema: comparisonOutputSchema,
    userId,
    feature: 'comparison',
  });

  if (aiRes.ok) {
    return {
      ...aiRes.data,
      providerMode: 'gemini',
      modelUsed: env.geminiModel,
      usageStatus: aiRes.usageStatus,
    };
  }

  return {
    ...heuristicCompareProducts(products, priorities),
    providerMode: 'heuristic_fallback',
    modelUsed: 'heuristic-comparator-v1',
    usageStatus: aiRes.usageStatus,
  };
}

function heuristicAssistantReply({ message, budgetMax, catalog }) {
  const stopWords = new Set([
    'the', 'for', 'and', 'with', 'under', 'below', 'less', 'than', 'max',
    'budget', 'best', 'good', 'great', 'need', 'want', 'looking', 'find', 'me',
  ]);
  const tokens = message
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((t) => t.length >= 2 && !stopWords.has(t) && !/^\d+$/.test(t));

  let effectiveBudget = budgetMax;
  if (!effectiveBudget) {
    const budgetMatch = message.match(
      /(?:under|below|less\s+than|max|budget(?:\s+of)?|within)\s*(?:₹|INR|Rs\.?|USD|\$)?\s*([\d,]+)/i
    );
    if (budgetMatch) {
      effectiveBudget = Number(budgetMatch[1].replace(/,/g, ''));
    }
  }

  let pool = [...catalog];
  if (effectiveBudget && effectiveBudget > 0) {
    const withinBudget = pool.filter((p) => p.currentPrice <= effectiveBudget);
    if (withinBudget.length > 0) pool = withinBudget;
  }

  const scored = pool.map((p) => {
    const primaryHay = `${p.name} ${p.brand} ${p.categoryName} ${(p.tags || []).join(' ')}`.toLowerCase();
    const descHay = p.description.toLowerCase();
    let matches = 0;
    for (const tok of tokens) {
      const singular = tok.endsWith('s') && tok.length > 3 ? tok.slice(0, -1) : tok;
      if (primaryHay.includes(tok) || primaryHay.includes(singular)) {
        matches += 10;
      } else if (descHay.includes(tok) || descHay.includes(singular)) {
        matches += 4;
      }
    }
    return {
      product: p,
      matches,
      score: matches + (p.averageRating || 0) * 0.5,
    };
  });

  scored.sort((a, b) => b.score - a.score);
  const matchedOnly = scored.filter((s) => s.matches > 0);
  const rankedPool = matchedOnly.length > 0 ? matchedOnly : scored;
  const top = rankedPool.slice(0, 3).map((s) => s.product);
  const alts = scored
    .map((s) => s.product)
    .filter((p) => !top.some((t) => t._id.toString() === p._id.toString()))
    .slice(0, 2);

  const defaultCurrency = catalog[0]?.currency || 'INR';
  const budgetNote = effectiveBudget ? ` within your ${formatCurrency(effectiveBudget, defaultCurrency)} budget` : '';
  const reply =
    top.length > 0
      ? `Based on our verified TrustCart catalog${budgetNote}, here are the strongest matches for "${message}": ${top
          .map((p) => `${p.name} (${formatCurrency(p.currentPrice, p.currency || defaultCurrency)}, ${p.averageRating}/5)`)
          .join('; ')}. I recommend checking each product's Price Intelligence chart and AI Review Analyzer before purchasing.`
      : `I could not find an exact catalog match${budgetNote}. Try broadening your budget or browsing our categories.`;

  return {
    reply,
    recommendedIds: top.map((p) => p._id.toString()),
    recommendationReasons: Object.fromEntries(
      top.map((p) => [
        p._id.toString(),
        `${p.brand} • ${formatCurrency(p.currentPrice, p.currency || defaultCurrency)} • Rated ${p.averageRating}/5 (${p.reviewCount} reviews)`,
      ])
    ),
    alternativeIds: alts.map((p) => p._id.toString()),
    alternativeTradeoffs: Object.fromEntries(
      alts.map((p) => [
        p._id.toString(),
        `Alternative at ${formatCurrency(p.currentPrice, p.currency || defaultCurrency)} in ${p.categoryName}`,
      ])
    ),
  };
}

export async function runShoppingAssistant({ message, budgetMax, history, catalog, userId }) {
  const compactCatalog = catalog.map((p) => ({
    id: p._id.toString(),
    name: p.name,
    brand: p.brand,
    category: p.categoryName,
    currency: p.currency || 'INR',
    price: p.currentPrice,
    rating: p.averageRating,
    availability: p.availabilityStatus || 'In Stock',
    tags: p.tags,
    highlights: p.description.slice(0, 140),
  }));

  const recentTurns = (history || []).slice(-6).map((m) => `${m.role}: ${m.content}`).join('\n');
  const displayCurrency = catalog[0]?.currency || 'INR';

  const prompt = `You are TrustCart AI Shopping Assistant.
Recommend ONLY products from the provided CATALOG JSON. NEVER invent products, prices, or links.
Use each product's currency (${displayCurrency}) when stating prices.
User budget max: ${budgetMax ? formatCurrency(budgetMax, displayCurrency) : 'Not specified'}
Recent conversation:
${recentTurns}

Latest user message: ${message}

Return strict JSON:
{
  "reply": "helpful, concise shopping advice referencing matching catalog products and tradeoffs",
  "recommendedIds": ["up to 3 product ids from CATALOG"],
  "recommendationReasons": { "productId": "short reason why it fits" },
  "alternativeIds": ["up to 2 alternative product ids from CATALOG"],
  "alternativeTradeoffs": { "productId": "short tradeoff note" }
}

CATALOG: ${JSON.stringify(compactCatalog)}`;

  const aiRes = await callGeminiStructured({
    prompt,
    schema: assistantOutputSchema,
    userId,
    feature: 'assistant',
  });

  if (aiRes.ok) {
    return {
      ...aiRes.data,
      providerMode: 'gemini',
      usageStatus: aiRes.usageStatus,
    };
  }

  return {
    ...heuristicAssistantReply({ message, budgetMax, catalog }),
    providerMode: 'heuristic_fallback',
    usageStatus: aiRes.usageStatus,
  };
}
