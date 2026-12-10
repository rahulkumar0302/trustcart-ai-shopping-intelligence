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
import { Card, CardBody, CardHeader } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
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
      <div className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">
        <PanelSkeleton rows={6} />
        <PanelSkeleton rows={5} />
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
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
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">
      <Link
        to="/products"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-ink-secondary transition hover:text-brand"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Catalog
      </Link>

      {/* Top Hero Card */}
      <Card>
        <CardBody className="grid gap-8 p-6 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <div className="overflow-hidden rounded-2xl border border-line bg-canvas">
              {product.images?.[0] ? (
                <img
                  src={product.images[0]}
                  alt={product.name}
                  className="h-80 w-full object-cover sm:h-96"
                />
              ) : (
                <div className="flex h-80 items-center justify-center bg-brand-soft text-lg font-semibold text-brand sm:h-96">
                  {product.brand}
                </div>
              )}
            </div>
          </div>

          <div className="flex flex-col lg:col-span-7">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="brand" className="uppercase tracking-wide">
                {product.brand}
              </Badge>
              {product.categoryName && (
                <span className="text-xs font-medium text-ink-secondary">
                  {product.categoryName}
                </span>
              )}
              <DataSourceBadge source={product.dataSource} />
              {product.asin && (
                <Badge variant="neutral" className="font-mono">
                  ASIN: {product.asin}
                </Badge>
              )}
              {product.availabilityStatus && (
                <Badge
                  variant={
                    /out of stock/i.test(product.availabilityStatus)
                      ? 'danger'
                      : /limited/i.test(product.availabilityStatus)
                      ? 'warning'
                      : 'success'
                  }
                >
                  {product.availabilityStatus}
                </Badge>
              )}
            </div>

            <h1 className="mt-3 text-2xl font-bold tracking-tight text-ink sm:text-3xl">
              {product.name}
            </h1>

            <div className="mt-3 flex flex-wrap items-center gap-3 text-sm">
              {(product.reviewCount || 0) > 0 ? (
                <>
                  <span className="inline-flex items-center gap-1 rounded-lg bg-warning-soft px-2.5 py-1 font-bold text-amber-800">
                    <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
                    {product.averageRating?.toFixed(1) || '0.0'}
                  </span>
                  <span className="text-ink-secondary">{product.reviewCount} reviews</span>
                </>
              ) : (
                <Badge variant="neutral">No reviews yet</Badge>
              )}
              {priceIntel?.pricePosition && (
                <Badge variant="success">{priceIntel.pricePosition}</Badge>
              )}
            </div>

            <p className="mt-4 text-sm leading-relaxed text-ink-secondary">{product.description}</p>

            <div className="mt-5 flex flex-wrap items-baseline gap-3">
              <span className="text-3xl font-bold tracking-tight text-ink">
                {formatPrice(product.currentPrice, product.currency)}
              </span>
              {product.originalPrice && product.originalPrice > product.currentPrice && (
                <span className="text-base text-ink-muted line-through">
                  {formatPrice(product.originalPrice, product.currency)}
                </span>
              )}
              {priceIntel && (
                <span className="text-xs text-ink-secondary">
                  90d range: {formatPrice(priceIntel.lowestRecordedPrice, product.currency)} –{' '}
                  {formatPrice(priceIntel.highestRecordedPrice, product.currency)}
                </span>
              )}
            </div>
            {product.originalCurrency && product.originalCurrentPrice !== undefined && (
              <p className="mt-1 text-xs text-ink-muted">
                Converted from {formatPrice(product.originalCurrentPrice, product.originalCurrency)}{' '}
                ({product.originalCurrency}) at 1 {product.originalCurrency} ={' '}
                {formatPrice(product.exchangeRateUsed || 84.5, 'INR')}
              </p>
            )}
            {product.lastLiveSyncAt && (
              <p className="mt-1 text-xs text-ink-muted">
                Last synced: {new Date(product.lastLiveSyncAt).toLocaleString()}
              </p>
            )}

            {/* Actions: AI Analyzer + Compare + Affiliate */}
            <div className="mt-6 flex flex-wrap items-center gap-3 border-t border-line pt-5">
              <Button
                type="button"
                variant="primary"
                onClick={() => handleRunAiAnalysis(false)}
                disabled={analyzing}
              >
                <Sparkles className="h-4 w-4" />
                {analyzing
                  ? 'Analyzing Reviews...'
                  : analysis
                  ? 'Refresh AI Analysis'
                  : 'Run AI Review Analyzer'}
              </Button>

              <Button
                type="button"
                variant={isCompared ? 'soft' : 'secondary'}
                onClick={() => dispatch(toggleCompareProduct(product))}
              >
                <GitCompare className="h-4 w-4" />
                {isCompared ? 'In Compare Tray' : 'Add to Compare'}
              </Button>

              {product.affiliateUrl && (
                <a
                  href={product.affiliateUrl}
                  target="_blank"
                  rel="noopener noreferrer sponsored"
                  className="inline-flex items-center gap-2 rounded-xl bg-amber-400 px-4 py-2 text-sm font-bold text-ink shadow-sm transition hover:bg-amber-300"
                >
                  View on Amazon.in
                  <ExternalLink className="h-4 w-4" />
                </a>
              )}
            </div>

            <form
              onSubmit={handleSaveTargetAlert}
              className="mt-4 flex flex-wrap items-center gap-2.5 rounded-xl border border-line bg-canvas p-3.5"
            >
              <BellPlus className="h-4 w-4 text-brand" />
              <span className="text-xs font-semibold text-ink">
                Target Price Alert ({getCurrencySymbol(product.currency)}):
              </span>
              <input
                type="number"
                min="1"
                value={targetPrice}
                onChange={(e) => setTargetPrice(e.target.value)}
                className="w-28 rounded-xl border border-line bg-surface px-3 py-1.5 text-sm text-ink focus:border-brand focus:outline-none"
              />
              <Button type="submit" variant="secondary" size="sm" disabled={savingWishlist}>
                <Heart className="h-3.5 w-3.5 text-rose-500" />
                {savingWishlist ? 'Saving...' : 'Save & Track'}
              </Button>
            </form>
          </div>
        </CardBody>
      </Card>

      {/* AI Review Analyzer Module */}
      <Card>
        <CardHeader
          icon={Sparkles}
          title="AI Review Analyzer"
          subtitle="Summarizes verified sentiment, extracts complaints, and flags suspicious review patterns."
          action={
            <div className="flex flex-wrap items-center gap-2">
              {analysis && (
                <Badge variant="neutral">
                  Engine: {analysis.providerMode === 'gemini' ? 'Gemini AI' : 'Heuristic Fallback'}
                </Badge>
              )}
              <Button
                type="button"
                variant="primary"
                size="sm"
                onClick={() => handleRunAiAnalysis(Boolean(analysis))}
                disabled={analyzing}
              >
                {analyzing ? 'Analyzing...' : analysis ? 'Re-Analyze' : 'Analyze Reviews'}
              </Button>
            </div>
          }
        />
        <CardBody>
          {analysis ? (
            <div className="space-y-6">
              {/* Verdict + Sentiment */}
              <div className="grid gap-4 lg:grid-cols-12">
                <div className="rounded-2xl border border-brand-border bg-brand-soft/70 p-5 lg:col-span-5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-brand">
                      AI Buying Verdict
                    </span>
                    <span className="rounded-full bg-surface px-2.5 py-0.5 text-xs font-semibold text-brand ring-1 ring-brand-border">
                      {analysis.buyingVerdict?.confidence}% confidence
                    </span>
                  </div>
                  <div className="mt-2">
                    <span className="text-2xl font-bold tracking-tight text-ink">
                      {analysis.buyingVerdict?.verdict}
                    </span>
                  </div>
                  <p className="mt-2 text-sm text-ink-secondary">{analysis.buyingVerdict?.summary}</p>
                  {analysis.buyingVerdict?.idealFor?.length > 0 && (
                    <p className="mt-3 text-xs font-medium text-success">
                      Ideal for: {analysis.buyingVerdict.idealFor.join(' • ')}
                    </p>
                  )}
                  {analysis.buyingVerdict?.avoidIf?.length > 0 && (
                    <p className="mt-1 text-xs font-medium text-amber-700">
                      Avoid if: {analysis.buyingVerdict.avoidIf.join(' • ')}
                    </p>
                  )}
                </div>

                <div className="rounded-2xl border border-line bg-canvas p-5 lg:col-span-7">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold uppercase tracking-wide text-ink-secondary">
                      Sentiment Breakdown
                    </span>
                    <span className="text-sm font-bold capitalize text-brand">
                      {analysis.sentiment?.label} ({analysis.sentiment?.score}/100)
                    </span>
                  </div>
                  <p className="mt-2 text-sm text-ink-secondary">{analysis.summary}</p>

                  <div className="mt-4">
                    <div className="flex h-3 w-full overflow-hidden rounded-full bg-line">
                      <div
                        style={{ width: `${analysis.sentiment?.positivePct || 0}%` }}
                        className="bg-success"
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
                    <div className="mt-2 flex flex-wrap justify-between gap-2 text-xs text-ink-secondary">
                      <span>Positive: {analysis.sentiment?.positivePct}%</span>
                      <span>Neutral: {analysis.sentiment?.neutralPct}%</span>
                      <span>Negative: {analysis.sentiment?.negativePct}%</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Pros, Cons, Complaints */}
              <div className="grid gap-4 md:grid-cols-3">
                <div className="rounded-xl border border-emerald-200 bg-success-soft/60 p-4">
                  <h3 className="flex items-center gap-1.5 text-sm font-bold text-emerald-900">
                    <ThumbsUp className="h-4 w-4 text-success" />
                    Key Pros
                  </h3>
                  <ul className="mt-2.5 space-y-1.5 text-xs text-ink-secondary">
                    {analysis.pros?.map((p, i) => (
                      <li key={i} className="flex items-start gap-1.5">
                        <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-success" />
                        <span>{p}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="rounded-xl border border-rose-200 bg-rose-50/70 p-4">
                  <h3 className="flex items-center gap-1.5 text-sm font-bold text-rose-900">
                    <ThumbsDown className="h-4 w-4 text-rose-600" />
                    Key Cons
                  </h3>
                  <ul className="mt-2.5 space-y-1.5 text-xs text-ink-secondary">
                    {analysis.cons?.map((c, i) => (
                      <li key={i} className="flex items-start gap-1.5">
                        <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-600" />
                        <span>{c}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="rounded-xl border border-line bg-canvas p-4">
                  <h3 className="text-sm font-bold text-ink">Common Complaints</h3>
                  {analysis.commonComplaints?.length > 0 ? (
                    <ul className="mt-2.5 space-y-2 text-xs text-ink-secondary">
                      {analysis.commonComplaints.map((c, i) => (
                        <li key={i}>
                          <span className="font-semibold text-ink">{c.topic}</span>{' '}
                          <span className="rounded bg-surface px-1.5 py-0.5 text-[10px] font-semibold uppercase text-ink-secondary ring-1 ring-line">
                            {c.frequency}
                          </span>
                          <p className="mt-0.5 text-ink-secondary">{c.detail}</p>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="mt-2 text-xs text-ink-muted">No recurring complaints identified.</p>
                  )}
                </div>
              </div>

              {/* Suspicious Pattern Detection */}
              <div
                className={`rounded-xl border p-4 ${
                  analysis.suspiciousPatterns?.riskLevel === 'elevated'
                    ? 'border-amber-300 bg-warning-soft/70'
                    : 'border-line bg-canvas'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <ShieldAlert className="h-4 w-4 text-warning" />
                    <h3 className="text-sm font-bold text-ink">
                      Suspicious Review Pattern Detection
                    </h3>
                  </div>
                  <Badge
                    variant={
                      analysis.suspiciousPatterns?.riskLevel === 'elevated' ? 'warning' : 'neutral'
                    }
                    className="uppercase"
                  >
                    Risk: {analysis.suspiciousPatterns?.riskLevel} (
                    {analysis.suspiciousPatterns?.flaggedReviewCount || 0} flagged)
                  </Badge>
                </div>
                {analysis.suspiciousPatterns?.indicators?.length > 0 && (
                  <ul className="mt-2 list-disc space-y-1 pl-5 text-xs text-ink-secondary">
                    {analysis.suspiciousPatterns.indicators.map((ind, i) => (
                      <li key={i}>{ind}</li>
                    ))}
                  </ul>
                )}
                <p className="mt-2 text-[11px] italic text-ink-muted">
                  {analysis.suspiciousPatterns?.disclaimer}
                </p>
              </div>

              {analysisHistory.length > 1 && (
                <div className="flex items-center gap-2 text-xs text-ink-secondary">
                  <History className="h-3.5 w-3.5 text-brand" />
                  <span>{analysisHistory.length} saved analyses recorded for this product.</span>
                </div>
              )}
            </div>
          ) : (
            <div className="py-8 text-center">
              <p className="text-sm text-ink-secondary">
                No AI analysis generated yet for this product. Click &ldquo;Analyze Reviews&rdquo;
                to inspect sentiment, complaints, and review integrity signals.
              </p>
            </div>
          )}
        </CardBody>
      </Card>

      {/* Price Intelligence & Specifications */}
      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <CardHeader
            icon={LineChartIcon}
            title="Price Intelligence & History"
            action={<DataSourceBadge source={priceIntel?.dataSource || product.dataSource} />}
          />
          <CardBody>
            {priceIntel && (
              <>
                <div className="mb-4 grid grid-cols-3 gap-3 text-center">
                  <div className="rounded-xl border border-line bg-canvas p-3">
                    <p className="text-[11px] font-medium uppercase tracking-wide text-ink-secondary">
                      Lowest Recorded
                    </p>
                    <p className="mt-0.5 text-lg font-bold text-success">
                      {formatPrice(priceIntel.lowestRecordedPrice, priceIntel.currency)}
                    </p>
                  </div>
                  <div className="rounded-xl border border-line bg-canvas p-3">
                    <p className="text-[11px] font-medium uppercase tracking-wide text-ink-secondary">
                      Average
                    </p>
                    <p className="mt-0.5 text-lg font-bold text-ink">
                      {formatPrice(priceIntel.averagePrice, priceIntel.currency)}
                    </p>
                  </div>
                  <div className="rounded-xl border border-line bg-canvas p-3">
                    <p className="text-[11px] font-medium uppercase tracking-wide text-ink-secondary">
                      Highest Recorded
                    </p>
                    <p className="mt-0.5 text-lg font-bold text-rose-600">
                      {formatPrice(priceIntel.highestRecordedPrice, priceIntel.currency)}
                    </p>
                  </div>
                </div>

                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={chartData}>
                      <defs>
                        <linearGradient id="priceFill" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#5925DC" stopOpacity={0.22} />
                          <stop offset="95%" stopColor="#5925DC" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E7E9F0" />
                      <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#667085' }} stroke="#E7E9F0" />
                      <YAxis
                        tick={{ fontSize: 11, fill: '#667085' }}
                        stroke="#E7E9F0"
                        domain={['auto', 'auto']}
                      />
                      <Tooltip
                        formatter={(val) => [formatPrice(val, priceIntel.currency), 'Price']}
                        contentStyle={{
                          borderRadius: '12px',
                          borderColor: '#E7E9F0',
                          fontSize: '12px',
                        }}
                      />
                      <Area
                        type="monotone"
                        dataKey="price"
                        stroke="#5925DC"
                        strokeWidth={2.5}
                        fill="url(#priceFill)"
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>

                <p className="mt-2 text-[11px] text-ink-muted">{priceIntel.dataDisclaimer}</p>

                {/* Seller Comparisons */}
                <div className="mt-6">
                  <h3 className="mb-2.5 flex items-center gap-1.5 text-sm font-bold text-ink">
                    <Store className="h-4 w-4 text-brand" />
                    Seller Offers
                  </h3>
                  <div className="overflow-x-auto rounded-xl border border-line">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-canvas text-ink-secondary">
                        <tr>
                          <th className="px-3.5 py-2.5 font-semibold">Seller</th>
                          <th className="px-3.5 py-2.5 font-semibold">Price</th>
                          <th className="px-3.5 py-2.5 font-semibold">Shipping</th>
                          <th className="px-3.5 py-2.5 font-semibold">Source</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-line">
                        {priceIntel.sellers?.map((s, idx) => (
                          <tr key={idx} className="hover:bg-canvas/50">
                            <td className="px-3.5 py-2.5 font-medium text-ink">
                              {s.url ? (
                                <a
                                  href={s.url}
                                  target="_blank"
                                  rel="noopener noreferrer sponsored"
                                  className="inline-flex items-center gap-1 text-brand hover:underline"
                                >
                                  {s.sellerName}
                                  <ExternalLink className="h-3 w-3" />
                                </a>
                              ) : (
                                s.sellerName
                              )}
                            </td>
                            <td className="px-3.5 py-2.5 font-bold text-ink">
                              {formatPrice(s.price, priceIntel.currency)}
                            </td>
                            <td className="px-3.5 py-2.5 text-ink-secondary">{s.shipping}</td>
                            <td className="px-3.5 py-2.5">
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
          </CardBody>
        </Card>

        {/* Specifications */}
        <Card className="lg:col-span-5">
          <CardHeader title="Technical Specifications" subtitle="Verified hardware & catalog specs" />
          <CardBody>
            {specEntries.length > 0 ? (
              <dl className="divide-y divide-line text-sm">
                {specEntries.map(([key, val]) => (
                  <div key={key} className="flex justify-between gap-4 py-2.5">
                    <dt className="font-medium text-ink-secondary">{key}</dt>
                    <dd className="text-right font-semibold text-ink">{val}</dd>
                  </div>
                ))}
              </dl>
            ) : (
              <p className="text-sm text-ink-muted">No specifications recorded.</p>
            )}
          </CardBody>
        </Card>
      </div>

      {/* Customer Reviews + Write Review */}
      <section className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <CardHeader title={`Customer Reviews (${reviews.length})`} />
          <CardBody>
            {reviews.length === 0 ? (
              <p className="text-sm text-ink-secondary">
                No reviews yet. Be the first to share your experience.
              </p>
            ) : (
              <div className="space-y-4">
                {reviews.map((rev) => (
                  <div
                    key={rev._id}
                    className={`rounded-xl border p-4 ${
                      rev.moderationStatus === 'flagged' || (rev.suspiciousScore || 0) >= 60
                        ? 'border-amber-300 bg-warning-soft/40'
                        : 'border-line bg-surface'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold text-ink">{rev.authorName}</span>
                        {rev.verifiedPurchase && <Badge variant="success">Verified</Badge>}
                        {(rev.moderationStatus === 'flagged' ||
                          (rev.suspiciousScore || 0) >= 60) && (
                          <Badge variant="warning">Pattern Flagged</Badge>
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
                          aria-label="Flag review for moderation"
                          className="rounded-lg p-1 text-ink-muted transition hover:bg-canvas hover:text-warning"
                        >
                          <Flag className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                    <h3 className="mt-1.5 text-sm font-bold text-ink">{rev.title}</h3>
                    <p className="mt-1 text-xs leading-relaxed text-ink-secondary">{rev.comment}</p>
                  </div>
                ))}
              </div>
            )}
          </CardBody>
        </Card>

        <Card className="h-fit lg:col-span-5">
          <CardHeader title="Write a Review" subtitle="Share verified product feedback" />
          <CardBody>
            <form onSubmit={handleSubmitReview} className="space-y-4">
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-ink-secondary">
                  Rating
                </label>
                <select
                  value={reviewForm.rating}
                  onChange={(e) => setReviewForm({ ...reviewForm, rating: Number(e.target.value) })}
                  className="w-full rounded-xl border border-line bg-canvas px-3 py-2 text-sm text-ink focus:border-brand focus:bg-surface focus:outline-none"
                >
                  {[5, 4, 3, 2, 1].map((n) => (
                    <option key={n} value={n}>
                      {n} Star{n > 1 ? 's' : ''}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-ink-secondary">
                  Headline
                </label>
                <input
                  type="text"
                  required
                  minLength={3}
                  value={reviewForm.title}
                  onChange={(e) => setReviewForm({ ...reviewForm, title: e.target.value })}
                  placeholder="Summarize your experience"
                  className="w-full rounded-xl border border-line bg-canvas px-3 py-2 text-sm text-ink placeholder:text-ink-muted focus:border-brand focus:bg-surface focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-ink-secondary">
                  Review
                </label>
                <textarea
                  rows={4}
                  required
                  minLength={10}
                  value={reviewForm.comment}
                  onChange={(e) => setReviewForm({ ...reviewForm, comment: e.target.value })}
                  placeholder="What worked well? What drawbacks did you notice?"
                  className="w-full rounded-xl border border-line bg-canvas px-3 py-2 text-sm text-ink placeholder:text-ink-muted focus:border-brand focus:bg-surface focus:outline-none"
                />
              </div>
              <label className="flex items-center gap-2 text-xs text-ink-secondary">
                <input
                  type="checkbox"
                  checked={reviewForm.verifiedPurchase}
                  onChange={(e) =>
                    setReviewForm({ ...reviewForm, verifiedPurchase: e.target.checked })
                  }
                  className="rounded border-line text-brand focus:ring-brand"
                />
                I own or have hands-on experience with this product
              </label>
              <Button
                type="submit"
                variant="primary"
                disabled={submittingReview}
                className="w-full"
              >
                {submittingReview ? 'Submitting...' : 'Publish Review'}
              </Button>
            </form>
          </CardBody>
        </Card>
      </section>

      {/* Similar Products */}
      {similarProducts.length > 0 && (
        <section>
          <h2 className="mb-4 text-xl font-bold tracking-tight text-ink">
            Similar &amp; Related Products
          </h2>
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
