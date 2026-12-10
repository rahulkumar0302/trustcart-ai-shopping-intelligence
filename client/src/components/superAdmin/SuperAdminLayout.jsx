import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  ChevronDown,
  ChevronRight,
  CreditCard,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  ShieldAlert,
  ShieldCheck,
  ShieldEllipsis,
  ShoppingBag,
  Sparkles,
  User as UserIcon,
  Users,
  X,
} from 'lucide-react';
import ToastContainer from '../common/ToastContainer';
import { Badge } from '../ui/Badge';

export const SUPER_ADMIN_SECTIONS = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'users', label: 'User Management', icon: Users },
  { id: 'catalog', label: 'Catalog & Categories', icon: Package },
  { id: 'subscriptions', label: 'Subscriptions & Quotas', icon: CreditCard },
  { id: 'ai-usage', label: 'AI Monitoring', icon: Activity },
  { id: 'audit', label: 'Security & Audit Logs', icon: ShieldAlert },
];

export default function SuperAdminLayout({
  user,
  providers,
  activeTab,
  onSelectTab,
  onLogout,
  children,
}) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const profileRef = useRef(null);

  const currentSection =
    SUPER_ADMIN_SECTIONS.find((s) => s.id === activeTab) || SUPER_ADMIN_SECTIONS[0];

  useEffect(() => {
    const handleOutside = (e) => {
      if (profileRef.current && !profileRef.current.contains(e.target)) {
        setProfileOpen(false);
      }
    };
    const handleEsc = (e) => {
      if (e.key === 'Escape') setProfileOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleEsc);
    };
  }, []);

  const handleSelect = (tabId) => {
    onSelectTab(tabId);
    setMobileOpen(false);
  };

  const renderSidebarNav = () => (
    <div className="flex flex-1 flex-col justify-between overflow-y-auto px-3 py-4">
      <div className="space-y-6">
        <div>
          <p className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
            Super Admin Modules
          </p>
          <nav className="space-y-1" aria-label="Super Admin Sections">
            {SUPER_ADMIN_SECTIONS.map((sec) => {
              const Icon = sec.icon;
              const active = sec.id === activeTab;
              return (
                <button
                  key={sec.id}
                  type="button"
                  onClick={() => handleSelect(sec.id)}
                  className={`flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-sm transition ${
                    active
                      ? 'bg-brand-soft font-semibold text-brand'
                      : 'font-medium text-ink-secondary hover:bg-canvas hover:text-ink'
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span className="truncate">{sec.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div>
          <p className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
            Platform Workspaces
          </p>
          <nav className="space-y-1" aria-label="Switch Workspace">
            <Link
              to="/admin"
              onClick={() => setMobileOpen(false)}
              className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium text-ink-secondary transition hover:bg-canvas hover:text-ink"
            >
              <ShieldCheck className="h-4 w-4 shrink-0 text-brand" />
              Admin Console
            </Link>
            <Link
              to="/dashboard"
              onClick={() => setMobileOpen(false)}
              className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium text-ink-secondary transition hover:bg-canvas hover:text-ink"
            >
              <LayoutDashboard className="h-4 w-4 shrink-0" />
              User Dashboard
            </Link>
            <Link
              to="/products"
              onClick={() => setMobileOpen(false)}
              className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium text-ink-secondary transition hover:bg-canvas hover:text-ink"
            >
              <ShoppingBag className="h-4 w-4 shrink-0" />
              Product Catalog
            </Link>
          </nav>
        </div>
      </div>

      <div className="mt-6 border-t border-line pt-4">
        <div className="rounded-xl border border-brand-border bg-brand-soft/40 p-3">
          <div className="flex items-center gap-2">
            <ShieldEllipsis className="h-4 w-4 shrink-0 text-brand" />
            <span className="text-xs font-bold text-ink">Super Admin Privilege</span>
          </div>
          <p className="mt-1 text-[11px] leading-relaxed text-ink-secondary">
            All role, entitlement, and session actions are logged to the append-only AuditLog.
          </p>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen overflow-x-clip bg-canvas text-ink">
      {/* Desktop Dedicated Super Admin Sidebar */}
      <aside className="hidden w-64 shrink-0 border-r border-line bg-surface lg:sticky lg:top-0 lg:flex lg:h-screen lg:flex-col">
        <div className="flex h-16 items-center gap-2.5 border-b border-line px-5">
          <Link to="/super-admin" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand text-white shadow-sm">
              <ShieldEllipsis className="h-4 w-4" />
            </div>
            <div>
              <span className="text-base font-bold tracking-tight text-ink">TrustCart</span>
              <span className="block text-[10px] font-semibold uppercase tracking-wide text-brand">
                Super Admin
              </span>
            </div>
          </Link>
        </div>
        {renderSidebarNav()}
      </aside>

      {/* Mobile/Tablet Slide-over Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-ink/30 backdrop-blur-[1px]"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-10 flex w-72 max-w-[85vw] flex-col bg-surface shadow-xl">
            <div className="flex h-16 items-center justify-between border-b border-line px-4">
              <div className="flex items-center gap-2.5">
                <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-brand text-white">
                  <ShieldEllipsis className="h-4 w-4" />
                </div>
                <div>
                  <span className="text-sm font-bold text-ink">TrustCart</span>
                  <span className="block text-[10px] font-semibold uppercase text-brand">
                    Super Admin
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                className="rounded-lg p-1.5 text-ink-secondary hover:bg-canvas hover:text-ink"
                aria-label="Close super admin navigation"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            {renderSidebarNav()}
          </aside>
        </div>
      )}

      {/* Main Content Shell */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Navigation Bar with Breadcrumbs + Profile Menu */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-line bg-surface/95 px-4 backdrop-blur sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-line bg-surface text-ink hover:bg-canvas lg:hidden"
              aria-label="Open super admin navigation"
            >
              <Menu className="h-5 w-5" />
            </button>

            {/* Breadcrumbs */}
            <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-1.5 text-xs sm:text-sm">
              <Link
                to="/dashboard"
                className="hidden font-medium text-ink-secondary hover:text-brand sm:inline"
              >
                TrustCart
              </Link>
              <ChevronRight className="hidden h-3.5 w-3.5 shrink-0 text-ink-muted sm:inline" />
              <button
                type="button"
                onClick={() => handleSelect('overview')}
                className="font-medium text-ink-secondary hover:text-brand"
              >
                Super Admin
              </button>
              <ChevronRight className="h-3.5 w-3.5 shrink-0 text-ink-muted" />
              <span className="truncate font-semibold text-ink">{currentSection.label}</span>
            </nav>
          </div>

          <div className="flex shrink-0 items-center gap-2.5">
            <div className="hidden items-center gap-2 xl:flex">
              <Badge variant={providers?.geminiConfigured ? 'brand' : 'neutral'}>
                <Sparkles className="mr-1 h-3 w-3" />
                {providers?.geminiConfigured ? 'Gemini Connected' : 'Heuristic AI'}
              </Badge>
              <Badge variant="neutral">Billing: Unconfigured</Badge>
            </div>

            {/* Profile Dropdown Menu */}
            <div className="relative" ref={profileRef}>
              <button
                type="button"
                onClick={() => setProfileOpen((prev) => !prev)}
                aria-haspopup="menu"
                aria-expanded={profileOpen}
                className="flex items-center gap-2 rounded-xl border border-line bg-surface px-2.5 py-1.5 text-xs font-semibold text-ink transition hover:bg-canvas"
              >
                <div className="flex h-7 w-7 items-center justify-center rounded-full bg-brand text-[11px] font-bold text-white">
                  {user?.name?.slice(0, 2).toUpperCase() || 'SA'}
                </div>
                <span className="hidden max-w-[120px] truncate sm:inline">{user?.name}</span>
                <ChevronDown className="h-3.5 w-3.5 text-ink-secondary" />
              </button>

              {profileOpen && (
                <div
                  role="menu"
                  className="absolute right-0 mt-2 w-60 rounded-2xl border border-line bg-surface p-2 shadow-xl"
                >
                  <div className="border-b border-line px-3 py-2.5">
                    <p className="truncate text-xs font-bold text-ink">{user?.name}</p>
                    <p className="truncate text-[11px] text-ink-secondary">{user?.email}</p>
                    <Badge variant="brand" className="mt-1.5 uppercase">
                      {user?.role}
                    </Badge>
                  </div>
                  <div className="py-1.5">
                    <Link
                      role="menuitem"
                      to="/dashboard"
                      onClick={() => setProfileOpen(false)}
                      className="flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium text-ink-secondary hover:bg-canvas hover:text-ink"
                    >
                      <LayoutDashboard className="h-3.5 w-3.5" />
                      User Dashboard
                    </Link>
                    <Link
                      role="menuitem"
                      to="/admin"
                      onClick={() => setProfileOpen(false)}
                      className="flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium text-ink-secondary hover:bg-canvas hover:text-ink"
                    >
                      <ShieldCheck className="h-3.5 w-3.5" />
                      Admin Console
                    </Link>
                    <Link
                      role="menuitem"
                      to="/profile"
                      onClick={() => setProfileOpen(false)}
                      className="flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium text-ink-secondary hover:bg-canvas hover:text-ink"
                    >
                      <UserIcon className="h-3.5 w-3.5" />
                      Profile &amp; Priorities
                    </Link>
                  </div>
                  <div className="border-t border-line pt-1.5">
                    <button
                      role="menuitem"
                      type="button"
                      onClick={() => {
                        setProfileOpen(false);
                        onLogout();
                      }}
                      className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-xs font-semibold text-rose-600 hover:bg-rose-50"
                    >
                      <LogOut className="h-3.5 w-3.5" />
                      Sign out
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8">{children}</main>

        <footer className="border-t border-line bg-surface px-4 py-4 text-xs text-ink-secondary sm:px-6">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2">
            <span>TrustCart Super Admin Console</span>
            <span>Role-Isolated • Append-Only Audit Trail • Real Database Telemetry</span>
          </div>
        </footer>
      </div>

      <ToastContainer />
    </div>
  );
}
