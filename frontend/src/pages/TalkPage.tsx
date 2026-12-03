import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Bookmark,
  BookOpen,
  Check,
  Copy,
  Edit3,
  Eraser,
  Heart,
  Loader2,
  MessageCircleHeart,
  Plus,
  Send,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { PageHeader } from '../components/PageHeader';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import type { ChatConversation, ChatMessage, ChatMode, JournalEntry } from '../types';
import { formatFriendlyDate } from '../utils/dates';

const CONVERSATION_STARTERS = [
  'I just need a quiet place to let something off my chest.',
  'My head feels crowded today and I cannot tell where to start.',
  'Something small happened, and it left me feeling heavier than expected.',
  'Can you help me gently sort through a decision on my mind?',
];

export const TalkPage: React.FC = () => {
  const { settings } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const shareEntryIdParam = searchParams.get('shareEntryId');

  const [conversations, setConversations] = useState<ChatConversation[]>([]);
  const [activeConversation, setActiveConversation] = useState<ChatConversation | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [mode, setMode] = useState<ChatMode>(settings?.preferred_chat_mode || 'listen');
  const [input, setInput] = useState('');
  const [loadingConvos, setLoadingConvos] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const [renamingId, setRenamingId] = useState<number | null>(null);
  const [renameText, setRenameText] = useState('');
  const [copiedId, setCopiedId] = useState<number | null>(null);
  const [savedIds, setSavedIds] = useState<Set<number>>(new Set());
  const [sharedEntry, setSharedEntry] = useState<JournalEntry | null>(null);

  const bottomRef = useRef<HTMLDivElement | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 3000);
  };

  const selectConversation = useCallback(async (id: number) => {
    try {
      setError(null);
      const detail = await api.getConversation(id);
      setActiveConversation(detail);
      setMessages(detail.messages || []);
      setMode(detail.mode);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to open conversation.');
    }
  }, []);

  const loadConversations = useCallback(async () => {
    try {
      const list = await api.listConversations();
      setConversations(list);
      if (list.length > 0 && !activeConversation) {
        await selectConversation(list[0].id);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load conversations.');
    } finally {
      setLoadingConvos(false);
    }
  }, [activeConversation, selectConversation]);

  useEffect(() => {
    loadConversations();
  }, [loadConversations]);

  useEffect(() => {
    if (!shareEntryIdParam) return;
    const entryId = Number(shareEntryIdParam);
    if (!Number.isFinite(entryId)) return;

    api
      .listJournal()
      .then((list) => {
        const found = list.find((e) => e.id === entryId);
        if (found) setSharedEntry(found);
      })
      .catch(() => {});
  }, [shareEntryIdParam]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, sending]);

  const handleNewConversation = async () => {
    try {
      const created = await api.createConversation({
        title: 'A quiet conversation',
        mode: settings?.preferred_chat_mode || mode,
      });
      setConversations((prev) => [created, ...prev]);
      setActiveConversation(created);
      setMessages([]);
      setMode(created.mode);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not start a new conversation.');
    }
  };

  const handleModeChange = async (nextMode: ChatMode) => {
    setMode(nextMode);
    if (activeConversation) {
      try {
        const updated = await api.updateConversation(activeConversation.id, { mode: nextMode });
        setActiveConversation(updated);
        setConversations((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
      } catch {
        // non-blocking
      }
    }
  };

  const handleSend = async (textOverride?: string) => {
    const content = (textOverride ?? input).trim();
    if (!content || sending) return;

    setError(null);
    setSending(true);
    if (!textOverride) setInput('');

    try {
      let targetConvo = activeConversation;
      if (!targetConvo) {
        targetConvo = await api.createConversation({
          title: 'A quiet conversation',
          mode,
        });
        setConversations((prev) => [targetConvo!, ...prev]);
        setActiveConversation(targetConvo);
      }

      const optimisticUser: ChatMessage = {
        id: -Date.now(),
        conversation_id: targetConvo.id,
        role: 'user',
        content,
        created_at: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, optimisticUser]);

      const res = await api.sendMessage(targetConvo.id, {
        content,
        mode,
        shared_journal_entry_id: sharedEntry ? sharedEntry.id : null,
      });

      setMessages((prev) => [
        ...prev.filter((m) => m.id !== optimisticUser.id),
        res.user_message,
        res.assistant_message,
      ]);

      if (sharedEntry) {
        setSharedEntry(null);
        setSearchParams({});
      }

      const refreshedList = await api.listConversations();
      setConversations(refreshedList);
      const updatedActive = refreshedList.find((c) => c.id === targetConvo!.id);
      if (updatedActive) setActiveConversation(updatedActive);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to send your message right now.');
      if (!textOverride) setInput(content);
    } finally {
      setSending(false);
    }
  };

  const handleRenameSubmit = async (id: number) => {
    if (!renameText.trim()) {
      setRenamingId(null);
      return;
    }
    try {
      const updated = await api.updateConversation(id, { title: renameText.trim() });
      setConversations((prev) => prev.map((c) => (c.id === id ? updated : c)));
      if (activeConversation?.id === id) setActiveConversation(updated);
    } finally {
      setRenamingId(null);
    }
  };

  const handleDeleteConversation = async (id: number) => {
    await api.deleteConversation(id);
    const remaining = conversations.filter((c) => c.id !== id);
    setConversations(remaining);
    if (activeConversation?.id === id) {
      if (remaining.length > 0) {
        await selectConversation(remaining[0].id);
      } else {
        setActiveConversation(null);
        setMessages([]);
      }
    }
  };

  const handleClearHistory = async () => {
    if (!activeConversation) return;
    await api.clearConversationHistory(activeConversation.id);
    setMessages([]);
    showToast('Conversation messages cleared.');
  };

  const handleCopy = async (msg: ChatMessage) => {
    await navigator.clipboard.writeText(msg.content);
    setCopiedId(msg.id);
    window.setTimeout(() => setCopiedId(null), 2000);
  };

  const handleSaveWordsINeeded = async (msg: ChatMessage) => {
    await api.saveAIResponse({
      conversation_id: activeConversation?.id ?? null,
      message_id: msg.id > 0 ? msg.id : null,
      content: msg.content,
      is_favorite: true,
    });
    setSavedIds((prev) => new Set(prev).add(msg.id));
    showToast('Saved to "Words I Needed".');
  };

  const handleSaveToJournal = async (messageId?: number) => {
    if (!activeConversation) return;
    await api.saveConversationToJournal(activeConversation.id, messageId);
    showToast(messageId ? 'Message saved to your journal.' : 'Conversation saved to your journal.');
  };

  return (
    <div className="lg:h-full lg:min-h-0 flex flex-col gap-3">
      <PageHeader
        title="Talk it out"
        subtitle="A calm, supportive conversation partner—here to listen without judgment."
        actions={
          <div className="inline-flex p-1 rounded-full mw-surface">
            <button
              type="button"
              onClick={() => handleModeChange('listen')}
              className={`px-3.5 py-1.5 rounded-full text-xs font-medium transition cursor-pointer ${
                mode === 'listen'
                  ? 'bg-[var(--mw-accent-primary)] text-[var(--mw-on-primary)] font-semibold'
                  : 'text-[var(--mw-text-secondary)] hover:text-[var(--mw-text-primary)]'
              }`}
            >
              Listen Mode
            </button>
            <button
              type="button"
              onClick={() => handleModeChange('think')}
              className={`px-3.5 py-1.5 rounded-full text-xs font-medium transition cursor-pointer ${
                mode === 'think'
                  ? 'bg-[var(--mw-accent-teal)] text-[var(--mw-on-primary)] font-semibold'
                  : 'text-[var(--mw-text-secondary)] hover:text-[var(--mw-text-primary)]'
              }`}
            >
              Help Me Think Mode
            </button>
          </div>
        }
      />

      {toast && (
        <div className="shrink-0 px-4 py-2 rounded-2xl mw-surface text-[var(--mw-accent-teal)] text-xs font-medium">
          {toast}
        </div>
      )}

      <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Conversation History Panel */}
        <aside className="lg:col-span-4 xl:col-span-3 mw-card rounded-3xl p-4 flex flex-col min-h-[220px] lg:min-h-0">
          <button
            type="button"
            onClick={handleNewConversation}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl mw-btn-primary text-xs sm:text-sm font-semibold hover:opacity-95 transition mb-3 cursor-pointer shrink-0"
          >
            <Plus className="w-4 h-4" />
            New conversation
          </button>

          <div className="flex-1 min-h-0 overflow-y-auto space-y-1.5 pr-1">
            {loadingConvos ? (
              <div className="space-y-2">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="h-12 rounded-xl bg-[var(--mw-bg-surface)] animate-pulse" />
                ))}
              </div>
            ) : conversations.length === 0 ? (
              <p className="text-xs text-[var(--mw-text-muted)] text-center py-8">
                No previous conversations yet.
              </p>
            ) : (
              conversations.map((c) => (
                <div
                  key={c.id}
                  onClick={() => selectConversation(c.id)}
                  className={`group p-3 rounded-2xl border transition cursor-pointer ${
                    activeConversation?.id === c.id
                      ? 'bg-[var(--mw-bg-elevated)] border-[var(--mw-border-strong)]'
                      : 'bg-[var(--mw-bg-surface)]/55 border-transparent hover:bg-[var(--mw-bg-surface)]'
                  }`}
                >
                  {renamingId === c.id ? (
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        handleRenameSubmit(c.id);
                      }}
                      onClick={(e) => e.stopPropagation()}
                    >
                      <input
                        autoFocus
                        value={renameText}
                        onChange={(e) => setRenameText(e.target.value)}
                        onBlur={() => handleRenameSubmit(c.id)}
                        className="w-full px-2 py-1 text-xs rounded-lg mw-input"
                      />
                    </form>
                  ) : (
                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-[var(--mw-text-primary)] truncate">
                          {c.title}
                        </p>
                        <p className="text-[11px] text-[var(--mw-text-muted)]">
                          {c.mode === 'think' ? 'Help Me Think' : 'Listen'} •{' '}
                          {formatFriendlyDate(c.updated_at)}
                        </p>
                      </div>
                      <div className="flex items-center gap-1 opacity-100 lg:opacity-0 group-hover:opacity-100 transition">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setRenamingId(c.id);
                            setRenameText(c.title);
                          }}
                          aria-label="Rename conversation"
                          className="p-1 text-[var(--mw-text-secondary)] hover:text-[var(--mw-text-primary)] cursor-pointer"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDeleteConversation(c.id);
                          }}
                          aria-label="Delete conversation"
                          className="p-1 text-[var(--mw-text-secondary)] hover:text-[var(--mw-accent-rose)] cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </aside>

        {/* Main Chat Panel */}
        <section className="lg:col-span-8 xl:col-span-9 mw-card rounded-3xl flex flex-col min-h-[420px] lg:min-h-0 overflow-hidden">
          {/* Chat Header */}
          <div className="px-5 py-3 border-b border-[var(--mw-border)] flex flex-wrap items-center justify-between gap-2 shrink-0">
            <div>
              <p className="font-medium text-sm text-[var(--mw-text-primary)]">
                {activeConversation?.title || 'Start a gentle conversation'}
              </p>
              <p className="text-xs text-[var(--mw-text-secondary)]">
                {mode === 'listen'
                  ? 'Listen Mode — concise reflection, no unsolicited advice'
                  : 'Help Me Think Mode — gentle questions to explore your thoughts'}
              </p>
            </div>

            {activeConversation && messages.length > 0 && (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleSaveToJournal()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full mw-surface text-[var(--mw-accent-teal)] text-xs font-medium hover:border-[var(--mw-border-strong)] transition cursor-pointer"
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  Save to Journal
                </button>
                <button
                  type="button"
                  onClick={handleClearHistory}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full mw-surface text-[var(--mw-text-secondary)] text-xs hover:text-[var(--mw-accent-rose)] transition cursor-pointer"
                >
                  <Eraser className="w-3.5 h-3.5" />
                  Clear history
                </button>
              </div>
            )}
          </div>

          {/* Shared Journal Banner */}
          {sharedEntry && (
            <div className="mx-5 mt-3 p-3 rounded-2xl mw-surface flex items-start justify-between gap-3 shrink-0">
              <div className="text-xs space-y-0.5">
                <p className="font-semibold text-[var(--mw-accent-primary)]">
                  Explicitly sharing journal entry: {sharedEntry.title || 'Untitled entry'}
                </p>
                <p className="line-clamp-2 text-[var(--mw-text-secondary)]">{sharedEntry.content}</p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setSharedEntry(null);
                  setSearchParams({});
                }}
                aria-label="Remove shared entry"
                className="p-1 text-[var(--mw-text-secondary)] hover:text-[var(--mw-text-primary)] rounded-full cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* Message Stream */}
          <div className="flex-1 min-h-0 overflow-y-auto px-5 py-4 space-y-3.5">
            {messages.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center max-w-lg mx-auto py-4 space-y-4">
                <div className="w-11 h-11 rounded-2xl mw-surface text-[var(--mw-accent-primary)] flex items-center justify-center">
                  <MessageCircleHeart className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="font-serif text-2xl font-medium text-[var(--mw-text-primary)]">
                    Take your time
                  </h2>
                  <p className="text-xs sm:text-sm text-[var(--mw-text-secondary)] mt-1">
                    Say whatever feels easiest, or pick a gentle starting point below.
                  </p>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 w-full text-left">
                  {CONVERSATION_STARTERS.map((starter) => (
                    <button
                      key={starter}
                      type="button"
                      onClick={() => handleSend(starter)}
                      className="p-3 rounded-2xl mw-surface hover:border-[var(--mw-border-strong)] text-xs text-[var(--mw-text-secondary)] hover:text-[var(--mw-text-primary)] leading-relaxed transition cursor-pointer"
                    >
                      “{starter}”
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              messages.map((msg) => {
                const isUser = msg.role === 'user';
                return (
                  <div
                    key={msg.id}
                    className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}
                  >
                    <div
                      className={`max-w-[85%] sm:max-w-[75%] rounded-3xl px-4 py-3 text-sm leading-relaxed ${
                        isUser
                          ? 'bg-[var(--mw-bg-elevated)] border border-[var(--mw-border-strong)] text-[var(--mw-text-primary)] rounded-br-md'
                          : 'mw-surface text-[var(--mw-text-primary)] rounded-bl-md'
                      }`}
                    >
                      <p className="whitespace-pre-wrap">{msg.content}</p>
                      {!isUser && (
                        <div className="mt-2.5 pt-2 border-t border-[var(--mw-border)] flex flex-wrap items-center gap-3 text-[11px] text-[var(--mw-text-secondary)]">
                          <button
                            type="button"
                            onClick={() => handleSaveWordsINeeded(msg)}
                            className="inline-flex items-center gap-1 hover:text-[var(--mw-accent-rose)] transition cursor-pointer"
                          >
                            <Heart
                              className={`w-3.5 h-3.5 ${
                                savedIds.has(msg.id)
                                  ? 'fill-[var(--mw-accent-rose)] text-[var(--mw-accent-rose)]'
                                  : ''
                              }`}
                            />
                            {savedIds.has(msg.id) ? 'Saved to Words I Needed' : 'Words I Needed'}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleCopy(msg)}
                            className="inline-flex items-center gap-1 hover:text-[var(--mw-text-primary)] transition cursor-pointer"
                          >
                            {copiedId === msg.id ? (
                              <>
                                <Check className="w-3.5 h-3.5 text-[var(--mw-accent-teal)]" />
                                Copied
                              </>
                            ) : (
                              <>
                                <Copy className="w-3.5 h-3.5" />
                                Copy
                              </>
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleSaveToJournal(msg.id)}
                            className="inline-flex items-center gap-1 hover:text-[var(--mw-accent-teal)] transition cursor-pointer"
                          >
                            <Bookmark className="w-3.5 h-3.5" />
                            Save to journal
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })
            )}

            {sending && (
              <div className="flex justify-start">
                <div className="px-4 py-2.5 rounded-3xl mw-surface text-xs text-[var(--mw-text-secondary)] inline-flex items-center gap-2">
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-[var(--mw-accent-primary)]" />
                  <span>Listening thoughtfully...</span>
                </div>
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          {error && (
            <div className="mx-5 mb-2 px-4 py-2 rounded-xl mw-surface text-xs text-[var(--mw-accent-rose)] shrink-0">
              {error}
            </div>
          )}

          {/* Fixed Bottom Input */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSend();
            }}
            className="p-3.5 border-t border-[var(--mw-border)] bg-[var(--mw-bg-sidebar)]/70 flex items-end gap-3 shrink-0"
          >
            <textarea
              rows={2}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  handleSend();
                }
              }}
              placeholder="Share what is on your mind... (Enter to send, Shift+Enter for new line)"
              className="flex-1 resize-none px-4 py-2 rounded-2xl mw-input text-sm"
            />
            <button
              type="submit"
              disabled={sending || !input.trim()}
              aria-label="Send message"
              className="p-3 rounded-full mw-btn-primary hover:opacity-95 disabled:opacity-45 transition cursor-pointer"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </section>
      </div>

      <p className="shrink-0 text-[11px] text-[var(--mw-text-muted)] flex items-center gap-1.5">
        <Sparkles className="w-3.5 h-3.5 text-[var(--mw-accent-gold)] shrink-0" />
        Mindwell’s AI companion is not a human, therapist, or mental-health professional. If you are in crisis, please reach out to a trusted person or local emergency support.
      </p>
    </div>
  );
};
