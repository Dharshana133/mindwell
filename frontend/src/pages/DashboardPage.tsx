import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  BookOpen,
  Feather,
  Heart,
  MessageCircleHeart,
  Moon,
  Quote as QuoteIcon,
  Sparkles,
  Stars,
} from 'lucide-react';
import { QuickVentModal } from '../components/QuickVentModal';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import type { DashboardData } from '../types';
import { formatFriendlyDate, getGreeting } from '../utils/dates';

export const DashboardPage: React.FC = () => {
  const { user } = useAuth();
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [quickVentOpen, setQuickVentOpen] = useState(false);

  const loadDashboard = useCallback(async () => {
    try {
      setError(null);
      const res = await api.getDashboard();
      setData(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load your dashboard right now.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
    const handler = () => loadDashboard();
    window.addEventListener('mindwell:journal-updated', handler);
    return () => window.removeEventListener('mindwell:journal-updated', handler);
  }, [loadDashboard]);

  const toggleDailyQuoteFavorite = async () => {
    if (!data?.daily_quote) return;
    try {
      const updated = data.daily_quote.is_favorite
        ? await api.unfavoriteQuote(data.daily_quote.id)
        : await api.favoriteQuote(data.daily_quote.id, true);
      setData((prev) => (prev ? { ...prev, daily_quote: updated } : prev));
    } catch {
      // ignore quietly
    }
  };

  return (
    <div className="lg:h-full lg:min-h-0 flex flex-col gap-4">
      {/* Welcome Banner */}
      <motion.section
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        className="shrink-0 relative overflow-hidden rounded-3xl mw-card p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4"
      >
        <div
          className="absolute inset-0 pointer-events-none opacity-65"
          style={{
            background:
              'radial-gradient(circle at 88% 30%, var(--mw-glow-a), transparent 45%), radial-gradient(circle at 12% 90%, var(--mw-glow-b), transparent 40%)',
          }}
        />

        <div className="relative z-10 flex items-center gap-4">
          <div className="hidden sm:flex w-13 h-13 rounded-2xl mw-surface items-center justify-center shrink-0">
            <svg viewBox="0 0 48 48" className="w-8 h-8" fill="none" aria-hidden="true">
              <path
                d="M27.5 10.5C20.3 11.6 15 17.7 15 25C15 33.1 21.6 39.5 29.7 39.5C33.8 39.5 37.5 37.8 40.2 35.1C34.5 36.1 28.8 32.2 27.3 26.5C25.8 20.8 28.3 14.7 33.3 12C31.5 10.9 29.6 10.2 27.5 10.5Z"
                fill="var(--mw-accent-primary)"
              />
              <path
                d="M36 11L37.2 14.2L40.4 15.4L37.2 16.6L36 19.8L34.8 16.6L31.6 15.4L34.8 14.2L36 11Z"
                fill="var(--mw-accent-gold)"
              />
              <circle cx="14" cy="13" r="1.4" fill="var(--mw-accent-rose)" />
            </svg>
          </div>

          <div>
            <p className="text-[11px] font-medium uppercase tracking-wider text-[var(--mw-accent-primary)]">
              A little space for everything you feel
            </p>
            <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-[var(--mw-text-primary)]">
              {getGreeting()}, {user?.name || 'friend'}
            </h1>
            <p className="text-xs sm:text-sm text-[var(--mw-text-secondary)]">
              No scores, no expectations—just a quiet room whenever you want to set thoughts down.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setQuickVentOpen(true)}
          className="relative z-10 self-start md:self-auto inline-flex items-center gap-2 px-5 py-2.5 rounded-full mw-btn-primary text-xs sm:text-sm font-semibold hover:opacity-95 transition cursor-pointer shrink-0"
        >
          <Feather className="w-4 h-4" />
          Just Let Me Write
        </button>
      </motion.section>

      {error && (
        <div className="shrink-0 p-3 rounded-2xl mw-surface text-xs text-[var(--mw-accent-rose)]">
          {error}
        </div>
      )}

      {/* 4 Quick-Access Feature Cards */}
      <section className="shrink-0 grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5">
        <Link
          to="/journal"
          className="group p-4 rounded-2xl mw-card hover:border-[var(--mw-accent-teal)] transition flex items-center justify-between gap-3"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl mw-surface text-[var(--mw-accent-teal)] flex items-center justify-center shrink-0">
              <BookOpen className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h2 className="font-serif text-base font-medium text-[var(--mw-text-primary)] truncate">
                Write in your Journal
              </h2>
              <p className="text-xs text-[var(--mw-text-secondary)] truncate">
                Notebook &amp; unsent letters
              </p>
            </div>
          </div>
          <ArrowRight className="w-4 h-4 text-[var(--mw-accent-teal)] shrink-0 group-hover:translate-x-0.5 transition" />
        </Link>

        <Link
          to="/talk"
          className="group p-4 rounded-2xl mw-card hover:border-[var(--mw-accent-primary)] transition flex items-center justify-between gap-3"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl mw-surface text-[var(--mw-accent-primary)] flex items-center justify-center shrink-0">
              <MessageCircleHeart className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h2 className="font-serif text-base font-medium text-[var(--mw-text-primary)] truncate">
                Talk it out
              </h2>
              <p className="text-xs text-[var(--mw-text-secondary)] truncate">
                Calm listening companion
              </p>
            </div>
          </div>
          <ArrowRight className="w-4 h-4 text-[var(--mw-accent-primary)] shrink-0 group-hover:translate-x-0.5 transition" />
        </Link>

        <Link
          to="/reminders"
          className="group p-4 rounded-2xl mw-card hover:border-[var(--mw-accent-rose)] transition flex items-center justify-between gap-3"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl mw-surface text-[var(--mw-accent-rose)] flex items-center justify-center shrink-0">
              <Sparkles className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h2 className="font-serif text-base font-medium text-[var(--mw-text-primary)] truncate">
                A Little Reminder
              </h2>
              <p className="text-xs text-[var(--mw-text-secondary)] truncate">
                Gentle words &amp; quotes
              </p>
            </div>
          </div>
          <ArrowRight className="w-4 h-4 text-[var(--mw-accent-rose)] shrink-0 group-hover:translate-x-0.5 transition" />
        </Link>

        <Link
          to="/comfort"
          className="group p-4 rounded-2xl mw-card hover:border-[var(--mw-accent-gold)] transition flex items-center justify-between gap-3"
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl mw-surface text-[var(--mw-accent-gold)] flex items-center justify-center shrink-0">
              <Moon className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h2 className="font-serif text-base font-medium text-[var(--mw-text-primary)] truncate">
                Comfort Corner
              </h2>
              <p className="text-xs text-[var(--mw-text-secondary)] truncate">
                Breathe, ground &amp; rest
              </p>
            </div>
          </div>
          <ArrowRight className="w-4 h-4 text-[var(--mw-accent-gold)] shrink-0 group-hover:translate-x-0.5 transition" />
        </Link>
      </section>

      {/* Main Content Grid (fits cleanly inside desktop viewport) */}
      <section className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Left Column: Recent Journal Entries + From The Little Things */}
        <div className="lg:col-span-7 min-h-0 grid grid-rows-2 gap-4">
          {/* Recent Journal Entries */}
          <div className="mw-card rounded-3xl p-5 flex flex-col min-h-0">
            <div className="shrink-0 flex items-center justify-between mb-3">
              <h2 className="font-serif text-xl font-medium text-[var(--mw-text-primary)]">
                Recent journal entries
              </h2>
              <Link to="/journal" className="text-xs font-medium text-[var(--mw-accent-teal)] hover:underline">
                View all
              </Link>
            </div>

            <div className="flex-1 min-h-0 overflow-y-auto pr-1">
              {loading ? (
                <div className="space-y-2">
                  {[1, 2].map((i) => (
                    <div key={i} className="h-14 rounded-2xl bg-[var(--mw-bg-surface)] animate-pulse" />
                  ))}
                </div>
              ) : data && data.recent_entries.length > 0 ? (
                <div className="space-y-2">
                  {data.recent_entries.map((entry) => (
                    <Link
                      key={entry.id}
                      to={`/journal?entry=${entry.id}`}
                      className="block p-3 rounded-2xl mw-surface hover:border-[var(--mw-border-strong)] transition"
                    >
                      <div className="flex items-center justify-between gap-3 mb-0.5">
                        <h3 className="font-medium text-sm text-[var(--mw-text-primary)] truncate">
                          {entry.title || (entry.is_quick_vent ? 'Quick Vent' : 'Untitled reflection')}
                        </h3>
                        <span className="text-[11px] text-[var(--mw-text-muted)] shrink-0">
                          {formatFriendlyDate(entry.updated_at)}
                        </span>
                      </div>
                      <p className="text-xs text-[var(--mw-text-secondary)] line-clamp-1">
                        {entry.content}
                      </p>
                    </Link>
                  ))}
                </div>
              ) : (
                <div className="h-full flex flex-col items-center justify-center text-center rounded-2xl mw-surface border-dashed p-4">
                  <p className="font-serif text-base text-[var(--mw-text-primary)]">
                    Your notebook is waiting quietly
                  </p>
                  <Link
                    to="/journal"
                    className="inline-flex items-center gap-1.5 mt-2 px-3.5 py-1.5 rounded-full bg-[var(--mw-bg-card)] text-[var(--mw-accent-teal)] text-xs font-medium"
                  >
                    Write your first entry
                  </Link>
                </div>
              )}
            </div>
          </div>

          {/* Recent Memories from The Little Things */}
          <div className="mw-card rounded-3xl p-5 flex flex-col min-h-0">
            <div className="shrink-0 flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <Stars className="w-4 h-4 text-[var(--mw-accent-gold)]" />
                <h2 className="font-serif text-xl font-medium text-[var(--mw-text-primary)]">
                  From The Little Things
                </h2>
              </div>
              <Link to="/little-things" className="text-xs font-medium text-[var(--mw-accent-gold)] hover:underline">
                Open Jar
              </Link>
            </div>

            <div className="flex-1 min-h-0 overflow-y-auto pr-1">
              {loading ? (
                <div className="h-20 rounded-2xl bg-[var(--mw-bg-surface)] animate-pulse" />
              ) : data && data.recent_memories && data.recent_memories.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 h-full">
                  {data.recent_memories.map((mem) => (
                    <Link
                      key={mem.id}
                      to="/little-things"
                      className="p-3.5 rounded-2xl mw-surface hover:border-[var(--mw-accent-gold)] transition flex flex-col justify-between gap-1.5"
                    >
                      <div>
                        <p className="text-xs font-medium text-[var(--mw-accent-gold)] truncate">
                          {mem.title || 'Little moment'}
                        </p>
                        <p className="text-xs text-[var(--mw-text-secondary)] line-clamp-3 mt-1">
                          {mem.content}
                        </p>
                      </div>
                      <span className="text-[11px] text-[var(--mw-text-muted)]">
                        {formatFriendlyDate(mem.created_at)}
                      </span>
                    </Link>
                  ))}
                </div>
              ) : (
                <div className="h-full flex flex-col items-center justify-center text-center rounded-2xl mw-surface border-dashed p-4">
                  <p className="text-xs text-[var(--mw-text-secondary)]">
                    Your Little Things jar is ready for small good moments.
                  </p>
                  <Link
                    to="/little-things"
                    className="inline-flex items-center gap-1.5 mt-2 px-3.5 py-1.5 rounded-full bg-[var(--mw-bg-card)] text-[var(--mw-accent-gold)] text-xs font-medium"
                  >
                    Drop your first memory
                  </Link>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Right Column: Featured Quote + Saved Comforting Messages */}
        <div className="lg:col-span-5 min-h-0 grid grid-rows-2 gap-4">
          {/* Featured Quote */}
          <div className="rounded-3xl mw-card p-5 relative overflow-hidden flex flex-col justify-between min-h-0">
            <div
              className="absolute inset-0 pointer-events-none opacity-65"
              style={{
                background: 'radial-gradient(circle at 95% 5%, var(--mw-glow-b), transparent 55%)',
              }}
            />
            <div className="relative z-10 flex items-center justify-between">
              <span className="text-[11px] font-medium uppercase tracking-wider text-[var(--mw-accent-rose)]">
                A featured quote
              </span>
              {data?.daily_quote && (
                <button
                  type="button"
                  onClick={toggleDailyQuoteFavorite}
                  aria-label="Favorite quote"
                  className="p-1 rounded-full hover:bg-[var(--mw-bg-surface)] transition cursor-pointer"
                >
                  <Heart
                    className={`w-4 h-4 ${
                      data.daily_quote.is_favorite
                        ? 'fill-[var(--mw-accent-rose)] text-[var(--mw-accent-rose)]'
                        : 'text-[var(--mw-text-secondary)]'
                    }`}
                  />
                </button>
              )}
            </div>

            {data?.daily_quote ? (
              <div className="relative z-10 my-auto py-1">
                <QuoteIcon className="w-4 h-4 text-[var(--mw-accent-primary)]/60 mb-1" />
                <p className="font-serif text-lg leading-snug text-[var(--mw-text-primary)] line-clamp-3">
                  “{data.daily_quote.text}”
                </p>
                <p className="text-xs text-[var(--mw-text-secondary)] mt-1.5">
                  — {data.daily_quote.author}
                </p>
              </div>
            ) : (
              <div className="h-16 rounded-2xl bg-[var(--mw-bg-surface)] animate-pulse" />
            )}

            <Link
              to="/reminders"
              className="relative z-10 inline-flex items-center gap-1 text-xs font-medium text-[var(--mw-accent-primary)] hover:underline"
            >
              Explore more reminders <ArrowRight className="w-3 h-3" />
            </Link>
          </div>

          {/* Saved Comforting Messages */}
          <div className="mw-card rounded-3xl p-5 flex flex-col justify-between min-h-0">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-medium uppercase tracking-wider text-[var(--mw-accent-teal)]">
                Words I Needed
              </span>
              <Link
                to="/my-space"
                className="text-xs text-[var(--mw-text-secondary)] hover:text-[var(--mw-text-primary)] hover:underline"
              >
                My Space
              </Link>
            </div>

            {data?.saved_comfort_message ? (
              <div className="my-auto py-1 overflow-hidden">
                <p className="text-sm leading-relaxed text-[var(--mw-text-primary)] italic line-clamp-4">
                  “{data.saved_comfort_message.content}”
                </p>
                <p className="text-[11px] text-[var(--mw-text-muted)] mt-1.5">
                  Saved {formatFriendlyDate(data.saved_comfort_message.created_at)}
                </p>
              </div>
            ) : (
              <div className="my-auto">
                <p className="text-xs sm:text-sm text-[var(--mw-text-secondary)] leading-relaxed">
                  When a gentle reply in <strong className="text-[var(--mw-text-primary)]">Talk it out</strong> brings you comfort, save it here to revisit anytime.
                </p>
                <Link
                  to="/talk"
                  className="inline-flex items-center gap-1 text-xs font-medium text-[var(--mw-accent-teal)] mt-2 hover:underline"
                >
                  Visit Talk it out <ArrowRight className="w-3 h-3" />
                </Link>
              </div>
            )}
          </div>
        </div>
      </section>

      <QuickVentModal
        open={quickVentOpen}
        onClose={() => setQuickVentOpen(false)}
        onSaved={loadDashboard}
      />
    </div>
  );
};
