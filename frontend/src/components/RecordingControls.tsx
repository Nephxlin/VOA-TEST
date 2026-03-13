"use client";

interface RecordingControlsProps {
  isRecording: boolean;
  wsStatus: string;
  onStart: () => void;
  onStop: () => void;
}

export function RecordingControls({
  isRecording,
  wsStatus,
  onStart,
  onStop,
}: RecordingControlsProps) {
  return (
    <div className="flex items-center gap-4">
      {!isRecording ? (
        <button
          onClick={onStart}
          className="flex items-center gap-2 rounded-lg bg-red-600 px-6 py-3 text-white font-medium hover:bg-red-700 transition-colors"
        >
          <span className="inline-block h-3 w-3 rounded-full bg-white" />
          Iniciar Gravação
        </button>
      ) : (
        <button
          onClick={onStop}
          className="flex items-center gap-2 rounded-lg bg-gray-700 px-6 py-3 text-white font-medium hover:bg-gray-800 transition-colors"
        >
          <span className="inline-block h-3 w-3 rounded-sm bg-white" />
          Parar Gravação
        </button>
      )}

      <span
        className={`text-sm font-medium ${
          wsStatus === "connected"
            ? "text-green-600"
            : wsStatus === "connecting"
              ? "text-yellow-600"
              : "text-gray-400"
        }`}
      >
        {wsStatus === "connected"
          ? "Conectado"
          : wsStatus === "connecting"
            ? "Conectando..."
            : wsStatus === "disconnected"
              ? "Desconectado"
              : ""}
      </span>
    </div>
  );
}
