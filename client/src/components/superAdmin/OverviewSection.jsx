import { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  CreditCard,
  Package,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { api } from '../../services/api';
import { PanelSkeleton } from '../common/Skeletons';
import { ErrorState } from '../common/StateBlocks';
import { Card, CardBody, CardHeader } from '../ui/Card';
import { Badge } from '../ui/Badge';
import { KpiCard } from '../ui/KpiCard';
import { Button } from '../ui/Button';

export default function OverviewSection({ onNavigateTab, onAuthError }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadOverview = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/super-admin/overview');
      setData(res.data.data);
    } catch (err) {
      if (err.status === 401 || err.status === 403) {
        onAuthError?.(err);
      }
      setError(err.message || 'Unable to load Super Admin overview');
    } finally {
      setLoading(false);
    }
  }, [onAuthError]);

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  if (loading) return <PanelSkeleton rows={6} />;
  if (error) return <ErrorState message={error} onRetry={loadOverview} />;
  if (!data) return null;

  const { users, aiUsage, subscriptions, catalog, recentAuditEvents } = data;
  const aiStatus = aiUsage.statusCounts || {};
  const failedCalls = (aiStatus.timeout || 0) + (aiStatus.quota_exceeded || 0) + (aiStatus.error || 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-ink">Super Admin Overview</h1>
          <p className="mt-1 text-sm text-ink-secondary">
            Real-time user, catalog, entitlement, AI telemetry, and audit posture across TrustCart.
          </p>
        </div>
        <Button type="button" variant="secondary" size="sm" onClick={loadOverview}>
          <RefreshCw className="h-4 w-4" />
          Refresh
        </Button>
      </div>

      {/* Top KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <KpiCard
          label="Total Users"
          value={users.totalUsers}
          subtext={`${users.activeUsers} active • ${users.inactiveUsers} inactive`}
          icon={Users}
          tone="brand"
        />
        <KpiCard
          label="Catalog Products"
          value={catalog?.totalProducts ?? 0}
          subtext={`${catalog?.inrProductsCount ?? 0} INR • ${catalog?.categoriesCount ?? 0} categories`}
          icon={Package}
          tone="brand"
        />
        <KpiCard
          label="Admins & Super Admins"
          value={users.roleCounts.admin + users.roleCounts.super_admin}
          subtext={`${users.roleCounts.admin} admin(s) • ${users.roleCounts.super_admin} super admin(s)`}
          icon={ShieldCheck}
          tone="brand"
        />
        <KpiCard
          label="Total AI Calls"
          value={aiUsage.totalCalls}
          subtext={`Avg latency ${aiUsage.avgLatencyMs} ms • ${failedCalls} error(s)`}
          icon={Activity}
          tone={failedCalls > 0 ? 'warning' : 'success'}
        />
        <KpiCard
          label="Entitlement Records"
          value={subscriptions.totalRecords}
          subtext={`${subscriptions.byBillingStatus.complimentary} complimentary • Billing unconfigured`}
          icon={CreditCard}
          tone="brand"
        />
      </div>

      {/* Plan Distribution & Subscription Summary + AI Call Breakdown */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader
            icon={CreditCard}
            title="Plan Distribution & Entitlements"
            subtitle="Actual User plan tiers and Subscription entitlement counts"
            action={
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => onNavigateTab('subscriptions')}
              >
                Manage Plans
              </Button>
            }
          />
          <CardBody className="space-y-4">
            <div className="grid grid-cols-3 gap-3 text-center">
              <div className="rounded-xl border border-line bg-canvas p-3">
                <p className="text-[11px] font-semibold uppercase text-ink-secondary">Free</p>
                <p className="mt-1 text-xl font-bold text-ink">{users.planTierCounts.free}</p>
              </div>
              <div className="rounded-xl border border-line bg-canvas p-3">
                <p className="text-[11px] font-semibold uppercase text-brand">Pro</p>
                <p className="mt-1 text-xl font-bold text-brand">{users.planTierCounts.pro}</p>
              </div>
              <div className="rounded-xl border border-line bg-canvas p-3">
                <p className="text-[11px] font-semibold uppercase text-success">Enterprise</p>
                <p className="mt-1 text-xl font-bold text-success">
                  {users.planTierCounts.enterprise}
                </p>
              </div>
            </div>

            <div className="rounded-xl border border-line bg-canvas p-3.5 text-xs text-ink-secondary">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-semibold text-ink">Payment Gateway Integration</span>
                <Badge variant="warning">Not Configured</Badge>
              </div>
              <p className="mt-1">
                Stripe/Razorpay billing is disabled. Subscription records track complimentary or
                manual AI quota entitlements only; no revenue metrics are simulated.
              </p>
            </div>
          </CardBody>
        </Card>

        <Card>
          <CardHeader
            icon={Activity}
            title="AI Usage Status Breakdown"
            subtitle="Execution outcomes across Review Analyzer, Compare & Assistant"
            action={
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => onNavigateTab('ai-usage')}
              >
                AI Monitoring
              </Button>
            }
          />
          <CardBody className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {[
              { label: 'Success', value: aiStatus.success || 0, cls: 'text-success' },
              { label: 'Cached', value: aiStatus.cached || 0, cls: 'text-brand' },
              { label: 'Fallback', value: aiStatus.fallback || 0, cls: 'text-warning' },
              { label: 'Timeouts', value: aiStatus.timeout || 0, cls: 'text-rose-600' },
              { label: 'Quota Hits', value: aiStatus.quota_exceeded || 0, cls: 'text-rose-600' },
              { label: 'Errors', value: aiStatus.error || 0, cls: 'text-rose-600' },
            ].map((item) => (
              <div key={item.label} className="rounded-xl border border-line bg-canvas p-3">
                <p className="text-[11px] font-medium uppercase text-ink-secondary">{item.label}</p>
                <p className={`mt-1 text-xl font-bold ${item.cls}`}>{item.value}</p>
              </div>
            ))}
          </CardBody>
        </Card>
      </div>

      {/* Recent Audit Activity */}
      <Card>
        <CardHeader
          icon={ShieldAlert}
          title="Recent Audit Activity"
          subtitle="Latest append-only authentication and privileged governance events"
          action={
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => onNavigateTab('audit')}
            >
              View All Audit Logs
            </Button>
          }
        />
        <CardBody className="p-0">
          {recentAuditEvents.length === 0 ? (
            <p className="p-6 text-sm text-ink-secondary">No audit events recorded yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px] text-left text-xs">
                <thead className="border-b border-line bg-canvas text-ink-secondary">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Timestamp</th>
                    <th className="px-4 py-3 font-semibold">Severity</th>
                    <th className="px-4 py-3 font-semibold">Action</th>
                    <th className="px-4 py-3 font-semibold">Actor</th>
                    <th className="px-4 py-3 font-semibold">Summary</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {recentAuditEvents.map((ev) => (
                    <tr key={ev.id} className="hover:bg-canvas/50">
                      <td className="whitespace-nowrap px-4 py-2.5 text-ink-secondary">
                        {new Date(ev.createdAt).toLocaleString()}
                      </td>
                      <td className="px-4 py-2.5">
                        <Badge
                          variant={
                            ev.severity === 'critical'
                              ? 'danger'
                              : ev.severity === 'warning'
                              ? 'warning'
                              : 'neutral'
                          }
                          className="uppercase"
                        >
                          {ev.severity}
                        </Badge>
                      </td>
                      <td className="px-4 py-2.5 font-mono text-[11px] font-semibold text-ink">
                        {ev.action}
                      </td>
                      <td className="px-4 py-2.5 text-ink-secondary">
                        {ev.actorEmail || ev.actorRole}
                      </td>
                      <td className="px-4 py-2.5 text-ink-secondary">{ev.summary}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardBody>
      </Card>
    </div>
  );
}
