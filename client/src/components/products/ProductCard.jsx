import { Link } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { GitCompare, Heart, Star } from 'lucide-react';
import { toggleCompareProduct } from '../../store/slices/compareSlice';
import { addWishlistItem, removeWishlistItem } from '../../store/slices/wishlistSlice';
import { addToast } from '../../store/slices/uiSlice';
import { DataSourceBadge } from '../common/StateBlocks';
import { formatPrice } from '../../utils/formatPrice';

export default function ProductCard({ product }) {
  const dispatch = useDispatch();
  const user = useSelector((state) => state.auth.user);
  const wishlistItems = useSelector((state) => state.wishlist.items);
  const compareItems = useSelector((state) => state.compare.items);

  const wishlistEntry = wishlistItems.find(
    (w) => (w.product?._id || w.product) === product._id
  );
  const isWishlisted = Boolean(wishlistEntry);
  const isCompared = compareItems.some((c) => c._id === product._id);

  const discountPct =
    product.originalPrice && product.originalPrice > product.currentPrice
      ? Math.round(((product.originalPrice - product.currentPrice) / product.originalPrice) * 100)
      : 0;

  const handleToggleWishlist = async (e) => {
    e.preventDefault();
    if (!user) {
      dispatch(
        addToast({
          type: 'info',
          title: 'Sign in required',
          message: 'Sign in to save products and track target prices.',
        })
      );
      return;
    }
    try {
      if (isWishlisted) {
        await dispatch(removeWishlistItem(wishlistEntry._id)).unwrap();
        dispatch(addToast({ type: 'info', title: 'Removed from wishlist' }));
      } else {
        await dispatch(addWishlistItem({ productId: product._id })).unwrap();
        dispatch(
          addToast({
            type: 'success',
            title: 'Added to wishlist',
            message: `Tracking ${product.name} with default 10% target alert.`,
          })
        );
      }
    } catch (err) {
      dispatch(addToast({ type: 'error', title: 'Action failed', message: err.message }));
    }
  };

  const handleToggleCompare = (e) => {
    e.preventDefault();
    if (!isCompared && compareItems.length >= 4) {
      dispatch(
        addToast({
          type: 'warning',
          title: 'Compare limit reached',
          message: 'You can compare up to 4 products at a time.',
        })
      );
      return;
    }
    dispatch(toggleCompareProduct(product));
  };

  return (
    <div className="group flex flex-col overflow-hidden rounded-2xl border border-line bg-surface shadow-card transition-all hover:-translate-y-0.5 hover:border-brand-border hover:shadow-card-hover">
      <Link to={`/products/${product._id}`} className="relative block h-48 overflow-hidden bg-canvas">
        {product.images?.[0] ? (
          <img
            src={product.images[0]}
            alt={product.name}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full items-center justify-center bg-brand-soft text-sm font-semibold text-brand">
            {product.brand}
          </div>
        )}
        <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
          {discountPct > 0 && (
            <span className="rounded-full bg-success px-2.5 py-0.5 text-xs font-semibold text-white shadow-sm">
              -{discountPct}%
            </span>
          )}
          <DataSourceBadge source={product.dataSource} />
        </div>
        <div className="absolute right-3 top-3 flex flex-col gap-1.5">
          <button
            type="button"
            onClick={handleToggleWishlist}
            aria-label={isWishlisted ? 'Remove from wishlist' : 'Save to wishlist'}
            className={`rounded-full p-2 shadow-sm ring-1 ring-line backdrop-blur transition ${
              isWishlisted
                ? 'bg-rose-500 text-white ring-rose-500'
                : 'bg-surface/95 text-ink-secondary hover:bg-surface hover:text-rose-500'
            }`}
          >
            <Heart className={`h-4 w-4 ${isWishlisted ? 'fill-current' : ''}`} />
          </button>
          <button
            type="button"
            onClick={handleToggleCompare}
            aria-label={isCompared ? 'Remove from comparison' : 'Add to comparison'}
            className={`rounded-full p-2 shadow-sm ring-1 ring-line backdrop-blur transition ${
              isCompared
                ? 'bg-brand text-white ring-brand'
                : 'bg-surface/95 text-ink-secondary hover:bg-surface hover:text-brand'
            }`}
          >
            <GitCompare className="h-4 w-4" />
          </button>
        </div>
      </Link>

      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-center justify-between gap-2 text-xs text-ink-secondary">
          <span className="font-semibold uppercase tracking-wide text-brand">
            {product.brand}
          </span>
          <span className="truncate">{product.categoryName}</span>
        </div>

        <Link
          to={`/products/${product._id}`}
          className="mt-1.5 line-clamp-2 text-sm font-semibold text-ink transition group-hover:text-brand"
        >
          {product.name}
        </Link>

        <div className="mb-3 mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-ink-secondary">
          {(product.reviewCount || 0) > 0 ? (
            <div className="flex items-center gap-1.5">
              <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
              <span className="font-semibold text-ink">
                {product.averageRating?.toFixed(1) || '0.0'}
              </span>
              <span>({product.reviewCount} reviews)</span>
            </div>
          ) : (
            <span className="text-[11px] font-medium text-ink-muted">No reviews yet</span>
          )}
          <span
            className={`rounded-md px-1.5 py-0.5 text-[10px] font-semibold ${
              /out of stock/i.test(product.availabilityStatus || '')
                ? 'bg-rose-50 text-rose-700'
                : /limited/i.test(product.availabilityStatus || '')
                ? 'bg-warning-soft text-amber-800'
                : 'bg-success-soft text-success'
            }`}
          >
            {product.availabilityStatus || 'In Stock'}
          </span>
        </div>

        <div className="mt-auto flex items-end justify-between gap-2 border-t border-line/70 pt-3.5">
          <div className="min-w-0">
            <span className="text-lg font-bold text-ink">
              {formatPrice(product.currentPrice, product.currency)}
            </span>
            {product.originalPrice && product.originalPrice > product.currentPrice && (
              <span className="ml-1.5 inline-block text-xs text-ink-muted line-through">
                {formatPrice(product.originalPrice, product.currency)}
              </span>
            )}
          </div>
          <Link
            to={`/products/${product._id}`}
            className="shrink-0 whitespace-nowrap rounded-xl bg-brand px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-brand-hover"
          >
            Inspect AI
          </Link>
        </div>
      </div>
    </div>
  );
}
