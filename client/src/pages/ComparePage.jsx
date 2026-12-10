import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { Award, Check, GitCompare, Plus, Sparkles, Star, Trash2 } from 'lucide-react';
import { api } from '../services/api';
import {
  clearCompare,
  removeCompareProduct,
  toggleCompareProduct,
} from '../store/slices/compareSlice';
import { addToast } from '../store/slices/uiSlice';
import { EmptyState } from '../components/common/StateBlocks';
import { formatPrice } from '../utils/formatPrice';

const PRIORITY_CHOICES = ['value', 'price', 'rating', 'battery', 'performance', 'portability'];

export default function ComparePage() {
  const dispatch = useDispatch();
  const compareItems = useSelector((state) => state.compare.items);
  const user = useSelector((state) => state.auth.user);

  const [catalog, setCatalog] = useState([]);
  const [selectedToAdd, setSelectedToAdd] = useState('');
  const [priorities, setPriorities] = useState(
    user?.preferences?.priorities || ['value', 'rating', 'price']
  );
  const [reportData, setReportData] = useState(null);
  const [loadingReport, setLoadingReport] = useState(false);

  useEffect(() => {
    api
      .get('/products', { params: { limit: 30 } })
      .then((res) => setCatalog(res.data.data.products || []))
      .catch((err) =>
        dispatch(addToast({ type: 'error', title: 'Catalog load failed', message: err.message }))
      );
  }, [dispatch]);

  const togglePriority = (p) => {
    if (priorities.includes(p)) {
      if (priorities.length === 1) return;
      setPriorities(priorities.filter((x) => x !== p));
    } else if (priorities.length < 5) {
      setPriorities([...priorities, p]);
    }
  };

  const handleAddProduct = () => {
    if (!selectedToAdd) return;
    const prod = catalog.find((p) => p._id === selectedToAdd);
    if (!prod) return;
    if (compareItems.some((c) => c._id === prod._id)) return;
    if (compareItems.length >= 4) {
      dispatch(addToast({ type: 'warning', title: 'Maximum 4 products can be compared' }));
      return;
    }
    dispatch(toggleCompareProduct(prod));
    setReportData(null);
    setSelectedToAdd('');
  };

  const handleRunComparison = async () => {
    if (compareItems.length < 2) {
      dispatch(addToast({ type: 'warning', title: 'Select at least 2 products to compare' }));
      return;
    }
    setLoadingReport(true);
    try {
      const res = await api.post('/ai/compare', {
        productIds: compareItems.map((c) => c._id),
        priorities,
      });
      setReportData(res.data.data);
      dispatch(addToast({ type: 'success', title: 'AI comparison report generated' }));
    } catch (err) {
      dispatch(addToast({ type: 'error', title: 'Comparison failed', message: err.message }));
    } finally {
      setLoadingReport(false);
    }
  };

  const comparedProducts = reportData?.products || compareItems;
  const specKeys = reportData?.specificationKeys || [];

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-navy-900">Product Comparison Studio</h1>
          <p className="mt-1 text-sm text-slate-600">
            Compare 2 to 4 products side by side across price, specifications, ratings, and AI-personalized priorities.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={selectedToAdd}
            onChange={(e) => setSelectedToAdd(e.target.value)}
            className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm focus:border-navy-700 focus:outline-none"
          >
            <option value="">+ Add product to compare...</option>
            {catalog
              .filter((p) => !compareItems.some((c) => c._id === p._id))
              .map((p) => (
                <option key={p._id} value={p._id}>
                  {p.name} ({formatPrice(p.currentPrice, p.currency)})
                </option>
              ))}
          </select>
          <button
            type="button"
            onClick={handleAddProduct}
            disabled={!selectedToAdd}
            className="inline-flex items-center gap-1.5 rounded-xl bg-navy-900 px-3.5 py-2 text-sm font-semibold text-white hover:bg-navy-800 disabled:opacity-40"
          >
            <Plus className="h-4 w-4" />
            Add
          </button>
          {compareItems.length > 0 && (
            <button
              type="button"
              onClick={() => {
                dispatch(clearCompare());
                setReportData(null);
              }}
              className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50"
            >
              Clear All
            </button>
          )}
        </div>
      </div>

      {/* Priority selector + Run Button */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-bold uppercase tracking-wide text-slate-600">
            Your Priorities:
          </span>
          {PRIORITY_CHOICES.map((p) => {
            const active = priorities.includes(p);
            return (
              <button
                key={p}
                type="button"
                onClick={() => togglePriority(p)}
                className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold capitalize transition ${
                  active ? 'bg-navy-900 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {active && <Check className="h-3 w-3" />}
                {p}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={handleRunComparison}
          disabled={loadingReport || compareItems.length < 2}
          className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-bold text-white shadow hover:bg-emerald-700 disabled:opacity-50"
        >
          <Sparkles className="h-4 w-4" />
          {loadingReport ? 'Generating Report...' : 'Generate AI Comparison Report'}
        </button>
      </div>

      {compareItems.length === 0 ? (
        <EmptyState
          icon={GitCompare}
          title="No products selected for comparison"
          description="Use the dropdown above or click the compare button on any product card to compare 2–4 items."
          action={
            <Link
              to="/products"
              className="inline-flex items-center gap-2 rounded-xl bg-navy-900 px-4 py-2 text-sm font-semibold text-white"
            >
              Browse Catalog
            </Link>
          }
        />
      ) : (
        <>
          {/* AI Winner & Report */}
          {reportData?.aiReport && (
            <div className="space-y-4 rounded-2xl border border-navy-800 bg-navy-900 p-6 text-white shadow-lg">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Award className="h-6 w-6 text-emerald-400" />
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                      Personalized Winner ({priorities.join(', ')})
                    </p>
                    <h2 className="text-xl font-extrabold text-white">
                      {reportData.aiReport.winnerName}
                    </h2>
                  </div>
                </div>
                <span className="rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-slate-200">
                  {reportData.providerMode === 'gemini' ? 'Gemini AI' : 'Heuristic Fallback'}
                </span>
              </div>

              <p className="text-sm text-slate-200">{reportData.aiReport.executiveSummary}</p>
              <p className="rounded-xl bg-white/10 p-3 text-sm text-emerald-200">
                {reportData.aiReport.personalizedReasoning}
              </p>

              {reportData.aiReport.categoryWinners?.length > 0 && (
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {reportData.aiReport.categoryWinners.map((cw, idx) => (
                    <div key={idx} className="rounded-xl bg-white/5 p-3">
                      <p className="text-[11px] font-bold uppercase text-amber-300">{cw.category}</p>
                      <p className="text-sm font-bold text-white">{cw.productName}</p>
                      <p className="mt-1 text-xs text-slate-300">{cw.reason}</p>
                    </div>
                  ))}
                </div>
              )}

              {reportData.aiReport.productBreakdown?.length > 0 && (
                <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-4">
                  {reportData.aiReport.productBreakdown.map((pb) => (
                    <div key={pb.productId} className="rounded-xl bg-white p-4 text-slate-900">
                      <h3 className="text-sm font-bold text-navy-900">{pb.name}</h3>
                      <p className="mt-1 text-[11px] font-semibold text-emerald-700">
                        Best for: {pb.bestFor}
                      </p>
                      <p className="mt-2 text-[11px] font-bold uppercase text-slate-500">Pros</p>
                      <ul className="list-disc pl-4 text-xs text-slate-700">
                        {pb.pros?.map((p, i) => (
                          <li key={i}>{p}</li>
                        ))}
                      </ul>
                      <p className="mt-2 text-[11px] font-bold uppercase text-slate-500">Cons</p>
                      <ul className="list-disc pl-4 text-xs text-slate-700">
                        {pb.cons?.map((c, i) => (
                          <li key={i}>{c}</li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Side-by-Side Comparison Matrix */}
          <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
            <table className="w-full min-w-[680px] text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50">
                <tr>
                  <th className="w-44 p-4 text-xs font-bold uppercase tracking-wide text-slate-500">
                    Attribute
                  </th>
                  {comparedProducts.map((p) => (
                    <th key={p._id} className="p-4 align-top">
                      <div className="flex items-start justify-between gap-2">
                        <Link to={`/products/${p._id}`} className="font-bold text-navy-900 hover:underline">
                          {p.name}
                        </Link>
                        <button
                          type="button"
                          onClick={() => {
                            dispatch(removeCompareProduct(p._id));
                            setReportData(null);
                          }}
                          className="rounded p-1 text-slate-400 hover:bg-slate-200 hover:text-rose-600"
                          title="Remove from comparison"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      <span className="mt-1 inline-block text-xs font-medium text-slate-500">
                        {p.brand} • {p.categoryName}
                      </span>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                <tr>
                  <td className="p-4 font-semibold text-slate-600">Current Price</td>
                  {comparedProducts.map((p) => (
                    <td key={p._id} className="p-4 text-lg font-extrabold text-navy-900">
                      {formatPrice(p.currentPrice, p.currency)}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="p-4 font-semibold text-slate-600">Rating</td>
                  {comparedProducts.map((p) => (
                    <td key={p._id} className="p-4">
                      <span className="inline-flex items-center gap-1 font-bold text-amber-700">
                        <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
                        {p.averageRating?.toFixed(1) || '0.0'}
                      </span>
                    </td>
                  ))}
                </tr>
                {specKeys.map((key) => (
                  <tr key={key}>
                    <td className="p-4 font-medium text-slate-600">{key}</td>
                    {comparedProducts.map((p) => (
                      <td key={p._id} className="p-4 text-xs text-slate-800">
                        {p.specifications?.[key] || '—'}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
