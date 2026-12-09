import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { z } from 'zod';
import { Lock, Mail, Sparkles } from 'lucide-react';
import { clearAuthError, loginUser } from '../store/slices/authSlice';
import { fetchWishlist } from '../store/slices/wishlistSlice';
import { fetchNotifications } from '../store/slices/notificationsSlice';
import { addToast } from '../store/slices/uiSlice';

const loginSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
});

export default function LoginPage() {
  const [form, setForm] = useState({ email: '', password: '' });
  const [fieldErrors, setFieldErrors] = useState({});
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const { loading, error, providers } = useSelector((state) => state.auth);

  const from = location.state?.from || '/dashboard';

  useEffect(() => {
    dispatch(clearAuthError());
  }, [dispatch]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const parsed = loginSchema.safeParse(form);
    if (!parsed.success) {
      const errs = {};
      parsed.error.issues.forEach((i) => {
        errs[i.path[0]] = i.message;
      });
      setFieldErrors(errs);
      return;
    }
    setFieldErrors({});
    try {
      await dispatch(loginUser(parsed.data)).unwrap();
      dispatch(fetchWishlist());
      dispatch(fetchNotifications());
      dispatch(addToast({ type: 'success', title: 'Welcome back!' }));
      navigate(from, { replace: true });
    } catch {
      // handled in Redux state
    }
  };

  return (
    <div className="flex min-h-[calc(100vh-8rem)] items-center justify-center px-4 py-12">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
        <div className="mb-6 text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-navy-900 text-white shadow">
            <Sparkles className="h-6 w-6" />
          </div>
          <h1 className="text-2xl font-bold text-navy-900">Sign in to TrustCart</h1>
          <p className="mt-1 text-sm text-slate-500">
            Access AI review intelligence, price alerts, and personalized comparisons.
          </p>
        </div>

        {error && (
          <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600">
              Email Address
            </label>
            <div className="relative">
              <Mail className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="you@example.com"
                className="w-full rounded-xl border border-slate-300 py-2 pl-10 pr-3 text-sm focus:border-navy-700 focus:outline-none focus:ring-2 focus:ring-navy-700/15"
              />
            </div>
            {fieldErrors.email && <p className="mt-1 text-xs text-rose-600">{fieldErrors.email}</p>}
          </div>

          <div>
            <div className="mb-1 flex items-center justify-between">
              <label className="block text-xs font-semibold uppercase tracking-wide text-slate-600">
                Password
              </label>
              <Link to="/forgot-password" className="text-xs font-medium text-navy-700 hover:underline">
                Forgot password?
              </Link>
            </div>
            <div className="relative">
              <Lock className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                type="password"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                placeholder="Enter your password"
                className="w-full rounded-xl border border-slate-300 py-2 pl-10 pr-3 text-sm focus:border-navy-700 focus:outline-none focus:ring-2 focus:ring-navy-700/15"
              />
            </div>
            {fieldErrors.password && (
              <p className="mt-1 text-xs text-rose-600">{fieldErrors.password}</p>
            )}
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-navy-900 py-2.5 text-sm font-semibold text-white transition hover:bg-navy-800 disabled:opacity-60"
          >
            {loading ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        {providers.googleOAuthEnabled && (
          <div className="mt-5">
            <div className="relative my-4 flex items-center justify-center">
              <div className="w-full border-t border-slate-200" />
              <span className="bg-white px-3 text-xs text-slate-400">OR</span>
            </div>
            <a
              href="/api/auth/google"
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              Continue with Google
            </a>
          </div>
        )}

        <p className="mt-6 text-center text-sm text-slate-600">
          New to TrustCart?{' '}
          <Link to="/register" className="font-semibold text-navy-800 hover:underline">
            Create an account
          </Link>
        </p>
      </div>
    </div>
  );
}
