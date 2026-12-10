import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import {
  Award,
  Check,
  CheckCircle2,
  GitCompare,
  Plus,
  SlidersHorizontal,
  Sparkles,
  Star,
  Tag,
  Trash2,
  TrendingDown,
  XCircle,
} from 'lucide-react';
import { api } from '../services/api';
import {
  clearCompare,
  removeCompareProduct,
  toggleCompareProduct,
} from '../store/slices/compareSlice';
import { addToast } from '../store/slices/uiSlice';
import { DataSourceBadge, EmptyState } from '../components/common/StateBlocks';
import { Card, CardBody, CardHeader } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { formatPrice } from '../utils/formatPrice';

const PRIORITY_CHOICES = ['value', 'price', 'rating', 'battery', 'performance', 'portability'];

export default function ComparePage() {
  const dispatch = useDispatch();
  const compareItems = useSelector((state) => state.compare.items);
  const user = useSelector((state) => state.auth.user);

  const [catalog, setCatalog] = useState([]);
  const [catalogSearch, setCatalogSearch] = useState('');
  const [selectedToAdd, setSelectedToAdd] = useState('');
  const [priorities, setPriorities] = useState(
    user?.preferences?.priorities || ['value', 'rating', 'price']
  );
  const [reportData, setReportData] = useState(null);
  const [loadingReport, setLoadingReport] = useState(false);
  const [onlyDifferences, setOnlyDifferences] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      api
        .get('/products', {
          params: {
            ...(catalogSearch.trim() ? { search: catalogSearch.trim() } : {}),
            limit: 40,
            sort: 'popular',
          },
        })
        .then((res) => setCatalog(res.data.data.products || []))
        .catch((err) =>
          dispatch(addToast({ type: 'error', title: 'Catalog load failed', message: err.message }))
        );
    }, 200);
    return () => clearTimeout(timer);
  }, [dispatch, catalogSearch]);

  const togglePriority = (p) => {
    if (priorities.includes(p)) {
      if (priorities.length === 1) return;
      setPriorities(priorities.filter((x) => x !== p));
    } else if (priorities.length < 5) {
      setPriorities([...priorities, p]);
    }
  };

  const handleAddProduct = () => {
    if (!selectedToAdd) return;
    const prod = catalog.find((p) => p._id === selectedToAdd);
    if (!prod) return;
    if (compareItems.some((c) => c._id === prod._id)) return;
    if (compareItems.length >= 4) {
      dispatch(addToast({ type: 'warning', title: 'Maximum 4 products can be compared' }));
      return;
    }
    dispatch(toggleCompareProduct(prod));
    setReportData(null);
    setSelectedToAdd('');
  };

  const handleRunComparison = async () => {
    if (compareItems.length < 2) {
      dispatch(addToast({ type: 'warning', title: 'Select at least 2 products to compare' }));
      return;
    }
    setLoadingReport(true);
    try {
      const res = await api.post('/ai/compare', {
        productIds: compareItems.map((c) => c._id),
        priorities,
      });
      setReportData(res.data.data);
      dispatch(addToast({ type: 'success', title: 'AI comparison report generated' }));
    } catch (err) {
      dispatch(addToast({ type: 'error', title: 'Comparison failed', message: err.message }));
    } finally {
      setLoadingReport(false);
    }
  };

  // Enrich Redux/localStorage items with full catalog fields (specs, originalPrice, currency, reviewCount)
  const comparedProducts = useMemo(() => {
    if (reportData?.products?.length) return reportData.products;
    const catalogById = new Map(catalog.map((p) => [p._id, p]));
    return compareItems.map((item) => {
      const full = catalogById.get(item._id);
      if (!full) return item;
      return {
        ...full,
        ...item,
        specifications: full.specifications || item.specifications,
        originalPrice: full.originalPrice ?? item.originalPrice,
        currency: full.currency || item.currency || 'INR',
        reviewCount: full.reviewCount ?? item.reviewCount,
        description: full.description || item.description,
        dataSource: full.dataSource || item.dataSource,
      };
    });
  }, [reportData, catalog, compareItems]);

  const specKeys = useMemo(() => {
    if (reportData?.specificationKeys?.length) return reportData.specificationKeys;
    const keys = new Set();
    for (const p of comparedProducts) {
      if (p.specifications) {
        for (const k of Object.keys(p.specifications)) {
          keys.add(k);
        }
      }
    }
    return Array.from(keys);
  }, [reportData, comparedProducts]);

  // Price, rating, and value comparison analytics derived strictly from selected products
  const metrics = useMemo(() => {
    if (comparedProducts.length === 0) {
      return {
        sameCurrency: false,
        currency: 'INR',
        minPrice: null,
        maxPrice: null,
        priceSpread: 0,
        maxRating: null,
        minRating: null,
        lowestPriceId: null,
        highestRatedId: null,
        bestValueId: null,
        aiWinnerId: null,
      };
    }

    const currencies = new Set(comparedProducts.map((p) => p.currency || 'INR'));
    const sameCurrency = currencies.size === 1;
    const currency = sameCurrency ? comparedProducts[0]?.currency || 'INR' : 'INR';

    const priced = comparedProducts.filter((p) => typeof p.currentPrice === 'number');
    const minPrice = priced.length ? Math.min(...priced.map((p) => p.currentPrice)) : null;
    const maxPrice = priced.length ? Math.max(...priced.map((p) => p.currentPrice)) : null;
    const priceSpread =
      sameCurrency && minPrice !== null && maxPrice !== null ? maxPrice - minPrice : 0;

    const rated = comparedProducts.filter((p) => typeof p.averageRating === 'number');
    const maxRating = rated.length ? Math.max(...rated.map((p) => p.averageRating)) : null;
    const minRating = rated.length ? Math.min(...rated.map((p) => p.averageRating)) : null;

    const lowestPriceProd =
      sameCurrency && minPrice !== null && maxPrice !== null && minPrice < maxPrice
        ? priced.find((p) => p.currentPrice === minPrice)
        : null;

    const highestRatedProd =
      maxRating !== null && minRating !== null && maxRating > minRating
        ? rated.find((p) => p.averageRating === maxRating)
        : null;

    let bestValueProd = null;
    if (sameCurrency && comparedProducts.length >= 2 && priced.length >= 2) {
      bestValueProd = [...priced].sort((a, b) => {
        const scoreA = ((a.averageRating || 3) * 100) / Math.max(a.currentPrice, 1);
        const scoreB = ((b.averageRating || 3) * 100) / Math.max(b.currentPrice, 1);
        return scoreB - scoreA;
      })[0];
    }

    const aiWinnerName = reportData?.aiReport?.winnerName;
    const aiWinnerProd = aiWinnerName
      ? comparedProducts.find(
          (p) =>
            p._id === reportData?.aiReport?.winnerId ||
            p.name?.toLowerCase() === aiWinnerName.toLowerCase()
        )
      : null;

    return {
      sameCurrency,
      currency,
      minPrice,
      maxPrice,
      priceSpread,
      maxRating,
      minRating,
      lowestPriceId: lowestPriceProd?._id || null,
      highestRatedId: highestRatedProd?._id || null,
      bestValueId: bestValueProd?._id || null,
      aiWinnerId: aiWinnerProd?._id || null,
    };
  }, [comparedProducts, reportData]);

  const breakdownById = useMemo(() => {
    const map = new Map();
    for (const pb of reportData?.aiReport?.productBreakdown || []) {
      map.set(pb.productId, pb);
    }
    return map;
  }, [reportData]);

  const isRowDifferent = (values) => {
    if (comparedProducts.length < 2) return false;
    const normalized = values.map((v) =>
      v === undefined || v === null || v === '' ? '—' : String(v).trim().toLowerCase()
    );
    return new Set(normalized).size > 1;
  };

  const diffSpecKeys = useMemo(() => {
    if (!onlyDifferences || comparedProducts.length < 2) return specKeys;
    return specKeys.filter((key) =>
      isRowDifferent(comparedProducts.map((p) => p.specifications?.[key]))
    );
  }, [specKeys, onlyDifferences, comparedProducts]);

  const differingSpecCount = useMemo(() => {
    if (comparedProducts.length < 2) return 0;
    return specKeys.filter((key) =>
      isRowDifferent(comparedProducts.map((p) => p.specifications?.[key]))
    ).length;
  }, [specKeys, comparedProducts]);

  const sideGridColsClass =
    comparedProducts.length === 1
      ? 'sm:grid-cols-1 max-w-md'
      : comparedProducts.length === 2
      ? 'sm:grid-cols-2'
      : comparedProducts.length === 3
      ? 'sm:grid-cols-2 lg:grid-cols-3'
      : 'sm:grid-cols-2 xl:grid-cols-4';

  const lowestPriceProduct = comparedProducts.find((p) => p._id === metrics.lowestPriceId);
  const highestRatedProduct = comparedProducts.find((p) => p._id === metrics.highestRatedId);
  const bestValueProduct = comparedProducts.find((p) => p._id === metrics.bestValueId);

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">
      {/* 1. Premium Comparison Page Header */}
      <div className="flex flex-col justify-between gap-4 border-b border-line pb-5 lg:flex-row lg:items-end">
        <div>
          <Badge variant="brand">AI Comparison Studio</Badge>
          <h1 className="mt-2 text-2xl font-bold tracking-tight text-ink sm:text-3xl">
            Product Comparison Studio
          </h1>
          <p className="mt-1 text-sm text-ink-secondary">
            Compare 2 to 4 products side by side across price savings, specifications, ratings, and
            AI-personalized priorities.
          </p>
        </div>

        <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
          <input
            type="text"
            value={catalogSearch}
            onChange={(e) => setCatalogSearch(e.target.value)}
            placeholder="Filter catalog..."
            aria-label="Filter products to compare"
            className="w-full rounded-xl border border-line bg-surface px-3 py-2 text-sm text-ink placeholder:text-ink-muted focus:border-brand focus:outline-none sm:w-44"
          />
          <select
            aria-label="Select product to add to comparison"
            value={selectedToAdd}
            onChange={(e) => setSelectedToAdd(e.target.value)}
            className="w-full rounded-xl border border-line bg-surface px-3 py-2 text-sm text-ink focus:border-brand focus:outline-none sm:w-64"
          >
            <option value="">+ Add product to compare...</option>
            {catalog
              .filter((p) => !compareItems.some((c) => c._id === p._id))
              .map((p) => (
                <option key={p._id} value={p._id}>
                  {p.name} ({formatPrice(p.currentPrice, p.currency)})
                </option>
              ))}
          </select>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="primary"
              onClick={handleAddProduct}
              disabled={!selectedToAdd || compareItems.length >= 4}
            >
              <Plus className="h-4 w-4" />
              Add ({compareItems.length}/4)
            </Button>
            {compareItems.length > 0 && (
              <Button
                type="button"
                variant="secondary"
                onClick={() => {
                  dispatch(clearCompare());
                  setReportData(null);
                }}
              >
                Clear All
              </Button>
            )}
          </div>
        </div>
      </div>

      {/* 2. Priority Selector + Generate AI Report */}
      <Card>
        <CardBody className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div className="flex flex-wrap items-center gap-2">
            <span className="mr-1 text-xs font-bold uppercase tracking-wide text-ink-secondary">
              Your Priorities:
            </span>
            {PRIORITY_CHOICES.map((p) => {
              const active = priorities.includes(p);
              return (
                <button
                  key={p}
                  type="button"
                  onClick={() => togglePriority(p)}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold capitalize transition ${
                    active
                      ? 'bg-brand text-white shadow-sm'
                      : 'border border-line bg-canvas text-ink-secondary hover:border-brand-border hover:bg-brand-soft hover:text-brand'
                  }`}
                >
                  {active && <Check className="h-3 w-3" />}
                  {p}
                </button>
              );
            })}
          </div>

          <Button
            type="button"
            variant="primary"
            onClick={handleRunComparison}
            disabled={loadingReport || compareItems.length < 2}
            className="shrink-0"
          >
            <Sparkles className="h-4 w-4" />
            {loadingReport ? 'Generating Report...' : 'Generate AI Comparison Report'}
          </Button>
        </CardBody>
      </Card>

      {compareItems.length === 0 ? (
        <EmptyState
          icon={GitCompare}
          title="No products selected for comparison"
          description="Use the selector above or click the compare icon on any product card to compare 2–4 items side by side."
          action={
            <Button to="/products" variant="primary">
              Browse Catalog
            </Button>
          }
        />
      ) : (
        <>
          {/* 3. Value & Savings Summary Strip (2+ items) */}
          {comparedProducts.length >= 2 && (
            <div className="grid gap-4 sm:grid-cols-3">
              <Card>
                <CardBody className="flex items-start gap-3 p-4">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-success-soft text-success">
                    <TrendingDown className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-secondary">
                      Price Spread &amp; Savings
                    </p>
                    {metrics.sameCurrency && metrics.priceSpread > 0 ? (
                      <>
                        <p className="mt-0.5 text-base font-bold text-ink">
                          Save up to{' '}
                          <span className="text-success">
                            {formatPrice(metrics.priceSpread, metrics.currency)}
                          </span>
                        </p>
                        <p className="truncate text-xs text-ink-secondary">
                          Lowest: {lowestPriceProduct?.name} (
                          {formatPrice(metrics.minPrice, metrics.currency)})
                        </p>
                      </>
                    ) : (
                      <p className="mt-0.5 text-sm font-semibold text-ink">
                        {metrics.sameCurrency ? 'Equal pricing across items' : 'Mixed currencies'}
                      </p>
                    )}
                  </div>
                </CardBody>
              </Card>

              <Card>
                <CardBody className="flex items-start gap-3 p-4">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-warning-soft text-warning">
                    <Star className="h-5 w-5 fill-amber-400 text-amber-500" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-secondary">
                      Highest Rated
                    </p>
                    {highestRatedProduct ? (
                      <>
                        <p className="mt-0.5 truncate text-base font-bold text-ink">
                          {highestRatedProduct.name}
                        </p>
                        <p className="text-xs text-ink-secondary">
                          {highestRatedProduct.averageRating?.toFixed(1)}/5 (
                          {highestRatedProduct.reviewCount || 0} reviews)
                        </p>
                      </>
                    ) : (
                      <p className="mt-0.5 text-sm font-semibold text-ink">
                        {metrics.maxRating !== null
                          ? `Tied at ${metrics.maxRating.toFixed(1)}/5`
                          : 'No rating differences'}
                      </p>
                    )}
                  </div>
                </CardBody>
              </Card>

              <Card className={reportData?.aiReport ? 'border-brand-border bg-brand-soft/40' : ''}>
                <CardBody className="flex items-start gap-3 p-4">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-soft text-brand">
                    <Award className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-brand">
                      {reportData?.aiReport ? 'AI Recommended Winner' : 'Best Value Leader'}
                    </p>
                    {reportData?.aiReport ? (
                      <>
                        <p className="mt-0.5 truncate text-base font-bold text-ink">
                          {reportData.aiReport.winnerName}
                        </p>
                        <p className="text-xs text-ink-secondary">
                          Matched to: {priorities.join(', ')}
                        </p>
                      </>
                    ) : bestValueProduct ? (
                      <>
                        <p className="mt-0.5 truncate text-base font-bold text-ink">
                          {bestValueProduct.name}
                        </p>
                        <p className="text-xs text-ink-secondary">
                          Highest rating-to-price ratio (
                          {formatPrice(bestValueProduct.currentPrice, bestValueProduct.currency)})
                        </p>
                      </>
                    ) : (
                      <p className="mt-0.5 text-xs text-ink-secondary">
                        Run AI report for personalized winner
                      </p>
                    )}
                  </div>
                </CardBody>
              </Card>
            </div>
          )}

          {/* 4. Side-by-Side Product Comparison Cards */}
          <div className={`grid gap-4 ${sideGridColsClass}`}>
            {comparedProducts.map((p) => {
              const isAiWinner = p._id === metrics.aiWinnerId;
              const isLowestPrice = p._id === metrics.lowestPriceId;
              const isBestValue = p._id === metrics.bestValueId && !isAiWinner;
              const isHighestRated = p._id === metrics.highestRatedId;
              const listSavings =
                p.originalPrice && p.originalPrice > p.currentPrice
                  ? p.originalPrice - p.currentPrice
                  : 0;
              const listSavingsPct =
                listSavings > 0 ? Math.round((listSavings / p.originalPrice) * 100) : 0;
              const savingsVsHighest =
                metrics.sameCurrency &&
                metrics.maxPrice !== null &&
                typeof p.currentPrice === 'number' &&
                metrics.maxPrice > p.currentPrice
                  ? metrics.maxPrice - p.currentPrice
                  : 0;
              const aiBreakdown = breakdownById.get(p._id);

              return (
                <Card
                  key={p._id}
                  className={`flex flex-col overflow-hidden transition ${
                    isAiWinner ? 'border-brand ring-2 ring-brand/15' : 'hover:border-brand-border'
                  }`}
                >
                  <div className="relative h-44 overflow-hidden border-b border-line bg-canvas p-3">
                    <Link to={`/products/${p._id}`} className="block h-full w-full">
                      {p.images?.[0] ? (
                        <img
                          src={p.images[0]}
                          alt={p.name}
                          loading="lazy"
                          className="h-full w-full rounded-xl object-cover"
                        />
                      ) : (
                        <div className="flex h-full items-center justify-center rounded-xl bg-brand-soft text-sm font-semibold text-brand">
                          {p.brand}
                        </div>
                      )}
                    </Link>

                    <div className="absolute left-3 top-3 flex flex-wrap gap-1.5 pr-10">
                      {isAiWinner && (
                        <Badge variant="brand" className="shadow-sm">
                          <Award className="mr-1 h-3 w-3" />
                          AI Winner
                        </Badge>
                      )}
                      {isLowestPrice && <Badge variant="success">Lowest Price</Badge>}
                      {isBestValue && !isLowestPrice && <Badge variant="brand">Best Value</Badge>}
                      {isHighestRated && !isAiWinner && <Badge variant="warning">Top Rated</Badge>}
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        dispatch(removeCompareProduct(p._id));
                        setReportData(null);
                      }}
                      className="absolute right-3 top-3 rounded-full bg-surface/95 p-1.5 text-ink-muted shadow-sm ring-1 ring-line transition hover:bg-rose-50 hover:text-rose-600"
                      title="Remove from comparison"
                      aria-label={`Remove ${p.name} from comparison`}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <CardBody className="flex flex-1 flex-col p-4">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-semibold uppercase tracking-wide text-brand">
                        {p.brand}
                      </span>
                      <DataSourceBadge source={p.dataSource} />
                    </div>

                    <Link
                      to={`/products/${p._id}`}
                      className="mt-1.5 line-clamp-2 text-sm font-bold text-ink transition hover:text-brand"
                    >
                      {p.name}
                    </Link>
                    <p className="mt-0.5 text-xs text-ink-secondary">{p.categoryName}</p>

                    <div className="mt-3 flex flex-wrap items-baseline gap-2">
                      <span className="text-xl font-bold tracking-tight text-ink">
                        {formatPrice(p.currentPrice, p.currency)}
                      </span>
                      {listSavings > 0 && (
                        <span className="text-xs text-ink-muted line-through">
                          {formatPrice(p.originalPrice, p.currency)}
                        </span>
                      )}
                    </div>

                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                      {listSavings > 0 && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-success-soft px-2 py-0.5 text-[11px] font-semibold text-success">
                          <Tag className="h-3 w-3" />
                          Save {formatPrice(listSavings, p.currency)} (-{listSavingsPct}%)
                        </span>
                      )}
                      {savingsVsHighest > 0 && (
                        <span className="rounded-full bg-brand-soft px-2 py-0.5 text-[11px] font-semibold text-brand">
                          {formatPrice(savingsVsHighest, p.currency)} less than highest
                        </span>
                      )}
                    </div>

                    <div className="mt-3 flex items-center gap-2 text-xs">
                      <span className="inline-flex items-center gap-1 rounded-lg bg-warning-soft px-2 py-0.5 font-bold text-amber-800">
                        <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                        {p.averageRating?.toFixed(1) || '0.0'}
                      </span>
                      <span className="text-ink-secondary">
                        ({p.reviewCount || 0} reviews)
                      </span>
                    </div>

                    {(aiBreakdown?.bestFor || p.description) && (
                      <p className="mt-3 line-clamp-2 text-xs leading-relaxed text-ink-secondary">
                        {aiBreakdown?.bestFor ? (
                          <>
                            <span className="font-semibold text-brand">Best for: </span>
                            {aiBreakdown.bestFor}
                          </>
                        ) : (
                          p.description
                        )}
                      </p>
                    )}

                    <div className="mt-auto border-t border-line/70 pt-3.5">
                      <Button to={`/products/${p._id}`} variant="secondary" size="sm" className="w-full">
                        Inspect Product Details
                      </Button>
                    </div>
                  </CardBody>
                </Card>
              );
            })}
          </div>

          {/* 5. AI Winner & Personalized Comparison Report */}
          {reportData?.aiReport && (
            <Card className="border-brand-border">
              <CardHeader
                icon={Award}
                title={`AI Personalized Winner: ${reportData.aiReport.winnerName}`}
                subtitle={`Ranked for your selected priorities: ${priorities.join(', ')}`}
                action={
                  <Badge variant="brand">
                    {reportData.providerMode === 'gemini' ? 'Gemini AI' : 'Heuristic Fallback'}
                  </Badge>
                }
              />
              <CardBody className="space-y-5">
                <div className="rounded-2xl border border-brand-border bg-brand-soft/60 p-4">
                  <p className="text-sm font-medium text-ink">
                    {reportData.aiReport.executiveSummary}
                  </p>
                  {reportData.aiReport.personalizedReasoning && (
                    <p className="mt-2.5 rounded-xl border border-brand-border/60 bg-surface p-3 text-sm text-ink-secondary">
                      <span className="font-semibold text-brand">Why it wins for you: </span>
                      {reportData.aiReport.personalizedReasoning}
                    </p>
                  )}
                </div>

                {reportData.aiReport.categoryWinners?.length > 0 && (
                  <div>
                    <h3 className="mb-2.5 text-xs font-bold uppercase tracking-wider text-ink-secondary">
                      Category Standouts
                    </h3>
                    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                      {reportData.aiReport.categoryWinners.map((cw, idx) => (
                        <div
                          key={idx}
                          className="rounded-xl border border-line bg-canvas p-3.5"
                        >
                          <p className="text-[11px] font-bold uppercase tracking-wide text-brand">
                            {cw.category}
                          </p>
                          <p className="mt-0.5 text-sm font-bold text-ink">{cw.productName}</p>
                          <p className="mt-1 text-xs text-ink-secondary">{cw.reason}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {reportData.aiReport.productBreakdown?.length > 0 && (
                  <div>
                    <h3 className="mb-2.5 text-xs font-bold uppercase tracking-wider text-ink-secondary">
                      AI Pros &amp; Cons Breakdown
                    </h3>
                    <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-4">
                      {reportData.aiReport.productBreakdown.map((pb) => (
                        <div
                          key={pb.productId}
                          className="rounded-xl border border-line bg-canvas p-4"
                        >
                          <h4 className="text-sm font-bold text-ink">{pb.name}</h4>
                          <p className="mt-1 text-[11px] font-semibold text-success">
                            Best for: {pb.bestFor}
                          </p>

                          <p className="mt-3 text-[11px] font-bold uppercase tracking-wide text-ink-secondary">
                            Pros
                          </p>
                          <ul className="mt-1 space-y-1 text-xs text-ink-secondary">
                            {pb.pros?.map((pro, i) => (
                              <li key={i} className="flex items-start gap-1.5">
                                <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-success" />
                                <span>{pro}</span>
                              </li>
                            ))}
                          </ul>

                          <p className="mt-3 text-[11px] font-bold uppercase tracking-wide text-ink-secondary">
                            Cons
                          </p>
                          <ul className="mt-1 space-y-1 text-xs text-ink-secondary">
                            {pb.cons?.map((con, i) => (
                              <li key={i} className="flex items-start gap-1.5">
                                <XCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-500" />
                                <span>{con}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </CardBody>
            </Card>
          )}

          {/* 6. Detailed Specification & Price Comparison Matrix */}
          <Card>
            <CardHeader
              icon={SlidersHorizontal}
              title="Specification & Value Matrix"
              subtitle={
                comparedProducts.length >= 2
                  ? `${differingSpecCount} of ${specKeys.length} recorded specification(s) differ across selected products`
                  : 'Add at least 2 products to highlight differences'
              }
              action={
                comparedProducts.length >= 2 && (
                  <button
                    type="button"
                    onClick={() => setOnlyDifferences((prev) => !prev)}
                    aria-pressed={onlyDifferences}
                    className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                      onlyDifferences
                        ? 'border-brand bg-brand-soft text-brand'
                        : 'border-line bg-surface text-ink-secondary hover:bg-canvas hover:text-ink'
                    }`}
                  >
                    {onlyDifferences ? 'Showing Differences Only' : 'Highlight Differences Only'}
                  </button>
                )
              }
            />
            <CardBody className="p-0">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[640px] text-left text-sm">
                  <thead className="border-b border-line bg-canvas">
                    <tr>
                      <th className="w-48 px-4 py-3.5 text-xs font-bold uppercase tracking-wide text-ink-secondary">
                        Attribute
                      </th>
                      {comparedProducts.map((p) => (
                        <th key={p._id} className="px-4 py-3.5 align-top">
                          <div className="flex items-start justify-between gap-2">
                            <Link
                              to={`/products/${p._id}`}
                              className="font-bold text-ink transition hover:text-brand"
                            >
                              {p.name}
                            </Link>
                            <button
                              type="button"
                              onClick={() => {
                                dispatch(removeCompareProduct(p._id));
                                setReportData(null);
                              }}
                              className="rounded-lg p-1 text-ink-muted transition hover:bg-surface hover:text-rose-600"
                              title="Remove from comparison"
                              aria-label={`Remove ${p.name}`}
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                          <span className="mt-1 inline-block text-xs font-medium text-ink-secondary">
                            {p.brand} • {p.categoryName}
                          </span>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {/* Price Row */}
                    {(!onlyDifferences ||
                      isRowDifferent(comparedProducts.map((p) => p.currentPrice))) && (
                      <tr
                        className={
                          isRowDifferent(comparedProducts.map((p) => p.currentPrice))
                            ? 'bg-brand-soft/20'
                            : ''
                        }
                      >
                        <td className="px-4 py-3.5 font-semibold text-ink-secondary">
                          <div className="flex items-center gap-2">
                            <span>Current Price</span>
                            {isRowDifferent(comparedProducts.map((p) => p.currentPrice)) && (
                              <span className="rounded bg-brand-soft px-1.5 py-0.5 text-[10px] font-bold uppercase text-brand">
                                Diff
                              </span>
                            )}
                          </div>
                        </td>
                        {comparedProducts.map((p) => {
                          const deltaFromMin =
                            metrics.sameCurrency &&
                            metrics.minPrice !== null &&
                            typeof p.currentPrice === 'number'
                              ? p.currentPrice - metrics.minPrice
                              : 0;
                          return (
                            <td key={p._id} className="px-4 py-3.5">
                              <div className="text-base font-bold text-ink">
                                {formatPrice(p.currentPrice, p.currency)}
                              </div>
                              {p._id === metrics.lowestPriceId ? (
                                <span className="mt-0.5 inline-block text-[11px] font-semibold text-success">
                                  Lowest price
                                </span>
                              ) : deltaFromMin > 0 ? (
                                <span className="mt-0.5 inline-block text-[11px] text-ink-muted">
                                  +{formatPrice(deltaFromMin, p.currency)} vs lowest
                                </span>
                              ) : null}
                            </td>
                          );
                        })}
                      </tr>
                    )}

                    {/* List Discount / Savings Row */}
                    {(!onlyDifferences ||
                      isRowDifferent(
                        comparedProducts.map((p) =>
                          p.originalPrice && p.originalPrice > p.currentPrice
                            ? p.originalPrice - p.currentPrice
                            : 0
                        )
                      )) && (
                      <tr>
                        <td className="px-4 py-3.5 font-semibold text-ink-secondary">
                          Discount Savings
                        </td>
                        {comparedProducts.map((p) => {
                          const disc =
                            p.originalPrice && p.originalPrice > p.currentPrice
                              ? p.originalPrice - p.currentPrice
                              : 0;
                          const pct = disc > 0 ? Math.round((disc / p.originalPrice) * 100) : 0;
                          return (
                            <td key={p._id} className="px-4 py-3.5 text-xs">
                              {disc > 0 ? (
                                <span className="font-semibold text-success">
                                  {formatPrice(disc, p.currency)} off ({pct}%)
                                </span>
                              ) : (
                                <span className="text-ink-muted">—</span>
                              )}
                            </td>
                          );
                        })}
                      </tr>
                    )}

                    {/* Rating & Reviews Row */}
                    {(!onlyDifferences ||
                      isRowDifferent(comparedProducts.map((p) => p.averageRating))) && (
                      <tr
                        className={
                          isRowDifferent(comparedProducts.map((p) => p.averageRating))
                            ? 'bg-brand-soft/20'
                            : ''
                        }
                      >
                        <td className="px-4 py-3.5 font-semibold text-ink-secondary">
                          <div className="flex items-center gap-2">
                            <span>Rating &amp; Reviews</span>
                            {isRowDifferent(comparedProducts.map((p) => p.averageRating)) && (
                              <span className="rounded bg-brand-soft px-1.5 py-0.5 text-[10px] font-bold uppercase text-brand">
                                Diff
                              </span>
                            )}
                          </div>
                        </td>
                        {comparedProducts.map((p) => (
                          <td key={p._id} className="px-4 py-3.5">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="inline-flex items-center gap-1 font-bold text-amber-700">
                                <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
                                {p.averageRating?.toFixed(1) || '0.0'}
                              </span>
                              <span className="text-xs text-ink-secondary">
                                ({p.reviewCount || 0} reviews)
                              </span>
                            </div>
                          </td>
                        ))}
                      </tr>
                    )}

                    {/* Specification Rows */}
                    {diffSpecKeys.length === 0 ? (
                      <tr>
                        <td
                          colSpan={comparedProducts.length + 1}
                          className="px-4 py-6 text-center text-xs text-ink-muted"
                        >
                          {onlyDifferences
                            ? 'No differing specifications detected across the selected products.'
                            : 'No technical specifications recorded for the selected products yet.'}
                        </td>
                      </tr>
                    ) : (
                      diffSpecKeys.map((key) => {
                        const rowDiff = isRowDifferent(
                          comparedProducts.map((p) => p.specifications?.[key])
                        );
                        return (
                          <tr key={key} className={rowDiff ? 'bg-brand-soft/20' : ''}>
                            <td className="px-4 py-3 font-medium text-ink-secondary">
                              <div className="flex items-center gap-2">
                                <span>{key}</span>
                                {rowDiff && (
                                  <span className="rounded bg-brand-soft px-1.5 py-0.5 text-[10px] font-bold uppercase text-brand">
                                    Diff
                                  </span>
                                )}
                              </div>
                            </td>
                            {comparedProducts.map((p) => (
                              <td
                                key={p._id}
                                className={`px-4 py-3 text-xs ${
                                  rowDiff ? 'font-semibold text-ink' : 'text-ink-secondary'
                                }`}
                              >
                                {p.specifications?.[key] || '—'}
                              </td>
                            ))}
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </CardBody>
          </Card>
        </>
      )}
    </div>
  );
}
