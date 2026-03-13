"use client";

import { MicrophoneDevice } from "@/hooks/useMicrophoneList";

interface MicrophoneSelectorProps {
  devices: MicrophoneDevice[];
  selectedId: string;
  onChange: (deviceId: string) => void;
  disabled?: boolean;
}

export function MicrophoneSelector({
  devices,
  selectedId,
  onChange,
  disabled,
}: MicrophoneSelectorProps) {
  if (devices.length === 0) {
    return (
      <p className="text-sm text-gray-400">Nenhum microfone detectado</p>
    );
  }

  return (
    <div className="flex items-center gap-2">
      <label htmlFor="mic-select" className="text-sm font-medium text-gray-600">
        Microfone:
      </label>
      <select
        id="mic-select"
        value={selectedId}
        onChange={(e) => onChange(e.target.value)}
        disabled={disabled}
        className="rounded-md border border-gray-300 bg-white px-3 py-1.5 text-sm text-gray-700 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {devices.map((d) => (
          <option key={d.deviceId} value={d.deviceId}>
            {d.label}
          </option>
        ))}
      </select>
    </div>
  );
}
