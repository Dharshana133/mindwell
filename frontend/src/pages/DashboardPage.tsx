import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  BookOpen,
  Feather,
  Heart,
  MessageCircleHeart,
  Quote as QuoteIcon,
  Sparkles,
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
    <div className="h-full min-h-0 flex flex-col gap-4 overflow-hidden">
      {/* Compact Greeting Header */}
      <motion.section
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        className="shrink-0 flex flex-wrap items-center justify-between gap-3"
      >
        <div>
          <h1 className="font-serif text-2xl sm:text-3xl font-medium text-[#2E2925]">
            {getGreeting()}, {user?.name || 'friend'}
          </h1>
          <p className="text-xs text-[#726961]">A little space for everything you feel.</p>
        </div>
        <button
          type="button"
          onClick={() => setQuickVentOpen(true)}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#6F8D7B] text-white text-xs sm:text-sm font-medium hover:bg-[#577362] transition shadow-xs cursor-pointer"
        >
          <Feather className="w-4 h-4" />
          Just Let Me Write
        </button>
      </motion.section>

      {error && (
        <div className="shrink-0 p-3 rounded-2xl bg-[#F6E9E9] text-xs text-[#8F5558]">{error}</div>
      )}

      {/* Quick-Access Cards (3 balanced cards, Comfort Corner removed) */}
      <section className="shrink-0 grid grid-cols-1 sm:grid-cols-3 gap-3.5">
        <Link
          to="/journal"
          className="group p-4 rounded-2xl bg-[#E8F0EB]/75 border border-[#D2E1D7] hover:bg-[#E8F0EB] transition flex items-center justify-between gap-3"
        >
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-white/80 text-[#3B5244] flex items-center justify-center shrink-0">
              <BookOpen className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h2 className="font-serif text-base font-medium text-[#2E2925] truncate">
                Write in your journal
              </h2>
              <p className="text-xs text-[#4F6357] truncate">Notebook &amp; unsent letters</p>
            </div>
          </div>
          <ArrowRight className="w-4 h-4 text-[#3B5244] shrink-0 group-hover:translate-x-0.5 transition" />
        </Link>

        <Link
          to="/talk"
          className="group p-4 rounded-2xl bg-[#EEEAF5]/80 border border-[#DDD6EA] hover:bg-[#EEEAF5] transition flex items-center justify-between gap-3"
        >
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-white/80 text-[#4E4469] flex items-center justify-center shrink-0">
              <MessageCircleHeart className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h2 className="font-serif text-base font-medium text-[#2E2925] truncate">Talk it out</h2>
              <p className="text-xs text-[#5B5175] truncate">Calm listening companion</p>
            </div>
          </div>
          <ArrowRight className="w-4 h-4 text-[#4E4469] shrink-0 group-hover:translate-x-0.5 transition" />
        </Link>

        <Link
          to="/reminders"
          className="group p-4 rounded-2xl bg-[#F6E9E9]/80 border border-[#ECD4D5] hover:bg-[#F6E9E9] transition flex items-center justify-between gap-3"
        >
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-white/80 text-[#7E4D50] flex items-center justify-center shrink-0">
              <Sparkles className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h2 className="font-serif text-base font-medium text-[#2E2925] truncate">
                A little reminder
              </h2>
              <p className="text-xs text-[#7A5456] truncate">Gentle words &amp; quotes</p>
            </div>
          </div>
          <ArrowRight className="w-4 h-4 text-[#7E4D50] shrink-0 group-hover:translate-x-0.5 transition" />
        </Link>
      </section>

      {/* Main Content Grid (fits remaining viewport height cleanly) */}
      <section className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Recent Journal Entries */}
        <div className="lg:col-span-2 bg-white/85 border border-[#EAE2D6] rounded-3xl p-5 flex flex-col min-h-0">
          <div className="shrink-0 flex items-center justify-between mb-3">
            <h2 className="font-serif text-lg font-medium text-[#2E2925]">Recent journal entries</h2>
            <Link to="/journal" className="text-xs font-medium text-[#577362] hover:underline">
              View all
            </Link>
          </div>

          <div className="flex-1 min-h-0 overflow-y-auto pr-1">
            {loading ? (
              <div className="space-y-2.5">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="h-16 rounded-2xl bg-[#F4EFE7] animate-pulse" />
                ))}
              </div>
            ) : data && data.recent_entries.length > 0 ? (
              <div className="space-y-2.5">
                {data.recent_entries.map((entry) => (
                  <Link
                    key={entry.id}
                    to={`/journal?entry=${entry.id}`}
                    className="block p-3.5 rounded-2xl bg-[#FAF7F2] hover:bg-[#F4EFE7] border border-[#EAE2D6]/70 transition"
                  >
                    <div className="flex items-center justify-between gap-3 mb-1">
                      <h3 className="font-medium text-sm text-[#2E2925] truncate">
                        {entry.title || (entry.is_quick_vent ? 'Quick Vent' : 'Untitled reflection')}
                      </h3>
                      <span className="text-xs text-[#968D84] shrink-0">
                        {formatFriendlyDate(entry.updated_at)}
                      </span>
                    </div>
                    <p className="text-xs text-[#6B635B] line-clamp-2">{entry.content}</p>
                  </Link>
                ))}
              </div>
            ) : (
              <div className="h-full min-h-[140px] flex flex-col items-center justify-center text-center rounded-2xl bg-[#FAF7F2] border border-dashed border-[#EAE2D6] p-6">
                <BookOpen className="w-6 h-6 text-[#968D84] mb-2" />
                <p className="font-serif text-base text-[#4B443E]">Your notebook is waiting quietly</p>
                <p className="text-xs text-[#726961] mt-1 max-w-sm">
                  Write a line, a long story, or nothing at all until you feel ready.
                </p>
                <Link
                  to="/journal"
                  className="inline-flex items-center gap-1.5 mt-3 px-4 py-1.5 rounded-full bg-[#E8F0EB] text-[#3B5244] text-xs font-medium hover:bg-[#D2E1D7] transition"
                >
                  Write your first entry
                </Link>
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Daily Quote + Saved Comforting Message */}
        <div className="min-h-0 grid grid-rows-2 gap-4">
          {/* A Small Daily Quote */}
          <div className="bg-white/85 border border-[#EAE2D6] rounded-3xl p-5 flex flex-col justify-between min-h-0 overflow-hidden">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-medium uppercase tracking-wider text-[#8D81AC]">
                A small daily quote
              </span>
              {data?.daily_quote && (
                <button
                  type="button"
                  onClick={toggleDailyQuoteFavorite}
                  aria-label="Favorite quote"
                  className="p-1 rounded-full hover:bg-[#F6E9E9] transition cursor-pointer"
                >
                  <Heart
                    className={`w-4 h-4 ${
                      data.daily_quote.is_favorite
                        ? 'fill-[#B98386] text-[#B98386]'
                        : 'text-[#968D84]'
                    }`}
                  />
                </button>
              )}
            </div>

            {data?.daily_quote ? (
              <div className="my-auto py-1">
                <QuoteIcon className="w-4 h-4 text-[#DDD6EA] mb-1" />
                <p className="font-serif text-sm sm:text-base leading-snug text-[#2E2925] line-clamp-3">
                  “{data.daily_quote.text}”
                </p>
                <p className="text-xs text-[#726961] mt-1.5">— {data.daily_quote.author}</p>
              </div>
            ) : (
              <div className="h-16 rounded-2xl bg-[#F4EFE7] animate-pulse" />
            )}

            <Link
              to="/reminders"
              className="inline-flex items-center gap-1 text-xs font-medium text-[#726791] hover:underline"
            >
              Explore more reminders <ArrowRight className="w-3 h-3" />
            </Link>
          </div>

          {/* A Saved Comforting Message */}
          <div className="bg-white/85 border border-[#EAE2D6] rounded-3xl p-5 flex flex-col justify-between min-h-0 overflow-hidden">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-medium uppercase tracking-wider text-[#6F8D7B]">
                Words I Needed
              </span>
              <Link to="/my-space" className="text-xs text-[#726961] hover:underline">
                My Space
              </Link>
            </div>

            {data?.saved_comfort_message ? (
              <div className="my-auto py-1">
                <p className="text-sm leading-relaxed text-[#4B443E] italic line-clamp-4">
                  “{data.saved_comfort_message.content}”
                </p>
                <p className="text-[11px] text-[#968D84] mt-1.5">
                  Saved {formatFriendlyDate(data.saved_comfort_message.created_at)}
                </p>
              </div>
            ) : (
              <div className="my-auto">
                <p className="text-xs text-[#726961] leading-relaxed">
                  When a gentle reply in <strong>Talk it out</strong> brings you comfort, save it here to revisit anytime.
                </p>
                <Link
                  to="/talk"
                  className="inline-flex items-center gap-1 text-xs font-medium text-[#577362] mt-2 hover:underline"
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
