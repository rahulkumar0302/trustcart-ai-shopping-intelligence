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
    sort: 'newest',
    page: 1,
    limit: 8,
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
      sort: 'newest',
      page: 1,
      limit: 8,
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

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Header + Tabs */}
      <div className="mb-6 flex flex-col justify-between gap-4 border-b border-slate-200 pb-5 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-3xl font-bold text-navy-900">Product Intelligence Catalog</h1>
          <p className="mt-1 text-sm text-slate-600">
            Browse verified TrustCart specs or search live Amazon.in listings when configured.
          </p>
        </div>

        <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 shadow-sm">
          <button
            type="button"
            onClick={() => setActiveTab('catalog')}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition ${
              activeTab === 'catalog'
                ? 'bg-navy-900 text-white'
                : 'text-slate-600 hover:bg-slate-100'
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
                ? 'bg-navy-900 text-white'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <Globe className="h-4 w-4" />
            Live Amazon.in Search
            <span
              className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                amazonStatus.enabled
                  ? 'bg-emerald-500/20 text-emerald-500'
                  : 'bg-slate-200 text-slate-600'
              }`}
            >
              {amazonStatus.loading ? '...' : amazonStatus.enabled ? 'Live' : 'Unconfigured'}
            </span>
          </button>
        </div>
      </div>

      {activeTab === 'catalog' ? (
        <>
          <div className="mb-6 flex justify-end">
            <form onSubmit={handleSearchSubmit} className="flex w-full max-w-md gap-2">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  placeholder="Search headphones, laptops, OLED..."
                  className="w-full rounded-xl border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm focus:border-navy-700 focus:outline-none"
                />
              </div>
              <button
                type="submit"
                className="rounded-xl bg-navy-900 px-4 py-2 text-sm font-semibold text-white hover:bg-navy-800"
              >
                Search
              </button>
            </form>
          </div>

          {/* Filters Bar */}
          <div className="mb-6 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
              <div>
                <label className="mb-1 block text-[11px] font-semibold uppercase text-slate-500">
                  Category
                </label>
                <select
                  value={filters.category}
                  onChange={(e) => setFilters((f) => ({ ...f, category: e.target.value, page: 1 }))}
                  className="w-full rounded-lg border border-slate-300 px-2.5 py-2 text-sm focus:border-navy-700 focus:outline-none"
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
                <label className="mb-1 block text-[11px] font-semibold uppercase text-slate-500">
                  Brand
                </label>
                <select
                  value={filters.brand}
                  onChange={(e) => setFilters((f) => ({ ...f, brand: e.target.value, page: 1 }))}
                  className="w-full rounded-lg border border-slate-300 px-2.5 py-2 text-sm focus:border-navy-700 focus:outline-none"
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
                <label className="mb-1 block text-[11px] font-semibold uppercase text-slate-500">
                  Min Price
                </label>
                <input
                  type="number"
                  min="0"
                  value={filters.minPrice}
                  onChange={(e) => setFilters((f) => ({ ...f, minPrice: e.target.value, page: 1 }))}
                  placeholder="0"
                  className="w-full rounded-lg border border-slate-300 px-2.5 py-2 text-sm focus:border-navy-700 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-[11px] font-semibold uppercase text-slate-500">
                  Max Price
                </label>
                <input
                  type="number"
                  min="0"
                  value={filters.maxPrice}
                  onChange={(e) => setFilters((f) => ({ ...f, maxPrice: e.target.value, page: 1 }))}
                  placeholder="2000"
                  className="w-full rounded-lg border border-slate-300 px-2.5 py-2 text-sm focus:border-navy-700 focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-[11px] font-semibold uppercase text-slate-500">
                  Min Rating
                </label>
                <select
                  value={filters.minRating}
                  onChange={(e) => setFilters((f) => ({ ...f, minRating: e.target.value, page: 1 }))}
                  className="w-full rounded-lg border border-slate-300 px-2.5 py-2 text-sm focus:border-navy-700 focus:outline-none"
                >
                  <option value="">Any Rating</option>
                  <option value="4.5">4.5+ Stars</option>
                  <option value="4">4.0+ Stars</option>
                  <option value="3">3.0+ Stars</option>
                </select>
              </div>

              <div>
                <label className="mb-1 block text-[11px] font-semibold uppercase text-slate-500">
                  Sort By
                </label>
                <div className="flex gap-2">
                  <select
                    value={filters.sort}
                    onChange={(e) => setFilters((f) => ({ ...f, sort: e.target.value, page: 1 }))}
                    className="w-full rounded-lg border border-slate-300 px-2.5 py-2 text-sm focus:border-navy-700 focus:outline-none"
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
                    className="rounded-lg border border-slate-300 px-2.5 text-slate-600 hover:bg-slate-100"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Compare Tray Banner */}
          {compareItems.length > 0 && (
            <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-navy-800 bg-navy-900 px-4 py-3 text-white shadow">
              <div className="flex items-center gap-2 text-sm">
                <GitCompare className="h-4 w-4 text-emerald-400" />
                <span className="font-semibold">{compareItems.length} selected for comparison:</span>
                <span className="text-slate-300">
                  {compareItems.map((c) => c.name.split(' ').slice(0, 3).join(' ')).join(' • ')}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => dispatch(clearCompare())}
                  className="rounded-lg px-3 py-1.5 text-xs font-medium text-slate-300 hover:bg-white/10"
                >
                  Clear
                </button>
                <Link
                  to="/compare"
                  className="rounded-lg bg-emerald-500 px-4 py-1.5 text-xs font-bold text-white hover:bg-emerald-600"
                >
                  Compare Now
                </Link>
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
                <button
                  type="button"
                  onClick={resetFilters}
                  className="inline-flex items-center gap-2 rounded-xl bg-navy-900 px-4 py-2 text-sm font-semibold text-white"
                >
                  <Filter className="h-4 w-4" />
                  Reset Filters
                </button>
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
                <div className="mt-8 flex items-center justify-between border-t border-slate-200 pt-5">
                  <p className="text-sm text-slate-600">
                    Showing page <span className="font-semibold">{pagination.page}</span> of{' '}
                    <span className="font-semibold">{pagination.totalPages}</span> ({pagination.total}{' '}
                    products)
                  </p>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      disabled={pagination.page <= 1}
                      onClick={() => setFilters((f) => ({ ...f, page: f.page - 1 }))}
                      className="rounded-lg border border-slate-300 bg-white px-3.5 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40"
                    >
                      Previous
                    </button>
                    <button
                      type="button"
                      disabled={pagination.page >= pagination.totalPages}
                      onClick={() => setFilters((f) => ({ ...f, page: f.page + 1 }))}
                      className="rounded-lg border border-slate-300 bg-white px-3.5 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40"
                    >
                      Next
                    </button>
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
                <button
                  type="button"
                  onClick={() => setActiveTab('catalog')}
                  className="rounded-xl bg-navy-900 px-4 py-2 text-sm font-semibold text-white hover:bg-navy-800"
                >
                  Browse TrustCart Catalog
                </button>
              }
            />
          ) : !user ? (
            <EmptyState
              icon={Lock}
              title="Sign in to search Live Amazon.in"
              description="Live Amazon India catalog lookups are authenticated to protect API quotas. Sign in or create a free TrustCart account to search live listings."
              action={
                <Link
                  to="/login"
                  className="inline-block rounded-xl bg-navy-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-navy-800"
                >
                  Sign In to Continue
                </Link>
              }
            />
          ) : (
            <>
              <form
                onSubmit={handleAmazonSubmit}
                className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
              >
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
                  <div className="lg:col-span-2">
                    <label className="mb-1 block text-[11px] font-semibold uppercase text-slate-500">
                      Search Amazon.in
                    </label>
                    <div className="relative">
                      <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                      <input
                        type="text"
                        required
                        minLength={2}
                        value={amazonInput}
                        onChange={(e) => setAmazonInput(e.target.value)}
                        placeholder="e.g. Sony headphones, smartwatch, laptop..."
                        className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-sm focus:border-navy-700 focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="mb-1 block text-[11px] font-semibold uppercase text-slate-500">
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
                      className="w-full rounded-lg border border-slate-300 px-2.5 py-2 text-sm"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-[11px] font-semibold uppercase text-slate-500">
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
                      className="w-full rounded-lg border border-slate-300 px-2.5 py-2 text-sm"
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-[11px] font-semibold uppercase text-slate-500">
                      Sort By
                    </label>
                    <select
                      value={amazonQuery.sortBy}
                      onChange={(e) =>
                        setAmazonQuery((q) => ({ ...q, sortBy: e.target.value }))
                      }
                      className="w-full rounded-lg border border-slate-300 px-2.5 py-2 text-sm"
                    >
                      <option value="">Default (Relevance)</option>
                      <option value="AvgCustomerReviews">Top Customer Reviews</option>
                      <option value="Price:LowToHigh">Price: Low to High</option>
                      <option value="Price:HighToLow">Price: High to Low</option>
                      <option value="NewestArrivals">Newest Arrivals</option>
                    </select>
                  </div>

                  <div className="flex items-end">
                    <button
                      type="submit"
                      disabled={amazonLoading || amazonInput.trim().length < 2}
                      className="w-full rounded-lg bg-navy-900 py-2 text-sm font-semibold text-white hover:bg-navy-800 disabled:opacity-50"
                    >
                      {amazonLoading ? 'Searching...' : 'Search Amazon.in'}
                    </button>
                  </div>
                </div>
              </form>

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
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                    <span>
                      Marketplace: <strong>{amazonResults.marketplace}</strong> •{' '}
                      {amazonResults.items.length} results shown
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5" />
                      Updated: {new Date(amazonResults.syncedAt).toLocaleString()}
                      {amazonResults.fromCache ? ' (cached)' : ''}
                    </span>
                  </div>

                  <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
                    {amazonResults.items.map((item) => (
                      <div
                        key={item.asin}
                        className="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
                      >
                        <Link
                          to={`/products/amazon/${item.asin}`}
                          className="relative block h-48 overflow-hidden bg-white p-3"
                        >
                          {item.images?.[0] ? (
                            <img
                              src={item.images[0]}
                              alt={item.name}
                              loading="lazy"
                              className="h-full w-full object-contain"
                            />
                          ) : (
                            <div className="flex h-full items-center justify-center bg-slate-50 text-xs font-medium text-slate-400">
                              No image
                            </div>
                          )}
                          <div className="absolute left-3 top-3">
                            <DataSourceBadge source="live" />
                          </div>
                        </Link>

                        <div className="flex flex-1 flex-col border-t border-slate-100 p-4">
                          <div className="flex items-center justify-between text-xs text-slate-500">
                            <span className="font-semibold uppercase tracking-wide text-navy-700">
                              {item.brand}
                            </span>
                            <span className="truncate">{item.asin}</span>
                          </div>

                          <Link
                            to={`/products/amazon/${item.asin}`}
                            className="mt-1.5 line-clamp-2 text-sm font-semibold text-slate-900 hover:text-navy-700"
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
                            <span
                              className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${
                                item.inStock
                                  ? 'bg-emerald-50 text-emerald-700'
                                  : 'bg-amber-50 text-amber-800'
                              }`}
                            >
                              {item.availabilityStatus}
                            </span>
                          </div>

                          <div className="mt-3">
                            <span className="text-lg font-bold text-navy-900">
                              {item.displayPrice ||
                                formatPrice(item.currentPrice, item.currency, 'Check price on Amazon.in')}
                            </span>
                            {item.originalPrice &&
                              item.currentPrice &&
                              item.originalPrice > item.currentPrice && (
                                <span className="ml-2 text-xs text-slate-400 line-through">
                                  {formatPrice(item.originalPrice, item.currency)}
                                </span>
                              )}
                          </div>

                          <p className="mt-1 text-[11px] text-slate-400">
                            Synced: {new Date(item.syncedAt).toLocaleTimeString()}
                          </p>

                          <div className="mt-auto flex gap-2 pt-4">
                            <Link
                              to={`/products/amazon/${item.asin}`}
                              className="flex-1 rounded-lg border border-slate-300 py-1.5 text-center text-xs font-semibold text-navy-900 hover:bg-slate-50"
                            >
                              Details
                            </Link>
                            {item.affiliateUrl && (
                              <a
                                href={item.affiliateUrl}
                                target="_blank"
                                rel="noopener noreferrer sponsored"
                                className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg bg-amber-400 py-1.5 text-xs font-bold text-navy-950 hover:bg-amber-300"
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
                    <p className="text-xs text-slate-500">{amazonResults.dataDisclaimer}</p>
                  )}

                  {/* Pagination */}
                  <div className="flex items-center justify-between border-t border-slate-200 pt-4">
                    <span className="text-xs text-slate-600">Page {amazonQuery.page}</span>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        disabled={amazonQuery.page <= 1}
                        onClick={() => {
                          const next = { ...amazonQuery, page: amazonQuery.page - 1 };
                          setAmazonQuery(next);
                          runAmazonSearch(next);
                        }}
                        className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 disabled:opacity-40"
                      >
                        Previous
                      </button>
                      <button
                        type="button"
                        disabled={
                          amazonQuery.page >= 10 ||
                          amazonResults.items.length < amazonQuery.limit
                        }
                        onClick={() => {
                          const next = { ...amazonQuery, page: amazonQuery.page + 1 };
                          setAmazonQuery(next);
                          runAmazonSearch(next);
                        }}
                        className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 disabled:opacity-40"
                      >
                        Next
                      </button>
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
