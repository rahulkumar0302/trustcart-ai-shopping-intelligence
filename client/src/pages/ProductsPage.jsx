import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { Filter, GitCompare, Search, SlidersHorizontal, X } from 'lucide-react';
import { fetchProducts } from '../store/slices/productsSlice';
import { clearCompare } from '../store/slices/compareSlice';
import ProductCard from '../components/products/ProductCard';
import { ProductCardSkeleton } from '../components/common/Skeletons';
import { EmptyState, ErrorState } from '../components/common/StateBlocks';

export default function ProductsPage() {
  const dispatch = useDispatch();
  const { items, pagination, facets, loading, error } = useSelector((state) => state.products);
  const compareItems = useSelector((state) => state.compare.items);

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

  useEffect(() => {
    dispatch(fetchProducts(filters));
  }, [dispatch, filters]);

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

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-3xl font-bold text-navy-900">Product Intelligence Catalog</h1>
          <p className="mt-1 text-sm text-slate-600">
            Browse verified specs, sample &amp; curated pricing trends, and AI-analyzed reviews.
          </p>
        </div>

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
              Min Price ($)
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
              Max Price ($)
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

          {/* Pagination */}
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
    </div>
  );
}
