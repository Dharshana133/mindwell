import type {
  AuthResponse,
  ChatConversation,
  ChatMode,
  ComfortItem,
  ComfortItemType,
  DashboardData,
  FavoriteQuote,
  FutureLetter,
  JournalEntry,
  JournalSource,
  Quote,
  RecipientType,
  SavedAIResponse,
  SavedMemory,
  SendMessageResponse,
  UnsentLetter,
  User,
  UserSettings,
} from '../types';

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000').replace(/\/$/, '');
const TOKEN_KEY = 'mindwell_access_token';

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

export const tokenStorage = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (token: string) => localStorage.setItem(TOKEN_KEY, token),
  clear: () => localStorage.removeItem(TOKEN_KEY),
};

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = tokenStorage.get();
  const headers = new Headers(options.headers);

  if (!headers.has('Content-Type') && !(options.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json');
  }
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers,
  });

  if (!response.ok) {
    let message = 'Something went wrong. Please try again.';
    try {
      const data = await response.json();
      if (typeof data?.detail === 'string') {
        message = data.detail;
      } else if (Array.isArray(data?.detail) && data.detail[0]?.msg) {
        message = data.detail[0].msg;
      }
    } catch {
      // Ignore JSON parsing failure on non-JSON error responses
    }
    if (response.status === 401) {
      tokenStorage.clear();
    }
    throw new ApiError(message, response.status);
  }

  if (response.status === 204) {
    return undefined as T;
  }
  return response.json() as Promise<T>;
}

