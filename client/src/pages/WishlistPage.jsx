import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { BellRing, Heart, RefreshCw, Trash2 } from 'lucide-react';
import {
  fetchWishlist,
  removeWishlistItem,
  updateWishlistItem,
} from '../store/slices/wishlistSlice';
import { fetchNotifications } from '../store/slices/notificationsSlice';
import { addToast } from '../store/slices/uiSlice';
import { api } from '../services/api';
import { EmptyState, ErrorState } from '../components/common/StateBlocks';
import { PanelSkeleton } from '../components/common/Skeletons';
import { formatPrice, getCurrencySymbol } from '../utils/formatPrice';

export default function WishlistPage() {
  const dispatch = useDispatch();
  const { items, loading, error } = useSelector((state) => state.wishlist);
  const [editingTargets, setEditingTargets] = useState({});
  const [checking, setChecking] = useState(false);

  useEffect(() => {
    dispatch(fetchWishlist());
  }, [dispatch]);

  const handleUpdateTarget = async (item) => {
    const val = editingTargets[item._id];
    const targetPrice = val !== undefined ? Number(val) : item.targetPrice;
    try {
      await dispatch(
        updateWishlistItem({
          id: item._id,
          data: { targetPrice, notifyOnDrop: true },
        })
      ).unwrap();
      dispatch(fetchNotifications());
      dispatch(addToast({ type: 'success', title: 'Target price updated' }));
    } catch (err) {
      dispatch(addToast({ type: 'error', title: 'Update failed', message: err.message }));
    }
  };

  const handleCheckAlerts = async () => {
    setChecking(true);
    try {
      const res = await api.post('/wishlist/check-alerts');
      dispatch(fetchNotifications());
      dispatch(
        addToast({
          type: 'info',
          title: 'Price check complete',
          message: `Checked ${res.data.data.checkedItems} items; ${res.data.data.alertsTriggered} new alert(s) triggered.`,
        })
      );
    } catch (err) {
      dispatch(addToast({ type: 'error', title: 'Check failed', message: err.message }));
    } finally {
      setChecking(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-navy-900">Wishlist &amp; Target Price Alerts</h1>
          <p className="mt-1 text-sm text-slate-600">
            Track target prices on saved products and receive in-app or email alerts on drops.
          </p>
        </div>

        <button
          type="button"
          onClick={handleCheckAlerts}
          disabled={checking || items.length === 0}
          className="inline-flex items-center gap-2 rounded-xl bg-navy-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-navy-800 disabled:opacity-50"
        >
          <RefreshCw className={`h-4 w-4 ${checking ? 'animate-spin' : ''}`} />
          Run Price Alert Check
        </button>
      </div>

      {error ? (
        <ErrorState message={error} onRetry={() => dispatch(fetchWishlist())} />
      ) : loading ? (
        <PanelSkeleton rows={5} />
      ) : items.length === 0 ? (
        <EmptyState
          icon={Heart}
          title="Your wishlist is empty"
          description="Save products from the catalog to set target price alerts and track drops."
          action={
            <Link
              to="/products"
              className="rounded-xl bg-navy-900 px-4 py-2 text-sm font-semibold text-white"
            >
              Browse Products
            </Link>
          }
        />
      ) : (
        <div className="space-y-4">
          {items.map((item) => {
            const p = item.product;
            if (!p) return null;
            const targetReached =
              item.targetPrice !== undefined && p.currentPrice <= item.targetPrice;
            const inputVal =
              editingTargets[item._id] !== undefined
                ? editingTargets[item._id]
                : item.targetPrice ?? '';

            return (
              <div
                key={item._id}
                className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center"
              >
                <div className="flex items-center gap-4">
                  {p.images?.[0] && (
                    <img
                      src={p.images[0]}
                      alt={p.name}
                      className="h-20 w-20 rounded-xl object-cover"
                    />
                  )}
                  <div>
                    <Link
                      to={`/products/${p._id}`}
                      className="text-base font-bold text-navy-900 hover:underline"
                    >
                      {p.name}
                    </Link>
                    <p className="text-xs text-slate-500">
                      {p.brand} • Current:{' '}
                      <strong className="text-navy-900">
                        {formatPrice(p.currentPrice, p.currency)}
                      </strong>{' '}
                      • 90d Low: {formatPrice(p.lowestRecordedPrice, p.currency)}
                    </p>
                    {targetReached && (
                      <span className="mt-1 inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
                        <BellRing className="h-3 w-3" />
                        Target Price Reached!
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <label className="text-xs font-semibold text-slate-600">
                    Target ({getCurrencySymbol(p.currency)}):
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={inputVal}
                    onChange={(e) =>
                      setEditingTargets((prev) => ({ ...prev, [item._id]: e.target.value }))
                    }
                    className="w-24 rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm"
                  />
                  <button
                    type="button"
                    onClick={() => handleUpdateTarget(item)}
                    className="rounded-lg bg-navy-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-navy-800"
                  >
                    Save
                  </button>
                  <button
                    type="button"
                    onClick={() => dispatch(removeWishlistItem(item._id))}
                    className="rounded-lg border border-slate-200 p-2 text-slate-500 hover:bg-rose-50 hover:text-rose-600"
                    title="Remove"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
