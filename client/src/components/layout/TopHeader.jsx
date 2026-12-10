import { Link, useLocation } from 'react-router-dom';
import {
  Bell,
  GitCompare,
  Heart,
  LogOut,
  Menu,
  Sparkles,
  User as UserIcon,
} from 'lucide-react';
import { Badge } from '../ui/Badge';

function getPageLabel(pathname) {
  if (pathname === '/') return 'Overview';
  if (pathname.startsWith('/dashboard')) return 'Dashboard';
  if (pathname.startsWith('/products/amazon/')) return 'Amazon.in Live Details';
  if (pathname.startsWith('/products/')) return 'Product Intelligence';
  if (pathname.startsWith('/products')) return 'Product Catalog';
  if (pathname.startsWith('/compare')) return 'Comparison Studio';
  if (pathname.startsWith('/price-intelligence')) return 'Price Intelligence';
  if (pathname.startsWith('/review-analyzer')) return 'AI Review Analyzer';
  if (pathname.startsWith('/assistant')) return 'AI Shopping Assistant';
  if (pathname.startsWith('/wishlist')) return 'Wishlist & Alerts';
  if (pathname.startsWith('/notifications')) return 'Notifications';
  if (pathname.startsWith('/profile')) return 'Account & Priorities';
  if (pathname.startsWith('/admin')) return 'Admin Console';
  if (pathname.startsWith('/login')) return 'Sign In';
  if (pathname.startsWith('/register')) return 'Create Account';
  return 'TrustCart';
}

export default function TopHeader({
  user,
  providers,
  compareCount,
  wishlistCount,
  unreadCount,
  onOpenMobileMenu,
  onLogout,
}) {
  const { pathname } = useLocation();
  const pageTitle = getPageLabel(pathname);

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-line bg-surface/95 px-4 backdrop-blur sm:px-6">
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-line bg-surface text-ink hover:bg-canvas lg:hidden"
          aria-label="Toggle navigation menu"
        >
          <Menu className="h-5 w-5" />
        </button>

        <Link to={user ? '/dashboard' : '/'} className="flex items-center gap-2 lg:hidden">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand text-white">
            <Sparkles className="h-4 w-4" />
          </div>
        </Link>

        <div className="min-w-0">
          <h2 className="truncate text-sm font-semibold text-ink sm:text-base">{pageTitle}</h2>
        </div>

        <div className="hidden items-center gap-2 xl:flex">
          <Badge variant={providers?.geminiConfigured ? 'brand' : 'neutral'}>
            {providers?.geminiConfigured ? 'Gemini AI Connected' : 'Heuristic AI Mode'}
          </Badge>
          {providers?.amazonIndiaEnabled && (
            <Badge variant="success">Amazon.in Live</Badge>
          )}
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-2">
        <Link
          to="/compare"
          className="hidden items-center gap-1.5 whitespace-nowrap rounded-xl border border-line bg-surface px-3 py-1.5 text-xs font-semibold text-ink transition hover:bg-canvas sm:inline-flex"
        >
          <GitCompare className="h-3.5 w-3.5 text-brand" />
          Compare
          {compareCount > 0 && (
            <span className="rounded-full bg-brand px-1.5 py-0.5 text-[10px] font-bold text-white">
              {compareCount}
            </span>
          )}
        </Link>

        {user ? (
          <>
            <Link
              to="/wishlist"
              className="relative inline-flex h-9 w-9 items-center justify-center rounded-xl border border-line bg-surface text-ink-secondary transition hover:bg-canvas hover:text-ink"
              title="Wishlist & Price Alerts"
            >
              <Heart className="h-4 w-4" />
              {wishlistCount > 0 && (
                <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-brand px-1 text-[10px] font-bold text-white">
                  {wishlistCount}
                </span>
              )}
            </Link>

            <Link
              to="/notifications"
              className="relative inline-flex h-9 w-9 items-center justify-center rounded-xl border border-line bg-surface text-ink-secondary transition hover:bg-canvas hover:text-ink"
              title="Notifications"
            >
              <Bell className="h-4 w-4" />
              {unreadCount > 0 && (
                <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-warning px-1 text-[10px] font-bold text-white">
                  {unreadCount}
                </span>
              )}
            </Link>

            <Link
              to="/profile"
              className="hidden items-center gap-2 whitespace-nowrap rounded-xl border border-line bg-surface px-3 py-1.5 text-xs font-semibold text-ink transition hover:bg-canvas sm:inline-flex"
            >
              <UserIcon className="h-3.5 w-3.5 text-brand" />
              <span className="max-w-[110px] truncate">{user.name}</span>
            </Link>

            <button
              type="button"
              onClick={onLogout}
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-line bg-surface text-ink-secondary transition hover:bg-rose-50 hover:text-rose-700"
              title="Sign out"
              aria-label="Sign out"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </>
        ) : (
          <div className="flex items-center gap-2">
            <Link
              to="/login"
              className="whitespace-nowrap rounded-xl px-3 py-1.5 text-xs font-semibold text-ink-secondary hover:bg-canvas hover:text-ink"
            >
              Sign In
            </Link>
            <Link
              to="/register"
              className="whitespace-nowrap rounded-xl bg-brand px-3.5 py-2 text-xs font-semibold text-white shadow-sm hover:bg-brand-hover"
            >
              Get Started
            </Link>
          </div>
        )}
      </div>
    </header>
  );
}
