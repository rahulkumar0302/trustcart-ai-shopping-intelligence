import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Lock } from 'lucide-react';
import { api } from '../services/api';
import { Card, CardBody } from '../components/ui/Card';
import { Button } from '../components/ui/Button';

export default function ResetPasswordPage() {
  const { token } = useParams();
  const navigate = useNavigate();
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (password !== confirm) {
      setError('Passwords do not match');
      return;
    }
    setError('');
    setLoading(true);
    try {
      await api.post('/auth/reset-password', { token, password });
      setDone(true);
      setTimeout(() => navigate('/login'), 1800);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-[calc(100vh-8rem)] items-center justify-center px-4 py-12">
      <Card className="w-full max-w-md">
        <CardBody className="p-8">
          <h1 className="text-2xl font-bold tracking-tight text-ink">Choose a new password</h1>
          <p className="mt-1 text-sm text-ink-secondary">
            Must be at least 8 characters with letters and numbers.
          </p>

          {error && (
            <div
              role="alert"
              className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
            >
              {error}
            </div>
          )}

          {done ? (
            <div className="mt-5 rounded-xl border border-emerald-200 bg-success-soft p-4 text-sm text-emerald-900">
              Password updated! Redirecting to{' '}
              <Link to="/login" className="font-semibold text-brand underline">
                sign in
              </Link>
              ...
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              <div>
                <label
                  htmlFor="reset-password"
                  className="mb-1 block text-xs font-semibold uppercase tracking-wide text-ink-secondary"
                >
                  New Password
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-ink-muted" />
                  <input
                    id="reset-password"
                    type="password"
                    required
                    autoComplete="new-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full rounded-xl border border-line bg-canvas py-2 pl-10 pr-3 text-sm text-ink focus:border-brand focus:bg-surface focus:outline-none"
                  />
                </div>
              </div>
              <div>
                <label
                  htmlFor="reset-confirm"
                  className="mb-1 block text-xs font-semibold uppercase tracking-wide text-ink-secondary"
                >
                  Confirm Password
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-ink-muted" />
                  <input
                    id="reset-confirm"
                    type="password"
                    required
                    autoComplete="new-password"
                    value={confirm}
                    onChange={(e) => setConfirm(e.target.value)}
                    className="w-full rounded-xl border border-line bg-canvas py-2 pl-10 pr-3 text-sm text-ink focus:border-brand focus:bg-surface focus:outline-none"
                  />
                </div>
              </div>
              <Button type="submit" variant="primary" disabled={loading} className="w-full">
                {loading ? 'Updating...' : 'Reset Password'}
              </Button>
            </form>
          )}
        </CardBody>
      </Card>
    </div>
  );
}
