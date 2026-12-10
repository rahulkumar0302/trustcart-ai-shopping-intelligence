import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { Bot, DollarSign, MessageSquarePlus, Send, Sparkles, Star, Trash2 } from 'lucide-react';
import { api } from '../services/api';
import { addToast } from '../store/slices/uiSlice';
import { formatPrice } from '../utils/formatPrice';

const SAMPLE_PROMPTS = [
  'Best noise-canceling headphones under $350 for long flights',
  'Recommend a lightweight laptop under $1,000 for students and coding',
  'Compare fitness smartwatches with long battery life',
];

export default function AssistantPage() {
  const dispatch = useDispatch();
  const [sessions, setSessions] = useState([]);
  const [activeSession, setActiveSession] = useState(null);
  const [message, setMessage] = useState('');
  const [budgetMax, setBudgetMax] = useState('');
  const [sending, setSending] = useState(false);
  const [loadingSessions, setLoadingSessions] = useState(true);

  const loadSessions = async () => {
    setLoadingSessions(true);
    try {
      const res = await api.get('/ai/assistant/sessions');
      setSessions(res.data.data.sessions || []);
    } catch {
      // handled gracefully
    } finally {
      setLoadingSessions(false);
    }
  };

  useEffect(() => {
    loadSessions();
  }, []);

  const openSession = async (id) => {
    try {
      const res = await api.get(`/ai/assistant/sessions/${id}`);
      const sess = res.data.data.session;
      setActiveSession(sess);
      setBudgetMax(sess.budgetMax ? String(sess.budgetMax) : '');
    } catch (err) {
      dispatch(addToast({ type: 'error', title: 'Could not open session', message: err.message }));
    }
  };

  const deleteSession = async (id) => {
    try {
      await api.delete(`/ai/assistant/sessions/${id}`);
      setSessions((prev) => prev.filter((s) => s._id !== id));
      if (activeSession?._id === id) setActiveSession(null);
    } catch (err) {
      dispatch(addToast({ type: 'error', title: 'Delete failed', message: err.message }));
    }
  };

  const handleSend = async (e, overridePrompt) => {
    e?.preventDefault();
    const text = (overridePrompt || message).trim();
    if (!text) return;

    setSending(true);
    if (!overridePrompt) setMessage('');

    try {
      const res = await api.post('/ai/assistant/chat', {
        sessionId: activeSession?._id,
        message: text,
        ...(budgetMax ? { budgetMax: Number(budgetMax) } : {}),
      });
      const updated = res.data.data.session;
      setActiveSession(updated);
      loadSessions();
    } catch (err) {
      dispatch(addToast({ type: 'error', title: 'Assistant error', message: err.message }));
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Sidebar: Conversation History */}
        <aside className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm lg:col-span-3">
          <button
            type="button"
            onClick={() => {
              setActiveSession(null);
              setBudgetMax('');
            }}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-navy-900 py-2.5 text-sm font-semibold text-white hover:bg-navy-800"
          >
            <MessageSquarePlus className="h-4 w-4" />
            New Consultation
          </button>

          <h2 className="mt-5 text-xs font-bold uppercase tracking-wider text-slate-500">
            Conversation History
          </h2>

          <div className="mt-2 space-y-1.5">
            {loadingSessions ? (
              <p className="text-xs text-slate-400">Loading history...</p>
            ) : sessions.length === 0 ? (
              <p className="text-xs text-slate-400">No saved chats yet.</p>
            ) : (
              sessions.map((s) => (
                <div
                  key={s._id}
                  className={`group flex items-center justify-between rounded-xl px-3 py-2 text-xs transition ${
                    activeSession?._id === s._id
                      ? 'bg-navy-900 text-white'
                      : 'text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => openSession(s._id)}
                    className="min-w-0 flex-1 truncate text-left font-medium"
                  >
                    {s.title}
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteSession(s._id)}
                    className="ml-2 opacity-60 hover:text-rose-500 hover:opacity-100"
                    title="Delete chat"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))
            )}
          </div>
        </aside>

        {/* Main Chat Area */}
        <section className="flex h-[75vh] flex-col rounded-2xl border border-slate-200 bg-white shadow-sm lg:col-span-9">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-4">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-navy-900 text-white">
                <Bot className="h-5 w-5 text-emerald-400" />
              </div>
              <div>
                <h1 className="text-base font-bold text-navy-900">TrustCart AI Shopping Assistant</h1>
                <p className="text-xs text-slate-500">
                  Catalog-grounded recommendations, budget filtering, and product alternatives.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <DollarSign className="h-4 w-4 text-slate-400" />
              <input
                type="number"
                min="0"
                value={budgetMax}
                onChange={(e) => setBudgetMax(e.target.value)}
                placeholder="Max budget ($)"
                className="w-36 rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs focus:border-navy-700 focus:outline-none"
              />
            </div>
          </div>

          {/* Messages */}
          <div className="flex-1 space-y-4 overflow-y-auto p-5">
            {!activeSession || activeSession.messages?.length === 0 ? (
              <div className="flex h-full flex-col items-center justify-center text-center">
                <Sparkles className="mb-3 h-10 w-10 text-navy-800" />
                <h2 className="text-lg font-bold text-navy-900">Ask anything about what to buy</h2>
                <p className="mt-1 max-w-md text-sm text-slate-500">
                  Set an optional budget cap above or pick a starter question below.
                </p>
                <div className="mt-5 flex flex-wrap justify-center gap-2">
                  {SAMPLE_PROMPTS.map((sp) => (
                    <button
                      key={sp}
                      type="button"
                      onClick={() => handleSend(null, sp)}
                      className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-medium text-navy-900 hover:border-navy-700 hover:bg-white"
                    >
                      {sp}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              activeSession.messages.map((m, idx) => (
                <div
                  key={idx}
                  className={`flex flex-col ${m.role === 'user' ? 'items-end' : 'items-start'}`}
                >
                  <div
                    className={`max-w-2xl rounded-2xl px-4 py-3 text-sm ${
                      m.role === 'user'
                        ? 'bg-navy-900 text-white'
                        : 'border border-slate-200 bg-slate-50 text-slate-800'
                    }`}
                  >
                    <p className="whitespace-pre-wrap leading-relaxed">{m.content}</p>
                    {m.providerMode && (
                      <span className="mt-2 inline-block text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                        {m.providerMode === 'gemini' ? 'Gemini AI' : 'Catalog Heuristic'}
                      </span>
                    )}
                  </div>

                  {m.recommendedProducts?.length > 0 && (
                    <div className="mt-2 grid w-full max-w-2xl gap-2 sm:grid-cols-3">
                      {m.recommendedProducts.map((rp) => (
                        <Link
                          key={rp.productId}
                          to={`/products/${rp.productId}`}
                          className="rounded-xl border border-slate-200 bg-white p-3 shadow-sm transition hover:border-navy-700"
                        >
                          <p className="line-clamp-2 text-xs font-bold text-navy-900">{rp.name}</p>
                          <div className="mt-1 flex items-center justify-between text-xs">
                            <span className="font-bold text-emerald-700">
                              {formatPrice(rp.price, rp.currency || 'USD')}
                            </span>
                            <span className="inline-flex items-center gap-0.5 text-amber-600">
                              <Star className="h-3 w-3 fill-current" />
                              {rp.rating?.toFixed(1)}
                            </span>
                          </div>
                          <p className="mt-1 line-clamp-2 text-[11px] text-slate-500">{rp.reason}</p>
                        </Link>
                      ))}
                    </div>
                  )}

                  {m.alternatives?.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-2">
                      {m.alternatives.map((alt) => (
                        <Link
                          key={alt.productId}
                          to={`/products/${alt.productId}`}
                          className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] text-slate-700 hover:border-navy-700"
                        >
                          Alternative: <strong>{alt.name}</strong> ({formatPrice(alt.price, alt.currency || 'USD')}) — {alt.tradeoff}
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              ))
            )}
            {sending && (
              <div className="text-xs font-medium text-slate-400">
                TrustCart Assistant is analyzing catalog options...
              </div>
            )}
          </div>

          {/* Input Bar */}
          <form onSubmit={handleSend} className="flex gap-2 border-t border-slate-200 p-4">
            <input
              type="text"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Ask for recommendations, alternatives, or budget advice..."
              className="flex-1 rounded-xl border border-slate-300 px-4 py-2.5 text-sm focus:border-navy-700 focus:outline-none"
            />
            <button
              type="submit"
              disabled={sending || !message.trim()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-navy-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-navy-800 disabled:opacity-50"
            >
              <Send className="h-4 w-4" />
              Send
            </button>
          </form>
        </section>
      </div>
    </div>
  );
}
