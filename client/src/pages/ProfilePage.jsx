import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { Check, Shield, User as UserIcon } from 'lucide-react';
import { logout, updateProfile } from '../store/slices/authSlice';
import { addToast } from '../store/slices/uiSlice';
import { api } from '../services/api';
import { Card, CardBody, CardHeader } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';

const PRIORITY_OPTIONS = ['value', 'price', 'rating', 'battery', 'durability', 'performance'];

export default function ProfilePage() {
  const user = useSelector((state) => state.auth.user);
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const [name, setName] = useState(user?.name || '');
  const [priorities, setPriorities] = useState(
    user?.preferences?.priorities || ['value', 'rating', 'price']
  );
  const [emailNotifications, setEmailNotifications] = useState(
    user?.preferences?.emailNotifications ?? true
  );
  const [saving, setSaving] = useState(false);

  const [pwForm, setPwForm] = useState({ currentPassword: '', newPassword: '' });
  const [pwSaving, setPwSaving] = useState(false);

  const togglePriority = (p) => {
    if (priorities.includes(p)) {
      if (priorities.length === 1) return;
      setPriorities(priorities.filter((x) => x !== p));
    } else if (priorities.length < 5) {
      setPriorities([...priorities, p]);
    }
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await dispatch(
        updateProfile({
          name,
          preferences: { priorities, emailNotifications },
        })
      ).unwrap();
      dispatch(addToast({ type: 'success', title: 'Profile updated' }));
    } catch (err) {
      dispatch(addToast({ type: 'error', title: 'Update failed', message: err.message }));
    } finally {
      setSaving(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setPwSaving(true);
    try {
      const res = await api.patch('/auth/password', pwForm);
      setPwForm({ currentPassword: '', newPassword: '' });
      if (res.data?.requiresReauth) {
        dispatch(logout());
        dispatch(
          addToast({
            type: 'success',
            title: 'Password updated',
            message: 'All sessions were signed out. Please sign in again.',
          })
        );
        navigate('/login', { replace: true });
      } else {
        dispatch(addToast({ type: 'success', title: 'Password updated successfully' }));
      }
    } catch (err) {
      dispatch(addToast({ type: 'error', title: 'Password update failed', message: err.message }));
    } finally {
      setPwSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">
      <div className="flex items-center gap-3.5 border-b border-line pb-5">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-brand-soft text-brand">
          <UserIcon className="h-6 w-6" />
        </div>
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-bold tracking-tight text-ink">
              Account &amp; Shopping Priorities
            </h1>
            <Badge variant="brand" className="uppercase">
              {user?.role}
            </Badge>
          </div>
          <p className="mt-0.5 text-sm text-ink-secondary">{user?.email}</p>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader title="Profile & AI Preferences" subtitle="Personalize comparison defaults" />
          <CardBody>
            <form onSubmit={handleSaveProfile} className="space-y-5">
              <div>
                <label
                  htmlFor="profile-name"
                  className="mb-1 block text-xs font-semibold uppercase tracking-wide text-ink-secondary"
                >
                  Display Name
                </label>
                <input
                  id="profile-name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                  minLength={2}
                  className="w-full rounded-xl border border-line bg-canvas px-3 py-2 text-sm text-ink focus:border-brand focus:bg-surface focus:outline-none"
                />
              </div>

              <div>
                <span className="mb-2 block text-xs font-semibold uppercase tracking-wide text-ink-secondary">
                  Default Comparison Priorities (up to 5)
                </span>
                <div className="flex flex-wrap gap-2">
                  {PRIORITY_OPTIONS.map((opt) => {
                    const active = priorities.includes(opt);
                    return (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => togglePriority(opt)}
                        className={`inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-semibold capitalize transition ${
                          active
                            ? 'bg-brand text-white shadow-sm'
                            : 'border border-line bg-canvas text-ink-secondary hover:border-brand-border hover:bg-brand-soft hover:text-brand'
                        }`}
                      >
                        {active && <Check className="h-3 w-3" />}
                        {opt}
                      </button>
                    );
                  })}
                </div>
              </div>

              <label className="flex items-center gap-2.5 text-sm text-ink-secondary">
                <input
                  type="checkbox"
                  checked={emailNotifications}
                  onChange={(e) => setEmailNotifications(e.target.checked)}
                  className="h-4 w-4 rounded border-line text-brand focus:ring-brand"
                />
                Receive price-drop email notifications (when SMTP is enabled)
              </label>

              <Button type="submit" variant="primary" disabled={saving} className="w-full">
                {saving ? 'Saving...' : 'Save Preferences'}
              </Button>
            </form>
          </CardBody>
        </Card>

        <Card>
          <CardHeader icon={Shield} title="Security & Password" subtitle="Manage sign-in credentials" />
          <CardBody>
            {user?.authProvider === 'google' ? (
              <p className="text-sm text-ink-secondary">
                You signed in via Google OAuth. Password management is handled by your Google
                account.
              </p>
            ) : (
              <form onSubmit={handleChangePassword} className="space-y-4">
                <div>
                  <label
                    htmlFor="current-password"
                    className="mb-1 block text-xs font-semibold uppercase tracking-wide text-ink-secondary"
                  >
                    Current Password
                  </label>
                  <input
                    id="current-password"
                    type="password"
                    required
                    autoComplete="current-password"
                    value={pwForm.currentPassword}
                    onChange={(e) => setPwForm({ ...pwForm, currentPassword: e.target.value })}
                    className="w-full rounded-xl border border-line bg-canvas px-3 py-2 text-sm text-ink focus:border-brand focus:bg-surface focus:outline-none"
                  />
                </div>
                <div>
                  <label
                    htmlFor="new-password"
                    className="mb-1 block text-xs font-semibold uppercase tracking-wide text-ink-secondary"
                  >
                    New Password
                  </label>
                  <input
                    id="new-password"
                    type="password"
                    required
                    minLength={8}
                    autoComplete="new-password"
                    value={pwForm.newPassword}
                    onChange={(e) => setPwForm({ ...pwForm, newPassword: e.target.value })}
                    className="w-full rounded-xl border border-line bg-canvas px-3 py-2 text-sm text-ink focus:border-brand focus:bg-surface focus:outline-none"
                  />
                </div>
                <Button type="submit" variant="secondary" disabled={pwSaving} className="w-full">
                  {pwSaving ? 'Updating...' : 'Update Password'}
                </Button>
              </form>
            )}
          </CardBody>
        </Card>
      </div>
    </div>
  );
}
