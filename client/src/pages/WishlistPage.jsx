import { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import {
  BellRing,
  CheckCircle2,
  GitCompare,
  Heart,
  LineChart as LineChartIcon,
  RefreshCw,
  Tag,
  Trash2,
} from 'lucide-react';
import {
  fetchWishlist,
  removeWishlistItem,
  updateWishlistItem,
} from '../store/slices/wishlistSlice';
import { toggleCompareProduct } from '../store/slices/compareSlice';
import { fetchNotifications } from '../store/slices/notificationsSlice';
import { addToast } from '../store/slices/uiSlice';
import { api } from '../services/api';
import { DataSourceBadge, EmptyState, ErrorState } from '../components/common/StateBlocks';
import { PanelSkeleton } from '../components/common/Skeletons';
import { Card, CardBody } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { formatPrice, getCurrencySymbol } from '../utils/formatPrice';

export default function WishlistPage() {
  const dispatch = useDispatch();
  const { items, loading, error } = useSelector((state) => state.wishlist);
  const compareItems = useSelector((state) => state.compare.items);
  const [editingTargets, setEditingTargets] = useState({});
  const [savingId, setSavingId] = useState(null);
  const [checking, setChecking] = useState(false);

  useEffect(() => {
    dispatch(fetchWishlist());
  }, [dispatch]);

  const handleUpdateTarget = async (item) => {
    const val = editingTargets[item._id];
    const targetPrice = val !== undefined ? Number(val) : item.targetPrice;
    setSavingId(item._id);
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
    } finally {
      setSavingId(null);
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

  const handleToggleCompare = (product) => {
    const alreadyAdded = compareItems.some((c) => c._id === product._id);
    if (!alreadyAdded && compareItems.length >= 4) {
      dispatch(
        addToast({
          type: 'warning',
          title: 'Comparison limit reached',
          message: 'You can compare up to 4 products at a time.',
        })
      );
      return;
    }
    dispatch(toggleCompareProduct(product));
  };

  const targetsReachedCount = items.filter(
    (item) =>
      item.product &&
      item.targetPrice !== undefined &&
      item.product.currentPrice <= item.targetPrice
  ).length;

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 border-b border-line pb-5 sm:flex-row sm:items-end">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="brand">Saved Products &amp; Alerts</Badge>
            {items.length > 0 && (
              <Badge variant={targetsReachedCount > 0 ? 'success' : 'neutral'}>
                {targetsReachedCount} target(s) reached
              </Badge>
            )}
          </div>
          <h1 className="mt-2 text-2xl font-bold tracking-tight text-ink sm:text-3xl">
            Wishlist &amp; Target Price Alerts
          </h1>
          <p className="mt-1 text-sm text-ink-secondary">
            Track target prices on saved products, compare options side by side, and receive alerts
            on drops.
          </p>
        </div>

        <Button
          type="button"
          variant="primary"
          onClick={handleCheckAlerts}
          disabled={checking || items.length === 0}
        >
          <RefreshCw className={`h-4 w-4 ${checking ? 'animate-spin' : ''}`} />
          {checking ? 'Checking...' : 'Run Price Alert Check'}
        </Button>
      </div>

      {error ? (
        <ErrorState message={error} onRetry={() => dispatch(fetchWishlist())} />
      ) : loading ? (
        <PanelSkeleton rows={5} />
      ) : items.length === 0 ? (
        <EmptyState
          icon={Heart}
          title="Your wishlist is empty"
          description="Save products from the catalog to set target price alerts, monitor price drops, and compare candidates."
          action={
            <Button to="/products" variant="primary">
              Browse Products
            </Button>
          }
        />
      ) : (
        <div className="grid gap-5 lg:grid-cols-2">
          {items.map((item) => {
            const p = item.product;
            if (!p) return null;
            const hasTarget = item.targetPrice !== undefined && item.targetPrice !== null;
            const targetReached = hasTarget && p.currentPrice <= item.targetPrice;
            const discountPct =
              p.originalPrice && p.originalPrice > p.currentPrice
                ? Math.round(((p.originalPrice - p.currentPrice) / p.originalPrice) * 100)
                : 0;
            const isCompared = compareItems.some((c) => c._id === p._id);
            const inputVal =
              editingTargets[item._id] !== undefined
                ? editingTargets[item._id]
                : item.targetPrice ?? '';

            return (
              <Card
                key={item._id}
                className={`overflow-hidden transition ${
                  targetReached
                    ? 'border-emerald-300 ring-1 ring-emerald-500/20'
                    : 'hover:border-brand-border'
                }`}
              >
                <CardBody className="flex h-full flex-col justify-between gap-4 p-5">
                  <div className="flex flex-col gap-4 sm:flex-row">
                    <Link
                      to={`/products/${p._id}`}
                      className="relative h-32 w-full shrink-0 overflow-hidden rounded-xl border border-line bg-canvas sm:w-32"
                    >
                      {p.images?.[0] ? (
                        <img
                          src={p.images[0]}
                          alt={p.name}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full items-center justify-center bg-brand-soft text-xs font-bold text-brand">
                          {p.brand}
                        </div>
                      )}
                      {discountPct > 0 && (
                        <span className="absolute left-2 top-2 rounded-full bg-success px-2 py-0.5 text-[10px] font-bold text-white shadow-sm">
                          -{discountPct}%
                        </span>
                      )}
                    </Link>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-[11px] font-bold uppercase tracking-wide text-brand">
                          {p.brand}
                        </span>
                        <DataSourceBadge source={p.dataSource} />
                      </div>

                      <Link
                        to={`/products/${p._id}`}
                        className="mt-1 line-clamp-2 text-base font-bold text-ink transition hover:text-brand"
                      >
                        {p.name}
                      </Link>

                      <div className="mt-2 flex flex-wrap items-baseline gap-2">
                        <span className="text-xl font-bold text-ink">
                          {formatPrice(p.currentPrice, p.currency)}
                        </span>
                        {p.originalPrice && p.originalPrice > p.currentPrice && (
                          <span className="text-xs text-ink-muted line-through">
                            {formatPrice(p.originalPrice, p.currency)}
                          </span>
                        )}
                        {discountPct > 0 && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-success-soft px-2 py-0.5 text-[11px] font-semibold text-success">
                            <Tag className="h-3 w-3" />
                            {discountPct}% off
                          </span>
                        )}
                      </div>

                      <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-ink-secondary">
                        <span>90d Low: {formatPrice(p.lowestRecordedPrice, p.currency)}</span>
                        {targetReached ? (
                          <Badge variant="success">
                            <BellRing className="mr-1 h-3 w-3" />
                            Target Price Reached!
                          </Badge>
                        ) : hasTarget ? (
                          <Badge variant="brand">
                            <CheckCircle2 className="mr-1 h-3 w-3" />
                            Watching ≤ {formatPrice(item.targetPrice, p.currency)}
                          </Badge>
                        ) : (
                          <Badge variant="neutral">No target set</Badge>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Target Alert Editor + Compare & Remove Actions */}
                  <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-3.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <label className="text-xs font-semibold text-ink-secondary">
                        Target ({getCurrencySymbol(p.currency)}):
                      </label>
                      <input
                        type="number"
                        min="0"
                        value={inputVal}
                        onChange={(e) =>
                          setEditingTargets((prev) => ({ ...prev, [item._id]: e.target.value }))
                        }
                        className="w-24 rounded-xl border border-line bg-canvas px-2.5 py-1.5 text-xs text-ink focus:border-brand focus:bg-surface focus:outline-none"
                      />
                      <Button
                        type="button"
                        variant="primary"
                        size="sm"
                        disabled={savingId === item._id}
                        onClick={() => handleUpdateTarget(item)}
                      >
                        {savingId === item._id ? 'Saving...' : 'Save'}
                      </Button>
                    </div>

                    <div className="flex items-center gap-2">
                      <Link
                        to={`/price-intelligence?productId=${p._id}`}
                        className="inline-flex items-center gap-1 rounded-xl border border-line bg-surface px-2.5 py-1.5 text-xs font-semibold text-ink-secondary transition hover:bg-canvas hover:text-brand"
                        title="View price history chart"
                      >
                        <LineChartIcon className="h-3.5 w-3.5" />
                        Chart
                      </Link>
                      <button
                        type="button"
                        onClick={() => handleToggleCompare(p)}
                        className={`inline-flex items-center gap-1 rounded-xl border px-2.5 py-1.5 text-xs font-semibold transition ${
                          isCompared
                            ? 'border-brand-border bg-brand-soft text-brand'
                            : 'border-line bg-surface text-ink-secondary hover:bg-canvas hover:text-brand'
                        }`}
                      >
                        <GitCompare className="h-3.5 w-3.5" />
                        {isCompared ? 'Compared' : 'Compare'}
                      </button>
                      <button
                        type="button"
                        onClick={() => dispatch(removeWishlistItem(item._id))}
                        className="rounded-xl border border-line bg-surface p-1.5 text-ink-muted transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600"
                        title="Remove from wishlist"
                        aria-label={`Remove ${p.name} from wishlist`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </CardBody>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
