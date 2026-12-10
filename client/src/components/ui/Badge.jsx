const badgeVariants = {
  neutral: 'bg-slate-100 text-ink-secondary ring-1 ring-inset ring-line',
  brand: 'bg-brand-soft text-brand ring-1 ring-inset ring-brand-border',
  success: 'bg-success-soft text-success ring-1 ring-inset ring-emerald-200',
  warning: 'bg-warning-soft text-warning ring-1 ring-inset ring-amber-200',
  danger: 'bg-rose-50 text-rose-700 ring-1 ring-inset ring-rose-200',
};

export function Badge({ variant = 'neutral', className = '', children }) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium ${
        badgeVariants[variant] || badgeVariants.neutral
      } ${className}`}
    >
      {children}
    </span>
  );
}
