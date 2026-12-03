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
    <div className="flex flex-col h-full px-3 py-4">
      {/* Brand + Collapse Control */}
      <div className={`flex items-center ${isCompact ? 'justify-center' : 'justify-between px-2'} mb-5`}>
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
            className="p-1.5 rounded-lg text-[var(--mw-text-secondary)] hover:text-[var(--mw-text-primary)] hover:bg-[var(--mw-bg-surface)] transition cursor-pointer"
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
        className={`mb-4 flex items-center justify-center gap-2 rounded-2xl mw-surface hover:border-[var(--mw-border-strong)] text-[var(--mw-text-primary)] text-xs font-medium transition cursor-pointer ${
          isCompact ? 'p-2.5 mx-auto' : 'px-3.5 py-2.5 mx-1'
        }`}
      >
        <Feather className="w-4 h-4 text-[var(--mw-accent-gold)] shrink-0" />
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
                isCompact ? 'justify-center px-2 py-2.5' : 'gap-3 px-3.5 py-2'
              } rounded-xl text-sm transition border ${
                isActive
                  ? 'bg-[var(--mw-bg-surface)] border-[var(--mw-border-strong)] text-[var(--mw-text-primary)] font-medium shadow-xs'
                  : 'border-transparent text-[var(--mw-text-secondary)] hover:bg-[var(--mw-bg-surface)]/70 hover:text-[var(--mw-text-primary)]'
              }`
            }
          >
            {({ isActive }) => (
              <>
                <Icon
                  className={`w-4 h-4 shrink-0 transition ${
                    isActive
                      ? 'text-[var(--mw-accent-primary)]'
                      : 'text-[var(--mw-text-muted)] group-hover:text-[var(--mw-accent-primary)]'
                  }`}
                />
                {!isCompact && <span className="truncate">{label}</span>}
              </>
            )}
          </NavLink>
        ))}
      </nav>

      {/* User Profile + Logout */}
      <div className="pt-3 mt-3 border-t border-[var(--mw-border)] space-y-1.5">
        {user && (
          <div
            className={`flex items-center ${
              isCompact ? 'justify-center py-1' : 'gap-2.5 px-2.5 py-2'
            } rounded-2xl mw-surface`}
          >
            <div className="w-8 h-8 rounded-full mw-btn-primary text-xs font-semibold flex items-center justify-center shrink-0">
              {userInitial}
            </div>
            {!isCompact && (
              <div className="min-w-0">
                <p className="text-xs font-medium text-[var(--mw-text-primary)] truncate">{user.name}</p>
                <p className="text-[11px] text-[var(--mw-text-muted)] truncate">{user.email}</p>
              </div>
            )}
          </div>
        )}

        <button
          type="button"
          onClick={handleLogout}
          title="Sign out"
          className={`w-full flex items-center ${
            isCompact ? 'justify-center px-2 py-2' : 'gap-3 px-3.5 py-2'
          } rounded-xl text-sm text-[var(--mw-text-secondary)] hover:bg-[var(--mw-bg-surface)] hover:text-[var(--mw-accent-rose)] transition cursor-pointer`}
        >
          <LogOut className="w-4 h-4 shrink-0" />
          {!isCompact && <span>Sign out</span>}
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen lg:h-screen lg:overflow-hidden bg-[var(--mw-bg-main)] text-[var(--mw-text-primary)] flex transition-colors duration-200">
      {/* Subtle Ambient Backdrop */}
      <div
        className="fixed inset-0 pointer-events-none opacity-60"
        style={{
          background:
            'radial-gradient(circle at 80% 10%, var(--mw-glow-a), transparent 42%), radial-gradient(circle at 18% 88%, var(--mw-glow-b), transparent 38%)',
        }}
      />

      {/* Desktop Collapsible Left Sidebar */}
      <aside
        className={`hidden lg:block shrink-0 bg-[var(--mw-bg-sidebar)] border-r border-[var(--mw-border)] h-screen transition-all duration-200 z-20 ${
          collapsed ? 'w-[76px]' : 'w-60'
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
          <aside className="relative w-72 max-w-[85vw] bg-[var(--mw-bg-sidebar)] h-full border-r border-[var(--mw-border-strong)] shadow-2xl z-10">
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              aria-label="Close navigation"
              className="absolute top-4 right-4 p-2 rounded-full text-[var(--mw-text-secondary)] hover:bg-[var(--mw-bg-surface)]"
            >
              <X className="w-5 h-5" />
            </button>
            {renderSidebarContent(false, true)}
          </aside>
        </div>
      )}

      {/* Main Content Shell (Single-Screen Viewport on Desktop) */}
      <div className="relative flex-1 flex flex-col min-w-0 lg:h-screen lg:overflow-hidden z-10">
        {/* Mobile Top Bar */}
        <header className="lg:hidden flex items-center justify-between px-4 py-3 border-b border-[var(--mw-border)] bg-[var(--mw-bg-sidebar)]/95 sticky top-0 z-30 backdrop-blur-md">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            aria-label="Open navigation"
            className="p-2 rounded-xl text-[var(--mw-text-primary)] hover:bg-[var(--mw-bg-surface)]"
          >
            <Menu className="w-5 h-5" />
          </button>
          <MindwellLogo size="sm" />
          <button
            type="button"
            onClick={() => setQuickVentOpen(true)}
            className="p-2 rounded-xl mw-surface text-[var(--mw-accent-gold)]"
            aria-label="Just Let Me Write"
          >
            <Feather className="w-4 h-4" />
          </button>
        </header>

        {showGentleReminder && (
          <div className="shrink-0 mx-4 sm:mx-8 mt-3 px-4 py-2 rounded-2xl mw-card flex items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2">
              <Bell className="w-3.5 h-3.5 text-[var(--mw-accent-gold)] shrink-0" />
              <span className="text-[var(--mw-text-secondary)]">
                Whenever you feel like it, your quiet space is here for a few honest lines—no pressure at all.
              </span>
            </div>
            <button
              type="button"
              onClick={() => setReminderDismissed(true)}
              className="text-xs text-[var(--mw-accent-primary)] underline shrink-0 hover:opacity-80 cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        )}

        <motion.main
          key={location.pathname}
          initial={settings?.gentle_animations === false ? false : { opacity: 0, y: 5 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.2, ease: 'easeOut' }}
          className="flex-1 min-h-0 lg:overflow-hidden px-4 sm:px-6 lg:px-8 py-4 sm:py-5 max-w-7xl w-full mx-auto flex flex-col"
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
