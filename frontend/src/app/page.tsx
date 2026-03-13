"use client";

import { useCallback, useReducer } from "react";
import { MicrophoneSelector } from "@/components/MicrophoneSelector";
import { RecordingControls } from "@/components/RecordingControls";
import { RecordingTimer } from "@/components/RecordingTimer";
import { TranscriptionArea } from "@/components/TranscriptionArea";
import { VolumeIndicator } from "@/components/VolumeIndicator";
import { useAudioRecorder } from "@/hooks/useAudioRecorder";
import { useMicrophoneList } from "@/hooks/useMicrophoneList";
import { useVolumeAnalyser } from "@/hooks/useVolumeAnalyser";
import { useWebSocket } from "@/hooks/useWebSocket";

type State = {
  sessionId: string | null;
  phase: "idle" | "recording" | "stopping" | "done";
};

type Action =
  | { type: "START"; sessionId: string }
  | { type: "STOP" }
  | { type: "DONE" };

function reducer(state: State, action: Action): State {
  switch (action.type) {
    case "START":
      return { sessionId: action.sessionId, phase: "recording" };
    case "STOP":
      return { ...state, phase: "stopping" };
    case "DONE":
      return { ...state, phase: "done" };
    default:
      return state;
  }
}

export default function HomePage() {
  const [state, dispatch] = useReducer(reducer, {
    sessionId: null,
    phase: "idle",
  });

  const mic = useMicrophoneList();
  const ws = useWebSocket();

  const onChunk = useCallback(
    (data: Blob) => {
      ws.sendAudioChunk(data);
    },
    [ws]
  );

  const recorder = useAudioRecorder({ deviceId: mic.selectedId, onChunk });
  const volume = useVolumeAnalyser(recorder.stream);

  const handleStart = async () => {
    const sessionId = crypto.randomUUID();
    dispatch({ type: "START", sessionId });
    ws.connect(sessionId);
    await recorder.startRecording();
  };

  const handleStop = () => {
    dispatch({ type: "STOP" });
    recorder.stopRecording();
    ws.stop();
    dispatch({ type: "DONE" });
  };

  const isRecording = state.phase === "recording";

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-800">Gravação de Consulta</h1>
        <p className="mt-1 text-sm text-gray-500">
          Grave áudio e receba a transcrição em tempo real
        </p>
      </div>

      <MicrophoneSelector
        devices={mic.devices}
        selectedId={mic.selectedId}
        onChange={mic.setSelectedId}
        disabled={isRecording}
      />

      <div className="flex items-center justify-between">
        <RecordingControls
          isRecording={isRecording}
          wsStatus={ws.status}
          onStart={handleStart}
          onStop={handleStop}
        />
        <div className="flex items-center gap-4">
          <RecordingTimer isRecording={isRecording} />
          {isRecording && <VolumeIndicator volume={volume} />}
        </div>
      </div>

      {ws.error && (
        <div className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
          {ws.error}
        </div>
      )}

      <TranscriptionArea transcriptions={ws.transcriptions} />

      {state.sessionId && state.phase === "done" && (
        <p className="text-sm text-gray-500">
          Sessão: <code className="text-xs">{state.sessionId}</code>
        </p>
      )}
    </div>
  );
}
