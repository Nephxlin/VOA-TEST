"use client";

import { useCallback, useRef, useState } from "react";
import { DocumentData } from "@/lib/types";

interface UseSSEOptions {
  onDone?: (document: DocumentData) => void;
}

export function useSSE({ onDone }: UseSSEOptions = {}) {
  const [isStreaming, setIsStreaming] = useState(false);
  const [streamedText, setStreamedText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const trigger = useCallback(
    async (url: string, templateIdentifier: string) => {
      setIsStreaming(true);
      setStreamedText("");
      setError(null);

      const controller = new AbortController();
      abortRef.current = controller;

      try {
        const res = await fetch(url, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ template_identifier: templateIdentifier }),
          signal: controller.signal,
        });

        if (!res.ok) {
          throw new Error(`HTTP ${res.status}`);
        }

        const reader = res.body?.getReader();
        if (!reader) throw new Error("No response body");

        const decoder = new TextDecoder();
        let buffer = "";

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          buffer += decoder.decode(value, { stream: true });
          const events = buffer.split("\n\n");
          buffer = events.pop() || "";

          for (const event of events) {
            const lines = event.trim().split("\n");
            let eventType = "";
            let data = "";

            for (const line of lines) {
              if (line.startsWith("event: ")) {
                eventType = line.slice(7);
              } else if (line.startsWith("data: ")) {
                data = line.slice(6);
              }
            }

            if (eventType === "chunk" && data) {
              const text = JSON.parse(data);
              setStreamedText((prev) => prev + text);
            } else if (eventType === "done" && data) {
              const doc: DocumentData = JSON.parse(data);
              onDone?.(doc);
            } else if (eventType === "error" && data) {
              setError(JSON.parse(data));
            }
          }
        }
      } catch (err) {
        if ((err as Error).name !== "AbortError") {
          setError((err as Error).message);
        }
      } finally {
        setIsStreaming(false);
        abortRef.current = null;
      }
    },
    [onDone]
  );

  const cancel = useCallback(() => {
    abortRef.current?.abort();
  }, []);

  return { trigger, cancel, isStreaming, streamedText, error };
}
