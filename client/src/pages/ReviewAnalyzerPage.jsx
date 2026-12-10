import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import {
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  History,
  Search,
  ShieldAlert,
  Sparkles,
  Star,
  ThumbsDown,
  ThumbsUp,
} from 'lucide-react';
import { api } from '../services/api';
import { addToast } from '../store/slices/uiSlice';
import { PanelSkeleton } from '../components/common/Skeletons';
import { DataSourceBadge, EmptyState, ErrorState } from '../components/common/StateBlocks';
import { Card, CardBody, CardHeader } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { formatPrice } from '../utils/formatPrice';

export default function ReviewAnalyzerPage() {
  const dispatch = useDispatch();
  const [searchParams, setSearchParams] = useSearchParams();
  const providers = useSelector((state) => state.auth.providers);
  const initialProductId = searchParams.get('productId') || '';

  const [catalog, setCatalog] = useState([]);
  const [loadingCatalog, setLoadingCatalog] = useState(true);
  const [catalogError, setCatalogError] = useState('');
  const [productSearch, setProductSearch] = useState('');

  const [selectedProductId, setSelectedProductId] = useState(initialProductId);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [analysis, setAnalysis] = useState(null);
  const [analysisHistory, setAnalysisHistory] = useState([]);

  const [loadingDetails, setLoadingDetails] = useState(false);
  const [detailsError, setDetailsError] = useState('');
  const [analyzing, setAnalyzing] = useState(false);

  const loadCatalog = useCallback(async (searchQuery = '') => {
    setLoadingCatalog(true);
    setCatalogError('');
    try {
      const res = await api.get('/products', {
        params: {
          ...(searchQuery.trim() ? { search: searchQuery.trim() } : {}),
          limit: 40,
          sort: 'popular',
        },
      });
      const prods = res.data.data.products || [];
      setCatalog(prods);
      setSelectedProductId((prev) => prev || initialProductId || prods[0]?._id || '');
    } catch (err) {
      setCatalogError(err.message || 'Unable to load catalog products');
    } finally {
      setLoadingCatalog(false);
    }
  }, [initialProductId]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadCatalog(productSearch);
    }, 250);
    return () => clearTimeout(timer);
  }, [loadCatalog, productSearch]);

  const loadProductAnalysis = useCallback(async (productId) => {
    if (!productId) {
      setSelectedProduct(null);
      setReviews([]);
      setAnalysis(null);
      setAnalysisHistory([]);
      return;
    }
    setLoadingDetails(true);
    setDetailsError('');
    try {
      const [prodRes, histRes] = await Promise.all([
        api.get(`/products/${productId}`),
        api.get(`/ai/reviews/${productId}/history`),
      ]);
      const prod = prodRes.data.data.product;
      const revs = prodRes.data.data.reviews || [];
      const hist = histRes.data.data.analyses || [];
      setSelectedProduct(prod);
      setReviews(revs);
      setAnalysisHistory(hist);
      setAnalysis(hist[0] || null);
    } catch (err) {
      setDetailsError(err.message || 'Unable to load product reviews');
    } finally {
      setLoadingDetails(false);
    }
  }, []);

  useEffect(() => {
    if (selectedProductId) {
      loadProductAnalysis(selectedProductId);
    }
  }, [selectedProductId, loadProductAnalysis]);

  const handleSelectProduct = (productId) => {
    setSelectedProductId(productId);
    if (productId) {
      setSearchParams({ productId });
    } else {
      setSearchParams({});
    }
  };

  const handleRunAnalysis = async (forceRefresh = false) => {
    if (!selectedProductId) return;
    setAnalyzing(true);
    setDetailsError('');
    try {
      const res = await api.post(
        `/ai/reviews/${selectedProductId}/analyze`,
        {},
        { params: forceRefresh ? { refresh: 'true' } : {} }
      );
      const result = res.data.data.analysis;
      setAnalysis(result);
      setAnalysisHistory((prev) => [result, ...prev.filter((a) => a._id !== result._id)]);
      dispatch(
        addToast({
          type: 'success',
          title: res.data.data.fromCache
            ? 'Loaded cached AI review analysis'
            : 'AI review analysis complete',
        })
      );
    } catch (err) {
      setDetailsError(err.message || 'Analysis request failed');
      dispatch(addToast({ type: 'error', title: 'Analysis failed', message: err.message }));
    } finally {
      setAnalyzing(false);
    }
  };

  const filteredCatalog = useMemo(() => {
    const q = productSearch.trim().toLowerCase();
    if (!q) return catalog;
    return catalog.filter(
      (p) =>
        p.name?.toLowerCase().includes(q) ||
        p.brand?.toLowerCase().includes(q) ||
        p.categoryName?.toLowerCase().includes(q)
    );
  }, [catalog, productSearch]);

  const positiveReviews = useMemo(
    () => reviews.filter((r) => (r.rating || 0) >= 4).slice(0, 3),
    [reviews]
  );

  const negativeReviews = useMemo(
    () => reviews.filter((r) => (r.rating || 0) <= 3).slice(0, 3),
    [reviews]
  );

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">
      {/* 1. Professional Analysis Header */}
      <div className="flex flex-col justify-between gap-4 border-b border-line pb-5 lg:flex-row lg:items-end">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="brand">AI Review Intelligence</Badge>
            <Badge variant={providers?.geminiConfigured ? 'success' : 'warning'}>
              {providers?.geminiConfigured ? 'Gemini AI Active' : 'Heuristic Fallback Mode'}
            </Badge>
          </div>
          <h1 className="mt-2 text-2xl font-bold tracking-tight text-ink sm:text-3xl">
            AI Review Analyzer
          </h1>
          <p className="mt-1 text-sm text-ink-secondary">
            Evaluate sentiment distribution, surface real buyer pros and cons, identify common
            complaints, and inspect statistical review integrity signals.
          </p>
        </div>

        {selectedProduct && (
          <div className="flex flex-wrap items-center gap-2.5">
            <Button to={`/products/${selectedProduct._id}`} variant="secondary">
              View Product Page
              <ArrowUpRight className="h-4 w-4" />
            </Button>
            <Button
              type="button"
              variant="primary"
              onClick={() => handleRunAnalysis(Boolean(analysis))}
              disabled={analyzing || loadingDetails}
            >
              <Sparkles className="h-4 w-4" />
              {analyzing
                ? 'Analyzing Reviews...'
                : analysis
                ? 'Re-Analyze Reviews'
                : 'Run AI Analysis'}
            </Button>
          </div>
        )}
      </div>

      {/* 2. Product Selection & Search */}
      <Card>
        <CardHeader
          icon={Search}
          title="Select Product to Analyze"
          subtitle="Search the catalog or pick a product to inspect customer review intelligence"
        />
        <CardBody className="space-y-4">
          {loadingCatalog && catalog.length === 0 ? (
            <PanelSkeleton rows={2} />
          ) : catalogError ? (
            <ErrorState message={catalogError} onRetry={loadCatalog} />
          ) : (
            <>
              <div className="grid gap-3 md:grid-cols-12">
                <div className="relative md:col-span-5">
                  <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-ink-muted" />
                  <input
                    type="text"
                    value={productSearch}
                    onChange={(e) => setProductSearch(e.target.value)}
                    placeholder="Filter catalog by name, brand, or category..."
                    className="w-full rounded-xl border border-line bg-canvas py-2 pl-9 pr-3 text-sm text-ink placeholder:text-ink-muted focus:border-brand focus:bg-surface focus:outline-none"
                  />
                </div>

                <div className="md:col-span-5">
                  <select
                    aria-label="Choose product for review analysis"
                    value={selectedProductId}
                    onChange={(e) => handleSelectProduct(e.target.value)}
                    className="w-full rounded-xl border border-line bg-canvas px-3 py-2 text-sm text-ink focus:border-brand focus:bg-surface focus:outline-none"
                  >
                    <option value="">Select a product...</option>
                    {filteredCatalog.map((p) => (
                      <option key={p._id} value={p._id}>
                        {p.name} — {formatPrice(p.currentPrice, p.currency)} (
                        {(p.reviewCount || 0) > 0 ? `${p.reviewCount} reviews` : 'No reviews yet'})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="md:col-span-2">
                  <Button
                    type="button"
                    variant="primary"
                    onClick={() => handleRunAnalysis(false)}
                    disabled={!selectedProductId || analyzing || loadingDetails}
                    className="w-full"
                  >
                    <Sparkles className="h-4 w-4" />
                    {analyzing ? 'Running...' : 'Analyze'}
                  </Button>
                </div>
              </div>

              {filteredCatalog.length === 0 ? (
                <p className="text-xs text-ink-secondary">
                  No catalog products match &ldquo;{productSearch}&rdquo;. Try a broader keyword.
                </p>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {filteredCatalog.slice(0, 6).map((p) => {
                    const active = p._id === selectedProductId;
                    return (
                      <button
                        key={p._id}
                        type="button"
                        onClick={() => handleSelectProduct(p._id)}
                        className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-medium transition ${
                          active
                            ? 'border-brand bg-brand-soft font-semibold text-brand'
                            : 'border-line bg-canvas text-ink-secondary hover:border-brand-border hover:bg-surface hover:text-ink'
                        }`}
                      >
                        <span className="max-w-[180px] truncate">{p.name}</span>
                        <span className="text-[11px] opacity-75">
                          {formatPrice(p.currentPrice, p.currency)}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </>
          )}
        </CardBody>
      </Card>

      {/* 3. Selected Product Summary + Analysis Content */}
      {!selectedProductId ? (
        <EmptyState
          icon={Sparkles}
          title="Choose a product to begin analysis"
          description="Select any catalog item above to summarize customer reviews, pros/cons, common complaints, and suspicious pattern indicators."
        />
      ) : loadingDetails ? (
        <div className="space-y-4">
          <PanelSkeleton rows={4} />
          <PanelSkeleton rows={5} />
        </div>
      ) : detailsError && !selectedProduct ? (
        <ErrorState message={detailsError} onRetry={() => loadProductAnalysis(selectedProductId)} />
      ) : (
        selectedProduct && (
          <div className="space-y-6">
            {/* Selected Product Banner */}
            <Card>
              <CardBody className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                <div className="flex items-center gap-4">
                  <div className="h-16 w-16 shrink-0 overflow-hidden rounded-xl border border-line bg-canvas">
                    {selectedProduct.images?.[0] ? (
                      <img
                        src={selectedProduct.images[0]}
                        alt={selectedProduct.name}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center bg-brand-soft text-xs font-bold text-brand">
                        {selectedProduct.brand}
                      </div>
                    )}
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="brand" className="uppercase">
                        {selectedProduct.brand}
                      </Badge>
                      <span className="text-xs text-ink-secondary">
                        {selectedProduct.categoryName}
                      </span>
                      <DataSourceBadge source={selectedProduct.dataSource} />
                    </div>
                    <Link
                      to={`/products/${selectedProduct._id}`}
                      className="mt-1 block truncate text-base font-bold text-ink transition hover:text-brand"
                    >
                      {selectedProduct.name}
                    </Link>
                    <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-ink-secondary">
                      <span className="font-bold text-ink">
                        {formatPrice(selectedProduct.currentPrice, selectedProduct.currency)}
                      </span>
                      <span className="inline-flex items-center gap-1 font-semibold text-amber-700">
                        <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                        {selectedProduct.averageRating?.toFixed(1) || '0.0'}
                      </span>
                      <span>{reviews.length} review(s) available</span>
                    </div>
                  </div>
                </div>

                {analysis && (
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant={analysis.providerMode === 'gemini' ? 'brand' : 'warning'}>
                      Engine:{' '}
                      {analysis.providerMode === 'gemini' ? 'Gemini AI' : 'Heuristic Fallback'}
                    </Badge>
                    <Badge variant="neutral">
                      {analysis.reviewCountAnalyzed || reviews.length} reviews analyzed
                    </Badge>
                  </div>
                )}
              </CardBody>
            </Card>

            {detailsError && (
              <ErrorState
                title="Analysis error"
                message={detailsError}
                onRetry={() => handleRunAnalysis(false)}
              />
            )}

            {analyzing ? (
              <Card>
                <CardBody className="space-y-4 py-8">
                  <div className="flex items-center justify-center gap-2 text-sm font-semibold text-brand">
                    <Sparkles className="h-4 w-4 animate-pulse" />
                    Analyzing customer reviews and detecting patterns...
                  </div>
                  <PanelSkeleton rows={4} />
                </CardBody>
              </Card>
            ) : !analysis ? (
              <EmptyState
                icon={Sparkles}
                title="No AI analysis saved yet for this product"
                description="Run the AI Review Analyzer to generate a sentiment breakdown, pros and cons, common complaints, and suspicious pattern indicators."
                action={
                  <Button
                    type="button"
                    variant="primary"
                    onClick={() => handleRunAnalysis(false)}
                  >
                    <Sparkles className="h-4 w-4" />
                    Run AI Review Analyzer
                  </Button>
                }
              />
            ) : (
              <>
                {/* 4. Sentiment Score, Distribution & AI Buying Verdict */}
                <div className="grid gap-6 lg:grid-cols-12">
                  <Card className="lg:col-span-5 border-brand-border bg-brand-soft/40">
                    <CardBody className="space-y-3 p-5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold uppercase tracking-wider text-brand">
                          AI Buying Verdict
                        </span>
                        <span className="rounded-full bg-surface px-2.5 py-0.5 text-xs font-semibold text-brand ring-1 ring-brand-border">
                          {analysis.buyingVerdict?.confidence}% confidence
                        </span>
                      </div>

                      <h2 className="text-2xl font-bold tracking-tight text-ink">
                        {analysis.buyingVerdict?.verdict}
                      </h2>
                      <p className="text-sm leading-relaxed text-ink-secondary">
                        {analysis.buyingVerdict?.summary}
                      </p>

                      {analysis.buyingVerdict?.idealFor?.length > 0 && (
                        <div className="rounded-xl border border-emerald-200 bg-surface p-3 text-xs">
                          <span className="font-bold text-success">Ideal for: </span>
                          <span className="text-ink-secondary">
                            {analysis.buyingVerdict.idealFor.join(' • ')}
                          </span>
                        </div>
                      )}

                      {analysis.buyingVerdict?.avoidIf?.length > 0 && (
                        <div className="rounded-xl border border-amber-200 bg-surface p-3 text-xs">
                          <span className="font-bold text-amber-700">Avoid if: </span>
                          <span className="text-ink-secondary">
                            {analysis.buyingVerdict.avoidIf.join(' • ')}
                          </span>
                        </div>
                      )}
                    </CardBody>
                  </Card>

                  <Card className="lg:col-span-7">
                    <CardHeader
                      title="Sentiment Score & Distribution"
                      subtitle="Overall review polarity weighted across customer feedback"
                      action={
                        <Badge variant="brand" className="capitalize">
                          {analysis.sentiment?.label} ({analysis.sentiment?.score}/100)
                        </Badge>
                      }
                    />
                    <CardBody className="space-y-5">
                      <p className="text-sm leading-relaxed text-ink-secondary">
                        {analysis.summary}
                      </p>

                      <div>
                        <div className="flex h-3.5 w-full overflow-hidden rounded-full bg-line">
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

                        <div className="mt-3 grid grid-cols-3 gap-3 text-center">
                          <div className="rounded-xl border border-line bg-canvas p-2.5">
                            <p className="text-[11px] font-medium text-ink-secondary">Positive</p>
                            <p className="text-base font-bold text-success">
                              {analysis.sentiment?.positivePct || 0}%
                            </p>
                          </div>
                          <div className="rounded-xl border border-line bg-canvas p-2.5">
                            <p className="text-[11px] font-medium text-ink-secondary">Neutral</p>
                            <p className="text-base font-bold text-amber-600">
                              {analysis.sentiment?.neutralPct || 0}%
                            </p>
                          </div>
                          <div className="rounded-xl border border-line bg-canvas p-2.5">
                            <p className="text-[11px] font-medium text-ink-secondary">Negative</p>
                            <p className="text-base font-bold text-rose-600">
                              {analysis.sentiment?.negativePct || 0}%
                            </p>
                          </div>
                        </div>
                      </div>
                    </CardBody>
                  </Card>
                </div>

                {/* 5. Pros, Cons & Common Complaints */}
                <div className="grid gap-6 md:grid-cols-3">
                  <Card className="border-emerald-200 bg-success-soft/35">
                    <CardHeader
                      icon={ThumbsUp}
                      title="Key Pros"
                      subtitle="Frequently praised strengths"
                    />
                    <CardBody>
                      {analysis.pros?.length > 0 ? (
                        <ul className="space-y-2 text-xs text-ink-secondary">
                          {analysis.pros.map((pro, i) => (
                            <li key={i} className="flex items-start gap-2">
                              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-success" />
                              <span>{pro}</span>
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="text-xs text-ink-muted">No pros extracted.</p>
                      )}
                    </CardBody>
                  </Card>

                  <Card className="border-rose-200 bg-rose-50/50">
                    <CardHeader
                      icon={ThumbsDown}
                      title="Key Cons"
                      subtitle="Reported trade-offs & drawbacks"
                    />
                    <CardBody>
                      {analysis.cons?.length > 0 ? (
                        <ul className="space-y-2 text-xs text-ink-secondary">
                          {analysis.cons.map((con, i) => (
                            <li key={i} className="flex items-start gap-2">
                              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                              <span>{con}</span>
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="text-xs text-ink-muted">No cons extracted.</p>
                      )}
                    </CardBody>
                  </Card>

                  <Card>
                    <CardHeader
                      title="Common Customer Complaints"
                      subtitle="Recurring issues across buyer reviews"
                    />
                    <CardBody>
                      {analysis.commonComplaints?.length > 0 ? (
                        <ul className="space-y-3 text-xs">
                          {analysis.commonComplaints.map((c, i) => (
                            <li
                              key={i}
                              className="rounded-xl border border-line bg-canvas p-3"
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className="font-semibold text-ink">{c.topic}</span>
                                <Badge variant="neutral" className="uppercase">
                                  {c.frequency}
                                </Badge>
                              </div>
                              <p className="mt-1 text-ink-secondary">{c.detail}</p>
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="text-xs text-ink-muted">
                          No recurring customer complaints identified.
                        </p>
                      )}
                    </CardBody>
                  </Card>
                </div>

                {/* 6. Positive & Negative Review Insights */}
                <div className="grid gap-6 lg:grid-cols-2">
                  <Card>
                    <CardHeader
                      icon={ThumbsUp}
                      title={`Positive Review Insights (${positiveReviews.length})`}
                      subtitle="Verified high-rated buyer excerpts"
                    />
                    <CardBody>
                      {positiveReviews.length > 0 ? (
                        <div className="space-y-3">
                          {positiveReviews.map((rev) => (
                            <div
                              key={rev._id}
                              className="rounded-xl border border-line bg-canvas p-3.5"
                            >
                              <div className="flex items-center justify-between gap-2">
                                <div className="flex items-center gap-2">
                                  <span className="text-xs font-bold text-ink">
                                    {rev.authorName}
                                  </span>
                                  {rev.verifiedPurchase && (
                                    <Badge variant="success">Verified</Badge>
                                  )}
                                </div>
                                <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-700">
                                  <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                                  {rev.rating}/5
                                </span>
                              </div>
                              <p className="mt-1 text-xs font-semibold text-ink">{rev.title}</p>
                              <p className="mt-0.5 text-xs leading-relaxed text-ink-secondary">
                                {rev.comment}
                              </p>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <p className="text-xs text-ink-muted">
                          No positive (4–5 star) reviews recorded for this product yet.
                        </p>
                      )}
                    </CardBody>
                  </Card>

                  <Card>
                    <CardHeader
                      icon={ThumbsDown}
                      title={`Negative & Critical Insights (${negativeReviews.length})`}
                      subtitle="Lower-rated customer feedback (1–3 stars)"
                    />
                    <CardBody>
                      {negativeReviews.length > 0 ? (
                        <div className="space-y-3">
                          {negativeReviews.map((rev) => (
                            <div
                              key={rev._id}
                              className="rounded-xl border border-line bg-canvas p-3.5"
                            >
                              <div className="flex items-center justify-between gap-2">
                                <div className="flex items-center gap-2">
                                  <span className="text-xs font-bold text-ink">
                                    {rev.authorName}
                                  </span>
                                  {rev.verifiedPurchase && (
                                    <Badge variant="neutral">Verified</Badge>
                                  )}
                                </div>
                                <span className="inline-flex items-center gap-1 text-xs font-bold text-rose-700">
                                  <Star className="h-3.5 w-3.5 fill-rose-400 text-rose-400" />
                                  {rev.rating}/5
                                </span>
                              </div>
                              <p className="mt-1 text-xs font-semibold text-ink">{rev.title}</p>
                              <p className="mt-0.5 text-xs leading-relaxed text-ink-secondary">
                                {rev.comment}
                              </p>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <p className="text-xs text-ink-muted">
                          No critical (1–3 star) customer reviews recorded for this product.
                        </p>
                      )}
                    </CardBody>
                  </Card>
                </div>

                {/* 7. Suspicious Review Pattern Indicators + Analysis Disclaimer */}
                <Card
                  className={
                    analysis.suspiciousPatterns?.riskLevel === 'elevated'
                      ? 'border-amber-300 bg-warning-soft/45'
                      : ''
                  }
                >
                  <CardHeader
                    icon={ShieldAlert}
                    title="Suspicious Review Pattern Indicators"
                    subtitle="Automated pattern checks across phrasing, timing, and rating spikes"
                    action={
                      <Badge
                        variant={
                          analysis.suspiciousPatterns?.riskLevel === 'elevated'
                            ? 'warning'
                            : 'neutral'
                        }
                        className="uppercase"
                      >
                        Risk: {analysis.suspiciousPatterns?.riskLevel || 'low'} (
                        {analysis.suspiciousPatterns?.flaggedReviewCount || 0} flagged)
                      </Badge>
                    }
                  />
                  <CardBody className="space-y-4">
                    {analysis.suspiciousPatterns?.indicators?.length > 0 ? (
                      <ul className="list-disc space-y-1.5 pl-5 text-xs text-ink-secondary">
                        {analysis.suspiciousPatterns.indicators.map((ind, i) => (
                          <li key={i}>{ind}</li>
                        ))}
                      </ul>
                    ) : (
                      <p className="text-xs text-ink-secondary">
                        No unusual review clustering or repetitive phrasing indicators detected.
                      </p>
                    )}

                    <div className="rounded-xl border border-line bg-canvas p-3.5 text-xs text-ink-secondary">
                      <span className="font-semibold text-ink">Analysis Disclaimer: </span>
                      {analysis.suspiciousPatterns?.disclaimer ||
                        'TrustCart pattern indicators highlight statistical or linguistic anomalies for transparency and never claim that any review is definitively fake.'}
                    </div>

                    {analysisHistory.length > 1 && (
                      <div className="flex flex-wrap items-center gap-2 border-t border-line pt-3 text-xs text-ink-secondary">
                        <History className="h-3.5 w-3.5 text-brand" />
                        <span>Saved snapshots ({analysisHistory.length}):</span>
                        {analysisHistory.slice(0, 5).map((snap, idx) => (
                          <button
                            key={snap._id || idx}
                            type="button"
                            onClick={() => setAnalysis(snap)}
                            className={`rounded-lg border px-2.5 py-1 text-[11px] font-medium transition ${
                              analysis?._id === snap._id
                                ? 'border-brand bg-brand-soft text-brand'
                                : 'border-line bg-surface text-ink-secondary hover:bg-canvas'
                            }`}
                          >
                            {new Date(snap.createdAt).toLocaleDateString()} •{' '}
                            {snap.sentiment?.score}/100
                          </button>
                        ))}
                      </div>
                    )}
                  </CardBody>
                </Card>
              </>
            )}
          </div>
        )
      )}
    </div>
  );
}
