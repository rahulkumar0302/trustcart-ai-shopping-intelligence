import { useEffect } from 'react';
import { AlertTriangle, ShieldAlert, X } from 'lucide-react';
import { Button } from '../ui/Button';

export default function ConfirmActionModal({
  open,
  title,
  description,
  confirmLabel = 'Confirm',
  tone = 'warning',
  showReasonInput = false,
  reason = '',
  onReasonChange,
  busy = false,
  onConfirm,
  onCancel,
}) {
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape' && !busy) onCancel?.();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, busy, onCancel]);

  if (!open) return null;

  const isDanger = tone === 'danger';
  const Icon = isDanger ? ShieldAlert : AlertTriangle;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 p-4 backdrop-blur-[1px]">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="confirm-modal-title"
        className="w-full max-w-md rounded-2xl border border-line bg-surface p-6 shadow-xl"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div
              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                isDanger ? 'bg-rose-50 text-rose-600' : 'bg-warning-soft text-warning'
              }`}
            >
              <Icon className="h-5 w-5" />
            </div>
            <div>
              <h2 id="confirm-modal-title" className="text-base font-bold text-ink">
                {title}
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-ink-secondary">{description}</p>
            </div>
          </div>
          <button
            type="button"
            disabled={busy}
            onClick={onCancel}
            className="rounded-lg p-1 text-ink-muted hover:bg-canvas hover:text-ink"
            aria-label="Close confirmation dialog"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {showReasonInput && (
          <div className="mt-4">
            <label
              htmlFor="confirm-action-reason"
              className="mb-1 block text-xs font-semibold uppercase tracking-wide text-ink-secondary"
            >
              Audit Reason (optional)
            </label>
            <input
              id="confirm-action-reason"
              type="text"
              maxLength={200}
              value={reason}
              onChange={(e) => onReasonChange?.(e.target.value)}
              placeholder="e.g. Suspected credential compromise"
              className="w-full rounded-xl border border-line bg-canvas px-3 py-2 text-sm text-ink placeholder:text-ink-muted focus:border-brand focus:bg-surface focus:outline-none"
            />
          </div>
        )}

        <div className="mt-6 flex justify-end gap-2.5">
          <Button type="button" variant="secondary" size="sm" disabled={busy} onClick={onCancel}>
            Cancel
          </Button>
          <button
            type="button"
            disabled={busy}
            onClick={onConfirm}
            className={`inline-flex items-center justify-center rounded-xl px-4 py-2 text-xs font-semibold text-white transition disabled:cursor-not-allowed disabled:opacity-50 ${
              isDanger
                ? 'bg-rose-600 hover:bg-rose-700'
                : 'bg-brand hover:bg-brand-hover'
            }`}
          >
            {busy ? 'Processing...' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
