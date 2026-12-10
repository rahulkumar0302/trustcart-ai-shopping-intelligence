import { useCallback, useEffect, useState } from 'react';
import { Activity, AlertCircle, BarChart3, Clock, Cpu, X } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { api } from '../../services/api';
import { PanelSkeleton } from '../common/Skeletons';
import { EmptyState, ErrorState } from '../common/StateBlocks';
import { Card, CardBody, CardHeader } from '../ui/Card';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';

export default function AiMonitoringSection({ onAuthError }) {
  const [filters, setFilters] = useState({
    page: 1,
    limit: 15,
    feature: '',
    status: '',
    userId: '',
    startDate: '',
    endDate: '',
  });
  const [data, setData] = useState(null);
  const [userOptions, setUserOptions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadAiUsage = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const cleanParams = Object.fromEntries(
        Object.entries(filters).filter(([, v]) => v !== '' && v !== null && v !== undefined)
      );
      const [aiRes, usrRes] = await Promise.all([
        api.get('/super-admin/ai-usage', { params: cleanParams }),
        userOptions.length === 0
          ? api.get('/super-admin/users', { params: { page: 1, limit: 100 } })
          : Promise.resolve(null),
      ]);
      setData(aiRes.data.data);
      if (usrRes?.data?.data?.users) {
        setUserOptions(usrRes.data.data.users);
      }
    } catch (err) {
      if (err.status === 401 || err.status === 403) onAuthError?.(err);
      setError(err.message || 'Unable to load AI usage metrics');
    } finally {
      setLoading(false);
    }
  }, [filters, userOptions.length, onAuthError]);

  useEffect(() => {
    loadAiUsage();
  }, [loadAiUsage]);

  const resetFilters = () => {
    setFilters({
      page: 1,
      limit: 15,
      feature: '',
      status: '',
      userId: '',
      startDate: '',
      endDate: '',
    });
  };

  const summary = data?.summary;
  const failedTotal = summary
    ? (summary.timeoutCount || 0) + (summary.quotaExceededCount || 0) + (summary.errorCount || 0)
    : 0;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-ink">AI Monitoring</h1>
        <p className="mt-1 text-sm text-ink-secondary">
          Track actual AIUsageLog volume, cache efficiency, latency bounds, fallbacks, and errors.
        </p>
      </div>

      {/* Filters */}
      <Card>
        <CardBody className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
          <div>
            <label
              htmlFor="ai-filter-feature"
              className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-ink-secondary"
            >
              Feature
            </label>
            <select
              id="ai-filter-feature"
              value={filters.feature}
              onChange={(e) => setFilters((f) => ({ ...f, feature: e.target.value, page: 1 }))}
              className="w-full rounded-xl border border-line bg-canvas px-2.5 py-2 text-xs text-ink focus:border-brand focus:outline-none"
            >
              <option value="">All Features</option>
              <option value="review_analyzer">Review Analyzer</option>
              <option value="comparison">Comparison</option>
              <option value="assistant">Shopping Assistant</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="ai-filter-status"
              className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-ink-secondary"
            >
              Status
            </label>
            <select
              id="ai-filter-status"
              value={filters.status}
              onChange={(e) => setFilters((f) => ({ ...f, status: e.target.value, page: 1 }))}
              className="w-full rounded-xl border border-line bg-canvas px-2.5 py-2 text-xs text-ink focus:border-brand focus:outline-none"
            >
              <option value="">All Statuses</option>
              <option value="success">Success</option>
              <option value="cached">Cached</option>
              <option value="fallback">Fallback</option>
              <option value="timeout">Timeout</option>
              <option value="quota_exceeded">Quota Exceeded</option>
              <option value="error">Error</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="ai-filter-user"
              className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-ink-secondary"
            >
              User
            </label>
            <select
              id="ai-filter-user"
              value={filters.userId}
              onChange={(e) => setFilters((f) => ({ ...f, userId: e.target.value, page: 1 }))}
              className="w-full rounded-xl border border-line bg-canvas px-2.5 py-2 text-xs text-ink focus:border-brand focus:outline-none"
            >
              <option value="">All Users</option>
              {userOptions.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name} ({u.email})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="ai-filter-start"
              className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-ink-secondary"
            >
              Start Date
            </label>
            <input
              id="ai-filter-start"
              type="date"
              value={filters.startDate}
              onChange={(e) => setFilters((f) => ({ ...f, startDate: e.target.value, page: 1 }))}
              className="w-full rounded-xl border border-line bg-canvas px-2.5 py-2 text-xs text-ink focus:border-brand focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="ai-filter-end"
              className="mb-1 block text-[11px] font-semibold uppercase tracking-wide text-ink-secondary"
            >
              End Date
            </label>
            <input
              id="ai-filter-end"
              type="date"
              value={filters.endDate}
              onChange={(e) => setFilters((f) => ({ ...f, endDate: e.target.value, page: 1 }))}
              className="w-full rounded-xl border border-line bg-canvas px-2.5 py-2 text-xs text-ink focus:border-brand focus:outline-none"
            />
          </div>

          <div className="flex items-end">
            <Button type="button" variant="secondary" onClick={resetFilters} className="w-full">
              <X className="h-3.5 w-3.5" />
              Clear
            </Button>
          </div>
        </CardBody>
      </Card>

      {error ? (
        <ErrorState message={error} onRetry={loadAiUsage} />
      ) : loading && !data ? (
        <PanelSkeleton rows={6} />
      ) : (
        summary && (
          <>
            {/* Summary Tiles */}
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <Card>
                <CardBody className="p-4">
                  <p className="text-xs font-medium text-ink-secondary">Matching AI Calls</p>
                  <p className="mt-1 text-2xl font-bold text-ink">{summary.totalCalls}</p>
                  <p className="mt-0.5 text-[11px] text-ink-secondary">
                    Success: {summary.successCount} • Cached: {summary.cachedCount}
                  </p>
                </CardBody>
              </Card>
              <Card>
                <CardBody className="p-4">
                  <p className="text-xs font-medium text-ink-secondary">Fallback &amp; Failures</p>
                  <p className="mt-1 text-2xl font-bold text-warning">
                    {summary.fallbackCount} fallback / {failedTotal} failed
                  </p>
                  <p className="mt-0.5 text-[11px] text-ink-secondary">
                    Timeouts {summary.timeoutCount} • Quota {summary.quotaExceededCount}
                  </p>
                </CardBody>
              </Card>
              <Card>
                <CardBody className="p-4">
                  <div className="flex items-center gap-1.5 text-xs font-medium text-ink-secondary">
                    <Clock className="h-3.5 w-3.5 text-brand" />
                    Latency Metrics
                  </div>
                  <p className="mt-1 text-2xl font-bold text-brand">{summary.avgLatencyMs} ms avg</p>
                  <p className="mt-0.5 text-[11px] text-ink-secondary">
                    Min {summary.minLatencyMs} ms • Max {summary.maxLatencyMs} ms
                  </p>
                </CardBody>
              </Card>
              <Card>
                <CardBody className="p-4">
                  <div className="flex items-center gap-1.5 text-xs font-medium text-ink-secondary">
                    <Cpu className="h-3.5 w-3.5 text-brand" />
                    Model Configuration
                  </div>
                  <p className="mt-1 truncate text-sm font-bold text-ink">
                    {summary.configuredModel}
                  </p>
                  <Badge
                    variant={summary.geminiConfigured ? 'success' : 'warning'}
                    className="mt-1"
                  >
                    {summary.geminiConfigured ? 'Gemini API Key Configured' : 'Heuristic Only'}
                  </Badge>
                </CardBody>
              </Card>
            </div>

            {!summary.tokenTrackingSupported && (
              <div className="flex items-start gap-2.5 rounded-xl border border-line bg-surface p-3.5 text-xs text-ink-secondary">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-brand" />
                <span>
                  Token counts and USD cost fields are not captured in the `AIUsageLog` schema, so
                  only verified call counts, execution outcomes, models, and latencies are reported.
                </span>
              </div>
            )}

            {/* Feature Breakdown Chart + Table */}
            <div className="grid gap-6 lg:grid-cols-12">
              <Card className="lg:col-span-5">
                <CardHeader
                  icon={BarChart3}
                  title="Volume by AI Feature"
                  subtitle="Call count distribution across modules"
                />
                <CardBody>
                  {data.byFeature?.length > 0 ? (
                    <div className="h-56 w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={data.byFeature}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#E7E9F0" />
                          <XAxis dataKey="feature" tick={{ fontSize: 10, fill: '#667085' }} stroke="#E7E9F0" />
                          <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#667085' }} stroke="#E7E9F0" />
                          <Tooltip
                            contentStyle={{ borderRadius: '12px', borderColor: '#E7E9F0', fontSize: '12px' }}
                          />
                          <Bar dataKey="total" fill="#5925DC" radius={[6, 6, 0, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  ) : (
                    <p className="py-12 text-center text-xs text-ink-muted">
                      No AI calls match the current filters.
                    </p>
                  )}
                </CardBody>
              </Card>

              <Card className="lg:col-span-7">
                <CardHeader
                  icon={Activity}
                  title="Feature & Model Breakdown"
                  subtitle="Per-module execution reliability and recorded models"
                  action={
                    <div className="flex flex-wrap gap-1.5">
                      {data.modelsUsed?.map((m) => (
                        <Badge key={m.model} variant="neutral">
                          {m.model} ({m.count})
                        </Badge>
                      ))}
                    </div>
                  }
                />
                <CardBody className="p-0">
                  {data.byFeature?.length > 0 ? (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead className="border-b border-line bg-canvas text-ink-secondary">
                          <tr>
                            <th className="px-4 py-2.5 font-semibold">Feature</th>
                            <th className="px-4 py-2.5 font-semibold">Total</th>
                            <th className="px-4 py-2.5 font-semibold">Success</th>
                            <th className="px-4 py-2.5 font-semibold">Cached</th>
                            <th className="px-4 py-2.5 font-semibold">Fallback</th>
                            <th className="px-4 py-2.5 font-semibold">Failed</th>
                            <th className="px-4 py-2.5 font-semibold">Avg Latency</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-line">
                          {data.byFeature.map((f) => (
                            <tr key={f.feature} className="hover:bg-canvas/50">
                              <td className="px-4 py-2.5 font-semibold capitalize text-ink">
                                {f.feature.replace(/_/g, ' ')}
                              </td>
                              <td className="px-4 py-2.5 font-bold text-ink">{f.total}</td>
                              <td className="px-4 py-2.5 text-success">{f.success}</td>
                              <td className="px-4 py-2.5 text-brand">{f.cached}</td>
                              <td className="px-4 py-2.5 text-warning">{f.fallback}</td>
                              <td className="px-4 py-2.5 text-rose-600">{f.failed}</td>
                              <td className="px-4 py-2.5 text-ink-secondary">{f.avgLatencyMs} ms</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  ) : (
                    <p className="p-6 text-xs text-ink-muted">No breakdown data available.</p>
                  )}
                </CardBody>
              </Card>
            </div>

            {/* Paginated AIUsageLog Table */}
            <Card>
              <CardHeader
                title={`AI Execution Logs (${data.pagination?.total || 0})`}
                subtitle="Filterable historical execution trail"
              />
              <CardBody className="p-0">
                {data.logs?.length === 0 ? (
                  <div className="p-6">
                    <EmptyState
                      icon={Activity}
                      title="No AI logs found"
                      description="Adjust feature, status, user, or date filters to inspect AI operations."
                    />
                  </div>
                ) : (
                  <>
                    <div className="overflow-x-auto">
                      <table className="w-full min-w-[740px] text-left text-xs">
                        <thead className="border-b border-line bg-canvas text-ink-secondary">
                          <tr>
                            <th className="px-4 py-2.5 font-semibold">Timestamp</th>
                            <th className="px-4 py-2.5 font-semibold">User</th>
                            <th className="px-4 py-2.5 font-semibold">Feature</th>
                            <th className="px-4 py-2.5 font-semibold">Model</th>
                            <th className="px-4 py-2.5 font-semibold">Status</th>
                            <th className="px-4 py-2.5 font-semibold">Latency</th>
                            <th className="px-4 py-2.5 font-semibold">Error</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-line">
                          {data.logs.map((log) => (
                            <tr key={log.id} className="hover:bg-canvas/50">
                              <td className="whitespace-nowrap px-4 py-2.5 text-ink-secondary">
                                {new Date(log.createdAt).toLocaleString()}
                              </td>
                              <td className="px-4 py-2.5">
                                {log.user ? (
                                  <div>
                                    <p className="font-semibold text-ink">{log.user.name}</p>
                                    <p className="text-[11px] text-ink-secondary">
                                      {log.user.email}
                                    </p>
                                  </div>
                                ) : (
                                  <span className="text-ink-muted">Guest / Anonymous</span>
                                )}
                              </td>
                              <td className="px-4 py-2.5 font-semibold capitalize text-ink">
                                {log.feature.replace(/_/g, ' ')}
                              </td>
                              <td className="px-4 py-2.5 font-mono text-[11px] text-ink-secondary">
                                {log.model}
                              </td>
                              <td className="px-4 py-2.5">
                                <Badge
                                  variant={
                                    log.status === 'success'
                                      ? 'success'
                                      : log.status === 'cached'
                                      ? 'brand'
                                      : log.status === 'fallback'
                                      ? 'warning'
                                      : 'danger'
                                  }
                                  className="uppercase"
                                >
                                  {log.status}
                                </Badge>
                              </td>
                              <td className="px-4 py-2.5 text-ink-secondary">{log.latencyMs} ms</td>
                              <td className="max-w-[200px] truncate px-4 py-2.5 text-rose-600">
                                {log.errorMessage || '—'}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>

                    {data.pagination?.totalPages > 1 && (
                      <div className="flex items-center justify-between border-t border-line px-4 py-3">
                        <span className="text-xs text-ink-secondary">
                          Page {data.pagination.page} of {data.pagination.totalPages}
                        </span>
                        <div className="flex gap-2">
                          <Button
                            type="button"
                            variant="secondary"
                            size="sm"
                            disabled={data.pagination.page <= 1}
                            onClick={() => setFilters((f) => ({ ...f, page: f.page - 1 }))}
                          >
                            Previous
                          </Button>
                          <Button
                            type="button"
                            variant="secondary"
                            size="sm"
                            disabled={data.pagination.page >= data.pagination.totalPages}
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
          </>
        )
      )}
    </div>
  );
}
