"use client";

import { useState } from "react";
import { DocumentData } from "@/lib/types";

const TEMPLATE_LABELS: Record<string, string> = {
  soap_note: "Nota SOAP",
  prescription: "Prescrição",
  referral: "Encaminhamento",
};

interface DocumentCardProps {
  document: DocumentData;
  onSave: (docId: string, content: string) => Promise<void>;
}

export function DocumentCard({ document, onSave }: DocumentCardProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [content, setContent] = useState(document.content);
  const [isSaving, setIsSaving] = useState(false);

  const handleSave = async () => {
    setIsSaving(true);
    try {
      await onSave(document.id, content);
      setIsEditing(false);
    } finally {
      setIsSaving(false);
    }
  };

  const handleCancel = () => {
    setContent(document.content);
    setIsEditing(false);
  };

  return (
    <div className="rounded-lg border border-gray-200 bg-white overflow-hidden">
      <div className="flex items-center justify-between border-b border-gray-100 px-4 py-3">
        <div className="flex items-center gap-2">
          <span className="rounded bg-gray-100 px-2 py-0.5 text-xs font-medium text-gray-600">
            {TEMPLATE_LABELS[document.template_identifier] ||
              document.template_identifier}
          </span>
          <span className="text-xs text-gray-400">
            {new Date(document.created_at).toLocaleString("pt-BR")}
          </span>
        </div>
        <div className="flex gap-2">
          {isEditing ? (
            <>
              <button
                onClick={handleCancel}
                className="rounded px-3 py-1 text-sm text-gray-600 hover:bg-gray-100"
              >
                Cancelar
              </button>
              <button
                onClick={handleSave}
                disabled={isSaving}
                className="rounded bg-blue-600 px-3 py-1 text-sm text-white hover:bg-blue-700 disabled:opacity-50"
              >
                {isSaving ? "Salvando..." : "Salvar"}
              </button>
            </>
          ) : (
            <button
              onClick={() => setIsEditing(true)}
              className="rounded px-3 py-1 text-sm text-blue-600 hover:bg-blue-50"
            >
              Editar
            </button>
          )}
        </div>
      </div>
      <div className="p-4">
        {isEditing ? (
          <textarea
            value={content}
            onChange={(e) => setContent(e.target.value)}
            className="w-full min-h-[200px] rounded border border-gray-300 p-3 text-sm font-mono focus:border-blue-400 focus:outline-none focus:ring-1 focus:ring-blue-400"
          />
        ) : (
          <div className="prose prose-sm max-w-none whitespace-pre-wrap text-gray-700">
            {document.content}
          </div>
        )}
      </div>
    </div>
  );
}
