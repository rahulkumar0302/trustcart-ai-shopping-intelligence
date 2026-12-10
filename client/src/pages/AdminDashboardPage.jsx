import { useCallback, useEffect, useState } from 'react';
import { useDispatch } from 'react-redux';
import {
  BarChart3,
  FolderKanban,
  Package,
  Plus,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  Users,
} from 'lucide-react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { api } from '../services/api';
import { addToast } from '../store/slices/uiSlice';
import { PanelSkeleton } from '../components/common/Skeletons';
import { ErrorState } from '../components/common/StateBlocks';
import { formatPrice } from '../utils/formatPrice';

export default function AdminDashboardPage() {
  const dispatch = useDispatch();
  const [tab, setTab] = useState('analytics');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [analytics, setAnalytics] = useState(null);
  const [users, setUsers] = useState([]);
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [reviews, setReviews] = useState([]);

  // Create Product Form
  const [newProduct, setNewProduct] = useState({
    name: '',
    brand: '',
    categoryId: '',
    currentPrice: '',
    originalPrice: '',
    description: '',
    dataSource: 'admin_curated',
  });

  // Create Category Form
  const [newCategory, setNewCategory] = useState({ name: '', description: '' });

  const loadAdminData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [aRes, uRes, pRes, cRes, rRes] = await Promise.all([
        api.get('/admin/analytics'),
        api.get('/admin/users'),
        api.get('/admin/products'),
        api.get('/admin/categories'),
        api.get('/admin/reviews'),
      ]);
      setAnalytics(aRes.data.data);
      setUsers(uRes.data.data.users || []);
      setProducts(pRes.data.data.products || []);
      const cats = cRes.data.data.categories || [];
      setCategories(cats);
      if (cats[0]) {
        setNewProduct((prev) => ({ ...prev, categoryId: prev.categoryId || cats[0]._id }));
      }
      setReviews(rRes.data.data.reviews || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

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
    try {
      await api.post('/admin/categories', newCategory);
      setNewCategory({ name: '', description: '' });
      dispatch(addToast({ type: 'success', title: 'Category created' }));
      loadAdminData();
    } catch (err) {
      dispatch(addToast({ type: 'error', title: 'Category creation failed', message: err.message }));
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

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
        <PanelSkeleton rows={6} />
      </div>
    );
  }

  if (error) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12">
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
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex items-center gap-3">
        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-navy-900 text-amber-300">
          <ShieldCheck className="h-6 w-6" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-navy-900">TrustCart Admin Control Center</h1>
          <p className="text-xs text-slate-500">
            Manage catalog, categories, users, suspicious review reports, and AI usage metrics.
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
        {tabs.map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition ${
                tab === t.id
                  ? 'bg-navy-900 text-white shadow'
                  : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50'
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
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-2xl border border-slate-200 bg-white p-5">
              <p className="text-xs font-semibold uppercase text-slate-500">Total Users</p>
              <p className="mt-1 text-3xl font-extrabold text-navy-900">
                {analytics.overview.totalUsers}
              </p>
              <p className="text-xs text-slate-500">{analytics.overview.activeUsers} active</p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-5">
              <p className="text-xs font-semibold uppercase text-slate-500">Catalog Products</p>
              <p className="mt-1 text-3xl font-extrabold text-navy-900">
                {analytics.overview.totalProducts}
              </p>
              <p className="text-xs text-slate-500">
                Across {analytics.overview.totalCategories} categories
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-5">
              <p className="text-xs font-semibold uppercase text-slate-500">Flagged Reviews</p>
              <p className="mt-1 text-3xl font-extrabold text-amber-600">
                {analytics.overview.flaggedReviewsCount}
              </p>
              <p className="text-xs text-slate-500">
                Out of {analytics.overview.totalReviews} total reviews
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-white p-5">
              <p className="text-xs font-semibold uppercase text-slate-500">AI Reports Generated</p>
              <p className="mt-1 text-3xl font-extrabold text-emerald-600">
                {analytics.overview.totalAnalyses + analytics.overview.totalComparisons}
              </p>
              <p className="text-xs text-slate-500">
                {analytics.overview.totalAnalyses} review + {analytics.overview.totalComparisons}{' '}
                comparisons
              </p>
            </div>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <div className="rounded-2xl border border-slate-200 bg-white p-6">
              <h2 className="mb-4 text-base font-bold text-navy-900">Products by Category</h2>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={analytics.categoryDistribution}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="category" tick={{ fontSize: 10 }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Bar dataKey="count" fill="#0A1128" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-6">
              <h2 className="mb-4 text-base font-bold text-navy-900">AI Usage &amp; Latency Stats</h2>
              {analytics.aiUsageBreakdown.length === 0 ? (
                <p className="text-sm text-slate-500">No AI operations logged yet.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-slate-200 text-slate-500">
                      <tr>
                        <th className="py-2">Feature</th>
                        <th className="py-2">Status</th>
                        <th className="py-2">Count</th>
                        <th className="py-2">Avg Latency</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {analytics.aiUsageBreakdown.map((row, i) => (
                        <tr key={i}>
                          <td className="py-2 font-semibold text-navy-900">{row.feature}</td>
                          <td className="py-2 uppercase">{row.status}</td>
                          <td className="py-2 font-bold">{row.count}</td>
                          <td className="py-2">{row.avgLatencyMs} ms</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {tab === 'products' && (
        <div className="grid gap-6 lg:grid-cols-12">
          <form
            onSubmit={handleCreateProduct}
            className="h-fit space-y-3 rounded-2xl border border-slate-200 bg-white p-5 lg:col-span-4"
          >
            <h2 className="flex items-center gap-1.5 text-base font-bold text-navy-900">
              <Plus className="h-4 w-4" />
              Add Product
            </h2>
            <input
              type="text"
              required
              placeholder="Product Name"
              value={newProduct.name}
              onChange={(e) => setNewProduct({ ...newProduct, name: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
            <input
              type="text"
              required
              placeholder="Brand"
              value={newProduct.brand}
              onChange={(e) => setNewProduct({ ...newProduct, brand: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
            <select
              value={newProduct.categoryId}
              onChange={(e) => setNewProduct({ ...newProduct, categoryId: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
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
                placeholder="Current Price ($)"
                value={newProduct.currentPrice}
                onChange={(e) => setNewProduct({ ...newProduct, currentPrice: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
              <input
                type="number"
                min="1"
                placeholder="Original Price ($)"
                value={newProduct.originalPrice}
                onChange={(e) => setNewProduct({ ...newProduct, originalPrice: e.target.value })}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <textarea
              rows={3}
              required
              minLength={10}
              placeholder="Product description..."
              value={newProduct.description}
              onChange={(e) => setNewProduct({ ...newProduct, description: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
            <button
              type="submit"
              className="w-full rounded-xl bg-navy-900 py-2 text-sm font-semibold text-white hover:bg-navy-800"
            >
              Create Product
            </button>
          </form>

          <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white lg:col-span-8">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 text-slate-500">
                <tr>
                  <th className="p-3">Product</th>
                  <th className="p-3">Category</th>
                  <th className="p-3">Price</th>
                  <th className="p-3">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {products.map((p) => (
                  <tr key={p._id}>
                    <td className="p-3 font-semibold text-navy-900">
                      {p.name}
                      <span className="block text-[11px] font-normal text-slate-500">{p.brand}</span>
                    </td>
                    <td className="p-3 text-slate-600">{p.categoryName}</td>
                    <td className="p-3 font-bold text-navy-900">
                      {formatPrice(p.currentPrice, p.currency)}
                    </td>
                    <td className="p-3">
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleDropProductPrice10(p)}
                          className="rounded-lg bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 hover:bg-emerald-100"
                          title="Simulate 10% price drop & evaluate wishlist alerts"
                        >
                          -10% Price
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteProduct(p._id)}
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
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
        </div>
      )}

      {tab === 'categories' && (
        <div className="grid gap-6 md:grid-cols-12">
          <form
            onSubmit={handleCreateCategory}
            className="h-fit space-y-3 rounded-2xl border border-slate-200 bg-white p-5 md:col-span-4"
          >
            <h2 className="text-base font-bold text-navy-900">Add Category</h2>
            <input
              type="text"
              required
              placeholder="Category Name"
              value={newCategory.name}
              onChange={(e) => setNewCategory({ ...newCategory, name: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
            <textarea
              rows={2}
              placeholder="Description"
              value={newCategory.description}
              onChange={(e) => setNewCategory({ ...newCategory, description: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
            <button
              type="submit"
              className="w-full rounded-xl bg-navy-900 py-2 text-sm font-semibold text-white"
            >
              Create Category
            </button>
          </form>
          <div className="space-y-3 md:col-span-8">
            {categories.map((c) => (
              <div
                key={c._id}
                className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white p-4"
              >
                <div>
                  <h3 className="text-sm font-bold text-navy-900">{c.name}</h3>
                  <p className="text-xs text-slate-500">{c.description}</p>
                </div>
                <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600">
                  {c.slug}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'reviews' && (
        <div className="space-y-3">
          {reviews.map((r) => (
            <div
              key={r._id}
              className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center"
            >
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-bold text-navy-900">{r.product?.name}</span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                      r.moderationStatus === 'flagged'
                        ? 'bg-amber-100 text-amber-800'
                        : r.moderationStatus === 'hidden'
                        ? 'bg-rose-100 text-rose-800'
                        : 'bg-emerald-100 text-emerald-800'
                    }`}
                  >
                    {r.moderationStatus}
                  </span>
                  {r.suspiciousScore > 0 && (
                    <span className="text-xs font-semibold text-amber-700">
                      Pattern Score: {r.suspiciousScore}/100
                    </span>
                  )}
                </div>
                <p className="mt-1 text-xs font-semibold text-slate-800">
                  {r.title} ({r.rating}/5 by {r.authorName})
                </p>
                <p className="mt-0.5 text-xs text-slate-600">{r.comment}</p>
              </div>
              <div className="flex shrink-0 gap-2">
                <button
                  type="button"
                  onClick={() => handleModerateReview(r._id, 'approved')}
                  className="rounded-lg bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700 hover:bg-emerald-100"
                >
                  Approve
                </button>
                <button
                  type="button"
                  onClick={() => handleModerateReview(r._id, 'flagged')}
                  className="rounded-lg bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-800 hover:bg-amber-100"
                >
                  Flag
                </button>
                <button
                  type="button"
                  onClick={() => handleModerateReview(r._id, 'hidden')}
                  className="rounded-lg bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                >
                  Hide
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === 'users' && (
        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 text-slate-500">
              <tr>
                <th className="p-3">Name</th>
                <th className="p-3">Email</th>
                <th className="p-3">Role</th>
                <th className="p-3">Status</th>
                <th className="p-3">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {users.map((u) => (
                <tr key={u.id}>
                  <td className="p-3 font-semibold text-navy-900">{u.name}</td>
                  <td className="p-3 text-slate-600">{u.email}</td>
                  <td className="p-3 font-bold uppercase">{u.role}</td>
                  <td className="p-3">
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                        u.isActive ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'
                      }`}
                    >
                      {u.isActive ? 'Active' : 'Disabled'}
                    </span>
                  </td>
                  <td className="p-3">
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => handleToggleUserRole(u)}
                        className="rounded-lg border border-slate-300 px-2.5 py-1 text-[11px] font-semibold hover:bg-slate-50"
                      >
                        Toggle Role
                      </button>
                      <button
                        type="button"
                        onClick={() => handleToggleUserActive(u)}
                        className="rounded-lg border border-slate-300 px-2.5 py-1 text-[11px] font-semibold hover:bg-slate-50"
                      >
                        {u.isActive ? 'Disable' : 'Enable'}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
