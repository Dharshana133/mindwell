import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BookOpen,
  CalendarClock,
  Check,
  Copy,
  Heart,
  Image as ImageIcon,
  MailOpen,
  Plus,
  Shuffle,
  Sparkles,
  Trash2,
  Edit3,
} from 'lucide-react';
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

type MySpaceTab = 'little-things' | 'comfort-collection' | 'words-i-needed' | 'quotes' | 'writing';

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
  const [tab, setTab] = useState<MySpaceTab>('little-things');

  // Data collections
  const [memories, setMemories] = useState<SavedMemory[]>([]);
  const [revisitMemory, setRevisitMemory] = useState<SavedMemory | null>(null);
  const [comfortItems, setComfortItems] = useState<ComfortItem[]>([]);
  const [comfortFilter, setComfortFilter] = useState<string>('all');
  const [wordsINeeded, setWordsINeeded] = useState<SavedAIResponse[]>([]);
  const [favoriteQuotes, setFavoriteQuotes] = useState<FavoriteQuote[]>([]);
  const [entries, setEntries] = useState<JournalEntry[]>([]);
  const [unsentLetters, setUnsentLetters] = useState<UnsentLetter[]>([]);
  const [futureLetters, setFutureLetters] = useState<FutureLetter[]>([]);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Little Things Form state
  const [editingMemoryId, setEditingMemoryId] = useState<number | null>(null);
  const [memTitle, setMemTitle] = useState('');
  const [memContent, setMemContent] = useState('');
  const [memTag, setMemTag] = useState('');
  const [memImagePath, setMemImagePath] = useState<string | null>(null);
  const [uploadingMemImage, setUploadingMemImage] = useState(false);
  const [savingMem, setSavingMem] = useState(false);

  // Comfort Collection Form state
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

  // --- Little Things Jar Handlers ---
  const handleMemoryImageChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingMemImage(true);
    setError(null);
    try {
      const res = await api.uploadImage(file);
      setMemImagePath(res.image_path);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Image upload failed.');
    } finally {
      setUploadingMemImage(false);
    }
  };

  const resetMemoryForm = () => {
    setEditingMemoryId(null);
    setMemTitle('');
    setMemContent('');
    setMemTag('');
    setMemImagePath(null);
  };

  const handleSaveMemory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!memContent.trim()) return;
    setSavingMem(true);
    setError(null);
    try {
      if (editingMemoryId) {
        const updated = await api.updateMemory(editingMemoryId, {
          title: memTitle.trim() || null,
          content: memContent.trim(),
          category_tag: memTag.trim() || null,
          image_path: memImagePath,
        });
        setMemories((prev) => prev.map((m) => (m.id === updated.id ? updated : m)));
      } else {
        const created = await api.createMemory({
          title: memTitle.trim() || null,
          content: memContent.trim(),
          category_tag: memTag.trim() || null,
          image_path: memImagePath,
        });
        setMemories((prev) => [created, ...prev]);
      }
      resetMemoryForm();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save memory.');
    } finally {
      setSavingMem(false);
    }
  };

  const handleRevisitRandomMemory = async () => {
    if (memories.length === 0) return;
    const picked = await api.getRandomMemory(revisitMemory?.id);
    setRevisitMemory(picked);
  };

  const handleDeleteMemory = async (id: number) => {
    await api.deleteMemory(id);
    setMemories((prev) => prev.filter((m) => m.id !== id));
    if (revisitMemory?.id === id) setRevisitMemory(null);
    if (editingMemoryId === id) resetMemoryForm();
  };

  // --- Comfort Collection Handlers ---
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

  const filteredComfortItems =
    comfortFilter === 'all'
      ? comfortItems
      : comfortItems.filter((i) => i.item_type === comfortFilter);

  return (
    <div className="h-full min-h-0 flex flex-col gap-3 overflow-hidden">
      <div className="shrink-0">
        <h1 className="font-serif text-2xl sm:text-3xl font-medium text-[#2E2925]">My Space</h1>
        <p className="text-xs text-[#726961]">
          Everything you have kept close: memories, comforting words, quotes, and private writing.
        </p>
      </div>

      {error && (
        <div className="shrink-0 p-3 rounded-2xl bg-[#F6E9E9] text-xs text-[#8F5558]">{error}</div>
      )}

      {/* Tabs */}
      <div className="shrink-0 flex flex-wrap gap-2 border-b border-[#EAE2D6] pb-2.5">
        {[
          { id: 'little-things', label: `The Little Things (${memories.length})` },
          { id: 'comfort-collection', label: `Comfort Collection (${comfortItems.length})` },
          { id: 'words-i-needed', label: `Words I Needed (${wordsINeeded.length})` },
          { id: 'quotes', label: `Favorite Quotes (${favoriteQuotes.length})` },
          {
            id: 'writing',
            label: `Journal & Letters (${entries.length + unsentLetters.length + futureLetters.length})`,
          },
        ].map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id as MySpaceTab)}
            className={`px-3.5 py-1.5 rounded-full text-xs transition cursor-pointer ${
              tab === item.id
                ? 'bg-[#2E2925] text-[#FAF7F2] font-medium'
                : 'bg-[#F4EFE7] text-[#4B443E] hover:bg-[#EAE2D6]'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      <div className="flex-1 min-h-0 overflow-y-auto pr-1">

      {/* TAB 1: THE LITTLE THINGS JAR */}
      {tab === 'little-things' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form
            onSubmit={handleSaveMemory}
            className="lg:col-span-5 bg-white/90 border border-[#EAE2D6] rounded-3xl p-6 space-y-4 self-start"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-serif text-xl font-medium text-[#2E2925]">
                {editingMemoryId ? 'Edit memory' : 'Add to The Little Things Jar'}
              </h2>
              {editingMemoryId && (
                <button
                  type="button"
                  onClick={resetMemoryForm}
                  className="text-xs text-[#726961] underline cursor-pointer"
                >
                  Cancel edit
                </button>
              )}
            </div>

            <input
              type="text"
              value={memTitle}
              onChange={(e) => setMemTitle(e.target.value)}
              placeholder="Optional title (e.g., Afternoon sunlight, Kind text)..."
              className="w-full px-4 py-2.5 rounded-xl bg-[#FAF7F2] border border-[#EAE2D6] text-sm focus:outline-none"
            />

            <textarea
              rows={4}
              required
              value={memContent}
              onChange={(e) => setMemContent(e.target.value)}
              placeholder="A small good moment, achievement, kind message, or something that made you smile..."
              className="w-full px-4 py-3 rounded-xl bg-[#FAF7F2] border border-[#EAE2D6] text-sm focus:outline-none"
            />

            <input
              type="text"
              value={memTag}
              onChange={(e) => setMemTag(e.target.value)}
              placeholder="Optional tag (e.g., Smile, Small win, Kindness)..."
              className="w-full px-4 py-2 rounded-xl bg-[#FAF7F2] border border-[#EAE2D6] text-xs focus:outline-none"
            />

            <div className="space-y-2">
              <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#F4EFE7] hover:bg-[#EAE2D6] text-xs text-[#4B443E] cursor-pointer">
                <ImageIcon className="w-4 h-4" />
                {uploadingMemImage ? 'Uploading...' : memImagePath ? 'Replace photo' : 'Attach optional photo'}
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/gif"
                  onChange={handleMemoryImageChange}
                  className="hidden"
                />
              </label>
              {memImagePath && (
                <div className="flex items-center gap-3">
                  <SecureImage
                    imagePath={memImagePath}
                    alt="Memory preview"
                    className="w-16 h-16 rounded-xl object-cover border border-[#EAE2D6]"
                  />
                  <button
                    type="button"
                    onClick={() => setMemImagePath(null)}
                    className="text-xs text-[#8F5558] underline cursor-pointer"
                  >
                    Remove photo
                  </button>
                </div>
              )}
            </div>

            <button
              type="submit"
              disabled={savingMem || !memContent.trim()}
              className="w-full py-2.5 rounded-full bg-[#6F8D7B] text-white text-sm font-medium hover:bg-[#577362] disabled:opacity-50 cursor-pointer"
            >
              {savingMem ? 'Saving...' : editingMemoryId ? 'Update Memory' : 'Drop into Jar'}
            </button>
          </form>

          <div className="lg:col-span-7 space-y-4">
            <div className="flex items-center justify-between gap-3 bg-[#E8F0EB]/65 border border-[#D2E1D7] rounded-3xl p-5">
              <div>
                <h3 className="font-serif text-lg font-medium text-[#2E2925]">Revisit a Little Thing</h3>
                <p className="text-xs text-[#4F6357]">Pull a random saved memory from your jar.</p>
              </div>
              <button
                type="button"
                disabled={memories.length === 0}
                onClick={handleRevisitRandomMemory}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#6F8D7B] text-white text-xs font-medium hover:bg-[#577362] disabled:opacity-45 cursor-pointer"
              >
                <Shuffle className="w-3.5 h-3.5" />
                Pick one
              </button>
            </div>

            {revisitMemory && (
              <div className="p-6 rounded-3xl bg-white border border-[#D2E1D7] shadow-xs space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-[#577362]">From your jar</span>
                  <button
                    type="button"
                    onClick={() => setRevisitMemory(null)}
                    className="text-xs text-[#726961] hover:underline cursor-pointer"
                  >
                    Close
                  </button>
                </div>
                {revisitMemory.title && (
                  <h4 className="font-serif text-lg font-medium">{revisitMemory.title}</h4>
                )}
                <p className="text-sm text-[#2E2925] leading-relaxed whitespace-pre-wrap">
                  {revisitMemory.content}
                </p>
                {revisitMemory.image_path && (
                  <SecureImage
                    imagePath={revisitMemory.image_path}
                    alt={revisitMemory.title || 'Saved memory'}
                    className="w-full max-h-60 rounded-2xl object-cover"
                  />
                )}
              </div>
            )}

            {memories.length === 0 ? (
              <div className="py-12 text-center bg-white/85 border border-[#EAE2D6] rounded-3xl">
                <Sparkles className="w-6 h-6 text-[#968D84] mx-auto mb-2" />
                <p className="text-sm text-[#726961]">Your Little Things Jar is empty for now.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {memories.map((mem) => (
                  <div
                    key={mem.id}
                    className="p-5 rounded-3xl bg-white/90 border border-[#EAE2D6] flex flex-col justify-between gap-3"
                  >
                    <div className="space-y-2">
                      {mem.image_path && (
                        <SecureImage
                          imagePath={mem.image_path}
                          alt={mem.title || 'Saved memory'}
                          className="w-full h-36 rounded-2xl object-cover"
                        />
                      )}
                      {mem.category_tag && (
                        <span className="inline-block px-2.5 py-0.5 rounded-full bg-[#E8F0EB] text-[#3B5244] text-[11px]">
                          {mem.category_tag}
                        </span>
                      )}
                      {mem.title && (
                        <h4 className="font-serif text-base font-medium text-[#2E2925]">{mem.title}</h4>
                      )}
                      <p className="text-sm text-[#4B443E] whitespace-pre-wrap">{mem.content}</p>
                    </div>
                    <div className="flex items-center justify-between pt-2 border-t border-[#EAE2D6]/60 text-xs text-[#968D84]">
                      <span>{formatFriendlyDate(mem.created_at)}</span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingMemoryId(mem.id);
                            setMemTitle(mem.title || '');
                            setMemContent(mem.content);
                            setMemTag(mem.category_tag || '');
                            setMemImagePath(mem.image_path);
                          }}
                          className="hover:text-[#2E2925] cursor-pointer"
                          aria-label="Edit memory"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteMemory(mem.id)}
                          className="hover:text-[#8F5558] cursor-pointer"
                          aria-label="Delete memory"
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

      {/* TAB 2: PERSONAL COMFORT COLLECTION */}
      {tab === 'comfort-collection' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form
            onSubmit={handleSaveComfort}
            className="lg:col-span-5 bg-white/90 border border-[#EAE2D6] rounded-3xl p-6 space-y-4 self-start"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-serif text-xl font-medium text-[#2E2925]">
                {editingComfortId ? 'Edit comfort item' : 'Add to Comfort Collection'}
              </h2>
              {editingComfortId && (
                <button
                  type="button"
                  onClick={resetComfortForm}
                  className="text-xs text-[#726961] underline cursor-pointer"
                >
                  Cancel
                </button>
              )}
            </div>

            <select
              value={comfortType}
              onChange={(e) => setComfortType(e.target.value as ComfortItemType)}
              className="w-full px-4 py-2.5 rounded-xl bg-[#FAF7F2] border border-[#EAE2D6] text-sm"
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
              className="w-full px-4 py-2.5 rounded-xl bg-[#FAF7F2] border border-[#EAE2D6] text-sm focus:outline-none"
            />

            <textarea
              rows={3}
              value={comfortContent}
              onChange={(e) => setComfortContent(e.target.value)}
              placeholder="Details, lyrics, words, or why it comforts you..."
              className="w-full px-4 py-2.5 rounded-xl bg-[#FAF7F2] border border-[#EAE2D6] text-sm focus:outline-none"
            />

            <input
              type="text"
              value={comfortRef}
              onChange={(e) => setComfortRef(e.target.value)}
              placeholder="Optional link or artist/source..."
              className="w-full px-4 py-2 rounded-xl bg-[#FAF7F2] border border-[#EAE2D6] text-xs focus:outline-none"
            />

            <div className="space-y-2">
              <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#F4EFE7] hover:bg-[#EAE2D6] text-xs text-[#4B443E] cursor-pointer">
                <ImageIcon className="w-4 h-4" />
                {uploadingComfortImage
                  ? 'Uploading...'
                  : comfortImagePath
                  ? 'Replace photo'
                  : 'Attach optional photo'}
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/gif"
                  onChange={handleComfortImageChange}
                  className="hidden"
                />
              </label>
              {comfortImagePath && (
                <div className="flex items-center gap-3">
                  <SecureImage
                    imagePath={comfortImagePath}
                    alt="Comfort item preview"
                    className="w-16 h-16 rounded-xl object-cover border border-[#EAE2D6]"
                  />
                  <button
                    type="button"
                    onClick={() => setComfortImagePath(null)}
                    className="text-xs text-[#8F5558] underline cursor-pointer"
                  >
                    Remove
                  </button>
                </div>
              )}
            </div>

            <button
              type="submit"
              disabled={savingComfort || !comfortTitle.trim()}
              className="w-full py-2.5 rounded-full bg-[#8D81AC] text-white text-sm font-medium hover:bg-[#726791] disabled:opacity-50 cursor-pointer"
            >
              <Plus className="w-4 h-4 inline mr-1" />
              {savingComfort ? 'Saving...' : editingComfortId ? 'Update Item' : 'Save Item'}
            </button>
          </form>

          <div className="lg:col-span-7 space-y-4">
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setComfortFilter('all')}
                className={`px-3 py-1 rounded-full text-xs cursor-pointer ${
                  comfortFilter === 'all'
                    ? 'bg-[#8D81AC] text-white'
                    : 'bg-white border border-[#EAE2D6] text-[#4B443E]'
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
                      ? 'bg-[#8D81AC] text-white'
                      : 'bg-white border border-[#EAE2D6] text-[#4B443E]'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {filteredComfortItems.length === 0 ? (
              <div className="py-12 text-center bg-white/85 border border-[#EAE2D6] rounded-3xl text-sm text-[#726961]">
                Nothing in this comfort category yet.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {filteredComfortItems.map((item) => (
                  <div
                    key={item.id}
                    className="p-5 rounded-3xl bg-white/90 border border-[#EAE2D6] flex flex-col justify-between gap-3"
                  >
                    <div className="space-y-2">
                      {item.image_path && (
                        <SecureImage
                          imagePath={item.image_path}
                          alt={item.title}
                          className="w-full h-36 rounded-2xl object-cover"
                        />
                      )}
                      <span className="inline-block px-2.5 py-0.5 rounded-full bg-[#EEEAF5] text-[#4E4469] text-[11px]">
                        {COMFORT_TYPES.find((t) => t.value === item.item_type)?.label || item.item_type}
                      </span>
                      <h4 className="font-serif text-base font-medium text-[#2E2925]">{item.title}</h4>
                      {item.content && (
                        <p className="text-sm text-[#4B443E] whitespace-pre-wrap">{item.content}</p>
                      )}
                      {item.url_or_ref && (
                        <p className="text-xs text-[#7091AA] break-all">{item.url_or_ref}</p>
                      )}
                    </div>
                    <div className="flex items-center justify-between pt-2 border-t border-[#EAE2D6]/60 text-xs text-[#968D84]">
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
                          className="hover:text-[#2E2925] cursor-pointer"
                          aria-label="Edit comfort item"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteComfort(item.id)}
                          className="hover:text-[#8F5558] cursor-pointer"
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

      {/* TAB 3: WORDS I NEEDED */}
      {tab === 'words-i-needed' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {wordsINeeded.length === 0 ? (
            <div className="md:col-span-2 py-12 text-center bg-white/85 border border-[#EAE2D6] rounded-3xl">
              <p className="text-sm text-[#726961]">
                Responses you save from <strong>Talk it out</strong> will appear here.
              </p>
              <Link
                to="/talk"
                className="inline-block mt-3 text-xs font-medium text-[#4E4469] underline"
              >
                Open Talk it out
              </Link>
            </div>
          ) : (
            wordsINeeded.map((resp) => (
              <div
                key={resp.id}
                className="p-6 rounded-3xl bg-white/90 border border-[#EAE2D6] flex flex-col justify-between gap-4"
              >
                <p className="text-sm leading-relaxed text-[#2E2925] whitespace-pre-wrap">
                  “{resp.content}”
                </p>
                <div className="flex items-center justify-between pt-3 border-t border-[#EAE2D6]/60 text-xs text-[#726961]">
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
                          resp.is_favorite ? 'fill-[#B98386] text-[#B98386]' : ''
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
                        <Check className="w-3.5 h-3.5 text-[#577362]" />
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
                      className="hover:text-[#8F5558] cursor-pointer"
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

      {/* TAB 4: FAVORITE QUOTES */}
      {tab === 'quotes' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {favoriteQuotes.length === 0 ? (
            <div className="md:col-span-2 py-12 text-center bg-white/85 border border-[#EAE2D6] rounded-3xl text-sm text-[#726961]">
              Quotes you save from A Little Reminder appear here.
            </div>
          ) : (
            favoriteQuotes.map((fav) => (
              <div
                key={fav.id}
                className="p-6 rounded-3xl bg-white/90 border border-[#EAE2D6] flex flex-col justify-between gap-4"
              >
                <div>
                  <span className="inline-block px-2.5 py-0.5 rounded-full bg-[#EEEAF5] text-[#4E4469] text-[11px] mb-2">
                    {fav.quote.category}
                  </span>
                  <p className="font-serif text-lg text-[#2E2925]">“{fav.quote.text}”</p>
                  <p className="text-xs text-[#726961] mt-2">— {fav.quote.author}</p>
                </div>
                <div className="flex justify-end gap-3 text-xs">
                  <button
                    type="button"
                    onClick={() => handleCopyText(`q-${fav.id}`, `“${fav.quote.text}” — ${fav.quote.author}`)}
                    className="inline-flex items-center gap-1 text-[#4B443E] cursor-pointer"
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
                    className="inline-flex items-center gap-1 text-[#8F5558] cursor-pointer"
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

      {/* TAB 5: JOURNAL & LETTERS OVERVIEW */}
      {tab === 'writing' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="bg-white/90 border border-[#EAE2D6] rounded-3xl p-6 space-y-3">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-2 font-serif text-lg font-medium">
                <BookOpen className="w-4 h-4 text-[#6F8D7B]" />
                Journal Entries
              </span>
              <Link to="/journal?tab=notebook" className="text-xs text-[#577362] hover:underline">
                Open
              </Link>
            </div>
            {entries.length === 0 ? (
              <p className="text-xs text-[#968D84]">No entries yet.</p>
            ) : (
              entries.slice(0, 6).map((e) => (
                <Link
                  key={e.id}
                  to={`/journal?entry=${e.id}`}
                  className="block p-3 rounded-2xl bg-[#FAF7F2] hover:bg-[#F4EFE7] transition"
                >
                  <p className="text-sm font-medium text-[#2E2925] truncate">
                    {e.title || (e.is_quick_vent ? 'Quick Vent' : 'Untitled entry')}
                  </p>
                  <p className="text-xs text-[#726961] line-clamp-1">{e.content}</p>
                </Link>
              ))
            )}
          </div>

          <div className="bg-white/90 border border-[#EAE2D6] rounded-3xl p-6 space-y-3">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-2 font-serif text-lg font-medium">
                <MailOpen className="w-4 h-4 text-[#B98386]" />
                Letters I Never Sent
              </span>
              <Link to="/journal?tab=unsent" className="text-xs text-[#7E4D50] hover:underline">
                Open
              </Link>
            </div>
            {unsentLetters.length === 0 ? (
              <p className="text-xs text-[#968D84]">No unsent letters yet.</p>
            ) : (
              unsentLetters.slice(0, 6).map((l) => (
                <Link
                  key={l.id}
                  to="/journal?tab=unsent"
                  className="block p-3 rounded-2xl bg-[#FAF7F2] hover:bg-[#F4EFE7] transition"
                >
                  <p className="text-sm font-medium text-[#2E2925] truncate">
                    {l.title || (l.recipient_name ? `To ${l.recipient_name}` : 'Unsent letter')}
                  </p>
                  <p className="text-xs text-[#726961] line-clamp-1">{l.content}</p>
                </Link>
              ))
            )}
          </div>

          <div className="bg-white/90 border border-[#EAE2D6] rounded-3xl p-6 space-y-3">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-2 font-serif text-lg font-medium">
                <CalendarClock className="w-4 h-4 text-[#8D81AC]" />
                Letters to Future Me
              </span>
              <Link to="/journal?tab=future" className="text-xs text-[#4E4469] hover:underline">
                Open
              </Link>
            </div>
            {futureLetters.length === 0 ? (
              <p className="text-xs text-[#968D84]">No future letters yet.</p>
            ) : (
              futureLetters.slice(0, 6).map((l) => (
                <Link
                  key={l.id}
                  to="/journal?tab=future"
                  className="block p-3 rounded-2xl bg-[#FAF7F2] hover:bg-[#F4EFE7] transition"
                >
                  <p className="text-sm font-medium text-[#2E2925] truncate">
                    {l.title || 'Letter to Future Me'}
                  </p>
                  <p className="text-xs text-[#726961]">
                    {l.is_unlocked ? 'Ready to read' : `Opens ${formatFriendlyDate(l.unlock_date)}`}
                  </p>
                </Link>
              ))
            )}
          </div>
        </div>
      )}
      </div>
    </div>
  );
};
