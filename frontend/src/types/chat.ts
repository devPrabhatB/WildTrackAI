// src/types/chat.ts
export interface ChatItem {
  id: number;
  username: string;
  email: string;
  message: string;
  created_at: string;
}

export interface ChatListResponse {
  count: number;
  next: string | null;
  previous: string | null;
  results: ChatItem[];
}
