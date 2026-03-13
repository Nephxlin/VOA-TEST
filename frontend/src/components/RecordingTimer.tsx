"use client";

import { useEffect, useState } from "react";

interface RecordingTimerProps {
  isRecording: boolean;
}

export function RecordingTimer({ isRecording }: RecordingTimerProps) {
  const [seconds, setSeconds] = useState(0);

  useEffect(() => {
    if (!isRecording) {
      setSeconds(0);
      return;
    }

    const interval = setInterval(() => {
      setSeconds((s) => s + 1);
    }, 1000);

    return () => clearInterval(interval);
  }, [isRecording]);

  const minutes = Math.floor(seconds / 60);
  const secs = seconds % 60;

  if (!isRecording && seconds === 0) return null;

  return (
    <div className="flex items-center gap-2">
      {isRecording && (
        <span className="inline-block h-2.5 w-2.5 animate-pulse rounded-full bg-red-500" />
      )}
      <span className="font-mono text-lg text-gray-700">
        {String(minutes).padStart(2, "0")}:{String(secs).padStart(2, "0")}
      </span>
    </div>
  );
}
