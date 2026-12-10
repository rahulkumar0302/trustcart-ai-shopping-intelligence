import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import {
  ArrowUpRight,
  BellPlus,
  BellRing,
  CheckCircle2,
  ExternalLink,
  LineChart as LineChartIcon,
  RefreshCw,
  Search,
  Store,
  TrendingDown,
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
import { addWishlistItem, fetchWishlist } from '../store/slices/wishlistSlice';
import { fetchNotifications } from '../store/slices/notificationsSlice';
import { addToast } from '../store/slices/uiSlice';
import { PanelSkeleton } from '../components/common/Skeletons';
import { DataSourceBadge, EmptyState, ErrorState } from '../components/common/StateBlocks';
import { Card, CardBody, CardHeader } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { formatPrice, getCurrencySymbol } from '../utils/formatPrice';

export default function PriceIntelligencePage() {
  const dispatch = useDispatch();
  const [searchParams, setSearchParams] = useSearchParams();
  const user = useSelector((state) => state.auth.user);
  const { items: wishlistItems, loading: wishlistLoading } = useSelector((state) => state.wishlist);
  const initialProductId = searchParams.get('productId') || '';

  const [catalog, setCatalog] = useState([]);
  const [loadingCatalog, setLoadingCatalog] = useState(true);
  const [catalogError, setCatalogError] = useState('');
  const [productSearch, setProductSearch] = useState('');

  const [selectedProductId, setSelectedProductId] = useState(initialProductId);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [priceIntel, setPriceIntel] = useState(null);
  const [loadingIntel, setLoadingIntel] = useState(false);
  const [intelError, setIntelError] = useState('');

  const [targetPriceInput, setTargetPriceInput] = useState('');
  const [savingAlert, setSavingAlert] = useState(false);
  const [checkingAlerts, setCheckingAlerts] = useState(false);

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

  const loadPriceIntelligence = useCallback(async (productId) => {
    if (!productId) {
      setSelectedProduct(null);
      setPriceIntel(null);
      return;
    }
    setLoadingIntel(true);
    setIntelError('');
    try {
      const [prodRes, intelRes] = await Promise.all([
        api.get(`/products/${productId}`),
        api.get(`/products/${productId}/price-intelligence`),
      ]);
      const prod = prodRes.data.data.product;
      setSelectedProduct(prod);
      setPriceIntel(intelRes.data.data);
      setTargetPriceInput(String(Math.round((prod?.currentPrice || 100) * 0.9)));
    } catch (err) {
      setIntelError(err.message || 'Unable to load price intelligence data');
    } finally {
      setLoadingIntel(false);
    }
  }, []);

  useEffect(() => {
    if (selectedProductId) {
      loadPriceIntelligence(selectedProductId);
    }
  }, [selectedProductId, loadPriceIntelligence]);

  const handleSelectProduct = (productId) => {
    setSelectedProductId(productId);
    if (productId) {
      setSearchParams({ productId });
    } else {
      setSearchParams({});
    }
  };

  const handleSaveTargetAlert = async (e) => {
    e.preventDefault();
    if (!user) {
      dispatch(addToast({ type: 'info', title: 'Sign in required to save target price alerts' }));
      return;
    }
    if (!selectedProduct) return;
    setSavingAlert(true);
    try {
      await dispatch(
        addWishlistItem({
          productId: selectedProduct._id,
          targetPrice: Number(targetPriceInput),
          notifyOnDrop: true,
        })
      ).unwrap();
      dispatch(fetchWishlist());
      dispatch(fetchNotifications());
      dispatch(
        addToast({
          type: 'success',
          title: 'Target price alert saved',
          message: `Monitoring ${selectedProduct.name} for drops to ${formatPrice(
            Number(targetPriceInput),
            selectedProduct.currency
          )} or below.`,
        })
      );
    } catch (err) {
      dispatch(addToast({ type: 'error', title: 'Failed to save alert', message: err.message }));
    } finally {
      setSavingAlert(false);
    }
  };

  const handleRunPriceCheck = async () => {
    if (!user) return;
    setCheckingAlerts(true);
    try {
      const res = await api.post('/wishlist/check-alerts');
      dispatch(fetchWishlist());
      dispatch(fetchNotifications());
      dispatch(
        addToast({
          type: 'info',
          title: 'Price tracking check complete',
          message: `Checked ${res.data.data.checkedItems} item(s); ${res.data.data.alertsTriggered} alert(s) triggered.`,
        })
      );
    } catch (err) {
      dispatch(addToast({ type: 'error', title: 'Price check failed', message: err.message }));
    } finally {
      setCheckingAlerts(false);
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

  const chartData = useMemo(
    () =>
      (priceIntel?.priceHistory || []).map((pt) => ({
        date: new Date(pt.date).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }),
        price: pt.price,
      })),
    [priceIntel]
  );

  const trackedForSelected = useMemo(
    () =>
      wishlistItems.find(
        (w) => String(w.product?._id || w.product) === String(selectedProduct?._id)
      ),
    [wishlistItems, selectedProduct]
  );

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 border-b border-line pb-5 lg:flex-row lg:items-end">
        <div>
          <Badge variant="brand">Price Intelligence</Badge>
          <h1 className="mt-2 text-2xl font-bold tracking-tight text-ink sm:text-3xl">
            Price Intelligence &amp; Tracking
          </h1>
          <p className="mt-1 text-sm text-ink-secondary">
            Inspect 90-day price trends, compare seller offers, set target price alerts, and
            monitor wishlist price tracking status.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {selectedProduct && (
            <Button to={`/products/${selectedProduct._id}`} variant="secondary">
              View Product Page
              <ArrowUpRight className="h-4 w-4" />
            </Button>
          )}
          {user && wishlistItems.length > 0 && (
            <Button
              type="button"
              variant="primary"
              onClick={handleRunPriceCheck}
              disabled={checkingAlerts}
            >
              <RefreshCw className={`h-4 w-4 ${checkingAlerts ? 'animate-spin' : ''}`} />
              {checkingAlerts ? 'Checking...' : 'Check Tracked Alerts'}
            </Button>
          )}
        </div>
      </div>

      {/* Product Selector */}
      <Card>
        <CardHeader
          icon={Search}
          title="Select Product to Track"
          subtitle="Search the catalog or choose a product to inspect historical price bounds and seller offers"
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
                <div className="md:col-span-7">
                  <select
                    aria-label="Choose product for price intelligence"
                    value={selectedProductId}
                    onChange={(e) => handleSelectProduct(e.target.value)}
                    className="w-full rounded-xl border border-line bg-canvas px-3 py-2 text-sm text-ink focus:border-brand focus:bg-surface focus:outline-none"
                  >
                    <option value="">Select a product...</option>
                    {filteredCatalog.map((p) => (
                      <option key={p._id} value={p._id}>
                        {p.name} — {formatPrice(p.currentPrice, p.currency)}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {filteredCatalog.length > 0 && (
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

      {/* Main Price Chart + Stats + Target Alert */}
      {!selectedProductId ? (
        <EmptyState
          icon={LineChartIcon}
          title="Select a product to view price intelligence"
          description="Pick any product above to inspect its recorded price history, seller offers, and target price alerts."
        />
      ) : loadingIntel ? (
        <PanelSkeleton rows={6} />
      ) : intelError ? (
        <ErrorState
          message={intelError}
          onRetry={() => loadPriceIntelligence(selectedProductId)}
        />
      ) : (
        selectedProduct &&
        priceIntel && (
          <div className="grid gap-6 lg:grid-cols-12">
            {/* Price Chart & KPIs */}
            <Card className="lg:col-span-7">
              <CardHeader
                icon={LineChartIcon}
                title={selectedProduct.name}
                subtitle={`${selectedProduct.brand} • ${priceIntel.pricePosition || 'Price telemetry'}`}
                action={<DataSourceBadge source={priceIntel.dataSource || selectedProduct.dataSource} />}
              />
              <CardBody className="space-y-5">
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  <div className="rounded-xl border border-line bg-canvas p-3">
                    <p className="text-[11px] font-medium uppercase tracking-wide text-ink-secondary">
                      Current Price
                    </p>
                    <p className="mt-0.5 text-lg font-bold text-brand">
                      {formatPrice(selectedProduct.currentPrice, priceIntel.currency)}
                    </p>
                  </div>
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
                      Average Price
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
                        <linearGradient id="priceIntelFill" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#5925DC" stopOpacity={0.22} />
                          <stop offset="95%" stopColor="#5925DC" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E7E9F0" />
                      <XAxis
                        dataKey="date"
                        tick={{ fontSize: 11, fill: '#667085' }}
                        stroke="#E7E9F0"
                      />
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
                        fill="url(#priceIntelFill)"
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>

                {priceIntel.dataDisclaimer && (
                  <p className="rounded-xl border border-line bg-canvas p-3 text-xs text-ink-secondary">
                    {priceIntel.dataDisclaimer}
                  </p>
                )}
              </CardBody>
            </Card>

            {/* Target Price Alert & Seller Comparison */}
            <div className="space-y-6 lg:col-span-5">
              <Card>
                <CardHeader
                  icon={BellPlus}
                  title="Target Price Alert"
                  subtitle="Get notified in-app or via email when price hits your target"
                  action={
                    trackedForSelected ? (
                      <Badge
                        variant={
                          selectedProduct.currentPrice <= (trackedForSelected.targetPrice || 0)
                            ? 'success'
                            : 'brand'
                        }
                      >
                        {selectedProduct.currentPrice <= (trackedForSelected.targetPrice || 0)
                          ? 'Target Reached'
                          : 'Tracking Active'}
                      </Badge>
                    ) : null
                  }
                />
                <CardBody className="space-y-3">
                  <form onSubmit={handleSaveTargetAlert} className="flex flex-wrap items-center gap-2.5">
                    <label className="text-xs font-semibold text-ink-secondary">
                      Alert below ({getCurrencySymbol(selectedProduct.currency)}):
                    </label>
                    <input
                      type="number"
                      min="1"
                      required
                      value={targetPriceInput}
                      onChange={(e) => setTargetPriceInput(e.target.value)}
                      className="w-28 rounded-xl border border-line bg-canvas px-3 py-1.5 text-sm text-ink focus:border-brand focus:bg-surface focus:outline-none"
                    />
                    <Button type="submit" variant="primary" size="sm" disabled={savingAlert}>
                      {savingAlert ? 'Saving...' : 'Save Alert'}
                    </Button>
                  </form>
                  {!user && (
                    <p className="text-xs text-ink-secondary">
                      <Link to="/login" className="font-semibold text-brand hover:underline">
                        Sign in
                      </Link>{' '}
                      to persist target price alerts in your wishlist.
                    </p>
                  )}
                  {trackedForSelected?.targetPrice !== undefined && (
                    <p className="text-xs text-ink-secondary">
                      Active wishlist target:{' '}
                      <strong className="text-ink">
                        {formatPrice(trackedForSelected.targetPrice, selectedProduct.currency)}
                      </strong>
                    </p>
                  )}
                </CardBody>
              </Card>

              <Card>
                <CardHeader
                  icon={Store}
                  title="Seller Comparison"
                  subtitle="Compare verified and sample marketplace offers"
                />
                <CardBody className="p-0">
                  {priceIntel.sellers?.length > 0 ? (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead className="border-b border-line bg-canvas text-ink-secondary">
                          <tr>
                            <th className="px-4 py-2.5 font-semibold">Seller</th>
                            <th className="px-4 py-2.5 font-semibold">Price</th>
                            <th className="px-4 py-2.5 font-semibold">Shipping</th>
                            <th className="px-4 py-2.5 font-semibold">Source</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-line">
                          {priceIntel.sellers.map((s, idx) => (
                            <tr key={idx} className="hover:bg-canvas/50">
                              <td className="px-4 py-2.5 font-medium text-ink">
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
                              <td className="px-4 py-2.5 font-bold text-ink">
                                {formatPrice(s.price, priceIntel.currency)}
                              </td>
                              <td className="px-4 py-2.5 text-ink-secondary">{s.shipping}</td>
                              <td className="px-4 py-2.5">
                                <DataSourceBadge source={s.dataSource} />
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  ) : (
                    <div className="p-5 text-xs text-ink-muted">
                      No seller comparison offers recorded for this product.
                    </div>
                  )}
                </CardBody>
              </Card>
            </div>
          </div>
        )
      )}

      {/* Wishlist Price Tracking Status */}
      <Card>
        <CardHeader
          icon={TrendingDown}
          title="Price Tracking Status"
          subtitle="Live monitoring status across your saved wishlist products"
          action={
            user ? (
              <Button to="/wishlist" variant="secondary" size="sm">
                Manage Wishlist
              </Button>
            ) : (
              <Button to="/login" variant="primary" size="sm">
                Sign In to Track
              </Button>
            )
          }
        />
        <CardBody className="p-0">
          {!user ? (
            <div className="p-6 text-center text-sm text-ink-secondary">
              Sign in to track target prices across your saved wishlist products and view real-time
              drop status here.
            </div>
          ) : wishlistLoading ? (
            <div className="p-5">
              <PanelSkeleton rows={3} />
            </div>
          ) : wishlistItems.length === 0 ? (
            <div className="p-6 text-center text-sm text-ink-secondary">
              No saved products being tracked yet. Set a target price alert above or save items from
              the catalog.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px] text-left text-xs">
                <thead className="border-b border-line bg-canvas text-ink-secondary">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Product</th>
                    <th className="px-4 py-3 font-semibold">Current Price</th>
                    <th className="px-4 py-3 font-semibold">Target Price</th>
                    <th className="px-4 py-3 font-semibold">90d Low</th>
                    <th className="px-4 py-3 font-semibold">Tracking Status</th>
                    <th className="px-4 py-3 font-semibold text-right">Inspect</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {wishlistItems.map((item) => {
                    const p = item.product;
                    if (!p) return null;
                    const hasTarget =
                      item.targetPrice !== undefined && item.targetPrice !== null;
                    const reached = hasTarget && p.currentPrice <= item.targetPrice;
                    const diff = hasTarget ? p.currentPrice - item.targetPrice : 0;

                    return (
                      <tr key={item._id} className="hover:bg-canvas/50">
                        <td className="px-4 py-3 font-semibold text-ink">
                          {p.name}
                          <span className="block text-[11px] font-normal text-ink-secondary">
                            {p.brand}
                          </span>
                        </td>
                        <td className="px-4 py-3 font-bold text-ink">
                          {formatPrice(p.currentPrice, p.currency)}
                        </td>
                        <td className="px-4 py-3 text-ink-secondary">
                          {hasTarget ? formatPrice(item.targetPrice, p.currency) : 'Not set'}
                        </td>
                        <td className="px-4 py-3 font-medium text-success">
                          {formatPrice(p.lowestRecordedPrice, p.currency)}
                        </td>
                        <td className="px-4 py-3">
                          {reached ? (
                            <Badge variant="success">
                              <BellRing className="mr-1 h-3 w-3" />
                              Target Reached
                            </Badge>
                          ) : hasTarget ? (
                            <Badge variant="brand">
                              <CheckCircle2 className="mr-1 h-3 w-3" />
                              {formatPrice(diff, p.currency)} above target
                            </Badge>
                          ) : (
                            <Badge variant="neutral">Monitoring</Badge>
                          )}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <button
                            type="button"
                            onClick={() => handleSelectProduct(p._id)}
                            className="rounded-lg border border-line bg-surface px-2.5 py-1 text-[11px] font-semibold text-brand transition hover:bg-brand-soft"
                          >
                            View Chart
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </CardBody>
      </Card>
    </div>
  );
}
