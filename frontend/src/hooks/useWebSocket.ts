"use client";

import { useCallback, useRef, useState } from "react";
import { getWebSocketUrl } from "@/lib/api";
import { TranscriptionMessage } from "@/lib/types";

type WSStatus = "idle" | "connecting" | "connected" | "disconnected";

const MAX_RECONNECT_ATTEMPTS = 5;
const BASE_RECONNECT_DELAY = 1000;

export function useWebSocket() {
  const [status, setStatus] = useState<WSStatus>("idle");
  const [transcriptions, setTranscriptions] = useState<TranscriptionMessage[]>([]);
  const [error, setError] = useState<string | null>(null);

  const wsRef = useRef<WebSocket | null>(null);
  const reconnectAttemptsRef = useRef(0);
  const reconnectTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const sessionIdRef = useRef<string | null>(null);

  const clearReconnectTimeout = useCallback(() => {
    if (reconnectTimeoutRef.current) {
      clearTimeout(reconnectTimeoutRef.current);
      reconnectTimeoutRef.current = null;
    }
  }, []);

  const connect = useCallback((sessionId: string) => {
    sessionIdRef.current = sessionId;
    setError(null);
    setTranscriptions([]);
    setStatus("connecting");

    const url = getWebSocketUrl(sessionId);
    const ws = new WebSocket(url);
    wsRef.current = ws;

    ws.onopen = () => {
      setStatus("connected");
      reconnectAttemptsRef.current = 0;
    };

    ws.onmessage = (event) => {
      try {
        const data: TranscriptionMessage = JSON.parse(event.data);
        setTranscriptions((prev) => [...prev, data]);
      } catch {
        console.error("Failed to parse WebSocket message");
      }
    };

    ws.onclose = (event) => {
      wsRef.current = null;
      if (event.code === 1000) {
        // Normal close
        setStatus("disconnected");
        return;
      }
      // Unexpected close — attempt reconnect
      setStatus("disconnected");
      if (
        sessionIdRef.current &&
        reconnectAttemptsRef.current < MAX_RECONNECT_ATTEMPTS
      ) {
        const delay =
          BASE_RECONNECT_DELAY * Math.pow(2, reconnectAttemptsRef.current);
        reconnectAttemptsRef.current += 1;
        reconnectTimeoutRef.current = setTimeout(() => {
          if (sessionIdRef.current) {
            connect(sessionIdRef.current);
          }
        }, Math.min(delay, 10000));
      } else {
        setError("Connection lost. Please try again.");
      }
    };

    ws.onerror = () => {
      setError("WebSocket connection error");
    };
  }, []);

  const sendAudioChunk = useCallback((data: Blob) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(data);
    }
  }, []);

  const stop = useCallback(() => {
    clearReconnectTimeout();
    sessionIdRef.current = null;
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ action: "stop" }));
    }
  }, [clearReconnectTimeout]);

  const disconnect = useCallback(() => {
    clearReconnectTimeout();
    sessionIdRef.current = null;
    if (wsRef.current) {
      wsRef.current.close(1000);
      wsRef.current = null;
    }
    setStatus("idle");
  }, [clearReconnectTimeout]);

  return {
    status,
    transcriptions,
    error,
    connect,
    sendAudioChunk,
    stop,
    disconnect,
  };
}
