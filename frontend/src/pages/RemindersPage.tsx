import React, { useCallback, useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { BookmarkPlus, Check, Copy, Heart, RefreshCw, Share2, Sparkles, Trash2 } from 'lucide-react';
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
    <div className="h-full min-h-0 flex flex-col gap-4 overflow-hidden">
      <div className="shrink-0 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-serif text-2xl sm:text-3xl font-medium text-[#2E2925]">A Little Reminder</h1>
          <p className="text-xs text-[#726961]">
            Gentle words chosen whenever you feel like reading one—never inferred from your journal.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setViewMode('explore')}
            className={`px-4 py-1.5 rounded-full text-xs font-medium transition cursor-pointer ${
              viewMode === 'explore'
                ? 'bg-[#2E2925] text-[#FAF7F2]'
                : 'bg-[#F4EFE7] text-[#4B443E] hover:bg-[#EAE2D6]'
            }`}
          >
            Browse Quotes
          </button>
          <button
            type="button"
            onClick={() => setViewMode('favorites')}
            className={`px-4 py-1.5 rounded-full text-xs font-medium transition cursor-pointer ${
              viewMode === 'favorites'
                ? 'bg-[#B98386] text-white'
                : 'bg-[#F4EFE7] text-[#4B443E] hover:bg-[#EAE2D6]'
            }`}
          >
            Favorites ({favorites.length})
          </button>
        </div>
      </div>

      {notice && (
        <div className="shrink-0 px-4 py-2 rounded-2xl bg-[#E8F0EB] text-[#3B5244] text-xs font-medium">
          {notice}
        </div>
      )}

      {viewMode === 'explore' ? (
        <div className="flex-1 min-h-0 flex flex-col gap-4">
          {/* Category Pills */}
          <div className="shrink-0 flex flex-wrap gap-1.5">
            {['All', ...categories].map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => handleCategorySelect(cat)}
                className={`px-3 py-1 rounded-full text-xs font-medium transition cursor-pointer ${
                  selectedCategory === cat
                    ? 'bg-[#8D81AC] text-white shadow-xs'
                    : 'bg-white/85 border border-[#EAE2D6] text-[#4B443E] hover:bg-[#EEEAF5]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          {/* Quote Showcase Card */}
          <div className="flex-1 min-h-0 flex items-center justify-center">
            <motion.div
              key={currentQuote?.id || 'loading'}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-white/90 border border-[#EAE2D6] rounded-3xl p-7 sm:p-10 shadow-xs max-w-3xl w-full"
            >
            {loadingQuote || !currentQuote ? (
              <div className="space-y-4">
                <div className="h-6 w-24 rounded-full bg-[#F4EFE7] animate-pulse" />
                <div className="h-16 rounded-2xl bg-[#F4EFE7] animate-pulse" />
                <div className="h-4 w-32 rounded-full bg-[#F4EFE7] animate-pulse" />
              </div>
            ) : (
              <div className="space-y-6">
                <div className="flex items-center justify-between gap-2">
                  <span className="px-3 py-1 rounded-full bg-[#EEEAF5] text-[#4E4469] text-xs font-medium">
                    {currentQuote.category}
                  </span>
                  {currentQuote.is_original && (
                    <span className="text-[11px] text-[#968D84]">Mindwell original</span>
                  )}
                </div>

                <blockquote className="font-serif text-2xl sm:text-3xl leading-relaxed text-[#2E2925]">
                  “{currentQuote.text}”
                </blockquote>

                <p className="text-sm text-[#726961]">— {currentQuote.author}</p>

                <div className="pt-4 border-t border-[#EAE2D6]/70 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => fetchQuote(selectedCategory, currentQuote.id)}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#6F8D7B] text-white text-xs font-medium hover:bg-[#577362] transition cursor-pointer"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      Show Another
                    </button>
                    <button
                      type="button"
                      onClick={handleSurpriseMe}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#EEEAF5] text-[#4E4469] text-xs font-medium hover:bg-[#DDD6EA] transition cursor-pointer"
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
                          ? 'bg-[#F6E9E9] border-[#ECD4D5] text-[#7E4D50]'
                          : 'bg-[#FAF7F2] border-[#EAE2D6] text-[#4B443E] hover:bg-[#F4EFE7]'
                      }`}
                    >
                      <Heart
                        className={`w-3.5 h-3.5 ${
                          currentQuote.is_favorite ? 'fill-[#B98386] text-[#B98386]' : ''
                        }`}
                      />
                      {currentQuote.is_favorite ? 'Favorited' : 'Favorite'}
                    </button>

                    <button
                      type="button"
                      onClick={() => handleCopy(currentQuote)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs bg-[#FAF7F2] border border-[#EAE2D6] text-[#4B443E] hover:bg-[#F4EFE7] transition cursor-pointer"
                    >
                      {copied ? <Check className="w-3.5 h-3.5 text-[#577362]" /> : <Copy className="w-3.5 h-3.5" />}
                      {copied ? 'Copied' : 'Copy'}
                    </button>

                    <button
                      type="button"
                      onClick={() => handleShare(currentQuote)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs bg-[#FAF7F2] border border-[#EAE2D6] text-[#4B443E] hover:bg-[#F4EFE7] transition cursor-pointer"
                    >
                      <Share2 className="w-3.5 h-3.5" />
                      Share
                    </button>

                    <button
                      type="button"
                      onClick={handleSaveToMySpace}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs bg-[#E8F0EB] text-[#3B5244] font-medium hover:bg-[#D2E1D7] transition cursor-pointer"
                    >
                      <BookmarkPlus className="w-3.5 h-3.5" />
                      Save to My Space
                    </button>
                  </div>
                </div>
              </div>
            )}
            </motion.div>
          </div>
        </div>
      ) : (
        <div className="flex-1 min-h-0 overflow-y-auto pr-1 grid grid-cols-1 md:grid-cols-2 gap-4 content-start">
          {favorites.length === 0 ? (
            <div className="md:col-span-2 py-12 text-center bg-white/85 border border-[#EAE2D6] rounded-3xl">
              <Heart className="w-7 h-7 text-[#968D84] mx-auto mb-2" />
              <p className="font-serif text-lg text-[#4B443E]">No favorite quotes yet</p>
              <p className="text-sm text-[#726961] mt-1">
                Tap Favorite on any reminder to keep it close here.
              </p>
            </div>
          ) : (
            favorites.map((fav) => (
              <div
                key={fav.id}
                className="p-6 rounded-3xl bg-white/90 border border-[#EAE2D6] flex flex-col justify-between gap-4"
              >
                <div>
                  <span className="inline-block px-2.5 py-0.5 rounded-full bg-[#EEEAF5] text-[#4E4469] text-[11px] font-medium mb-3">
                    {fav.quote.category}
                  </span>
                  <p className="font-serif text-lg leading-relaxed text-[#2E2925]">
                    “{fav.quote.text}”
                  </p>
                  <p className="text-xs text-[#726961] mt-2">— {fav.quote.author}</p>
                </div>

                <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#EAE2D6]/60">
                  <button
                    type="button"
                    onClick={() => handleCopy(fav.quote)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs text-[#4B443E] hover:bg-[#F4EFE7] cursor-pointer"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    Copy
                  </button>
                  <button
                    type="button"
                    onClick={() => handleRemoveFavorite(fav.quote_id)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs text-[#8F5558] hover:bg-[#F6E9E9] cursor-pointer"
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
