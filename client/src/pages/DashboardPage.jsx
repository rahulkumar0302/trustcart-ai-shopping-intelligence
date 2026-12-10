import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  Bell,
  GitCompare,
  Heart,
  Sparkles,
  TrendingDown,
} from 'lucide-react';
import { api } from '../services/api';
import { PanelSkeleton } from '../components/common/Skeletons';
import { ErrorState } from '../components/common/StateBlocks';
import ProductCard from '../components/products/ProductCard';
import { formatPrice } from '../utils/formatPrice';

export default function DashboardPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadDashboard = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/dashboard');
      setData(res.data.data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
        <PanelSkeleton rows={4} />
        <PanelSkeleton rows={6} />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12">
        <ErrorState message={error} onRetry={loadDashboard} />
      </div>
    );
  }

  const { stats } = data;

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-navy-900">Your Shopping Intelligence Dashboard</h1>
          <p className="mt-1 text-sm text-slate-600">
            Track wishlist price targets, review analyses, comparisons, and personalized suggestions.
          </p>
        </div>
        <Link
          to="/assistant"
          className="inline-flex items-center gap-2 rounded-xl bg-navy-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-navy-800"
        >
          <Sparkles className="h-4 w-4 text-emerald-400" />
          Open AI Assistant
        </Link>
      </div>

      {/* Stat Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-semibold uppercase">Saved Products</span>
            <Heart className="h-4 w-4 text-rose-500" />
          </div>
          <p className="mt-2 text-3xl font-extrabold text-navy-900">{stats.savedProductsCount}</p>
          <p className="mt-1 text-xs text-emerald-600">
            {stats.priceTargetsReachedCount} target(s) reached
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-semibold uppercase">AI Review Analyses</span>
            <Sparkles className="h-4 w-4 text-navy-800" />
          </div>
          <p className="mt-2 text-3xl font-extrabold text-navy-900">{stats.aiAnalysesCount}</p>
          <p className="mt-1 text-xs text-slate-500">Saved intelligence reports</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-semibold uppercase">Comparisons</span>
            <GitCompare className="h-4 w-4 text-emerald-600" />
          </div>
          <p className="mt-2 text-3xl font-extrabold text-navy-900">{stats.comparisonsCount}</p>
          <p className="mt-1 text-xs text-slate-500">Personalized winner reports</p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-semibold uppercase">Est. List Savings</span>
            <TrendingDown className="h-4 w-4 text-emerald-600" />
          </div>
          <p className="mt-2 text-3xl font-extrabold text-emerald-600">${stats.potentialSavings}</p>
          <p className="mt-1 text-xs text-slate-500">
            {stats.unreadNotificationsCount} unread notification(s)
          </p>
        </div>
      </div>

      {/* Price Tracking & Recent Activity */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-7">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg font-bold text-navy-900">Wishlist Price Tracking</h2>
            <Link to="/wishlist" className="text-xs font-semibold text-navy-700 hover:underline">
              Manage Wishlist
            </Link>
          </div>
          {data.priceTracking.length === 0 ? (
            <p className="text-sm text-slate-500">
              Save products to your wishlist to track live and sample price targets.
            </p>
          ) : (
            <div className="space-y-3">
              {data.priceTracking.map((pt) => (
                <div
                  key={pt.wishlistId}
                  className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50 px-4 py-3"
                >
                  <div>
                    <Link
                      to={`/products/${pt.product._id}`}
                      className="text-sm font-bold text-navy-900 hover:underline"
                    >
                      {pt.product.name}
                    </Link>
                    <p className="text-xs text-slate-500">
                      Current: {formatPrice(pt.currentPrice, pt.product.currency)} • Target:{' '}
                      {pt.targetPrice !== undefined
                        ? formatPrice(pt.targetPrice, pt.product.currency)
                        : '—'}
                    </p>
                  </div>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                      pt.targetMet
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-slate-200 text-slate-700'
                    }`}
                  >
                    {pt.targetMet ? 'Target Met' : 'Watching'}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-lg font-bold text-navy-900">
              <Activity className="h-5 w-5 text-navy-800" />
              Recent Activity
            </h2>
            <Link to="/notifications" className="inline-flex items-center gap-1 text-xs font-semibold text-navy-700 hover:underline">
              <Bell className="h-3.5 w-3.5" />
              Alerts
            </Link>
          </div>
          {data.recentActivity.length === 0 ? (
            <p className="text-sm text-slate-500">No recent activity recorded yet.</p>
          ) : (
            <div className="space-y-3">
              {data.recentActivity.map((act) => (
                <Link
                  key={act.id}
                  to={act.link}
                  className="block rounded-xl border border-slate-100 p-3 transition hover:bg-slate-50"
                >
                  <p className="text-xs font-bold text-navy-900">{act.title}</p>
                  <p className="mt-0.5 line-clamp-1 text-xs text-slate-500">{act.subtitle}</p>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* AI Analysis & Comparison History */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="mb-4 text-lg font-bold text-navy-900">AI Review Analysis History</h2>
          {data.aiAnalysisHistory.length === 0 ? (
            <p className="text-sm text-slate-500">Run the AI Review Analyzer on any product to save reports here.</p>
          ) : (
            <div className="space-y-3">
              {data.aiAnalysisHistory.map((a) => (
                <Link
                  key={a._id}
                  to={`/products/${a.product?._id}`}
                  className="flex items-center justify-between rounded-xl border border-slate-100 p-3 hover:bg-slate-50"
                >
                  <div>
                    <p className="text-sm font-bold text-navy-900">{a.product?.name || 'Product'}</p>
                    <p className="text-xs text-slate-500">
                      Sentiment: {a.sentiment?.label} ({a.sentiment?.score}/100)
                    </p>
                  </div>
                  <span className="rounded-lg bg-navy-900 px-2.5 py-1 text-xs font-semibold text-white">
                    {a.buyingVerdict?.verdict}
                  </span>
                </Link>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="mb-4 text-lg font-bold text-navy-900">Recent Comparisons</h2>
          {data.recentComparisons.length === 0 ? (
            <p className="text-sm text-slate-500">Compare 2–4 products to store personalized winner reports.</p>
          ) : (
            <div className="space-y-3">
              {data.recentComparisons.map((c) => (
                <div key={c._id} className="rounded-xl border border-slate-100 p-3">
                  <p className="text-xs font-bold text-navy-900">
                    {c.products?.map((p) => p.name).join(' vs ')}
                  </p>
                  <p className="mt-1 text-xs text-emerald-700">
                    Winner: <strong>{c.aiReport?.winnerName}</strong>
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Personalized Suggestions */}
      {data.personalizedSuggestions?.length > 0 && (
        <section>
          <h2 className="mb-4 text-xl font-bold text-navy-900">Personalized Suggestions for You</h2>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {data.personalizedSuggestions.map((p) => (
              <ProductCard key={p._id} product={p} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
