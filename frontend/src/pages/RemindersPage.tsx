import React, { useCallback, useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import {
  BookmarkPlus,
  Check,
  Copy,
  Heart,
  RefreshCw,
  Share2,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { PageHeader } from '../components/PageHeader';
import { api } from '../services/api';
import type { FavoriteQuote, Quote } from '../types';

export const RemindersPage: React.FC = () => {
  const [categories, setCategories] = useState<string[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [currentQuote, setCurrentQuote] = useState<Quote | null>(null);
  const [favorites, setFavorites] = useState<FavoriteQuote[]>([]);
  const [viewMode, setViewMode] = useState<'explore' | 'favorites'>('explore');
  const [loadingQuote, setLoadingQuote] = useState(true);
  const [copied, setCopied] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const showNotice = (msg: string) => {
    setNotice(msg);
    window.setTimeout(() => setNotice(null), 2600);
  };

  const fetchFavorites = useCallback(async () => {
    try {
      const list = await api.listFavoriteQuotes();
      setFavorites(list);
    } catch {
      // ignore
    }
  }, []);

  const fetchQuote = useCallback(async (category: string, excludeId?: number) => {
    setLoadingQuote(true);
    try {
      const q = await api.getRandomQuote({
        category: category === 'All' ? undefined : category,
        exclude_id: excludeId,
      });
      setCurrentQuote(q);
    } finally {
      setLoadingQuote(false);
    }
  }, []);

  useEffect(() => {
    api.getQuoteCategories().then(setCategories).catch(() => {});
    fetchQuote('All');
    fetchFavorites();
  }, [fetchQuote, fetchFavorites]);

  const handleCategorySelect = (cat: string) => {
    setSelectedCategory(cat);
    setViewMode('explore');
    fetchQuote(cat, currentQuote?.id);
  };

  const handleSurpriseMe = () => {
    setSelectedCategory('All');
    setViewMode('explore');
    fetchQuote('All', currentQuote?.id);
  };

  const handleToggleFavorite = async () => {
    if (!currentQuote) return;
    const updated = currentQuote.is_favorite
      ? await api.unfavoriteQuote(currentQuote.id)
      : await api.favoriteQuote(currentQuote.id, true);
    setCurrentQuote(updated);
    fetchFavorites();
    showNotice(updated.is_favorite ? 'Added to favorites.' : 'Removed from favorites.');
  };

  const handleSaveToMySpace = async () => {
    if (!currentQuote) return;
    const updated = await api.favoriteQuote(currentQuote.id, true);
    setCurrentQuote(updated);
    await api.createComfortItem({
      item_type: 'quote',
      title: `${currentQuote.category} Reminder`,
      content: `“${currentQuote.text}” — ${currentQuote.author}`,
    });
    fetchFavorites();
    showNotice('Saved to My Space & Personal Comfort Collection.');
  };

  const handleCopy = async (q: Quote) => {
    await navigator.clipboard.writeText(`“${q.text}” — ${q.author}`);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  };

  const handleShare = async (q: Quote) => {
    const shareText = `“${q.text}” — ${q.author}\n\n(From Mindwell — A little space for everything you feel)`;
    if (navigator.share) {
      try {
        await navigator.share({ title: 'A Little Reminder from Mindwell', text: shareText });
        return;
      } catch {
        // fallback to clipboard
      }
    }
    await navigator.clipboard.writeText(shareText);
    showNotice('Quote copied and ready to share.');
  };

  const handleRemoveFavorite = async (quoteId: number) => {
    await api.unfavoriteQuote(quoteId);
    setFavorites((prev) => prev.filter((f) => f.quote_id !== quoteId));
    if (currentQuote?.id === quoteId) {
      setCurrentQuote({ ...currentQuote, is_favorite: false });
    }
  };

  return (
    <div className="lg:h-full lg:min-h-0 flex flex-col gap-4">
      <PageHeader
        title="A Little Reminder"
        subtitle="Gentle words chosen whenever you feel like reading one—never inferred from your journal."
        actions={
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setViewMode('explore')}
              className={`px-4 py-2 rounded-full text-xs font-semibold transition cursor-pointer ${
                viewMode === 'explore'
                  ? 'bg-[var(--mw-accent-primary)] text-[var(--mw-on-primary)]'
                  : 'mw-surface text-[var(--mw-text-secondary)] hover:text-[var(--mw-text-primary)]'
              }`}
            >
              Browse Quotes
            </button>
            <button
              type="button"
              onClick={() => setViewMode('favorites')}
              className={`px-4 py-2 rounded-full text-xs font-semibold transition cursor-pointer ${
                viewMode === 'favorites'
                  ? 'bg-[var(--mw-accent-rose)] text-[var(--mw-on-primary)]'
                  : 'mw-surface text-[var(--mw-text-secondary)] hover:text-[var(--mw-text-primary)]'
              }`}
            >
              Saved Quotes ({favorites.length})
            </button>
          </div>
        }
      />

      {notice && (
        <div className="shrink-0 px-4 py-2 rounded-2xl mw-surface text-[var(--mw-accent-teal)] text-xs font-medium">
          {notice}
        </div>
      )}

      {viewMode === 'explore' ? (
        <div className="flex-1 min-h-0 flex flex-col gap-4">
          <div className="shrink-0 flex flex-wrap gap-2">
            {['All', ...categories].map((cat) => {
              const isActive = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => handleCategorySelect(cat)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-medium border transition cursor-pointer ${
                    isActive
                      ? 'bg-[var(--mw-accent-primary)] border-[var(--mw-accent-primary)] text-[var(--mw-on-primary)] font-semibold'
                      : 'mw-surface text-[var(--mw-text-secondary)] hover:text-[var(--mw-text-primary)] hover:border-[var(--mw-border-strong)]'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>

          <div className="flex-1 min-h-0 flex items-center justify-center">
            <motion.div
              key={currentQuote?.id || 'loading'}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              className="relative overflow-hidden mw-card rounded-3xl p-7 sm:p-11 max-w-4xl w-full"
            >
              <div
                className="absolute inset-0 pointer-events-none opacity-80"
                style={{
                  background:
                    'radial-gradient(circle at 85% 15%, var(--mw-glow-a), transparent 48%), radial-gradient(circle at 12% 90%, var(--mw-glow-b), transparent 45%)',
                }}
              />

              <div className="relative z-10">
                {loadingQuote || !currentQuote ? (
                  <div className="space-y-4">
                    <div className="h-6 w-28 rounded-full bg-[var(--mw-bg-surface)] animate-pulse" />
                    <div className="h-20 rounded-2xl bg-[var(--mw-bg-surface)] animate-pulse" />
                    <div className="h-4 w-36 rounded-full bg-[var(--mw-bg-surface)] animate-pulse" />
                  </div>
                ) : (
                  <div className="space-y-5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="px-3 py-1 rounded-full mw-surface text-[var(--mw-accent-primary)] text-xs font-medium">
                        {currentQuote.category}
                      </span>
                      {currentQuote.is_original && (
                        <span className="text-[11px] text-[var(--mw-accent-gold)]">
                          Mindwell original
                        </span>
                      )}
                    </div>

                    <blockquote className="font-serif text-2xl sm:text-4xl leading-relaxed text-[var(--mw-text-primary)]">
                      “{currentQuote.text}”
                    </blockquote>

                    <p className="text-sm font-medium text-[var(--mw-accent-rose)]">
                      — {currentQuote.author}
                    </p>

                    <div className="pt-4 border-t border-[var(--mw-border)] flex flex-wrap items-center justify-between gap-3">
                      <div className="flex flex-wrap items-center gap-2.5">
                        <button
                          type="button"
                          onClick={() => fetchQuote(selectedCategory, currentQuote.id)}
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[var(--mw-accent-teal)] text-[var(--mw-on-primary)] text-xs font-semibold hover:opacity-90 transition cursor-pointer"
                        >
                          <RefreshCw className="w-3.5 h-3.5" />
                          Another Reminder
                        </button>
                        <button
                          type="button"
                          onClick={handleSurpriseMe}
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full mw-surface text-[var(--mw-accent-gold)] text-xs font-medium hover:border-[var(--mw-border-strong)] transition cursor-pointer"
                        >
                          <Sparkles className="w-3.5 h-3.5" />
                          Surprise Me
                        </button>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={handleToggleFavorite}
                          className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-medium border transition cursor-pointer ${
                            currentQuote.is_favorite
                              ? 'bg-[var(--mw-bg-elevated)] border-[var(--mw-accent-rose)] text-[var(--mw-accent-rose)]'
                              : 'mw-surface text-[var(--mw-text-secondary)] hover:text-[var(--mw-text-primary)]'
                          }`}
                        >
                          <Heart
                            className={`w-3.5 h-3.5 ${
                              currentQuote.is_favorite
                                ? 'fill-[var(--mw-accent-rose)] text-[var(--mw-accent-rose)]'
                                : ''
                            }`}
                          />
                          {currentQuote.is_favorite ? 'Favorited' : 'Favorite'}
                        </button>

                        <button
                          type="button"
                          onClick={() => handleCopy(currentQuote)}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs mw-surface text-[var(--mw-text-secondary)] hover:text-[var(--mw-text-primary)] transition cursor-pointer"
                        >
                          {copied ? (
                            <Check className="w-3.5 h-3.5 text-[var(--mw-accent-teal)]" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                          {copied ? 'Copied' : 'Copy'}
                        </button>

                        <button
                          type="button"
                          onClick={() => handleShare(currentQuote)}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs mw-surface text-[var(--mw-text-secondary)] hover:text-[var(--mw-text-primary)] transition cursor-pointer"
                        >
                          <Share2 className="w-3.5 h-3.5" />
                          Share
                        </button>

                        <button
                          type="button"
                          onClick={handleSaveToMySpace}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs mw-surface text-[var(--mw-accent-primary)] font-medium hover:border-[var(--mw-border-strong)] transition cursor-pointer"
                        >
                          <BookmarkPlus className="w-3.5 h-3.5" />
                          Save to My Space
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </motion.div>
          </div>
        </div>
      ) : (
        <div className="flex-1 min-h-0 overflow-y-auto pr-1 grid grid-cols-1 md:grid-cols-2 gap-4 content-start">
          {favorites.length === 0 ? (
            <div className="md:col-span-2 py-12 text-center mw-card rounded-3xl">
              <Heart className="w-7 h-7 text-[var(--mw-accent-rose)] mx-auto mb-2" />
              <p className="font-serif text-xl text-[var(--mw-text-primary)]">No saved quotes yet</p>
              <p className="text-sm text-[var(--mw-text-secondary)] mt-1">
                Tap Favorite on any reminder to keep it close here.
              </p>
            </div>
          ) : (
            favorites.map((fav) => (
              <div
                key={fav.id}
                className="p-5 rounded-3xl mw-card flex flex-col justify-between gap-3"
              >
                <div>
                  <span className="inline-block px-2.5 py-0.5 rounded-full mw-surface text-[var(--mw-accent-primary)] text-[11px] font-medium mb-2.5">
                    {fav.quote.category}
                  </span>
                  <p className="font-serif text-xl leading-relaxed text-[var(--mw-text-primary)]">
                    “{fav.quote.text}”
                  </p>
                  <p className="text-xs text-[var(--mw-accent-rose)] mt-2">— {fav.quote.author}</p>
                </div>

                <div className="flex items-center justify-end gap-2 pt-2.5 border-t border-[var(--mw-border)]">
                  <button
                    type="button"
                    onClick={() => handleCopy(fav.quote)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs text-[var(--mw-text-secondary)] hover:bg-[var(--mw-bg-surface)] hover:text-[var(--mw-text-primary)] cursor-pointer"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    Copy
                  </button>
                  <button
                    type="button"
                    onClick={() => handleRemoveFavorite(fav.quote_id)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs text-[var(--mw-accent-rose)] hover:bg-[var(--mw-bg-surface)] cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Remove
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
};
