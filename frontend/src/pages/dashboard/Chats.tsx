// src/pages/dashboard/Chats.tsx
import * as React from "react";
import { useAppSelector } from "@/store/hook";
import { api } from "@/utils/api";
import { useWebSocket } from "@/hooks/useWebSocket";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";

type MeResponse = { id: number; email: string; first_name: string; last_name: string };

type ChatItem = {
  id: number;
  username: string;
  email: string;       // always stored lowercase for stable comparisons
  user_id?: number;    // preferred for isSelf
  message: string;
  created_at: string;
};

type ChatListResponse = { count: number; next: string | null; previous: string | null; results: ChatItem[] };

export default function Chats() {
  // Auth from store
  const token = useAppSelector((s) => s.auth.token);
  const authUser = useAppSelector((s) => s.auth.user);

  // Identity
  const [me, setMe] = React.useState<MeResponse | null>(null);
  const myId = me?.id ?? authUser?.id ?? null;
  const myEmail = React.useMemo(
    () => (me?.email ?? authUser?.email ?? "").toLowerCase(),
    [me?.email, authUser?.email]
  );
  const displayName = React.useMemo(() => {
    if (me?.first_name || me?.last_name) return `${me?.first_name ?? ""} ${me?.last_name ?? ""}`.trim();
    return authUser?.first_name || authUser?.username || authUser?.name || "";
  }, [me, authUser]);
  const displayEmail = myEmail;

  // History + live
  const [items, setItems] = React.useState<ChatItem[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [input, setInput] = React.useState("");
  const listRef = React.useRef<HTMLDivElement>(null);
  const typingTimer = React.useRef<number | null>(null);

  // Only open WS when token exists
  const enabled = Boolean(token);
  const { messages: wsFrames, status, sendMessage, sendTyping, disconnect, reconnect } = useWebSocket(token, {
    room: "/ws/chat/",
    enabled,
    heartbeatMs: 15000,
    maxBuffer: 1000,
  });

  // Fetch current user
  React.useEffect(() => {
    let alive = true;
    api.get<MeResponse>("/api/me").then((res) => { if (alive) setMe(res.data); }).catch(() => {});
    return () => { alive = false; };
  }, []);

  // Load initial history and normalize
  React.useEffect(() => {
    let alive = true;
    (async () => {
      setLoading(true);
      try {
        const res = await api.get<ChatListResponse>("/api/chat/messages");
        if (!alive) return;
        const normalized = res.data.results.map((r) => ({ ...r, email: (r.email ?? "").toLowerCase() }));
        setItems(normalized);
      } catch {
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => { alive = false; };
  }, []);

  // Merge inbound WS frames; normalize and de-dupe by id
  React.useEffect(() => {
    if (!wsFrames.length) return;
    const append: ChatItem[] = wsFrames
      .filter((f: any) => f?.type === "message" && f?.message)
      .map((f: any) => ({
        id: typeof f.id === "number" ? f.id : Date.now(),
        username: f.username ?? "",
        email: (f.email ?? "").toLowerCase(),
        user_id: typeof f.user_id === "number" ? f.user_id : undefined,
        message: f.message,
        created_at: f.created_at ?? new Date().toISOString(),
      }));
    if (append.length) {
      setItems((prev) => {
        const seen = new Set(prev.map((p) => p.id));
        const uniques = append.filter((m) => !seen.has(m.id));
        return uniques.length ? [...prev, ...uniques] : prev;
      });
    }
  }, [wsFrames]);

  // Auto-scroll
  React.useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: "smooth" });
  }, [items.length]);

  // Send: optimistic + REST + WS
  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    const text = input.trim();
    if (!text) return;

    const author = displayName || displayEmail || "User";
    const tempId = Date.now();
    const optimistic: ChatItem = {
      id: tempId,
      username: author,
      email: displayEmail,
      user_id: myId ?? undefined,
      message: text,
      created_at: new Date().toISOString(),
    };

    setItems((prev) => [...prev, optimistic]);
    setInput("");

    try {
      const resp = await api.post<ChatItem>("/api/chat/send", {
        username: optimistic.username,
        email: optimistic.email,
        message: optimistic.message,
      });
      const saved = { ...resp.data, email: (resp.data.email ?? "").toLowerCase() };
      setItems((prev) => prev.map((m) => (m.id === tempId ? saved : m)));
    } catch {
      setItems((prev) => prev.filter((m) => m.id !== tempId));
      return;
    }

    if (status === "open") sendMessage(text, { username: author, email: displayEmail });
  };

  const handleTypingChange = (value: string) => {
    setInput(value);
    if (status === "open") {
      const who = displayName || displayEmail || "User";
      sendTyping(who, true);
      if (typingTimer.current) window.clearTimeout(typingTimer.current);
      typingTimer.current = window.setTimeout(() => sendTyping(who, false), 1200);
    }
  };

  const disabled = status !== "open";

  return (
    <div className="flex flex-col h-full max-h-[calc(100vh-6rem)] rounded-2xl border border-neutral-200 bg-white text-black shadow-sm p-4">
      <header className="mb-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <h1 className="text-xl font-semibold">WildTrackAI Chat</h1>
          <span className="text-xs text-neutral-600">
            ({(displayName || "User")}{displayEmail ? ` • ${displayEmail}` : ""})
          </span>
        </div>
        <div className="flex items-center gap-2">
          <StatusPill status={status} />
          {status !== "open" ? (
            <Button size="sm" variant="outline" onClick={reconnect}>Reconnect</Button>
          ) : (
            <Button size="sm" variant="outline" onClick={disconnect}>Disconnect</Button>
          )}
        </div>
      </header>

      {/* White message viewport, black text */}
      <div
        ref={listRef}
        className="flex-1 overflow-y-auto rounded-xl border border-neutral-200 bg-white text-black p-4 space-y-2"
        role="log"
        aria-live="polite"
        aria-relevant="additions"
      >
        {loading && <div className="text-center text-sm text-neutral-500">Loading messages…</div>}
        {!loading && items.length === 0 && (
          <div className="text-center text-sm text-neutral-500">
            {status === "open" ? "Connected — say hello!" : "Waiting for connection..."}
          </div>
        )}
        {!loading &&
          items.map((m) => (
            <MessageBubble key={m.id} meId={myId} meEmail={myEmail} msg={m} />
          ))}
      </div>

      <form onSubmit={handleSend} className="mt-3 flex gap-2">
        <Input
          value={input}
          onChange={(e) => handleTypingChange(e.target.value)}
          placeholder={status === "open" ? "Type a message..." : "Connecting..."}
          className="flex-1"
          disabled={!enabled || disabled}
          aria-disabled={!enabled || disabled}
        />
        <Button type="submit" disabled={!input.trim()}>
          Send
        </Button>
      </form>
    </div>
  );
}

