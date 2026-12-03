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
  Info,
  Loader2,
  MessageCircleHeart,
  Plus,
  Send,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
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
  const [aiConfigured, setAiConfigured] = useState<boolean>(true);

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

  // Load explicitly shared journal entry if present in URL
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
      .catch(() => {
        // ignore if not found
      });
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

      setAiConfigured(res.ai_configured);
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
    <div className="h-full min-h-0 flex flex-col gap-3 overflow-hidden">
      {/* Page Title & Mode Switch */}
      <div className="shrink-0 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h1 className="font-serif text-2xl sm:text-3xl font-medium text-[#2E2925]">Talk it out</h1>
          <p className="text-xs text-[#726961]">
            A calm, supportive conversation partner—here to listen without judgment.
          </p>
        </div>

        <div className="inline-flex p-1 rounded-full bg-[#F4EFE7] border border-[#EAE2D6] self-start">
          <button
            type="button"
            onClick={() => handleModeChange('listen')}
            className={`px-3.5 py-1.5 rounded-full text-xs font-medium transition cursor-pointer ${
              mode === 'listen' ? 'bg-[#8D81AC] text-white shadow-xs' : 'text-[#4B443E] hover:text-[#2E2925]'
            }`}
          >
            Listen Mode
          </button>
          <button
            type="button"
            onClick={() => handleModeChange('think')}
            className={`px-3.5 py-1.5 rounded-full text-xs font-medium transition cursor-pointer ${
              mode === 'think' ? 'bg-[#6F8D7B] text-white shadow-xs' : 'text-[#4B443E] hover:text-[#2E2925]'
            }`}
          >
            Help Me Think Mode
          </button>
        </div>
      </div>

      {toast && (
        <div className="shrink-0 px-4 py-2 rounded-2xl bg-[#E8F0EB] text-[#3B5244] text-xs font-medium">
          {toast}
        </div>
      )}

      {!aiConfigured && (
        <div className="shrink-0 p-3 rounded-2xl bg-[#E7F0F6] border border-[#D0E1ED] text-xs text-[#3F5C70] flex items-center gap-2">
          <Info className="w-4 h-4 shrink-0" />
          <span>
            Gemini API key is not set in the backend `.env` yet—Talk it out is currently using gentle fallback replies.
          </span>
        </div>
      )}

      <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Conversation Sidebar */}
        <aside className="lg:col-span-4 xl:col-span-3 bg-white/85 border border-[#EAE2D6] rounded-3xl p-3.5 flex flex-col min-h-0 h-full">
          <button
            type="button"
            onClick={handleNewConversation}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#8D81AC] text-white text-sm font-medium hover:bg-[#726791] transition mb-3 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            New conversation
          </button>

          <div className="flex-1 overflow-y-auto space-y-1.5 pr-1">
            {loadingConvos ? (
              <div className="space-y-2">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="h-12 rounded-xl bg-[#F4EFE7] animate-pulse" />
                ))}
              </div>
            ) : conversations.length === 0 ? (
              <p className="text-xs text-[#968D84] text-center py-8">
                No previous conversations yet.
              </p>
            ) : (
              conversations.map((c) => (
                <div
                  key={c.id}
                  onClick={() => selectConversation(c.id)}
                  className={`group p-3 rounded-2xl border transition cursor-pointer ${
                    activeConversation?.id === c.id
                      ? 'bg-[#EEEAF5]/80 border-[#DDD6EA]'
                      : 'bg-[#FAF7F2] border-transparent hover:bg-[#F4EFE7]'
                  }`}
                >
                  {renamingId === c.id ? (
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        handleRenameSubmit(c.id);
                      }}
                      onClick={(e) => e.stopPropagation()}
                      className="flex items-center gap-1"
                    >
                      <input
                        autoFocus
                        value={renameText}
                        onChange={(e) => setRenameText(e.target.value)}
                        onBlur={() => handleRenameSubmit(c.id)}
                        className="flex-1 px-2 py-1 text-xs rounded-lg bg-white border border-[#DDD6EA] focus:outline-none"
                      />
                    </form>
                  ) : (
                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-[#2E2925] truncate">{c.title}</p>
                        <p className="text-[11px] text-[#968D84]">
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
                          className="p-1 text-[#726961] hover:text-[#2E2925] cursor-pointer"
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
                          className="p-1 text-[#726961] hover:text-[#8F5558] cursor-pointer"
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

        {/* Main Chat Area */}
        <section className="lg:col-span-8 xl:col-span-9 bg-white/90 border border-[#EAE2D6] rounded-3xl flex flex-col min-h-0 h-full">
          {/* Chat Header */}
          <div className="px-5 py-3.5 border-b border-[#EAE2D6]/70 flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="font-medium text-sm text-[#2E2925]">
                {activeConversation?.title || 'Start a gentle conversation'}
              </p>
              <p className="text-xs text-[#726961]">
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
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#E8F0EB] text-[#3B5244] text-xs font-medium hover:bg-[#D2E1D7] transition cursor-pointer"
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  Save to Journal
                </button>
                <button
                  type="button"
                  onClick={handleClearHistory}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#F4EFE7] text-[#726961] text-xs hover:bg-[#F6E9E9] hover:text-[#8F5558] transition cursor-pointer"
                >
                  <Eraser className="w-3.5 h-3.5" />
                  Clear history
                </button>
              </div>
            )}
          </div>

          {/* Shared Journal Banner (explicit only) */}
          {sharedEntry && (
            <div className="mx-5 mt-4 p-3.5 rounded-2xl bg-[#EEEAF5] border border-[#DDD6EA] flex items-start justify-between gap-3">
              <div className="text-xs text-[#4E4469] space-y-1">
                <p className="font-semibold">
                  Explicitly sharing journal entry: {sharedEntry.title || 'Untitled entry'}
                </p>
                <p className="line-clamp-2 opacity-90">{sharedEntry.content}</p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setSharedEntry(null);
                  setSearchParams({});
                }}
                aria-label="Remove shared entry"
                className="p-1 text-[#4E4469] hover:bg-white/60 rounded-full cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* Messages */}
          <div className="flex-1 overflow-y-auto px-5 py-5 space-y-4">
            {messages.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center max-w-lg mx-auto py-8 space-y-5">
                <div className="w-12 h-12 rounded-2xl bg-[#EEEAF5] text-[#4E4469] flex items-center justify-center">
                  <MessageCircleHeart className="w-6 h-6" />
                </div>
                <div>
                  <h2 className="font-serif text-xl font-medium text-[#2E2925]">
                    Take your time
                  </h2>
                  <p className="text-sm text-[#726961] mt-1">
                    Say whatever feels easiest, or pick a gentle starting point below.
                  </p>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 w-full text-left">
                  {CONVERSATION_STARTERS.map((starter) => (
                    <button
                      key={starter}
                      type="button"
                      onClick={() => handleSend(starter)}
                      className="p-3.5 rounded-2xl bg-[#FAF7F2] hover:bg-[#EEEAF5]/70 border border-[#EAE2D6] text-xs text-[#4B443E] leading-relaxed transition cursor-pointer"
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
                      className={`max-w-[85%] sm:max-w-[75%] rounded-3xl px-5 py-3.5 text-sm leading-relaxed ${
                        isUser
                          ? 'bg-[#E8F0EB] text-[#2E2925] rounded-br-md'
                          : 'bg-[#FAF7F2] border border-[#EAE2D6] text-[#2E2925] rounded-bl-md'
                      }`}
                    >
                      <p className="whitespace-pre-wrap">{msg.content}</p>
                      {!isUser && (
                        <div className="mt-3 pt-2 border-t border-[#EAE2D6]/70 flex flex-wrap items-center gap-3 text-[11px] text-[#726961]">
                          <button
                            type="button"
                            onClick={() => handleSaveWordsINeeded(msg)}
                            className="inline-flex items-center gap-1 hover:text-[#9C696C] transition cursor-pointer"
                          >
                            <Heart
                              className={`w-3.5 h-3.5 ${
                                savedIds.has(msg.id) ? 'fill-[#B98386] text-[#B98386]' : ''
                              }`}
                            />
                            {savedIds.has(msg.id) ? 'Saved to Words I Needed' : 'Words I Needed'}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleCopy(msg)}
                            className="inline-flex items-center gap-1 hover:text-[#2E2925] transition cursor-pointer"
                          >
                            {copiedId === msg.id ? (
                              <>
                                <Check className="w-3.5 h-3.5 text-[#577362]" />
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
                            className="inline-flex items-center gap-1 hover:text-[#3B5244] transition cursor-pointer"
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
                <div className="px-5 py-3 rounded-3xl bg-[#FAF7F2] border border-[#EAE2D6] text-xs text-[#726961] inline-flex items-center gap-2">
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-[#8D81AC]" />
                  <span>Listening thoughtfully...</span>
                </div>
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          {error && (
            <div className="mx-5 mb-2 px-4 py-2 rounded-xl bg-[#F6E9E9] text-xs text-[#8F5558]">
              {error}
            </div>
          )}

          {/* Input Bar */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSend();
            }}
            className="p-4 border-t border-[#EAE2D6]/70 flex items-end gap-3"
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
              className="flex-1 resize-none px-4 py-2.5 rounded-2xl bg-[#FAF7F2] border border-[#EAE2D6] text-sm focus:outline-none focus:border-[#8D81AC]"
            />
            <button
              type="submit"
              disabled={sending || !input.trim()}
              aria-label="Send message"
              className="p-3 rounded-full bg-[#8D81AC] text-white hover:bg-[#726791] disabled:opacity-45 transition cursor-pointer"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </section>
      </div>

      {/* Calm Boundary Footer */}
      <p className="shrink-0 text-[11px] text-[#968D84] flex items-center gap-1.5">
        <Sparkles className="w-3.5 h-3.5 shrink-0" />
        Mindwell’s AI companion is not a human, therapist, or mental-health professional. If you are in crisis, please reach out to a trusted person or local emergency support.
      </p>
    </div>
  );
};
