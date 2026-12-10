import { Link, NavLink } from 'react-router-dom';
import {
  Bell,
  Bot,
  GitCompare,
  Heart,
  Home,
  LayoutDashboard,
  LineChart as LineChartIcon,
  LogOut,
  ShieldAlert,
  ShieldCheck,
  ShieldEllipsis,
  ShoppingBag,
  Sparkles,
  User as UserIcon,
  X,
} from 'lucide-react';

export default function Sidebar({
  user,
  compareCount,
  wishlistCount,
  unreadCount,
  onLogout,
  mobileOpen,
  onCloseMobile,
}) {
  const navItemClass = ({ isActive }) =>
    `group flex items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-sm transition ${
      isActive
        ? 'bg-brand-soft font-semibold text-brand'
        : 'font-medium text-ink-secondary hover:bg-canvas hover:text-ink'
    }`;

  const renderLinks = () => (
    <div className="flex flex-1 flex-col justify-between overflow-y-auto px-3 py-4">
      <div className="space-y-6">
        {/* Main Navigation */}
        <div>
          <p className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
            Workspace
          </p>
          <nav className="space-y-1">
            {!user && (
              <NavLink to="/" end onClick={onCloseMobile} className={navItemClass}>
                <span className="flex items-center gap-2.5">
                  <Home className="h-4 w-4 shrink-0" />
                  Home
                </span>
              </NavLink>
            )}
            {user && (
              <NavLink to="/dashboard" onClick={onCloseMobile} className={navItemClass}>
                <span className="flex items-center gap-2.5">
                  <LayoutDashboard className="h-4 w-4 shrink-0" />
                  Dashboard
                </span>
              </NavLink>
            )}
            <NavLink to="/products" onClick={onCloseMobile} className={navItemClass}>
              <span className="flex items-center gap-2.5">
                <ShoppingBag className="h-4 w-4 shrink-0" />
                Catalog
              </span>
            </NavLink>
            <NavLink to="/compare" onClick={onCloseMobile} className={navItemClass}>
              <span className="flex items-center gap-2.5">
                <GitCompare className="h-4 w-4 shrink-0" />
                Compare
              </span>
              {compareCount > 0 && (
                <span className="rounded-full bg-brand-soft px-2 py-0.5 text-[11px] font-semibold text-brand">
                  {compareCount}
                </span>
              )}
            </NavLink>
            <NavLink to="/assistant" onClick={onCloseMobile} className={navItemClass}>
              <span className="flex items-center gap-2.5">
                <Bot className="h-4 w-4 shrink-0" />
                AI Assistant
              </span>
            </NavLink>
            <NavLink to="/review-analyzer" onClick={onCloseMobile} className={navItemClass}>
              <span className="flex items-center gap-2.5">
                <ShieldAlert className="h-4 w-4 shrink-0" />
                Review Analyzer
              </span>
            </NavLink>
            <NavLink to="/price-intelligence" onClick={onCloseMobile} className={navItemClass}>
              <span className="flex items-center gap-2.5">
                <LineChartIcon className="h-4 w-4 shrink-0" />
                Price Intelligence
              </span>
            </NavLink>
          </nav>
        </div>

        {/* Tracking */}
        {user && (
          <div>
            <p className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
              Price &amp; Alerts
            </p>
            <nav className="space-y-1">
              <NavLink to="/wishlist" onClick={onCloseMobile} className={navItemClass}>
                <span className="flex items-center gap-2.5">
                  <Heart className="h-4 w-4 shrink-0" />
                  Wishlist
                </span>
                {wishlistCount > 0 && (
                  <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-ink-secondary">
                    {wishlistCount}
                  </span>
                )}
              </NavLink>
              <NavLink to="/notifications" onClick={onCloseMobile} className={navItemClass}>
                <span className="flex items-center gap-2.5">
                  <Bell className="h-4 w-4 shrink-0" />
                  Notifications
                </span>
                {unreadCount > 0 && (
                  <span className="rounded-full bg-warning-soft px-2 py-0.5 text-[11px] font-semibold text-warning">
                    {unreadCount}
                  </span>
                )}
              </NavLink>
            </nav>
          </div>
        )}

        {/* Account & Admin */}
        {user && (
          <div>
            <p className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
              Account
            </p>
            <nav className="space-y-1">
              <NavLink to="/profile" onClick={onCloseMobile} className={navItemClass}>
                <span className="flex items-center gap-2.5">
                  <UserIcon className="h-4 w-4 shrink-0" />
                  Profile &amp; Priorities
                </span>
              </NavLink>
              {['admin', 'super_admin'].includes(user.role) && (
                <NavLink to="/admin" onClick={onCloseMobile} className={navItemClass}>
                  <span className="flex items-center gap-2.5">
                    <ShieldCheck className="h-4 w-4 shrink-0 text-brand" />
                    Admin Console
                  </span>
                </NavLink>
              )}
              {user.role === 'super_admin' && (
                <NavLink to="/super-admin" onClick={onCloseMobile} className={navItemClass}>
                  <span className="flex items-center gap-2.5">
                    <ShieldEllipsis className="h-4 w-4 shrink-0 text-brand" />
                    Super Admin
                  </span>
                </NavLink>
              )}
            </nav>
          </div>
        )}
      </div>

      {/* Bottom User Card / Auth CTA */}
      <div className="mt-6 border-t border-line pt-4">
        {user ? (
          <div className="space-y-2 rounded-xl border border-line bg-canvas p-3">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-soft text-xs font-bold text-brand">
                {user.name?.slice(0, 2).toUpperCase() || 'TC'}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-semibold text-ink">{user.name}</p>
                <p className="truncate text-[11px] capitalize text-ink-secondary">{user.role} account</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                onCloseMobile?.();
                onLogout();
              }}
              className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-line bg-surface py-1.5 text-xs font-medium text-ink-secondary transition hover:bg-rose-50 hover:text-rose-700"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign out
            </button>
          </div>
        ) : (
          <div className="space-y-2">
            <Link
              to="/login"
              onClick={onCloseMobile}
              className="block w-full rounded-xl border border-line bg-surface py-2 text-center text-xs font-semibold text-ink hover:bg-canvas"
            >
              Sign In
            </Link>
            <Link
              to="/register"
              onClick={onCloseMobile}
              className="block w-full rounded-xl bg-brand py-2 text-center text-xs font-semibold text-white hover:bg-brand-hover"
            >
              Get Started
            </Link>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 border-r border-line bg-surface lg:sticky lg:top-0 lg:flex lg:h-screen lg:flex-col">
        <div className="flex h-16 items-center gap-2.5 border-b border-line px-5">
          <Link to={user ? '/dashboard' : '/'} className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand text-white shadow-sm">
              <Sparkles className="h-4 w-4" />
            </div>
            <div>
              <span className="text-base font-bold tracking-tight text-ink">TrustCart</span>
              <span className="block text-[10px] font-medium text-ink-secondary">
                Shopping Intelligence
              </span>
            </div>
          </Link>
        </div>
        {renderLinks()}
      </aside>

      {/* Mobile / Tablet Slide-over Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-ink/30 backdrop-blur-[1px]"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-10 flex w-72 max-w-[85vw] flex-col bg-surface shadow-xl">
            <div className="flex h-16 items-center justify-between border-b border-line px-4">
              <Link
                to={user ? '/dashboard' : '/'}
                onClick={onCloseMobile}
                className="flex items-center gap-2.5"
              >
                <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-brand text-white">
                  <Sparkles className="h-4 w-4" />
                </div>
                <span className="text-base font-bold text-ink">TrustCart</span>
              </Link>
              <button
                type="button"
                onClick={onCloseMobile}
                className="rounded-lg p-1.5 text-ink-secondary hover:bg-canvas hover:text-ink"
                aria-label="Close navigation menu"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            {renderLinks()}
          </aside>
        </div>
      )}
    </>
  );
}
