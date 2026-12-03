import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, Check, Shield, Trash2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import type { ChatMode } from '../types';

export const SettingsPage: React.FC = () => {
  const { user, settings, refreshUser, setSettings, logout } = useAuth();
  const navigate = useNavigate();

  const [name, setName] = useState(user?.name || '');
  const [reminderEnabled, setReminderEnabled] = useState(settings?.daily_reminder_enabled ?? false);
  const [reminderTime, setReminderTime] = useState(settings?.daily_reminder_time || '20:00');
  const [chatMode, setChatMode] = useState<ChatMode>(settings?.preferred_chat_mode || 'listen');
  const [gentleAnimations, setGentleAnimations] = useState(settings?.gentle_animations ?? true);

  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Account deletion state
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
    <div className="h-full min-h-0 flex flex-col gap-4 overflow-hidden">
      <div className="shrink-0 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="font-serif text-2xl sm:text-3xl font-medium text-[#2E2925]">Settings</h1>
          <p className="text-xs text-[#726961]">
            Shape Mindwell to feel comfortable and unhurried for you.
          </p>
        </div>
        <div className="flex items-center gap-3">
          {error && <span className="text-xs text-[#8F5558] bg-[#F6E9E9] px-3 py-1.5 rounded-full">{error}</span>}
          {savedMsg && (
            <span className="text-xs text-[#3B5244] bg-[#E8F0EB] px-3 py-1.5 rounded-full inline-flex items-center gap-1.5">
              <Check className="w-3.5 h-3.5" />
              {savedMsg}
            </span>
          )}
        </div>
      </div>

      <div className="flex-1 min-h-0 overflow-y-auto lg:overflow-hidden grid grid-cols-1 lg:grid-cols-2 gap-4 content-start">
        <form onSubmit={handleSaveSettings} className="space-y-4">
          {/* Profile */}
          <section className="bg-white/90 border border-[#EAE2D6] rounded-3xl p-5 space-y-3">
            <h2 className="font-serif text-lg font-medium text-[#2E2925]">Personal Profile</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-[#726961] mb-1">Display Name</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                  className="w-full px-3.5 py-2 rounded-xl bg-[#FAF7F2] border border-[#EAE2D6] text-sm focus:outline-none focus:border-[#8D81AC]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#726961] mb-1">Email</label>
                <input
                  type="email"
                  value={user?.email || ''}
                  disabled
                  className="w-full px-3.5 py-2 rounded-xl bg-[#F4EFE7] border border-[#EAE2D6] text-sm text-[#968D84]"
                />
              </div>
            </div>
          </section>

          {/* Gentle Reminders */}
          <section className="bg-white/90 border border-[#EAE2D6] rounded-3xl p-5 space-y-3">
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <Bell className="w-4 h-4 text-[#8D81AC]" />
                  <h2 className="font-serif text-lg font-medium text-[#2E2925]">Gentle Reminders</h2>
                </div>
                <p className="text-xs text-[#726961] mt-1">
                  Off by default. Shows a quiet, optional note around your chosen time—no streaks or missed-day warnings.
                </p>
              </div>
              <label className="inline-flex items-center cursor-pointer shrink-0">
                <input
                  type="checkbox"
                  checked={reminderEnabled}
                  onChange={(e) => setReminderEnabled(e.target.checked)}
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-[#EAE2D6] rounded-full peer peer-checked:bg-[#6F8D7B] relative after:content-[''] after:absolute after:top-0.5 after:left-0.5 after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:after:translate-x-5" />
              </label>
            </div>

            {reminderEnabled && (
              <div className="flex items-center gap-3 pt-1">
                <label className="text-xs font-medium text-[#726961]">Preferred quiet time:</label>
                <input
                  type="time"
                  value={reminderTime}
                  onChange={(e) => setReminderTime(e.target.value)}
                  className="px-3 py-1.5 rounded-xl bg-[#FAF7F2] border border-[#EAE2D6] text-xs"
                />
              </div>
            )}
          </section>

          {/* Preferences */}
          <section className="bg-white/90 border border-[#EAE2D6] rounded-3xl p-5 space-y-3">
            <h2 className="font-serif text-lg font-medium text-[#2E2925]">Companion &amp; Comfort</h2>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-medium text-[#726961]">Default Talk it out mode</span>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setChatMode('listen')}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-medium cursor-pointer ${
                    chatMode === 'listen'
                      ? 'bg-[#8D81AC] text-white'
                      : 'bg-[#F4EFE7] text-[#4B443E]'
                  }`}
                >
                  Listen Mode
                </button>
                <button
                  type="button"
                  onClick={() => setChatMode('think')}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-medium cursor-pointer ${
                    chatMode === 'think'
                      ? 'bg-[#6F8D7B] text-white'
                      : 'bg-[#F4EFE7] text-[#4B443E]'
                  }`}
                >
                  Help Me Think Mode
                </button>
              </div>
            </div>

            <label className="flex items-center justify-between pt-1 cursor-pointer">
              <span className="text-xs text-[#4B443E]">Enable gentle transitions and animations</span>
              <input
                type="checkbox"
                checked={gentleAnimations}
                onChange={(e) => setGentleAnimations(e.target.checked)}
                className="accent-[#6F8D7B] w-4 h-4"
              />
            </label>

            <div className="pt-2 flex justify-end">
              <button
                type="submit"
                disabled={saving}
                className="px-5 py-2 rounded-full bg-[#6F8D7B] text-white text-xs sm:text-sm font-medium hover:bg-[#577362] disabled:opacity-50 cursor-pointer"
              >
                {saving ? 'Saving...' : 'Save Preferences'}
              </button>
            </div>
          </section>
        </form>

        {/* Right Column: Privacy & Account Deletion */}
        <section className="bg-white/90 border border-[#EAE2D6] rounded-3xl p-5 sm:p-6 flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <Shield className="w-4 h-4 text-[#7091AA]" />
              <h2 className="font-serif text-lg font-medium text-[#2E2925]">Privacy &amp; Data</h2>
            </div>
            <p className="text-sm text-[#6B635B] leading-relaxed">
              Your entries, letters, memories, and conversations are stored per-account with bcrypt-hashed passwords and server-side ownership checks on every request.
            </p>
            <p className="text-sm text-[#6B635B] leading-relaxed">
              Journal entries and unsent letters are never sent to the AI automatically unless you explicitly choose <em>Share this entry with Talk it out</em>.
            </p>
          </div>

          <div className="pt-4 border-t border-[#EAE2D6]/70 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <p className="text-sm font-medium text-[#8F5558]">Delete account and all data</p>
              <p className="text-xs text-[#726961] mt-0.5">
                Permanently removes your profile, journal entries, letters, chats, memories, and uploaded images.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setDeleteModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#F6E9E9] text-[#8F5558] text-xs font-medium hover:bg-[#ECD4D5] transition cursor-pointer shrink-0"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Delete Account
            </button>
          </div>
        </section>
      </div>

      {deleteModalOpen && (
        <div className="fixed inset-0 z-50 bg-[#2E2925]/40 backdrop-blur-[2px] flex items-center justify-center p-4">
          <form
            onSubmit={handleDeleteAccount}
            className="bg-[#FAF7F2] border border-[#ECD4D5] rounded-3xl max-w-md w-full p-6 sm:p-7 space-y-4 shadow-xl"
          >
            <h3 className="font-serif text-xl font-medium text-[#8F5558]">
              Permanently delete your Mindwell account?
            </h3>
            <p className="text-sm text-[#6B635B]">
              This action cannot be undone. All of your private writing, letters, memories, and conversations will be deleted immediately.
            </p>

            <div>
              <label className="block text-xs font-medium text-[#726961] mb-1">
                Confirm your password
              </label>
              <input
                type="password"
                required
                value={deletePassword}
                onChange={(e) => setDeletePassword(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl bg-white border border-[#EAE2D6] text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#726961] mb-1">
                Type <strong>DELETE</strong> to confirm
              </label>
              <input
                type="text"
                required
                value={deleteConfirm}
                onChange={(e) => setDeleteConfirm(e.target.value)}
                placeholder="DELETE"
                className="w-full px-3.5 py-2 rounded-xl bg-white border border-[#EAE2D6] text-sm"
              />
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setDeleteModalOpen(false)}
                className="px-4 py-2 rounded-full text-sm text-[#726961] hover:bg-[#F4EFE7] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={deletingAccount || deleteConfirm.trim().toUpperCase() !== 'DELETE'}
                className="px-5 py-2 rounded-full bg-[#8F5558] text-white text-sm font-medium hover:bg-[#7A4447] disabled:opacity-45 cursor-pointer"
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
