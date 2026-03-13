"use client";

import { useCallback, useRef, useState } from "react";

interface UseAudioRecorderOptions {
  interval?: number;
  deviceId?: string;
  onChunk: (data: Blob) => void;
}

export function useAudioRecorder({ interval = 2000, deviceId, onChunk }: UseAudioRecorderOptions) {
  const [isRecording, setIsRecording] = useState(false);
  const [stream, setStream] = useState<MediaStream | null>(null);

  const streamRef = useRef<MediaStream | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const stoppedRef = useRef(false);
  const mimeTypeRef = useRef("");

  const getMimeType = () => {
    if (MediaRecorder.isTypeSupported("audio/webm;codecs=opus"))
      return "audio/webm;codecs=opus";
    if (MediaRecorder.isTypeSupported("audio/webm")) return "audio/webm";
    return "";
  };

  const startNewRecorder = useCallback(
    (mediaStream: MediaStream) => {
      if (stoppedRef.current) return;

      const mimeType = mimeTypeRef.current;
      const recorder = new MediaRecorder(
        mediaStream,
        mimeType ? { mimeType } : undefined
      );
      recorderRef.current = recorder;

      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          onChunk(event.data);
        }
      };

      recorder.start();
    },
    [onChunk]
  );

  const startRecording = useCallback(async () => {
    try {
      stoppedRef.current = false;
      const audioConstraints: MediaTrackConstraints = deviceId
        ? { deviceId: { exact: deviceId } }
        : {};
      const mediaStream = await navigator.mediaDevices.getUserMedia({ audio: audioConstraints });
      streamRef.current = mediaStream;
      mimeTypeRef.current = getMimeType();
      setStream(mediaStream);

      // Start the first recorder
      startNewRecorder(mediaStream);

      // Cycle: stop current recorder (produces complete file), start new one
      intervalRef.current = setInterval(() => {
        if (stoppedRef.current || !streamRef.current) return;

        const current = recorderRef.current;
        if (current && current.state === "recording") {
          // onstop fires ondataavailable with a complete standalone WebM
          current.stop();
        }

        // Start a fresh recorder on the same stream
        startNewRecorder(streamRef.current);
      }, interval);

      setIsRecording(true);
    } catch (err) {
      console.error("Failed to start recording:", err);
      throw err;
    }
  }, [interval, deviceId, startNewRecorder]);

  const stopRecording = useCallback(() => {
    stoppedRef.current = true;

    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }

    if (recorderRef.current && recorderRef.current.state !== "inactive") {
      recorderRef.current.stop();
    }
    recorderRef.current = null;

    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }

    setStream(null);
    setIsRecording(false);
  }, []);

  return {
    isRecording,
    stream,
    startRecording,
    stopRecording,
  };
}
