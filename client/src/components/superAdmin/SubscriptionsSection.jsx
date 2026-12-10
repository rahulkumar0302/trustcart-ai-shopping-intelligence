import { useCallback, useEffect, useState } from 'react';
import { useDispatch } from 'react-redux';
import { AlertCircle, CreditCard, Edit3, PlusCircle, X } from 'lucide-react';
import { api } from '../../services/api';
import { addToast } from '../../store/slices/uiSlice';
import { PanelSkeleton } from '../common/Skeletons';
import { EmptyState, ErrorState } from '../common/StateBlocks';
import { Card, CardBody, CardHeader } from '../ui/Card';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';

export default function SubscriptionsSection({ onAuthError }) {
  const dispatch = useDispatch();
  const [filters, setFilters] = useState({ page: 1, limit: 15, search: '', tier: '', billingStatus: '' });
  const [searchInput, setSearchInput] = useState('');
  const [summary, setSummary] = useState(null);
  const [subscriptions, setSubscriptions] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 15, total: 0, totalPages: 1 });
  const [userOptions, setUserOptions] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Entitlement editor state
  const [form, setForm] = useState({
    userId: '',
    tier: 'pro',
    billingStatus: 'complimentary',
    monthlyAiLimit: '250',
    currentPeriodStart: '',
    currentPeriodEnd: '',
    notes: '',
  });
  const [submitting, setSubmitting] = useState(false);

  const loadSubscriptions = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const cleanParams = Object.fromEntries(
        Object.entries(filters).filter(([, v]) => v !== '' && v !== null && v !== undefined)
      );
      const [subRes, usrRes] = await Promise.all([
        api.get('/super-admin/subscriptions', { params: cleanParams }),
        api.get('/super-admin/users', { params: { page: 1, limit: 100 } }),
      ]);
      setSummary(subRes.data.data.summary);
      setSubscriptions(subRes.data.data.subscriptions || []);
      setPagination(subRes.data.data.pagination || { page: 1, limit: 15, total: 0, totalPages: 1 });
      const opts = usrRes.data.data.users || [];
      setUserOptions(opts);
      setForm((prev) => ({ ...prev, userId: prev.userId || opts[0]?.id || '' }));
    } catch (err) {
      if (err.status === 401 || err.status === 403) onAuthError?.(err);
      setError(err.message || 'Unable to load subscription entitlements');
    } finally {
      setLoading(false);
    }
  }, [filters, onAuthError]);

  useEffect(() => {
    loadSubscriptions();
  }, [loadSubscriptions]);

  const handleSearch = (e) => {
    e.preventDefault();
    setFilters((f) => ({ ...f, search: searchInput.trim(), page: 1 }));
  };

  const resetFilters = () => {
    setSearchInput('');
    setFilters({ page: 1, limit: 15, search: '', tier: '', billingStatus: '' });
  };

  const handlePrefillRow = (sub) => {
    const uid = typeof sub.user === 'object' ? sub.user?.id : sub.user;
    setForm({
      userId: uid || '',
      tier: sub.tier || 'free',
      billingStatus:
        sub.billingStatus === 'active' || sub.billingStatus === 'past_due'
          ? 'complimentary'
          : sub.billingStatus || 'complimentary',
      monthlyAiLimit: String(sub.monthlyAiLimit ?? 50),
      currentPeriodStart: sub.currentPeriodStart ? sub.currentPeriodStart.slice(0, 10) : '',
      currentPeriodEnd: sub.currentPeriodEnd ? sub.currentPeriodEnd.slice(0, 10) : '',
      notes: sub.notes || '',
    });
  };

  const handleGrantEntitlement = async (e) => {
    e.preventDefault();
    if (!form.userId) {
      dispatch(addToast({ type: 'error', title: 'Select a target user first' }));
      return;
    }
    const limitNum = Number(form.monthlyAiLimit);
    if (!Number.isInteger(limitNum) || limitNum < 0 || limitNum > 100000) {
      dispatch(
        addToast({
          type: 'error',
          title: 'Invalid AI limit',
          message: 'Monthly AI limit must be a whole number between 0 and 100,000.',
        })
      );
      return;
    }
    if (
      form.currentPeriodStart &&
      form.currentPeriodEnd &&
      new Date(form.currentPeriodEnd) < new Date(form.currentPeriodStart)
    ) {
      dispatch(
        addToast({
          type: 'error',
          title: 'Invalid billing period',
          message: 'Period end date must be on or after period start date.',
        })
      );
      return;
    }

    setSubmitting(true);
    try {
      await api.patch(`/super-admin/subscriptions/${form.userId}`, {
        tier: form.tier,
        billingStatus: form.billingStatus,
        provider: form.billingStatus === 'complimentary' ? 'manual_entitlement' : 'none',
        monthlyAiLimit: limitNum,
        currentPeriodStart: form.currentPeriodStart || null,
        currentPeriodEnd: form.currentPeriodEnd || null,
        notes: form.notes.trim(),
      });
      dispatch(
        addToast({
          type: 'success',
          title: 'Entitlement saved',
          message: 'Updated Subscription record and synchronized User plan & quota.',
        })
      );
      loadSubscriptions();
    } catch (err) {
      if (err.status === 401 || err.status === 403) onAuthError?.(err);
      dispatch(addToast({ type: 'error', title: 'Entitlement update failed', message: err.message }));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-ink">Subscriptions &amp; Quotas</h1>
        <p className="mt-1 text-sm text-ink-secondary">
          Manage manual or complimentary plan entitlements and synchronize monthly AI usage limits.
        </p>
      </div>

      {/* Explicit Payment Gateway Unconfigured Notice */}
      <div className="flex items-start gap-3 rounded-2xl border border-amber-300 bg-warning-soft/50 p-4 text-xs text-ink">
        <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-warning" />
        <div>
          <p className="font-bold text-ink">Payment Integration Not Configured</p>
          <p className="mt-0.5 leading-relaxed text-ink-secondary">
            Stripe and Razorpay gateways are not connected. This console manages complimentary and
            manual AI quota entitlements only—no paid charges or simulated revenue metrics are
            generated.
          </p>
        </div>
      </div>

      {summary && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardBody className="p-4">
              <p className="text-xs font-medium text-ink-secondary">Payment Provider</p>
              <p className="mt-1 text-lg font-bold text-warning">
                {summary.paymentProviderConfigured ? 'Connected' : 'Unconfigured'}
              </p>
              <p className="text-[11px] text-ink-muted">No paid billing active</p>
            </CardBody>
          </Card>
          <Card>
            <CardBody className="p-4">
              <p className="text-xs font-medium text-ink-secondary">Subscription Records</p>
              <p className="mt-1 text-lg font-bold text-ink">{summary.totalSubscriptionRecords}</p>
              <p className="text-[11px] text-ink-muted">Out of {summary.totalUsers} total users</p>
            </CardBody>
          </Card>
          <Card>
            <CardBody className="p-4">
              <p className="text-xs font-medium text-ink-secondary">Complimentary Grants</p>
              <p className="mt-1 text-lg font-bold text-brand">
                {summary.byBillingStatus?.complimentary || 0}
              </p>
              <p className="text-[11px] text-ink-muted">Manual entitlement records</p>
            </CardBody>
          </Card>
          <Card>
            <CardBody className="p-4">
              <p className="text-xs font-medium text-ink-secondary">User Plan Breakdown</p>
              <p className="mt-1 text-sm font-bold text-ink">
                Free {summary.usersByPlanTier?.free || 0} • Pro {summary.usersByPlanTier?.pro || 0} •
                Ent {summary.usersByPlanTier?.enterprise || 0}
              </p>
            </CardBody>
          </Card>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Manual Entitlement Form */}
        <Card className="h-fit lg:col-span-4">
          <CardHeader
            icon={PlusCircle}
            title="Grant / Update Entitlement"
            subtitle="Syncs Subscription and User records"
          />
          <CardBody>
            <form onSubmit={handleGrantEntitlement} className="space-y-3.5">
              <div>
                <label
                  htmlFor="sub-user"
                  className="mb-1 block text-xs font-semibold uppercase tracking-wide text-ink-secondary"
                >
                  Target User
                </label>
                <select
                  id="sub-user"
                  value={form.userId}
                  onChange={(e) => setForm({ ...form, userId: e.target.value })}
                  className="w-full rounded-xl border border-line bg-canvas px-3 py-2 text-sm text-ink focus:border-brand focus:bg-surface focus:outline-none"
                >
                  <option value="">Select a user...</option>
                  {userOptions.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.name} ({u.email})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label
                    htmlFor="sub-tier"
                    className="mb-1 block text-xs font-semibold uppercase tracking-wide text-ink-secondary"
                  >
                    Plan Tier
                  </label>
                  <select
                    id="sub-tier"
                    value={form.tier}
                    onChange={(e) => setForm({ ...form, tier: e.target.value })}
                    className="w-full rounded-xl border border-line bg-canvas px-3 py-2 text-sm text-ink focus:border-brand focus:bg-surface focus:outline-none"
                  >
                    <option value="free">Free</option>
                    <option value="pro">Pro</option>
                    <option value="enterprise">Enterprise</option>
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="sub-status"
                    className="mb-1 block text-xs font-semibold uppercase tracking-wide text-ink-secondary"
                  >
                    Entitlement Status
                  </label>
                  <select
                    id="sub-status"
                    value={form.billingStatus}
                    onChange={(e) => setForm({ ...form, billingStatus: e.target.value })}
                    className="w-full rounded-xl border border-line bg-canvas px-3 py-2 text-sm text-ink focus:border-brand focus:bg-surface focus:outline-none"
                  >
                    <option value="complimentary">Complimentary</option>
                    <option value="unconfigured">Unconfigured</option>
                    <option value="canceled">Canceled</option>
                  </select>
                </div>
              </div>

              <div>
                <label
                  htmlFor="sub-limit"
                  className="mb-1 block text-xs font-semibold uppercase tracking-wide text-ink-secondary"
                >
                  Monthly AI Limit
                </label>
                <input
                  id="sub-limit"
                  type="number"
                  min="0"
                  max="100000"
                  required
                  value={form.monthlyAiLimit}
                  onChange={(e) => setForm({ ...form, monthlyAiLimit: e.target.value })}
                  className="w-full rounded-xl border border-line bg-canvas px-3 py-2 text-sm text-ink focus:border-brand focus:bg-surface focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label
                    htmlFor="sub-start"
                    className="mb-1 block text-xs font-semibold uppercase tracking-wide text-ink-secondary"
                  >
                    Period Start
                  </label>
                  <input
                    id="sub-start"
                    type="date"
                    value={form.currentPeriodStart}
                    onChange={(e) => setForm({ ...form, currentPeriodStart: e.target.value })}
                    className="w-full rounded-xl border border-line bg-canvas px-2.5 py-2 text-xs text-ink focus:border-brand focus:bg-surface focus:outline-none"
                  />
                </div>
                <div>
                  <label
                    htmlFor="sub-end"
                    className="mb-1 block text-xs font-semibold uppercase tracking-wide text-ink-secondary"
                  >
                    Period End
                  </label>
                  <input
                    id="sub-end"
                    type="date"
                    value={form.currentPeriodEnd}
                    onChange={(e) => setForm({ ...form, currentPeriodEnd: e.target.value })}
                    className="w-full rounded-xl border border-line bg-canvas px-2.5 py-2 text-xs text-ink focus:border-brand focus:bg-surface focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="sub-notes"
                  className="mb-1 block text-xs font-semibold uppercase tracking-wide text-ink-secondary"
                >
                  Internal Notes
                </label>
                <textarea
                  id="sub-notes"
                  rows={2}
                  maxLength={500}
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  placeholder="Optional justification for complimentary entitlement"
                  className="w-full rounded-xl border border-line bg-canvas px-3 py-2 text-sm text-ink placeholder:text-ink-muted focus:border-brand focus:bg-surface focus:outline-none"
                />
              </div>

              <Button type="submit" variant="primary" disabled={submitting} className="w-full">
                {submitting ? 'Saving Entitlement...' : 'Save Entitlement'}
              </Button>
            </form>
          </CardBody>
        </Card>

        {/* Subscription Records Table */}
        <Card className="lg:col-span-8">
          <CardHeader
            icon={CreditCard}
            title={`Subscription Records (${pagination.total})`}
            subtitle="Persisted entitlement records (sensitive provider IDs excluded)"
          />
          <CardBody className="space-y-4">
            <form onSubmit={handleSearch} className="grid gap-2.5 sm:grid-cols-12">
              <input
                type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search user name or email..."
                className="rounded-xl border border-line bg-canvas px-3 py-2 text-xs text-ink placeholder:text-ink-muted focus:border-brand focus:bg-surface focus:outline-none sm:col-span-4"
              />
              <select
                aria-label="Filter by subscription tier"
                value={filters.tier}
                onChange={(e) => setFilters((f) => ({ ...f, tier: e.target.value, page: 1 }))}
                className="rounded-xl border border-line bg-canvas px-2.5 py-2 text-xs text-ink focus:border-brand focus:outline-none sm:col-span-3"
              >
                <option value="">All Tiers</option>
                <option value="free">Free</option>
                <option value="pro">Pro</option>
                <option value="enterprise">Enterprise</option>
              </select>
              <select
                aria-label="Filter by billing status"
                value={filters.billingStatus}
                onChange={(e) =>
                  setFilters((f) => ({ ...f, billingStatus: e.target.value, page: 1 }))
                }
                className="rounded-xl border border-line bg-canvas px-2.5 py-2 text-xs text-ink focus:border-brand focus:outline-none sm:col-span-3"
              >
                <option value="">All Statuses</option>
                <option value="complimentary">Complimentary</option>
                <option value="unconfigured">Unconfigured</option>
                <option value="canceled">Canceled</option>
              </select>
              <div className="flex gap-1.5 sm:col-span-2">
                <Button type="submit" variant="primary" size="sm" className="flex-1">
                  Go
                </Button>
                <button
                  type="button"
                  onClick={resetFilters}
                  title="Reset filters"
                  aria-label="Reset subscription filters"
                  className="rounded-xl border border-line bg-surface px-2.5 text-ink-secondary hover:bg-canvas"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            </form>

            {error ? (
              <ErrorState message={error} onRetry={loadSubscriptions} />
            ) : loading ? (
              <PanelSkeleton rows={4} />
            ) : subscriptions.length === 0 ? (
              <EmptyState
                icon={CreditCard}
                title="No subscription records found"
                description="Use the form on the left to grant a complimentary tier or adjust monthly AI quotas for a user."
              />
            ) : (
              <>
                <div className="overflow-x-auto rounded-xl border border-line">
                  <table className="w-full min-w-[640px] text-left text-xs">
                    <thead className="border-b border-line bg-canvas text-ink-secondary">
                      <tr>
                        <th className="px-3.5 py-2.5 font-semibold">User</th>
                        <th className="px-3.5 py-2.5 font-semibold">Tier &amp; Status</th>
                        <th className="px-3.5 py-2.5 font-semibold">Provider</th>
                        <th className="px-3.5 py-2.5 font-semibold">AI Limit</th>
                        <th className="px-3.5 py-2.5 font-semibold">Notes</th>
                        <th className="px-3.5 py-2.5 text-right font-semibold">Edit</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-line">
                      {subscriptions.map((sub) => (
                        <tr key={sub.id} className="hover:bg-canvas/50">
                          <td className="px-3.5 py-2.5">
                            <p className="font-semibold text-ink">{sub.user?.name || 'User'}</p>
                            <p className="text-[11px] text-ink-secondary">{sub.user?.email}</p>
                          </td>
                          <td className="px-3.5 py-2.5">
                            <div className="flex flex-wrap gap-1">
                              <Badge variant="brand" className="uppercase">
                                {sub.tier}
                              </Badge>
                              <Badge
                                variant={
                                  sub.billingStatus === 'complimentary'
                                    ? 'success'
                                    : sub.billingStatus === 'canceled'
                                    ? 'danger'
                                    : 'neutral'
                                }
                              >
                                {sub.billingStatus}
                              </Badge>
                            </div>
                          </td>
                          <td className="px-3.5 py-2.5 font-mono text-[11px] text-ink-secondary">
                            {sub.provider}
                          </td>
                          <td className="px-3.5 py-2.5 font-bold text-ink">
                            {sub.monthlyAiLimit}/mo
                          </td>
                          <td className="max-w-[160px] truncate px-3.5 py-2.5 text-ink-secondary">
                            {sub.notes || '—'}
                          </td>
                          <td className="px-3.5 py-2.5 text-right">
                            <Button
                              type="button"
                              variant="secondary"
                              size="sm"
                              onClick={() => handlePrefillRow(sub)}
                            >
                              <Edit3 className="h-3.5 w-3.5" />
                              Edit
                            </Button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {pagination.totalPages > 1 && (
                  <div className="flex items-center justify-between pt-2">
                    <span className="text-xs text-ink-secondary">
                      Page {pagination.page} of {pagination.totalPages}
                    </span>
                    <div className="flex gap-2">
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        disabled={pagination.page <= 1}
                        onClick={() => setFilters((f) => ({ ...f, page: f.page - 1 }))}
                      >
                        Previous
                      </Button>
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        disabled={pagination.page >= pagination.totalPages}
                        onClick={() => setFilters((f) => ({ ...f, page: f.page + 1 }))}
                      >
                        Next
                      </Button>
                    </div>
                  </div>
                )}
              </>
            )}
          </CardBody>
        </Card>
      </div>
    </div>
  );
}
