import { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import {
  Bell,
  Bot,
  GitCompare,
  Heart,
  LayoutDashboard,
  LogOut,
  Menu,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  User as UserIcon,
  X,
} from 'lucide-react';
import { logout } from '../../store/slices/authSlice';
import { clearWishlist } from '../../store/slices/wishlistSlice';
import { clearNotifications } from '../../store/slices/notificationsSlice';
import ToastContainer from '../common/ToastContainer';

export default function AppLayout() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const user = useSelector((state) => state.auth.user);
  const unreadCount = useSelector((state) => state.notifications.unreadCount);
  const wishlistCount = useSelector((state) => state.wishlist.items.length);
  const compareItems = useSelector((state) => state.compare.items);

  const handleLogout = () => {
    dispatch(logout());
    dispatch(clearWishlist());
    dispatch(clearNotifications());
    navigate('/login', { replace: true, state: { from: '/dashboard' } });
  };

  const navLinkClass = ({ isActive }) =>
    `flex items-center gap-1.5 whitespace-nowrap rounded-lg px-2.5 py-1.5 text-sm font-medium transition ${
      isActive
        ? 'bg-white/15 text-white'
        : 'text-slate-300 hover:bg-white/10 hover:text-white'
    }`;

  return (
    <div className="flex min-h-screen flex-col overflow-x-clip bg-slate-50">
      <header className="sticky top-0 z-40 border-b border-navy-800 bg-navy-900 text-white shadow-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-4 lg:gap-6">
            <Link to="/" className="flex shrink-0 items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-white text-navy-900 shadow">
                <Sparkles className="h-5 w-5" />
              </div>
              <div className="whitespace-nowrap">
                <span className="text-lg font-extrabold tracking-tight text-white">TrustCart</span>
                <span className="ml-2 hidden rounded bg-white/10 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-slate-200 xl:inline-block">
                  AI Intel
                </span>
              </div>
            </Link>

            <nav className="hidden items-center gap-1 lg:flex">
              <NavLink to="/products" className={navLinkClass}>
                <ShoppingBag className="h-4 w-4" />
                Catalog
              </NavLink>
              <NavLink to="/compare" className={navLinkClass}>
                <GitCompare className="h-4 w-4" />
                Compare
                {compareItems.length > 0 && (
                  <span className="ml-1 rounded-full bg-emerald-500 px-1.5 py-0.5 text-[10px] font-bold text-white">
                    {compareItems.length}
                  </span>
                )}
              </NavLink>
              <NavLink to="/assistant" className={navLinkClass}>
                <Bot className="h-4 w-4" />
                AI Assistant
              </NavLink>
              {user && (
                <NavLink to="/dashboard" className={navLinkClass}>
                  <LayoutDashboard className="h-4 w-4" />
                  Dashboard
                </NavLink>
              )}
              {user?.role === 'admin' && (
                <NavLink to="/admin" className={navLinkClass}>
                  <ShieldCheck className="h-4 w-4 text-amber-300" />
                  Admin
                </NavLink>
              )}
            </nav>
          </div>

          <div className="hidden shrink-0 items-center gap-1.5 lg:flex">
            {user ? (
              <>
                <Link
                  to="/wishlist"
                  className="relative rounded-lg p-2 text-slate-300 transition hover:bg-white/10 hover:text-white"
                  title="Wishlist & Price Alerts"
                >
                  <Heart className="h-5 w-5" />
                  {wishlistCount > 0 && (
                    <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white">
                      {wishlistCount}
                    </span>
                  )}
                </Link>
                <Link
                  to="/notifications"
                  className="relative rounded-lg p-2 text-slate-300 transition hover:bg-white/10 hover:text-white"
                  title="Notifications"
                >
                  <Bell className="h-5 w-5" />
                  {unreadCount > 0 && (
                    <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-amber-500 px-1 text-[10px] font-bold text-navy-950">
                      {unreadCount}
                    </span>
                  )}
                </Link>
                <Link
                  to="/profile"
                  className="ml-1 flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-white/15 bg-white/5 px-2.5 py-1.5 text-sm font-medium text-white hover:bg-white/10"
                >
                  <UserIcon className="h-4 w-4 shrink-0 text-slate-300" />
                  <span className="max-w-[96px] truncate">{user.name}</span>
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="rounded-lg p-2 text-slate-300 transition hover:bg-white/10 hover:text-white"
                  title="Sign out"
                >
                  <LogOut className="h-4 w-4" />
                </button>
              </>
            ) : (
              <>
                <Link
                  to="/login"
                  className="whitespace-nowrap rounded-lg px-3 py-1.5 text-sm font-medium text-slate-200 hover:bg-white/10 hover:text-white"
                >
                  Sign In
                </Link>
                <Link
                  to="/register"
                  className="whitespace-nowrap rounded-lg bg-white px-4 py-1.5 text-sm font-semibold text-navy-900 shadow hover:bg-slate-100"
                >
                  Get Started
                </Link>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={() => setMobileOpen(!mobileOpen)}
            className="rounded-lg p-2 text-slate-200 hover:bg-white/10 lg:hidden"
            aria-label="Toggle navigation menu"
          >
            {mobileOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>
        </div>

        {mobileOpen && (
          <div className="border-t border-navy-800 bg-navy-900 px-4 py-3 lg:hidden">
            <div className="flex flex-col gap-1">
              <NavLink to="/products" onClick={() => setMobileOpen(false)} className={navLinkClass}>
                Catalog
              </NavLink>
              <NavLink to="/compare" onClick={() => setMobileOpen(false)} className={navLinkClass}>
                Compare ({compareItems.length})
              </NavLink>
              <NavLink to="/assistant" onClick={() => setMobileOpen(false)} className={navLinkClass}>
                AI Assistant
              </NavLink>
              {user ? (
                <>
                  <NavLink to="/dashboard" onClick={() => setMobileOpen(false)} className={navLinkClass}>
                    Dashboard
                  </NavLink>
                  <NavLink to="/wishlist" onClick={() => setMobileOpen(false)} className={navLinkClass}>
                    Wishlist ({wishlistCount})
                  </NavLink>
                  <NavLink to="/notifications" onClick={() => setMobileOpen(false)} className={navLinkClass}>
                    Notifications ({unreadCount})
                  </NavLink>
                  <NavLink to="/profile" onClick={() => setMobileOpen(false)} className={navLinkClass}>
                    Profile
                  </NavLink>
                  {user.role === 'admin' && (
                    <NavLink to="/admin" onClick={() => setMobileOpen(false)} className={navLinkClass}>
                      Admin Dashboard
                    </NavLink>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setMobileOpen(false);
                      handleLogout();
                    }}
                    className="mt-1 flex items-center gap-2 rounded-lg px-3 py-2 text-left text-sm font-medium text-rose-300 hover:bg-white/10"
                  >
                    <LogOut className="h-4 w-4" />
                    Sign Out
                  </button>
                </>
              ) : (
                <div className="mt-2 flex gap-2">
                  <Link
                    to="/login"
                    onClick={() => setMobileOpen(false)}
                    className="flex-1 rounded-lg border border-white/20 py-2 text-center text-sm font-medium text-white"
                  >
                    Sign In
                  </Link>
                  <Link
                    to="/register"
                    onClick={() => setMobileOpen(false)}
                    className="flex-1 rounded-lg bg-white py-2 text-center text-sm font-semibold text-navy-900"
                  >
                    Get Started
                  </Link>
                </div>
              )}
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 py-6 text-xs text-slate-500 sm:flex-row sm:px-6 lg:px-8">
          <div className="flex items-center gap-2">
            <span className="font-bold text-navy-900">TrustCart</span>
            <span>•</span>
            <span>AI Shopping Intelligence Platform</span>
          </div>
          <p className="text-center">
            Catalog &amp; historical prices marked &ldquo;Sample Data&rdquo; are demonstration datasets; live feeds require authorized providers.
          </p>
          <div className="flex items-center gap-4">
            <Link to="/products" className="hover:text-navy-900">
              Catalog
            </Link>
            <Link to="/compare" className="hover:text-navy-900">
              Compare
            </Link>
            <Link to="/assistant" className="hover:text-navy-900">
              AI Assistant
            </Link>
          </div>
        </div>
      </footer>

      <ToastContainer />
    </div>
  );
}
