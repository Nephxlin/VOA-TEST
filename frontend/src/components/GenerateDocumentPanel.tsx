"use client";

import { useCallback, useState } from "react";
import { useSSE } from "@/hooks/useSSE";
import { getGenerateDocumentUrl } from "@/lib/api";
import { DocumentData } from "@/lib/types";

const TEMPLATES = [
  { value: "soap_note", label: "Nota SOAP" },
  { value: "prescription", label: "Prescrição" },
  { value: "referral", label: "Encaminhamento" },
];

interface GenerateDocumentPanelProps {
  ehrId: string;
  onDocumentGenerated: (doc: DocumentData) => void;
}

export function GenerateDocumentPanel({
  ehrId,
  onDocumentGenerated,
}: GenerateDocumentPanelProps) {
  const [selectedTemplate, setSelectedTemplate] = useState("soap_note");

  const handleDone = useCallback(
    (doc: DocumentData) => {
      onDocumentGenerated(doc);
    },
    [onDocumentGenerated]
  );

  const { trigger, cancel, isStreaming, streamedText, error } = useSSE({
    onDone: handleDone,
  });

  const handleGenerate = () => {
    const url = getGenerateDocumentUrl(ehrId);
    trigger(url, selectedTemplate);
  };

  return (
    <div className="rounded-lg border border-gray-200 bg-white p-4">
      <h3 className="mb-3 font-medium text-gray-800">Gerar Documento</h3>

      <div className="flex items-end gap-3 mb-4">
        <div className="flex-1">
          <label className="mb-1 block text-sm text-gray-600">
            Tipo de documento
          </label>
          <select
            value={selectedTemplate}
            onChange={(e) => setSelectedTemplate(e.target.value)}
            disabled={isStreaming}
            className="w-full rounded border border-gray-300 px-3 py-2 text-sm focus:border-blue-400 focus:outline-none focus:ring-1 focus:ring-blue-400 disabled:opacity-50"
          >
            {TEMPLATES.map((t) => (
              <option key={t.value} value={t.value}>
                {t.label}
              </option>
            ))}
          </select>
        </div>
        {isStreaming ? (
          <button
            onClick={cancel}
            className="rounded bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700"
          >
            Cancelar
          </button>
        ) : (
          <button
            onClick={handleGenerate}
            className="rounded bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
          >
            Gerar Documento
          </button>
        )}
      </div>

      {error && (
        <div className="mb-3 rounded bg-red-50 p-3 text-sm text-red-700">
          Erro: {error}
        </div>
      )}

      {(isStreaming || streamedText) && (
        <div className="rounded border border-gray-200 bg-gray-50 p-4">
          <div className="flex items-center gap-2 mb-2">
            {isStreaming && (
              <span className="flex items-center gap-1.5 text-xs text-blue-600">
                <span className="h-2 w-2 animate-pulse rounded-full bg-blue-600" />
                Gerando...
              </span>
            )}
            {!isStreaming && streamedText && (
              <span className="text-xs text-green-600">Concluído</span>
            )}
          </div>
          <div className="whitespace-pre-wrap text-sm text-gray-700 font-mono">
            {streamedText}
            {isStreaming && (
              <span className="inline-block w-0.5 h-4 bg-blue-600 animate-pulse ml-0.5 align-text-bottom" />
            )}
          </div>
        </div>
      )}
    </div>
  );
}
