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
    <div className="space-y-7">
      {/* Welcome Section */}
      <motion.section
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative overflow-hidden rounded-3xl mw-card p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6"
      >
        <div
          className="absolute inset-0 pointer-events-none opacity-65"
          style={{
            background:
              'radial-gradient(circle at 88% 30%, rgba(184, 160, 245, 0.16), transparent 45%), radial-gradient(circle at 12% 90%, rgba(240, 205, 131, 0.08), transparent 40%)',
          }}
        />

        <div className="relative z-10 flex items-center gap-5">
          {/* Small Decorative Crescent + Star Illustration */}
          <div className="hidden sm:flex w-16 h-16 rounded-2xl bg-[#222440] border border-[#B8A0F5]/20 items-center justify-center shrink-0">
            <svg viewBox="0 0 48 48" className="w-10 h-10" fill="none" aria-hidden="true">
              <path
                d="M27.5 10.5C20.3 11.6 15 17.7 15 25C15 33.1 21.6 39.5 29.7 39.5C33.8 39.5 37.5 37.8 40.2 35.1C34.5 36.1 28.8 32.2 27.3 26.5C25.8 20.8 28.3 14.7 33.3 12C31.5 10.9 29.6 10.2 27.5 10.5Z"
                fill="#B8A0F5"
              />
              <path
                d="M36 11L37.2 14.2L40.4 15.4L37.2 16.6L36 19.8L34.8 16.6L31.6 15.4L34.8 14.2L36 11Z"
                fill="#F0CD83"
              />
              <circle cx="14" cy="13" r="1.4" fill="#E4A6C8" />
            </svg>
          </div>

          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-[#B8A0F5] mb-1">
              A little space for everything you feel
            </p>
            <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-[#F5F2FA]">
              {getGreeting()}, {user?.name || 'friend'}
            </h1>
            <p className="text-sm text-[#B5B2C5] mt-1">
              No scores, no expectations—just a quiet room whenever you want to set thoughts down.
            </p>
          </div>
        </div>

        <div className="relative z-10 flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => setQuickVentOpen(true)}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-gradient-to-r from-[#B8A0F5] to-[#E4A6C8] text-[#10111F] text-sm font-semibold hover:opacity-95 transition shadow-md shadow-[#B8A0F5]/15 cursor-pointer"
          >
            <Feather className="w-4 h-4" />
            Just Let Me Write
          </button>
        </div>
      </motion.section>

      {error && (
        <div className="p-4 rounded-2xl bg-[#E4A6C8]/12 border border-[#E4A6C8]/30 text-sm text-[#E4A6C8]">
          {error}
        </div>
      )}

      {/* Quick-Access Feature Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <Link
          to="/journal"
          className="group p-5 rounded-3xl mw-card hover:border-[#8BCFC1]/40 transition flex flex-col justify-between"
        >
          <div>
            <div className="w-10 h-10 rounded-2xl bg-[#8BCFC1]/14 border border-[#8BCFC1]/25 text-[#8BCFC1] flex items-center justify-center mb-4">
              <BookOpen className="w-5 h-5" />
            </div>
            <h2 className="font-serif text-xl font-medium text-[#F5F2FA]">Write in your Journal</h2>
            <p className="text-xs sm:text-sm text-[#B5B2C5] mt-1 leading-relaxed">
              Open your private notebook, voice notes, or unsent letters.
            </p>
          </div>
          <span className="mt-5 inline-flex items-center gap-1.5 text-xs font-medium text-[#8BCFC1]">
            Open notebook <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition" />
          </span>
        </Link>

        <Link
          to="/talk"
          className="group p-5 rounded-3xl mw-card hover:border-[#B8A0F5]/40 transition flex flex-col justify-between"
        >
          <div>
            <div className="w-10 h-10 rounded-2xl bg-[#B8A0F5]/14 border border-[#B8A0F5]/25 text-[#B8A0F5] flex items-center justify-center mb-4">
              <MessageCircleHeart className="w-5 h-5" />
            </div>
            <h2 className="font-serif text-xl font-medium text-[#F5F2FA]">Talk it out</h2>
            <p className="text-xs sm:text-sm text-[#B5B2C5] mt-1 leading-relaxed">
              A calm conversation partner ready to listen without judgment.
            </p>
          </div>
          <span className="mt-5 inline-flex items-center gap-1.5 text-xs font-medium text-[#B8A0F5]">
            Start a quiet chat <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition" />
          </span>
        </Link>

        <Link
          to="/reminders"
          className="group p-5 rounded-3xl mw-card hover:border-[#E4A6C8]/40 transition flex flex-col justify-between"
        >
          <div>
            <div className="w-10 h-10 rounded-2xl bg-[#E4A6C8]/14 border border-[#E4A6C8]/25 text-[#E4A6C8] flex items-center justify-center mb-4">
              <Sparkles className="w-5 h-5" />
            </div>
            <h2 className="font-serif text-xl font-medium text-[#F5F2FA]">A Little Reminder</h2>
            <p className="text-xs sm:text-sm text-[#B5B2C5] mt-1 leading-relaxed">
              Gentle words and reflections whenever you feel like reading one.
            </p>
          </div>
          <span className="mt-5 inline-flex items-center gap-1.5 text-xs font-medium text-[#E4A6C8]">
            Browse reminders <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition" />
          </span>
        </Link>

        <Link
          to="/comfort"
          className="group p-5 rounded-3xl mw-card hover:border-[#F0CD83]/40 transition flex flex-col justify-between"
        >
          <div>
            <div className="w-10 h-10 rounded-2xl bg-[#F0CD83]/14 border border-[#F0CD83]/25 text-[#F0CD83] flex items-center justify-center mb-4">
              <Moon className="w-5 h-5" />
            </div>
            <h2 className="font-serif text-xl font-medium text-[#F5F2FA]">Comfort Corner</h2>
            <p className="text-xs sm:text-sm text-[#B5B2C5] mt-1 leading-relaxed">
              Breathe, ground yourself, listen to rain, or rest in No Words Today.
            </p>
          </div>
          <span className="mt-5 inline-flex items-center gap-1.5 text-xs font-medium text-[#F0CD83]">
            Step inside <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition" />
          </span>
        </Link>
      </section>

      {/* Main Content Grid */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Recent Journal Entries + Recent Little Things */}
        <div className="lg:col-span-7 space-y-6">
          {/* Recent Journal Entries */}
          <div className="mw-card rounded-3xl p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-serif text-2xl font-medium text-[#F5F2FA]">Recent journal entries</h2>
              <Link to="/journal" className="text-xs font-medium text-[#8BCFC1] hover:underline">
                View all
              </Link>
            </div>

            {loading ? (
              <div className="space-y-3">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="h-18 rounded-2xl bg-[#222440] animate-pulse" />
                ))}
              </div>
            ) : data && data.recent_entries.length > 0 ? (
              <div className="space-y-3">
                {data.recent_entries.map((entry) => (
                  <Link
                    key={entry.id}
                    to={`/journal?entry=${entry.id}`}
                    className="block p-4 rounded-2xl mw-surface hover:border-[#8BCFC1]/35 transition"
                  >
                    <div className="flex items-center justify-between gap-3 mb-1">
                      <h3 className="font-medium text-sm text-[#F5F2FA] truncate">
                        {entry.title || (entry.is_quick_vent ? 'Quick Vent' : 'Untitled reflection')}
                      </h3>
                      <span className="text-xs text-[#84819B] shrink-0">
                        {formatFriendlyDate(entry.updated_at)}
                      </span>
                    </div>
                    <p className="text-xs sm:text-sm text-[#B5B2C5] line-clamp-2">{entry.content}</p>
                  </Link>
                ))}
              </div>
            ) : (
              <div className="py-9 px-4 text-center rounded-2xl bg-[#222440]/60 border border-dashed border-[#B8A0F5]/25">
                <BookOpen className="w-7 h-7 text-[#8BCFC1] mx-auto mb-2.5" />
                <p className="font-serif text-lg text-[#F5F2FA]">Your notebook is waiting quietly</p>
                <p className="text-xs sm:text-sm text-[#B5B2C5] mt-1 max-w-sm mx-auto">
                  Write a line, a long story, or nothing at all until you feel ready.
                </p>
                <Link
                  to="/journal"
                  className="inline-flex items-center gap-1.5 mt-4 px-4 py-2 rounded-full bg-[#8BCFC1]/18 text-[#8BCFC1] text-xs font-medium hover:bg-[#8BCFC1]/28 transition"
                >
                  Write your first entry
                </Link>
              </div>
            )}
          </div>

          {/* Recent Memories from The Little Things */}
          <div className="mw-card rounded-3xl p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <Stars className="w-4 h-4 text-[#F0CD83]" />
                <h2 className="font-serif text-2xl font-medium text-[#F5F2FA]">
                  From The Little Things
                </h2>
              </div>
              <Link to="/little-things" className="text-xs font-medium text-[#F0CD83] hover:underline">
                Open Jar
              </Link>
            </div>

            {loading ? (
              <div className="h-24 rounded-2xl bg-[#222440] animate-pulse" />
            ) : data && data.recent_memories && data.recent_memories.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {data.recent_memories.map((mem) => (
                  <Link
                    key={mem.id}
                    to="/little-things"
                    className="p-4 rounded-2xl mw-surface hover:border-[#F0CD83]/35 transition flex flex-col justify-between gap-2"
                  >
                    <div>
                      <p className="text-xs font-medium text-[#F0CD83] truncate">
                        {mem.title || 'Little moment'}
                      </p>
                      <p className="text-xs text-[#B5B2C5] line-clamp-3 mt-1">{mem.content}</p>
                    </div>
                    <span className="text-[11px] text-[#84819B]">
                      {formatFriendlyDate(mem.created_at)}
                    </span>
                  </Link>
                ))}
              </div>
            ) : (
              <div className="py-7 px-4 text-center rounded-2xl bg-[#222440]/60 border border-dashed border-[#F0CD83]/25">
                <p className="text-sm text-[#B5B2C5]">
                  Your Little Things jar is ready for small good moments that deserve to stay.
                </p>
                <Link
                  to="/little-things"
                  className="inline-flex items-center gap-1.5 mt-3 px-4 py-1.5 rounded-full bg-[#F0CD83]/18 text-[#F0CD83] text-xs font-medium hover:bg-[#F0CD83]/28 transition"
                >
                  Drop your first memory
                </Link>
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Featured Quote + Saved Comforting Messages */}
        <div className="lg:col-span-5 space-y-6">
          {/* Featured Quote */}
          <div className="rounded-3xl mw-card p-6 relative overflow-hidden">
            <div
              className="absolute inset-0 pointer-events-none opacity-65"
              style={{
                background:
                  'radial-gradient(circle at 95% 5%, rgba(228, 166, 200, 0.14), transparent 55%)',
              }}
            />
            <div className="relative z-10">
              <div className="flex items-center justify-between mb-4">
                <span className="text-xs font-medium uppercase tracking-wider text-[#E4A6C8]">
                  A featured quote
                </span>
                {data?.daily_quote && (
                  <button
                    type="button"
                    onClick={toggleDailyQuoteFavorite}
                    aria-label="Favorite quote"
                    className="p-1.5 rounded-full hover:bg-[#222440] transition cursor-pointer"
                  >
                    <Heart
                      className={`w-4 h-4 ${
                        data.daily_quote.is_favorite
                          ? 'fill-[#E4A6C8] text-[#E4A6C8]'
                          : 'text-[#B5B2C5]'
                      }`}
                    />
                  </button>
                )}
              </div>

              {data?.daily_quote ? (
                <>
                  <QuoteIcon className="w-5 h-5 text-[#B8A0F5]/50 mb-2" />
                  <p className="font-serif text-xl leading-relaxed text-[#F5F2FA]">
                    “{data.daily_quote.text}”
                  </p>
                  <p className="text-xs text-[#B5B2C5] mt-3">— {data.daily_quote.author}</p>
                  <Link
                    to="/reminders"
                    className="inline-flex items-center gap-1 text-xs font-medium text-[#B8A0F5] mt-5 hover:underline"
                  >
                    Explore more reminders <ArrowRight className="w-3 h-3" />
                  </Link>
                </>
              ) : (
                <div className="h-28 rounded-2xl bg-[#222440] animate-pulse" />
              )}
            </div>
          </div>

          {/* Saved Comforting Messages */}
          <div className="mw-card rounded-3xl p-6">
            <div className="flex items-center justify-between mb-4">
              <span className="text-xs font-medium uppercase tracking-wider text-[#8BCFC1]">
                Words I Needed
              </span>
              <Link to="/my-space" className="text-xs text-[#B5B2C5] hover:text-[#F5F2FA] hover:underline">
                My Space
              </Link>
            </div>

            {data?.saved_comfort_message ? (
              <>
                <p className="text-sm leading-relaxed text-[#F5F2FA]/90 italic">
                  “{data.saved_comfort_message.content}”
                </p>
                <p className="text-xs text-[#84819B] mt-3">
                  Saved {formatFriendlyDate(data.saved_comfort_message.created_at)}
                </p>
              </>
            ) : (
              <div className="py-4">
                <p className="text-sm text-[#B5B2C5] leading-relaxed">
                  When a gentle reply in <strong className="text-[#F5F2FA]">Talk it out</strong> brings you comfort, save it here to revisit anytime.
                </p>
                <Link
                  to="/talk"
                  className="inline-flex items-center gap-1 text-xs font-medium text-[#8BCFC1] mt-3 hover:underline"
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
