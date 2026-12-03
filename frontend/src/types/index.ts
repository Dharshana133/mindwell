export interface User {
  id: number;
  name: string;
  email: string;
  created_at: string;
}

export interface AuthResponse {
  access_token: string;
  token_type: string;
  user: User;
}

export type JournalSource = 'journal' | 'quick_vent' | 'voice' | 'chat';

export interface JournalEntry {
  id: number;
  user_id: number;
  title: string | null;
  content: string;
  is_quick_vent: boolean;
  source: JournalSource;
  created_at: string;
  updated_at: string;
}

export type RecipientType =
  | 'someone_missed'
  | 'upset_with'
  | 'past_self'
  | 'future_self'
  | 'other';

export interface UnsentLetter {
  id: number;
  user_id: number;
  recipient_name: string | null;
  recipient_type: RecipientType;
  title: string | null;
  content: string;
  created_at: string;
  updated_at: string;
}

export interface FutureLetter {
  id: number;
  user_id: number;
  title: string | null;
  content: string | null;
  unlock_date: string;
  is_unlocked: boolean;
  created_at: string;
  updated_at: string;
}

export type ChatMode = 'listen' | 'think';

export interface ChatMessage {
  id: number;
  conversation_id: number;
  role: 'user' | 'assistant';
  content: string;
  created_at: string;
}

export interface ChatConversation {
  id: number;
  user_id: number;
  title: string;
  mode: ChatMode;
  created_at: string;
  updated_at: string;
  messages?: ChatMessage[];
}

export interface SendMessageResponse {
  user_message: ChatMessage;
  assistant_message: ChatMessage;
  ai_configured: boolean;
}

export interface SavedAIResponse {
  id: number;
  user_id: number;
  conversation_id: number | null;
  message_id: number | null;
  content: string;
  is_favorite: boolean;
  created_at: string;
}

export interface Quote {
  id: number;
  text: string;
  author: string;
  category: string;
  is_original: boolean;
  is_favorite: boolean;
  saved_to_my_space: boolean;
}

export interface FavoriteQuote {
  id: number;
  quote_id: number;
  saved_to_my_space: boolean;
  created_at: string;
  quote: Quote;
}

export interface SavedMemory {
  id: number;
  user_id: number;
  title: string | null;
  content: string;
  category_tag: string | null;
  image_path: string | null;
  created_at: string;
  updated_at: string;
}

export type ComfortItemType =
  | 'song'
  | 'quote'
  | 'photo'
  | 'reminder'
  | 'memory'
  | 'kind_message'
  | 'other';

export interface ComfortItem {
  id: number;
  user_id: number;
  item_type: ComfortItemType;
  title: string;
  content: string | null;
  url_or_ref: string | null;
  image_path: string | null;
  created_at: string;
  updated_at: string;
}

export interface UserSettings {
  id: number;
  user_id: number;
  daily_reminder_enabled: boolean;
  daily_reminder_time: string;
  preferred_chat_mode: ChatMode;
  gentle_animations: boolean;
  updated_at: string;
}

export interface DashboardData {
  recent_entries: JournalEntry[];
  recent_memories: SavedMemory[];
  saved_comfort_message: SavedAIResponse | null;
  daily_quote: Quote | null;
  settings: UserSettings | null;
  collection_summary: {
    journal_entries: number;
    unsent_letters: number;
    future_letters: number;
    saved_memories: number;
    comfort_items: number;
    words_i_needed: number;
  };
}
