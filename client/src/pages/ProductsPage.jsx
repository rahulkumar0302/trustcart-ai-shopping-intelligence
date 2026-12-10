import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import {
  Clock,
  ExternalLink,
  Filter,
  GitCompare,
  Globe,
  Lock,
  Search,
  ShoppingBag,
  SlidersHorizontal,
  Star,
  X,
} from 'lucide-react';
import { fetchProducts } from '../store/slices/productsSlice';
import { clearCompare } from '../store/slices/compareSlice';
import { api } from '../services/api';
import ProductCard from '../components/products/ProductCard';
import { ProductCardSkeleton } from '../components/common/Skeletons';
import { DataSourceBadge, EmptyState, ErrorState } from '../components/common/StateBlocks';
import { Card, CardBody } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { formatPrice } from '../utils/formatPrice';

export default function ProductsPage() {
  const dispatch = useDispatch();
  const user = useSelector((state) => state.auth.user);
  const { items, pagination, facets, loading, error } = useSelector((state) => state.products);
  const compareItems = useSelector((state) => state.compare.items);

  const [activeTab, setActiveTab] = useState('catalog');

  // Local TrustCart Catalog state
  const [filters, setFilters] = useState({
    search: '',
    category: '',
    brand: '',
    minPrice: '',
    maxPrice: '',
    minRating: '',
    availability: '',
    sort: 'newest',
    page: 1,
    limit: 12,
  });
  const [searchInput, setSearchInput] = useState('');

  // Live Amazon.in Search state
  const [amazonStatus, setAmazonStatus] = useState({
    loading: true,
    enabled: false,
    marketplace: 'www.amazon.in',
  });
  const [amazonQuery, setAmazonQuery] = useState({
    keywords: '',
    minPrice: '',
    maxPrice: '',
    sortBy: '',
    page: 1,
    limit: 8,
  });
  const [amazonInput, setAmazonInput] = useState('');
  const [amazonResults, setAmazonResults] = useState(null);
  const [amazonLoading, setAmazonLoading] = useState(false);
  const [amazonError, setAmazonError] = useState('');

  useEffect(() => {
    dispatch(fetchProducts(filters));
  }, [dispatch, filters]);

  useEffect(() => {
    let active = true;
    api
      .get('/products/amazon/status')
      .then((res) => {
        if (active) {
          setAmazonStatus({ loading: false, ...res.data.data });
        }
      })
      .catch(() => {
        if (active) {
          setAmazonStatus({ loading: false, enabled: false, marketplace: 'www.amazon.in' });
        }
      });
    return () => {
      active = false;
    };
  }, []);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setFilters((prev) => ({ ...prev, search: searchInput.trim(), page: 1 }));
  };

  const resetFilters = () => {
    setSearchInput('');
    setFilters({
      search: '',
      category: '',
      brand: '',
      minPrice: '',
      maxPrice: '',
      minRating: '',
      availability: '',
      sort: 'newest',
      page: 1,
      limit: 12,
    });
  };

  const runAmazonSearch = async (params) => {
    if (!params.keywords || params.keywords.trim().length < 2) return;
    setAmazonLoading(true);
    setAmazonError('');
    try {
      const cleanParams = Object.fromEntries(
        Object.entries(params).filter(([, v]) => v !== '' && v !== null && v !== undefined)
      );
      const res = await api.get('/products/amazon/search', { params: cleanParams });
      setAmazonResults(res.data.data);
    } catch (err) {
      setAmazonError(err.message);
    } finally {
      setAmazonLoading(false);
    }
  };

  const handleAmazonSubmit = (e) => {
    e.preventDefault();
    const next = { ...amazonQuery, keywords: amazonInput.trim(), page: 1 };
    setAmazonQuery(next);
    runAmazonSearch(next);
  };

  const hasActiveFilters = Boolean(
    filters.search ||
      filters.category ||
      filters.brand ||
      filters.minPrice ||
      filters.maxPrice ||
      filters.minRating ||
      filters.availability ||
      filters.sort !== 'newest'
  );

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">
      {/* Header + Tabs */}
      <div className="flex flex-col justify-between gap-4 border-b border-line pb-5 lg:flex-row lg:items-end">
        <div>
          <Badge variant="brand">Catalog &amp; Live Discovery</Badge>
          <h1 className="mt-2 text-2xl font-bold tracking-tight text-ink sm:text-3xl">
            Product Intelligence Catalog
          </h1>
          <p className="mt-1 text-sm text-ink-secondary">
            Browse verified TrustCart specs or search live Amazon.in listings when configured.
          </p>
        </div>

        <div className="inline-flex w-fit flex-wrap rounded-xl border border-line bg-surface p-1 shadow-card">
          <button
            type="button"
            onClick={() => setActiveTab('catalog')}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition ${
              activeTab === 'catalog'
                ? 'bg-brand text-white shadow-sm'
                : 'text-ink-secondary hover:bg-canvas hover:text-ink'
            }`}
          >
            <ShoppingBag className="h-4 w-4" />
            TrustCart Catalog
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('amazon')}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition ${
              activeTab === 'amazon'
                ? 'bg-brand text-white shadow-sm'
                : 'text-ink-secondary hover:bg-canvas hover:text-ink'
            }`}
          >
            <Globe className="h-4 w-4" />
            Live Amazon.in Search
            <span
              className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                amazonStatus.enabled
                  ? activeTab === 'amazon'
                    ? 'bg-white/20 text-white'
                    : 'bg-success-soft text-success'
                  : activeTab === 'amazon'
                  ? 'bg-white/20 text-white'
                  : 'bg-canvas text-ink-secondary'
              }`}
            >
              {amazonStatus.loading ? '...' : amazonStatus.enabled ? 'Live' : 'Unconfigured'}
            </span>
          </button>
        </div>
      </div>

      {activeTab === 'catalog' ? (
        <>
          {/* Search + Filters Card */}
          <Card>
            <CardBody className="space-y-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <form onSubmit={handleSearchSubmit} className="flex w-full max-w-xl gap-2">
                  <div className="relative flex-1">
                    <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-ink-muted" />
                    <input
                      type="text"
                      value={searchInput}
                      onChange={(e) => setSearchInput(e.target.value)}
                      placeholder="Search mobiles, laptops, shoes, beauty, brands..."
                      className="w-full rounded-xl border border-line bg-canvas py-2 pl-9 pr-3 text-sm text-ink placeholder:text-ink-muted focus:border-brand focus:bg-surface focus:outline-none"
                    />
                  </div>
                  <Button type="submit" variant="primary">
                    Search
                  </Button>
                </form>

                <div className="flex items-center gap-3 text-xs text-ink-secondary">
                  {!loading && (
                    <span>
                      Showing <strong className="text-ink">{items.length}</strong> of{' '}
                      <strong className="text-ink">{pagination.total || 0}</strong> products
                    </span>
                  )}
                  {hasActiveFilters && (
                    <button
                      type="button"
                      onClick={resetFilters}
                      className="inline-flex items-center gap-1 rounded-lg bg-brand-soft px-2.5 py-1 font-semibold text-brand transition hover:bg-brand-border/60"
                    >
                      <X className="h-3.5 w-3.5" />
                      Clear all
                    </button>
                  )}
                </div>
              </div>

              <div className="grid gap-3 border-t border-line pt-4 sm:grid-cols-2 lg:grid-cols-6">
                <div>
                  <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-ink-secondary">
                    Category
                  </label>
                  <select
                    value={filters.category}
                    onChange={(e) => setFilters((f) => ({ ...f, category: e.target.value, page: 1 }))}
                    className="w-full rounded-xl border border-line bg-canvas px-3 py-2 text-sm text-ink focus:border-brand focus:bg-surface focus:outline-none"
                  >
                    <option value="">All Categories</option>
                    {facets.categories.map((c) => (
                      <option key={c._id} value={c._id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-ink-secondary">
                    Brand
                  </label>
                  <select
                    value={filters.brand}
                    onChange={(e) => setFilters((f) => ({ ...f, brand: e.target.value, page: 1 }))}
                    className="w-full rounded-xl border border-line bg-canvas px-3 py-2 text-sm text-ink focus:border-brand focus:bg-surface focus:outline-none"
                  >
                    <option value="">All Brands</option>
                    {facets.brands.map((b) => (
                      <option key={b} value={b}>
                        {b}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-ink-secondary">
                    Min Price (₹)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={filters.minPrice}
                    onChange={(e) => setFilters((f) => ({ ...f, minPrice: e.target.value, page: 1 }))}
                    placeholder="0"
                    className="w-full rounded-xl border border-line bg-canvas px-3 py-2 text-sm text-ink placeholder:text-ink-muted focus:border-brand focus:bg-surface focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-ink-secondary">
                    Max Price (₹)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={filters.maxPrice}
                    onChange={(e) => setFilters((f) => ({ ...f, maxPrice: e.target.value, page: 1 }))}
                    placeholder="200000"
                    className="w-full rounded-xl border border-line bg-canvas px-3 py-2 text-sm text-ink placeholder:text-ink-muted focus:border-brand focus:bg-surface focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-ink-secondary">
                    Availability
                  </label>
                  <select
                    value={filters.availability}
                    onChange={(e) => setFilters((f) => ({ ...f, availability: e.target.value, page: 1 }))}
                    className="w-full rounded-xl border border-line bg-canvas px-3 py-2 text-sm text-ink focus:border-brand focus:bg-surface focus:outline-none"
                  >
                    <option value="">All Stock</option>
                    <option value="In Stock">In Stock</option>
                    <option value="Limited Stock">Limited Stock</option>
                    <option value="Out of Stock">Out of Stock</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-ink-secondary">
                    Sort By
                  </label>
                  <div className="flex gap-2">
                    <select
                      value={filters.sort}
                      onChange={(e) => setFilters((f) => ({ ...f, sort: e.target.value, page: 1 }))}
                      className="w-full rounded-xl border border-line bg-canvas px-3 py-2 text-sm text-ink focus:border-brand focus:bg-surface focus:outline-none"
                    >
                      <option value="newest">Newest</option>
                      <option value="rating_desc">Highest Rated</option>
                      <option value="price_asc">Price: Low to High</option>
                      <option value="price_desc">Price: High to Low</option>
                      <option value="popular">Most Reviewed</option>
                    </select>
                    <button
                      type="button"
                      onClick={resetFilters}
                      title="Reset filters"
                      aria-label="Reset filters"
                      className="inline-flex shrink-0 items-center justify-center rounded-xl border border-line bg-canvas px-2.5 text-ink-secondary transition hover:border-brand-border hover:bg-brand-soft hover:text-brand"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>

              {/* Category Quick Navigation */}
              {facets.categories?.length > 0 && (
                <div className="flex items-center gap-2 overflow-x-auto border-t border-line/70 pt-3 pb-0.5">
                  <button
                    type="button"
                    onClick={() => setFilters((f) => ({ ...f, category: '', page: 1 }))}
                    className={`shrink-0 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                      !filters.category
                        ? 'bg-brand text-white'
                        : 'border border-line bg-canvas text-ink-secondary hover:border-brand-border hover:text-brand'
                    }`}
                  >
                    All Categories
                  </button>
                  {facets.categories.map((c) => (
                    <button
                      key={c._id}
                      type="button"
                      onClick={() => setFilters((f) => ({ ...f, category: c._id, page: 1 }))}
                      className={`shrink-0 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                        filters.category === c._id
                          ? 'bg-brand text-white'
                          : 'border border-line bg-canvas text-ink-secondary hover:border-brand-border hover:text-brand'
                      }`}
                    >
                      {c.name}
                    </button>
                  ))}
                </div>
              )}
            </CardBody>
          </Card>

          {/* Compare Tray Banner */}
          {compareItems.length > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-brand-border bg-brand-soft px-4 py-3 text-ink shadow-card">
              <div className="flex flex-wrap items-center gap-2 text-sm">
                <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-brand text-white">
                  <GitCompare className="h-4 w-4" />
                </div>
                <span className="font-semibold text-ink">
                  {compareItems.length} selected for comparison:
                </span>
                <span className="text-ink-secondary">
                  {compareItems.map((c) => c.name.split(' ').slice(0, 3).join(' ')).join(' • ')}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => dispatch(clearCompare())}
                  className="rounded-lg px-3 py-1.5 text-xs font-semibold text-ink-secondary transition hover:bg-surface hover:text-ink"
                >
                  Clear
                </button>
                <Button to="/compare" variant="primary" size="sm">
                  Compare Now
                </Button>
              </div>
            </div>
          )}

          {/* Results */}
          {error ? (
            <ErrorState message={error} onRetry={() => dispatch(fetchProducts(filters))} />
          ) : loading ? (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {Array.from({ length: 8 }).map((_, i) => (
                <ProductCardSkeleton key={i} />
              ))}
            </div>
          ) : items.length === 0 ? (
            <EmptyState
              icon={SlidersHorizontal}
              title="No matching products found"
              description="Try broadening your search terms or clearing active price and brand filters."
              action={
                <Button type="button" onClick={resetFilters} variant="primary">
                  <Filter className="h-4 w-4" />
                  Reset Filters
                </Button>
              }
            />
          ) : (
            <>
              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
                {items.map((product) => (
                  <ProductCard key={product._id} product={product} />
                ))}
              </div>

              {pagination.totalPages > 1 && (
                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-5">
                  <div className="flex flex-wrap items-center gap-3">
                    <p className="text-sm text-ink-secondary">
                      Showing page <span className="font-semibold text-ink">{pagination.page}</span> of{' '}
                      <span className="font-semibold text-ink">{pagination.totalPages}</span> (
                      {pagination.total} products)
                    </p>
                    <select
                      aria-label="Products per page"
                      value={filters.limit}
                      onChange={(e) =>
                        setFilters((f) => ({ ...f, limit: Number(e.target.value), page: 1 }))
                      }
                      className="rounded-xl border border-line bg-canvas px-2.5 py-1 text-xs font-medium text-ink focus:border-brand focus:outline-none"
                    >
                      <option value={12}>12 / page</option>
                      <option value={24}>24 / page</option>
                      <option value={48}>48 / page</option>
                    </select>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      disabled={pagination.page <= 1}
                      onClick={() => setFilters((f) => ({ ...f, page: f.page - 1 }))}
                    >
                      Previous
                    </Button>
                    {Array.from(
                      new Set(
                        [
                          1,
                          pagination.page - 1,
                          pagination.page,
                          pagination.page + 1,
                          pagination.totalPages,
                        ].filter((p) => p >= 1 && p <= pagination.totalPages)
                      )
                    )
                      .sort((a, b) => a - b)
                      .map((pNum, idx, arr) => (
                        <span key={pNum} className="inline-flex items-center gap-1.5">
                          {idx > 0 && pNum - arr[idx - 1] > 1 && (
                            <span className="px-1 text-xs text-ink-muted">...</span>
                          )}
                          <button
                            type="button"
                            onClick={() => setFilters((f) => ({ ...f, page: pNum }))}
                            className={`min-w-[32px] rounded-xl px-2.5 py-1.5 text-xs font-semibold transition ${
                              pNum === pagination.page
                                ? 'bg-brand text-white'
                                : 'border border-line bg-surface text-ink-secondary hover:border-brand-border hover:text-brand'
                            }`}
                          >
                            {pNum}
                          </button>
                        </span>
                      ))}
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
        </>
      ) : (
        /* Live Amazon.in Search Tab */
        <div className="space-y-6">
          {amazonStatus.loading ? (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {Array.from({ length: 4 }).map((_, i) => (
                <ProductCardSkeleton key={i} />
              ))}
            </div>
          ) : !amazonStatus.enabled ? (
            <EmptyState
              icon={Globe}
              title="Amazon India (www.amazon.in) API Not Configured"
              description="Live Amazon.in product search requires valid Amazon Creators API credentials and an approved Associate Partner Tag on the backend server. Sample products remain available in the TrustCart Catalog tab."
              action={
                <Button type="button" variant="primary" onClick={() => setActiveTab('catalog')}>
                  Browse TrustCart Catalog
                </Button>
              }
            />
          ) : !user ? (
            <EmptyState
              icon={Lock}
              title="Sign in to search Live Amazon.in"
              description="Live Amazon India catalog lookups are authenticated to protect API quotas. Sign in or create a free TrustCart account to search live listings."
              action={
                <Button to="/login" variant="primary">
                  Sign In to Continue
                </Button>
              }
            />
          ) : (
            <>
              <Card>
                <CardBody>
                  <form
                    onSubmit={handleAmazonSubmit}
                    className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6"
                  >
                    <div className="lg:col-span-2">
                      <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-ink-secondary">
                        Search Amazon.in
                      </label>
                      <div className="relative">
                        <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-ink-muted" />
                        <input
                          type="text"
                          required
                          minLength={2}
                          value={amazonInput}
                          onChange={(e) => setAmazonInput(e.target.value)}
                          placeholder="e.g. Sony headphones, smartwatch, laptop..."
                          className="w-full rounded-xl border border-line bg-canvas py-2 pl-9 pr-3 text-sm text-ink placeholder:text-ink-muted focus:border-brand focus:bg-surface focus:outline-none"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-ink-secondary">
                        Min Price (₹)
                      </label>
                      <input
                        type="number"
                        min="0"
                        value={amazonQuery.minPrice}
                        onChange={(e) =>
                          setAmazonQuery((q) => ({ ...q, minPrice: e.target.value }))
                        }
                        placeholder="1000"
                        className="w-full rounded-xl border border-line bg-canvas px-3 py-2 text-sm text-ink placeholder:text-ink-muted focus:border-brand focus:bg-surface focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-ink-secondary">
                        Max Price (₹)
                      </label>
                      <input
                        type="number"
                        min="0"
                        value={amazonQuery.maxPrice}
                        onChange={(e) =>
                          setAmazonQuery((q) => ({ ...q, maxPrice: e.target.value }))
                        }
                        placeholder="50000"
                        className="w-full rounded-xl border border-line bg-canvas px-3 py-2 text-sm text-ink placeholder:text-ink-muted focus:border-brand focus:bg-surface focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-ink-secondary">
                        Sort By
                      </label>
                      <select
                        value={amazonQuery.sortBy}
                        onChange={(e) =>
                          setAmazonQuery((q) => ({ ...q, sortBy: e.target.value }))
                        }
                        className="w-full rounded-xl border border-line bg-canvas px-3 py-2 text-sm text-ink focus:border-brand focus:bg-surface focus:outline-none"
                      >
                        <option value="">Default (Relevance)</option>
                        <option value="AvgCustomerReviews">Top Customer Reviews</option>
                        <option value="Price:LowToHigh">Price: Low to High</option>
                        <option value="Price:HighToLow">Price: High to Low</option>
                        <option value="NewestArrivals">Newest Arrivals</option>
                      </select>
                    </div>

                    <div className="flex items-end">
                      <Button
                        type="submit"
                        variant="primary"
                        disabled={amazonLoading || amazonInput.trim().length < 2}
                        className="w-full"
                      >
                        {amazonLoading ? 'Searching...' : 'Search Amazon.in'}
                      </Button>
                    </div>
                  </form>
                </CardBody>
              </Card>

              {amazonError ? (
                <ErrorState
                  title="Amazon.in Search Error"
                  message={amazonError}
                  onRetry={() => runAmazonSearch(amazonQuery)}
                />
              ) : amazonLoading ? (
                <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
                  {Array.from({ length: 4 }).map((_, i) => (
                    <ProductCardSkeleton key={i} />
                  ))}
                </div>
              ) : !amazonResults ? (
                <EmptyState
                  icon={Search}
                  title="Search Live Amazon.in Products"
                  description="Enter keywords above to fetch live product titles, INR pricing, availability, and affiliate links directly from Amazon India Creators API."
                />
              ) : amazonResults.items?.length === 0 ? (
                <EmptyState
                  icon={SlidersHorizontal}
                  title="No Amazon.in results found"
                  description="Try different search keywords or adjust your INR price filters."
                />
              ) : (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-ink-secondary">
                    <span>
                      Marketplace: <strong className="text-ink">{amazonResults.marketplace}</strong> •{' '}
                      {amazonResults.items.length} results shown
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5 text-ink-muted" />
                      Updated: {new Date(amazonResults.syncedAt).toLocaleString()}
                      {amazonResults.fromCache ? ' (cached)' : ''}
                    </span>
                  </div>

                  <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
                    {amazonResults.items.map((item) => (
                      <div
                        key={item.asin}
                        className="group flex flex-col overflow-hidden rounded-2xl border border-line bg-surface shadow-card transition-all hover:-translate-y-0.5 hover:border-brand-border hover:shadow-card-hover"
                      >
                        <Link
                          to={`/products/amazon/${item.asin}`}
                          className="relative block h-48 overflow-hidden bg-white p-4"
                        >
                          {item.images?.[0] ? (
                            <img
                              src={item.images[0]}
                              alt={item.name}
                              loading="lazy"
                              className="h-full w-full object-contain transition-transform duration-300 group-hover:scale-105"
                            />
                          ) : (
                            <div className="flex h-full items-center justify-center rounded-xl bg-canvas text-xs font-medium text-ink-muted">
                              No image
                            </div>
                          )}
                          <div className="absolute left-3 top-3">
                            <DataSourceBadge source="live" />
                          </div>
                        </Link>

                        <div className="flex flex-1 flex-col border-t border-line p-4">
                          <div className="flex items-center justify-between gap-2 text-xs text-ink-secondary">
                            <span className="font-semibold uppercase tracking-wide text-brand">
                              {item.brand}
                            </span>
                            <span className="truncate font-mono text-[11px]">{item.asin}</span>
                          </div>

                          <Link
                            to={`/products/amazon/${item.asin}`}
                            className="mt-1.5 line-clamp-2 text-sm font-semibold text-ink transition group-hover:text-brand"
                          >
                            {item.name}
                          </Link>

                          <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
                            {item.averageRating !== null && (
                              <span className="inline-flex items-center gap-1 font-semibold text-amber-700">
                                <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                                {item.averageRating.toFixed(1)}
                                {item.reviewCount !== null && ` (${item.reviewCount})`}
                              </span>
                            )}
                            <Badge variant={item.inStock ? 'success' : 'warning'}>
                              {item.availabilityStatus}
                            </Badge>
                          </div>

                          <div className="mt-3">
                            <span className="text-lg font-bold text-ink">
                              {item.displayPrice ||
                                formatPrice(item.currentPrice, item.currency, 'Check price on Amazon.in')}
                            </span>
                            {item.originalPrice &&
                              item.currentPrice &&
                              item.originalPrice > item.currentPrice && (
                                <span className="ml-2 text-xs text-ink-muted line-through">
                                  {formatPrice(item.originalPrice, item.currency)}
                                </span>
                              )}
                          </div>

                          <p className="mt-1 text-[11px] text-ink-muted">
                            Synced: {new Date(item.syncedAt).toLocaleTimeString()}
                          </p>

                          <div className="mt-auto flex gap-2 border-t border-line/70 pt-3.5">
                            <Button
                              to={`/products/amazon/${item.asin}`}
                              variant="secondary"
                              size="sm"
                              className="flex-1"
                            >
                              Details
                            </Button>
                            {item.affiliateUrl && (
                              <a
                                href={item.affiliateUrl}
                                target="_blank"
                                rel="noopener noreferrer sponsored"
                                className="inline-flex flex-1 items-center justify-center gap-1 rounded-xl bg-amber-400 px-3 py-1.5 text-xs font-bold text-ink transition hover:bg-amber-300"
                              >
                                Amazon
                                <ExternalLink className="h-3 w-3" />
                              </a>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>

                  {amazonResults.dataDisclaimer && (
                    <p className="text-xs text-ink-secondary">{amazonResults.dataDisclaimer}</p>
                  )}

                  {/* Pagination */}
                  <div className="flex items-center justify-between border-t border-line pt-4">
                    <span className="text-xs text-ink-secondary">Page {amazonQuery.page}</span>
                    <div className="flex gap-2">
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        disabled={amazonQuery.page <= 1}
                        onClick={() => {
                          const next = { ...amazonQuery, page: amazonQuery.page - 1 };
                          setAmazonQuery(next);
                          runAmazonSearch(next);
                        }}
                      >
                        Previous
                      </Button>
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        disabled={
                          amazonQuery.page >= 10 ||
                          amazonResults.items.length < amazonQuery.limit
                        }
                        onClick={() => {
                          const next = { ...amazonQuery, page: amazonQuery.page + 1 };
                          setAmazonQuery(next);
                          runAmazonSearch(next);
                        }}
                      >
                        Next
                      </Button>
                    </div>
                  </div>
                </>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}
