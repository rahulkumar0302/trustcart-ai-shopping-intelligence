import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useSelector } from 'react-redux';
import {
  Activity,
  ArrowRight,
  Bell,
  Bot,
  GitCompare,
  Globe,
  Heart,
  LineChart as LineChartIcon,
  Package,
  Search,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Star,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { api } from '../services/api';
import { PanelSkeleton } from '../components/common/Skeletons';
import { DataSourceBadge, ErrorState } from '../components/common/StateBlocks';
import { Card, CardBody, CardHeader } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { KpiCard } from '../components/ui/KpiCard';
import { Button } from '../components/ui/Button';
import { formatPrice } from '../utils/formatPrice';

function getGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

export default function DashboardPage() {
  const user = useSelector((state) => state.auth.user);
  const providers = useSelector((state) => state.auth.providers);
  const compareItems = useSelector((state) => state.compare.items);

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Product Search & Discovery state (real API data)
  const [discoveryQuery, setDiscoveryQuery] = useState('');
  const [discoveryCategory, setDiscoveryCategory] = useState('');
  const [discoveryProducts, setDiscoveryProducts] = useState([]);
  const [discoveryTotal, setDiscoveryTotal] = useState(0);
  const [categories, setCategories] = useState([]);
  const [discoveryLoading, setDiscoveryLoading] = useState(true);

  // Price Intelligence spotlight (real /price-intelligence data)
  const [priceIntel, setPriceIntel] = useState(null);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/dashboard');
      const payload = res.data.data;
      setData(payload);

      const spotlightProduct =
        payload.priceTracking?.[0]?.product || payload.personalizedSuggestions?.[0];
      if (spotlightProduct?._id) {
        api
          .get(`/products/${spotlightProduct._id}/price-intelligence`)
          .then((piRes) => setPriceIntel(piRes.data.data))
          .catch(() => setPriceIntel(null));
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  const loadDiscovery = useCallback(async (searchTerm = '', categoryId = '') => {
    setDiscoveryLoading(true);
    try {
      const res = await api.get('/products', {
        params: {
          ...(searchTerm ? { search: searchTerm } : {}),
          ...(categoryId ? { category: categoryId } : {}),
          sort: 'rating_desc',
          limit: 4,
        },
      });
      setDiscoveryProducts(res.data.data.products || []);
      setDiscoveryTotal(res.data.data.pagination?.total || 0);
      if (res.data.data.facets?.categories) {
        setCategories(res.data.data.facets.categories);
      }
    } catch {
      // Keep dashboard usable even if discovery filter query fails temporarily
    } finally {
      setDiscoveryLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
    loadDiscovery('', '');
  }, [loadDashboard, loadDiscovery]);

  const handleDiscoverySubmit = (e) => {
    e.preventDefault();
    loadDiscovery(discoveryQuery.trim(), discoveryCategory);
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6">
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
  const latestAnalysisProductId = data.aiAnalysisHistory?.[0]?.product?._id;

  const featureShortcuts = [
    {
      title: 'Product Catalog',
      desc: 'Verified specs & ratings',
      icon: Search,
      to: '/products',
      badge: `${discoveryTotal || 12} items`,
    },
    {
      title: 'Amazon.in Live',
      desc: 'India catalog & affiliate links',
      icon: Globe,
      to: '/products',
      badge: providers?.amazonIndiaEnabled ? 'Active' : 'Setup Ready',
    },
    {
      title: 'AI Review Analyzer',
      desc: 'Sentiment & risk detection',
      icon: ShieldAlert,
      to: latestAnalysisProductId ? `/products/${latestAnalysisProductId}` : '/products',
      badge: `${stats.aiAnalysesCount} saved`,
    },
    {
      title: 'Compare Products',
      desc: '2–4 product AI matrix',
      icon: GitCompare,
      to: '/compare',
      badge: `${compareItems.length} in tray`,
    },
    {
      title: 'AI Assistant',
      desc: 'Budget-aware chat advisor',
      icon: Bot,
      to: '/assistant',
      badge: `${stats.assistantSessionsCount} chats`,
    },
    {
      title: 'Wishlist & Targets',
      desc: 'Track target price drops',
      icon: Heart,
      to: '/wishlist',
      badge: `${stats.savedProductsCount} saved`,
    },
    {
      title: 'Notifications',
      desc: 'Alerts & system updates',
      icon: Bell,
      to: '/notifications',
      badge: `${stats.unreadNotificationsCount} unread`,
    },
  ];

  const chartData = (priceIntel?.priceHistory || []).map((pt) => ({
    date: new Date(pt.date).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }),
    price: pt.price,
  }));

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6 lg:py-8">
      {/* 1. Greeting Section */}
      <Card className="p-6">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div>
            <div className="mb-2 flex flex-wrap items-center gap-2">
              <Badge variant="brand">TrustCart Workspace</Badge>
              <span className="text-xs text-ink-secondary">
                {new Date().toLocaleDateString(undefined, {
                  weekday: 'long',
                  month: 'short',
                  day: 'numeric',
                })}
              </span>
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-ink sm:text-3xl">
              {getGreeting()}, {user?.name || 'Shopper'}
            </h1>
            <p className="mt-1 text-sm text-ink-secondary">
              You have{' '}
              <span className="font-semibold text-ink">{stats.savedProductsCount}</span> tracked
              product(s),{' '}
              <span className="font-semibold text-success">{stats.priceTargetsReachedCount}</span>{' '}
              price target(s) reached, and{' '}
              <span className="font-semibold text-ink">{stats.unreadNotificationsCount}</span>{' '}
              unread notification(s).
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Button to="/products" variant="secondary">
              Explore Catalog
            </Button>
            <Button to="/assistant" variant="primary">
              <Sparkles className="h-4 w-4" />
              Ask AI Assistant
            </Button>
            {['admin', 'super_admin'].includes(user?.role) && (
              <Button to="/admin" variant="soft">
                <ShieldCheck className="h-4 w-4" />
                Admin Console
              </Button>
            )}
            {user?.role === 'super_admin' && (
              <Button to="/super-admin" variant="secondary">
                Super Admin
              </Button>
            )}
          </div>
        </div>
      </Card>

      {/* 2. Four Core KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          label="Products Tracked"
          value={stats.savedProductsCount}
          subtext={`${discoveryTotal} total catalog products available`}
          icon={Package}
          tone="brand"
        />
        <KpiCard
          label="Price Alerts"
          value={stats.priceTargetsReachedCount}
          subtext={`${stats.unreadNotificationsCount} unread alert notification(s)`}
          icon={Bell}
          tone={stats.priceTargetsReachedCount > 0 ? 'success' : 'warning'}
        />
        <KpiCard
          label="Wishlist"
          value={stats.savedProductsCount}
          subtext={`${formatPrice(stats.potentialSavings, 'INR')} est. savings across list`}
          icon={Heart}
          tone="brand"
        />
        <KpiCard
          label="Comparisons"
          value={stats.comparisonsCount}
          subtext={`${compareItems.length}/4 products in active compare tray`}
          icon={GitCompare}
          tone="success"
        />
      </div>

      {/* 3. Seven Feature Shortcut Cards */}
      <section aria-label="Platform Shortcuts">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-ink-secondary">
            Quick Intelligence Tools
          </h2>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-4 xl:grid-cols-7">
          {featureShortcuts.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.title}
                to={item.to}
                className="group flex flex-col justify-between rounded-2xl border border-line bg-surface p-4 shadow-card transition hover:-translate-y-0.5 hover:border-brand-border hover:shadow-card-hover"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-soft text-brand transition group-hover:bg-brand group-hover:text-white">
                      <Icon className="h-4 w-4" />
                    </div>
                    <ArrowRight className="h-3.5 w-3.5 text-ink-muted transition group-hover:translate-x-0.5 group-hover:text-brand" />
                  </div>
                  <h3 className="mt-3 text-sm font-semibold text-ink">{item.title}</h3>
                  <p className="mt-0.5 text-xs text-ink-secondary">{item.desc}</p>
                </div>
                <span className="mt-3 inline-block w-fit rounded-full bg-canvas px-2 py-0.5 text-[11px] font-medium text-ink-secondary ring-1 ring-line">
                  {item.badge}
                </span>
              </Link>
            );
          })}
        </div>
      </section>

      {/* 4. Product Search & Discovery Section */}
      <Card>
        <CardHeader
          icon={Search}
          title="Product Search & Discovery"
          subtitle="Filter live catalog products or jump straight into full product intelligence."
          action={
            <Link
              to="/products"
              className="inline-flex items-center gap-1 text-xs font-semibold text-brand hover:underline"
            >
              Open Full Catalog <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          }
        />
        <CardBody className="space-y-4">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <form onSubmit={handleDiscoverySubmit} className="flex w-full max-w-md gap-2">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-2.5 h-4 w-4 text-ink-muted" />
                <input
                  type="text"
                  value={discoveryQuery}
                  onChange={(e) => setDiscoveryQuery(e.target.value)}
                  placeholder="Search headphones, laptops, watches..."
                  className="w-full rounded-xl border border-line bg-canvas py-2 pl-9 pr-3 text-sm text-ink placeholder:text-ink-muted focus:border-brand focus:bg-surface focus:outline-none"
                />
              </div>
              <Button type="submit" size="sm">
                Search
              </Button>
            </form>

            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => {
                  setDiscoveryCategory('');
                  loadDiscovery(discoveryQuery.trim(), '');
                }}
                className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                  discoveryCategory === ''
                    ? 'bg-brand text-white'
                    : 'border border-line bg-canvas text-ink-secondary hover:text-ink'
                }`}
              >
                All
              </button>
              {categories.map((c) => (
                <button
                  key={c._id}
                  type="button"
                  onClick={() => {
                    setDiscoveryCategory(c._id);
                    loadDiscovery(discoveryQuery.trim(), c._id);
                  }}
                  className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                    discoveryCategory === c._id
                      ? 'bg-brand text-white'
                      : 'border border-line bg-canvas text-ink-secondary hover:text-ink'
                  }`}
                >
                  {c.name}
                </button>
              ))}
            </div>
          </div>

          {discoveryLoading ? (
            <PanelSkeleton rows={3} />
          ) : discoveryProducts.length === 0 ? (
            <div className="rounded-xl border border-dashed border-line bg-canvas p-6 text-center text-sm text-ink-secondary">
              No catalog products matched that query.{' '}
              <button
                type="button"
                onClick={() => {
                  setDiscoveryQuery('');
                  setDiscoveryCategory('');
                  loadDiscovery('', '');
                }}
                className="font-semibold text-brand hover:underline"
              >
                Reset search
              </button>
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {discoveryProducts.map((p) => (
                <Link
                  key={p._id}
                  to={`/products/${p._id}`}
                  className="group flex flex-col overflow-hidden rounded-xl border border-line bg-surface transition hover:border-brand-border hover:shadow-card-hover"
                >
                  <div className="relative h-36 bg-canvas">
                    {p.images?.[0] ? (
                      <img
                        src={p.images[0]}
                        alt={p.name}
                        loading="lazy"
                        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center text-xs font-semibold text-ink-secondary">
                        {p.brand}
                      </div>
                    )}
                    <div className="absolute left-2.5 top-2.5">
                      <DataSourceBadge source={p.dataSource} />
                    </div>
                  </div>
                  <div className="flex flex-1 flex-col p-3.5">
                    <span className="text-[11px] font-semibold uppercase tracking-wide text-brand">
                      {p.brand}
                    </span>
                    <p className="mt-1 line-clamp-2 text-sm font-semibold text-ink group-hover:text-brand">
                      {p.name}
                    </p>
                    <div className="mt-auto flex items-center justify-between pt-3">
                      <span className="text-base font-bold text-ink">
                        {formatPrice(p.currentPrice, p.currency)}
                      </span>
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-ink-secondary">
                        <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                        {p.averageRating?.toFixed(1) || '0.0'}
                      </span>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </CardBody>
      </Card>

      {/* 5. Price Intelligence Panel + 6. AI Shopping Assistant Panel */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Price Intelligence Panel */}
        <Card className="lg:col-span-7">
          <CardHeader
            icon={LineChartIcon}
            title="Price Intelligence"
            subtitle={
              priceIntel
                ? `Spotlight: ${priceIntel.name}`
                : 'Track wishlist target prices and 90-day lows.'
            }
            action={
              <Link
                to="/wishlist"
                className="text-xs font-semibold text-brand hover:underline"
              >
                Manage Targets
              </Link>
            }
          />
          <CardBody className="space-y-4">
            {priceIntel && (
              <div className="rounded-xl border border-line bg-canvas p-4">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Badge variant="brand">{priceIntel.pricePosition}</Badge>
                    <DataSourceBadge source={priceIntel.dataSource} />
                  </div>
                  <div className="flex gap-4 text-xs">
                    <span className="text-ink-secondary">
                      Low:{' '}
                      <strong className="text-success">
                        {formatPrice(priceIntel.lowestRecordedPrice, priceIntel.currency)}
                      </strong>
                    </span>
                    <span className="text-ink-secondary">
                      Avg:{' '}
                      <strong className="text-ink">
                        {formatPrice(priceIntel.averagePrice, priceIntel.currency)}
                      </strong>
                    </span>
                    <span className="text-ink-secondary">
                      High:{' '}
                      <strong className="text-rose-600">
                        {formatPrice(priceIntel.highestRecordedPrice, priceIntel.currency)}
                      </strong>
                    </span>
                  </div>
                </div>
                <div className="h-44 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={chartData}>
                      <defs>
                        <linearGradient id="tcPurplePrice" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#5925DC" stopOpacity={0.22} />
                          <stop offset="95%" stopColor="#5925DC" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E7E9F0" />
                      <XAxis dataKey="date" tick={{ fontSize: 11 }} stroke="#667085" />
                      <YAxis tick={{ fontSize: 11 }} stroke="#667085" domain={['auto', 'auto']} />
                      <Tooltip />
                      <Area
                        type="monotone"
                        dataKey="price"
                        stroke="#5925DC"
                        strokeWidth={2}
                        fill="url(#tcPurplePrice)"
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>
            )}

            <div>
              <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-ink-secondary">
                Watched Wishlist Targets
              </h3>
              {data.priceTracking.length === 0 ? (
                <div className="rounded-xl border border-dashed border-line p-4 text-xs text-ink-secondary">
                  No products saved to your wishlist yet.{' '}
                  <Link to="/products" className="font-semibold text-brand hover:underline">
                    Add products to track price drops
                  </Link>
                  .
                </div>
              ) : (
                <div className="space-y-2">
                  {data.priceTracking.slice(0, 4).map((pt) => (
                    <div
                      key={pt.wishlistId}
                      className="flex items-center justify-between gap-3 rounded-xl border border-line bg-surface px-3.5 py-2.5"
                    >
                      <div className="min-w-0">
                        <Link
                          to={`/products/${pt.product._id}`}
                          className="block truncate text-sm font-semibold text-ink hover:text-brand"
                        >
                          {pt.product.name}
                        </Link>
                        <p className="text-xs text-ink-secondary">
                          Current: {formatPrice(pt.currentPrice, pt.product.currency)} • Target:{' '}
                          {pt.targetPrice !== undefined
                            ? formatPrice(pt.targetPrice, pt.product.currency)
                            : '—'}
                        </p>
                      </div>
                      <Badge variant={pt.targetMet ? 'success' : 'neutral'}>
                        {pt.targetMet ? 'Target Met' : 'Watching'}
                      </Badge>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </CardBody>
        </Card>

        {/* AI Shopping Assistant Panel */}
        <Card className="flex flex-col lg:col-span-5">
          <CardHeader
            icon={Bot}
            title="AI Shopping Assistant"
            subtitle="Budget-aware recommendations grounded in TrustCart catalog."
            action={
              <Link
                to="/assistant"
                className="text-xs font-semibold text-brand hover:underline"
              >
                Open Chat
              </Link>
            }
          />
          <CardBody className="flex flex-1 flex-col justify-between space-y-4">
            <div className="space-y-3">
              <div className="rounded-xl border border-brand-border bg-brand-soft/60 p-4">
                <p className="text-xs font-semibold text-brand">
                  {providers?.geminiConfigured ? 'Gemini AI Active' : 'Catalog Heuristic Mode'}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-ink-secondary">
                  Ask for budget-capped picks, product alternatives, or specification tradeoffs across
                  categories.
                </p>
                <Button to="/assistant" size="sm" className="mt-3 w-full">
                  <Sparkles className="h-3.5 w-3.5" />
                  Start New Consultation
                </Button>
              </div>

              <div>
                <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-ink-secondary">
                  Recent Consultations ({stats.assistantSessionsCount})
                </h3>
                {data.recentChats?.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-line p-4 text-xs text-ink-secondary">
                    No consultations yet. Start a chat to receive personalized catalog picks.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {data.recentChats.map((chat) => (
                      <Link
                        key={chat._id}
                        to="/assistant"
                        className="flex items-center justify-between gap-2 rounded-xl border border-line px-3.5 py-2.5 transition hover:border-brand-border hover:bg-canvas"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-xs font-semibold text-ink">{chat.title}</p>
                          <p className="text-[11px] text-ink-secondary">
                            {chat.messageCount} messages
                            {chat.budgetMax ? ` • Max ${formatPrice(chat.budgetMax, 'INR')}` : ''}
                          </p>
                        </div>
                        <ArrowRight className="h-3.5 w-3.5 shrink-0 text-ink-muted" />
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Recent Activity compact feed */}
            <div className="border-t border-line pt-4">
              <div className="mb-2 flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-ink-secondary">
                  <Activity className="h-3.5 w-3.5 text-brand" />
                  Recent Activity
                </span>
                <Link to="/notifications" className="text-[11px] font-semibold text-brand hover:underline">
                  View all
                </Link>
              </div>
              {data.recentActivity?.length > 0 ? (
                <div className="space-y-1.5">
                  {data.recentActivity.slice(0, 3).map((act) => (
                    <Link
                      key={act.id}
                      to={act.link}
                      className="block rounded-lg px-2 py-1.5 text-xs transition hover:bg-canvas"
                    >
                      <p className="truncate font-medium text-ink">{act.title}</p>
                      <p className="truncate text-[11px] text-ink-secondary">{act.subtitle}</p>
                    </Link>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-ink-secondary">No activity recorded yet.</p>
              )}
            </div>
          </CardBody>
        </Card>
      </div>

      {/* 7. AI Review Analyzer Panel + Recent Comparisons */}
      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <CardHeader
            icon={ShieldAlert}
            title="AI Review Analyzer"
            subtitle="Saved sentiment breakdowns, complaints, and suspicious pattern verdicts."
            action={
              <Link
                to="/products"
                className="text-xs font-semibold text-brand hover:underline"
              >
                Analyze Product
              </Link>
            }
          />
          <CardBody>
            {data.aiAnalysisHistory.length === 0 ? (
              <div className="rounded-xl border border-dashed border-line p-6 text-center">
                <p className="text-sm font-medium text-ink">No review analyses saved yet</p>
                <p className="mt-1 text-xs text-ink-secondary">
                  Open any product in the catalog and click &ldquo;Run AI Review Analyzer&rdquo; to
                  store reports here.
                </p>
                <Button to="/products" size="sm" variant="soft" className="mt-4">
                  Browse Catalog
                </Button>
              </div>
            ) : (
              <div className="space-y-3">
                {data.aiAnalysisHistory.slice(0, 5).map((a) => {
                  const score = a.sentiment?.score ?? 0;
                  const verdict = a.buyingVerdict?.verdict || 'Reviewed';
                  const verdictVariant =
                    verdict === 'Strong Buy' || verdict === 'Recommended'
                      ? 'success'
                      : verdict === 'Caution Advised'
                      ? 'warning'
                      : 'brand';
                  return (
                    <Link
                      key={a._id}
                      to={`/products/${a.product?._id}`}
                      className="block rounded-xl border border-line p-3.5 transition hover:border-brand-border hover:bg-canvas"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="text-sm font-semibold text-ink">
                          {a.product?.name || 'Product'}
                        </p>
                        <Badge variant={verdictVariant}>{verdict}</Badge>
                      </div>
                      <div className="mt-2 flex items-center gap-3">
                        <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100">
                          <div
                            style={{ width: `${Math.min(100, Math.max(0, score))}%` }}
                            className="h-full rounded-full bg-brand"
                          />
                        </div>
                        <span className="text-xs font-semibold text-ink-secondary">
                          {score}/100 ({a.sentiment?.label || 'mixed'})
                        </span>
                      </div>
                    </Link>
                  );
                })}
              </div>
            )}
          </CardBody>
        </Card>

        <Card className="lg:col-span-5">
          <CardHeader
            icon={GitCompare}
            title="Recent Comparisons"
            subtitle="Personalized AI winner reports saved from your comparisons."
            action={
              <Link
                to="/compare"
                className="text-xs font-semibold text-brand hover:underline"
              >
                Compare Studio
              </Link>
            }
          />
          <CardBody>
            {data.recentComparisons.length === 0 ? (
              <div className="rounded-xl border border-dashed border-line p-6 text-center">
                <p className="text-sm font-medium text-ink">No comparisons saved yet</p>
                <p className="mt-1 text-xs text-ink-secondary">
                  Compare 2–4 products side by side to get a personalized AI winner.
                </p>
                <Button to="/compare" size="sm" variant="soft" className="mt-4">
                  Open Compare Studio
                </Button>
              </div>
            ) : (
              <div className="space-y-3">
                {data.recentComparisons.slice(0, 5).map((c) => (
                  <Link
                    key={c._id}
                    to="/compare"
                    className="block rounded-xl border border-line p-3.5 transition hover:border-brand-border hover:bg-canvas"
                  >
                    <p className="line-clamp-2 text-xs font-semibold text-ink">
                      {c.products?.map((p) => p.name).join(' vs ')}
                    </p>
                    <p className="mt-1.5 text-xs text-success">
                      Winner: <strong>{c.aiReport?.winnerName || 'Report ready'}</strong>
                    </p>
                  </Link>
                ))}
              </div>
            )}
          </CardBody>
        </Card>
      </div>
    </div>
  );
}
