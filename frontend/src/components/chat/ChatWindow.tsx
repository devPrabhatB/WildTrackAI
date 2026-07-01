// // src/components/chat/ChatWindow.tsx
// import { useEffect, useMemo, useRef, useState } from "react";
// import { useWebSocket } from "@/hooks/useWebSocket";
// import type { ChatItem, ChatListResponse } from "@/types/chat";
// import { fetchMessages, sendMessage } from "@/lib/chatApi";
// import { Loader2, Send, Wifi, WifiOff, User as UserIcon, AlertCircle, Check, CheckCheck } from "lucide-react";

// const WS_URL = "ws://localhost:8000/ws/chat/global/"; // replace with your room path
// const CURRENT_USER = { username: "ranger_1", email: "ranger1@example.com" }; // hydrate from auth
// const DATE_FMT: Intl.DateTimeFormatOptions = { hour: "2-digit", minute: "2-digit" };

// export default function ChatWindow() {
//   const [messages, setMessages] = useState<ChatItem[]>([]);
//   const [input, setInput] = useState("");
//   const [typingUsers, setTypingUsers] = useState<Record<string, number>>({});
//   const [loading, setLoading] = useState(true);
//   const [error, setError] = useState<string | null>(null);
//   const listRef = useRef<HTMLDivElement>(null);
//   const typingTimeoutRef = useRef<number | null>(null);

//   const { send, ready, connecting } = useWebSocket(WS_URL, {
//     onMessage: (evt) => {
//       if (evt.type === "chat_message") {
//         // Normalize to ChatItem
//         const item: ChatItem = {
//           id: evt.id ?? Date.now(),
//           username: evt.username ?? evt.sender ?? "unknown",
//           email: evt.email ?? "",
//           message: evt.message,
//           created_at: evt.created_at ?? new Date().toISOString(),
//         };
//         setMessages((prev) => [...prev, item]);
//       } else if (evt.type === "typing") {
//         setTypingUsers((prev) => ({
//           ...prev,
//           [evt.username]: evt.is_typing ? Date.now() : 0,
//         }));
//       } else if (evt.type === "user_join" || evt.type === "user_leave") {
//         // Optional system messages; can be surfaced as toasts
//       }
//     },
//   });

//   // Initial fetch
//   useEffect(() => {
//     const ac = new AbortController();
//     setLoading(true);
//     fetchMessages(ac.signal)
//       .then((data: ChatListResponse) => {
//         setMessages(data.results);
//         setError(null);
//       })
//       .catch(() => setError("Unable to load messages"))
//       .finally(() => setLoading(false));
//     return () => ac.abort();
//   }, []);

//   // Auto-scroll to bottom on new message
//   useEffect(() => {
//     listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: "smooth" });
//   }, [messages.length]);

//   // Clear stale typing indicators
//   useEffect(() => {
//     const id = window.setInterval(() => {
//       const now = Date.now();
//       setTypingUsers((prev) => {
//         const next: Record<string, number> = {};
//         Object.entries(prev).forEach(([u, t]) => {
//           if (t && now - t < 3000) next[u] = t;
//         });
//         return next;
//       });
//     }, 1000);
//     return () => window.clearInterval(id);
//   }, []);

//   const peersTyping = useMemo(
//     () => Object.keys(typingUsers).filter((u) => u !== CURRENT_USER.username && typingUsers[u]),
//     [typingUsers]
//   );

//   const handleSend = async () => {
//     const text = input.trim();
//     if (!text) return;

//     // Optimistic append
//     const optimistic: ChatItem = {
//       id: Date.now(),
//       username: CURRENT_USER.username,
//       email: CURRENT_USER.email,
//       message: text,
//       created_at: new Date().toISOString(),
//     };
//     setMessages((m) => [...m, optimistic]);
//     setInput("");

//     // Send via REST for persistence
//     try {
//       const saved = await sendMessage({
//         username: optimistic.username,
//         email: optimistic.email,
//         message: optimistic.message,
//       });
//       // Replace optimistic if IDs differ
//       setMessages((m) =>
//         m.map((it) => (it.id === optimistic.id ? { ...saved } : it))
//       );
//     } catch {
//       setError("Failed to send");
//     }

//     // Broadcast via WS if available
//     send({
//       type: "chat_message",
//       username: optimistic.username,
//       email: optimistic.email,
//       message: optimistic.message,
//     });
//   };

//   const handleTyping = (value: string) => {
//     setInput(value);
//     if (typingTimeoutRef.current) window.clearTimeout(typingTimeoutRef.current);
//     send({ type: "typing", username: CURRENT_USER.username, is_typing: true });
//     typingTimeoutRef.current = window.setTimeout(() => {
//       send({ type: "typing", username: CURRENT_USER.username, is_typing: false });
//     }, 1200);
//   };

