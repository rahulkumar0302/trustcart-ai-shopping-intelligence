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
    <div className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition-all hover:-translate-y-0.5 hover:border-navy-600/30 hover:shadow-md">
      <Link to={`/products/${product._id}`} className="relative block h-48 overflow-hidden bg-slate-100">
        {product.images?.[0] ? (
          <img
            src={product.images[0]}
            alt={product.name}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full items-center justify-center bg-navy-900/5 text-sm font-medium text-navy-800">
            {product.brand}
          </div>
        )}
        <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
          {discountPct > 0 && (
            <span className="rounded-full bg-emerald-600 px-2.5 py-0.5 text-xs font-semibold text-white shadow-sm">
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
            className={`rounded-full p-2 shadow-sm backdrop-blur transition ${
              isWishlisted
                ? 'bg-rose-500 text-white'
                : 'bg-white/90 text-slate-600 hover:bg-white hover:text-rose-500'
            }`}
          >
            <Heart className={`h-4 w-4 ${isWishlisted ? 'fill-current' : ''}`} />
          </button>
          <button
            type="button"
            onClick={handleToggleCompare}
            aria-label={isCompared ? 'Remove from comparison' : 'Add to comparison'}
            className={`rounded-full p-2 shadow-sm backdrop-blur transition ${
              isCompared
                ? 'bg-navy-900 text-white'
                : 'bg-white/90 text-slate-600 hover:bg-white hover:text-navy-900'
            }`}
          >
            <GitCompare className="h-4 w-4" />
          </button>
        </div>
      </Link>

      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-center justify-between text-xs text-slate-500">
          <span className="font-semibold uppercase tracking-wide text-navy-700">
            {product.brand}
          </span>
          <span>{product.categoryName}</span>
        </div>

        <Link
          to={`/products/${product._id}`}
          className="mt-1.5 line-clamp-2 text-sm font-semibold text-slate-900 hover:text-navy-700"
        >
          {product.name}
        </Link>

        <div className="mt-2 flex items-center gap-1.5 text-xs text-slate-600">
          <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
          <span className="font-semibold text-slate-900">{product.averageRating?.toFixed(1) || '0.0'}</span>
          <span>({product.reviewCount || 0} reviews)</span>
        </div>

        <div className="mt-auto flex items-end justify-between pt-4">
          <div>
            <span className="text-lg font-bold text-navy-900">
              {formatPrice(product.currentPrice, product.currency)}
            </span>
            {product.originalPrice && product.originalPrice > product.currentPrice && (
              <span className="ml-2 text-xs text-slate-400 line-through">
                {formatPrice(product.originalPrice, product.currency)}
              </span>
            )}
          </div>
          <Link
            to={`/products/${product._id}`}
            className="rounded-lg bg-navy-900 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-navy-800"
          >
            Inspect AI
          </Link>
        </div>
      </div>
    </div>
  );
}
