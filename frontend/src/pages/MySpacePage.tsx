import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BookOpen,
  CalendarClock,
  Check,
  Copy,
  Edit3,
  Heart,
  Image as ImageIcon,
  MailOpen,
  Plus,
  Search,
  Sparkles,
  Stars,
  Trash2,
} from 'lucide-react';
import { PageHeader } from '../components/PageHeader';
import { SecureImage } from '../components/SecureImage';
import { api } from '../services/api';
import type {
  ComfortItem,
  ComfortItemType,
  FavoriteQuote,
  FutureLetter,
  JournalEntry,
  SavedAIResponse,
  SavedMemory,
  UnsentLetter,
} from '../types';
import { formatFriendlyDate } from '../utils/dates';

type MySpaceCategory =
  | 'comfort'
  | 'little-things'
  | 'words-i-needed'
  | 'quotes'
  | 'journal'
  | 'unsent'
  | 'future';

const COMFORT_TYPES: { value: ComfortItemType; label: string }[] = [
  { value: 'song', label: 'Favorite Song' },
  { value: 'quote', label: 'Quote' },
  { value: 'photo', label: 'Photo' },
  { value: 'reminder', label: 'Personal Reminder' },
  { value: 'memory', label: 'Meaningful Memory' },
  { value: 'kind_message', label: 'Kind Message' },
  { value: 'other', label: 'Other' },
];