//   return (
//     <div className="mx-auto w-full max-w-3xl h-[80vh] flex flex-col rounded-2xl border border-neutral-200 bg-white dark:bg-neutral-900 shadow-sm">
//       <Header ready={ready} connecting={connecting} />
//       <div ref={listRef} className="flex-1 overflow-y-auto px-4 py-3 space-y-2">
//         {loading && <SkeletonList />}
//         {!loading && messages.map((m) => (
//           <Bubble key={m.id} item={m} isSelf={m.username === CURRENT_USER.username} />
//         ))}
//         {peersTyping.length > 0 && (
//           <div className="text-xs text-neutral-500 px-2 py-1">
//             {peersTyping.join(", ")} typing…
//           </div>
//         )}
//         {error && (
//           <div className="flex items-center gap-2 text-red-600 text-sm px-2 py-1">
//             <AlertCircle className="size-4" /> {error}
//           </div>
//         )}
//       </div>
//       <Composer
//         value={input}
//         onChange={handleTyping}
//         onSend={handleSend}
//         disabled={false}
//       />
//     </div>
//   );
// }

// function Header({ ready, connecting }: { ready: boolean; connecting: boolean }) {
//   return (
//     <div className="h-12 px-4 border-b border-neutral-200 flex items-center justify-between">
//       <div className="flex items-center gap-2">
//         <UserIcon className="size-5 text-neutral-500" />
//         <div className="font-medium">Ranger Chat</div>
//       </div>
//       <div className="flex items-center gap-2 text-xs">
//         {connecting ? (
//           <span className="inline-flex items-center gap-1 text-amber-600">
//             <Loader2 className="size-4 animate-spin" /> Connecting
//           </span>
//         ) : ready ? (
//           <span className="inline-flex items-center gap-1 text-emerald-600">
//             <Wifi className="size-4" /> Live
//           </span>
//         ) : (
//           <span className="inline-flex items-center gap-1 text-neutral-500">
//             <WifiOff className="size-4" /> Offline
//           </span>
//         )}
//       </div>
//     </div>
//   );
// }

// function Bubble({ item, isSelf }: { item: ChatItem; isSelf: boolean }) {
//   const time = new Date(item.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
//   return (
//     <div className={`flex ${isSelf ? "justify-end" : "justify-start"}`}>
//       <div
//         className={[
//           "max-w-[75%] rounded-2xl px-3 py-2 text-sm shadow-sm",
//           isSelf
//             ? "bg-blue-600 text-white rounded-br-sm"
//             : "bg-neutral-100 dark:bg-neutral-800 text-neutral-900 dark:text-neutral-100 rounded-bl-sm",
//         ].join(" ")}
//       >
//         {!isSelf && (
//           <div className="text-[10px] text-neutral-500 mb-0.5">{item.username}</div>
//         )}
//         <div>{item.message}</div>
//         <div className={`mt-1 flex items-center gap-1 text-[10px] ${isSelf ? "text-blue-100" : "text-neutral-500"}`}>
//           <span>{time}</span>
//           {isSelf ? <CheckCheck className="size-3" /> : <Check className="size-3" />}
//         </div>
//       </div>
//     </div>
//   );
// }

// function Composer({
//   value,
//   onChange,
//   onSend,
//   disabled,
// }: {
//   value: string;
//   onChange: (v: string) => void;
//   onSend: () => void;
//   disabled?: boolean;
// }) {
//   return (
//     <div className="border-t border-neutral-200 p-2">
//       <div className="flex items-center gap-2">
//         <input
//           value={value}
//           onChange={(e) => onChange(e.target.value)}
//           onKeyDown={(e) => {
//             if (e.key === "Enter" && !e.shiftKey) {
//               e.preventDefault();
//               onSend();
//             }
//           }}
//           placeholder="Type a message…"
//           className="flex-1 rounded-xl border border-neutral-200 bg-white dark:bg-neutral-900 px-3 py-2 text-sm outline-none focus:ring-2 ring-blue-600"
//           disabled={disabled}
//         />
//         <button
//           onClick={onSend}
//           disabled={disabled || !value.trim()}
//           className="inline-flex items-center gap-1 rounded-xl bg-blue-600 text-white px-3 py-2 text-sm hover:bg-blue-700 disabled:opacity-50"
//           aria-label="Send"
//         >
//           <Send className="size-4" />
//           Send
//         </button>
//       </div>
//     </div>
//   );
// }

// function SkeletonList() {
//   return (
//     <div className="space-y-2">
//       <div className="w-2/3 h-9 bg-neutral-100 dark:bg-neutral-800 rounded-2xl" />
//       <div className="w-1/2 h-9 bg-neutral-100 dark:bg-neutral-800 rounded-2xl ml-auto" />
//       <div className="w-3/4 h-9 bg-neutral-100 dark:bg-neutral-800 rounded-2xl" />
//     </div>
//   );
// }
