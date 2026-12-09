import { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Check, Shield, User as UserIcon } from 'lucide-react';
import { updateProfile } from '../store/slices/authSlice';
import { addToast } from '../store/slices/uiSlice';
import { api } from '../services/api';

const PRIORITY_OPTIONS = ['value', 'price', 'rating', 'battery', 'durability', 'performance'];

export default function ProfilePage() {
  const user = useSelector((state) => state.auth.user);
  const dispatch = useDispatch();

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
      await api.patch('/auth/password', pwForm);
      setPwForm({ currentPassword: '', newPassword: '' });
      dispatch(addToast({ type: 'success', title: 'Password updated successfully' }));
    } catch (err) {
      dispatch(addToast({ type: 'error', title: 'Password update failed', message: err.message }));
    } finally {
      setPwSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
      <div className="mb-6 flex items-center gap-3">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-navy-900 text-white">
          <UserIcon className="h-6 w-6" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-navy-900">Account &amp; Shopping Priorities</h1>
          <p className="text-sm text-slate-500">
            {user?.email} • Role:{' '}
            <span className="font-semibold uppercase text-navy-800">{user?.role}</span>
          </p>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <form
          onSubmit={handleSaveProfile}
          className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
        >
          <h2 className="text-lg font-bold text-navy-900">Profile &amp; AI Preferences</h2>
          <div>
            <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600">
              Display Name
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              minLength={2}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-navy-700 focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-2 block text-xs font-semibold uppercase tracking-wide text-slate-600">
              Default Comparison Priorities (up to 5)
            </label>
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
                        ? 'bg-navy-900 text-white'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    {active && <Check className="h-3 w-3" />}
                    {opt}
                  </button>
                );
              })}
            </div>
          </div>

          <label className="flex items-center gap-2.5 text-sm text-slate-700">
            <input
              type="checkbox"
              checked={emailNotifications}
              onChange={(e) => setEmailNotifications(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-navy-900"
            />
            Receive price-drop email notifications (when SMTP is enabled)
          </label>

          <button
            type="submit"
            disabled={saving}
            className="w-full rounded-xl bg-navy-900 py-2.5 text-sm font-semibold text-white hover:bg-navy-800 disabled:opacity-60"
          >
            {saving ? 'Saving...' : 'Save Preferences'}
          </button>
        </form>

        <form
          onSubmit={handleChangePassword}
          className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
        >
          <div className="flex items-center gap-2">
            <Shield className="h-5 w-5 text-navy-800" />
            <h2 className="text-lg font-bold text-navy-900">Security &amp; Password</h2>
          </div>
          {user?.authProvider === 'google' ? (
            <p className="text-sm text-slate-600">
              You signed in via Google OAuth. Password management is handled by your Google account.
            </p>
          ) : (
            <>
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600">
                  Current Password
                </label>
                <input
                  type="password"
                  required
                  value={pwForm.currentPassword}
                  onChange={(e) => setPwForm({ ...pwForm, currentPassword: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-navy-700 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase tracking-wide text-slate-600">
                  New Password
                </label>
                <input
                  type="password"
                  required
                  minLength={8}
                  value={pwForm.newPassword}
                  onChange={(e) => setPwForm({ ...pwForm, newPassword: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-navy-700 focus:outline-none"
                />
              </div>
              <button
                type="submit"
                disabled={pwSaving}
                className="w-full rounded-xl border border-navy-900 bg-white py-2.5 text-sm font-semibold text-navy-900 hover:bg-navy-900 hover:text-white disabled:opacity-60"
              >
                {pwSaving ? 'Updating...' : 'Update Password'}
              </button>
            </>
          )}
        </form>
      </div>
    </div>
  );
}
