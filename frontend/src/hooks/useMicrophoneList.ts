"use client";

import { useCallback, useEffect, useState } from "react";

export interface MicrophoneDevice {
  deviceId: string;
  label: string;
}

export function useMicrophoneList() {
  const [devices, setDevices] = useState<MicrophoneDevice[]>([]);
  const [selectedId, setSelectedId] = useState<string>("");

  const enumerate = useCallback(async () => {
    try {
      // Request permission first so labels are available
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      stream.getTracks().forEach((t) => t.stop());

      const all = await navigator.mediaDevices.enumerateDevices();
      const mics = all
        .filter((d) => d.kind === "audioinput")
        .map((d, i) => ({
          deviceId: d.deviceId,
          label: d.label || `Microfone ${i + 1}`,
        }));

      setDevices(mics);

      // Keep current selection if still valid, otherwise pick default
      setSelectedId((prev) => {
        if (prev && mics.some((m) => m.deviceId === prev)) return prev;
        return mics[0]?.deviceId ?? "";
      });
    } catch {
      // Permission denied or no mic — leave empty
    }
  }, []);

  useEffect(() => {
    enumerate();

    // Re-enumerate when devices change (plug/unplug)
    navigator.mediaDevices.addEventListener("devicechange", enumerate);
    return () => {
      navigator.mediaDevices.removeEventListener("devicechange", enumerate);
    };
  }, [enumerate]);

  return { devices, selectedId, setSelectedId };
}
