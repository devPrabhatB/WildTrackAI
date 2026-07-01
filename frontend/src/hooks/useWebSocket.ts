// src/hooks/useWebSocket.ts
import { useEffect, useMemo, useRef, useState, useCallback } from "react";

type ChatMessage = {
  type: "message" | "user_joined" | "user_left" | "typing" | string;
  id?: number;
  user_id?: number;
  username?: string;
  email?: string;
  message?: string;
  created_at?: string;
  is_typing?: boolean;

  // detection-specific fields (backend will send these)
  animal_name?: string;
  animal_id?: string;
  confidence_score?: number;
  source?: string;
};

type WSStatus = "idle" | "connecting" | "open" | "closed" | "error";

const computeWsUrl = (token: string, room: string) => {
  const baseHttp = (import.meta as any).env?.VITE_API_URL || "http://127.0.0.1:8000";
  const isSecure = baseHttp.startsWith("https://");
  const baseWs = baseHttp.replace(/^http/i, isSecure ? "wss" : "ws");
  const path = room.startsWith("/") ? room : `/${room}`;
  return `${baseWs}${path}${path.includes("?") ? "&" : "?"}token=${encodeURIComponent(token)}`;
};

const backoffDelay = (attempt: number) => {
  const base = 1000;
  const max = 30000;
  const jitter = Math.random() * 300;
  return Math.min(base * 2 ** attempt, max) + jitter;
};

export function useWebSocket(
  token: string | null,
  opts?: {
    room?: string;
    enabled?: boolean;
    heartbeatMs?: number;
    maxBuffer?: number;
    debug?: boolean;
  }
) {
  const room = opts?.room ?? "/ws/chat/";
  const enabled = opts?.enabled ?? true;
  const heartbeatMs = opts?.heartbeatMs ?? 15000;
  const maxBuffer = opts?.maxBuffer ?? 500;
  const debug = opts?.debug ?? false;

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [status, setStatus] = useState<WSStatus>("idle");

  const wsRef = useRef<WebSocket | null>(null);
  const retriesRef = useRef(0);
  const hbTimerRef = useRef<number | null>(null);

  const url = useMemo(() => {
    if (!token || !enabled) return null;
    const u = computeWsUrl(token, room);
    if (debug) console.log("[ws] url:", u);
    return u;
  }, [token, room, enabled, debug]);

  const closeSocket = useCallback(() => {
    const ws = wsRef.current;
    wsRef.current = null;
    if (ws && (ws.readyState === WebSocket.CONNECTING || ws.readyState === WebSocket.OPEN)) {
      try {
        ws.close();
      } catch {}
    }
    if (hbTimerRef.current) {
      window.clearInterval(hbTimerRef.current);
      hbTimerRef.current = null;
    }
  }, []);

  const startHeartbeat = useCallback(() => {
    if (hbTimerRef.current) return;
    hbTimerRef.current = window.setInterval(() => {
      const ws = wsRef.current;
      if (ws && ws.readyState === WebSocket.OPEN) {
        try {
          ws.send(JSON.stringify({ type: "ping", ts: Date.now() }));
        } catch {}
      }
    }, heartbeatMs) as unknown as number;
  }, [heartbeatMs]);

  const connect = useCallback(() => {
    if (!url) {
      setStatus("idle");
      return;
    }

    setStatus("connecting");
    const ws = new WebSocket(url);
    wsRef.current = ws;

    ws.onopen = () => {
      retriesRef.current = 0;
      setStatus("open");
      startHeartbeat();
      if (debug) console.log("[ws] open");
    };

    ws.onmessage = (evt) => {
      if (debug) console.log("[ws] frame:", evt.data);
      try {
        const data = JSON.parse(evt.data) as ChatMessage | Record<string, any>;
        const typed: ChatMessage = { type: (data as any).type ?? "message", ...(data as any) };
        setMessages((prev) => {
          const next = [...prev, typed];
          if (next.length > maxBuffer) next.splice(0, next.length - maxBuffer);
          return next;
        });
      } catch {
        if (debug) console.warn("[ws] ignored non-JSON frame");
      }
    };

    ws.onerror = () => {
      setStatus("error");
      if (debug) console.warn("[ws] error");
    };

    ws.onclose = () => {
      setStatus("closed");
      if (hbTimerRef.current) {
        window.clearInterval(hbTimerRef.current);
        hbTimerRef.current = null;
      }
      const delay = backoffDelay(retriesRef.current++);
      if (debug) console.log("[ws] closed, retry in", Math.round(delay), "ms");
      window.setTimeout(() => {
        if (wsRef.current === ws) connect();
      }, delay);
    };
  }, [url, maxBuffer, startHeartbeat, debug]);

  useEffect(() => {
    connect();
    return () => {
      closeSocket();
    };
  }, [connect, closeSocket]);

  const sendFrame = useCallback((payload: Record<string, any>) => {
    const ws = wsRef.current;
    if (ws && ws.readyState === WebSocket.OPEN) {
      try {
        ws.send(JSON.stringify(payload));
        return true;
      } catch {
        return false;
      }
    }
    return false;
  }, []);

  const sendMessage = useCallback(
    (message: string, extra?: { username?: string; email?: string }) => {
      const trimmed = message.trim();
      if (!trimmed) return false;
      return sendFrame({ type: "message", message: trimmed, ...extra });
    },
    [sendFrame]
  );

  const sendTyping = useCallback(
    (username: string, is_typing: boolean) => sendFrame({ type: "typing", username, is_typing }),
    [sendFrame]
  );

  const disconnect = useCallback(() => {
    closeSocket();
    setStatus("closed");
  }, [closeSocket]);

  const reconnect = useCallback(() => {
    closeSocket();
    retriesRef.current = 0;
    connect();
  }, [closeSocket, connect]);

  return { messages, status, sendMessage, sendTyping, disconnect, reconnect };
}