export const MySpacePage: React.FC = () => {
  const [category, setCategory] = useState<MySpaceCategory>('comfort');
  const [searchQuery, setSearchQuery] = useState('');

  const [memories, setMemories] = useState<SavedMemory[]>([]);
  const [comfortItems, setComfortItems] = useState<ComfortItem[]>([]);
  const [comfortFilter, setComfortFilter] = useState<string>('all');
  const [wordsINeeded, setWordsINeeded] = useState<SavedAIResponse[]>([]);
  const [favoriteQuotes, setFavoriteQuotes] = useState<FavoriteQuote[]>([]);
  const [entries, setEntries] = useState<JournalEntry[]>([]);
  const [unsentLetters, setUnsentLetters] = useState<UnsentLetter[]>([]);
  const [futureLetters, setFutureLetters] = useState<FutureLetter[]>([]);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const [editingComfortId, setEditingComfortId] = useState<number | null>(null);
  const [comfortType, setComfortType] = useState<ComfortItemType>('song');
  const [comfortTitle, setComfortTitle] = useState('');
  const [comfortContent, setComfortContent] = useState('');
  const [comfortRef, setComfortRef] = useState('');
  const [comfortImagePath, setComfortImagePath] = useState<string | null>(null);
  const [uploadingComfortImage, setUploadingComfortImage] = useState(false);
  const [savingComfort, setSavingComfort] = useState(false);

  const [error, setError] = useState<string | null>(null);

  const loadAll = useCallback(async () => {
    try {
      const [mems, comfort, savedAI, favQuotes, jEntries, unsent, future] = await Promise.all([
        api.listMemories(),
        api.listComfortItems(),
        api.listSavedResponses(),
        api.listFavoriteQuotes(),
        api.listJournal(),
        api.listUnsentLetters(),
        api.listFutureLetters(),
      ]);
      setMemories(mems);
      setComfortItems(comfort);
      setWordsINeeded(savedAI);
      setFavoriteQuotes(favQuotes);
      setEntries(jEntries);
      setUnsentLetters(unsent);
      setFutureLetters(future);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load your space.');
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleCopyText = async (key: string, text: string) => {
    await navigator.clipboard.writeText(text);
    setCopiedId(key);
    window.setTimeout(() => setCopiedId(null), 1800);
  };

  const handleComfortImageChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingComfortImage(true);
    setError(null);
    try {
      const res = await api.uploadImage(file);
      setComfortImagePath(res.image_path);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Image upload failed.');
    } finally {
      setUploadingComfortImage(false);
    }
  };

  const resetComfortForm = () => {
    setEditingComfortId(null);
    setComfortType('song');
    setComfortTitle('');
    setComfortContent('');
    setComfortRef('');
    setComfortImagePath(null);
  };

  const handleSaveComfort = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!comfortTitle.trim()) return;
    setSavingComfort(true);
    setError(null);
    try {
      if (editingComfortId) {
        const updated = await api.updateComfortItem(editingComfortId, {
          item_type: comfortType,
          title: comfortTitle.trim(),
          content: comfortContent.trim() || null,
          url_or_ref: comfortRef.trim() || null,
          image_path: comfortImagePath,
        });
        setComfortItems((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
      } else {
        const created = await api.createComfortItem({
          item_type: comfortType,
          title: comfortTitle.trim(),
          content: comfortContent.trim() || null,
          url_or_ref: comfortRef.trim() || null,
          image_path: comfortImagePath,
        });
        setComfortItems((prev) => [created, ...prev]);
      }
      resetComfortForm();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save comfort item.');
    } finally {
      setSavingComfort(false);
    }
  };

  const handleDeleteComfort = async (id: number) => {
    await api.deleteComfortItem(id);
    setComfortItems((prev) => prev.filter((c) => c.id !== id));
    if (editingComfortId === id) resetComfortForm();
  };

  const q = searchQuery.trim().toLowerCase();
  const matches = (parts: (string | null | undefined)[]) =>
    !q || parts.some((p) => (p || '').toLowerCase().includes(q));

  const filteredComfortItems = comfortItems
    .filter((i) => comfortFilter === 'all' || i.item_type === comfortFilter)
    .filter((i) => matches([i.title, i.content, i.url_or_ref]));

  const filteredMemories = memories.filter((m) => matches([m.title, m.content, m.category_tag]));
  const filteredWords = wordsINeeded.filter((w) => matches([w.content]));
  const filteredQuotes = favoriteQuotes.filter((f) =>
    matches([f.quote.text, f.quote.author, f.quote.category])
  );
  const filteredEntries = entries.filter((e) => matches([e.title, e.content]));
  const filteredUnsent = unsentLetters.filter((l) =>
    matches([l.title, l.recipient_name, l.content])
  );
  const filteredFuture = futureLetters.filter((l) => matches([l.title, l.content]));

  const categoryTabs: { id: MySpaceCategory; label: string; count: number }[] = [
    { id: 'comfort', label: 'Comfort Collection', count: comfortItems.length },
    { id: 'little-things', label: 'Little Things', count: memories.length },
    { id: 'words-i-needed', label: 'Words I Needed', count: wordsINeeded.length },
    { id: 'quotes', label: 'Favorite Quotes', count: favoriteQuotes.length },
    { id: 'journal', label: 'Journal Entries', count: entries.length },
    { id: 'unsent', label: 'Unsent Letters', count: unsentLetters.length },
    { id: 'future', label: 'Future Letters', count: futureLetters.length },
  ];

  return (
    <div className="lg:h-full lg:min-h-0 flex flex-col gap-3.5">
      <PageHeader
        title="My Space"
        subtitle="Everything you have kept close—comfort items, memories, quotes, letters, and journal entries."
        actions={
          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-[var(--mw-text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search My Space..."
              className="w-full pl-9 pr-3.5 py-2 rounded-full mw-input text-xs sm:text-sm"
            />
          </div>
        }
      />

      {error && (
        <div className="shrink-0 p-3 rounded-2xl mw-surface text-xs text-[var(--mw-accent-rose)]">
          {error}
        </div>
      )}

      {/* Category Pills */}
      <div className="shrink-0 flex flex-wrap gap-2 border-b border-[var(--mw-border)] pb-2.5">
        {categoryTabs.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setCategory(item.id)}
            className={`px-3.5 py-1.5 rounded-full text-xs font-medium transition cursor-pointer ${
              category === item.id
                ? 'bg-[var(--mw-accent-primary)] text-[var(--mw-on-primary)] font-semibold'
                : 'mw-surface text-[var(--mw-text-secondary)] hover:text-[var(--mw-text-primary)]'
            }`}
          >
            {item.label} ({item.count})
          </button>
        ))}
      </div>

      <div className="flex-1 min-h-0 overflow-y-auto pr-1">
        {/* 1. COMFORT COLLECTION */}
        {category === 'comfort' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <form
              onSubmit={handleSaveComfort}
              className="lg:col-span-5 mw-card rounded-3xl p-5 space-y-3 self-start"
            >
              <div className="flex items-center justify-between">
                <h2 className="font-serif text-lg font-medium text-[var(--mw-text-primary)]">
                  {editingComfortId ? 'Edit comfort item' : 'Add to Comfort Collection'}
                </h2>
                {editingComfortId && (
                  <button
                    type="button"
                    onClick={resetComfortForm}
                    className="text-xs text-[var(--mw-text-secondary)] underline cursor-pointer"
                  >
                    Cancel
                  </button>
                )}
              </div>

              <select
                value={comfortType}
                onChange={(e) => setComfortType(e.target.value as ComfortItemType)}
                className="w-full px-3.5 py-2 rounded-xl mw-input text-sm"
              >
                {COMFORT_TYPES.map((t) => (
                  <option key={t.value} value={t.value}>
                    {t.label}
                  </option>
                ))}
              </select>

              <input
                type="text"
                required
                value={comfortTitle}
                onChange={(e) => setComfortTitle(e.target.value)}
                placeholder="Title (e.g., Rainy Day Song, Note from Mom)..."
                className="w-full px-3.5 py-2 rounded-xl mw-input text-sm"
              />

              <textarea
                rows={3}
                value={comfortContent}
                onChange={(e) => setComfortContent(e.target.value)}
                placeholder="Details, lyrics, words, or why it comforts you..."
                className="w-full px-3.5 py-2 rounded-xl mw-input text-sm"
              />

              <input
                type="text"
                value={comfortRef}
                onChange={(e) => setComfortRef(e.target.value)}
                placeholder="Optional link or artist/source..."
                className="w-full px-3.5 py-2 rounded-xl mw-input text-xs"
              />

              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl mw-surface hover:border-[var(--mw-border-strong)] text-xs text-[var(--mw-text-secondary)] cursor-pointer">
                  <ImageIcon className="w-4 h-4 text-[var(--mw-accent-primary)]" />
                  {uploadingComfortImage
                    ? 'Uploading...'
                    : comfortImagePath
                    ? 'Replace photo'
                    : 'Attach photo'}
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/gif"
                    onChange={handleComfortImageChange}
                    className="hidden"
                  />
                </label>

                <button
                  type="submit"
                  disabled={savingComfort || !comfortTitle.trim()}
                  className="px-5 py-2 rounded-full mw-btn-primary text-xs sm:text-sm font-semibold hover:opacity-95 disabled:opacity-50 cursor-pointer"
                >
                  <Plus className="w-4 h-4 inline mr-1" />
                  {savingComfort ? 'Saving...' : editingComfortId ? 'Update' : 'Save Item'}
                </button>
              </div>

              {comfortImagePath && (
                <div className="flex items-center gap-3">
                  <SecureImage
                    imagePath={comfortImagePath}
                    alt="Comfort item preview"
                    className="w-14 h-14 rounded-xl object-cover border border-[var(--mw-border)]"
                  />
                  <button
                    type="button"
                    onClick={() => setComfortImagePath(null)}
                    className="text-xs text-[var(--mw-accent-rose)] underline cursor-pointer"
                  >
                    Remove
                  </button>
                </div>
              )}
            </form>

            <div className="lg:col-span-7 space-y-3">
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => setComfortFilter('all')}
                  className={`px-3 py-1 rounded-full text-xs cursor-pointer ${
                    comfortFilter === 'all'
                      ? 'bg-[var(--mw-accent-primary)] text-[var(--mw-on-primary)] font-semibold'
                      : 'mw-surface text-[var(--mw-text-secondary)]'
                  }`}
                >
                  All
                </button>
                {COMFORT_TYPES.map((t) => (
                  <button
                    key={t.value}
                    type="button"
                    onClick={() => setComfortFilter(t.value)}
                    className={`px-3 py-1 rounded-full text-xs cursor-pointer ${
                      comfortFilter === t.value
                        ? 'bg-[var(--mw-accent-primary)] text-[var(--mw-on-primary)] font-semibold'
                        : 'mw-surface text-[var(--mw-text-secondary)]'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              {filteredComfortItems.length === 0 ? (
                <div className="py-12 text-center mw-card rounded-3xl text-sm text-[var(--mw-text-secondary)]">
                  Nothing in this comfort category yet.
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  {filteredComfortItems.map((item) => (
                    <div
                      key={item.id}
                      className="p-4 rounded-3xl mw-card flex flex-col justify-between gap-2.5"
                    >
                      <div className="space-y-1.5">
                        {item.image_path && (
                          <SecureImage
                            imagePath={item.image_path}
                            alt={item.title}
                            className="w-full h-32 rounded-2xl object-cover"
                          />
                        )}
                        <span className="inline-block px-2.5 py-0.5 rounded-full mw-surface text-[var(--mw-accent-primary)] text-[10px]">
                          {COMFORT_TYPES.find((t) => t.value === item.item_type)?.label ||
                            item.item_type}
                        </span>
                        <h4 className="font-serif text-base font-medium text-[var(--mw-text-primary)]">
                          {item.title}
                        </h4>
                        {item.content && (
                          <p className="text-xs sm:text-sm text-[var(--mw-text-secondary)] whitespace-pre-wrap">
                            {item.content}
                          </p>
                        )}
                        {item.url_or_ref && (
                          <p className="text-xs text-[var(--mw-accent-teal)] break-all">
                            {item.url_or_ref}
                          </p>
                        )}
                      </div>
                      <div className="flex items-center justify-between pt-2 border-t border-[var(--mw-border)] text-xs text-[var(--mw-text-muted)]">
                        <span>{formatFriendlyDate(item.created_at)}</span>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingComfortId(item.id);
                              setComfortType(item.item_type);
                              setComfortTitle(item.title);
                              setComfortContent(item.content || '');
                              setComfortRef(item.url_or_ref || '');
                              setComfortImagePath(item.image_path);
                            }}
                            className="hover:text-[var(--mw-text-primary)] cursor-pointer"
                            aria-label="Edit comfort item"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteComfort(item.id)}
                            className="hover:text-[var(--mw-accent-rose)] cursor-pointer"
                            aria-label="Delete comfort item"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* 2. LITTLE THINGS MEMORIES */}
        {category === 'little-things' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs sm:text-sm text-[var(--mw-text-secondary)]">
                Moments tucked into your magical jar
              </span>
              <Link
                to="/little-things"
                className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full mw-surface text-[var(--mw-accent-gold)] text-xs font-medium hover:border-[var(--mw-border-strong)] transition"
              >
                <Stars className="w-3.5 h-3.5" />
                Open Magical Jar
              </Link>
            </div>
            {filteredMemories.length === 0 ? (
              <div className="py-12 text-center mw-card rounded-3xl text-sm text-[var(--mw-text-secondary)]">
                No matching Little Things memories yet.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {filteredMemories.map((mem) => (
                  <div key={mem.id} className="mw-card rounded-3xl p-5 space-y-2">
                    {mem.image_path && (
                      <SecureImage
                        imagePath={mem.image_path}
                        alt={mem.title || 'Saved memory'}
                        className="w-full h-32 rounded-2xl object-cover"
                      />
                    )}
                    {mem.category_tag && (
                      <span className="inline-block px-2.5 py-0.5 rounded-full mw-surface text-[var(--mw-accent-gold)] text-[11px]">
                        {mem.category_tag}
                      </span>
                    )}
                    {mem.title && (
                      <h4 className="font-serif text-lg font-medium text-[var(--mw-text-primary)]">
                        {mem.title}
                      </h4>
                    )}
                    <p className="text-sm text-[var(--mw-text-secondary)] whitespace-pre-wrap">
                      {mem.content}
                    </p>
                    <p className="text-xs text-[var(--mw-text-muted)]">
                      {formatFriendlyDate(mem.created_at)}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* 3. WORDS I NEEDED */}
        {category === 'words-i-needed' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredWords.length === 0 ? (
              <div className="md:col-span-2 py-12 text-center mw-card rounded-3xl">
                <Sparkles className="w-6 h-6 text-[var(--mw-accent-teal)] mx-auto mb-2" />
                <p className="text-sm text-[var(--mw-text-secondary)]">
                  Responses you save from <strong className="text-[var(--mw-text-primary)]">Talk it out</strong> appear here.
                </p>
                <Link
                  to="/talk"
                  className="inline-block mt-3 text-xs font-medium text-[var(--mw-accent-primary)] underline"
                >
                  Open Talk it out
                </Link>
              </div>
            ) : (
              filteredWords.map((resp) => (
                <div
                  key={resp.id}
                  className="p-5 rounded-3xl mw-card flex flex-col justify-between gap-3"
                >
                  <p className="text-sm leading-relaxed text-[var(--mw-text-primary)] whitespace-pre-wrap">
                    “{resp.content}”
                  </p>
                  <div className="flex items-center justify-between pt-2.5 border-t border-[var(--mw-border)] text-xs text-[var(--mw-text-secondary)]">
                    <span>{formatFriendlyDate(resp.created_at)}</span>
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={async () => {
                          const updated = await api.updateSavedResponse(resp.id, !resp.is_favorite);
                          setWordsINeeded((prev) => prev.map((r) => (r.id === resp.id ? updated : r)));
                        }}
                        className="inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Heart
                          className={`w-3.5 h-3.5 ${
                            resp.is_favorite
                              ? 'fill-[var(--mw-accent-rose)] text-[var(--mw-accent-rose)]'
                              : ''
                          }`}
                        />
                        {resp.is_favorite ? 'Favorite' : 'Mark favorite'}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleCopyText(`ai-${resp.id}`, resp.content)}
                        className="inline-flex items-center gap-1 cursor-pointer"
                      >
                        {copiedId === `ai-${resp.id}` ? (
                          <Check className="w-3.5 h-3.5 text-[var(--mw-accent-teal)]" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                        Copy
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          await api.deleteSavedResponse(resp.id);
                          setWordsINeeded((prev) => prev.filter((r) => r.id !== resp.id));
                        }}
                        className="hover:text-[var(--mw-accent-rose)] cursor-pointer"
                        aria-label="Delete saved response"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* 4. FAVORITE QUOTES */}
        {category === 'quotes' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredQuotes.length === 0 ? (
              <div className="md:col-span-2 py-12 text-center mw-card rounded-3xl text-sm text-[var(--mw-text-secondary)]">
                Quotes you save from A Little Reminder appear here.
              </div>
            ) : (
              filteredQuotes.map((fav) => (
                <div
                  key={fav.id}
                  className="p-5 rounded-3xl mw-card flex flex-col justify-between gap-3"
                >
                  <div>
                    <span className="inline-block px-2.5 py-0.5 rounded-full mw-surface text-[var(--mw-accent-primary)] text-[11px] mb-2">
                      {fav.quote.category}
                    </span>
                    <p className="font-serif text-xl text-[var(--mw-text-primary)]">
                      “{fav.quote.text}”
                    </p>
                    <p className="text-xs text-[var(--mw-accent-rose)] mt-2">— {fav.quote.author}</p>
                  </div>
                  <div className="flex justify-end gap-3 text-xs pt-2 border-t border-[var(--mw-border)]">
                    <button
                      type="button"
                      onClick={() =>
                        handleCopyText(`q-${fav.id}`, `“${fav.quote.text}” — ${fav.quote.author}`)
                      }
                      className="inline-flex items-center gap-1 text-[var(--mw-text-secondary)] hover:text-[var(--mw-text-primary)] cursor-pointer"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      {copiedId === `q-${fav.id}` ? 'Copied' : 'Copy'}
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        await api.unfavoriteQuote(fav.quote_id);
                        setFavoriteQuotes((prev) => prev.filter((f) => f.id !== fav.id));
                      }}
                      className="inline-flex items-center gap-1 text-[var(--mw-accent-rose)] cursor-pointer"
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

        {/* 5. JOURNAL ENTRIES */}
        {category === 'journal' && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredEntries.length === 0 ? (
              <div className="md:col-span-3 py-12 text-center mw-card rounded-3xl text-sm text-[var(--mw-text-secondary)]">
                No matching journal entries yet.
              </div>
            ) : (
              filteredEntries.map((e) => (
                <Link
                  key={e.id}
                  to={`/journal?entry=${e.id}`}
                  className="mw-card rounded-3xl p-5 hover:border-[var(--mw-accent-teal)] transition flex flex-col justify-between gap-3"
                >
                  <div>
                    <div className="flex items-center gap-2 text-[var(--mw-accent-teal)] mb-2">
                      <BookOpen className="w-4 h-4" />
                      <span className="text-xs">{formatFriendlyDate(e.updated_at)}</span>
                    </div>
                    <h4 className="font-serif text-lg font-medium text-[var(--mw-text-primary)] truncate">
                      {e.title || (e.is_quick_vent ? 'Quick Vent' : 'Untitled entry')}
                    </h4>
                    <p className="text-sm text-[var(--mw-text-secondary)] line-clamp-3 mt-1">
                      {e.content}
                    </p>
                  </div>
                  <span className="text-xs text-[var(--mw-accent-teal)]">Open in Journal →</span>
                </Link>
              ))
            )}
          </div>
        )}

        {/* 6. UNSENT LETTERS */}
        {category === 'unsent' && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredUnsent.length === 0 ? (
              <div className="md:col-span-3 py-12 text-center mw-card rounded-3xl text-sm text-[var(--mw-text-secondary)]">
                No matching unsent letters yet.
              </div>
            ) : (
              filteredUnsent.map((l) => (
                <Link
                  key={l.id}
                  to="/journal?tab=unsent"
                  className="mw-card rounded-3xl p-5 hover:border-[var(--mw-accent-rose)] transition flex flex-col justify-between gap-3"
                >
                  <div>
                    <div className="flex items-center gap-2 text-[var(--mw-accent-rose)] mb-2">
                      <MailOpen className="w-4 h-4" />
                      <span className="text-xs">{formatFriendlyDate(l.updated_at)}</span>
                    </div>
                    <h4 className="font-serif text-lg font-medium text-[var(--mw-text-primary)] truncate">
                      {l.title || (l.recipient_name ? `To ${l.recipient_name}` : 'Unsent letter')}
                    </h4>
                    <p className="text-sm text-[var(--mw-text-secondary)] line-clamp-3 mt-1">
                      {l.content}
                    </p>
                  </div>
                  <span className="text-xs text-[var(--mw-accent-rose)]">
                    View in Letters I Never Sent →
                  </span>
                </Link>
              ))
            )}
          </div>
        )}

        {/* 7. FUTURE LETTERS */}
        {category === 'future' && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredFuture.length === 0 ? (
              <div className="md:col-span-3 py-12 text-center mw-card rounded-3xl text-sm text-[var(--mw-text-secondary)]">
                No sealed future letters yet.
              </div>
            ) : (
              filteredFuture.map((l) => (
                <Link
                  key={l.id}
                  to="/journal?tab=future"
                  className="mw-card rounded-3xl p-5 hover:border-[var(--mw-accent-gold)] transition flex flex-col justify-between gap-3"
                >
                  <div>
                    <div className="flex items-center gap-2 text-[var(--mw-accent-gold)] mb-2">
                      <CalendarClock className="w-4 h-4" />
                      <span className="text-xs">
                        {l.is_unlocked
                          ? 'Ready to read'
                          : `Opens ${formatFriendlyDate(l.unlock_date)}`}
                      </span>
                    </div>
                    <h4 className="font-serif text-lg font-medium text-[var(--mw-text-primary)] truncate">
                      {l.title || 'Letter to Future Me'}
                    </h4>
                    <p className="text-xs text-[var(--mw-text-muted)] mt-1">
                      {l.is_unlocked ? 'Unlocked and waiting for you' : 'Sealed until its opening date'}
                    </p>
                  </div>
                  <span className="text-xs text-[var(--mw-accent-gold)]">Open Time Capsules →</span>
                </Link>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
};
