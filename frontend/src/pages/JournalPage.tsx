import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  ArrowUpDown,
  BookOpen,
  CalendarClock,
  Check,
  Feather,
  Lock,
  MailOpen,
  MessageCircleHeart,
  Mic,
  Plus,
  Search,
  Send,
  Trash2,
  Unlock,
} from 'lucide-react';
import { QuickVentModal } from '../components/QuickVentModal';
import { VoiceJournalPanel } from '../components/VoiceJournalPanel';
import { api } from '../services/api';
import type { FutureLetter, JournalEntry, RecipientType, UnsentLetter } from '../types';
import { daysUntil, formatFriendlyDate, formatFriendlyDateTime } from '../utils/dates';

type JournalTab = 'notebook' | 'unsent' | 'future';

const RECIPIENT_LABELS: Record<RecipientType, string> = {
  someone_missed: 'Someone I miss',
  upset_with: 'Someone I am upset with',
  past_self: 'My past self',
  future_self: 'My future self',
  other: 'Anyone else',
};

const DRAFT_KEY = 'mindwell_journal_draft';

export const JournalPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();

  const initialTab = (searchParams.get('tab') as JournalTab) || 'notebook';
  const [activeTab, setActiveTab] = useState<JournalTab>(
    ['notebook', 'unsent', 'future'].includes(initialTab) ? initialTab : 'notebook'
  );

  // Notebook state
  const [entries, setEntries] = useState<JournalEntry[]>([]);
  const [loadingEntries, setLoadingEntries] = useState(true);
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState<'newest' | 'oldest'>('newest');
  const [selectedEntryId, setSelectedEntryId] = useState<number | null>(() => {
    const param = searchParams.get('entry');
    return param ? Number(param) : null;
  });
  const [editorTitle, setEditorTitle] = useState('');
  const [editorContent, setEditorContent] = useState('');
  const [savingEntry, setSavingEntry] = useState(false);
  const [saveNote, setSaveNote] = useState<string | null>(null);
  const [journalError, setJournalError] = useState<string | null>(null);
  const [quickVentOpen, setQuickVentOpen] = useState(false);
  const [voiceOpen, setVoiceOpen] = useState(false);
  const [shareModalOpen, setShareModalOpen] = useState(false);
  const [confirmDeleteEntry, setConfirmDeleteEntry] = useState(false);

  // Unsent Letters state
  const [unsentLetters, setUnsentLetters] = useState<UnsentLetter[]>([]);
  const [unsentSearch, setUnsentSearch] = useState('');
  const [selectedUnsentId, setSelectedUnsentId] = useState<number | null>(null);
  const [unsentRecipientType, setUnsentRecipientType] = useState<RecipientType>('someone_missed');
  const [unsentRecipientName, setUnsentRecipientName] = useState('');
  const [unsentTitle, setUnsentTitle] = useState('');
  const [unsentContent, setUnsentContent] = useState('');
  const [savingUnsent, setSavingUnsent] = useState(false);
  const [unsentStatus, setUnsentStatus] = useState<string | null>(null);

  // Future Letters state
  const [futureLetters, setFutureLetters] = useState<FutureLetter[]>([]);
  const [futureTitle, setFutureTitle] = useState('');
  const [futureContent, setFutureContent] = useState('');
  const [futurePreset, setFuturePreset] = useState<'tomorrow' | '30d' | '6m' | '1y' | 'custom'>('30d');
  const [futureCustomDate, setFutureCustomDate] = useState('');
  const [savingFuture, setSavingFuture] = useState(false);
  const [futureStatus, setFutureStatus] = useState<string | null>(null);
  const [openedFutureLetter, setOpenedFutureLetter] = useState<FutureLetter | null>(null);

  const autosaveTimer = useRef<number | null>(null);

  const switchTab = (tab: JournalTab) => {
    setActiveTab(tab);
    setSearchParams({ tab });
  };

  // Load journal entries
  const loadEntries = useCallback(async () => {
    try {
      setJournalError(null);
      const list = await api.listJournal({ search: search.trim() || undefined, sort });
      setEntries(list);
      return list;
    } catch (err) {
      setJournalError(err instanceof Error ? err.message : 'Unable to load journal entries.');
      return [];
    } finally {
      setLoadingEntries(false);
    }
  }, [search, sort]);

  useEffect(() => {
    loadEntries();
  }, [loadEntries]);

  useEffect(() => {
    const handler = () => loadEntries();
    window.addEventListener('mindwell:journal-updated', handler);
    return () => window.removeEventListener('mindwell:journal-updated', handler);
  }, [loadEntries]);

  // Restore local draft when starting a fresh entry
  useEffect(() => {
    if (selectedEntryId === null) {
      const savedDraft = localStorage.getItem(DRAFT_KEY);
      if (savedDraft) {
        try {
          const parsed = JSON.parse(savedDraft);
          if (parsed.content || parsed.title) {
            setEditorTitle(parsed.title || '');
            setEditorContent(parsed.content || '');
          }
        } catch {
          // ignore
        }
      }
    }
  }, [selectedEntryId]);

  // Populate editor when selecting an entry
  const selectedEntry = entries.find((e) => e.id === selectedEntryId) || null;
  useEffect(() => {
    if (selectedEntry) {
      setEditorTitle(selectedEntry.title || '');
      setEditorContent(selectedEntry.content);
      setConfirmDeleteEntry(false);
      setSaveNote(null);
    }
  }, [selectedEntry]);

  // Gentle autosave (updates existing entries or stores local draft for new entries)
  useEffect(() => {
    if (autosaveTimer.current) {
      window.clearTimeout(autosaveTimer.current);
    }
    if (selectedEntryId === null) {
      localStorage.setItem(DRAFT_KEY, JSON.stringify({ title: editorTitle, content: editorContent }));
      return;
    }

    if (!selectedEntry) return;
    const changed =
      (editorTitle.trim() || null) !== (selectedEntry.title || null) ||
      editorContent !== selectedEntry.content;
    if (!changed || !editorContent.trim()) return;

    autosaveTimer.current = window.setTimeout(async () => {
      try {
        const updated = await api.updateJournal(selectedEntry.id, {
          title: editorTitle.trim() || null,
          content: editorContent.trim(),
        });
        setEntries((prev) => prev.map((e) => (e.id === updated.id ? updated : e)));
        setSaveNote('Autosaved');
      } catch {
        // silent fallback; user can still click Save
      }
    }, 1500);

    return () => {
      if (autosaveTimer.current) window.clearTimeout(autosaveTimer.current);
    };
  }, [editorTitle, editorContent, selectedEntryId, selectedEntry]);

  const startNewEntry = () => {
    setSelectedEntryId(null);
    setEditorTitle('');
    setEditorContent('');
    localStorage.removeItem(DRAFT_KEY);
    setSaveNote(null);
    setConfirmDeleteEntry(false);
  };

  const handleSaveEntry = async () => {
    if (!editorContent.trim()) return;
    setSavingEntry(true);
    setJournalError(null);
    try {
      if (selectedEntryId) {
        const updated = await api.updateJournal(selectedEntryId, {
          title: editorTitle.trim() || null,
          content: editorContent.trim(),
        });
        setEntries((prev) => prev.map((e) => (e.id === updated.id ? updated : e)));
        setSaveNote('Saved');
      } else {
        const created = await api.createJournal({
          title: editorTitle.trim() || null,
          content: editorContent.trim(),
          source: 'journal',
        });
        localStorage.removeItem(DRAFT_KEY);
        setEntries((prev) => [created, ...prev]);
        setSelectedEntryId(created.id);
        setSaveNote('Saved to your notebook');
      }
    } catch (err) {
      setJournalError(err instanceof Error ? err.message : 'Unable to save entry.');
    } finally {
      setSavingEntry(false);
    }
  };

  const handleDeleteEntry = async () => {
    if (!selectedEntryId) return;
    try {
      await api.deleteJournal(selectedEntryId);
      setEntries((prev) => prev.filter((e) => e.id !== selectedEntryId));
      startNewEntry();
    } catch (err) {
      setJournalError(err instanceof Error ? err.message : 'Unable to delete entry.');
    }
  };

  const handleSaveVoiceEntry = async (transcript: string) => {
    const created = await api.createJournal({
      title: 'Voice note',
      content: transcript,
      source: 'voice',
    });
    setEntries((prev) => [created, ...prev]);
    setSelectedEntryId(created.id);
    setSaveNote('Voice note saved');
  };

  // Unsent Letters loading & handlers
  const loadUnsent = useCallback(async () => {
    try {
      const list = await api.listUnsentLetters(unsentSearch.trim() || undefined);
      setUnsentLetters(list);
    } catch {
      // handled cleanly
    }
  }, [unsentSearch]);

  useEffect(() => {
    if (activeTab === 'unsent') loadUnsent();
  }, [activeTab, loadUnsent]);

  const startNewUnsent = () => {
    setSelectedUnsentId(null);
    setUnsentRecipientType('someone_missed');
    setUnsentRecipientName('');
    setUnsentTitle('');
    setUnsentContent('');
    setUnsentStatus(null);
  };

  const selectUnsent = (letter: UnsentLetter) => {
    setSelectedUnsentId(letter.id);
    setUnsentRecipientType(letter.recipient_type);
    setUnsentRecipientName(letter.recipient_name || '');
    setUnsentTitle(letter.title || '');
    setUnsentContent(letter.content);
    setUnsentStatus(null);
  };

  const handleSaveUnsent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!unsentContent.trim()) return;
    setSavingUnsent(true);
    setUnsentStatus(null);
    try {
      if (selectedUnsentId) {
        const updated = await api.updateUnsentLetter(selectedUnsentId, {
          recipient_type: unsentRecipientType,
          recipient_name: unsentRecipientName.trim() || null,
          title: unsentTitle.trim() || null,
          content: unsentContent.trim(),
        });
        setUnsentLetters((prev) => prev.map((l) => (l.id === updated.id ? updated : l)));
        setUnsentStatus('Letter updated privately.');
      } else {
        const created = await api.createUnsentLetter({
          recipient_type: unsentRecipientType,
          recipient_name: unsentRecipientName.trim() || null,
          title: unsentTitle.trim() || null,
          content: unsentContent.trim(),
        });
        setUnsentLetters((prev) => [created, ...prev]);
        setSelectedUnsentId(created.id);
        setUnsentStatus('Saved safely in Letters I Never Sent.');
      }
    } finally {
      setSavingUnsent(false);
    }
  };

  const handleDeleteUnsent = async (id: number) => {
    await api.deleteUnsentLetter(id);
    setUnsentLetters((prev) => prev.filter((l) => l.id !== id));
    if (selectedUnsentId === id) startNewUnsent();
  };

  // Future Letters loading & handlers
  const loadFuture = useCallback(async () => {
    try {
      const list = await api.listFutureLetters();
      setFutureLetters(list);
    } catch {
      // handled cleanly
    }
  }, []);

  useEffect(() => {
    if (activeTab === 'future') loadFuture();
  }, [activeTab, loadFuture]);

  const computeUnlockDate = (): string => {
    const now = new Date();
    if (futurePreset === 'tomorrow') {
      now.setDate(now.getDate() + 1);
      return now.toISOString();
    }
    if (futurePreset === '30d') {
      now.setDate(now.getDate() + 30);
      return now.toISOString();
    }
    if (futurePreset === '6m') {
      now.setMonth(now.getMonth() + 6);
      return now.toISOString();
    }
    if (futurePreset === '1y') {
      now.setFullYear(now.getFullYear() + 1);
      return now.toISOString();
    }
    return new Date(`${futureCustomDate}T09:00:00`).toISOString();
  };

  const handleSealFutureLetter = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!futureContent.trim()) return;
    if (futurePreset === 'custom' && !futureCustomDate) {
      setFutureStatus('Please choose a custom date.');
      return;
    }

    setSavingFuture(true);
    setFutureStatus(null);
    try {
      const unlockIso = computeUnlockDate();
      const created = await api.createFutureLetter({
        title: futureTitle.trim() || null,
        content: futureContent.trim(),
        unlock_date: unlockIso,
      });
      setFutureLetters((prev) =>
        [...prev, created].sort(
          (a, b) => new Date(a.unlock_date).getTime() - new Date(b.unlock_date).getTime()
        )
      );
      setFutureTitle('');
      setFutureContent('');
      setFutureStatus('Sealed safely until its opening day.');
    } catch (err) {
      setFutureStatus(err instanceof Error ? err.message : 'Please select a future date.');
    } finally {
      setSavingFuture(false);
    }
  };

  const handleDeleteFuture = async (id: number) => {
    await api.deleteFutureLetter(id);
    setFutureLetters((prev) => prev.filter((l) => l.id !== id));
    if (openedFutureLetter?.id === id) setOpenedFutureLetter(null);
  };

  return (
    <div className="h-full min-h-0 flex flex-col gap-3 overflow-hidden">
      {/* Header & Tabs */}
      <div className="shrink-0 flex flex-col md:flex-row md:items-center justify-between gap-2">
        <div>
          <h1 className="font-serif text-2xl sm:text-3xl font-medium text-[#2E2925]">Journal &amp; Letters</h1>
          <p className="text-xs text-[#726961]">
            A private notebook—write freely without prompts, ratings, or expectations.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setQuickVentOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#E8F0EB] text-[#3B5244] text-xs font-medium hover:bg-[#D2E1D7] transition cursor-pointer"
          >
            <Feather className="w-3.5 h-3.5" />
            Just Let Me Write
          </button>
          {activeTab === 'notebook' && (
            <button
              type="button"
              onClick={() => setVoiceOpen((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#E7F0F6] text-[#3F5C70] text-xs font-medium hover:bg-[#D0E1ED] transition cursor-pointer"
            >
              <Mic className="w-3.5 h-3.5" />
              Voice Journal
            </button>
          )}
        </div>
      </div>

      {/* Sub-navigation Tabs */}
      <div className="shrink-0 flex flex-wrap gap-2 border-b border-[#EAE2D6] pb-2.5">
        <button
          type="button"
          onClick={() => switchTab('notebook')}
          className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs transition cursor-pointer ${
            activeTab === 'notebook'
              ? 'bg-[#2E2925] text-[#FAF7F2] font-medium'
              : 'bg-[#F4EFE7] text-[#4B443E] hover:bg-[#EAE2D6]'
          }`}
        >
          <BookOpen className="w-3.5 h-3.5" />
          My Journal
        </button>
        <button
          type="button"
          onClick={() => switchTab('unsent')}
          className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs transition cursor-pointer ${
            activeTab === 'unsent'
              ? 'bg-[#2E2925] text-[#FAF7F2] font-medium'
              : 'bg-[#F4EFE7] text-[#4B443E] hover:bg-[#EAE2D6]'
          }`}
        >
          <MailOpen className="w-3.5 h-3.5" />
          Letters I Never Sent
        </button>
        <button
          type="button"
          onClick={() => switchTab('future')}
          className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs transition cursor-pointer ${
            activeTab === 'future'
              ? 'bg-[#2E2925] text-[#FAF7F2] font-medium'
              : 'bg-[#F4EFE7] text-[#4B443E] hover:bg-[#EAE2D6]'
          }`}
        >
          <CalendarClock className="w-3.5 h-3.5" />
          Letters to Future Me
        </button>
      </div>

      {/* TAB 1: NOTEBOOK */}
      {activeTab === 'notebook' && (
        <div className="flex-1 min-h-0 flex flex-col">
          {voiceOpen && (
            <div className="shrink-0">
              <VoiceJournalPanel
                onSaveAsEntry={handleSaveVoiceEntry}
                onClose={() => setVoiceOpen(false)}
              />
            </div>
          )}

          {journalError && (
            <div className="shrink-0 mb-3 p-3 rounded-2xl bg-[#F6E9E9] text-xs text-[#8F5558]">
              {journalError}
            </div>
          )}

          <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 gap-4">
            {/* Sidebar List */}
            <div className="lg:col-span-4 bg-white/85 border border-[#EAE2D6] rounded-3xl p-4 flex flex-col min-h-0 h-full">
              <div className="flex items-center justify-between gap-2 mb-3">
                <button
                  type="button"
                  onClick={startNewEntry}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#6F8D7B] text-white text-sm font-medium hover:bg-[#577362] transition cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  New entry
                </button>
                <button
                  type="button"
                  onClick={() => setSort((s) => (s === 'newest' ? 'oldest' : 'newest'))}
                  title={`Sorted by ${sort}`}
                  className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-[#F4EFE7] text-xs text-[#4B443E] hover:bg-[#EAE2D6] cursor-pointer"
                >
                  <ArrowUpDown className="w-3.5 h-3.5" />
                  {sort === 'newest' ? 'Newest' : 'Oldest'}
                </button>
              </div>

              <div className="relative mb-3">
                <Search className="w-4 h-4 text-[#968D84] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search entries..."
                  className="w-full pl-9 pr-3 py-2 rounded-xl bg-[#FAF7F2] border border-[#EAE2D6] text-sm focus:outline-none focus:border-[#8D81AC]"
                />
              </div>

              <div className="flex-1 overflow-y-auto space-y-2 pr-1">
                {loadingEntries ? (
                  <div className="space-y-2">
                    {[1, 2, 3].map((i) => (
                      <div key={i} className="h-16 rounded-2xl bg-[#F4EFE7] animate-pulse" />
                    ))}
                  </div>
                ) : entries.length === 0 ? (
                  <div className="py-10 text-center text-sm text-[#968D84]">
                    {search ? 'No matching entries found.' : 'No entries yet. Start whenever you are ready.'}
                  </div>
                ) : (
                  entries.map((entry) => (
                    <button
                      key={entry.id}
                      type="button"
                      onClick={() => setSelectedEntryId(entry.id)}
                      className={`w-full text-left p-3.5 rounded-2xl border transition cursor-pointer ${
                        selectedEntryId === entry.id
                          ? 'bg-[#E8F0EB]/70 border-[#D2E1D7]'
                          : 'bg-[#FAF7F2] border-transparent hover:bg-[#F4EFE7]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <span className="font-medium text-sm text-[#2E2925] truncate">
                          {entry.title || (entry.is_quick_vent ? 'Quick Vent' : 'Untitled entry')}
                        </span>
                        {entry.source !== 'journal' && (
                          <span className="text-[10px] px-2 py-0.5 rounded-full bg-white/80 text-[#726961] shrink-0">
                            {entry.source === 'quick_vent'
                              ? 'vent'
                              : entry.source === 'voice'
                              ? 'voice'
                              : 'chat'}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-[#726961] line-clamp-2">{entry.content}</p>
                      <p className="text-[11px] text-[#968D84] mt-1.5">
                        {formatFriendlyDate(entry.created_at)}
                      </p>
                    </button>
                  ))
                )}
              </div>
            </div>

            {/* Notebook Editor */}
            <div className="lg:col-span-8 bg-white/90 border border-[#EAE2D6] rounded-3xl p-5 sm:p-6 flex flex-col min-h-0 h-full">
              <div className="shrink-0 flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#EAE2D6]/70">
                <div className="text-xs text-[#968D84] space-y-0.5">
                  {selectedEntry ? (
                    <>
                      <p>Created: {formatFriendlyDateTime(selectedEntry.created_at)}</p>
                      <p>Last edited: {formatFriendlyDateTime(selectedEntry.updated_at)}</p>
                    </>
                  ) : (
                    <p>New private page (draft saved locally until you save)</p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {saveNote && (
                    <span className="text-xs text-[#577362] bg-[#E8F0EB] px-3 py-1 rounded-full">
                      {saveNote}
                    </span>
                  )}

                  {selectedEntry && (
                    <button
                      type="button"
                      onClick={() => setShareModalOpen(true)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#EEEAF5] text-[#4E4469] text-xs font-medium hover:bg-[#DDD6EA] transition cursor-pointer"
                    >
                      <MessageCircleHeart className="w-3.5 h-3.5" />
                      Share this entry with Talk it out
                    </button>
                  )}

                  {selectedEntry &&
                    (confirmDeleteEntry ? (
                      <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#F6E9E9] text-xs text-[#8F5558]">
                        <span>Delete?</span>
                        <button
                          type="button"
                          onClick={handleDeleteEntry}
                          className="font-semibold underline cursor-pointer"
                        >
                          Yes
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteEntry(false)}
                          className="cursor-pointer"
                        >
                          No
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteEntry(true)}
                        aria-label="Delete entry"
                        className="p-2 rounded-full text-[#968D84] hover:bg-[#F6E9E9] hover:text-[#8F5558] transition cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    ))}

                  <button
                    type="button"
                    onClick={handleSaveEntry}
                    disabled={savingEntry || !editorContent.trim()}
                    className="inline-flex items-center gap-1.5 px-5 py-2 rounded-full bg-[#6F8D7B] text-white text-sm font-medium hover:bg-[#577362] disabled:opacity-45 transition cursor-pointer"
                  >
                    <Check className="w-4 h-4" />
                    {savingEntry ? 'Saving...' : 'Save'}
                  </button>
                </div>
              </div>

              <input
                type="text"
                value={editorTitle}
                onChange={(e) => {
                  setEditorTitle(e.target.value);
                  setSaveNote(null);
                }}
                placeholder="Optional title..."
                className="mt-5 font-serif text-2xl font-medium bg-transparent border-0 focus:outline-none text-[#2E2925] placeholder:text-[#B0A79E]"
              />

              <textarea
                value={editorContent}
                onChange={(e) => {
                  setEditorContent(e.target.value);
                  setSaveNote(null);
                }}
                placeholder="Begin wherever you are..."
                className="mt-3 flex-1 min-h-0 w-full resize-none bg-transparent border-0 focus:outline-none text-base leading-relaxed text-[#2E2925] placeholder:text-[#B0A79E]"
              />
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: LETTERS I NEVER SENT */}
      {activeTab === 'unsent' && (
        <div className="flex-1 min-h-0 flex flex-col gap-3">
          <div className="shrink-0 p-3 rounded-2xl bg-[#F6E9E9]/60 border border-[#ECD4D5] text-xs text-[#6E494B] flex items-center gap-2">
            <Lock className="w-3.5 h-3.5 shrink-0" />
            <span>
              <strong>Letters I Never Sent</strong> stay completely private inside your Mindwell space. They are never sent to anyone.
            </span>
          </div>

          <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 gap-4">
            <div className="lg:col-span-4 bg-white/85 border border-[#EAE2D6] rounded-3xl p-4 flex flex-col gap-3 min-h-0 h-full">
              <button
                type="button"
                onClick={startNewUnsent}
                className="shrink-0 w-full inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-[#B98386] text-white text-sm font-medium hover:bg-[#9C696C] transition cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                Write an unsent letter
              </button>

              <div className="shrink-0 relative">
                <Search className="w-4 h-4 text-[#968D84] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={unsentSearch}
                  onChange={(e) => setUnsentSearch(e.target.value)}
                  placeholder="Search letters..."
                  className="w-full pl-9 pr-3 py-2 rounded-xl bg-[#FAF7F2] border border-[#EAE2D6] text-sm focus:outline-none"
                />
              </div>

              <div className="flex-1 min-h-0 space-y-2 overflow-y-auto pr-1">
                {unsentLetters.length === 0 ? (
                  <p className="py-8 text-center text-sm text-[#968D84]">No unsent letters yet.</p>
                ) : (
                  unsentLetters.map((letter) => (
                    <div
                      key={letter.id}
                      onClick={() => selectUnsent(letter)}
                      className={`p-3.5 rounded-2xl border cursor-pointer transition ${
                        selectedUnsentId === letter.id
                          ? 'bg-[#F6E9E9]/70 border-[#ECD4D5]'
                          : 'bg-[#FAF7F2] border-transparent hover:bg-[#F4EFE7]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-medium text-sm text-[#2E2925] truncate">
                          {letter.title || (letter.recipient_name ? `To ${letter.recipient_name}` : 'Unsent letter')}
                        </span>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDeleteUnsent(letter.id);
                          }}
                          className="p-1 text-[#968D84] hover:text-[#8F5558] cursor-pointer"
                          aria-label="Delete unsent letter"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <p className="text-[11px] text-[#7E4D50] mt-0.5">
                        {RECIPIENT_LABELS[letter.recipient_type] || 'Private'}
                        {letter.recipient_name ? ` • ${letter.recipient_name}` : ''}
                      </p>
                      <p className="text-xs text-[#726961] line-clamp-2 mt-1">{letter.content}</p>
                    </div>
                  ))
                )}
              </div>
            </div>

            <form
              onSubmit={handleSaveUnsent}
              className="lg:col-span-8 bg-white/90 border border-[#EAE2D6] rounded-3xl p-5 sm:p-6 flex flex-col gap-3 min-h-0 h-full"
            >
              <div className="shrink-0 grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#726961] mb-1">Who is this for?</label>
                  <select
                    value={unsentRecipientType}
                    onChange={(e) => setUnsentRecipientType(e.target.value as RecipientType)}
                    className="w-full px-3.5 py-2 rounded-xl bg-[#FAF7F2] border border-[#EAE2D6] text-sm focus:outline-none"
                  >
                    {Object.entries(RECIPIENT_LABELS).map(([key, label]) => (
                      <option key={key} value={key}>
                        {label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#726961] mb-1">
                    Recipient name (optional)
                  </label>
                  <input
                    type="text"
                    value={unsentRecipientName}
                    onChange={(e) => setUnsentRecipientName(e.target.value)}
                    placeholder="e.g., Alex, Younger Me"
                    className="w-full px-3.5 py-2 rounded-xl bg-[#FAF7F2] border border-[#EAE2D6] text-sm focus:outline-none"
                  />
                </div>
              </div>

              <input
                type="text"
                value={unsentTitle}
                onChange={(e) => setUnsentTitle(e.target.value)}
                placeholder="Optional letter title..."
                className="shrink-0 w-full font-serif text-xl bg-transparent border-b border-[#EAE2D6] pb-2 focus:outline-none"
              />

              <textarea
                required
                value={unsentContent}
                onChange={(e) => setUnsentContent(e.target.value)}
                placeholder="Write everything you wish you could say—or needed to let out..."
                className="flex-1 min-h-0 w-full resize-none bg-transparent border-0 focus:outline-none text-base leading-relaxed"
              />

              <div className="shrink-0 flex items-center justify-between pt-2">
                <span className="text-xs text-[#577362]">{unsentStatus || ''}</span>
                <button
                  type="submit"
                  disabled={savingUnsent || !unsentContent.trim()}
                  className="px-5 py-2 rounded-full bg-[#B98386] text-white text-sm font-medium hover:bg-[#9C696C] disabled:opacity-50 cursor-pointer"
                >
                  {savingUnsent ? 'Saving...' : selectedUnsentId ? 'Update Letter' : 'Save Privately'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* TAB 3: LETTERS TO FUTURE ME */}
      {activeTab === 'future' && (
        <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 gap-4">
          <form
            onSubmit={handleSealFutureLetter}
            className="lg:col-span-7 bg-white/90 border border-[#EAE2D6] rounded-3xl p-5 sm:p-6 flex flex-col gap-3 min-h-0 h-full"
          >
            <div className="shrink-0">
              <h2 className="font-serif text-xl font-medium text-[#2E2925]">Write to Future You</h2>
              <p className="text-xs text-[#726961] mt-0.5">
                Seal a note today and open it when its date arrives. Mindwell never sends emails automatically.
              </p>
            </div>

            <input
              type="text"
              value={futureTitle}
              onChange={(e) => setFutureTitle(e.target.value)}
              placeholder="Optional title for future you..."
              className="shrink-0 w-full px-4 py-2 rounded-xl bg-[#FAF7F2] border border-[#EAE2D6] text-sm focus:outline-none"
            />

            <div className="shrink-0">
              <label className="block text-xs font-medium text-[#726961] mb-1.5">
                When should this letter open?
              </label>
              <div className="flex flex-wrap gap-2">
                {[
                  { id: 'tomorrow', label: 'Tomorrow' },
                  { id: '30d', label: '30 days' },
                  { id: '6m', label: '6 months' },
                  { id: '1y', label: '1 year' },
                  { id: 'custom', label: 'Custom date' },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setFuturePreset(opt.id as typeof futurePreset)}
                    className={`px-3 py-1 rounded-full text-xs font-medium transition cursor-pointer ${
                      futurePreset === opt.id
                        ? 'bg-[#8D81AC] text-white'
                        : 'bg-[#F4EFE7] text-[#4B443E] hover:bg-[#EAE2D6]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
              {futurePreset === 'custom' && (
                <input
                  type="date"
                  value={futureCustomDate}
                  onChange={(e) => setFutureCustomDate(e.target.value)}
                  min={new Date(Date.now() + 86400000).toISOString().split('T')[0]}
                  className="mt-2 px-3.5 py-1.5 rounded-xl bg-[#FAF7F2] border border-[#EAE2D6] text-sm"
                />
              )}
            </div>

            <textarea
              required
              value={futureContent}
              onChange={(e) => setFutureContent(e.target.value)}
              placeholder="Dear future me..."
              className="flex-1 min-h-0 w-full resize-none p-4 rounded-2xl bg-[#FAF7F2] border border-[#EAE2D6] text-base leading-relaxed focus:outline-none focus:border-[#8D81AC]"
            />

            <div className="shrink-0 flex items-center justify-between">
              <span className="text-xs text-[#577362]">{futureStatus || ''}</span>
              <button
                type="submit"
                disabled={savingFuture || !futureContent.trim()}
                className="inline-flex items-center gap-2 px-5 py-2 rounded-full bg-[#8D81AC] text-white text-sm font-medium hover:bg-[#726791] disabled:opacity-50 cursor-pointer"
              >
                <Send className="w-4 h-4" />
                {savingFuture ? 'Sealing...' : 'Seal Letter'}
              </button>
            </div>
          </form>

          <div className="lg:col-span-5 min-h-0 h-full overflow-y-auto space-y-4 pr-1">
            <div className="bg-white/85 border border-[#EAE2D6] rounded-3xl p-6">
              <h3 className="font-serif text-lg font-medium text-[#2E2925] mb-4">Your Time Capsules</h3>
              {futureLetters.length === 0 ? (
                <p className="text-sm text-[#968D84] py-6 text-center">
                  No future letters sealed yet.
                </p>
              ) : (
                <div className="space-y-3">
                  {futureLetters.map((letter) => (
                    <div
                      key={letter.id}
                      className={`p-4 rounded-2xl border ${
                        letter.is_unlocked
                          ? 'bg-[#E8F0EB]/60 border-[#D2E1D7]'
                          : 'bg-[#FAF7F2] border-[#EAE2D6]'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2">
                          {letter.is_unlocked ? (
                            <Unlock className="w-4 h-4 text-[#577362]" />
                          ) : (
                            <Lock className="w-4 h-4 text-[#8D81AC]" />
                          )}
                          <div>
                            <p className="text-sm font-medium text-[#2E2925]">
                              {letter.title || 'Letter to Future Me'}
                            </p>
                            <p className="text-xs text-[#726961]">
                              {letter.is_unlocked
                                ? `Opened on ${formatFriendlyDate(letter.unlock_date)}`
                                : `Opens ${formatFriendlyDate(letter.unlock_date)} (${daysUntil(
                                    letter.unlock_date
                                  )} days left)`}
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleDeleteFuture(letter.id)}
                          aria-label="Delete future letter"
                          className="p-1 text-[#968D84] hover:text-[#8F5558] cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      {letter.is_unlocked && (
                        <button
                          type="button"
                          onClick={() => setOpenedFutureLetter(letter)}
                          className="mt-3 text-xs font-medium text-[#3B5244] underline cursor-pointer"
                        >
                          Read letter
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {openedFutureLetter && (
              <div className="bg-white border border-[#D2E1D7] rounded-3xl p-6 space-y-2">
                <div className="flex items-center justify-between">
                  <h4 className="font-serif text-lg font-medium">
                    {openedFutureLetter.title || 'Letter to Future Me'}
                  </h4>
                  <button
                    type="button"
                    onClick={() => setOpenedFutureLetter(null)}
                    className="text-xs text-[#726961] hover:underline cursor-pointer"
                  >
                    Close
                  </button>
                </div>
                <p className="text-xs text-[#968D84]">
                  Written on {formatFriendlyDate(openedFutureLetter.created_at)}
                </p>
                <p className="text-sm leading-relaxed text-[#2E2925] whitespace-pre-wrap pt-2">
                  {openedFutureLetter.content}
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Explicit Share with Talk it out Modal */}
      {shareModalOpen && selectedEntry && (
        <div className="fixed inset-0 z-50 bg-[#2E2925]/35 backdrop-blur-[2px] flex items-center justify-center p-4">
          <div className="bg-[#FAF7F2] border border-[#EAE2D6] rounded-3xl max-w-lg w-full p-6 sm:p-7 space-y-4 shadow-xl">
            <h3 className="font-serif text-xl font-medium text-[#2E2925]">
              Share this entry with Talk it out?
            </h3>
            <p className="text-sm text-[#6B635B] leading-relaxed">
              Mindwell never sends your journal to the AI automatically. Only the specific entry previewed below will be included when you send your next message in Talk it out:
            </p>
            <div className="p-4 rounded-2xl bg-white border border-[#EAE2D6] max-h-44 overflow-y-auto text-sm text-[#4B443E]">
              {selectedEntry.title && <p className="font-medium mb-1">{selectedEntry.title}</p>}
              <p className="whitespace-pre-wrap">{selectedEntry.content}</p>
            </div>
            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setShareModalOpen(false)}
                className="px-4 py-2 rounded-full text-sm text-[#726961] hover:bg-[#F4EFE7] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  setShareModalOpen(false);
                  navigate(`/talk?shareEntryId=${selectedEntry.id}`);
                }}
                className="px-5 py-2 rounded-full bg-[#8D81AC] text-white text-sm font-medium hover:bg-[#726791] cursor-pointer"
              >
                Confirm &amp; Open Talk it out
              </button>
            </div>
          </div>
        </div>
      )}

      <QuickVentModal
        open={quickVentOpen}
        onClose={() => setQuickVentOpen(false)}
        onSaved={loadEntries}
      />
    </div>
  );
};
