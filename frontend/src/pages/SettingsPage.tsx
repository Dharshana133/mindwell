import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, Check, LogOut, Palette, Shield, Trash2, User as UserIcon } from 'lucide-react';
import { PageHeader } from '../components/PageHeader';
import { useAuth } from '../context/AuthContext';
import { useTheme, type MindwellTheme } from '../context/ThemeContext';
import { api } from '../services/api';
import type { ChatMode } from '../types';

const THEME_OPTIONS: {
  id: MindwellTheme;
  label: string;
  desc: string;
  bgSwatch: string;
  accentSwatch: string;
}[] = [
  {
    id: 'midnight',
    label: 'Midnight Indigo',
    desc: 'Deep night & lavender',
    bgSwatch: '#10111F',
    accentSwatch: '#B8A0F5',
  },
  {
    id: 'forest',
    label: 'Emerald Forest',
    desc: 'Pine night & seafoam',
    bgSwatch: '#0B1916',
    accentSwatch: '#7AD3BE',
  },
  {
    id: 'rose',
    label: 'Warm Rose Dusk',
    desc: 'Plum night & dusty rose',
    bgSwatch: '#1C101A',
    accentSwatch: '#EA9CC3',
  },
  {
    id: 'paper',
    label: 'Warm Cream (Light)',
    desc: 'Soft daylight paper',
    bgSwatch: '#FAF7F2',
    accentSwatch: '#6D599B',
  },
];

