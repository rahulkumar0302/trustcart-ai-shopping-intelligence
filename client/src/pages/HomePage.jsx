import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import {
  ArrowRight,
  Bot,
  GitCompare,
  LineChart,
  ShieldAlert,
  Sparkles,
} from 'lucide-react';
import { fetchProducts } from '../store/slices/productsSlice';
import ProductCard from '../components/products/ProductCard';
import { ProductCardSkeleton } from '../components/common/Skeletons';
import { Card, CardBody } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';

const FEATURES = [
  {
    icon: ShieldAlert,
    title: 'AI Review Analyzer',
    desc: 'Synthesizes customer sentiment, extracts real pros & cons, and flags statistical review anomalies.',
    to: '/review-analyzer',
  },
  {
    icon: LineChart,
    title: 'Price Intelligence',
    desc: 'Interactive price history charts, all-time low/high tracking, seller comparison, and target drop alerts.',
    to: '/price-intelligence',
  },
  {
    icon: GitCompare,
    title: 'Smart Comparison',
    desc: 'Compare 2–4 products side-by-side with AI comparison reports and personalized winners.',
    to: '/compare',
  },
  {
    icon: Bot,
    title: 'AI Shopping Assistant',
    desc: 'Natural language search grounded in our verified catalog with budget filters and alternatives.',
    to: '/assistant',
  },
];

export default function HomePage() {
  const dispatch = useDispatch();
  const { items, loading } = useSelector((state) => state.products);

  useEffect(() => {
    dispatch(fetchProducts({ sort: 'rating_desc', limit: 4 }));
  }, [dispatch]);

  return (
    <div className="space-y-10 pb-12">
      {/* Hero */}
      <section className="border-b border-line bg-surface">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
          <div className="grid items-center gap-10 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <Badge variant="brand">
                <Sparkles className="mr-1.5 h-3.5 w-3.5" />
                Gemini-Powered Shopping Intelligence SaaS
              </Badge>
              <h1 className="mt-4 text-3xl font-bold tracking-tight text-ink sm:text-5xl">
                Buy with evidence, not marketing hype.
              </h1>
              <p className="mt-4 max-w-2xl text-base leading-relaxed text-ink-secondary sm:text-lg">
                TrustCart analyzes customer reviews for hidden complaints and suspicious patterns,
                tracks historical price lows, compares up to 4 products side by side, and guides your
                budget with an AI Shopping Assistant.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Button to="/products" variant="primary">
                  Explore Catalog
                  <ArrowRight className="h-4 w-4" />
                </Button>
                <Button to="/assistant" variant="soft">
                  <Bot className="h-4 w-4" />
                  Ask AI Assistant
                </Button>
                <Button to="/compare" variant="secondary">
                  Compare Products
                </Button>
              </div>
            </div>

            <div className="lg:col-span-5">
              <Card className="border-brand-border bg-brand-soft/40">
                <CardBody className="p-6">
                  <div className="flex items-center justify-between border-b border-brand-border/60 pb-3">
                    <span className="text-xs font-bold uppercase tracking-wider text-brand">
                      Intelligence Snapshot
                    </span>
                    <Badge variant="success">Live Platform</Badge>
                  </div>
                  <div className="mt-4 grid grid-cols-2 gap-3">
                    <div className="rounded-xl border border-line bg-surface p-3.5">
                      <p className="text-xs text-ink-secondary">Review Signals</p>
                      <p className="mt-1 text-base font-bold text-ink">Sentiment + Risk</p>
                    </div>
                    <div className="rounded-xl border border-line bg-surface p-3.5">
                      <p className="text-xs text-ink-secondary">Price Tracking</p>
                      <p className="mt-1 text-base font-bold text-success">Target Alerts</p>
                    </div>
                    <div className="rounded-xl border border-line bg-surface p-3.5">
                      <p className="text-xs text-ink-secondary">Comparison Engine</p>
                      <p className="mt-1 text-base font-bold text-ink">2–4 Products</p>
                    </div>
                    <div className="rounded-xl border border-line bg-surface p-3.5">
                      <p className="text-xs text-ink-secondary">AI Assistant</p>
                      <p className="mt-1 text-base font-bold text-brand">Budget Aware</p>
                    </div>
                  </div>
                </CardBody>
              </Card>
            </div>
          </div>
        </div>
      </section>

      {/* Capabilities */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {FEATURES.map((f) => {
            const Icon = f.icon;
            return (
              <Link
                key={f.title}
                to={f.to}
                className="group rounded-2xl border border-line bg-surface p-6 shadow-card transition hover:-translate-y-0.5 hover:border-brand-border hover:shadow-card-hover"
              >
                <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-brand-soft text-brand">
                  <Icon className="h-5 w-5" />
                </div>
                <h2 className="text-base font-bold text-ink transition group-hover:text-brand">
                  {f.title}
                </h2>
                <p className="mt-1.5 text-sm leading-relaxed text-ink-secondary">{f.desc}</p>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Top Rated Featured Products */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-ink">
              Top-Rated Intelligence Picks
            </h2>
            <p className="text-sm text-ink-secondary">
              Click any product to run the AI Review Analyzer and inspect historical pricing.
            </p>
          </div>
          <Link
            to="/products"
            className="inline-flex items-center gap-1 text-sm font-semibold text-brand hover:underline"
          >
            View all products <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {loading
            ? Array.from({ length: 4 }).map((_, idx) => <ProductCardSkeleton key={idx} />)
            : items.slice(0, 4).map((product) => <ProductCard key={product._id} product={product} />)}
        </div>
      </section>
    </div>
  );
}
