"use client";

import { useEffect, useRef } from "react";
import { TranscriptionMessage } from "@/lib/types";

interface TranscriptionAreaProps {
  transcriptions: TranscriptionMessage[];
}

function formatTime(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleTimeString("pt-BR", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

function formatElapsed(startIso: string, currentIso: string): string {
  const start = new Date(startIso).getTime();
  const current = new Date(currentIso).getTime();
  const diff = Math.max(0, Math.floor((current - start) / 1000));
  const m = Math.floor(diff / 60);
  const s = diff % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export function TranscriptionArea({ transcriptions }: TranscriptionAreaProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (containerRef.current) {
      containerRef.current.scrollTop = containerRef.current.scrollHeight;
    }
  }, [transcriptions]);

  if (transcriptions.length === 0) {
    return (
      <div className="flex h-64 items-center justify-center rounded-lg border-2 border-dashed border-gray-300 bg-gray-50 text-gray-400">
        A transcrição aparecerá aqui em tempo real...
      </div>
    );
  }

  const chunks = transcriptions.filter((m) => !m.is_final && m.chunk_text);
  const finalMessage = transcriptions.find((m) => m.is_final);
  const firstTimestamp = chunks[0]?.timestamp;
  const isStreaming = !finalMessage && chunks.length > 0;

  return (
    <div
      ref={containerRef}
      className="min-h-[16rem] max-h-[32rem] overflow-y-auto rounded-lg border border-gray-200 bg-white shadow-inner"
    >
      {/* Header */}
      <div className="sticky top-0 z-10 flex items-center justify-between border-b border-gray-100 bg-gray-50/95 px-5 py-3 backdrop-blur-sm">
        <div className="flex items-center gap-2">
          {isStreaming ? (
            <>
              <span className="relative flex h-2.5 w-2.5">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-red-400 opacity-75" />
                <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-red-500" />
              </span>
              <span className="text-sm font-medium text-red-600">Gravando</span>
            </>
          ) : finalMessage ? (
            <>
              <span className="inline-block h-2.5 w-2.5 rounded-full bg-green-500" />
              <span className="text-sm font-semibold text-green-700">
                Transcrição Completa
              </span>
            </>
          ) : null}
        </div>
        <span className="text-xs text-gray-400">
          {chunks.length} {chunks.length === 1 ? "segmento" : "segmentos"}
        </span>
      </div>

      {/* Timeline */}
      <div className="relative px-5 py-4">
        {/* Vertical line */}
        <div className="absolute left-[2.15rem] top-4 bottom-4 w-px bg-gray-200" />

        <ol className="space-y-1">
          {chunks.map((msg, i) => {
            const elapsed = firstTimestamp
              ? formatElapsed(firstTimestamp, msg.timestamp)
              : "00:00";
            const isLatest = i === chunks.length - 1 && isStreaming;

            return (
              <li key={msg.chunk_order} className="relative flex gap-3">
                {/* Time + dot */}
                <div className="flex w-14 shrink-0 items-start justify-end pt-1">
                  <span className="text-[11px] font-mono tabular-nums text-gray-400">
                    {elapsed}
                  </span>
                </div>
                <div className="relative flex items-start pt-1.5">
                  <span
                    className={`relative z-10 inline-block h-2 w-2 rounded-full ${
                      isLatest
                        ? "bg-red-500 ring-2 ring-red-200"
                        : finalMessage
                          ? "bg-green-400"
                          : "bg-blue-400"
                    }`}
                  />
                </div>
                {/* Text */}
                <div className="min-w-0 flex-1 pb-3">
                  <p
                    className={`text-[15px] leading-relaxed ${
                      isLatest ? "text-gray-900" : "text-gray-700"
                    }`}
                  >
                    {msg.chunk_text}
                    {isLatest && (
                      <span className="inline-block w-[2px] h-[1.1em] bg-gray-800 ml-0.5 align-text-bottom animate-pulse" />
                    )}
                  </p>
                </div>
              </li>
            );
          })}
        </ol>
      </div>

      {/* Footer with full text on completion */}
      {finalMessage && (
        <div className="border-t border-gray-100 px-5 py-4">
          <details className="group">
            <summary className="cursor-pointer text-xs font-medium text-gray-500 hover:text-gray-700">
              Ver transcrição completa
            </summary>
            <p className="mt-3 text-sm leading-relaxed text-gray-700 whitespace-pre-wrap">
              {finalMessage.text}
            </p>
          </details>
        </div>
      )}
    </div>
  );
}
