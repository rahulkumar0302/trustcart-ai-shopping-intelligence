import { useState } from 'react';
import { Link, Outlet, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { logout } from '../../store/slices/authSlice';
import { clearWishlist } from '../../store/slices/wishlistSlice';
import { clearNotifications } from '../../store/slices/notificationsSlice';
import ToastContainer from '../common/ToastContainer';
import Sidebar from './Sidebar';
import TopHeader from './TopHeader';

export default function AppLayout() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const user = useSelector((state) => state.auth.user);
  const providers = useSelector((state) => state.auth.providers);
  const unreadCount = useSelector((state) => state.notifications.unreadCount);
  const wishlistCount = useSelector((state) => state.wishlist.items.length);
  const compareItems = useSelector((state) => state.compare.items);

  const handleLogout = () => {
    dispatch(logout());
    dispatch(clearWishlist());
    dispatch(clearNotifications());
    navigate('/login', { replace: true, state: { from: '/dashboard' } });
  };

  return (
    <div className="flex min-h-screen overflow-x-clip bg-canvas text-ink">
      <Sidebar
        user={user}
        compareCount={compareItems.length}
        wishlistCount={wishlistCount}
        unreadCount={unreadCount}
        onLogout={handleLogout}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <TopHeader
          user={user}
          providers={providers}
          compareCount={compareItems.length}
          wishlistCount={wishlistCount}
          unreadCount={unreadCount}
          onOpenMobileMenu={() => setMobileOpen(true)}
          onLogout={handleLogout}
        />

        <main className="flex-1">
          <Outlet />
        </main>

        <footer className="border-t border-line bg-surface">
          <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 px-4 py-5 text-xs text-ink-secondary sm:flex-row sm:px-6">
            <div className="flex items-center gap-2">
              <span className="font-semibold text-ink">TrustCart</span>
              <span>•</span>
              <span>AI Shopping Intelligence Platform</span>
            </div>
            <p className="text-center">
              Catalog &amp; historical prices marked &ldquo;Sample Data&rdquo; are demonstration datasets; live feeds require authorized providers.
            </p>
            <div className="flex items-center gap-4">
              <Link to="/products" className="hover:text-brand">
                Catalog
              </Link>
              <Link to="/compare" className="hover:text-brand">
                Compare
              </Link>
              <Link to="/assistant" className="hover:text-brand">
                AI Assistant
              </Link>
            </div>
          </div>
        </footer>
      </div>

      <ToastContainer />
    </div>
  );
}
