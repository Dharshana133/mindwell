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
  SunMedium,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { QuickVentModal } from './QuickVentModal';

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Dashboard', icon: Home },
  { to: '/journal', label: 'Journal', icon: BookOpen },
  { to: '/talk', label: 'Talk it out', icon: MessageCircleHeart },
  { to: '/reminders', label: 'A Little Reminder', icon: Sparkles },
  { to: '/comfort', label: 'Comfort Corner', icon: SunMedium },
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

  const SidebarContent = (
    <div className="flex flex-col h-full px-4 py-6">
      <div className="px-3 mb-6">
        <NavLink to="/dashboard" className="block" onClick={() => setMobileOpen(false)}>
          <span className="font-serif text-2xl font-medium tracking-tight text-[#2E2925]">
            Mindwell
          </span>
          <p className="text-xs text-[#726961] mt-1">A little space for everything you feel.</p>
        </NavLink>
      </div>

      <button
        type="button"
        onClick={() => {
          setMobileOpen(false);
          setQuickVentOpen(true);
        }}
        className="mx-2 mb-5 flex items-center justify-center gap-2 px-4 py-2.5 rounded-2xl bg-[#E8F0EB] hover:bg-[#D2E1D7] text-[#3B5244] text-sm font-medium transition cursor-pointer shadow-xs"
      >
        <Feather className="w-4 h-4" />
        Just Let Me Write
      </button>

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

      <div className="pt-4 mt-4 border-t border-[#EAE2D6]">
        {user && (
          <div className="px-3 py-2 mb-2">
            <p className="text-sm font-medium text-[#2E2925] truncate">{user.name}</p>
            <p className="text-xs text-[#968D84] truncate">{user.email}</p>
          </div>
        )}
        <button
          type="button"
          onClick={handleLogout}
          className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm text-[#726961] hover:bg-[#F6E9E9] hover:text-[#8F5558] transition cursor-pointer"
        >
          <LogOut className="w-4 h-4" />
          <span>Sign out</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#FAF7F2] text-[#2E2925] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 border-r border-[#EAE2D6] bg-[#FAF7F2]/95 sticky top-0 h-screen">
        {SidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 lg:hidden flex">
          <div
            className="fixed inset-0 bg-[#2E2925]/25 backdrop-blur-[2px]"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative w-72 max-w-[85vw] bg-[#FAF7F2] h-full border-r border-[#EAE2D6] shadow-xl z-10">
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              aria-label="Close navigation"
              className="absolute top-4 right-4 p-2 rounded-full text-[#726961] hover:bg-[#F4EFE7]"
            >
              <X className="w-5 h-5" />
            </button>
            {SidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Mobile Top Bar */}
        <header className="lg:hidden flex items-center justify-between px-4 py-3.5 border-b border-[#EAE2D6] bg-[#FAF7F2]/95 sticky top-0 z-30 backdrop-blur-sm">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            aria-label="Open navigation"
            className="p-2 rounded-xl text-[#4B443E] hover:bg-[#F4EFE7]"
          >
            <Menu className="w-5 h-5" />
          </button>
          <span className="font-serif text-lg font-medium text-[#2E2925]">Mindwell</span>
          <button
            type="button"
            onClick={() => setQuickVentOpen(true)}
            className="p-2 rounded-xl bg-[#E8F0EB] text-[#3B5244]"
            aria-label="Just Let Me Write"
          >
            <Feather className="w-4 h-4" />
          </button>
        </header>

        {showGentleReminder && (
          <div className="mx-4 sm:mx-8 mt-4 px-4 py-3 rounded-2xl bg-[#EEEAF5]/80 border border-[#DDD6EA] flex items-center justify-between gap-3 text-sm text-[#4E4469]">
            <div className="flex items-center gap-2.5">
              <Bell className="w-4 h-4 shrink-0" />
              <span>
                Whenever you feel like it, your quiet space is here for a few honest lines—no pressure at all.
              </span>
            </div>
            <button
              type="button"
              onClick={() => setReminderDismissed(true)}
              className="text-xs underline shrink-0 hover:opacity-80 cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        )}

        <main className="flex-1 px-4 sm:px-8 lg:px-10 py-6 sm:py-8 max-w-6xl w-full mx-auto">
          {children}
        </main>
      </div>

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
