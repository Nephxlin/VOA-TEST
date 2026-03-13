"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { DocumentCard } from "@/components/DocumentCard";
import { GenerateDocumentPanel } from "@/components/GenerateDocumentPanel";
import { getEHR, updateDocument } from "@/lib/api";
import { DocumentData, EHRDetail } from "@/lib/types";

export default function EHRDetailPage() {
  const params = useParams();
  const ehrId = params.id as string;

  const [ehr, setEHR] = useState<EHRDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchEHR = useCallback(() => {
    setLoading(true);
    getEHR(ehrId)
      .then(setEHR)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [ehrId]);

  useEffect(() => {
    fetchEHR();
  }, [fetchEHR]);

  const handleDocumentGenerated = (doc: DocumentData) => {
    setEHR((prev) =>
      prev ? { ...prev, documents: [...prev.documents, doc] } : prev
    );
  };

  const handleSaveDocument = async (docId: string, content: string) => {
    await updateDocument(ehrId, docId, content);
    setEHR((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        documents: prev.documents.map((d) =>
          d.id === docId ? { ...d, content } : d
        ),
      };
    });
  };

  if (loading) {
    return <p className="text-center text-gray-400 py-8">Carregando...</p>;
  }

  if (error || !ehr) {
    return (
      <p className="text-center text-red-500 py-8">
        Erro: {error || "Prontuário não encontrado"}
      </p>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <Link
            href="/ehrs"
            className="text-sm text-blue-600 hover:text-blue-800"
          >
            &larr; Voltar aos prontuários
          </Link>
          <h1 className="mt-1 text-2xl font-bold text-gray-800">
            {ehr.patient_name}
          </h1>
        </div>
        <span
          className={`rounded-full px-3 py-1 text-xs font-medium ${
            ehr.consultation_type === "presencial"
              ? "bg-blue-100 text-blue-700"
              : "bg-purple-100 text-purple-700"
          }`}
        >
          {ehr.consultation_type === "presencial"
            ? "Presencial"
            : "Telemedicina"}
        </span>
      </div>

      {/* EHR Info */}
      <div className="rounded-lg border border-gray-200 bg-white p-4">
        <div className="grid grid-cols-2 gap-4 text-sm">
          <div>
            <span className="text-gray-500">Criado em:</span>
            <span className="ml-2 text-gray-800">
              {new Date(ehr.created_at).toLocaleString("pt-BR")}
            </span>
          </div>
          <div>
            <span className="text-gray-500">Atualizado em:</span>
            <span className="ml-2 text-gray-800">
              {new Date(ehr.updated_at).toLocaleString("pt-BR")}
            </span>
          </div>
          {ehr.session_id && (
            <div className="col-span-2">
              <span className="text-gray-500">Sessão vinculada:</span>
              <Link
                href={`/history/${ehr.session_id}`}
                className="ml-2 text-blue-600 hover:text-blue-800"
              >
                {ehr.session_id.slice(0, 8)}...
              </Link>
            </div>
          )}
        </div>

        {ehr.extra && Object.keys(ehr.extra).length > 0 && (
          <div className="mt-3 border-t border-gray-100 pt-3">
            <p className="mb-1 text-sm text-gray-500">Metadados:</p>
            <pre className="rounded bg-gray-50 p-2 text-xs text-gray-600">
              {JSON.stringify(ehr.extra, null, 2)}
            </pre>
          </div>
        )}
      </div>

      {/* Transcription */}
      <div className="rounded-lg border border-gray-200 bg-white p-4">
        <h2 className="mb-2 font-medium text-gray-800">Transcrição</h2>
        {ehr.transcription ? (
          <div className="max-h-64 overflow-y-auto rounded bg-gray-50 p-3 text-sm text-gray-700 whitespace-pre-wrap">
            {ehr.transcription}
          </div>
        ) : (
          <p className="text-sm text-gray-400 italic">
            Nenhuma transcrição disponível.
          </p>
        )}
      </div>

      {/* Generate Document */}
      <GenerateDocumentPanel
        ehrId={ehrId}
        onDocumentGenerated={handleDocumentGenerated}
      />

      {/* Documents */}
      {ehr.documents.length > 0 && (
        <div>
          <h2 className="mb-3 font-medium text-gray-800">
            Documentos ({ehr.documents.length})
          </h2>
          <div className="space-y-4">
            {ehr.documents.map((doc) => (
              <DocumentCard
                key={doc.id}
                document={doc}
                onSave={handleSaveDocument}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
