import { useCallback, useEffect, useState } from 'react';
import { useDispatch } from 'react-redux';
import {
  Download,
  FolderKanban,
  Package,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  Upload,
} from 'lucide-react';
import { api } from '../../services/api';
import { addToast } from '../../store/slices/uiSlice';
import { PanelSkeleton } from '../common/Skeletons';
import { DataSourceBadge, EmptyState, ErrorState } from '../common/StateBlocks';
import { Card, CardBody, CardHeader } from '../ui/Card';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { KpiCard } from '../ui/KpiCard';
import { formatPrice } from '../../utils/formatPrice';
import ConfirmActionModal from './ConfirmActionModal';

function parseCsvImportRows(rawText) {
  const lines = rawText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length < 2) return [];
  const headers = lines[0].split(',').map((h) => h.trim().replace(/^"|"$/g, ''));
  return lines.slice(1).map((line) => {
    const cols = line.split(',').map((c) => c.trim().replace(/^"|"$/g, ''));
    const obj = {};
    headers.forEach((h, idx) => {
      obj[h] = cols[idx] ?? '';
    });
    return {
      name: obj.name,
      brand: obj.brand,
      categoryName: obj.categoryName || obj.category || '',
      categorySlug: obj.categorySlug || '',
      currentPrice: Number(obj.currentPrice || obj.price || 0),
      currency: (obj.currency || 'INR').toUpperCase(),
      availabilityStatus: obj.availabilityStatus || 'In Stock',
      description:
        obj.description || `${obj.brand || ''} ${obj.name || ''} catalog item`.trim(),
    };
  });
}

