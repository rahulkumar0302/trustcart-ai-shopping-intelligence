import { useCallback, useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { KeyRound, Search, Sliders, Users as UsersIcon, X } from 'lucide-react';
import { api } from '../../services/api';
import { addToast } from '../../store/slices/uiSlice';
import { PanelSkeleton } from '../common/Skeletons';
import { EmptyState, ErrorState } from '../common/StateBlocks';
import { Card, CardBody, CardHeader } from '../ui/Card';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import ConfirmActionModal from './ConfirmActionModal';

export default function UsersSection({ onAuthError }) {
  const dispatch = useDispatch();
  const currentUser = useSelector((state) => state.auth.user);

  const [filters, setFilters] = useState({
    page: 1,
    limit: 10,
    search: '',
    role: '',
    status: '',
    planTier: '',
  });
  const [searchInput, setSearchInput] = useState('');
  const [users, setUsers] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Confirmation dialog state for sensitive mutations
  const [confirmState, setConfirmState] = useState(null);
  const [revokeReason, setRevokeReason] = useState('');
  const [busyAction, setBusyAction] = useState(false);

  // Plan & Quota edit modal state
  const [quotaTarget, setQuotaTarget] = useState(null);
  const [quotaForm, setQuotaForm] = useState({ planTier: 'free', aiMonthlyQuota: 50 });
  const [savingQuota, setSavingQuota] = useState(false);

  const loadUsers = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const cleanParams = Object.fromEntries(
        Object.entries(filters).filter(([, v]) => v !== '' && v !== null && v !== undefined)
      );
      const res = await api.get('/super-admin/users', { params: cleanParams });
      setUsers(res.data.data.users || []);
      setPagination(res.data.data.pagination || { page: 1, limit: 10, total: 0, totalPages: 1 });
    } catch (err) {
      if (err.status === 401 || err.status === 403) onAuthError?.(err);
      setError(err.message || 'Unable to load platform users');
    } finally {
      setLoading(false);
    }
  }, [filters, onAuthError]);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setFilters((f) => ({ ...f, search: searchInput.trim(), page: 1 }));
  };

  const resetFilters = () => {
    setSearchInput('');
    setFilters({ page: 1, limit: 10, search: '', role: '', status: '', planTier: '' });
  };

  const executeConfirmedAction = async () => {
    if (!confirmState) return;
    setBusyAction(true);
    try {
      if (confirmState.type === 'role') {
        await api.patch(`/super-admin/users/${confirmState.user.id}`, {
          role: confirmState.nextRole,
        });
        dispatch(
          addToast({
            type: 'success',
            title: 'User role updated',
            message: `${confirmState.user.email} is now ${confirmState.nextRole}.`,
          })
        );
      } else if (confirmState.type === 'status') {
        await api.patch(`/super-admin/users/${confirmState.user.id}`, {
          isActive: confirmState.nextActive,
        });
        dispatch(
          addToast({
            type: 'info',
            title: confirmState.nextActive ? 'Account activated' : 'Account deactivated',
            message: confirmState.user.email,
          })
        );
      } else if (confirmState.type === 'revoke') {
        await api.post(`/super-admin/users/${confirmState.user.id}/revoke-sessions`, {
          ...(revokeReason.trim() ? { reason: revokeReason.trim() } : {}),
        });
        dispatch(
          addToast({
            type: 'warning',
            title: 'Sessions revoked',
            message: `Invalidated all active JWT tokens for ${confirmState.user.email}.`,
          })
        );
      }
      setConfirmState(null);
      setRevokeReason('');
      loadUsers();
    } catch (err) {
      if (err.status === 401 || err.status === 403) onAuthError?.(err);
      dispatch(addToast({ type: 'error', title: 'Action failed', message: err.message }));
    } finally {
      setBusyAction(false);
    }
  };

  const openQuotaModal = (u) => {
    setQuotaTarget(u);
    setQuotaForm({
      planTier: u.planTier || 'free',
      aiMonthlyQuota: u.aiMonthlyQuota ?? 50,
    });
  };

  const handleSaveQuota = async (e) => {
    e.preventDefault();
    if (!quotaTarget) return;
    const quotaNum = Number(quotaForm.aiMonthlyQuota);
    if (!Number.isInteger(quotaNum) || quotaNum < 0 || quotaNum > 100000) {
      dispatch(
        addToast({
          type: 'error',
          title: 'Invalid quota',
          message: 'Monthly AI quota must be a whole number between 0 and 100,000.',
        })
      );
      return;
    }
    setSavingQuota(true);
    try {
      await api.patch(`/super-admin/users/${quotaTarget.id}`, {
        planTier: quotaForm.planTier,
        aiMonthlyQuota: quotaNum,
      });
      dispatch(
        addToast({
          type: 'success',
          title: 'Plan & AI quota updated',
          message: `${quotaTarget.email}: ${quotaForm.planTier} (${quotaNum}/mo)`,
        })
      );
      setQuotaTarget(null);
      loadUsers();
    } catch (err) {
      if (err.status === 401 || err.status === 403) onAuthError?.(err);
      dispatch(addToast({ type: 'error', title: 'Update failed', message: err.message }));
    } finally {
      setSavingQuota(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-ink">User Management</h1>
        <p className="mt-1 text-sm text-ink-secondary">
          Manage platform roles, account statuses, plan quotas, and revoke compromised sessions.
        </p>
      </div>

      {/* Filters */}
      <Card>
        <CardBody className="space-y-4">
          <form onSubmit={handleSearchSubmit} className="flex flex-col gap-2 sm:flex-row">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-ink-muted" />
              <input
                type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search users by name or email..."
                className="w-full rounded-xl border border-line bg-canvas py-2 pl-9 pr-3 text-sm text-ink placeholder:text-ink-muted focus:border-brand focus:bg-surface focus:outline-none"
              />
            </div>
            <Button type="submit" variant="primary" size="sm">
              Search
            </Button>
          </form>

          <div className="grid gap-3 border-t border-line pt-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label
                htmlFor="sa-filter-role"
                className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-ink-secondary"
              >
                Role
              </label>
              <select
                id="sa-filter-role"
                value={filters.role}
                onChange={(e) => setFilters((f) => ({ ...f, role: e.target.value, page: 1 }))}
                className="w-full rounded-xl border border-line bg-canvas px-3 py-2 text-sm text-ink focus:border-brand focus:bg-surface focus:outline-none"
              >
                <option value="">All Roles</option>
                <option value="user">User</option>
                <option value="admin">Admin</option>
                <option value="super_admin">Super Admin</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="sa-filter-status"
                className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-ink-secondary"
              >
                Account Status
              </label>
              <select
                id="sa-filter-status"
                value={filters.status}
                onChange={(e) => setFilters((f) => ({ ...f, status: e.target.value, page: 1 }))}
                className="w-full rounded-xl border border-line bg-canvas px-3 py-2 text-sm text-ink focus:border-brand focus:bg-surface focus:outline-none"
              >
                <option value="">All Statuses</option>
                <option value="active">Active</option>
                <option value="inactive">Disabled</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="sa-filter-plan"
                className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-ink-secondary"
              >
                Plan Tier
              </label>
              <select
                id="sa-filter-plan"
                value={filters.planTier}
                onChange={(e) => setFilters((f) => ({ ...f, planTier: e.target.value, page: 1 }))}
                className="w-full rounded-xl border border-line bg-canvas px-3 py-2 text-sm text-ink focus:border-brand focus:bg-surface focus:outline-none"
              >
                <option value="">All Plans</option>
                <option value="free">Free</option>
                <option value="pro">Pro</option>
                <option value="enterprise">Enterprise</option>
              </select>
            </div>

            <div className="flex items-end">
              <Button type="button" variant="secondary" onClick={resetFilters} className="w-full">
                <X className="h-4 w-4" />
                Reset Filters
              </Button>
            </div>
          </div>
        </CardBody>
      </Card>

      {/* Users Table */}
      <Card>
        <CardHeader
          icon={UsersIcon}
          title={`Platform Accounts (${pagination.total})`}
          subtitle="Self-demotion, self-deactivation, and removing the last super_admin are strictly blocked"
        />
        <CardBody className="p-0">
          {error ? (
            <div className="p-6">
              <ErrorState message={error} onRetry={loadUsers} />
            </div>
          ) : loading ? (
            <div className="p-6">
              <PanelSkeleton rows={5} />
            </div>
          ) : users.length === 0 ? (
            <div className="p-6">
              <EmptyState
                icon={UsersIcon}
                title="No matching users found"
                description="Try clearing search keywords or adjusting role, status, and plan filters."
                action={
                  <Button type="button" variant="secondary" onClick={resetFilters}>
                    Clear Filters
                  </Button>
                }
              />
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[820px] text-left text-xs">
                  <thead className="border-b border-line bg-canvas text-ink-secondary">
                    <tr>
                      <th className="px-4 py-3 font-semibold">User</th>
                      <th className="px-4 py-3 font-semibold">Role</th>
                      <th className="px-4 py-3 font-semibold">Plan &amp; AI Quota</th>
                      <th className="px-4 py-3 font-semibold">Status</th>
                      <th className="px-4 py-3 font-semibold">Last Login</th>
                      <th className="px-4 py-3 text-right font-semibold">Governance Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {users.map((u) => {
                      const isSelf = u.id === currentUser?.id;
                      return (
                        <tr key={u.id} className="hover:bg-canvas/50">
                          <td className="px-4 py-3">
                            <p className="font-semibold text-ink">
                              {u.name}{' '}
                              {isSelf && (
                                <span className="ml-1 rounded bg-brand-soft px-1.5 py-0.5 text-[10px] font-bold text-brand">
                                  You
                                </span>
                              )}
                            </p>
                            <p className="text-[11px] text-ink-secondary">{u.email}</p>
                          </td>

                          <td className="px-4 py-3">
                            <select
                              aria-label={`Role for ${u.email}`}
                              disabled={isSelf}
                              value={u.role}
                              onChange={(e) =>
                                setConfirmState({
                                  type: 'role',
                                  user: u,
                                  nextRole: e.target.value,
                                })
                              }
                              className="rounded-lg border border-line bg-surface px-2 py-1 text-xs font-semibold text-ink focus:border-brand focus:outline-none disabled:cursor-not-allowed disabled:opacity-60"
                            >
                              <option value="user">user</option>
                              <option value="admin">admin</option>
                              <option value="super_admin">super_admin</option>
                            </select>
                          </td>

                          <td className="px-4 py-3">
                            <div className="flex items-center gap-1.5">
                              <Badge variant={u.planTier === 'free' ? 'neutral' : 'brand'} className="uppercase">
                                {u.planTier}
                              </Badge>
                              <span className="text-ink-secondary">
                                {u.aiCallCount || 0} / {u.aiMonthlyQuota ?? 50}
                              </span>
                            </div>
                          </td>

                          <td className="px-4 py-3">
                            <Badge variant={u.isActive ? 'success' : 'danger'}>
                              {u.isActive ? 'Active' : 'Disabled'}
                            </Badge>
                          </td>

                          <td className="whitespace-nowrap px-4 py-3 text-ink-secondary">
                            {u.lastLoginAt
                              ? new Date(u.lastLoginAt).toLocaleDateString()
                              : 'Never'}
                          </td>

                          <td className="px-4 py-3">
                            <div className="flex justify-end gap-1.5">
                              <Button
                                type="button"
                                variant="secondary"
                                size="sm"
                                onClick={() => openQuotaModal(u)}
                              >
                                <Sliders className="h-3.5 w-3.5" />
                                Plan
                              </Button>

                              <Button
                                type="button"
                                variant="secondary"
                                size="sm"
                                disabled={isSelf}
                                onClick={() =>
                                  setConfirmState({
                                    type: 'status',
                                    user: u,
                                    nextActive: !u.isActive,
                                  })
                                }
                              >
                                {u.isActive ? 'Disable' : 'Activate'}
                              </Button>

                              <Button
                                type="button"
                                variant="soft"
                                size="sm"
                                onClick={() => {
                                  setRevokeReason('');
                                  setConfirmState({ type: 'revoke', user: u });
                                }}
                              >
                                <KeyRound className="h-3.5 w-3.5" />
                                Revoke
                              </Button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {pagination.totalPages > 1 && (
                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line px-4 py-3.5">
                  <p className="text-xs text-ink-secondary">
                    Page <strong className="text-ink">{pagination.page}</strong> of{' '}
                    <strong className="text-ink">{pagination.totalPages}</strong> ({pagination.total}{' '}
                    users)
                  </p>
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

      {/* Plan Tier & AI Quota Modal */}
      {quotaTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 p-4 backdrop-blur-[1px]">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="quota-modal-title"
            className="w-full max-w-md rounded-2xl border border-line bg-surface p-6 shadow-xl"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 id="quota-modal-title" className="text-base font-bold text-ink">
                  Update Plan &amp; AI Quota
                </h2>
                <p className="mt-0.5 text-xs text-ink-secondary">{quotaTarget.email}</p>
              </div>
              <button
                type="button"
                disabled={savingQuota}
                onClick={() => setQuotaTarget(null)}
                className="rounded-lg p-1 text-ink-muted hover:bg-canvas hover:text-ink"
                aria-label="Close plan modal"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSaveQuota} className="mt-4 space-y-4">
              <div>
                <label
                  htmlFor="quota-plan-tier"
                  className="mb-1 block text-xs font-semibold uppercase tracking-wide text-ink-secondary"
                >
                  Plan Tier
                </label>
                <select
                  id="quota-plan-tier"
                  value={quotaForm.planTier}
                  onChange={(e) => setQuotaForm({ ...quotaForm, planTier: e.target.value })}
                  className="w-full rounded-xl border border-line bg-canvas px-3 py-2 text-sm text-ink focus:border-brand focus:bg-surface focus:outline-none"
                >
                  <option value="free">Free</option>
                  <option value="pro">Pro</option>
                  <option value="enterprise">Enterprise</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="quota-ai-limit"
                  className="mb-1 block text-xs font-semibold uppercase tracking-wide text-ink-secondary"
                >
                  Monthly AI Quota
                </label>
                <input
                  id="quota-ai-limit"
                  type="number"
                  min="0"
                  max="100000"
                  required
                  value={quotaForm.aiMonthlyQuota}
                  onChange={(e) => setQuotaForm({ ...quotaForm, aiMonthlyQuota: e.target.value })}
                  className="w-full rounded-xl border border-line bg-canvas px-3 py-2 text-sm text-ink focus:border-brand focus:bg-surface focus:outline-none"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  disabled={savingQuota}
                  onClick={() => setQuotaTarget(null)}
                >
                  Cancel
                </Button>
                <Button type="submit" variant="primary" size="sm" disabled={savingQuota}>
                  {savingQuota ? 'Saving...' : 'Save Changes'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Confirmation Dialog for Role Change, Deactivation, and Session Revocation */}
      <ConfirmActionModal
        open={Boolean(confirmState)}
        busy={busyAction}
        tone={
          confirmState?.type === 'revoke' || confirmState?.nextActive === false
            ? 'danger'
            : 'warning'
        }
        title={
          confirmState?.type === 'role'
            ? 'Confirm Role Change'
            : confirmState?.type === 'status'
            ? confirmState?.nextActive
              ? 'Confirm Account Activation'
              : 'Confirm Account Deactivation'
            : 'Confirm Session Revocation'
        }
        description={
          confirmState?.type === 'role'
            ? `Change role for ${confirmState.user.email} from "${confirmState.user.role}" to "${confirmState.nextRole}"? This immediately alters access permissions and writes a critical audit log entry.`
            : confirmState?.type === 'status'
            ? `${confirmState.nextActive ? 'Re-enable' : 'Disable'} account access for ${confirmState.user.email}? Disabled users are blocked from all authenticated endpoints.`
            : `Revoke all active JWT sessions for ${confirmState?.user?.email}? Existing sessions will be rejected until the user signs in again.`
        }
        confirmLabel={
          confirmState?.type === 'role'
            ? 'Update Role'
            : confirmState?.type === 'status'
            ? confirmState?.nextActive
              ? 'Activate Account'
              : 'Deactivate Account'
            : 'Revoke Sessions'
        }
        showReasonInput={confirmState?.type === 'revoke'}
        reason={revokeReason}
        onReasonChange={setRevokeReason}
        onCancel={() => {
          if (!busyAction) {
            setConfirmState(null);
            setRevokeReason('');
          }
        }}
        onConfirm={executeConfirmedAction}
      />
    </div>
  );
}
