import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { Bell, CheckCheck, Mail } from 'lucide-react';
import {
  fetchNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from '../store/slices/notificationsSlice';
import { EmptyState } from '../components/common/StateBlocks';
import { PanelSkeleton } from '../components/common/Skeletons';

export default function NotificationsPage() {
  const dispatch = useDispatch();
  const { items, unreadCount, loading } = useSelector((state) => state.notifications);
  const providers = useSelector((state) => state.auth.providers);

  useEffect(() => {
    dispatch(fetchNotifications());
  }, [dispatch]);

  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-navy-900">Notifications Center</h1>
          <p className="mt-1 flex items-center gap-2 text-xs text-slate-500">
            <Mail className="h-3.5 w-3.5" />
            Email alerts:{' '}
            {providers.emailNotificationsEnabled
              ? 'SMTP configured and active'
              : 'In-app active (SMTP not configured on server)'}
          </p>
        </div>

        {unreadCount > 0 && (
          <button
            type="button"
            onClick={() => dispatch(markAllNotificationsRead())}
            className="inline-flex items-center gap-1.5 rounded-xl bg-navy-900 px-4 py-2 text-xs font-semibold text-white hover:bg-navy-800"
          >
            <CheckCheck className="h-4 w-4" />
            {`Mark All Read (${unreadCount})`}
          </button>
        )}
      </div>

      {loading ? (
        <PanelSkeleton rows={4} />
      ) : items.length === 0 ? (
        <EmptyState
          icon={Bell}
          title="No notifications yet"
          description="Price drop alerts and account updates will appear here."
        />
      ) : (
        <div className="space-y-3">
          {items.map((n) => (
            <div
              key={n._id}
              className={`flex flex-col justify-between gap-3 rounded-2xl border p-4 sm:flex-row sm:items-center ${
                n.isRead ? 'border-slate-200 bg-white' : 'border-navy-700/30 bg-navy-900/[0.03]'
              }`}
            >
              <div>
                <div className="flex items-center gap-2">
                  {!n.isRead && <span className="h-2 w-2 rounded-full bg-amber-500" />}
                  <h2 className="text-sm font-bold text-navy-900">{n.title}</h2>
                  <span className="rounded bg-slate-100 px-2 py-0.5 text-[10px] font-semibold uppercase text-slate-500">
                    {n.type.replace('_', ' ')}
                  </span>
                </div>
                <p className="mt-1 text-xs text-slate-600">{n.message}</p>
                <p className="mt-1 text-[11px] text-slate-400">
                  {new Date(n.createdAt).toLocaleString()}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                {n.link && (
                  <Link
                    to={n.link}
                    className="whitespace-nowrap rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-navy-900 hover:bg-slate-50"
                  >
                    View
                  </Link>
                )}
                {!n.isRead && (
                  <button
                    type="button"
                    onClick={() => dispatch(markNotificationRead(n._id))}
                    className="whitespace-nowrap rounded-lg bg-navy-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-navy-800"
                  >
                    Mark Read
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
