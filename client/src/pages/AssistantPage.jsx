import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import {
  ArrowRight,
  Bot,
  Clock,
  History,
  IndianRupee,
  MessageSquarePlus,
  Send,
  ShoppingBag,
  Sparkles,
  Star,
  Tag,
  Trash2,
  User as UserIcon,
} from 'lucide-react';
import { api } from '../services/api';
import { addToast } from '../store/slices/uiSlice';
import { PanelSkeleton } from '../components/common/Skeletons';
import { ErrorState } from '../components/common/StateBlocks';
import { Card, CardBody } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { formatPrice } from '../utils/formatPrice';

const SAMPLE_PROMPTS = [
  'Best noise-canceling headphones under ₹30,000 for long flights',
  'Recommend a lightweight laptop under ₹75,000 for students and coding',
  'Compare 5G mobiles under ₹30,000 with AMOLED display',
  'Top running shoes and sports gear under ₹5,000',
];

const BUDGET_PRESETS = [
  { label: 'Under ₹5,000', value: '5000' },
  { label: 'Under ₹15,000', value: '15000' },
  { label: 'Under ₹50,000', value: '50000' },
  { label: 'Under ₹1,00,000', value: '100000' },
];

export default function AssistantPage() {
  const dispatch = useDispatch();
  const user = useSelector((state) => state.auth.user);
  const providers = useSelector((state) => state.auth.providers);

  const [sessions, setSessions] = useState([]);
  const [activeSession, setActiveSession] = useState(null);
  const [catalog, setCatalog] = useState([]);

  const [message, setMessage] = useState('');
  const [budgetMax, setBudgetMax] = useState('');
  const [preferredCategory, setPreferredCategory] = useState('');
  const [sending, setSending] = useState(false);
  const [loadingSessions, setLoadingSessions] = useState(true);
  const [sessionError, setSessionError] = useState('');
  const [showMobileHistory, setShowMobileHistory] = useState(false);

  const messagesEndRef = useRef(null);

  const loadSessions = useCallback(async () => {
    setLoadingSessions(true);
    setSessionError('');
    try {
      const res = await api.get('/ai/assistant/sessions');
      setSessions(res.data.data.sessions || []);
    } catch (err) {
      setSessionError(err.message || 'Unable to load conversation history');
    } finally {
      setLoadingSessions(false);
    }
  }, []);

  useEffect(() => {
    loadSessions();
    api
      .get('/products', { params: { limit: 40 } })
      .then((res) => setCatalog(res.data.data.products || []))
      .catch(() => {
        // Catalog enrichment is best-effort; assistant replies remain functional
      });
  }, [loadSessions]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [activeSession?.messages?.length, sending]);

  const catalogById = useMemo(
    () => new Map(catalog.map((p) => [String(p._id), p])),
    [catalog]
  );

  const categoryOptions = useMemo(() => {
    const names = new Set(catalog.map((p) => p.categoryName).filter(Boolean));
    return Array.from(names).sort();
  }, [catalog]);

  const latestProviderMode = useMemo(() => {
    const msgs = activeSession?.messages || [];
    for (let i = msgs.length - 1; i >= 0; i -= 1) {
      if (msgs[i].providerMode) return msgs[i].providerMode;
    }
    return providers?.geminiConfigured ? 'gemini' : 'heuristic';
  }, [activeSession, providers]);

  const startNewConsultation = () => {
    setActiveSession(null);
    setBudgetMax('');
    setPreferredCategory('');
    setShowMobileHistory(false);
  };

  const openSession = async (id) => {
    try {
      const res = await api.get(`/ai/assistant/sessions/${id}`);
      const sess = res.data.data.session;
      setActiveSession(sess);
      setBudgetMax(sess.budgetMax ? String(sess.budgetMax) : '');
      setPreferredCategory(sess.preferredCategory || '');
      setShowMobileHistory(false);
    } catch (err) {
      dispatch(addToast({ type: 'error', title: 'Could not open session', message: err.message }));
    }
  };

  const deleteSession = async (id) => {
    try {
      await api.delete(`/ai/assistant/sessions/${id}`);
      setSessions((prev) => prev.filter((s) => s._id !== id));
      if (activeSession?._id === id) {
        setActiveSession(null);
      }
      dispatch(addToast({ type: 'info', title: 'Conversation deleted' }));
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
        ...(preferredCategory ? { preferredCategory } : {}),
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

  const handleBudgetPreset = (presetValue) => {
    setBudgetMax(presetValue);
    if (!activeSession && presetValue) {
      const catText = preferredCategory ? ` in ${preferredCategory}` : '';
      handleSend(
        null,
        `Recommend the best TrustCart products${catText} under ${formatPrice(Number(presetValue), 'INR')}`
      );
    }
  };

  const renderHistoryList = () => (
    <div className="space-y-2">
      {loadingSessions ? (
        <PanelSkeleton rows={3} />
      ) : sessionError ? (
        <ErrorState title="History unavailable" message={sessionError} onRetry={loadSessions} />
      ) : sessions.length === 0 ? (
        <div className="rounded-xl border border-dashed border-line bg-canvas p-4 text-center">
          <p className="text-xs font-medium text-ink-secondary">No saved conversations yet.</p>
          <p className="mt-1 text-[11px] text-ink-muted">
            Ask a shopping question to start your first thread.
          </p>
        </div>
      ) : (
        sessions.map((s) => {
          const isActive = activeSession?._id === s._id;
          return (
            <div
              key={s._id}
              className={`group flex items-start justify-between gap-2 rounded-xl border p-2.5 transition ${
                isActive
                  ? 'border-brand-border bg-brand-soft text-brand'
                  : 'border-transparent bg-canvas/60 text-ink-secondary hover:border-line hover:bg-canvas hover:text-ink'
              }`}
            >
              <button
                type="button"
                onClick={() => openSession(s._id)}
                className="min-w-0 flex-1 text-left"
              >
                <p
                  className={`truncate text-xs font-semibold ${
                    isActive ? 'text-brand' : 'text-ink'
                  }`}
                >
                  {s.title}
                </p>
                <div className="mt-1 flex flex-wrap items-center gap-2 text-[10px] text-ink-muted">
                  <span>{s.messageCount || 0} msgs</span>
                  {s.budgetMax && (
                    <span className="rounded bg-surface px-1.5 py-0.5 font-medium text-ink-secondary ring-1 ring-line">
                      ≤ {formatPrice(s.budgetMax, 'INR')}
                    </span>
                  )}
                </div>
              </button>
              <button
                type="button"
                onClick={() => deleteSession(s._id)}
                className="rounded-lg p-1 text-ink-muted opacity-70 transition hover:bg-rose-50 hover:text-rose-600 hover:opacity-100"
                title="Delete chat"
                aria-label={`Delete conversation ${s.title}`}
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          );
        })
      )}
    </div>
  );

  return (
    <div className="mx-auto max-w-7xl space-y-5 px-4 py-6 sm:px-6 lg:px-8">
      {/* Page Header */}
      <div className="flex flex-col justify-between gap-3 border-b border-line pb-4 sm:flex-row sm:items-end">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="brand">Conversational Advisor</Badge>
            <Badge variant={latestProviderMode === 'gemini' ? 'success' : 'warning'}>
              {latestProviderMode === 'gemini' ? 'Gemini AI Active' : 'Heuristic Fallback Mode'}
            </Badge>
          </div>
          <h1 className="mt-2 text-2xl font-bold tracking-tight text-ink sm:text-3xl">
            AI Shopping Assistant
          </h1>
          <p className="mt-1 text-sm text-ink-secondary">
            Catalog-grounded recommendations, budget filtering, alternatives, and tailored buying
            advice.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => setShowMobileHistory((prev) => !prev)}
            className="lg:hidden"
          >
            <History className="h-4 w-4" />
            History ({sessions.length})
          </Button>
          <Button type="button" variant="primary" size="sm" onClick={startNewConsultation}>
            <MessageSquarePlus className="h-4 w-4" />
            New Consultation
          </Button>
        </div>
      </div>

      {/* Mobile Collapsible History Drawer */}
      {showMobileHistory && (
        <Card className="lg:hidden">
          <CardBody className="space-y-3 p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-ink-secondary">
                Saved Conversations
              </span>
              <button
                type="button"
                onClick={() => setShowMobileHistory(false)}
                className="text-xs font-semibold text-brand"
              >
                Close
              </button>
            </div>
            <div className="max-h-60 overflow-y-auto">{renderHistoryList()}</div>
          </CardBody>
        </Card>
      )}

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Desktop Sidebar: Conversation History */}
        <aside className="hidden lg:col-span-4 lg:block xl:col-span-3">
          <Card className="flex h-[74vh] flex-col">
            <CardBody className="flex flex-1 flex-col overflow-hidden p-4">
              <Button
                type="button"
                variant="primary"
                onClick={startNewConsultation}
                className="w-full"
              >
                <MessageSquarePlus className="h-4 w-4" />
                New Consultation
              </Button>

              <div className="mt-5 flex items-center justify-between">
                <h2 className="text-xs font-bold uppercase tracking-wider text-ink-secondary">
                  Conversation History
                </h2>
                <span className="text-[11px] font-medium text-ink-muted">{sessions.length}</span>
              </div>

              <div className="mt-3 flex-1 overflow-y-auto pr-1">{renderHistoryList()}</div>
            </CardBody>
          </Card>
        </aside>

        {/* Main Chat Workspace */}
        <section className="lg:col-span-8 xl:col-span-9">
          <Card className="flex min-h-[620px] flex-col lg:h-[74vh]">
            {/* Budget & Category Controls Bar */}
            <div className="flex flex-col gap-3 border-b border-line px-5 py-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-soft text-brand">
                    <Bot className="h-5 w-5" />
                  </div>
                  <div>
                    <h2 className="text-sm font-bold text-ink">
                      {activeSession?.title || 'New Shopping Consultation'}
                    </h2>
                    <p className="text-xs text-ink-secondary">
                      {activeSession?.messages?.length
                        ? `${activeSession.messages.length} message(s) • Grounded in live catalog`
                        : 'Set a budget cap or ask anything to begin'}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <div className="relative">
                    <IndianRupee className="pointer-events-none absolute left-2.5 top-2 h-3.5 w-3.5 text-ink-muted" />
                    <input
                      type="number"
                      min="0"
                      aria-label="Maximum budget"
                      value={budgetMax}
                      onChange={(e) => setBudgetMax(e.target.value)}
                      placeholder="Max budget (₹)"
                      className="w-40 rounded-xl border border-line bg-canvas py-1.5 pl-7 pr-2.5 text-xs text-ink placeholder:text-ink-muted focus:border-brand focus:bg-surface focus:outline-none"
                    />
                  </div>

                  {categoryOptions.length > 0 && (
                    <select
                      aria-label="Preferred category"
                      value={preferredCategory}
                      onChange={(e) => setPreferredCategory(e.target.value)}
                      className="rounded-xl border border-line bg-canvas px-2.5 py-1.5 text-xs text-ink focus:border-brand focus:bg-surface focus:outline-none"
                    >
                      <option value="">All Categories</option>
                      {categoryOptions.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                  )}
                </div>
              </div>

              {/* Quick Budget Suggestion Chips */}
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="mr-1 inline-flex items-center gap-1 text-[11px] font-semibold text-ink-secondary">
                  <Tag className="h-3 w-3 text-brand" />
                  Budget presets:
                </span>
                {BUDGET_PRESETS.map((preset) => {
                  const active = budgetMax === preset.value;
                  return (
                    <button
                      key={preset.value}
                      type="button"
                      onClick={() => handleBudgetPreset(preset.value)}
                      disabled={sending}
                      className={`rounded-full px-2.5 py-1 text-[11px] font-semibold transition ${
                        active
                          ? 'bg-brand text-white'
                          : 'border border-line bg-canvas text-ink-secondary hover:border-brand-border hover:bg-brand-soft hover:text-brand'
                      }`}
                    >
                      {preset.label}
                    </button>
                  );
                })}
                {budgetMax && (
                  <button
                    type="button"
                    onClick={() => setBudgetMax('')}
                    className="rounded-full px-2 py-1 text-[11px] font-medium text-ink-muted hover:text-ink"
                  >
                    Clear budget
                  </button>
                )}
              </div>
            </div>

            {/* Messages Thread */}
            <div className="flex-1 space-y-5 overflow-y-auto p-5">
              {!activeSession || activeSession.messages?.length === 0 ? (
                <div className="flex h-full flex-col items-center justify-center py-6 text-center">
                  <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-soft text-brand">
                    <Sparkles className="h-7 w-7" />
                  </div>
                  <h3 className="mt-4 text-lg font-bold text-ink">
                    Ask anything about what to buy
                  </h3>
                  <p className="mt-1 max-w-md text-sm text-ink-secondary">
                    Get tailored recommendations, compare trade-offs, or filter products within your
                    budget using TrustCart&apos;s verified catalog.
                  </p>

                  <div className="mt-6 grid w-full max-w-2xl gap-2.5 sm:grid-cols-2">
                    {SAMPLE_PROMPTS.map((sp) => (
                      <button
                        key={sp}
                        type="button"
                        onClick={() => handleSend(null, sp)}
                        disabled={sending}
                        className="group flex items-start justify-between gap-2 rounded-xl border border-line bg-canvas p-3 text-left text-xs font-medium text-ink transition hover:border-brand-border hover:bg-brand-soft/50"
                      >
                        <span className="leading-relaxed">{sp}</span>
                        <ArrowRight className="mt-0.5 h-3.5 w-3.5 shrink-0 text-ink-muted transition group-hover:text-brand" />
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                activeSession.messages.map((m, idx) => {
                  const isUser = m.role === 'user';
                  return (
                    <div
                      key={idx}
                      className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}
                    >
                      <div
                        className={`mb-1 flex items-center gap-1.5 text-[11px] font-semibold ${
                          isUser ? 'text-ink-secondary' : 'text-brand'
                        }`}
                      >
                        {isUser ? (
                          <>
                            <span>{user?.name || 'You'}</span>
                            <UserIcon className="h-3 w-3" />
                          </>
                        ) : (
                          <>
                            <Bot className="h-3.5 w-3.5" />
                            <span>TrustCart Assistant</span>
                            {m.providerMode && (
                              <span className="rounded-full bg-brand-soft px-2 py-0.5 text-[10px] font-semibold text-brand">
                                {m.providerMode === 'gemini' ? 'Gemini AI' : 'Heuristic Fallback'}
                              </span>
                            )}
                          </>
                        )}
                      </div>

                      <div
                        className={`max-w-2xl rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                          isUser
                            ? 'rounded-br-sm bg-brand text-white shadow-sm'
                            : 'rounded-bl-sm border border-line bg-canvas text-ink'
                        }`}
                      >
                        <p className="whitespace-pre-wrap">{m.content}</p>
                      </div>

                      {/* Product Recommendation Cards with Images & Prices */}
                      {m.recommendedProducts?.length > 0 && (
                        <div className="mt-3 grid w-full max-w-3xl gap-3 sm:grid-cols-2 xl:grid-cols-3">
                          {m.recommendedProducts.map((rp) => {
                            const full = catalogById.get(String(rp.productId));
                            const imgUrl = full?.images?.[0] || rp.image;
                            const currency = full?.currency || rp.currency || 'INR';
                            const originalPrice = full?.originalPrice;

                            return (
                              <Link
                                key={rp.productId}
                                to={`/products/${rp.productId}`}
                                className="group flex flex-col overflow-hidden rounded-2xl border border-line bg-surface shadow-card transition hover:-translate-y-0.5 hover:border-brand-border hover:shadow-card-hover"
                              >
                                <div className="h-28 w-full overflow-hidden border-b border-line bg-canvas">
                                  {imgUrl ? (
                                    <img
                                      src={imgUrl}
                                      alt={rp.name}
                                      loading="lazy"
                                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                                    />
                                  ) : (
                                    <div className="flex h-full items-center justify-center bg-brand-soft text-xs font-semibold text-brand">
                                      <ShoppingBag className="mr-1.5 h-4 w-4" />
                                      {rp.brand || 'TrustCart'}
                                    </div>
                                  )}
                                </div>

                                <div className="flex flex-1 flex-col p-3">
                                  {rp.brand && (
                                    <span className="text-[10px] font-bold uppercase tracking-wider text-brand">
                                      {rp.brand}
                                    </span>
                                  )}
                                  <p className="mt-0.5 line-clamp-2 text-xs font-bold text-ink transition group-hover:text-brand">
                                    {rp.name}
                                  </p>

                                  <div className="mt-2 flex items-center justify-between gap-2 text-xs">
                                    <div className="flex items-baseline gap-1.5">
                                      <span className="font-bold text-success">
                                        {formatPrice(rp.price, currency)}
                                      </span>
                                      {originalPrice && originalPrice > rp.price && (
                                        <span className="text-[10px] text-ink-muted line-through">
                                          {formatPrice(originalPrice, currency)}
                                        </span>
                                      )}
                                    </div>
                                    {rp.rating !== undefined && rp.rating !== null && (
                                      <span className="inline-flex items-center gap-0.5 font-semibold text-amber-700">
                                        <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                                        {Number(rp.rating).toFixed(1)}
                                      </span>
                                    )}
                                  </div>

                                  {rp.reason && (
                                    <p className="mt-1.5 line-clamp-2 text-[11px] leading-relaxed text-ink-secondary">
                                      {rp.reason}
                                    </p>
                                  )}
                                </div>
                              </Link>
                            );
                          })}
                        </div>
                      )}

                      {/* Alternatives */}
                      {m.alternatives?.length > 0 && (
                        <div className="mt-2.5 flex max-w-3xl flex-wrap gap-2">
                          {m.alternatives.map((alt) => {
                            const fullAlt = catalogById.get(String(alt.productId));
                            const altCurrency = fullAlt?.currency || alt.currency || 'INR';
                            return (
                              <Link
                                key={alt.productId}
                                to={`/products/${alt.productId}`}
                                className="inline-flex items-center gap-1.5 rounded-xl border border-line bg-surface px-3 py-1.5 text-[11px] text-ink-secondary transition hover:border-brand-border hover:bg-brand-soft/40 hover:text-ink"
                              >
                                <span className="font-semibold text-brand">Alternative:</span>
                                <strong className="text-ink">{alt.name}</strong>
                                <span>({formatPrice(alt.price, altCurrency)})</span>
                                {alt.tradeoff && <span className="text-ink-muted">— {alt.tradeoff}</span>}
                              </Link>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })
              )}

              {sending && (
                <div className="flex items-center gap-2 rounded-2xl border border-brand-border bg-brand-soft/50 px-4 py-3 text-xs font-medium text-brand">
                  <Clock className="h-3.5 w-3.5 animate-spin" />
                  TrustCart Assistant is analyzing catalog options...
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Message Input Bar */}
            <form
              onSubmit={handleSend}
              className="flex flex-col gap-2 border-t border-line bg-surface p-4 sm:flex-row sm:items-center"
            >
              <input
                type="text"
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Ask for recommendations, alternatives, or budget advice..."
                className="flex-1 rounded-xl border border-line bg-canvas px-4 py-2.5 text-sm text-ink placeholder:text-ink-muted focus:border-brand focus:bg-surface focus:outline-none"
              />
              <Button
                type="submit"
                variant="primary"
                disabled={sending || !message.trim()}
                className="sm:shrink-0"
              >
                <Send className="h-4 w-4" />
                {sending ? 'Sending...' : 'Send'}
              </Button>
            </form>
          </Card>
        </section>
      </div>
    </div>
  );
}
