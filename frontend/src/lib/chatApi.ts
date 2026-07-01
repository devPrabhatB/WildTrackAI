// src/lib/chatApi.ts
import { api } from "@/utils/api";
import type { ChatItem, ChatListResponse } from "@/types/chat";

export async function fetchMessages(signal?: AbortSignal): Promise<ChatListResponse> {
  const res = await api.get("/api/chat/messages", { signal, withCredentials: true });
  return res.data as ChatListResponse;
}

export async function sendMessage(payload: Omit<ChatItem, "id" | "created_at">): Promise<ChatItem> {
  const res = await api.post("/api/chat/send", payload, { withCredentials: true });
  return res.data as ChatItem;
}
