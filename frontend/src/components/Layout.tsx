import React, { useEffect, useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  Bell,
  BookOpen,
  Feather,
  HeartHandshake,
  Home,
  LogOut,
  Menu,
  MessageCircleHeart,
  Settings,
  Sparkles,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { QuickVentModal } from './QuickVentModal';

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Dashboard', icon: Home },
  { to: '/journal', label: 'Journal', icon: BookOpen },
  { to: '/talk', label: 'Talk it out', icon: MessageCircleHeart },
  { to: '/reminders', label: 'A Little Reminder', icon: Sparkles },
  { to: '/my-space', label: 'My Space', icon: HeartHandshake },
  { to: '/settings', label: 'Settings', icon: Settings },
];

export const Layout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, settings, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [quickVentOpen, setQuickVentOpen] = useState(false);
  const [reminderDismissed, setReminderDismissed] = useState(false);
  const [nowMinutes, setNowMinutes] = useState(() => {
    const now = new Date();
    return now.getHours() * 60 + now.getMinutes();
  });

  useEffect(() => {
    if (!settings?.daily_reminder_enabled || reminderDismissed) {
      return;
    }
    const timer = setInterval(() => {
      const now = new Date();
      setNowMinutes(now.getHours() * 60 + now.getMinutes());
    }, 60000);
    return () => clearInterval(timer);
  }, [settings?.daily_reminder_enabled, reminderDismissed]);

  const showGentleReminder = (() => {
    if (!settings?.daily_reminder_enabled || reminderDismissed) return false;
    const [h, m] = settings.daily_reminder_time.split(':').map(Number);
    return Math.abs(nowMinutes - (h * 60 + m)) <= 30;
  })();

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  return (
    <div className="h-screen w-full overflow-hidden bg-[#FAF7F2] text-[#2E2925] flex flex-col">
      {/* Top Navigation Bar with Horizontal Tabs */}
      <header className="shrink-0 border-b border-[#EAE2D6] bg-[#FAF7F2]/95 backdrop-blur-sm z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-15 flex items-center justify-between gap-3">
          {/* Left: Brand + Mobile Menu Button */}
          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation"
              className="lg:hidden p-2 rounded-xl text-[#4B443E] hover:bg-[#F4EFE7]"
            >
              <Menu className="w-5 h-5" />
            </button>
            <NavLink to="/dashboard" className="flex items-baseline gap-2.5">
              <span className="font-serif text-xl sm:text-2xl font-medium tracking-tight text-[#2E2925]">
                Mindwell
              </span>
              <span className="hidden xl:inline text-xs text-[#968D84]">
                A little space for everything you feel.
              </span>
            </NavLink>
          </div>

          {/* Center: Top Navigation Tabs */}
          <nav className="hidden lg:flex items-center gap-1 bg-[#F4EFE7]/80 p-1 rounded-full border border-[#EAE2D6]">
            {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
              <NavLink
                key={to}
                to={to}
                className={({ isActive }) =>
                  `flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-medium transition whitespace-nowrap ${
                    isActive
                      ? 'bg-[#EEEAF5] text-[#4E4469] shadow-2xs'
                      : 'text-[#6B635B] hover:text-[#2E2925] hover:bg-white/60'
                  }`
                }
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span>{label}</span>
              </NavLink>
            ))}
          </nav>

          {/* Right: Quick Vent + User + Sign out */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setQuickVentOpen(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#E8F0EB] hover:bg-[#D2E1D7] text-[#3B5244] text-xs font-medium transition cursor-pointer"
            >
              <Feather className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Just Let Me Write</span>
            </button>

            {user && (
              <span className="hidden md:inline text-xs text-[#726961] max-w-[110px] truncate px-1">
                {user.name}
              </span>
            )}

            <button
              type="button"
              onClick={handleLogout}
              title="Sign out"
              aria-label="Sign out"
              className="p-2 rounded-full text-[#726961] hover:bg-[#F6E9E9] hover:text-[#8F5558] transition cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 lg:hidden flex">
          <div
            className="fixed inset-0 bg-[#2E2925]/25 backdrop-blur-[2px]"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative w-72 max-w-[85vw] bg-[#FAF7F2] h-full border-r border-[#EAE2D6] shadow-xl z-10 p-5 flex flex-col">
            <div className="flex items-center justify-between mb-6">
              <span className="font-serif text-xl font-medium text-[#2E2925]">Mindwell</span>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                aria-label="Close navigation"
                className="p-2 rounded-full text-[#726961] hover:bg-[#F4EFE7]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 space-y-1">
              {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
                <NavLink
                  key={to}
                  to={to}
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) =>
                    `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm transition ${
                      isActive
                        ? 'bg-[#EEEAF5] text-[#4E4469] font-medium'
                        : 'text-[#6B635B] hover:bg-[#F4EFE7] hover:text-[#2E2925]'
                    }`
                  }
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{label}</span>
                </NavLink>
              ))}
            </nav>
            <button
              type="button"
              onClick={handleLogout}
              className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm text-[#8F5558] hover:bg-[#F6E9E9] transition cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              <span>Sign out</span>
            </button>
          </aside>
        </div>
      )}

      {showGentleReminder && (
        <div className="shrink-0 mx-4 sm:mx-6 mt-2.5 px-4 py-2 rounded-2xl bg-[#EEEAF5]/80 border border-[#DDD6EA] flex items-center justify-between gap-3 text-xs text-[#4E4469]">
          <div className="flex items-center gap-2">
            <Bell className="w-3.5 h-3.5 shrink-0" />
            <span>
              Whenever you feel like it, your quiet space is here for a few honest lines—no pressure at all.
            </span>
          </div>
          <button
            type="button"
            onClick={() => setReminderDismissed(true)}
            className="underline shrink-0 hover:opacity-80 cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Single-Page Viewport Container (no outer page vertical scroll) */}
      <main className="flex-1 min-h-0 overflow-hidden px-4 sm:px-6 py-4 max-w-7xl w-full mx-auto flex flex-col">
        {children}
      </main>

      <QuickVentModal
        open={quickVentOpen}
        onClose={() => setQuickVentOpen(false)}
        onSaved={() => {
          window.dispatchEvent(new CustomEvent('mindwell:journal-updated'));
        }}
      />
    </div>
  );
};
