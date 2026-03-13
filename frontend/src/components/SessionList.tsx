"use client";

import Link from "next/link";
import { SessionSummary } from "@/lib/types";

interface SessionListProps {
  sessions: SessionSummary[];
}

export function SessionList({ sessions }: SessionListProps) {
  if (sessions.length === 0) {
    return (
      <p className="text-center text-gray-400 py-8">
        Nenhuma sessão encontrada.
      </p>
    );
  }

  return (
    <div className="space-y-3">
      {sessions.map((session) => (
        <Link
          key={session.session_id}
          href={`/history/${session.session_id}`}
          className="block rounded-lg border border-gray-200 p-4 hover:border-blue-400 hover:shadow-sm transition-all"
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium text-gray-800">
                Sessão {session.session_id.slice(0, 8)}...
              </p>
              <p className="text-sm text-gray-500">
                {new Date(session.started_at).toLocaleString("pt-BR")}
              </p>
            </div>
            <div className="flex items-center gap-3">
              <span className="text-sm text-gray-500">
                {session.chunk_count} chunks
              </span>
              <span
                className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                  session.status === "completed"
                    ? "bg-green-100 text-green-700"
                    : "bg-yellow-100 text-yellow-700"
                }`}
              >
                {session.status === "completed" ? "Concluída" : "Em andamento"}
              </span>
            </div>
          </div>
        </Link>
      ))}
    </div>
  );
}