export default function CatalogSection({ onAuthError }) {
  const dispatch = useDispatch();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [summary, setSummary] = useState({
    totalProducts: 0,
    activeProducts: 0,
    inrProductsCount: 0,
    categoriesCount: 0,
  });
  const [pagination, setPagination] = useState({ page: 1, limit: 20, total: 0, totalPages: 1 });

  const [searchInput, setSearchInput] = useState('');
  const [filters, setFilters] = useState({
    search: '',
    category: '',
    availability: '',
    dataSource: '',
    sort: 'newest',
    page: 1,
    limit: 20,
  });

  const [newProduct, setNewProduct] = useState({
    name: '',
    brand: '',
    categoryId: '',
    currentPrice: '',
    availabilityStatus: 'In Stock',
    description: '',
  });
  const [creatingProduct, setCreatingProduct] = useState(false);

  const [newCategory, setNewCategory] = useState({ name: '', description: '' });
  const [creatingCategory, setCreatingCategory] = useState(false);

  const [importPayloadText, setImportPayloadText] = useState('');
  const [importing, setImporting] = useState(false);
  const [exporting, setExporting] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadCatalog = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const cleanParams = Object.fromEntries(
        Object.entries(filters).filter(([, v]) => v !== '' && v !== null && v !== undefined)
      );
      const res = await api.get('/super-admin/products', { params: cleanParams });
      const payload = res.data.data;
      setProducts(payload.products || []);
      setCategories(payload.categories || []);
      setSummary(
        payload.summary || {
          totalProducts: 0,
          activeProducts: 0,
          inrProductsCount: 0,
          categoriesCount: 0,
        }
      );
      setPagination(payload.pagination || { page: 1, limit: 20, total: 0, totalPages: 1 });
      if (payload.categories?.[0]) {
        setNewProduct((prev) => ({
          ...prev,
          categoryId: prev.categoryId || payload.categories[0]._id,
        }));
      }
    } catch (err) {
      if (err.status === 401 || err.status === 403) onAuthError?.(err);
      setError(err.message || 'Unable to load catalog');
    } finally {
      setLoading(false);
    }
  }, [filters, onAuthError]);

  useEffect(() => {
    loadCatalog();
  }, [loadCatalog]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setFilters((f) => ({ ...f, search: searchInput.trim(), page: 1 }));
  };

  const handleCreateProduct = async (e) => {
    e.preventDefault();
    setCreatingProduct(true);
    try {
      await api.post('/products', {
        ...newProduct,
        currentPrice: Number(newProduct.currentPrice),
        currency: 'INR',
        dataSource: 'admin_curated',
      });
      dispatch(addToast({ type: 'success', title: 'Product added to INR catalog' }));
      setNewProduct((prev) => ({
        ...prev,
        name: '',
        brand: '',
        currentPrice: '',
        description: '',
      }));
      loadCatalog();
    } catch (err) {
      if (err.status === 401 || err.status === 403) onAuthError?.(err);
      dispatch(addToast({ type: 'error', title: 'Create product failed', message: err.message }));
    } finally {
      setCreatingProduct(false);
    }
  };

  const handleCreateCategory = async (e) => {
    e.preventDefault();
    setCreatingCategory(true);
    try {
      await api.post('/admin/categories', newCategory);
      dispatch(addToast({ type: 'success', title: 'Category created' }));
      setNewCategory({ name: '', description: '' });
      loadCatalog();
    } catch (err) {
      if (err.status === 401 || err.status === 403) onAuthError?.(err);
      dispatch(addToast({ type: 'error', title: 'Create category failed', message: err.message }));
    } finally {
      setCreatingCategory(false);
    }
  };

  const handleDeleteCategory = async (cat) => {
    try {
      await api.delete(`/admin/categories/${cat._id}`);
      dispatch(addToast({ type: 'info', title: `Deleted category "${cat.name}"` }));
      loadCatalog();
    } catch (err) {
      if (err.status === 401 || err.status === 403) onAuthError?.(err);
      dispatch(addToast({ type: 'error', title: 'Cannot delete category', message: err.message }));
    }
  };

  const confirmDeleteProduct = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.delete(`/products/${deleteTarget._id}`);
      dispatch(addToast({ type: 'info', title: `Deleted ${deleteTarget.name}` }));
      setDeleteTarget(null);
      loadCatalog();
    } catch (err) {
      if (err.status === 401 || err.status === 403) onAuthError?.(err);
      dispatch(addToast({ type: 'error', title: 'Delete failed', message: err.message }));
    } finally {
      setDeleting(false);
    }
  };

  const handleBulkImport = async (e) => {
    e.preventDefault();
    const raw = importPayloadText.trim();
    if (!raw) return;
    setImporting(true);
    try {
      let items = [];
      if (raw.startsWith('[') || raw.startsWith('{')) {
        const parsed = JSON.parse(raw);
        items = Array.isArray(parsed) ? parsed : parsed.items || [];
      } else {
        items = parseCsvImportRows(raw);
      }

      if (!items.length) {
        throw new Error('Provide a valid JSON array or CSV rows with headers');
      }

      const res = await api.post('/super-admin/products/import', {
        dataSource: 'admin_curated',
        items,
      });
      const d = res.data.data;
      dispatch(
        addToast({
          type: 'success',
          title: `Imported ${d.importedCount} product(s)`,
          message: `Skipped duplicates: ${d.skippedCount} • Errors: ${d.errorCount}`,
        })
      );
      setImportPayloadText('');
      loadCatalog();
    } catch (err) {
      if (err.status === 401 || err.status === 403) onAuthError?.(err);
      dispatch(addToast({ type: 'error', title: 'Import failed', message: err.message }));
    } finally {
      setImporting(false);
    }
  };

  const handleExport = async (format = 'csv') => {
    setExporting(true);
    try {
      const cleanParams = Object.fromEntries(
        Object.entries({
          search: filters.search,
          category: filters.category,
          availability: filters.availability,
          dataSource: filters.dataSource,
          format,
        }).filter(([, v]) => v !== '' && v !== null && v !== undefined)
      );
      const res = await api.get('/super-admin/products/export', {
        params: cleanParams,
        responseType: 'blob',
      });
      const mime = format === 'json' ? 'application/json' : 'text/csv;charset=utf-8;';
      const blob = new Blob([res.data], { type: mime });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `trustcart-catalog-${new Date().toISOString().slice(0, 10)}.${format}`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      dispatch(addToast({ type: 'success', title: `Catalog exported (${format.toUpperCase()})` }));
    } catch (err) {
      if (err.status === 401 || err.status === 403) onAuthError?.(err);
      dispatch(addToast({ type: 'error', title: 'Export failed', message: err.message }));
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-ink">Catalog &amp; Categories</h1>
          <p className="mt-1 text-sm text-ink-secondary">
            Manage TrustCart&apos;s INR product catalog, categories, and audited bulk import/export.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="secondary"
            size="sm"
            disabled={exporting}
            onClick={() => handleExport('csv')}
          >
            <Download className="h-4 w-4" />
            Export CSV
          </Button>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            disabled={exporting}
            onClick={() => handleExport('json')}
          >
            <Download className="h-4 w-4" />
            Export JSON
          </Button>
          <Button type="button" variant="secondary" size="sm" onClick={loadCatalog}>
            <RefreshCw className="h-4 w-4" />
            Refresh
          </Button>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard
          label="Total Catalog Products"
          value={summary.totalProducts}
          subtext={`${summary.activeProducts} active listings`}
          icon={Package}
          tone="brand"
        />
        <KpiCard
          label="INR Standardized"
          value={summary.inrProductsCount}
          subtext="Formatted with Indian ₹ grouping"
          icon={Package}
          tone="success"
        />
        <KpiCard
          label="Active Categories"
          value={summary.categoriesCount}
          subtext="Structured catalog navigation"
          icon={FolderKanban}
          tone="brand"
        />
        <KpiCard
          label="Current Filter Match"
          value={pagination.total}
          subtext={`Page ${pagination.page} of ${pagination.totalPages}`}
          icon={Search}
          tone="brand"
        />
      </div>

      {/* Filter & Products Table */}
      <Card>
        <CardHeader
          icon={Package}
          title="Catalog Inventory"
          subtitle="Search, filter, inspect INR pricing, or remove listings"
        />
        <CardBody className="space-y-4">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <form onSubmit={handleSearchSubmit} className="flex w-full max-w-md gap-2">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-ink-muted" />
                <input
                  type="text"
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  placeholder="Search product, brand, slug..."
                  className="w-full rounded-xl border border-line bg-canvas py-2 pl-9 pr-3 text-sm text-ink placeholder:text-ink-muted focus:border-brand focus:bg-surface focus:outline-none"
                />
              </div>
              <Button type="submit" variant="primary" size="sm">
                Search
              </Button>
            </form>

            <div className="flex flex-wrap gap-2">
              <select
                aria-label="Filter catalog by category"
                value={filters.category}
                onChange={(e) => setFilters((f) => ({ ...f, category: e.target.value, page: 1 }))}
                className="rounded-xl border border-line bg-canvas px-3 py-2 text-xs font-medium text-ink focus:border-brand focus:outline-none"
              >
                <option value="">All Categories</option>
                {categories.map((c) => (
                  <option key={c._id} value={c._id}>
                    {c.name}
                  </option>
                ))}
              </select>

              <select
                aria-label="Filter catalog by availability"
                value={filters.availability}
                onChange={(e) => setFilters((f) => ({ ...f, availability: e.target.value, page: 1 }))}
                className="rounded-xl border border-line bg-canvas px-3 py-2 text-xs font-medium text-ink focus:border-brand focus:outline-none"
              >
                <option value="">All Availability</option>
                <option value="In Stock">In Stock</option>
                <option value="Limited Stock">Limited Stock</option>
                <option value="Out of Stock">Out of Stock</option>
              </select>

              <select
                aria-label="Filter catalog by source"
                value={filters.dataSource}
                onChange={(e) => setFilters((f) => ({ ...f, dataSource: e.target.value, page: 1 }))}
                className="rounded-xl border border-line bg-canvas px-3 py-2 text-xs font-medium text-ink focus:border-brand focus:outline-none"
              >
                <option value="">All Sources</option>
                <option value="sample">Sample</option>
                <option value="admin_curated">Admin Curated</option>
                <option value="live">Live Amazon</option>
              </select>
            </div>
          </div>

          {loading && products.length === 0 ? (
            <PanelSkeleton rows={6} />
          ) : error ? (
            <ErrorState message={error} onRetry={loadCatalog} />
          ) : products.length === 0 ? (
            <EmptyState
              icon={Package}
              title="No matching catalog items"
              description="Try clearing search filters or add products below."
            />
          ) : (
            <>
              <div className="overflow-x-auto rounded-xl border border-line">
                <table className="w-full min-w-[760px] text-left text-xs">
                  <thead className="border-b border-line bg-canvas text-ink-secondary">
                    <tr>
                      <th className="px-4 py-3 font-semibold">Product</th>
                      <th className="px-4 py-3 font-semibold">Category</th>
                      <th className="px-4 py-3 font-semibold">INR Price</th>
                      <th className="px-4 py-3 font-semibold">Availability</th>
                      <th className="px-4 py-3 font-semibold">Reviews</th>
                      <th className="px-4 py-3 font-semibold">Source</th>
                      <th className="px-4 py-3 font-semibold text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line bg-surface">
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
                          {formatPrice(p.currentPrice, p.currency || 'INR')}
                          {p.originalCurrency && (
                            <span className="block text-[10px] font-normal text-ink-muted">
                              Orig: {formatPrice(p.originalCurrentPrice, p.originalCurrency)}
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          <Badge
                            variant={
                              /out of stock/i.test(p.availabilityStatus || '')
                                ? 'danger'
                                : /limited/i.test(p.availabilityStatus || '')
                                ? 'warning'
                                : 'success'
                            }
                          >
                            {p.availabilityStatus || 'In Stock'}
                          </Badge>
                        </td>
                        <td className="px-4 py-3 text-ink-secondary">
                          {(p.reviewCount || 0) > 0
                            ? `${p.averageRating?.toFixed(1)} (${p.reviewCount})`
                            : 'No reviews yet'}
                        </td>
                        <td className="px-4 py-3">
                          <DataSourceBadge source={p.dataSource} />
                        </td>
                        <td className="px-4 py-3 text-right">
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(p)}
                            className="inline-flex items-center gap-1 rounded-lg p-1.5 text-ink-muted transition hover:bg-rose-50 hover:text-rose-600"
                            aria-label={`Delete ${p.name}`}
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {pagination.totalPages > 1 && (
                <div className="flex flex-wrap items-center justify-between gap-3 pt-2 text-xs text-ink-secondary">
                  <span>
                    Page {pagination.page} of {pagination.totalPages} ({pagination.total} items)
                  </span>
                  <div className="flex gap-2">
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      disabled={pagination.page <= 1}
                      onClick={() => setFilters((f) => ({ ...f, page: f.page - 1 }))}
                    >
                      Previous
                    </Button>
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      disabled={pagination.page >= pagination.totalPages}
                      onClick={() => setFilters((f) => ({ ...f, page: f.page + 1 }))}
                    >
                      Next
                    </Button>
                  </div>
                </div>
              )}
            </>
          )}
        </CardBody>
      </Card>

      {/* Add Product + Bulk Import + Category Management */}
      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-4">
          <CardHeader icon={Plus} title="Add INR Product" subtitle="Create curated catalog item" />
          <CardBody>
            <form onSubmit={handleCreateProduct} className="space-y-3">
              <input
                type="text"
                required
                placeholder="Product Name"
                value={newProduct.name}
                onChange={(e) => setNewProduct({ ...newProduct, name: e.target.value })}
                className="w-full rounded-xl border border-line bg-canvas px-3 py-2 text-sm text-ink placeholder:text-ink-muted focus:border-brand focus:outline-none"
              />
              <input
                type="text"
                required
                placeholder="Brand"
                value={newProduct.brand}
                onChange={(e) => setNewProduct({ ...newProduct, brand: e.target.value })}
                className="w-full rounded-xl border border-line bg-canvas px-3 py-2 text-sm text-ink placeholder:text-ink-muted focus:border-brand focus:outline-none"
              />
              <select
                value={newProduct.categoryId}
                onChange={(e) => setNewProduct({ ...newProduct, categoryId: e.target.value })}
                className="w-full rounded-xl border border-line bg-canvas px-3 py-2 text-sm text-ink focus:border-brand focus:outline-none"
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
                  placeholder="Price (₹)"
                  value={newProduct.currentPrice}
                  onChange={(e) => setNewProduct({ ...newProduct, currentPrice: e.target.value })}
                  className="w-full rounded-xl border border-line bg-canvas px-3 py-2 text-sm text-ink placeholder:text-ink-muted focus:border-brand focus:outline-none"
                />
                <select
                  value={newProduct.availabilityStatus}
                  onChange={(e) =>
                    setNewProduct({ ...newProduct, availabilityStatus: e.target.value })
                  }
                  className="w-full rounded-xl border border-line bg-canvas px-3 py-2 text-sm text-ink focus:border-brand focus:outline-none"
                >
                  <option value="In Stock">In Stock</option>
                  <option value="Limited Stock">Limited Stock</option>
                  <option value="Out of Stock">Out of Stock</option>
                </select>
              </div>
              <textarea
                rows={3}
                required
                minLength={10}
                placeholder="Product description..."
                value={newProduct.description}
                onChange={(e) => setNewProduct({ ...newProduct, description: e.target.value })}
                className="w-full rounded-xl border border-line bg-canvas px-3 py-2 text-sm text-ink placeholder:text-ink-muted focus:border-brand focus:outline-none"
              />
              <Button type="submit" variant="primary" disabled={creatingProduct} className="w-full">
                {creatingProduct ? 'Creating...' : 'Create Product'}
              </Button>
            </form>
          </CardBody>
        </Card>

        <Card className="lg:col-span-4">
          <CardHeader
            icon={Upload}
            title="Bulk Product Import"
            subtitle="Paste JSON array or CSV rows (max 200 per batch)"
          />
          <CardBody>
            <form onSubmit={handleBulkImport} className="space-y-3">
              <textarea
                rows={8}
                value={importPayloadText}
                onChange={(e) => setImportPayloadText(e.target.value)}
                placeholder={`name,brand,categorySlug,currentPrice,availabilityStatus,description\nSony Pulse Earbuds,Sony,audio-headphones,4999,In Stock,Wireless compact earbuds in INR`}
                className="w-full rounded-xl border border-line bg-canvas p-3 font-mono text-[11px] text-ink placeholder:text-ink-muted focus:border-brand focus:outline-none"
              />
              <Button
                type="submit"
                variant="primary"
                disabled={importing || !importPayloadText.trim()}
                className="w-full"
              >
                <Upload className="h-4 w-4" />
                {importing ? 'Importing...' : 'Validate & Import Batch'}
              </Button>
            </form>
          </CardBody>
        </Card>

        <Card className="lg:col-span-4">
          <CardHeader
            icon={FolderKanban}
            title="Categories"
            subtitle="Add or remove unused catalog categories"
          />
          <CardBody className="space-y-4">
            <form onSubmit={handleCreateCategory} className="space-y-2">
              <input
                type="text"
                required
                placeholder="Category name"
                value={newCategory.name}
                onChange={(e) => setNewCategory({ ...newCategory, name: e.target.value })}
                className="w-full rounded-xl border border-line bg-canvas px-3 py-2 text-sm text-ink placeholder:text-ink-muted focus:border-brand focus:outline-none"
              />
              <input
                type="text"
                placeholder="Short description"
                value={newCategory.description}
                onChange={(e) => setNewCategory({ ...newCategory, description: e.target.value })}
                className="w-full rounded-xl border border-line bg-canvas px-3 py-2 text-sm text-ink placeholder:text-ink-muted focus:border-brand focus:outline-none"
              />
              <Button type="submit" variant="secondary" disabled={creatingCategory} className="w-full">
                {creatingCategory ? 'Saving...' : 'Create Category'}
              </Button>
            </form>

            <div className="max-h-52 space-y-1.5 overflow-y-auto border-t border-line pt-3">
              {categories.map((cat) => (
                <div
                  key={cat._id}
                  className="flex items-center justify-between rounded-xl border border-line bg-canvas px-3 py-1.5 text-xs"
                >
                  <span className="font-medium text-ink">{cat.name}</span>
                  <button
                    type="button"
                    onClick={() => handleDeleteCategory(cat)}
                    className="rounded p-1 text-ink-muted transition hover:bg-rose-50 hover:text-rose-600"
                    aria-label={`Delete category ${cat.name}`}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </CardBody>
        </Card>
      </div>

      <ConfirmActionModal
        open={Boolean(deleteTarget)}
        title="Delete Catalog Product"
        description={
          deleteTarget
            ? `Permanently delete "${deleteTarget.name}" and its associated reviews? This action will be recorded in Audit Logs.`
            : ''
        }
        confirmLabel="Delete Product"
        tone="danger"
        loading={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={confirmDeleteProduct}
      />
    </div>
  );
}
