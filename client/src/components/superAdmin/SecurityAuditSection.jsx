import { useCallback, useEffect, useState } from 'react';
import { useDispatch } from 'react-redux';
import { Download, KeyRound, ShieldAlert, ShieldCheck, X } from 'lucide-react';
import { api } from '../../services/api';
import { addToast } from '../../store/slices/uiSlice';
import { PanelSkeleton } from '../common/Skeletons';
import { EmptyState, ErrorState } from '../common/StateBlocks';
import { Card, CardBody, CardHeader } from '../ui/Card';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';

export default function SecurityAuditSection({ onAuthError }) {
  const dispatch = useDispatch();
  const [filters, setFilters] = useState({
    page: 1,
    limit: 15,
    actor: '',
    action: '',
    severity: '',
    targetType: '',
    startDate: '',
    endDate: '',
  });

  const [securitySummary, setSecuritySummary] = useState(null);
  const [logs, setLogs] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 15, total: 0, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [exporting, setExporting] = useState(false);
  const [activeFeed, setActiveFeed] = useState('failedLogins');

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const cleanParams = Object.fromEntries(
        Object.entries(filters).filter(([, v]) => v !== '' && v !== null && v !== undefined)
      );
      const [secRes, logsRes] = await Promise.all([
        api.get('/super-admin/security-summary'),
        api.get('/super-admin/audit-logs', { params: cleanParams }),
      ]);
      setSecuritySummary(secRes.data.data);
      setLogs(logsRes.data.data.logs || []);
      setPagination(logsRes.data.data.pagination || { page: 1, limit: 15, total: 0, totalPages: 1 });
    } catch (err) {
      if (err.status === 401 || err.status === 403) onAuthError?.(err);
      setError(err.message || 'Unable to load security and audit data');
    } finally {
      setLoading(false);
    }
  }, [filters, onAuthError]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const resetFilters = () => {
    setFilters({
      page: 1,
      limit: 15,
      actor: '',
      action: '',
      severity: '',
      targetType: '',
      startDate: '',
      endDate: '',
    });
  };

  const handleExportCsv = async () => {
    setExporting(true);
    try {
      const cleanParams = Object.fromEntries(
        Object.entries({
          actor: filters.actor,
          action: filters.action,
          severity: filters.severity,
          targetType: filters.targetType,
          startDate: filters.startDate,
          endDate: filters.endDate,
        }).filter(([, v]) => v !== '' && v !== null && v !== undefined)
      );
      const res = await api.get('/super-admin/audit-logs/export', {
        params: cleanParams,
        responseType: 'blob',
      });
      const blob = new Blob([res.data], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `trustcart-audit-logs-${new Date().toISOString().slice(0, 10)}.csv`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      dispatch(addToast({ type: 'success', title: 'Audit CSV exported' }));
      loadData();
    } catch (err) {
      if (err.status === 401 || err.status === 403) onAuthError?.(err);
      dispatch(addToast({ type: 'error', title: 'Export failed', message: err.message }));
    } finally {
      setExporting(false);
    }
  };

  const feedItems =
    activeFeed === 'failedLogins'
      ? securitySummary?.recentFailedLogins || []
      : activeFeed === 'revocations'
      ? securitySummary?.recentSessionRevocations || []
      : securitySummary?.recentCriticalEvents || [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-ink">Security &amp; Audit Logs</h1>
          <p className="mt-1 text-sm text-ink-secondary">
            Monitor authentication security, session revocations, and export append-only audit logs.
          </p>
        </div>

        <Button
          type="button"
          variant="primary"
          size="sm"
          disabled={exporting}
          onClick={handleExportCsv}
        >
          <Download className="h-4 w-4" />
          {exporting ? 'Exporting CSV...' : 'Export CSV'}
        </Button>
      </div>

      {/* Security Summary */}
      {securitySummary && (
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <Card>
              <CardBody className="p-4">
                <p className="text-xs font-medium text-ink-secondary">Account Posture</p>
                <p className="mt-1 text-xl font-bold text-ink">
                  {securitySummary.accounts.activeUsers} active /{' '}
                  {securitySummary.accounts.inactiveUsers} disabled
                </p>
                <p className="mt-0.5 text-[11px] text-ink-secondary">
                  {securitySummary.accounts.roleCounts.admin} admin •{' '}
                  {securitySummary.accounts.roleCounts.super_admin} super admin
                </p>
              </CardBody>
            </Card>
            <Card>
              <CardBody className="p-4">
                <p className="text-xs font-medium text-ink-secondary">Failed Logins (24h)</p>
                <p className="mt-1 text-2xl font-bold text-warning">
                  {securitySummary.eventsLast24h.failedLogins}
                </p>
                <p className="mt-0.5 text-[11px] text-ink-muted">Tracked in AuditLog</p>
              </CardBody>
            </Card>
            <Card>
              <CardBody className="p-4">
                <p className="text-xs font-medium text-ink-secondary">Session Revocations (24h)</p>
                <p className="mt-1 text-2xl font-bold text-brand">
                  {securitySummary.eventsLast24h.sessionRevocations}
                </p>
                <p className="mt-0.5 text-[11px] text-ink-muted">tokenVersion rotations</p>
              </CardBody>
            </Card>
            <Card>
              <CardBody className="p-4">
                <p className="text-xs font-medium text-ink-secondary">Critical / Warning (24h)</p>
                <p className="mt-1 text-2xl font-bold text-rose-600">
                  {securitySummary.eventsLast24h.criticalEvents} critical /{' '}
                  {securitySummary.eventsLast24h.warningEvents} warn
                </p>
              </CardBody>
            </Card>
          </div>

          <Card>
            <CardHeader
              icon={ShieldCheck}
              title="Security Posture & Recent Alerts"
              subtitle="Live environment flags (boolean posture only) and recent high-signal security events"
              action={
                <div className="flex flex-wrap gap-1.5">
                  <Badge variant={securitySummary.securityPosture.jwtConfigured ? 'success' : 'danger'}>
                    JWT Auth
                  </Badge>
                  <Badge variant={securitySummary.securityPosture.geminiConfigured ? 'brand' : 'neutral'}>
                    {securitySummary.securityPosture.geminiConfigured ? 'Gemini Ready' : 'Heuristic AI'}
                  </Badge>
                  <Badge variant="success">Append-Only Logs</Badge>
                </div>
              }
            />
            <CardBody className="space-y-4">
              <div className="flex flex-wrap gap-2">
                {[
                  {
                    id: 'failedLogins',
                    label: `Recent Failed Logins (${securitySummary.recentFailedLogins.length})`,
                  },
                  {
                    id: 'revocations',
                    label: `Session Revocations (${securitySummary.recentSessionRevocations.length})`,
                  },
                  {
                    id: 'critical',
                    label: `Critical & Warning (${securitySummary.recentCriticalEvents.length})`,
                  },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveFeed(tab.id)}
                    className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                      activeFeed === tab.id
                        ? 'bg-brand text-white'
                        : 'border border-line bg-canvas text-ink-secondary hover:bg-brand-soft hover:text-brand'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              {feedItems.length === 0 ? (
                <p className="rounded-xl border border-line bg-canvas p-4 text-xs text-ink-muted">
                  No events recorded in this security category.
                </p>
              ) : (
                <div className="space-y-2">
                  {feedItems.slice(0, 5).map((ev) => (
                    <div
                      key={ev.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line bg-canvas px-3.5 py-2.5 text-xs"
                    >
                      <div className="flex items-center gap-2">
                        <KeyRound className="h-3.5 w-3.5 shrink-0 text-brand" />
                        <span className="font-mono text-[11px] font-bold text-ink">
                          {ev.action}
                        </span>
                        <span className="text-ink-secondary">{ev.summary}</span>
                      </div>
                      <span className="text-[11px] text-ink-muted">
                        {new Date(ev.createdAt).toLocaleString()}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </CardBody>
          </Card>
        </div>
      )}

      {/* Searchable Audit Log Filters + Table */}
      <Card>
        <CardHeader
          icon={ShieldAlert}
          title={`Append-Only Audit Logs (${pagination.total})`}
          subtitle="Sanitized immutable trail of authentication and admin actions"
        />
        <CardBody className="space-y-4">
          <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-6">
            <input
              type="text"
              aria-label="Filter audit logs by actor email or ID"
              value={filters.actor}
              onChange={(e) => setFilters((f) => ({ ...f, actor: e.target.value, page: 1 }))}
              placeholder="Actor email or ID..."
              className="rounded-xl border border-line bg-canvas px-3 py-2 text-xs text-ink placeholder:text-ink-muted focus:border-brand focus:bg-surface focus:outline-none"
            />
            <input
              type="text"
              aria-label="Filter audit logs by action"
              value={filters.action}
              onChange={(e) => setFilters((f) => ({ ...f, action: e.target.value, page: 1 }))}
              placeholder="Action (e.g. AUTH_LOGIN)..."
              className="rounded-xl border border-line bg-canvas px-3 py-2 text-xs text-ink placeholder:text-ink-muted focus:border-brand focus:bg-surface focus:outline-none"
            />
            <select
              aria-label="Filter audit logs by severity"
              value={filters.severity}
              onChange={(e) => setFilters((f) => ({ ...f, severity: e.target.value, page: 1 }))}
              className="rounded-xl border border-line bg-canvas px-2.5 py-2 text-xs text-ink focus:border-brand focus:outline-none"
            >
              <option value="">All Severities</option>
              <option value="info">Info</option>
              <option value="warning">Warning</option>
              <option value="critical">Critical</option>
            </select>
            <input
              type="date"
              aria-label="Audit logs start date"
              value={filters.startDate}
              onChange={(e) => setFilters((f) => ({ ...f, startDate: e.target.value, page: 1 }))}
              className="rounded-xl border border-line bg-canvas px-2.5 py-2 text-xs text-ink focus:border-brand focus:outline-none"
            />
            <input
              type="date"
              aria-label="Audit logs end date"
              value={filters.endDate}
              onChange={(e) => setFilters((f) => ({ ...f, endDate: e.target.value, page: 1 }))}
              className="rounded-xl border border-line bg-canvas px-2.5 py-2 text-xs text-ink focus:border-brand focus:outline-none"
            />
            <Button type="button" variant="secondary" size="sm" onClick={resetFilters}>
              <X className="h-3.5 w-3.5" />
              Reset Filters
            </Button>
          </div>

          {error ? (
            <ErrorState message={error} onRetry={loadData} />
          ) : loading ? (
            <PanelSkeleton rows={5} />
          ) : logs.length === 0 ? (
            <EmptyState
              icon={ShieldAlert}
              title="No matching audit logs"
              description="Try clearing filters to inspect all recorded security and administrative events."
            />
          ) : (
            <>
              <div className="overflow-x-auto rounded-xl border border-line">
                <table className="w-full min-w-[820px] text-left text-xs">
                  <thead className="border-b border-line bg-canvas text-ink-secondary">
                    <tr>
                      <th className="px-3.5 py-2.5 font-semibold">Timestamp</th>
                      <th className="px-3.5 py-2.5 font-semibold">Severity</th>
                      <th className="px-3.5 py-2.5 font-semibold">Action</th>
                      <th className="px-3.5 py-2.5 font-semibold">Actor</th>
                      <th className="px-3.5 py-2.5 font-semibold">Target</th>
                      <th className="px-3.5 py-2.5 font-semibold">Summary</th>
                      <th className="px-3.5 py-2.5 font-semibold">Metadata</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {logs.map((log) => (
                      <tr key={log.id} className="hover:bg-canvas/50">
                        <td className="whitespace-nowrap px-3.5 py-2.5 text-ink-secondary">
                          {new Date(log.createdAt).toLocaleString()}
                        </td>
                        <td className="px-3.5 py-2.5">
                          <Badge
                            variant={
                              log.severity === 'critical'
                                ? 'danger'
                                : log.severity === 'warning'
                                ? 'warning'
                                : 'neutral'
                            }
                            className="uppercase"
                          >
                            {log.severity}
                          </Badge>
                        </td>
                        <td className="px-3.5 py-2.5 font-mono text-[11px] font-semibold text-ink">
                          {log.action}
                        </td>
                        <td className="px-3.5 py-2.5 text-ink-secondary">
                          {log.actorEmail || log.actorRole}
                        </td>
                        <td className="px-3.5 py-2.5 text-ink-secondary">
                          {log.targetType || '—'}
                        </td>
                        <td className="px-3.5 py-2.5 text-ink">{log.summary}</td>
                        <td className="max-w-[200px] truncate px-3.5 py-2.5 font-mono text-[10px] text-ink-muted">
                          {Object.keys(log.metadata || {}).length > 0
                            ? JSON.stringify(log.metadata)
                            : '—'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {pagination.totalPages > 1 && (
                <div className="flex items-center justify-between pt-2">
                  <span className="text-xs text-ink-secondary">
                    Page {pagination.page} of {pagination.totalPages} ({pagination.total} entries)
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
  );
}
