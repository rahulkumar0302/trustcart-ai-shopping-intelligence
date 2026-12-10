import { WishlistItem } from '../models/WishlistItem.js';
import { ReviewAnalysis } from '../models/ReviewAnalysis.js';
import { Comparison } from '../models/Comparison.js';
import { ChatSession } from '../models/ChatSession.js';
import { Notification } from '../models/Notification.js';
import { Product } from '../models/Product.js';
import { asyncHandler } from '../utils/errors.js';

export const getUserDashboard = asyncHandler(async (req, res) => {
  const userId = req.user._id;

  const [
    wishlistItems,
    analyses,
    comparisons,
    chatSessions,
    unreadNotifications,
    recentNotifications,
  ] = await Promise.all([
    WishlistItem.find({ user: userId }).populate('product').sort({ createdAt: -1 }).lean(),
    ReviewAnalysis.find({ user: userId })
      .populate('product', 'name brand currentPrice currency images averageRating')
      .sort({ createdAt: -1 })
      .limit(8)
      .lean(),
    Comparison.find({ user: userId })
      .populate('products', 'name brand currentPrice currency images averageRating')
      .sort({ createdAt: -1 })
      .limit(6)
      .lean(),
    ChatSession.find({ user: userId })
      .select('title budgetMax preferredCategory lastActivityAt messages')
      .sort({ lastActivityAt: -1 })
      .limit(5)
      .lean(),
    Notification.countDocuments({ user: userId, isRead: false }),
    Notification.find({ user: userId }).sort({ createdAt: -1 }).limit(6).lean(),
  ]);

  const activeWishlist = wishlistItems.filter((w) => w.product);
  const priceTargetsReached = activeWishlist.filter(
    (w) => w.targetPrice !== undefined && w.product.currentPrice <= w.targetPrice
  );

  // Compute personalized suggestions based on categories in wishlist/analyses, fallback to top rated
  const interestedCategoryIds = [
    ...new Set([
      ...activeWishlist.map((w) => w.product.category?.toString()).filter(Boolean),
      ...analyses.map((a) => a.product?.category?.toString()).filter(Boolean),
    ]),
  ];
  const savedProductIds = activeWishlist.map((w) => w.product._id);

  const suggestionQuery = {
    isActive: true,
    _id: { $nin: savedProductIds },
    ...(interestedCategoryIds.length > 0 ? { category: { $in: interestedCategoryIds } } : {}),
  };

  let suggestions = await Product.find(suggestionQuery)
    .sort({ averageRating: -1, reviewCount: -1 })
    .limit(4)
    .lean();

  if (suggestions.length < 4) {
    const extra = await Product.find({
      isActive: true,
      _id: { $nin: [...savedProductIds, ...suggestions.map((s) => s._id)] },
    })
      .sort({ averageRating: -1 })
      .limit(4 - suggestions.length)
      .lean();
    suggestions = [...suggestions, ...extra];
  }

  // Potential savings across wishlist (originalPrice - currentPrice)
  const potentialSavings = activeWishlist.reduce((sum, w) => {
    const orig = w.product.originalPrice || w.product.currentPrice;
    return sum + Math.max(0, orig - w.product.currentPrice);
  }, 0);

  const recentActivity = [
    ...analyses.slice(0, 3).map((a) => ({
      id: a._id,
      type: 'ai_analysis',
      title: `Analyzed ${a.product?.name || 'Product'}`,
      subtitle: `Verdict: ${a.buyingVerdict?.verdict || 'Ready'}`,
      date: a.createdAt,
      link: a.product ? `/products/${a.product._id}` : '/products',
    })),
    ...comparisons.slice(0, 3).map((c) => ({
      id: c._id,
      type: 'comparison',
      title: `Compared ${c.products?.length || 0} products`,
      subtitle: c.aiReport?.winnerName ? `Winner: ${c.aiReport.winnerName}` : 'Report saved',
      date: c.createdAt,
      link: '/compare',
    })),
    ...recentNotifications.slice(0, 3).map((n) => ({
      id: n._id,
      type: 'notification',
      title: n.title,
      subtitle: n.message,
      date: n.createdAt,
      link: n.link || '/notifications',
    })),
  ]
    .sort((a, b) => new Date(b.date) - new Date(a.date))
    .slice(0, 8);

  res.json({
    success: true,
    data: {
      stats: {
        savedProductsCount: activeWishlist.length,
        priceTargetsReachedCount: priceTargetsReached.length,
        aiAnalysesCount: analyses.length,
        comparisonsCount: comparisons.length,
        assistantSessionsCount: chatSessions.length,
        unreadNotificationsCount: unreadNotifications,
        potentialSavings,
      },
      savedProducts: activeWishlist.slice(0, 6),
      priceTracking: activeWishlist.map((w) => ({
        wishlistId: w._id,
        product: w.product,
        targetPrice: w.targetPrice,
        currentPrice: w.product.currentPrice,
        lowestRecordedPrice: w.product.lowestRecordedPrice,
        targetMet: w.targetPrice !== undefined && w.product.currentPrice <= w.targetPrice,
      })),
      aiAnalysisHistory: analyses,
      recentComparisons: comparisons,
      recentChats: chatSessions.map((c) => ({
        _id: c._id,
        title: c.title,
        budgetMax: c.budgetMax,
        messageCount: c.messages?.length || 0,
        lastActivityAt: c.lastActivityAt,
      })),
      recentActivity,
      personalizedSuggestions: suggestions,
    },
  });
});