export const api = {
  // Auth
  register: (payload: { name: string; email: string; password: string }) =>
    request<AuthResponse>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  login: (payload: { email: string; password: string }) =>
    request<AuthResponse>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  logout: () => request<{ message: string }>('/api/auth/logout', { method: 'POST' }),

  me: () => request<User>('/api/auth/me'),

  deleteAccount: (payload: { password?: string; confirmation: string }) =>
    request<{ message: string }>('/api/auth/account', {
      method: 'DELETE',
      body: JSON.stringify(payload),
    }),

  // Dashboard
  getDashboard: () => request<DashboardData>('/api/dashboard'),

  // Journal
  listJournal: (params?: { search?: string; sort?: 'newest' | 'oldest' }) => {
    const query = new URLSearchParams();
    if (params?.search) query.set('search', params.search);
    if (params?.sort) query.set('sort', params.sort);
    const qs = query.toString();
    return request<JournalEntry[]>(`/api/journal${qs ? `?${qs}` : ''}`);
  },

  createJournal: (payload: {
    title?: string | null;
    content: string;
    is_quick_vent?: boolean;
    source?: JournalSource;
  }) =>
    request<JournalEntry>('/api/journal', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  updateJournal: (id: number, payload: { title?: string | null; content?: string }) =>
    request<JournalEntry>(`/api/journal/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  deleteJournal: (id: number) =>
    request<{ message: string }>(`/api/journal/${id}`, { method: 'DELETE' }),

  // Unsent Letters
  listUnsentLetters: (search?: string) => {
    const qs = search ? `?search=${encodeURIComponent(search)}` : '';
    return request<UnsentLetter[]>(`/api/letters/unsent${qs}`);
  },

  createUnsentLetter: (payload: {
    recipient_name?: string | null;
    recipient_type: RecipientType;
    title?: string | null;
    content: string;
  }) =>
    request<UnsentLetter>('/api/letters/unsent', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  updateUnsentLetter: (
    id: number,
    payload: {
      recipient_name?: string | null;
      recipient_type?: RecipientType;
      title?: string | null;
      content?: string;
    }
  ) =>
    request<UnsentLetter>(`/api/letters/unsent/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  deleteUnsentLetter: (id: number) =>
    request<{ message: string }>(`/api/letters/unsent/${id}`, { method: 'DELETE' }),

  // Future Letters
  listFutureLetters: () => request<FutureLetter[]>('/api/letters/future'),

  createFutureLetter: (payload: { title?: string | null; content: string; unlock_date: string }) =>
    request<FutureLetter>('/api/letters/future', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  deleteFutureLetter: (id: number) =>
    request<{ message: string }>(`/api/letters/future/${id}`, { method: 'DELETE' }),

  // Talk it out (AI Companion)
  listConversations: () => request<ChatConversation[]>('/api/chat/conversations'),

  createConversation: (payload: { title?: string; mode?: ChatMode }) =>
    request<ChatConversation>('/api/chat/conversations', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  getConversation: (id: number) => request<ChatConversation>(`/api/chat/conversations/${id}`),

  updateConversation: (id: number, payload: { title?: string; mode?: ChatMode }) =>
    request<ChatConversation>(`/api/chat/conversations/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  deleteConversation: (id: number) =>
    request<{ message: string }>(`/api/chat/conversations/${id}`, { method: 'DELETE' }),

  clearConversationHistory: (id: number) =>
    request<{ message: string }>(`/api/chat/conversations/${id}/messages`, { method: 'DELETE' }),

  sendMessage: (
    conversationId: number,
    payload: { content: string; mode?: ChatMode; shared_journal_entry_id?: number | null }
  ) =>
    request<SendMessageResponse>(`/api/chat/conversations/${conversationId}/messages`, {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  saveConversationToJournal: (conversationId: number, messageId?: number) => {
    const qs = messageId ? `?message_id=${messageId}` : '';
    return request<JournalEntry>(`/api/chat/conversations/${conversationId}/save-to-journal${qs}`, {
      method: 'POST',
    });
  },

  listSavedResponses: () => request<SavedAIResponse[]>('/api/chat/saved-responses'),

  saveAIResponse: (payload: {
    conversation_id?: number | null;
    message_id?: number | null;
    content: string;
    is_favorite?: boolean;
  }) =>
    request<SavedAIResponse>('/api/chat/saved-responses', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  updateSavedResponse: (id: number, is_favorite: boolean) =>
    request<SavedAIResponse>(`/api/chat/saved-responses/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ is_favorite }),
    }),

  deleteSavedResponse: (id: number) =>
    request<{ message: string }>(`/api/chat/saved-responses/${id}`, { method: 'DELETE' }),

  // Quotes (A Little Reminder)
  getQuoteCategories: () => request<string[]>('/api/quotes/categories'),

  getRandomQuote: (params?: { category?: string; exclude_id?: number }) => {
    const query = new URLSearchParams();
    if (params?.category) query.set('category', params.category);
    if (params?.exclude_id) query.set('exclude_id', String(params.exclude_id));
    const qs = query.toString();
    return request<Quote>(`/api/quotes/random${qs ? `?${qs}` : ''}`);
  },

  listFavoriteQuotes: () => request<FavoriteQuote[]>('/api/quotes/favorites'),

  favoriteQuote: (quoteId: number, saved_to_my_space = true) =>
    request<Quote>(`/api/quotes/${quoteId}/favorite`, {
      method: 'POST',
      body: JSON.stringify({ saved_to_my_space }),
    }),

  unfavoriteQuote: (quoteId: number) =>
    request<Quote>(`/api/quotes/${quoteId}/favorite`, { method: 'DELETE' }),

  // Little Things Jar (Memories)
  listMemories: () => request<SavedMemory[]>('/api/memories'),

  getRandomMemory: (excludeId?: number) => {
    const qs = excludeId ? `?exclude_id=${excludeId}` : '';
    return request<SavedMemory>(`/api/memories/random${qs}`);
  },

  createMemory: (payload: {
    title?: string | null;
    content: string;
    category_tag?: string | null;
    image_path?: string | null;
  }) =>
    request<SavedMemory>('/api/memories', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  updateMemory: (
    id: number,
    payload: {
      title?: string | null;
      content?: string;
      category_tag?: string | null;
      image_path?: string | null;
    }
  ) =>
    request<SavedMemory>(`/api/memories/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  deleteMemory: (id: number) =>
    request<{ message: string }>(`/api/memories/${id}`, { method: 'DELETE' }),

  // Comfort Collection
  listComfortItems: (itemType?: string) => {
    const qs = itemType && itemType !== 'all' ? `?item_type=${encodeURIComponent(itemType)}` : '';
    return request<ComfortItem[]>(`/api/comfort${qs}`);
  },

  createComfortItem: (payload: {
    item_type: ComfortItemType;
    title: string;
    content?: string | null;
    url_or_ref?: string | null;
    image_path?: string | null;
  }) =>
    request<ComfortItem>('/api/comfort', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  updateComfortItem: (
    id: number,
    payload: {
      item_type?: ComfortItemType;
      title?: string;
      content?: string | null;
      url_or_ref?: string | null;
      image_path?: string | null;
    }
  ) =>
    request<ComfortItem>(`/api/comfort/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  deleteComfortItem: (id: number) =>
    request<{ message: string }>(`/api/comfort/${id}`, { method: 'DELETE' }),

  // Settings
  getSettings: () => request<UserSettings>('/api/settings'),

  updateSettings: (payload: {
    name?: string;
    daily_reminder_enabled?: boolean;
    daily_reminder_time?: string;
    preferred_chat_mode?: ChatMode;
    gentle_animations?: boolean;
  }) =>
    request<UserSettings>('/api/settings', {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),

  // Uploads
  uploadImage: async (file: File) => {
    const formData = new FormData();
    formData.append('file', file);
    return request<{ image_path: string }>('/api/uploads/image', {
      method: 'POST',
      body: formData,
    });
  },

  fetchProtectedImageUrl: async (imagePath: string): Promise<string> => {
    const token = tokenStorage.get();
    const response = await fetch(`${API_BASE_URL}/api/uploads/${imagePath}`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    if (!response.ok) {
      throw new ApiError('Could not load image.', response.status);
    }
    const blob = await response.blob();
    return URL.createObjectURL(blob);
  },
};