export const SettingsPage: React.FC = () => {
  const { user, settings, refreshUser, setSettings, logout } = useAuth();
  const { theme, setTheme } = useTheme();
  const navigate = useNavigate();

  const [name, setName] = useState(user?.name || '');
  const [reminderEnabled, setReminderEnabled] = useState(settings?.daily_reminder_enabled ?? false);
  const [reminderTime, setReminderTime] = useState(settings?.daily_reminder_time || '20:00');
  const [chatMode, setChatMode] = useState<ChatMode>(settings?.preferred_chat_mode || 'listen');
  const [gentleAnimations, setGentleAnimations] = useState(settings?.gentle_animations ?? true);

  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [deletePassword, setDeletePassword] = useState('');
  const [deleteConfirm, setDeleteConfirm] = useState('');
  const [deletingAccount, setDeletingAccount] = useState(false);

  useEffect(() => {
    if (user) setName(user.name);
    if (settings) {
      setReminderEnabled(settings.daily_reminder_enabled);
      setReminderTime(settings.daily_reminder_time);
      setChatMode(settings.preferred_chat_mode);
      setGentleAnimations(settings.gentle_animations);
    }
  }, [user, settings]);

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setSavedMsg(null);
    try {
      const updated = await api.updateSettings({
        name: name.trim() || undefined,
        daily_reminder_enabled: reminderEnabled,
        daily_reminder_time: reminderTime,
        preferred_chat_mode: chatMode,
        gentle_animations: gentleAnimations,
      });
      setSettings(updated);
      await refreshUser();
      setSavedMsg('Your preferences have been saved.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update settings.');
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  const handleDeleteAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setDeletingAccount(true);
    try {
      await api.deleteAccount({
        password: deletePassword || undefined,
        confirmation: deleteConfirm,
      });
      await logout();
      navigate('/');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to delete account.');
    } finally {
      setDeletingAccount(false);
    }
  };

  return (
    <div className="lg:h-full lg:min-h-0 flex flex-col gap-3.5 max-w-6xl w-full">
      <PageHeader
        title="Settings"
        subtitle="Shape Mindwell to feel comfortable, private, and unhurried for you."
        actions={
          <div className="flex items-center gap-2">
            {error && (
              <span className="text-xs text-[var(--mw-accent-rose)] mw-surface px-3 py-1.5 rounded-full">
                {error}
              </span>
            )}
            {savedMsg && (
              <span className="text-xs text-[var(--mw-accent-teal)] mw-surface px-3 py-1.5 rounded-full inline-flex items-center gap-1.5">
                <Check className="w-3.5 h-3.5" />
                {savedMsg}
              </span>
            )}
          </div>
        }
      />

      <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        <form onSubmit={handleSaveSettings} className="lg:col-span-7 flex flex-col justify-between gap-3.5 min-h-0">
          {/* Profile Settings */}
          <section className="mw-card rounded-3xl p-4 sm:p-5 space-y-2.5">
            <div className="flex items-center gap-2">
              <UserIcon className="w-4 h-4 text-[var(--mw-accent-primary)]" />
              <h2 className="font-serif text-lg font-medium text-[var(--mw-text-primary)]">
                Profile Settings
              </h2>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-[var(--mw-text-secondary)] mb-1">
                  Display Name
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                  className="w-full px-3.5 py-2 rounded-xl mw-input text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[var(--mw-text-secondary)] mb-1">
                  Email
                </label>
                <input
                  type="email"
                  value={user?.email || ''}
                  disabled
                  className="w-full px-3.5 py-2 rounded-xl bg-[var(--mw-bg-sidebar)] border border-[var(--mw-border)] text-sm text-[var(--mw-text-muted)]"
                />
              </div>
            </div>
          </section>

          {/* Reminder Preferences */}
          <section className="mw-card rounded-3xl p-4 sm:p-5 space-y-2.5">
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <Bell className="w-4 h-4 text-[var(--mw-accent-gold)]" />
                  <h2 className="font-serif text-lg font-medium text-[var(--mw-text-primary)]">
                    Reminder Preferences
                  </h2>
                </div>
                <p className="text-xs text-[var(--mw-text-secondary)] mt-0.5">
                  Off by default. Shows a quiet, optional note around your chosen time—never streaks.
                </p>
              </div>
              <label className="inline-flex items-center cursor-pointer shrink-0">
                <input
                  type="checkbox"
                  checked={reminderEnabled}
                  onChange={(e) => setReminderEnabled(e.target.checked)}
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-[var(--mw-bg-surface)] border border-[var(--mw-border-strong)] rounded-full peer peer-checked:bg-[var(--mw-accent-primary)] relative after:content-[''] after:absolute after:top-0.5 after:left-0.5 after:bg-white after:rounded-full after:h-4.5 after:w-4.5 after:transition-all peer-checked:after:translate-x-5" />
              </label>
            </div>

            {reminderEnabled && (
              <div className="flex items-center gap-3">
                <label className="text-xs font-medium text-[var(--mw-text-secondary)]">
                  Preferred quiet time:
                </label>
                <input
                  type="time"
                  value={reminderTime}
                  onChange={(e) => setReminderTime(e.target.value)}
                  className="px-3 py-1 rounded-xl mw-input text-xs"
                />
              </div>
            )}
          </section>

          {/* Appearance & Companion Preferences */}
          <section className="mw-card rounded-3xl p-4 sm:p-5 space-y-3 flex-1 flex flex-col justify-between min-h-0">
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <Palette className="w-4 h-4 text-[var(--mw-accent-rose)]" />
                <h2 className="font-serif text-lg font-medium text-[var(--mw-text-primary)]">
                  Appearance &amp; Companion
                </h2>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {THEME_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setTheme(opt.id)}
                    className={`p-2.5 rounded-2xl border text-left transition cursor-pointer ${
                      theme === opt.id
                        ? 'bg-[var(--mw-bg-elevated)] border-[var(--mw-accent-primary)] ring-1 ring-[var(--mw-accent-primary)]'
                        : 'mw-surface hover:border-[var(--mw-border-strong)]'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 mb-1.5">
                      <span
                        className="w-4 h-4 rounded-full border border-white/25"
                        style={{ backgroundColor: opt.bgSwatch }}
                      />
                      <span
                        className="w-4 h-4 rounded-full"
                        style={{ backgroundColor: opt.accentSwatch }}
                      />
                    </div>
                    <p className="text-xs font-semibold text-[var(--mw-text-primary)] truncate">
                      {opt.label}
                    </p>
                    <p className="text-[10px] text-[var(--mw-text-muted)] truncate">{opt.desc}</p>
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <span className="text-xs font-medium text-[var(--mw-text-secondary)]">
                  Default Talk it out mode
                </span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setChatMode('listen')}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-semibold cursor-pointer ${
                      chatMode === 'listen'
                        ? 'bg-[var(--mw-accent-primary)] text-[var(--mw-on-primary)]'
                        : 'mw-surface text-[var(--mw-text-secondary)]'
                    }`}
                  >
                    Listen Mode
                  </button>
                  <button
                    type="button"
                    onClick={() => setChatMode('think')}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-semibold cursor-pointer ${
                      chatMode === 'think'
                        ? 'bg-[var(--mw-accent-teal)] text-[var(--mw-on-primary)]'
                        : 'mw-surface text-[var(--mw-text-secondary)]'
                    }`}
                  >
                    Help Me Think Mode
                  </button>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={gentleAnimations}
                  onChange={(e) => setGentleAnimations(e.target.checked)}
                  className="accent-[var(--mw-accent-primary)] w-4 h-4"
                />
                <span className="text-xs text-[var(--mw-text-secondary)]">
                  Subtle transitions &amp; jar animations
                </span>
              </label>

              <button
                type="submit"
                disabled={saving}
                className="px-5 py-2 rounded-full mw-btn-primary text-xs sm:text-sm font-semibold hover:opacity-95 disabled:opacity-50 cursor-pointer"
              >
                {saving ? 'Saving...' : 'Save Preferences'}
              </button>
            </div>
          </section>
        </form>

        {/* Right Column: Privacy + Account + Logout + Deletion */}
        <div className="lg:col-span-5 flex flex-col justify-between gap-4 min-h-0">
          <section className="mw-card rounded-3xl p-5 space-y-2.5 flex-1">
            <div className="flex items-center gap-2">
              <Shield className="w-4 h-4 text-[var(--mw-accent-teal)]" />
              <h2 className="font-serif text-lg font-medium text-[var(--mw-text-primary)]">
                Privacy Settings
              </h2>
            </div>
            <p className="text-xs sm:text-sm text-[var(--mw-text-secondary)] leading-relaxed">
              Your entries, letters, memories, and conversations are stored per-account with bcrypt-hashed passwords and server-side ownership checks on every request.
            </p>
            <p className="text-xs sm:text-sm text-[var(--mw-text-secondary)] leading-relaxed">
              Journal entries and unsent letters are never sent to the AI automatically unless you explicitly choose <em>Share with Talk it out</em>.
            </p>
          </section>

          <section className="mw-card rounded-3xl p-5 space-y-4">
            <h2 className="font-serif text-lg font-medium text-[var(--mw-text-primary)]">
              Account Settings
            </h2>

            <div className="flex items-center justify-between gap-3 pb-3 border-b border-[var(--mw-border)]">
              <div>
                <p className="text-sm font-medium text-[var(--mw-text-primary)]">Sign out of Mindwell</p>
                <p className="text-xs text-[var(--mw-text-muted)]">Clear your session on this device.</p>
              </div>
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full mw-surface text-xs font-medium text-[var(--mw-text-primary)] hover:border-[var(--mw-border-strong)] transition cursor-pointer shrink-0"
              >
                <LogOut className="w-3.5 h-3.5" />
                Sign out
              </button>
            </div>

            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-sm font-medium text-[var(--mw-accent-rose)]">Delete account</p>
                <p className="text-xs text-[var(--mw-text-secondary)]">
                  Permanently removes all writing, memories, and chats.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDeleteModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full mw-surface text-[var(--mw-accent-rose)] text-xs font-medium hover:border-[var(--mw-accent-rose)] transition cursor-pointer shrink-0"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Delete
              </button>
            </div>
          </section>
        </div>
      </div>

      {deleteModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/65 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleDeleteAccount}
            className="mw-card rounded-3xl max-w-md w-full p-6 sm:p-7 space-y-4"
          >
            <h3 className="font-serif text-2xl font-medium text-[var(--mw-accent-rose)]">
              Permanently delete your Mindwell account?
            </h3>
            <p className="text-sm text-[var(--mw-text-secondary)]">
              This action cannot be undone. All of your private writing, letters, memories, and conversations will be deleted immediately.
            </p>

            <div>
              <label className="block text-xs font-medium text-[var(--mw-text-secondary)] mb-1">
                Confirm your password
              </label>
              <input
                type="password"
                required
                value={deletePassword}
                onChange={(e) => setDeletePassword(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl mw-input text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[var(--mw-text-secondary)] mb-1">
                Type <strong>DELETE</strong> to confirm
              </label>
              <input
                type="text"
                required
                value={deleteConfirm}
                onChange={(e) => setDeleteConfirm(e.target.value)}
                placeholder="DELETE"
                className="w-full px-3.5 py-2 rounded-xl mw-input text-sm"
              />
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setDeleteModalOpen(false)}
                className="px-4 py-2 rounded-full text-sm text-[var(--mw-text-secondary)] hover:bg-[var(--mw-bg-surface)] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={deletingAccount || deleteConfirm.trim().toUpperCase() !== 'DELETE'}
                className="px-5 py-2 rounded-full bg-[var(--mw-accent-rose)] text-[var(--mw-on-primary)] text-sm font-semibold hover:opacity-90 disabled:opacity-45 cursor-pointer"
              >
                {deletingAccount ? 'Deleting...' : 'Delete Permanently'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
