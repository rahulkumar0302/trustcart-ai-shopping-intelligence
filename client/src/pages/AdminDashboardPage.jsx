import { useCallback, useEffect, useMemo, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
  Activity,
  BarChart3,
  CheckCircle2,
  FolderKanban,
  Package,
  Plus,
  RefreshCw,
  Server,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Trash2,
  Users,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { api } from '../services/api';
import { addToast } from '../store/slices/uiSlice';
import { PanelSkeleton } from '../components/common/Skeletons';
import { ErrorState } from '../components/common/StateBlocks';
import { Card, CardBody, CardHeader } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { KpiCard } from '../components/ui/KpiCard';
import { Button } from '../components/ui/Button';
import { formatPrice } from '../utils/formatPrice';

function formatUptime(seconds) {
  if (!seconds && seconds !== 0) return '—';
  const hrs = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  const secs = seconds % 60;
  if (hrs > 0) return `${hrs}h ${mins}m`;
  if (mins > 0) return `${mins}m ${secs}s`;
  return `${secs}s`;
}

export default function AdminDashboardPage() {
  const dispatch = useDispatch();
  const currentUser = useSelector((state) => state.auth.user);
  const [tab, setTab] = useState('analytics');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [analytics, setAnalytics] = useState(null);
  const [health, setHealth] = useState(null);
  const [users, setUsers] = useState([]);
  const [products, setProducts] = useState([]);
  const [productsTotal, setProductsTotal] = useState(0);
  const [productPage, setProductPage] = useState(1);
  const [productSearch, setProductSearch] = useState('');
  const [categories, setCategories] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [reviewFilter, setReviewFilter] = useState('all');

  // Create Product Form
  const [newProduct, setNewProduct] = useState({
    name: '',
    brand: '',
    categoryId: '',
    currentPrice: '',
    originalPrice: '',
    currency: 'INR',
    availabilityStatus: 'In Stock',
    description: '',
    dataSource: 'admin_curated',
  });

  // Create Category Form
  const [newCategory, setNewCategory] = useState({ name: '', description: '' });
  const [submittingProduct, setSubmittingProduct] = useState(false);
  const [submittingCategory, setSubmittingCategory] = useState(false);

  const loadAdminData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [aRes, uRes, pRes, cRes, rRes, hRes] = await Promise.all([
        api.get('/admin/analytics'),
        api.get('/admin/users'),
        api.get('/admin/products', {
          params: {
            page: productPage,
            limit: 25,
            ...(productSearch.trim() ? { search: productSearch.trim() } : {}),
          },
        }),
        api.get('/admin/categories'),
        api.get('/admin/reviews'),
        api.get('/health').catch(() => null),
      ]);
      setAnalytics(aRes.data.data);
      setUsers(uRes.data.data.users || []);
      setProducts(pRes.data.data.products || []);
      setProductsTotal(pRes.data.data.pagination?.total ?? (pRes.data.data.products || []).length);
      const cats = cRes.data.data.categories || [];
      setCategories(cats);
      if (cats[0]) {
        setNewProduct((prev) => ({ ...prev, categoryId: prev.categoryId || cats[0]._id }));
      }
      setReviews(rRes.data.data.reviews || []);
      if (hRes?.data?.data) {
        setHealth(hRes.data.data);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [productPage, productSearch]);

  useEffect(() => {
    loadAdminData();
  }, [loadAdminData]);

  const handleToggleUserRole = async (u) => {
    const nextRole = u.role === 'admin' ? 'user' : 'admin';
    try {
      await api.patch(`/admin/users/${u.id}`, { role: nextRole });
      dispatch(addToast({ type: 'success', title: `Updated ${u.name} role to ${nextRole}` }));
      loadAdminData();
    } catch (err) {
      dispatch(addToast({ type: 'error', title: 'Update failed', message: err.message }));
    }
  };

  const handleToggleUserActive = async (u) => {
    try {
      await api.patch(`/admin/users/${u.id}`, { isActive: !u.isActive });
      dispatch(addToast({ type: 'info', title: `${u.name} status updated` }));
      loadAdminData();
    } catch (err) {
      dispatch(addToast({ type: 'error', title: 'Update failed', message: err.message }));
    }
  };

  const handleCreateProduct = async (e) => {
    e.preventDefault();
    setSubmittingProduct(true);
    try {
      await api.post('/products', {
        ...newProduct,
        currentPrice: Number(newProduct.currentPrice),
        ...(newProduct.originalPrice ? { originalPrice: Number(newProduct.originalPrice) } : {}),
      });
      setNewProduct((prev) => ({
        ...prev,
        name: '',
        brand: '',
        currentPrice: '',
        originalPrice: '',
        description: '',
      }));
      dispatch(addToast({ type: 'success', title: 'Product created' }));
      loadAdminData();
    } catch (err) {
      dispatch(addToast({ type: 'error', title: 'Create product failed', message: err.message }));
    } finally {
      setSubmittingProduct(false);
    }
  };

  const handleDropProductPrice10 = async (p) => {
    const nextPrice = Math.max(1, Math.round(p.currentPrice * 0.9));
    try {
      const res = await api.patch(`/products/${p._id}`, { currentPrice: nextPrice });
      dispatch(
        addToast({
          type: 'success',
          title: `Updated price to ${formatPrice(nextPrice, p.currency)}`,
          message: `Triggered ${res.data.data.alertsTriggered} wishlist alert(s).`,
        })
      );
      loadAdminData();
    } catch (err) {
      dispatch(addToast({ type: 'error', title: 'Price update failed', message: err.message }));
    }
  };

  const handleDeleteProduct = async (id) => {
    try {
      await api.delete(`/products/${id}`);
      dispatch(addToast({ type: 'info', title: 'Product deleted' }));
      loadAdminData();
    } catch (err) {
      dispatch(addToast({ type: 'error', title: 'Delete failed', message: err.message }));
    }
  };

  const handleCreateCategory = async (e) => {
    e.preventDefault();
    setSubmittingCategory(true);
    try {
      await api.post('/admin/categories', newCategory);
      setNewCategory({ name: '', description: '' });
      dispatch(addToast({ type: 'success', title: 'Category created' }));
      loadAdminData();
    } catch (err) {
      dispatch(addToast({ type: 'error', title: 'Category creation failed', message: err.message }));
    } finally {
      setSubmittingCategory(false);
    }
  };

  const handleModerateReview = async (id, moderationStatus) => {
    try {
      await api.patch(`/admin/reviews/${id}/moderate`, { moderationStatus });
      dispatch(addToast({ type: 'success', title: `Review marked ${moderationStatus}` }));
      loadAdminData();
    } catch (err) {
      dispatch(addToast({ type: 'error', title: 'Moderation failed', message: err.message }));
    }
  };

  const filteredReviews = useMemo(() => {
    if (reviewFilter === 'all') return reviews;
    return reviews.filter((r) => r.moderationStatus === reviewFilter);
  }, [reviews, reviewFilter]);

  if (loading && !analytics) {
    return (
      <div className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">
        <PanelSkeleton rows={6} />
      </div>
    );
  }

  if (error) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
        <ErrorState message={error} onRetry={loadAdminData} />
      </div>
    );
  }

  const tabs = [
    { id: 'analytics', label: 'Platform & AI Analytics', icon: BarChart3 },
    { id: 'products', label: `Products (${products.length})`, icon: Package },
    { id: 'categories', label: `Categories (${categories.length})`, icon: FolderKanban },
    { id: 'reviews', label: `Review Moderation (${reviews.length})`, icon: ShieldAlert },
    { id: 'users', label: `Users (${users.length})`, icon: Users },
  ];

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 border-b border-line pb-5 sm:flex-row sm:items-end">
        <div className="flex items-start gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-soft text-brand">
            <ShieldCheck className="h-6 w-6" />
          </div>
          <div>
            <Badge variant="brand">Administrator Console</Badge>
            <h1 className="mt-1.5 text-2xl font-bold tracking-tight text-ink sm:text-3xl">
              TrustCart Admin Control Center
            </h1>
            <p className="mt-0.5 text-xs text-ink-secondary">
              Manage catalog, categories, users, suspicious review reports, system status, and AI
              usage metrics.
            </p>
          </div>
        </div>

        <Button type="button" variant="secondary" size="sm" onClick={loadAdminData}>
          <RefreshCw className="h-4 w-4" />
          Refresh Telemetry
        </Button>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2">
        {tabs.map((t) => {
          const Icon = t.icon;
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition ${
                active
                  ? 'bg-brand text-white shadow-sm'
                  : 'border border-line bg-surface text-ink-secondary hover:bg-canvas hover:text-ink'
              }`}
            >
              <Icon className="h-4 w-4" />
              {t.label}
            </button>
          );
        })}
      </div>

      {tab === 'analytics' && analytics && (
        <div className="space-y-6">
          {/* User & Product KPIs */}
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <KpiCard
              label="Total Users"
              value={analytics.overview.totalUsers}
              subtext={`${analytics.overview.activeUsers} active account(s)`}
              icon={Users}
              tone="brand"
            />
            <KpiCard
              label="Catalog Products"
              value={analytics.overview.totalProducts}
              subtext={`Across ${analytics.overview.totalCategories} categories`}
              icon={Package}
              tone="brand"
            />
            <KpiCard
              label="Flagged Reviews"
              value={analytics.overview.flaggedReviewsCount}
              subtext={`Out of ${analytics.overview.totalReviews} total reviews`}
              icon={ShieldAlert}
              tone={analytics.overview.flaggedReviewsCount > 0 ? 'warning' : 'success'}
            />
            <KpiCard
              label="AI Reports Generated"
              value={analytics.overview.totalAnalyses + analytics.overview.totalComparisons}
              subtext={`${analytics.overview.totalAnalyses} review + ${analytics.overview.totalComparisons} comparisons`}
              icon={Sparkles}
              tone="success"
            />
          </div>

          {/* System Status Panel (from real /api/health endpoint) */}
          {health && (
            <Card>
              <CardHeader
                icon={Server}
                title="System Status & Integrations"
                subtitle="Live server health, database connectivity, and provider configuration"
                action={
                  <Badge variant={health.status === 'healthy' ? 'success' : 'warning'}>
                    <CheckCircle2 className="mr-1 h-3 w-3" />
                    {health.status === 'healthy' ? 'System Healthy' : 'Degraded'}
                  </Badge>
                }
              />
              <CardBody className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
                <div className="rounded-xl border border-line bg-canvas p-3">
                  <p className="text-[11px] font-medium uppercase text-ink-secondary">Database</p>
                  <p className="mt-1 text-sm font-bold capitalize text-success">
                    {health.database}
                  </p>
                </div>
                <div className="rounded-xl border border-line bg-canvas p-3">
                  <p className="text-[11px] font-medium uppercase text-ink-secondary">Uptime</p>
                  <p className="mt-1 text-sm font-bold text-ink">
                    {formatUptime(health.uptimeSeconds)}
                  </p>
                </div>
                <div className="rounded-xl border border-line bg-canvas p-3">
                  <p className="text-[11px] font-medium uppercase text-ink-secondary">AI Engine</p>
                  <p className="mt-1 text-sm font-bold text-brand">
                    {health.aiMode === 'gemini' ? 'Gemini AI' : 'Heuristic Fallback'}
                  </p>
                </div>
                <div className="rounded-xl border border-line bg-canvas p-3">
                  <p className="text-[11px] font-medium uppercase text-ink-secondary">
                    Email / OAuth
                  </p>
                  <p className="mt-1 text-xs font-semibold text-ink-secondary">
                    SMTP: {health.emailNotifications ? 'Enabled' : 'Disabled'} • OAuth:{' '}
                    {health.googleOAuth ? 'Enabled' : 'Disabled'}
                  </p>
                </div>
                <div className="rounded-xl border border-line bg-canvas p-3">
                  <p className="text-[11px] font-medium uppercase text-ink-secondary">
                    Amazon India API
                  </p>
                  <p className="mt-1 text-xs font-semibold text-ink-secondary">
                    {health.amazonIndiaEnabled
                      ? `Live (${health.amazonMarketplace})`
                      : 'Unconfigured'}
                  </p>
                </div>
              </CardBody>
            </Card>
          )}

          {/* Charts + AI Usage Breakdown */}
          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader
                icon={BarChart3}
                title="Products by Category"
                subtitle="Active catalog distribution across categories"
              />
              <CardBody>
                <div className="h-64 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={analytics.categoryDistribution}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E7E9F0" />
                      <XAxis dataKey="category" tick={{ fontSize: 10, fill: '#667085' }} stroke="#E7E9F0" />
                      <YAxis
                        allowDecimals={false}
                        tick={{ fontSize: 11, fill: '#667085' }}
                        stroke="#E7E9F0"
                      />
                      <Tooltip
                        contentStyle={{
                          borderRadius: '12px',
                          borderColor: '#E7E9F0',
                          fontSize: '12px',
                        }}
                      />
                      <Bar dataKey="count" fill="#5925DC" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </CardBody>
            </Card>

            <Card>
              <CardHeader
                icon={Activity}
                title="AI Usage & Latency Stats"
                subtitle="Aggregated execution status and latency across AI modules"
              />
              <CardBody className="p-0">
                {analytics.aiUsageBreakdown.length === 0 ? (
                  <p className="p-6 text-sm text-ink-secondary">No AI operations logged yet.</p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="border-b border-line bg-canvas text-ink-secondary">
                        <tr>
                          <th className="px-4 py-2.5 font-semibold">Feature</th>
                          <th className="px-4 py-2.5 font-semibold">Status</th>
                          <th className="px-4 py-2.5 font-semibold">Count</th>
                          <th className="px-4 py-2.5 font-semibold">Avg Latency</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-line">
                        {analytics.aiUsageBreakdown.map((row, i) => (
                          <tr key={i} className="hover:bg-canvas/50">
                            <td className="px-4 py-2.5 font-semibold capitalize text-ink">
                              {row.feature.replace(/_/g, ' ')}
                            </td>
                            <td className="px-4 py-2.5">
                              <Badge
                                variant={
                                  row.status === 'success'
                                    ? 'success'
                                    : row.status === 'cached'
                                    ? 'brand'
                                    : 'warning'
                                }
                                className="uppercase"
                              >
                                {row.status}
                              </Badge>
                            </td>
                            <td className="px-4 py-2.5 font-bold text-ink">{row.count}</td>
                            <td className="px-4 py-2.5 text-ink-secondary">
                              {row.avgLatencyMs} ms
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </CardBody>
            </Card>
          </div>
        </div>
      )}

      {tab === 'products' && (
        <div className="grid gap-6 lg:grid-cols-12">
          <Card className="h-fit lg:col-span-4">
            <CardHeader icon={Plus} title="Add Product" subtitle="Publish item to catalog" />
            <CardBody>
              <form onSubmit={handleCreateProduct} className="space-y-3">
                <input
                  type="text"
                  required
                  placeholder="Product Name"
                  value={newProduct.name}
                  onChange={(e) => setNewProduct({ ...newProduct, name: e.target.value })}
                  className="w-full rounded-xl border border-line bg-canvas px-3 py-2 text-sm text-ink placeholder:text-ink-muted focus:border-brand focus:bg-surface focus:outline-none"
                />
                <input
                  type="text"
                  required
                  placeholder="Brand"
                  value={newProduct.brand}
                  onChange={(e) => setNewProduct({ ...newProduct, brand: e.target.value })}
                  className="w-full rounded-xl border border-line bg-canvas px-3 py-2 text-sm text-ink placeholder:text-ink-muted focus:border-brand focus:bg-surface focus:outline-none"
                />
                <select
                  value={newProduct.categoryId}
                  onChange={(e) => setNewProduct({ ...newProduct, categoryId: e.target.value })}
                  className="w-full rounded-xl border border-line bg-canvas px-3 py-2 text-sm text-ink focus:border-brand focus:bg-surface focus:outline-none"
                >
                  {categories.map((c) => (
                    <option key={c._id} value={c._id}>
                      {c.name}
                    </option>
                  ))}
                </select>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="number"
                    required
                    min="1"
                    placeholder="Current Price (₹)"
                    value={newProduct.currentPrice}
                    onChange={(e) => setNewProduct({ ...newProduct, currentPrice: e.target.value })}
                    className="w-full rounded-xl border border-line bg-canvas px-3 py-2 text-sm text-ink placeholder:text-ink-muted focus:border-brand focus:bg-surface focus:outline-none"
                  />
                  <input
                    type="number"
                    min="1"
                    placeholder="Original Price (₹)"
                    value={newProduct.originalPrice}
                    onChange={(e) =>
                      setNewProduct({ ...newProduct, originalPrice: e.target.value })
                    }
                    className="w-full rounded-xl border border-line bg-canvas px-3 py-2 text-sm text-ink placeholder:text-ink-muted focus:border-brand focus:bg-surface focus:outline-none"
                  />
                </div>
                <textarea
                  rows={3}
                  required
                  minLength={10}
                  placeholder="Product description..."
                  value={newProduct.description}
                  onChange={(e) => setNewProduct({ ...newProduct, description: e.target.value })}
                  className="w-full rounded-xl border border-line bg-canvas px-3 py-2 text-sm text-ink placeholder:text-ink-muted focus:border-brand focus:bg-surface focus:outline-none"
                />
                <Button type="submit" variant="primary" disabled={submittingProduct} className="w-full">
                  {submittingProduct ? 'Creating...' : 'Create Product'}
                </Button>
              </form>
            </CardBody>
          </Card>

          <Card className="lg:col-span-8">
            <CardHeader
              icon={Package}
              title={`Catalog Product Management (${productsTotal})`}
              subtitle="Search products, simulate price drops to test wishlist alerts, or remove items"
              action={
                <input
                  type="text"
                  value={productSearch}
                  onChange={(e) => {
                    setProductSearch(e.target.value);
                    setProductPage(1);
                  }}
                  placeholder="Search catalog..."
                  aria-label="Search admin catalog products"
                  className="w-44 rounded-xl border border-line bg-canvas px-3 py-1.5 text-xs text-ink placeholder:text-ink-muted focus:border-brand focus:bg-surface focus:outline-none"
                />
              }
            />
            <CardBody className="p-0">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[540px] text-left text-xs">
                  <thead className="border-b border-line bg-canvas text-ink-secondary">
                    <tr>
                      <th className="px-4 py-3 font-semibold">Product</th>
                      <th className="px-4 py-3 font-semibold">Category</th>
                      <th className="px-4 py-3 font-semibold">Price</th>
                      <th className="px-4 py-3 font-semibold text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {products.map((p) => (
                      <tr key={p._id} className="hover:bg-canvas/50">
                        <td className="px-4 py-3 font-semibold text-ink">
                          {p.name}
                          <span className="block text-[11px] font-normal text-ink-secondary">
                            {p.brand}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-ink-secondary">{p.categoryName}</td>
                        <td className="px-4 py-3 font-bold text-ink">
                          {formatPrice(p.currentPrice, p.currency)}
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => handleDropProductPrice10(p)}
                              className="rounded-lg bg-success-soft px-2.5 py-1 text-[11px] font-semibold text-success transition hover:bg-emerald-100"
                              title="Simulate 10% price drop & evaluate wishlist alerts"
                            >
                              -10% Price
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteProduct(p._id)}
                              className="rounded-lg p-1.5 text-ink-muted transition hover:bg-rose-50 hover:text-rose-600"
                              aria-label={`Delete ${p.name}`}
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {productsTotal > 25 && (
                <div className="flex items-center justify-between border-t border-line px-4 py-3 text-xs text-ink-secondary">
                  <span>
                    Page {productPage} of {Math.max(1, Math.ceil(productsTotal / 25))} ({productsTotal} items)
                  </span>
                  <div className="flex gap-2">
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      disabled={productPage <= 1}
                      onClick={() => setProductPage((p) => Math.max(1, p - 1))}
                    >
                      Previous
                    </Button>
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      disabled={productPage >= Math.ceil(productsTotal / 25)}
                      onClick={() => setProductPage((p) => p + 1)}
                    >
                      Next
                    </Button>
                  </div>
                </div>
              )}
            </CardBody>
          </Card>
        </div>
      )}

      {tab === 'categories' && (
        <div className="grid gap-6 md:grid-cols-12">
          <Card className="h-fit md:col-span-4">
            <CardHeader icon={Plus} title="Add Category" subtitle="Create catalog taxonomy" />
            <CardBody>
              <form onSubmit={handleCreateCategory} className="space-y-3">
                <input
                  type="text"
                  required
                  placeholder="Category Name"
                  value={newCategory.name}
                  onChange={(e) => setNewCategory({ ...newCategory, name: e.target.value })}
                  className="w-full rounded-xl border border-line bg-canvas px-3 py-2 text-sm text-ink placeholder:text-ink-muted focus:border-brand focus:bg-surface focus:outline-none"
                />
                <textarea
                  rows={2}
                  placeholder="Description"
                  value={newCategory.description}
                  onChange={(e) => setNewCategory({ ...newCategory, description: e.target.value })}
                  className="w-full rounded-xl border border-line bg-canvas px-3 py-2 text-sm text-ink placeholder:text-ink-muted focus:border-brand focus:bg-surface focus:outline-none"
                />
                <Button type="submit" variant="primary" disabled={submittingCategory} className="w-full">
                  {submittingCategory ? 'Creating...' : 'Create Category'}
                </Button>
              </form>
            </CardBody>
          </Card>

          <div className="space-y-3 md:col-span-8">
            {categories.map((c) => (
              <Card key={c._id}>
                <CardBody className="flex items-center justify-between gap-4 p-4">
                  <div>
                    <h3 className="text-sm font-bold text-ink">{c.name}</h3>
                    <p className="mt-0.5 text-xs text-ink-secondary">{c.description}</p>
                  </div>
                  <Badge variant="neutral">{c.slug}</Badge>
                </CardBody>
              </Card>
            ))}
          </div>
        </div>
      )}

      {tab === 'reviews' && (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {['all', 'flagged', 'approved', 'hidden'].map((status) => (
              <button
                key={status}
                type="button"
                onClick={() => setReviewFilter(status)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold capitalize transition ${
                  reviewFilter === status
                    ? 'bg-brand text-white shadow-sm'
                    : 'border border-line bg-surface text-ink-secondary hover:bg-canvas hover:text-ink'
                }`}
              >
                {status}
              </button>
            ))}
          </div>

          <div className="space-y-3">
            {filteredReviews.map((r) => (
              <Card key={r._id}>
                <CardBody className="flex flex-col justify-between gap-4 p-4 sm:flex-row sm:items-center">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-bold text-ink">{r.product?.name}</span>
                      <Badge
                        variant={
                          r.moderationStatus === 'flagged'
                            ? 'warning'
                            : r.moderationStatus === 'hidden'
                            ? 'danger'
                            : 'success'
                        }
                        className="uppercase"
                      >
                        {r.moderationStatus}
                      </Badge>
                      {r.suspiciousScore > 0 && (
                        <span className="text-xs font-semibold text-amber-700">
                          Pattern Score: {r.suspiciousScore}/100
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-xs font-semibold text-ink">
                      {r.title} ({r.rating}/5 by {r.authorName})
                    </p>
                    <p className="mt-0.5 text-xs text-ink-secondary">{r.comment}</p>
                  </div>
                  <div className="flex shrink-0 flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => handleModerateReview(r._id, 'approved')}
                      className="rounded-xl bg-success-soft px-3 py-1.5 text-xs font-semibold text-success transition hover:bg-emerald-100"
                    >
                      Approve
                    </button>
                    <button
                      type="button"
                      onClick={() => handleModerateReview(r._id, 'flagged')}
                      className="rounded-xl bg-warning-soft px-3 py-1.5 text-xs font-semibold text-amber-800 transition hover:bg-amber-100"
                    >
                      Flag
                    </button>
                    <button
                      type="button"
                      onClick={() => handleModerateReview(r._id, 'hidden')}
                      className="rounded-xl bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 transition hover:bg-rose-100"
                    >
                      Hide
                    </button>
                  </div>
                </CardBody>
              </Card>
            ))}
          </div>
        </div>
      )}

      {tab === 'users' && (
        <Card>
          <CardHeader
            icon={Users}
            title="User Management"
            subtitle="Manage account roles and active status across TrustCart"
          />
          <CardBody className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[600px] text-left text-xs">
                <thead className="border-b border-line bg-canvas text-ink-secondary">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Name</th>
                    <th className="px-4 py-3 font-semibold">Email</th>
                    <th className="px-4 py-3 font-semibold">Role</th>
                    <th className="px-4 py-3 font-semibold">Status</th>
                    <th className="px-4 py-3 font-semibold text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {users.map((u) => (
                    <tr key={u.id} className="hover:bg-canvas/50">
                      <td className="px-4 py-3 font-semibold text-ink">{u.name}</td>
                      <td className="px-4 py-3 text-ink-secondary">{u.email}</td>
                      <td className="px-4 py-3">
                        <Badge
                          variant={
                            u.role === 'super_admin' || u.role === 'admin' ? 'brand' : 'neutral'
                          }
                          className="uppercase"
                        >
                          {u.role}
                        </Badge>
                      </td>
                      <td className="px-4 py-3">
                        <Badge variant={u.isActive ? 'success' : 'danger'}>
                          {u.isActive ? 'Active' : 'Disabled'}
                        </Badge>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex justify-end gap-2">
                          {u.role === 'super_admin' && currentUser?.role !== 'super_admin' ? (
                            <span className="text-[11px] font-medium text-ink-muted">
                              Protected
                            </span>
                          ) : (
                            <>
                              <Button
                                type="button"
                                variant="secondary"
                                size="sm"
                                disabled={u.role === 'super_admin'}
                                onClick={() => handleToggleUserRole(u)}
                              >
                                Toggle Role
                              </Button>
                              <Button
                                type="button"
                                variant="secondary"
                                size="sm"
                                disabled={u.id === currentUser?.id || u.role === 'super_admin'}
                                onClick={() => handleToggleUserActive(u)}
                              >
                                {u.isActive ? 'Disable' : 'Enable'}
                              </Button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardBody>
        </Card>
      )}
    </div>
  );
}
