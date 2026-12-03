import React, { useEffect, useState } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Bell,
  BookOpen,
  Feather,
  Heart,
  Home,
  LogOut,
  Menu,
  MessageCircleHeart,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Settings,
  Sparkles,
  Stars,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { MindwellLogo } from './MindwellLogo';
import { QuickVentModal } from './QuickVentModal';

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Dashboard', icon: Home },
  { to: '/journal', label: 'Journal', icon: BookOpen },
  { to: '/talk', label: 'Talk it out', icon: MessageCircleHeart },
  { to: '/reminders', label: 'A Little Reminder', icon: Sparkles },
  { to: '/little-things', label: 'The Little Things', icon: Stars },
  { to: '/comfort', label: 'Comfort Corner', icon: Moon },
  { to: '/my-space', label: 'My Space', icon: Heart },
  { to: '/settings', label: 'Settings', icon: Settings },
];

const SIDEBAR_COLLAPSED_KEY = 'mindwell_sidebar_collapsed';

export const Layout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, settings, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState<boolean>(() => {
    return localStorage.getItem(SIDEBAR_COLLAPSED_KEY) === 'true';
  });
  const [quickVentOpen, setQuickVentOpen] = useState(false);
  const [reminderDismissed, setReminderDismissed] = useState(false);
  const [nowMinutes, setNowMinutes] = useState(() => {
    const now = new Date();
    return now.getHours() * 60 + now.getMinutes();
  });

  useEffect(() => {
    localStorage.setItem(SIDEBAR_COLLAPSED_KEY, String(collapsed));
  }, [collapsed]);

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

  const userInitial = user?.name?.trim().charAt(0).toUpperCase() || 'M';

  const renderSidebarContent = (isCompact: boolean, isMobile = false) => (
    <div className="flex flex-col h-full px-3 py-5">
      {/* Brand + Collapse Control */}
      <div className={`flex items-center ${isCompact ? 'justify-center' : 'justify-between px-2'} mb-6`}>
        <NavLink
          to="/dashboard"
          onClick={() => setMobileOpen(false)}
          className="focus:outline-none rounded-xl"
          title="Mindwell"
        >
          <MindwellLogo compact={isCompact} size="sm" />
        </NavLink>

        {!isMobile && (
          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            aria-label={isCompact ? 'Expand sidebar' : 'Collapse sidebar'}
            title={isCompact ? 'Expand sidebar' : 'Compact sidebar'}
            className="p-1.5 rounded-lg text-[#B5B2C5] hover:text-[#F5F2FA] hover:bg-[#222440] transition cursor-pointer"
          >
            {isCompact ? <PanelLeftOpen className="w-4 h-4" /> : <PanelLeftClose className="w-4 h-4" />}
          </button>
        )}
      </div>

      {/* Quick Vent Button */}
      <button
        type="button"
        onClick={() => {
          setMobileOpen(false);
          setQuickVentOpen(true);
        }}
        title="Just Let Me Write"
        className={`mb-5 flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#B8A0F5]/20 to-[#E4A6C8]/20 hover:from-[#B8A0F5]/30 hover:to-[#E4A6C8]/30 border border-[#B8A0F5]/30 text-[#F5F2FA] text-xs font-medium transition cursor-pointer ${
          isCompact ? 'p-2.5 mx-auto' : 'px-3.5 py-2.5 mx-1'
        }`}
      >
        <Feather className="w-4 h-4 text-[#F0CD83] shrink-0" />
        {!isCompact && <span>Just Let Me Write</span>}
      </button>

      {/* Primary Navigation */}
      <nav className="flex-1 space-y-1 overflow-y-auto pr-0.5" aria-label="Main navigation">
        {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            title={isCompact ? label : undefined}
            onClick={() => setMobileOpen(false)}
            className={({ isActive }) =>
              `group flex items-center ${
                isCompact ? 'justify-center px-2 py-2.5' : 'gap-3 px-3.5 py-2.5'
              } rounded-xl text-sm transition border ${
                isActive
                  ? 'bg-[#B8A0F5]/14 border-[#B8A0F5]/28 text-[#F5F2FA] font-medium shadow-xs'
                  : 'border-transparent text-[#B5B2C5] hover:bg-[#222440]/80 hover:text-[#F5F2FA]'
              }`
            }
          >
            {({ isActive }) => (
              <>
                <Icon
                  className={`w-4 h-4 shrink-0 transition ${
                    isActive ? 'text-[#B8A0F5]' : 'text-[#84819B] group-hover:text-[#B8A0F5]'
                  }`}
                />
                {!isCompact && <span className="truncate">{label}</span>}
              </>
            )}
          </NavLink>
        ))}
      </nav>

      {/* User Profile + Logout */}
      <div className="pt-4 mt-4 border-t border-[#B8A0F5]/14 space-y-2">
        {user && (
          <div
            className={`flex items-center ${
              isCompact ? 'justify-center py-1' : 'gap-2.5 px-2.5 py-2'
            } rounded-2xl bg-[#1B1D35]/70 border border-[#B8A0F5]/10`}
          >
            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[#B8A0F5] to-[#E4A6C8] text-[#10111F] text-xs font-semibold flex items-center justify-center shrink-0">
              {userInitial}
            </div>
            {!isCompact && (
              <div className="min-w-0">
                <p className="text-xs font-medium text-[#F5F2FA] truncate">{user.name}</p>
                <p className="text-[11px] text-[#84819B] truncate">{user.email}</p>
              </div>
            )}
          </div>
        )}

        <button
          type="button"
          onClick={handleLogout}
          title="Sign out"
          className={`w-full flex items-center ${
            isCompact ? 'justify-center px-2 py-2.5' : 'gap-3 px-3.5 py-2.5'
          } rounded-xl text-sm text-[#B5B2C5] hover:bg-[#E4A6C8]/12 hover:text-[#E4A6C8] transition cursor-pointer`}
        >
          <LogOut className="w-4 h-4 shrink-0" />
          {!isCompact && <span>Sign out</span>}
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[var(--mw-bg-main)] text-[var(--mw-text-primary)] flex">
      {/* Subtle Ambient Night Backdrop */}
      <div
        className="fixed inset-0 pointer-events-none opacity-40"
        style={{
          background:
            'radial-gradient(circle at 80% 10%, rgba(184, 160, 245, 0.08), transparent 40%), radial-gradient(circle at 18% 88%, rgba(228, 166, 200, 0.06), transparent 38%)',
        }}
      />

      {/* Desktop Collapsible Left Sidebar */}
      <aside
        className={`hidden lg:block shrink-0 bg-[var(--mw-bg-sidebar)] border-r border-[#B8A0F5]/14 sticky top-0 h-screen transition-all duration-200 z-20 ${
          collapsed ? 'w-[76px]' : 'w-64'
        }`}
      >
        {renderSidebarContent(collapsed)}
      </aside>

      {/* Mobile Slide-Out Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative w-72 max-w-[85vw] bg-[var(--mw-bg-sidebar)] h-full border-r border-[#B8A0F5]/20 shadow-2xl z-10">
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              aria-label="Close navigation"
              className="absolute top-4 right-4 p-2 rounded-full text-[#B5B2C5] hover:bg-[#222440]"
            >
              <X className="w-5 h-5" />
            </button>
            {renderSidebarContent(false, true)}
          </aside>
        </div>
      )}

      {/* Main Content Shell */}
      <div className="relative flex-1 flex flex-col min-w-0 z-10">
        {/* Mobile Top Bar */}
        <header className="lg:hidden flex items-center justify-between px-4 py-3 border-b border-[#B8A0F5]/14 bg-[var(--mw-bg-sidebar)]/95 sticky top-0 z-30 backdrop-blur-md">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            aria-label="Open navigation"
            className="p-2 rounded-xl text-[#F5F2FA] hover:bg-[#222440]"
          >
            <Menu className="w-5 h-5" />
          </button>
          <MindwellLogo size="sm" />
          <button
            type="button"
            onClick={() => setQuickVentOpen(true)}
            className="p-2 rounded-xl bg-[#B8A0F5]/18 text-[#F0CD83]"
            aria-label="Just Let Me Write"
          >
            <Feather className="w-4 h-4" />
          </button>
        </header>

        {showGentleReminder && (
          <div className="mx-4 sm:mx-8 mt-4 px-4 py-3 rounded-2xl bg-[#1B1D35] border border-[#B8A0F5]/25 flex items-center justify-between gap-3 text-xs sm:text-sm text-[#F5F2FA]">
            <div className="flex items-center gap-2.5">
              <Bell className="w-4 h-4 text-[#F0CD83] shrink-0" />
              <span className="text-[#B5B2C5]">
                Whenever you feel like it, your quiet space is here for a few honest lines—no pressure at all.
              </span>
            </div>
            <button
              type="button"
              onClick={() => setReminderDismissed(true)}
              className="text-xs text-[#B8A0F5] underline shrink-0 hover:opacity-80 cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        )}

        <motion.main
          key={location.pathname}
          initial={settings?.gentle_animations === false ? false : { opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.22, ease: 'easeOut' }}
          className="flex-1 px-4 sm:px-8 lg:px-10 py-6 sm:py-8 max-w-7xl w-full mx-auto"
        >
          {children}
        </motion.main>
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
