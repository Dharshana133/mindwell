import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, Check, LogOut, Palette, Shield, Trash2, User as UserIcon } from 'lucide-react';
import { PageHeader } from '../components/PageHeader';
import { useAuth } from '../context/AuthContext';
import { useTheme, type MindwellTheme } from '../context/ThemeContext';
import { api } from '../services/api';
import type { ChatMode } from '../types';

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
    <div className="max-w-5xl space-y-6">
      <PageHeader
        title="Settings"
        subtitle="Shape Mindwell to feel comfortable, private, and unhurried for you."
      />

      {error && (
        <div className="p-3.5 rounded-2xl bg-[#E4A6C8]/12 border border-[#E4A6C8]/30 text-sm text-[#E4A6C8]">
          {error}
        </div>
      )}
      {savedMsg && (
        <div className="p-3.5 rounded-2xl bg-[#8BCFC1]/14 border border-[#8BCFC1]/30 text-sm text-[#8BCFC1] flex items-center gap-2">
          <Check className="w-4 h-4" />
          {savedMsg}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <form onSubmit={handleSaveSettings} className="lg:col-span-7 space-y-6">
          {/* Profile Settings */}
          <section className="mw-card rounded-3xl p-6 space-y-4">
            <div className="flex items-center gap-2">
              <UserIcon className="w-4 h-4 text-[#B8A0F5]" />
              <h2 className="font-serif text-xl font-medium text-[#F5F2FA]">Profile Settings</h2>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#B5B2C5] mb-1.5">Display Name</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                  className="w-full px-4 py-2.5 rounded-xl bg-[var(--mw-bg-surface)] border border-[#B8A0F5]/20 text-sm text-[#F5F2FA] focus:outline-none focus:border-[#B8A0F5]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#B5B2C5] mb-1.5">Email</label>
                <input
                  type="email"
                  value={user?.email || ''}
                  disabled
                  className="w-full px-4 py-2.5 rounded-xl bg-[#15162A] border border-[#B8A0F5]/12 text-sm text-[#84819B]"
                />
              </div>
            </div>
          </section>

          {/* Reminder Preferences */}
          <section className="mw-card rounded-3xl p-6 space-y-4">
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <Bell className="w-4 h-4 text-[#F0CD83]" />
                  <h2 className="font-serif text-xl font-medium text-[#F5F2FA]">
                    Reminder Preferences
                  </h2>
                </div>
                <p className="text-xs text-[#B5B2C5] mt-1">
                  Off by default. Shows a quiet, optional note around your chosen time—never streaks or missed-day warnings.
                </p>
              </div>
              <label className="inline-flex items-center cursor-pointer shrink-0">
                <input
                  type="checkbox"
                  checked={reminderEnabled}
                  onChange={(e) => setReminderEnabled(e.target.checked)}
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-[#222440] border border-[#B8A0F5]/25 rounded-full peer peer-checked:bg-[#B8A0F5] relative after:content-[''] after:absolute after:top-0.5 after:left-0.5 after:bg-[#F5F2FA] after:rounded-full after:h-4.5 after:w-4.5 after:transition-all peer-checked:after:translate-x-5" />
              </label>
            </div>

            {reminderEnabled && (
              <div className="flex items-center gap-3 pt-1">
                <label className="text-xs font-medium text-[#B5B2C5]">Preferred quiet time:</label>
                <input
                  type="time"
                  value={reminderTime}
                  onChange={(e) => setReminderTime(e.target.value)}
                  className="px-3.5 py-1.5 rounded-xl bg-[var(--mw-bg-surface)] border border-[#B8A0F5]/20 text-sm text-[#F5F2FA]"
                />
              </div>
            )}
          </section>

          {/* Appearance & Companion Preferences */}
          <section className="mw-card rounded-3xl p-6 space-y-5">
            <div className="flex items-center gap-2">
              <Palette className="w-4 h-4 text-[#E4A6C8]" />
              <h2 className="font-serif text-xl font-medium text-[#F5F2FA]">
                Appearance Preferences
              </h2>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#B5B2C5] mb-2">
                Dark Sanctuary Theme
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {[
                  {
                    id: 'midnight' as MindwellTheme,
                    label: 'Midnight Sanctuary',
                    desc: 'Deep cosmic indigo (#10111F)',
                    swatch: 'bg-[#10111F] border-[#B8A0F5]',
                  },
                  {
                    id: 'twilight' as MindwellTheme,
                    label: 'Twilight Slate',
                    desc: 'Softer dusk indigo (#141726)',
                    swatch: 'bg-[#141726] border-[#C3AEFA]',
                  },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setTheme(opt.id)}
                    className={`p-3.5 rounded-2xl border text-left transition cursor-pointer flex items-center gap-3 ${
                      theme === opt.id
                        ? 'bg-[#B8A0F5]/14 border-[#B8A0F5]/45'
                        : 'mw-surface hover:border-[#B8A0F5]/30'
                    }`}
                  >
                    <span className={`w-6 h-6 rounded-full border-2 shrink-0 ${opt.swatch}`} />
                    <div>
                      <p className="text-xs font-semibold text-[#F5F2FA]">{opt.label}</p>
                      <p className="text-[11px] text-[#84819B]">{opt.desc}</p>
                    </div>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#B5B2C5] mb-2">
                Default Talk it out mode
              </label>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setChatMode('listen')}
                  className={`px-4 py-2 rounded-full text-xs font-semibold cursor-pointer ${
                    chatMode === 'listen'
                      ? 'bg-[#B8A0F5] text-[#10111F]'
                      : 'mw-surface text-[#B5B2C5]'
                  }`}
                >
                  Listen Mode
                </button>
                <button
                  type="button"
                  onClick={() => setChatMode('think')}
                  className={`px-4 py-2 rounded-full text-xs font-semibold cursor-pointer ${
                    chatMode === 'think'
                      ? 'bg-[#8BCFC1] text-[#10111F]'
                      : 'mw-surface text-[#B5B2C5]'
                  }`}
                >
                  Help Me Think Mode
                </button>
              </div>
            </div>

            <label className="flex items-center justify-between pt-1 cursor-pointer">
              <span className="text-sm text-[#B5B2C5]">
                Enable subtle page transitions and jar animations
              </span>
              <input
                type="checkbox"
                checked={gentleAnimations}
                onChange={(e) => setGentleAnimations(e.target.checked)}
                className="accent-[#B8A0F5] w-4 h-4"
              />
            </label>

            <div className="pt-2 flex justify-end">
              <button
                type="submit"
                disabled={saving}
                className="px-6 py-2.5 rounded-full bg-gradient-to-r from-[#B8A0F5] to-[#E4A6C8] text-[#10111F] text-sm font-semibold hover:opacity-95 disabled:opacity-50 cursor-pointer"
              >
                {saving ? 'Saving...' : 'Save Preferences'}
              </button>
            </div>
          </section>
        </form>

        {/* Right Column: Privacy + Account + Logout + Deletion */}
        <div className="lg:col-span-5 space-y-6">
          <section className="mw-card rounded-3xl p-6 space-y-3">
            <div className="flex items-center gap-2">
              <Shield className="w-4 h-4 text-[#8BCFC1]" />
              <h2 className="font-serif text-xl font-medium text-[#F5F2FA]">Privacy Settings</h2>
            </div>
            <p className="text-sm text-[#B5B2C5] leading-relaxed">
              Your entries, letters, memories, and conversations are stored per-account with bcrypt-hashed passwords and server-side ownership checks on every request.
            </p>
            <p className="text-sm text-[#B5B2C5] leading-relaxed">
              Journal entries and unsent letters are never sent to the AI automatically unless you explicitly choose <em>Share with Talk it out</em>.
            </p>
          </section>

          <section className="mw-card rounded-3xl p-6 space-y-5">
            <h2 className="font-serif text-xl font-medium text-[#F5F2FA]">Account Settings</h2>

            <div className="flex items-center justify-between gap-3 pb-4 border-b border-[#B8A0F5]/14">
              <div>
                <p className="text-sm font-medium text-[#F5F2FA]">Sign out of Mindwell</p>
                <p className="text-xs text-[#84819B]">Clear your session token on this device.</p>
              </div>
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full mw-surface text-xs font-medium text-[#F5F2FA] hover:border-[#B8A0F5]/40 transition cursor-pointer shrink-0"
              >
                <LogOut className="w-3.5 h-3.5" />
                Sign out
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <p className="text-sm font-medium text-[#E4A6C8]">Delete account and all data</p>
                <p className="text-xs text-[#B5B2C5] mt-0.5">
                  Permanently removes your profile, journal entries, letters, chats, memories, and uploaded images.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDeleteModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#E4A6C8]/15 border border-[#E4A6C8]/30 text-[#E4A6C8] text-xs font-medium hover:bg-[#E4A6C8]/25 transition cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Delete Account
              </button>
            </div>
          </section>
        </div>
      </div>

      {deleteModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/65 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleDeleteAccount}
            className="mw-card border-[#E4A6C8]/35 rounded-3xl max-w-md w-full p-6 sm:p-7 space-y-4"
          >
            <h3 className="font-serif text-2xl font-medium text-[#E4A6C8]">
              Permanently delete your Mindwell account?
            </h3>
            <p className="text-sm text-[#B5B2C5]">
              This action cannot be undone. All of your private writing, letters, memories, and conversations will be deleted immediately.
            </p>

            <div>
              <label className="block text-xs font-medium text-[#B5B2C5] mb-1">
                Confirm your password
              </label>
              <input
                type="password"
                required
                value={deletePassword}
                onChange={(e) => setDeletePassword(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl bg-[var(--mw-bg-surface)] border border-[#B8A0F5]/20 text-sm text-[#F5F2FA]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#B5B2C5] mb-1">
                Type <strong>DELETE</strong> to confirm
              </label>
              <input
                type="text"
                required
                value={deleteConfirm}
                onChange={(e) => setDeleteConfirm(e.target.value)}
                placeholder="DELETE"
                className="w-full px-3.5 py-2 rounded-xl bg-[var(--mw-bg-surface)] border border-[#B8A0F5]/20 text-sm text-[#F5F2FA]"
              />
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setDeleteModalOpen(false)}
                className="px-4 py-2 rounded-full text-sm text-[#B5B2C5] hover:bg-[#222440] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={deletingAccount || deleteConfirm.trim().toUpperCase() !== 'DELETE'}
                className="px-5 py-2 rounded-full bg-[#E4A6C8] text-[#10111F] text-sm font-semibold hover:opacity-90 disabled:opacity-45 cursor-pointer"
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
