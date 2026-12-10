import { useCallback } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { logout } from '../store/slices/authSlice';
import { clearWishlist } from '../store/slices/wishlistSlice';
import { clearNotifications } from '../store/slices/notificationsSlice';
import { addToast } from '../store/slices/uiSlice';
import SuperAdminLayout, {
  SUPER_ADMIN_SECTIONS,
} from '../components/superAdmin/SuperAdminLayout';
import OverviewSection from '../components/superAdmin/OverviewSection';
import UsersSection from '../components/superAdmin/UsersSection';
import CatalogSection from '../components/superAdmin/CatalogSection';
import SubscriptionsSection from '../components/superAdmin/SubscriptionsSection';
import AiMonitoringSection from '../components/superAdmin/AiMonitoringSection';
import SecurityAuditSection from '../components/superAdmin/SecurityAuditSection';

const VALID_TABS = new Set(SUPER_ADMIN_SECTIONS.map((s) => s.id));

export default function SuperAdminPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const user = useSelector((state) => state.auth.user);
  const providers = useSelector((state) => state.auth.providers);

  const requestedTab = searchParams.get('tab') || 'overview';
  const activeTab = VALID_TABS.has(requestedTab) ? requestedTab : 'overview';

  const handleSelectTab = (tabId) => {
    setSearchParams({ tab: tabId });
  };

  const handleLogout = useCallback(() => {
    dispatch(logout());
    dispatch(clearWishlist());
    dispatch(clearNotifications());
    navigate('/login', { replace: true, state: { from: '/dashboard' } });
  }, [dispatch, navigate]);

  const handleAuthError = useCallback(
    (err) => {
      if (err?.status === 401) {
        dispatch(
          addToast({
            type: 'warning',
            title: 'Session expired',
            message: 'Please sign in again to continue.',
          })
        );
        handleLogout();
      } else if (err?.status === 403) {
        dispatch(
          addToast({
            type: 'error',
            title: 'Access denied',
            message: 'Super Admin privileges are required for this action.',
          })
        );
        const dest = user?.role === 'admin' ? '/admin' : '/dashboard';
        navigate(dest, { replace: true });
      }
    },
    [dispatch, handleLogout, navigate, user?.role]
  );

  return (
    <SuperAdminLayout
      user={user}
      providers={providers}
      activeTab={activeTab}
      onSelectTab={handleSelectTab}
      onLogout={handleLogout}
    >
      <div className="mx-auto max-w-7xl">
        {activeTab === 'overview' && (
          <OverviewSection onNavigateTab={handleSelectTab} onAuthError={handleAuthError} />
        )}
        {activeTab === 'users' && <UsersSection onAuthError={handleAuthError} />}
        {activeTab === 'catalog' && <CatalogSection onAuthError={handleAuthError} />}
        {activeTab === 'subscriptions' && <SubscriptionsSection onAuthError={handleAuthError} />}
        {activeTab === 'ai-usage' && <AiMonitoringSection onAuthError={handleAuthError} />}
        {activeTab === 'audit' && <SecurityAuditSection onAuthError={handleAuthError} />}
      </div>
    </SuperAdminLayout>
  );
}
