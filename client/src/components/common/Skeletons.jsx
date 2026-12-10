export function ProductCardSkeleton() {
  return (
    <div className="animate-pulse overflow-hidden rounded-2xl border border-line bg-surface shadow-card">
      <div className="h-48 bg-canvas" />
      <div className="space-y-3 p-4">
        <div className="flex justify-between">
          <div className="h-4 w-20 rounded bg-slate-200/70" />
          <div className="h-4 w-14 rounded bg-slate-200/70" />
        </div>
        <div className="h-5 w-3/4 rounded bg-slate-200/70" />
        <div className="h-4 w-1/2 rounded bg-slate-200/70" />
        <div className="flex items-center justify-between pt-2">
          <div className="h-6 w-20 rounded bg-slate-200/70" />
          <div className="h-8 w-24 rounded-xl bg-slate-200/70" />
        </div>
      </div>
    </div>
  );
}

export function PanelSkeleton({ rows = 4 }) {
  return (
    <div className="animate-pulse space-y-3 rounded-2xl border border-line bg-surface p-6 shadow-card">
      <div className="h-5 w-1/3 rounded bg-slate-200/70" />
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="h-4 w-full rounded bg-canvas" />
      ))}
    </div>
  );
}