function StatusPill({ status }: { status: "idle" | "connecting" | "open" | "closed" | "error" }) {
  const color =
    status === "open"
      ? "bg-emerald-100 text-emerald-700"
      : status === "connecting"
      ? "bg-amber-100 text-amber-700"
      : "bg-red-100 text-red-700";
  const base = status === "open" ? "" : "bg-neutral-100 text-neutral-600";
  const label = status === "open" ? "Live" : status.charAt(0).toUpperCase() + status.slice(1);
  return <span className={`text-xs px-2 py-1 rounded-full ${color || base}`}>{label}</span>;
}

function MessageBubble({ meId, meEmail, msg }: { meId: number | null; meEmail: string; msg: ChatItem }) {
  const isSelf =
    (typeof msg.user_id === "number" && meId !== null && msg.user_id === meId) ||
    (!!meEmail && !!msg.email && msg.email.toLowerCase() === meEmail.toLowerCase());

  const time = msg.created_at
    ? new Date(msg.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
    : "";

  return (
    <div className={`flex ${isSelf ? "justify-end" : "justify-start"}`}>
      <div
        className={[
          "max-w-[75%] rounded-2xl px-3 py-2 text-sm shadow-sm",
          isSelf
            ? "bg-blue-600 text-white rounded-br-sm"
            : "bg-neutral-100 text-black rounded-bl-sm",
        ].join(" ")}
      >
        {!isSelf && (
          <div className="text-[10px] text-neutral-600 mb-0.5">
            {msg.username || msg.email || "user"}
          </div>
        )}
        <div>{msg.message}</div>
        <div className={`mt-1 text-[10px] ${isSelf ? "text-blue-100" : "text-neutral-600"}`}>{time}</div>
      </div>
    </div>
  );
}
