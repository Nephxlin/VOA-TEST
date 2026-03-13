"use client";

import { useState } from "react";
import { MicrophoneSelector } from "@/components/MicrophoneSelector";
import { useMicrophoneList } from "@/hooks/useMicrophoneList";
import { createEHR } from "@/lib/api";

export default function HomePage() {
  const mic = useMicrophoneList();

  const [patientName, setPatientName] = useState("");
  const [consultationType, setConsultationType] = useState<"presencial" | "telemedicina">("presencial");
  const [extraJson, setExtraJson] = useState("");
  const [transcriptionText, setTranscriptionText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const validateForm = (): Record<string, unknown> | null | false => {
    if (!patientName.trim()) {
      setError("Nome do paciente é obrigatório.");
      return false;
    }
    let extra: Record<string, unknown> | null = null;
    if (extraJson.trim()) {
      try {
        extra = JSON.parse(extraJson);
      } catch {
        setError("Campo 'Extra' deve ser um JSON válido.");
        return false;
      }
    }
    return extra;
  };

  const handleStartConsultation = () => {
    if (validateForm() === false) return;

    const sessionId = crypto.randomUUID();

    // Store patient info for the room page
    sessionStorage.setItem(
      `room:${sessionId}`,
      JSON.stringify({
        patientName: patientName.trim(),
        consultationType,
        extraJson,
        micDeviceId: mic.selectedId,
      })
    );

    window.location.href = `/room/${sessionId}`;
  };

  const handleSubmitTelemedicina = async () => {
    const extra = validateForm();
    if (extra === false) return;

    if (!transcriptionText.trim()) {
      setError("A transcrição é obrigatória para telemedicina.");
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      const ehr = await createEHR({
        patient_name: patientName.trim(),
        consultation_type: consultationType,
        transcription: transcriptionText.trim(),
        extra: extra as Record<string, unknown> | null,
      });
      window.location.href = `/ehrs/${ehr.id}`;
    } catch (err) {
      setError((err as Error).message);
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-800">Nova Consulta</h1>
        <p className="mt-1 text-sm text-gray-500">
          Preencha os dados do paciente e{" "}
          {consultationType === "presencial"
            ? "inicie a gravação"
            : "insira a transcrição"}
        </p>
      </div>

      {error && (
        <div className="rounded bg-red-50 p-3 text-sm text-red-700">
          {error}
        </div>
      )}

      <div className="space-y-4 rounded-lg border border-gray-200 bg-white p-6">
        <div>
          <label className="mb-1 block text-sm font-medium text-gray-700">
            Nome do Paciente *
          </label>
          <input
            type="text"
            value={patientName}
            onChange={(e) => { setPatientName(e.target.value); setError(null); }}
            className="w-full rounded border border-gray-300 px-3 py-2 text-sm focus:border-blue-400 focus:outline-none focus:ring-1 focus:ring-blue-400"
            placeholder="Nome completo do paciente"
          />
        </div>

        <div>
          <label className="mb-1 block text-sm font-medium text-gray-700">
            Tipo de Consulta
          </label>
          <select
            value={consultationType}
            onChange={(e) => setConsultationType(e.target.value as "presencial" | "telemedicina")}
            className="w-full rounded border border-gray-300 px-3 py-2 text-sm focus:border-blue-400 focus:outline-none focus:ring-1 focus:ring-blue-400"
          >
            <option value="presencial">Presencial</option>
            <option value="telemedicina">Telemedicina</option>
          </select>
        </div>

        <div>
          <label className="mb-1 block text-sm font-medium text-gray-700">
            Extra (JSON)
          </label>
          <textarea
            value={extraJson}
            onChange={(e) => { setExtraJson(e.target.value); setError(null); }}
            rows={2}
            className="w-full rounded border border-gray-300 px-3 py-2 text-sm font-mono focus:border-blue-400 focus:outline-none focus:ring-1 focus:ring-blue-400"
            placeholder='{"alergias": ["dipirona"], "convenio": "SUS"}'
          />
          <p className="mt-1 text-xs text-gray-400">
            Metadados adicionais em formato JSON (opcional)
          </p>
        </div>

        {consultationType === "presencial" ? (
          <>
            <MicrophoneSelector
              devices={mic.devices}
              selectedId={mic.selectedId}
              onChange={mic.setSelectedId}
              disabled={false}
            />
            <button
              onClick={handleStartConsultation}
              className="w-full rounded bg-blue-600 px-4 py-3 text-sm font-medium text-white hover:bg-blue-700"
            >
              Iniciar Consulta
            </button>
          </>
        ) : (
          <>
            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">
                Transcrição da Consulta *
              </label>
              <textarea
                value={transcriptionText}
                onChange={(e) => { setTranscriptionText(e.target.value); setError(null); }}
                rows={8}
                className="w-full rounded border border-gray-300 px-3 py-2 text-sm font-mono focus:border-blue-400 focus:outline-none focus:ring-1 focus:ring-blue-400"
                placeholder="Cole ou digite a transcrição da consulta por telemedicina..."
              />
              <p className="mt-1 text-xs text-gray-400">
                Cole a transcrição da chamada de telemedicina
              </p>
            </div>
            <button
              onClick={handleSubmitTelemedicina}
              disabled={submitting}
              className="w-full rounded bg-purple-600 px-4 py-3 text-sm font-medium text-white hover:bg-purple-700 disabled:opacity-50"
            >
              {submitting ? "Criando Prontuário..." : "Criar Prontuário"}
            </button>
          </>
        )}
      </div>
    </div>
  );
}
