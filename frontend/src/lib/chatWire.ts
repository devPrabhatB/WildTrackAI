export type ChatIncoming =
  | { type: "message"; id?: number; user_id?: number; username?: string; email?: string; message: string; created_at?: string }
  | { type: "typing"; username?: string; is_typing: boolean }
  | { type: "user_joined"; username?: string }
  | { type: "user_left"; username?: string };

export type ChatOutgoing =
  | { type: "message"; message: string; username?: string; email?: string }
  | { type: "typing"; username: string; is_typing: boolean };

export function normalizeIncoming(raw: any): ChatIncoming | null {
  if (!raw) return null;
  const t = raw.type ?? "message";
  if (t === "message" && typeof raw.message === "string") {
    return { type: "message", ...raw };
  }
  if (t === "typing") {
    return { type: "typing", ...raw, is_typing: Boolean(raw.is_typing) };
  }
  if (t === "user_joined" || t === "user_left") {
    return { type: t, ...raw };
  }
  return null;
}
