import { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { CheckCircle2, AlertTriangle, Info, X, XCircle } from 'lucide-react';
import { removeToast } from '../../store/slices/uiSlice';

const icons = {
  success: CheckCircle2,
  error: XCircle,
  warning: AlertTriangle,
  info: Info,
};

const styles = {
  success: 'border-emerald-500/30 bg-surface text-ink',
  error: 'border-rose-500/30 bg-surface text-ink',
  warning: 'border-amber-500/30 bg-surface text-ink',
  info: 'border-brand-border bg-surface text-ink',
};

const iconColor = {
  success: 'text-success',
  error: 'text-rose-600',
  warning: 'text-warning',
  info: 'text-brand',
};

export default function ToastContainer() {
  const toasts = useSelector((state) => state.ui.toasts);
  const dispatch = useDispatch();

  useEffect(() => {
    if (toasts.length === 0) return;
    const timers = toasts.map((t) =>
      setTimeout(() => {
        dispatch(removeToast(t.id));
      }, 4200)
    );
    return () => timers.forEach(clearTimeout);
  }, [toasts, dispatch]);

  if (toasts.length === 0) return null;

  return (
    <div
      role="region"
      aria-live="polite"
      aria-label="Toast notifications"
      className="fixed bottom-4 right-4 z-50 flex w-full max-w-sm flex-col gap-2 px-4 sm:px-0"
    >
      {toasts.map((toast) => {
        const Icon = icons[toast.type] || Info;
        return (
          <div
            key={toast.id}
            className={`flex items-start gap-3 rounded-xl border p-3.5 shadow-lg transition-all ${styles[toast.type] || styles.info}`}
          >
            <Icon className={`mt-0.5 h-5 w-5 shrink-0 ${iconColor[toast.type] || iconColor.info}`} />
            <div className="min-w-0 flex-1">
              {toast.title && <p className="text-sm font-semibold text-ink">{toast.title}</p>}
              {toast.message && <p className="text-xs text-ink-secondary">{toast.message}</p>}
            </div>
            <button
              type="button"
              onClick={() => dispatch(removeToast(toast.id))}
              className="rounded-lg p-1 text-ink-muted hover:bg-canvas hover:text-ink"
              aria-label="Dismiss notification"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
