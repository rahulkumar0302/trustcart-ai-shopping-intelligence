import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Mail, ArrowLeft } from 'lucide-react';
import { api } from '../services/api';
import { Card, CardBody } from '../components/ui/Card';
import { Button } from '../components/ui/Button';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await api.post('/auth/forgot-password', { email });
      setResult(res.data);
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
          <Link
            to="/login"
            className="mb-4 inline-flex items-center gap-1.5 text-xs font-medium text-ink-secondary transition hover:text-brand"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to sign in
          </Link>
          <h1 className="text-2xl font-bold tracking-tight text-ink">Reset your password</h1>
          <p className="mt-1 text-sm text-ink-secondary">
            Enter your account email to receive password reset instructions.
          </p>

          {error && (
            <div
              role="alert"
              className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
            >
              {error}
            </div>
          )}

          {result ? (
            <div className="mt-5 space-y-3 rounded-xl border border-emerald-200 bg-success-soft p-4 text-sm text-emerald-900">
              <p className="font-medium">{result.message}</p>
              {result.devResetToken && (
                <div className="rounded-lg border border-line bg-surface p-3 text-xs text-ink-secondary">
                  <p className="font-semibold text-ink">Development Reset Link:</p>
                  <Link
                    to={`/reset-password/${result.devResetToken}`}
                    className="mt-1 block break-all font-semibold text-brand underline"
                  >
                    Open Password Reset Page
                  </Link>
                </div>
              )}
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              <div>
                <label
                  htmlFor="forgot-email"
                  className="mb-1 block text-xs font-semibold uppercase tracking-wide text-ink-secondary"
                >
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-ink-muted" />
                  <input
                    id="forgot-email"
                    type="email"
                    required
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full rounded-xl border border-line bg-canvas py-2 pl-10 pr-3 text-sm text-ink placeholder:text-ink-muted focus:border-brand focus:bg-surface focus:outline-none"
                  />
                </div>
              </div>
              <Button type="submit" variant="primary" disabled={loading} className="w-full">
                {loading ? 'Sending...' : 'Request Reset Link'}
              </Button>
            </form>
          )}
        </CardBody>
      </Card>
    </div>
  );
}
