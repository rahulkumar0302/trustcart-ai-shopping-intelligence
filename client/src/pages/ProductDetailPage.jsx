import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import {
  AlertTriangle,
  ArrowLeft,
  BellPlus,
  CheckCircle2,
  ExternalLink,
  Flag,
  GitCompare,
  Heart,
  History,
  LineChart as LineChartIcon,
  ShieldAlert,
  Sparkles,
  Star,
  Store,
  ThumbsDown,
  ThumbsUp,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { api } from '../services/api';
import { addWishlistItem } from '../store/slices/wishlistSlice';
import { toggleCompareProduct } from '../store/slices/compareSlice';
import { addToast } from '../store/slices/uiSlice';
import { PanelSkeleton } from '../components/common/Skeletons';
import { DataSourceBadge, ErrorState } from '../components/common/StateBlocks';
import ProductCard from '../components/products/ProductCard';
import { formatPrice, getCurrencySymbol } from '../utils/formatPrice';

export default function ProductDetailPage() {
  const { id } = useParams();
  const dispatch = useDispatch();
  const user = useSelector((state) => state.auth.user);
  const compareItems = useSelector((state) => state.compare.items);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [product, setProduct] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [similarProducts, setSimilarProducts] = useState([]);
  const [priceIntel, setPriceIntel] = useState(null);

  // AI Review Analyzer state
  const [analysis, setAnalysis] = useState(null);
  const [analysisHistory, setAnalysisHistory] = useState([]);
  const [analyzing, setAnalyzing] = useState(false);

  // Wishlist target price state
  const [targetPrice, setTargetPrice] = useState('');
  const [savingWishlist, setSavingWishlist] = useState(false);

  // Review form state
  const [reviewForm, setReviewForm] = useState({
    rating: 5,
    title: '',
    comment: '',
    verifiedPurchase: true,
  });
  const [submittingReview, setSubmittingReview] = useState(false);

  const loadProductData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [prodRes, priceRes, histRes] = await Promise.all([
        api.get(`/products/${id}`),
        api.get(`/products/${id}/price-intelligence`),
        api.get(`/ai/reviews/${id}/history`),
      ]);
      const prod = prodRes.data.data.product;
      setProduct(prod);
      setReviews(prodRes.data.data.reviews || []);
      setSimilarProducts(prodRes.data.data.similarProducts || []);
      setPriceIntel(priceRes.data.data);
      const hist = histRes.data.data.analyses || [];
      setAnalysisHistory(hist);
      setAnalysis(hist[0] || null);
      setTargetPrice(String(Math.round(prod.currentPrice * 0.9)));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadProductData();
  }, [loadProductData]);

  const handleRunAiAnalysis = async (refresh = false) => {
    setAnalyzing(true);
    try {
      const res = await api.post(`/ai/reviews/${id}/analyze`, {}, {
        params: refresh ? { refresh: 'true' } : {},
      });
      const result = res.data.data.analysis;
      setAnalysis(result);
      setAnalysisHistory((prev) => [result, ...prev.filter((a) => a._id !== result._id)]);
      dispatch(
        addToast({
          type: 'success',
          title: res.data.data.fromCache ? 'Loaded cached AI analysis' : 'AI review analysis complete',
        })
      );
    } catch (err) {
      dispatch(addToast({ type: 'error', title: 'Analysis failed', message: err.message }));
    } finally {
      setAnalyzing(false);
    }
  };

  const handleSaveTargetAlert = async (e) => {
    e.preventDefault();
    if (!user) {
      dispatch(addToast({ type: 'info', title: 'Sign in required to save price alerts' }));
      return;
    }
    setSavingWishlist(true);
    try {
      await dispatch(
        addWishlistItem({
          productId: product._id,
          targetPrice: Number(targetPrice),
          notifyOnDrop: true,
        })
      ).unwrap();
      dispatch(
        addToast({
          type: 'success',
          title: 'Price alert saved',
          message: `We'll notify you if ${product.name} drops to ${formatPrice(
            Number(targetPrice),
            product.currency
          )} or below.`,
        })
      );
    } catch (err) {
      dispatch(addToast({ type: 'error', title: 'Failed to save alert', message: err.message }));
    } finally {
      setSavingWishlist(false);
    }
  };

  const handleSubmitReview = async (e) => {
    e.preventDefault();
    if (!user) {
      dispatch(addToast({ type: 'info', title: 'Please sign in to submit a review' }));
      return;
    }
    setSubmittingReview(true);
    try {
      const res = await api.post(`/products/${id}/reviews`, reviewForm);
      setReviews((prev) => [res.data.data.review, ...prev]);
      setReviewForm({ rating: 5, title: '', comment: '', verifiedPurchase: true });
      dispatch(addToast({ type: 'success', title: 'Review published' }));
      loadProductData();
    } catch (err) {
      dispatch(addToast({ type: 'error', title: 'Review failed', message: err.message }));
    } finally {
      setSubmittingReview(false);
    }
  };

  const handleFlagReview = async (reviewId) => {
    if (!user) {
      dispatch(addToast({ type: 'info', title: 'Sign in to flag reviews for moderation' }));
      return;
    }
    try {
      await api.post(`/products/reviews/${reviewId}/flag`, {
        reason: 'Suspicious pattern or quality concern reported by shopper',
      });
      dispatch(addToast({ type: 'info', title: 'Review flagged for moderator check' }));
      loadProductData();
    } catch (err) {
      dispatch(addToast({ type: 'error', title: 'Flag failed', message: err.message }));
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
        <PanelSkeleton rows={6} />
        <PanelSkeleton rows={5} />
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12">
        <ErrorState message={error || 'Product not found'} onRetry={loadProductData} />
      </div>
    );
  }

  const isCompared = compareItems.some((c) => c._id === product._id);
  const specEntries = product.specifications ? Object.entries(product.specifications) : [];
  const chartData = (priceIntel?.priceHistory || []).map((pt) => ({
    date: new Date(pt.date).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }),
    price: pt.price,
  }));

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-8 sm:px-6 lg:px-8">
      <Link
        to="/products"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-navy-900"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Catalog
      </Link>

      {/* Top Hero Card */}
      <div className="grid gap-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:grid-cols-12">
        <div className="lg:col-span-5">
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-slate-100">
            {product.images?.[0] ? (
              <img
                src={product.images[0]}
                alt={product.name}
                className="h-80 w-full object-cover sm:h-96"
              />
            ) : (
              <div className="flex h-80 items-center justify-center text-lg font-semibold text-navy-800">
                {product.brand}
              </div>
            )}
          </div>
        </div>

        <div className="flex flex-col lg:col-span-7">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-navy-900/10 px-3 py-0.5 text-xs font-bold uppercase tracking-wide text-navy-800">
              {product.brand}
            </span>
            <span className="text-xs font-medium text-slate-500">{product.categoryName}</span>
            <DataSourceBadge source={product.dataSource} />
            {product.asin && (
              <span className="rounded bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                ASIN: {product.asin}
              </span>
            )}
            {product.availabilityStatus && (
              <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                {product.availabilityStatus}
              </span>
            )}
          </div>

          <h1 className="mt-3 text-2xl font-extrabold text-navy-900 sm:text-3xl">
            {product.name}
          </h1>

          <div className="mt-3 flex items-center gap-3 text-sm">
            <span className="inline-flex items-center gap-1 rounded-lg bg-amber-50 px-2.5 py-1 font-bold text-amber-800">
              <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
              {product.averageRating?.toFixed(1) || '0.0'}
            </span>
            <span className="text-slate-600">{product.reviewCount} reviews</span>
            {priceIntel && (
              <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
                {priceIntel.pricePosition}
              </span>
            )}
          </div>

          <p className="mt-4 text-sm leading-relaxed text-slate-600">{product.description}</p>

          <div className="mt-5 flex flex-wrap items-baseline gap-3">
            <span className="text-3xl font-extrabold text-navy-900">
              {formatPrice(product.currentPrice, product.currency)}
            </span>
            {product.originalPrice && product.originalPrice > product.currentPrice && (
              <span className="text-base text-slate-400 line-through">
                {formatPrice(product.originalPrice, product.currency)}
              </span>
            )}
            {priceIntel && (
              <span className="text-xs text-slate-500">
                90d range: {formatPrice(priceIntel.lowestRecordedPrice, product.currency)} –{' '}
                {formatPrice(priceIntel.highestRecordedPrice, product.currency)}
              </span>
            )}
          </div>
          {product.lastLiveSyncAt && (
            <p className="mt-1 text-xs text-slate-500">
              Last synced: {new Date(product.lastLiveSyncAt).toLocaleString()}
            </p>
          )}

          {/* Actions: Compare + Target Price Alert */}
          <div className="mt-6 flex flex-wrap items-center gap-3 border-t border-slate-100 pt-5">
            <button
              type="button"
              onClick={() => handleRunAiAnalysis(false)}
              disabled={analyzing}
              className="inline-flex items-center gap-2 rounded-xl bg-navy-900 px-4 py-2.5 text-sm font-semibold text-white shadow hover:bg-navy-800 disabled:opacity-60"
            >
              <Sparkles className="h-4 w-4 text-emerald-400" />
              {analyzing ? 'Analyzing Reviews...' : analysis ? 'Refresh AI Analysis' : 'Run AI Review Analyzer'}
            </button>

            <button
              type="button"
              onClick={() => dispatch(toggleCompareProduct(product))}
              className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold transition ${
                isCompared
                  ? 'border-emerald-600 bg-emerald-50 text-emerald-800'
                  : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              <GitCompare className="h-4 w-4" />
              {isCompared ? 'In Compare Tray' : 'Add to Compare'}
            </button>

            {product.affiliateUrl && (
              <a
                href={product.affiliateUrl}
                target="_blank"
                rel="noopener noreferrer sponsored"
                className="inline-flex items-center gap-2 rounded-xl bg-amber-400 px-4 py-2.5 text-sm font-bold text-navy-950 shadow-sm transition hover:bg-amber-300"
              >
                View on Amazon.in
                <ExternalLink className="h-4 w-4" />
              </a>
            )}
          </div>

          <form
            onSubmit={handleSaveTargetAlert}
            className="mt-4 flex flex-wrap items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 p-3"
          >
            <BellPlus className="h-4 w-4 text-navy-800" />
            <span className="text-xs font-semibold text-slate-700">
              Target Price Alert ({getCurrencySymbol(product.currency)}):
            </span>
            <input
              type="number"
              min="1"
              value={targetPrice}
              onChange={(e) => setTargetPrice(e.target.value)}
              className="w-24 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-sm focus:border-navy-700 focus:outline-none"
            />
            <button
              type="submit"
              disabled={savingWishlist}
              className="inline-flex items-center gap-1.5 rounded-lg bg-white px-3 py-1.5 text-xs font-semibold text-navy-900 ring-1 ring-slate-300 hover:bg-slate-100"
            >
              <Heart className="h-3.5 w-3.5 text-rose-500" />
              {savingWishlist ? 'Saving...' : 'Save & Track'}
            </button>
          </form>
        </div>
      </div>

      {/* AI Review Analyzer Module */}
      <section className="rounded-2xl border border-navy-900/15 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-navy-900 text-white">
              <Sparkles className="h-5 w-5 text-emerald-400" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-navy-900">AI Review Analyzer</h2>
              <p className="text-xs text-slate-500">
                Summarizes verified sentiment, extracts complaints, and flags suspicious review patterns.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {analysis && (
              <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-600">
                Engine: {analysis.providerMode === 'gemini' ? 'Gemini AI' : 'Heuristic Fallback'}
              </span>
            )}
            <button
              type="button"
              onClick={() => handleRunAiAnalysis(Boolean(analysis))}
              disabled={analyzing}
              className="rounded-xl bg-navy-900 px-4 py-2 text-xs font-semibold text-white hover:bg-navy-800 disabled:opacity-60"
            >
              {analyzing ? 'Analyzing...' : analysis ? 'Re-Analyze' : 'Analyze Reviews'}
            </button>
          </div>
        </div>

        {analysis ? (
          <div className="mt-6 space-y-6">
            {/* Verdict + Sentiment */}
            <div className="grid gap-4 lg:grid-cols-12">
              <div className="rounded-2xl bg-navy-900 p-5 text-white lg:col-span-5">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-300">
                  AI Buying Verdict
                </span>
                <div className="mt-2 flex items-center justify-between">
                  <span className="text-2xl font-extrabold text-emerald-400">
                    {analysis.buyingVerdict?.verdict}
                  </span>
                  <span className="rounded-full bg-white/10 px-2.5 py-1 text-xs font-semibold">
                    {analysis.buyingVerdict?.confidence}% confidence
                  </span>
                </div>
                <p className="mt-2 text-sm text-slate-200">{analysis.buyingVerdict?.summary}</p>
                {analysis.buyingVerdict?.idealFor?.length > 0 && (
                  <p className="mt-3 text-xs text-emerald-300">
                    Ideal for: {analysis.buyingVerdict.idealFor.join(' • ')}
                  </p>
                )}
                {analysis.buyingVerdict?.avoidIf?.length > 0 && (
                  <p className="mt-1 text-xs text-amber-300">
                    Avoid if: {analysis.buyingVerdict.avoidIf.join(' • ')}
                  </p>
                )}
              </div>

              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-5 lg:col-span-7">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wide text-slate-600">
                    Sentiment Breakdown
                  </span>
                  <span className="text-sm font-bold capitalize text-navy-900">
                    {analysis.sentiment?.label} ({analysis.sentiment?.score}/100)
                  </span>
                </div>
                <p className="mt-2 text-sm text-slate-700">{analysis.summary}</p>

                <div className="mt-4">
                  <div className="flex h-3 w-full overflow-hidden rounded-full bg-slate-200">
                    <div
                      style={{ width: `${analysis.sentiment?.positivePct || 0}%` }}
                      className="bg-emerald-500"
                    />
                    <div
                      style={{ width: `${analysis.sentiment?.neutralPct || 0}%` }}
                      className="bg-amber-400"
                    />
                    <div
                      style={{ width: `${analysis.sentiment?.negativePct || 0}%` }}
                      className="bg-rose-500"
                    />
                  </div>
                  <div className="mt-2 flex justify-between text-xs text-slate-600">
                    <span>Positive: {analysis.sentiment?.positivePct}%</span>
                    <span>Neutral: {analysis.sentiment?.neutralPct}%</span>
                    <span>Negative: {analysis.sentiment?.negativePct}%</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Pros, Cons, Complaints */}
            <div className="grid gap-4 md:grid-cols-3">
              <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-4">
                <h3 className="flex items-center gap-1.5 text-sm font-bold text-emerald-900">
                  <ThumbsUp className="h-4 w-4 text-emerald-600" />
                  Key Pros
                </h3>
                <ul className="mt-2.5 space-y-1.5 text-xs text-slate-700">
                  {analysis.pros?.map((p, i) => (
                    <li key={i} className="flex items-start gap-1.5">
                      <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                      <span>{p}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="rounded-xl border border-rose-200 bg-rose-50/50 p-4">
                <h3 className="flex items-center gap-1.5 text-sm font-bold text-rose-900">
                  <ThumbsDown className="h-4 w-4 text-rose-600" />
                  Key Cons
                </h3>
                <ul className="mt-2.5 space-y-1.5 text-xs text-slate-700">
                  {analysis.cons?.map((c, i) => (
                    <li key={i} className="flex items-start gap-1.5">
                      <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-600" />
                      <span>{c}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                <h3 className="text-sm font-bold text-navy-900">Common Complaints</h3>
                {analysis.commonComplaints?.length > 0 ? (
                  <ul className="mt-2.5 space-y-2 text-xs text-slate-700">
                    {analysis.commonComplaints.map((c, i) => (
                      <li key={i}>
                        <span className="font-semibold text-navy-800">{c.topic}</span>{' '}
                        <span className="rounded bg-slate-200 px-1.5 py-0.5 text-[10px] uppercase">
                          {c.frequency}
                        </span>
                        <p className="mt-0.5 text-slate-600">{c.detail}</p>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-2 text-xs text-slate-500">No recurring complaints identified.</p>
                )}
              </div>
            </div>

            {/* Suspicious Pattern Detection */}
            <div
              className={`rounded-xl border p-4 ${
                analysis.suspiciousPatterns?.riskLevel === 'elevated'
                  ? 'border-amber-300 bg-amber-50'
                  : 'border-slate-200 bg-slate-50'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <ShieldAlert className="h-4 w-4 text-amber-700" />
                  <h3 className="text-sm font-bold text-slate-900">
                    Suspicious Review Pattern Detection
                  </h3>
                </div>
                <span className="rounded-full bg-white px-2.5 py-0.5 text-xs font-bold uppercase text-amber-800 ring-1 ring-amber-300">
                  Risk: {analysis.suspiciousPatterns?.riskLevel} (
                  {analysis.suspiciousPatterns?.flaggedReviewCount || 0} flagged)
                </span>
              </div>
              {analysis.suspiciousPatterns?.indicators?.length > 0 && (
                <ul className="mt-2 list-disc space-y-1 pl-5 text-xs text-slate-700">
                  {analysis.suspiciousPatterns.indicators.map((ind, i) => (
                    <li key={i}>{ind}</li>
                  ))}
                </ul>
              )}
              <p className="mt-2 text-[11px] italic text-slate-500">
                {analysis.suspiciousPatterns?.disclaimer}
              </p>
            </div>

            {analysisHistory.length > 1 && (
              <div className="flex items-center gap-2 text-xs text-slate-500">
                <History className="h-3.5 w-3.5" />
                <span>{analysisHistory.length} saved analyses recorded for this product.</span>
              </div>
            )}
          </div>
        ) : (
          <div className="py-8 text-center">
            <p className="text-sm text-slate-600">
              No AI analysis generated yet for this product. Click &ldquo;Analyze Reviews&rdquo; to inspect
              sentiment, complaints, and review integrity signals.
            </p>
          </div>
        )}
      </section>

      {/* Price Intelligence & Specifications */}
      <div className="grid gap-6 lg:grid-cols-12">
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-7">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <LineChartIcon className="h-5 w-5 text-navy-800" />
              <h2 className="text-lg font-bold text-navy-900">Price Intelligence &amp; History</h2>
            </div>
            <DataSourceBadge source={priceIntel?.dataSource || product.dataSource} />
          </div>

          {priceIntel && (
            <>
              <div className="mb-4 grid grid-cols-3 gap-3 text-center">
                <div className="rounded-xl bg-slate-50 p-3">
                  <p className="text-[11px] uppercase text-slate-500">Lowest Recorded</p>
                  <p className="text-lg font-bold text-emerald-600">
                    {formatPrice(priceIntel.lowestRecordedPrice, priceIntel.currency)}
                  </p>
                </div>
                <div className="rounded-xl bg-slate-50 p-3">
                  <p className="text-[11px] uppercase text-slate-500">Average</p>
                  <p className="text-lg font-bold text-navy-900">
                    {formatPrice(priceIntel.averagePrice, priceIntel.currency)}
                  </p>
                </div>
                <div className="rounded-xl bg-slate-50 p-3">
                  <p className="text-[11px] uppercase text-slate-500">Highest Recorded</p>
                  <p className="text-lg font-bold text-rose-600">
                    {formatPrice(priceIntel.highestRecordedPrice, priceIntel.currency)}
                  </p>
                </div>
              </div>

              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={chartData}>
                    <defs>
                      <linearGradient id="priceFill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#0A1128" stopOpacity={0.28} />
                        <stop offset="95%" stopColor="#0A1128" stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="date" tick={{ fontSize: 11 }} stroke="#64748b" />
                    <YAxis tick={{ fontSize: 11 }} stroke="#64748b" domain={['auto', 'auto']} />
                    <Tooltip />
                    <Area
                      type="monotone"
                      dataKey="price"
                      stroke="#0A1128"
                      strokeWidth={2.5}
                      fill="url(#priceFill)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>

              <p className="mt-2 text-[11px] text-slate-500">{priceIntel.dataDisclaimer}</p>

              {/* Seller Comparisons */}
              <div className="mt-6">
                <h3 className="mb-2 flex items-center gap-1.5 text-sm font-bold text-navy-900">
                  <Store className="h-4 w-4" />
                  Seller Offers
                </h3>
                <div className="overflow-x-auto rounded-xl border border-slate-200">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 text-slate-500">
                      <tr>
                        <th className="px-3 py-2 font-semibold">Seller</th>
                        <th className="px-3 py-2 font-semibold">Price</th>
                        <th className="px-3 py-2 font-semibold">Shipping</th>
                        <th className="px-3 py-2 font-semibold">Source</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {priceIntel.sellers?.map((s, idx) => (
                        <tr key={idx}>
                          <td className="px-3 py-2 font-medium text-slate-900">
                            {s.url ? (
                              <a
                                href={s.url}
                                target="_blank"
                                rel="noopener noreferrer sponsored"
                                className="inline-flex items-center gap-1 text-navy-800 hover:underline"
                              >
                                {s.sellerName}
                                <ExternalLink className="h-3 w-3" />
                              </a>
                            ) : (
                              s.sellerName
                            )}
                          </td>
                          <td className="px-3 py-2 font-bold text-navy-900">
                            {formatPrice(s.price, priceIntel.currency)}
                          </td>
                          <td className="px-3 py-2 text-slate-600">{s.shipping}</td>
                          <td className="px-3 py-2">
                            <DataSourceBadge source={s.dataSource} />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}
        </section>

        {/* Specifications */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-5">
          <h2 className="mb-4 text-lg font-bold text-navy-900">Technical Specifications</h2>
          {specEntries.length > 0 ? (
            <dl className="divide-y divide-slate-100 text-sm">
              {specEntries.map(([key, val]) => (
                <div key={key} className="flex justify-between gap-4 py-2.5">
                  <dt className="font-medium text-slate-500">{key}</dt>
                  <dd className="text-right font-semibold text-slate-900">{val}</dd>
                </div>
              ))}
            </dl>
          ) : (
            <p className="text-sm text-slate-500">No specifications recorded.</p>
          )}
        </section>
      </div>

      {/* Customer Reviews + Write Review */}
      <section className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-7">
          <h2 className="text-lg font-bold text-navy-900">Customer Reviews ({reviews.length})</h2>
          {reviews.length === 0 ? (
            <p className="text-sm text-slate-500">No reviews yet. Be the first to share your experience.</p>
          ) : (
            <div className="space-y-4">
              {reviews.map((rev) => (
                <div
                  key={rev._id}
                  className={`rounded-xl border p-4 ${
                    rev.moderationStatus === 'flagged' || (rev.suspiciousScore || 0) >= 60
                      ? 'border-amber-300 bg-amber-50/40'
                      : 'border-slate-200 bg-white'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-slate-900">{rev.authorName}</span>
                      {rev.verifiedPurchase && (
                        <span className="rounded bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                          Verified
                        </span>
                      )}
                      {(rev.moderationStatus === 'flagged' || (rev.suspiciousScore || 0) >= 60) && (
                        <span className="rounded bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-800">
                          Pattern Flagged
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-700">
                        <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                        {rev.rating}/5
                      </span>
                      <button
                        type="button"
                        onClick={() => handleFlagReview(rev._id)}
                        title="Flag for moderation"
                        className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-amber-700"
                      >
                        <Flag className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                  <h3 className="mt-1.5 text-sm font-bold text-slate-900">{rev.title}</h3>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600">{rev.comment}</p>
                </div>
              ))}
            </div>
          )}
        </div>

        <form
          onSubmit={handleSubmitReview}
          className="h-fit space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-5"
        >
          <h2 className="text-lg font-bold text-navy-900">Write a Review</h2>
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase text-slate-600">Rating</label>
            <select
              value={reviewForm.rating}
              onChange={(e) => setReviewForm({ ...reviewForm, rating: Number(e.target.value) })}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            >
              {[5, 4, 3, 2, 1].map((n) => (
                <option key={n} value={n}>
                  {n} Star{n > 1 ? 's' : ''}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase text-slate-600">Headline</label>
            <input
              type="text"
              required
              minLength={3}
              value={reviewForm.title}
              onChange={(e) => setReviewForm({ ...reviewForm, title: e.target.value })}
              placeholder="Summarize your experience"
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase text-slate-600">Review</label>
            <textarea
              rows={4}
              required
              minLength={10}
              value={reviewForm.comment}
              onChange={(e) => setReviewForm({ ...reviewForm, comment: e.target.value })}
              placeholder="What worked well? What drawbacks did you notice?"
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <label className="flex items-center gap-2 text-xs text-slate-600">
            <input
              type="checkbox"
              checked={reviewForm.verifiedPurchase}
              onChange={(e) => setReviewForm({ ...reviewForm, verifiedPurchase: e.target.checked })}
            />
            I own or have hands-on experience with this product
          </label>
          <button
            type="submit"
            disabled={submittingReview}
            className="w-full rounded-xl bg-navy-900 py-2.5 text-sm font-semibold text-white hover:bg-navy-800 disabled:opacity-60"
          >
            {submittingReview ? 'Submitting...' : 'Publish Review'}
          </button>
        </form>
      </section>

      {/* Similar Products */}
      {similarProducts.length > 0 && (
        <section>
          <h2 className="mb-4 text-xl font-bold text-navy-900">Similar &amp; Related Products</h2>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {similarProducts.map((sp) => (
              <ProductCard key={sp._id} product={sp} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
