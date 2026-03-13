"use client";

import { useEffect, useState } from "react";
import { SessionList } from "@/components/SessionList";
import { getSessions } from "@/lib/api";
import { SessionSummary } from "@/lib/types";

export default function HistoryPage() {
  const [sessions, setSessions] = useState<SessionSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    getSessions()
      .then(setSessions)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-800">Histórico de Sessões</h1>
        <p className="mt-1 text-sm text-gray-500">
          Visualize transcrições de sessões anteriores
        </p>
      </div>

      {loading && <p className="text-gray-400">Carregando...</p>}
      {error && (
        <div className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</div>
      )}
      {!loading && !error && <SessionList sessions={sessions} />}
    </div>
  );
}
