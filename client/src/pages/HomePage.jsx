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

const FEATURES = [
  {
    icon: ShieldAlert,
    title: 'AI Review Analyzer',
    desc: 'Synthesizes customer sentiment, extracts real pros & cons, and flags statistical review anomalies.',
    to: '/products',
  },
  {
    icon: LineChart,
    title: 'Price Intelligence',
    desc: 'Interactive price history charts, all-time low/high tracking, seller comparison, and target drop alerts.',
    to: '/products',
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
    <div>
      {/* Hero */}
      <section className="relative overflow-hidden bg-navy-900 text-white">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
          <div className="grid items-center gap-12 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3.5 py-1 text-xs font-semibold text-slate-200">
                <Sparkles className="h-3.5 w-3.5 text-emerald-400" />
                Gemini-Powered Shopping Intelligence SaaS
              </div>
              <h1 className="mt-5 text-4xl font-extrabold tracking-tight text-white sm:text-5xl">
                Buy with evidence, not marketing hype.
              </h1>
              <p className="mt-4 max-w-2xl text-base leading-relaxed text-slate-300 sm:text-lg">
                TrustCart analyzes customer reviews for hidden complaints and suspicious patterns,
                tracks historical price lows, compares up to 4 products side by side, and guides your
                budget with an AI Shopping Assistant.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Link
                  to="/products"
                  className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-bold text-navy-900 shadow-lg transition hover:bg-slate-100"
                >
                  Explore Catalog
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  to="/assistant"
                  className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-5 py-3 text-sm font-semibold text-white transition hover:bg-white/20"
                >
                  <Bot className="h-4 w-4" />
                  Ask AI Assistant
                </Link>
                <Link
                  to="/compare"
                  className="inline-flex items-center gap-2 rounded-xl border border-white/15 px-5 py-3 text-sm font-semibold text-slate-200 transition hover:bg-white/10"
                >
                  Compare Products
                </Link>
              </div>
            </div>

            <div className="lg:col-span-5">
              <div className="rounded-2xl border border-white/15 bg-navy-800/80 p-6 shadow-2xl backdrop-blur">
                <div className="flex items-center justify-between border-b border-white/10 pb-3">
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                    Intelligence Snapshot
                  </span>
                  <span className="rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-xs font-semibold text-emerald-300">
                    Live Platform
                  </span>
                </div>
                <div className="mt-4 grid grid-cols-2 gap-3">
                  <div className="rounded-xl bg-white/5 p-3.5">
                    <p className="text-xs text-slate-400">Review Signals</p>
                    <p className="mt-1 text-xl font-bold text-white">Sentiment + Risk</p>
                  </div>
                  <div className="rounded-xl bg-white/5 p-3.5">
                    <p className="text-xs text-slate-400">Price Tracking</p>
                    <p className="mt-1 text-xl font-bold text-emerald-400">Target Alerts</p>
                  </div>
                  <div className="rounded-xl bg-white/5 p-3.5">
                    <p className="text-xs text-slate-400">Comparison Engine</p>
                    <p className="mt-1 text-xl font-bold text-white">2–4 Products</p>
                  </div>
                  <div className="rounded-xl bg-white/5 p-3.5">
                    <p className="text-xs text-slate-400">AI Assistant</p>
                    <p className="mt-1 text-xl font-bold text-amber-300">Budget Aware</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Capabilities */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {FEATURES.map((f) => {
            const Icon = f.icon;
            return (
              <Link
                key={f.title}
                to={f.to}
                className="group rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:border-navy-700/30 hover:shadow-md"
              >
                <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-navy-900 text-white">
                  <Icon className="h-5 w-5" />
                </div>
                <h2 className="text-base font-bold text-navy-900 group-hover:text-navy-700">
                  {f.title}
                </h2>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{f.desc}</p>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Top Rated Featured Products */}
      <section className="mx-auto max-w-7xl px-4 pb-16 sm:px-6 lg:px-8">
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold text-navy-900">Top-Rated Intelligence Picks</h2>
            <p className="text-sm text-slate-500">
              Click any product to run the AI Review Analyzer and inspect historical pricing.
            </p>
          </div>
          <Link
            to="/products"
            className="inline-flex items-center gap-1 text-sm font-semibold text-navy-800 hover:underline"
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
