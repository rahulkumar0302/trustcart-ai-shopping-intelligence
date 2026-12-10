import { Card } from './Card';

export function KpiCard({ label, value, subtext, icon: Icon, tone = 'brand' }) {
  const toneClasses = {
    brand: 'bg-brand-soft text-brand',
    success: 'bg-success-soft text-success',
    warning: 'bg-warning-soft text-warning',
    neutral: 'bg-slate-100 text-ink-secondary',
  };

  return (
    <Card className="p-5 transition hover:shadow-card-hover">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-ink-secondary">{label}</p>
          <p className="mt-2 text-2xl font-bold tracking-tight text-ink sm:text-3xl">{value}</p>
        </div>
        {Icon && (
          <div
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
              toneClasses[tone] || toneClasses.brand
            }`}
          >
            <Icon className="h-5 w-5" />
          </div>
        )}
      </div>
      {subtext && <p className="mt-2.5 text-xs text-ink-secondary">{subtext}</p>}
    </Card>
  );
}
