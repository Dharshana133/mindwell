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
  SunMedium,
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
    <div className="space-y-8">
      {/* Greeting Header */}
      <motion.section
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-2"
      >
        <div>
          <p className="text-sm text-[#726961] mb-1">A little space for everything you feel.</p>
          <h1 className="font-serif text-3xl sm:text-4xl font-medium text-[#2E2925]">
            {getGreeting()}, {user?.name || 'friend'}
          </h1>
        </div>
        <button
          type="button"
          onClick={() => setQuickVentOpen(true)}
          className="self-start sm:self-auto inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#6F8D7B] text-white text-sm font-medium hover:bg-[#577362] transition shadow-xs cursor-pointer"
        >
          <Feather className="w-4 h-4" />
          Just Let Me Write
        </button>
      </motion.section>

      {error && (
        <div className="p-4 rounded-2xl bg-[#F6E9E9] text-sm text-[#8F5558]">{error}</div>
      )}

      {/* Quick-Access Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <Link
          to="/journal"
          className="group p-6 rounded-3xl bg-[#E8F0EB]/75 border border-[#D2E1D7] hover:bg-[#E8F0EB] transition flex flex-col justify-between"
        >
          <div>
            <div className="w-10 h-10 rounded-2xl bg-white/80 text-[#3B5244] flex items-center justify-center mb-4">
              <BookOpen className="w-5 h-5" />
            </div>
            <h2 className="font-serif text-lg font-medium text-[#2E2925]">Write in your journal</h2>
            <p className="text-sm text-[#4F6357] mt-1">Open your private notebook or write an unsent letter.</p>
          </div>
          <span className="mt-5 inline-flex items-center gap-1.5 text-xs font-medium text-[#3B5244]">
            Open notebook <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition" />
          </span>
        </Link>

        <Link
          to="/talk"
          className="group p-6 rounded-3xl bg-[#EEEAF5]/80 border border-[#DDD6EA] hover:bg-[#EEEAF5] transition flex flex-col justify-between"
        >
          <div>
            <div className="w-10 h-10 rounded-2xl bg-white/80 text-[#4E4469] flex items-center justify-center mb-4">
              <MessageCircleHeart className="w-5 h-5" />
            </div>
            <h2 className="font-serif text-lg font-medium text-[#2E2925]">Talk it out</h2>
            <p className="text-sm text-[#5B5175] mt-1">A gentle conversation partner ready to simply listen.</p>
          </div>
          <span className="mt-5 inline-flex items-center gap-1.5 text-xs font-medium text-[#4E4469]">
            Start a quiet chat <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition" />
          </span>
        </Link>

        <Link
          to="/reminders"
          className="group p-6 rounded-3xl bg-[#F6E9E9]/80 border border-[#ECD4D5] hover:bg-[#F6E9E9] transition flex flex-col justify-between"
        >
          <div>
            <div className="w-10 h-10 rounded-2xl bg-white/80 text-[#7E4D50] flex items-center justify-center mb-4">
              <Sparkles className="w-5 h-5" />
            </div>
            <h2 className="font-serif text-lg font-medium text-[#2E2925]">A little reminder</h2>
            <p className="text-sm text-[#7A5456] mt-1">Soft words and reflections whenever you want one.</p>
          </div>
          <span className="mt-5 inline-flex items-center gap-1.5 text-xs font-medium text-[#7E4D50]">
            Browse reminders <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition" />
          </span>
        </Link>

        <Link
          to="/comfort"
          className="group p-6 rounded-3xl bg-[#E7F0F6]/80 border border-[#D0E1ED] hover:bg-[#E7F0F6] transition flex flex-col justify-between"
        >
          <div>
            <div className="w-10 h-10 rounded-2xl bg-white/80 text-[#3F5C70] flex items-center justify-center mb-4">
              <SunMedium className="w-5 h-5" />
            </div>
            <h2 className="font-serif text-lg font-medium text-[#2E2925]">Comfort corner</h2>
            <p className="text-sm text-[#4E697C] mt-1">Breathe, ground yourself, or rest in No Words Today.</p>
          </div>
          <span className="mt-5 inline-flex items-center gap-1.5 text-xs font-medium text-[#3F5C70]">
            Step inside <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition" />
          </span>
        </Link>
      </section>

      {/* Main Content Grid */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recent Journal Entries */}
        <div className="lg:col-span-2 bg-white/85 border border-[#EAE2D6] rounded-3xl p-6 sm:p-7">
          <div className="flex items-center justify-between mb-5">
            <h2 className="font-serif text-xl font-medium text-[#2E2925]">Recent journal entries</h2>
            <Link to="/journal" className="text-xs font-medium text-[#577362] hover:underline">
              View all
            </Link>
          </div>

          {loading ? (
            <div className="space-y-3">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-20 rounded-2xl bg-[#F4EFE7] animate-pulse" />
              ))}
            </div>
          ) : data && data.recent_entries.length > 0 ? (
            <div className="space-y-3">
              {data.recent_entries.map((entry) => (
                <Link
                  key={entry.id}
                  to={`/journal?entry=${entry.id}`}
                  className="block p-4 rounded-2xl bg-[#FAF7F2] hover:bg-[#F4EFE7] border border-[#EAE2D6]/70 transition"
                >
                  <div className="flex items-center justify-between gap-3 mb-1">
                    <h3 className="font-medium text-sm text-[#2E2925] truncate">
                      {entry.title || (entry.is_quick_vent ? 'Quick Vent' : 'Untitled reflection')}
                    </h3>
                    <span className="text-xs text-[#968D84] shrink-0">
                      {formatFriendlyDate(entry.updated_at)}
                    </span>
                  </div>
                  <p className="text-sm text-[#6B635B] line-clamp-2">{entry.content}</p>
                </Link>
              ))}
            </div>
          ) : (
            <div className="py-10 px-4 text-center rounded-2xl bg-[#FAF7F2] border border-dashed border-[#EAE2D6]">
              <BookOpen className="w-7 h-7 text-[#968D84] mx-auto mb-2.5" />
              <p className="font-serif text-base text-[#4B443E]">Your notebook is waiting quietly</p>
              <p className="text-sm text-[#726961] mt-1 max-w-sm mx-auto">
                Write a line, a long story, or nothing at all until you feel ready.
              </p>
              <Link
                to="/journal"
                className="inline-flex items-center gap-1.5 mt-4 px-4 py-2 rounded-full bg-[#E8F0EB] text-[#3B5244] text-xs font-medium hover:bg-[#D2E1D7] transition"
              >
                Write your first entry
              </Link>
            </div>
          )}
        </div>

        {/* Right Column: Saved Comforting Message + Daily Quote */}
        <div className="space-y-6">
          {/* A Small Daily Quote */}
          <div className="bg-white/85 border border-[#EAE2D6] rounded-3xl p-6">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-medium uppercase tracking-wider text-[#8D81AC]">
                A small daily quote
              </span>
              {data?.daily_quote && (
                <button
                  type="button"
                  onClick={toggleDailyQuoteFavorite}
                  aria-label="Favorite quote"
                  className="p-1.5 rounded-full hover:bg-[#F6E9E9] transition cursor-pointer"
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
              <>
                <QuoteIcon className="w-5 h-5 text-[#DDD6EA] mb-2" />
                <p className="font-serif text-base leading-relaxed text-[#2E2925]">
                  “{data.daily_quote.text}”
                </p>
                <p className="text-xs text-[#726961] mt-3">— {data.daily_quote.author}</p>
                <Link
                  to="/reminders"
                  className="inline-flex items-center gap-1 text-xs font-medium text-[#726791] mt-4 hover:underline"
                >
                  Explore more reminders <ArrowRight className="w-3 h-3" />
                </Link>
              </>
            ) : (
              <div className="h-24 rounded-2xl bg-[#F4EFE7] animate-pulse" />
            )}
          </div>

          {/* A Saved Comforting Message */}
          <div className="bg-white/85 border border-[#EAE2D6] rounded-3xl p-6">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-medium uppercase tracking-wider text-[#6F8D7B]">
                Words I Needed
              </span>
              <Link to="/my-space" className="text-xs text-[#726961] hover:underline">
                My Space
              </Link>
            </div>

            {data?.saved_comfort_message ? (
              <>
                <p className="text-sm leading-relaxed text-[#4B443E] italic">
                  “{data.saved_comfort_message.content}”
                </p>
                <p className="text-xs text-[#968D84] mt-3">
                  Saved {formatFriendlyDate(data.saved_comfort_message.created_at)}
                </p>
              </>
            ) : (
              <div className="py-4">
                <p className="text-sm text-[#726961] leading-relaxed">
                  When a gentle reply in <strong>Talk it out</strong> brings you comfort, you can save it here to revisit anytime.
                </p>
                <Link
                  to="/talk"
                  className="inline-flex items-center gap-1 text-xs font-medium text-[#577362] mt-3 hover:underline"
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
