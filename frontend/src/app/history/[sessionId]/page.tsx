"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { getSession } from "@/lib/api";
import { SessionDetail } from "@/lib/types";

export default function SessionDetailPage() {
  const params = useParams<{ sessionId: string }>();
  const [session, setSession] = useState<SessionDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!params.sessionId) return;
    getSession(params.sessionId)
      .then(setSession)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [params.sessionId]);

  if (loading) return <p className="text-gray-400">Carregando...</p>;
  if (error) {
    return (
      <div className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</div>
    );
  }
  if (!session) return <p className="text-gray-400">Sessão não encontrada.</p>;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Detalhes da Sessão</h1>
          <p className="mt-1 text-sm text-gray-500">
            {session.session_id}
          </p>
        </div>
        <div className="flex gap-3">
          <Link
            href={`/ehrs/new?session_id=${session.session_id}`}
            className="rounded bg-blue-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-blue-700"
          >
            Criar Prontuário
          </Link>
          <Link
            href="/history"
            className="text-sm text-blue-600 hover:text-blue-800 flex items-center"
          >
            Voltar ao histórico
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4 rounded-lg border border-gray-200 bg-white p-4 sm:grid-cols-4">
        <div>
          <p className="text-xs text-gray-500">Status</p>
          <p className="font-medium">
            {session.status === "completed" ? "Concluída" : "Em andamento"}
          </p>
        </div>
        <div>
          <p className="text-xs text-gray-500">Chunks</p>
          <p className="font-medium">{session.chunk_count}</p>
        </div>
        <div>
          <p className="text-xs text-gray-500">Duração</p>
          <p className="font-medium">
            {session.duration_seconds
              ? `${Math.round(session.duration_seconds)}s`
              : "-"}
          </p>
        </div>
        <div>
          <p className="text-xs text-gray-500">Início</p>
          <p className="font-medium text-sm">
            {new Date(session.started_at).toLocaleString("pt-BR")}
          </p>
        </div>
      </div>

      <div>
        <h2 className="mb-2 text-lg font-semibold text-gray-800">
          Transcrição Completa
        </h2>
        <div className="rounded-lg border border-gray-200 bg-white p-4">
          <p className="whitespace-pre-wrap text-gray-700">
            {session.full_transcription || "Sem transcrição disponível."}
          </p>
        </div>
      </div>

      {session.chunks.length > 0 && (
        <div>
          <h2 className="mb-2 text-lg font-semibold text-gray-800">
            Chunks Individuais
          </h2>
          <div className="space-y-2">
            {session.chunks.map((chunk) => (
              <div
                key={chunk.chunk_order}
                className="rounded border border-gray-100 bg-white p-3"
              >
                <div className="flex items-center justify-between text-xs text-gray-400 mb-1">
                  <span>Chunk #{chunk.chunk_order}</span>
                  <span>
                    {new Date(chunk.received_at).toLocaleTimeString("pt-BR")}
                  </span>
                </div>
                <p className="text-sm text-gray-700">{chunk.transcribed_text}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
