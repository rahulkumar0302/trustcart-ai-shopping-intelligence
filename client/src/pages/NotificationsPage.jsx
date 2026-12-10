import { useEffect, useMemo, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
  Bell,
  CheckCheck,
  Mail,
  PackageCheck,
  Trash2,
  TrendingDown,
} from 'lucide-react';
import {
  clearNotificationBatch,
  deleteNotification,
  fetchNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from '../store/slices/notificationsSlice';
import { addToast } from '../store/slices/uiSlice';
import { EmptyState } from '../components/common/StateBlocks';
import { PanelSkeleton } from '../components/common/Skeletons';
import { Card, CardBody } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';

export default function NotificationsPage() {
  const dispatch = useDispatch();
  const { items, unreadCount, loading } = useSelector((state) => state.notifications);
  const providers = useSelector((state) => state.auth.providers);
  const [filter, setFilter] = useState('all');
  const [clearing, setClearing] = useState(false);

  useEffect(() => {
    dispatch(fetchNotifications());
  }, [dispatch]);

  const isPriceAlert = (n) => n.type?.includes('price');
  const isStockAlert = (n) => n.type?.includes('stock') || n.type?.includes('availability');

  const filteredItems = useMemo(() => {
    if (filter === 'unread') return items.filter((n) => !n.isRead);
    if (filter === 'price') return items.filter((n) => isPriceAlert(n));
    if (filter === 'stock') return items.filter((n) => isStockAlert(n));
    return items;
  }, [items, filter]);

  const readIds = useMemo(() => items.filter((n) => n.isRead).map((n) => n._id), [items]);
  const priceCount = useMemo(() => items.filter((n) => isPriceAlert(n)).length, [items]);
  const stockCount = useMemo(() => items.filter((n) => isStockAlert(n)).length, [items]);

  const handleDeleteOne = async (id) => {
    try {
      await dispatch(deleteNotification(id)).unwrap();
      dispatch(addToast({ type: 'info', title: 'Notification dismissed' }));
    } catch (err) {
      dispatch(addToast({ type: 'error', title: 'Clear failed', message: err.message }));
    }
  };

  const handleClearBatch = async (ids, label) => {
    if (!ids.length) return;
    setClearing(true);
    try {
      await dispatch(clearNotificationBatch(ids)).unwrap();
      dispatch(addToast({ type: 'info', title: `Cleared ${ids.length} ${label}` }));
    } catch (err) {
      dispatch(addToast({ type: 'error', title: 'Clear failed', message: err.message }));
    } finally {
      setClearing(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 border-b border-line pb-5 sm:flex-row sm:items-end">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="brand">Alerts &amp; Activity</Badge>
            <Badge variant={unreadCount > 0 ? 'warning' : 'success'}>
              {unreadCount > 0 ? `${unreadCount} Unread` : 'All Caught Up'}
            </Badge>
          </div>
          <h1 className="mt-2 text-2xl font-bold tracking-tight text-ink sm:text-3xl">
            Notifications Center
          </h1>
          <p className="mt-1 flex items-center gap-2 text-xs text-ink-secondary">
            <Mail className="h-3.5 w-3.5 text-brand" />
            Email alerts:{' '}
            {providers.emailNotificationsEnabled
              ? 'SMTP configured and active'
              : 'In-app active (SMTP not configured on server)'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {unreadCount > 0 && (
            <Button
              type="button"
              variant="primary"
              size="sm"
              onClick={() => dispatch(markAllNotificationsRead())}
            >
              <CheckCheck className="h-4 w-4" />
              {`Mark All Read (${unreadCount})`}
            </Button>
          )}
          {readIds.length > 0 && (
            <Button
              type="button"
              variant="secondary"
              size="sm"
              disabled={clearing}
              onClick={() => handleClearBatch(readIds, 'read notification(s)')}
            >
              <Trash2 className="h-3.5 w-3.5" />
              Clear Read
            </Button>
          )}
          {items.length > 0 && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={clearing}
              onClick={() =>
                handleClearBatch(
                  items.map((n) => n._id),
                  'notification(s)'
                )
              }
            >
              Clear All
            </Button>
          )}
        </div>
      </div>

      {/* Category / Status Filter Chips */}
      {items.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {[
            { id: 'all', label: `All (${items.length})` },
            { id: 'unread', label: `Unread (${unreadCount})` },
            { id: 'price', label: `Price Drops (${priceCount})` },
            { id: 'stock', label: `Stock Alerts (${stockCount})` },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                filter === tab.id
                  ? 'bg-brand text-white shadow-sm'
                  : 'border border-line bg-surface text-ink-secondary hover:border-brand-border hover:bg-brand-soft hover:text-brand'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      )}

      {/* List */}
      {loading ? (
        <PanelSkeleton rows={4} />
      ) : items.length === 0 ? (
        <EmptyState
          icon={Bell}
          title="No notifications yet"
          description="Price drop alerts, stock availability updates, and account notifications will appear here."
          action={
            <Button to="/wishlist" variant="primary">
              Manage Price Alerts
            </Button>
          }
        />
      ) : filteredItems.length === 0 ? (
        <EmptyState
          icon={Bell}
          title="No matching notifications"
          description="Try switching filters to view all recent notifications."
          action={
            <Button type="button" variant="secondary" onClick={() => setFilter('all')}>
              Show All Notifications
            </Button>
          }
        />
      ) : (
        <div className="space-y-3">
          {filteredItems.map((n) => {
            const priceAlert = isPriceAlert(n);
            const stockAlert = isStockAlert(n);
            const Icon = priceAlert ? TrendingDown : stockAlert ? PackageCheck : Bell;

            return (
              <Card
                key={n._id}
                className={`transition ${
                  n.isRead
                    ? 'border-line bg-surface'
                    : 'border-brand-border bg-brand-soft/25 ring-1 ring-brand/10'
                }`}
              >
                <CardBody className="flex flex-col justify-between gap-4 p-4 sm:flex-row sm:items-center">
                  <div className="flex items-start gap-3.5">
                    <div
                      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                        priceAlert
                          ? 'bg-success-soft text-success'
                          : stockAlert
                          ? 'bg-warning-soft text-warning'
                          : 'bg-brand-soft text-brand'
                      }`}
                    >
                      <Icon className="h-5 w-5" />
                    </div>

                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        {!n.isRead && (
                          <span
                            className="h-2 w-2 shrink-0 rounded-full bg-brand"
                            title="Unread"
                          />
                        )}
                        <h2 className="text-sm font-bold text-ink">{n.title}</h2>
                        <Badge
                          variant={priceAlert ? 'success' : stockAlert ? 'warning' : 'neutral'}
                          className="uppercase"
                        >
                          {n.type.replace(/_/g, ' ')}
                        </Badge>
                        {!n.isRead && <Badge variant="brand">New</Badge>}
                      </div>
                      <p className="mt-1 text-xs leading-relaxed text-ink-secondary">
                        {n.message}
                      </p>
                      <p className="mt-1.5 text-[11px] text-ink-muted">
                        {new Date(n.createdAt).toLocaleString()}
                      </p>
                    </div>
                  </div>

                  <div className="flex shrink-0 flex-wrap items-center gap-2">
                    {n.link && (
                      <Button to={n.link} variant="secondary" size="sm" className="whitespace-nowrap">
                        View
                      </Button>
                    )}
                    {!n.isRead && (
                      <Button
                        type="button"
                        variant="primary"
                        size="sm"
                        onClick={() => dispatch(markNotificationRead(n._id))}
                        className="whitespace-nowrap"
                      >
                        Mark Read
                      </Button>
                    )}
                    <button
                      type="button"
                      onClick={() => handleDeleteOne(n._id)}
                      className="rounded-xl border border-line bg-surface p-2 text-ink-muted transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600"
                      title="Clear notification"
                      aria-label={`Clear notification ${n.title}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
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
