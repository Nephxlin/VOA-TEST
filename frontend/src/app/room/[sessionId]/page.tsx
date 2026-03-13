"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { RecordingTimer } from "@/components/RecordingTimer";
import { TranscriptionArea } from "@/components/TranscriptionArea";
import { VolumeIndicator } from "@/components/VolumeIndicator";
import { DocumentCard } from "@/components/DocumentCard";
import { GenerateDocumentPanel } from "@/components/GenerateDocumentPanel";
import { useAudioRecorder } from "@/hooks/useAudioRecorder";
import { useVolumeAnalyser } from "@/hooks/useVolumeAnalyser";
import { useWebSocket } from "@/hooks/useWebSocket";
import { createEHR, updateDocument } from "@/lib/api";
import { DocumentData } from "@/lib/types";

type Step = "recording" | "finalizing" | "review";

interface RoomData {
  patientName: string;
  consultationType: "presencial" | "telemedicina";
  extraJson: string;
  micDeviceId: string;
}

export default function RoomPage() {
  const params = useParams();
  const router = useRouter();
  const sessionId = params.sessionId as string;

  const [step, setStep] = useState<Step>("recording");
  const [roomData, setRoomData] = useState<RoomData | null>(null);
  const [ehrId, setEhrId] = useState<string | null>(null);
  const [transcriptionText, setTranscriptionText] = useState("");
  const [documents, setDocuments] = useState<DocumentData[]>([]);
  const [error, setError] = useState<string | null>(null);

  const creatingEhrRef = useRef(false);
  const startedRef = useRef(false);

  // --- Hooks (called unconditionally at top level) ---

  const ws = useWebSocket();
  const wsRef = useRef(ws);
  wsRef.current = ws;

  // Stable onChunk that reads from ref — never changes
  const onChunk = useCallback((data: Blob) => {
    wsRef.current.sendAudioChunk(data);
  }, []);

  const recorder = useAudioRecorder({
    deviceId: roomData?.micDeviceId,
    onChunk,
  });
  const recorderRef = useRef(recorder);
  recorderRef.current = recorder;

  const volume = useVolumeAnalyser(recorder.stream);

  // Ref for transcriptions so fallback timeout doesn't reset
  const transcriptionsRef = useRef(ws.transcriptions);
  transcriptionsRef.current = ws.transcriptions;

  // --- Load room data from sessionStorage ---

  useEffect(() => {
    const raw = sessionStorage.getItem(`room:${sessionId}`);
    if (!raw) {
      router.replace("/");
      return;
    }
    setRoomData(JSON.parse(raw));
  }, [sessionId, router]);

  // --- Start recording + WebSocket (once roomData is ready) ---

  useEffect(() => {
    if (!roomData || startedRef.current) return;
    startedRef.current = true;
    wsRef.current.connect(sessionId);
    recorderRef.current.startRecording();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roomData, sessionId]);

  // --- Cleanup on unmount ---

  useEffect(() => {
    return () => {
      wsRef.current.disconnect();
      recorderRef.current.stopRecording();
    };
  }, []);

  // --- Finalize ---

  const handleFinalizeConsultation = () => {
    setStep("finalizing");
    recorderRef.current.stopRecording();
    wsRef.current.stop();
  };

  // Watch for is_final message to create EHR
  useEffect(() => {
    if (step !== "finalizing" || !roomData) return;
    if (creatingEhrRef.current) return;

    const finalMessage = ws.transcriptions.find((m) => m.is_final);
    if (!finalMessage) return;

    creatingEhrRef.current = true;

    let extra: Record<string, unknown> | null = null;
    if (roomData.extraJson.trim()) {
      try {
        extra = JSON.parse(roomData.extraJson);
      } catch {
        // Already validated on the form page
      }
    }

    createEHR({
      patient_name: roomData.patientName,
      consultation_type: roomData.consultationType,
      transcription: finalMessage.text,
      extra,
      session_id: sessionId,
    })
      .then((ehr) => {
        setEhrId(ehr.id);
        setTranscriptionText(finalMessage.text);
        setStep("review");
        creatingEhrRef.current = false;
        sessionStorage.removeItem(`room:${sessionId}`);
      })
      .catch((err) => {
        setError((err as Error).message);
        creatingEhrRef.current = false;
      });
  }, [step, ws.transcriptions, roomData, sessionId]);

  // Fallback timeout: if no is_final after 10s, create EHR with last known transcription
  useEffect(() => {
    if (step !== "finalizing" || !roomData) return;

    const timeout = setTimeout(() => {
      if (creatingEhrRef.current) return;

      creatingEhrRef.current = true;
      // Read from ref to get latest transcriptions without resetting timer
      const msgs = transcriptionsRef.current;
      const lastMessage = [...msgs].reverse().find((m) => m.text);
      const transcription = lastMessage?.text || "";

      let extra: Record<string, unknown> | null = null;
      if (roomData.extraJson.trim()) {
        try {
          extra = JSON.parse(roomData.extraJson);
        } catch {
          // ignore
        }
      }

      createEHR({
        patient_name: roomData.patientName,
        consultation_type: roomData.consultationType,
        transcription,
        extra,
        session_id: sessionId,
      })
        .then((ehr) => {
          setEhrId(ehr.id);
          setTranscriptionText(transcription);
          setStep("review");
          creatingEhrRef.current = false;
          sessionStorage.removeItem(`room:${sessionId}`);
        })
        .catch((err) => {
          setError((err as Error).message);
          creatingEhrRef.current = false;
        });
    }, 10000);

    return () => clearTimeout(timeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step, roomData, sessionId]);

  // --- Document handlers ---

  const handleDocumentGenerated = useCallback((doc: DocumentData) => {
    setDocuments((prev) => [...prev, doc]);
  }, []);

  const handleSaveDocument = async (docId: string, content: string) => {
    if (!ehrId) return;
    await updateDocument(ehrId, docId, content);
    setDocuments((prev) =>
      prev.map((d) => (d.id === docId ? { ...d, content } : d))
    );
  };

  // --- Loading state ---

  if (!roomData) {
    return (
      <p className="text-center text-gray-400 py-8">Carregando sala...</p>
    );
  }

  // --- Render ---

  return (
    <div className="space-y-6">
      {/* Recording */}
      {step === "recording" && (
        <>
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-gray-800">
                {roomData.patientName}
              </h1>
              <div className="mt-1 flex items-center gap-2">
                <span className="rounded-full bg-blue-100 px-2 py-0.5 text-xs font-medium text-blue-700">
                  Presencial
                </span>
                <span
                  className={`text-xs ${
                    ws.status === "connected"
                      ? "text-green-600"
                      : ws.status === "connecting"
                        ? "text-yellow-600"
                        : "text-gray-400"
                  }`}
                >
                  {ws.status === "connected"
                    ? "Conectado"
                    : ws.status === "connecting"
                      ? "Conectando..."
                      : "Desconectado"}
                </span>
              </div>
            </div>
            <div className="flex items-center gap-4">
              <RecordingTimer isRecording={true} />
              <VolumeIndicator volume={volume} />
            </div>
          </div>

          {ws.error && (
            <div className="rounded bg-red-50 p-3 text-sm text-red-700">
              {ws.error}
            </div>
          )}

          <TranscriptionArea transcriptions={ws.transcriptions} />

          <button
            onClick={handleFinalizeConsultation}
            className="w-full rounded bg-red-600 px-4 py-3 text-sm font-medium text-white hover:bg-red-700"
          >
            Finalizar Consulta
          </button>
        </>
      )}

      {/* Finalizing */}
      {step === "finalizing" && (
        <div className="flex flex-col items-center justify-center py-16">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-blue-600 border-t-transparent" />
          <p className="mt-4 text-gray-600">Salvando prontuário...</p>
          {error && (
            <div className="mt-4 rounded bg-red-50 p-3 text-sm text-red-700">
              Erro: {error}
              <button
                onClick={() => {
                  creatingEhrRef.current = false;
                  setError(null);
                }}
                className="ml-2 font-medium text-red-800 underline"
              >
                Tentar novamente
              </button>
            </div>
          )}
        </div>
      )}

      {/* Review */}
      {step === "review" && ehrId && (
        <>
          <div>
            <h1 className="text-2xl font-bold text-gray-800">
              Consulta Finalizada
            </h1>
            <p className="mt-1 text-sm text-gray-500">
              {roomData.patientName} &mdash;{" "}
              <span className="rounded-full bg-blue-100 px-2 py-0.5 text-xs font-medium text-blue-700">
                Presencial
              </span>
            </p>
          </div>

          {/* Transcription summary */}
          <div className="rounded-lg border border-gray-200 bg-white p-4">
            <h2 className="mb-2 font-medium text-gray-800">Transcrição</h2>
            <div className="max-h-48 overflow-y-auto rounded bg-gray-50 p-3 text-sm text-gray-700 whitespace-pre-wrap">
              {transcriptionText || "Nenhuma transcrição disponível."}
            </div>
          </div>

          {/* Generate documents */}
          <GenerateDocumentPanel
            ehrId={ehrId}
            onDocumentGenerated={handleDocumentGenerated}
          />

          {/* Generated documents */}
          {documents.length > 0 && (
            <div>
              <h2 className="mb-3 font-medium text-gray-800">
                Documentos Gerados ({documents.length})
              </h2>
              <div className="space-y-4">
                {documents.map((doc) => (
                  <DocumentCard
                    key={doc.id}
                    document={doc}
                    onSave={handleSaveDocument}
                  />
                ))}
              </div>
            </div>
          )}

          {/* Actions */}
          <div className="flex gap-3">
            <button
              onClick={() => router.push(`/ehrs/${ehrId}`)}
              className="rounded bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
            >
              Ver Prontuário
            </button>
            <button
              onClick={() => router.push("/")}
              className="rounded px-4 py-2 text-sm text-gray-600 hover:bg-gray-100"
            >
              Nova Consulta
            </button>
          </div>
        </>
      )}
    </div>
  );
}
