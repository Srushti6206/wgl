/**
 * Browser Voice Recorder Hook (`frontend/src/hooks/useVoiceRecorder.ts`)
 * =====================================================================
 *
 * Overview:
 * Encapsulates browser microphone capture via `navigator.mediaDevices.getUserMedia`
 * and the `MediaRecorder` API for **What Got Lost?**. Provides start/stop/clear
 * controls, a live 1-second elapsed timer, an object URL for `<audio controls>`
 * playback preview, and graceful inline error reporting when microphone access
 * is denied or unavailable.
 *
 * Use Cases:
 * 1. Voice-First Teach-Back (`ExplainStage`): Captures natural spoken
 *    explanations in English, Hindi, Marathi, or Hinglish into a browser `Blob`.
 * 2. Graceful Venue Fallback: Surfaces clear, non-alarming messages on mic
 *    permission denial so learners can seamlessly type in the fallback textarea.
 * 3. Resource Hygiene: Stops active `MediaStream` tracks immediately on stop or
 *    unmount and revokes temporary `blob:` object URLs to prevent memory leaks.
 */

import { useCallback, useEffect, useRef, useState } from "react";
import { logFunctionCall } from "../utils/logger";

const CANDIDATE_RECORDER_MIMES = [
  "audio/webm;codecs=opus",
  "audio/webm",
  "audio/ogg;codecs=opus",
  "audio/mp4",
] as const;

export interface VoiceRecorderState {
  isRecording: boolean;
  elapsedSeconds: number;
  audioBlob: Blob | null;
  audioUrl: string | null;
  mimeType: string;
  permissionDenied: boolean;
  recorderError: string | null;
}

/**
 * Select the best supported `MediaRecorder` MIME type for the current browser.
 */
function pickSupportedMimeType(): string {
  if (typeof MediaRecorder === "undefined") {
    return "audio/webm";
  }
  for (const candidate of CANDIDATE_RECORDER_MIMES) {
    if (MediaRecorder.isTypeSupported(candidate)) {
      return candidate;
    }
  }
  return "";
}

/**
 * Format elapsed recording seconds as `MM:SS`.
 */
export function formatElapsedSeconds(totalSeconds: number): string {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

/**
 * Manage voice recording lifecycle, elapsed timer, preview URL, and mic error states.
 */
export function useVoiceRecorder(initialBlob: Blob | null = null): {
  recorder: VoiceRecorderState;
  startRecording: () => Promise<void>;
  stopRecording: () => void;
  clearRecording: () => void;
} {
  const [isRecording, setIsRecording] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [audioBlob, setAudioBlob] = useState<Blob | null>(initialBlob);
  const [audioUrl, setAudioUrl] = useState<string | null>(() =>
    initialBlob ? URL.createObjectURL(initialBlob) : null,
  );
  const [mimeType, setMimeType] = useState<string>(
    initialBlob?.type || "audio/webm",
  );
  const [permissionDenied, setPermissionDenied] = useState(false);
  const [recorderError, setRecorderError] = useState<string | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);
  const timerIdRef = useRef<number | null>(null);
  const audioUrlRef = useRef<string | null>(audioUrl);

  /**
   * Stop any active timer and release hardware microphone tracks.
   */
  const cleanupActiveStream = useCallback(() => {
    if (timerIdRef.current !== null) {
      window.clearInterval(timerIdRef.current);
      timerIdRef.current = null;
    }
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((track) => track.stop());
      mediaStreamRef.current = null;
    }
  }, []);

  /**
   * Revoke any existing `blob:` preview URL safely.
   */
  const revokeCurrentUrl = useCallback(() => {
    if (audioUrlRef.current) {
      URL.revokeObjectURL(audioUrlRef.current);
      audioUrlRef.current = null;
    }
  }, []);

  /**
   * Request microphone permission and start recording audio chunks.
   */
  const startRecording = useCallback(async () => {
    logFunctionCall("useVoiceRecorder.startRecording");
    setRecorderError(null);
    setPermissionDenied(false);

    if (
      typeof navigator === "undefined" ||
      !navigator.mediaDevices?.getUserMedia ||
      typeof MediaRecorder === "undefined"
    ) {
      setRecorderError(
        "Voice recording is not supported in this browser context. Please use the typed explanation box below.",
      );
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaStreamRef.current = stream;

      revokeCurrentUrl();
      setAudioBlob(null);
      setAudioUrl(null);
      chunksRef.current = [];

      const chosenMime = pickSupportedMimeType();
      const recorderInstance = chosenMime
        ? new MediaRecorder(stream, { mimeType: chosenMime })
        : new MediaRecorder(stream);

      const effectiveMime =
        recorderInstance.mimeType || chosenMime || "audio/webm";
      setMimeType(effectiveMime);

      recorderInstance.ondataavailable = (event: BlobEvent) => {
        if (event.data && event.data.size > 0) {
          chunksRef.current.push(event.data);
        }
      };

      recorderInstance.onstop = () => {
        const recordedBlob = new Blob(chunksRef.current, {
          type: effectiveMime,
        });
        cleanupActiveStream();
        setIsRecording(false);

        if (recordedBlob.size > 0) {
          const previewUrl = URL.createObjectURL(recordedBlob);
          audioUrlRef.current = previewUrl;
          setAudioBlob(recordedBlob);
          setAudioUrl(previewUrl);
          logFunctionCall("useVoiceRecorder.recordingCompleted", {
            audioBlob: recordedBlob,
            mimeType: effectiveMime,
          });
        } else {
          setRecorderError(
            "No audio was captured. Try recording again or type your explanation below.",
          );
        }
      };

      mediaRecorderRef.current = recorderInstance;
      setElapsedSeconds(0);
      setIsRecording(true);
      recorderInstance.start(250);

      timerIdRef.current = window.setInterval(() => {
        setElapsedSeconds((prev) => prev + 1);
      }, 1000);
    } catch (err: unknown) {
      cleanupActiveStream();
      setIsRecording(false);

      const errName = err instanceof DOMException ? err.name : "";
      if (
        errName === "NotAllowedError" ||
        errName === "PermissionDeniedError" ||
        errName === "SecurityError"
      ) {
        setPermissionDenied(true);
        setRecorderError(
          "Microphone access was declined. You can grant mic permission in your browser bar or type your explanation directly in the fallback box below.",
        );
      } else if (errName === "NotFoundError" || errName === "DevicesNotFoundError") {
        setRecorderError(
          "No microphone device was detected. Please use the typed explanation fallback below.",
        );
      } else {
        const fallbackMsg =
          err instanceof Error ? err.message : "Could not start microphone.";
        setRecorderError(
          `Microphone unavailable (${fallbackMsg}). Please use the typed explanation fallback below.`,
        );
      }
    }
  }, [cleanupActiveStream, revokeCurrentUrl]);

  /**
   * Stop an in-progress `MediaRecorder` session so `onstop` finalizes the audio `Blob`.
   */
  const stopRecording = useCallback(() => {
    logFunctionCall("useVoiceRecorder.stopRecording");
    const activeRecorder = mediaRecorderRef.current;
    if (activeRecorder && activeRecorder.state !== "inactive") {
      activeRecorder.stop();
    } else {
      cleanupActiveStream();
      setIsRecording(false);
    }
  }, [cleanupActiveStream]);

  /**
   * Discard the current recorded audio `Blob` and reset elapsed time.
   */
  const clearRecording = useCallback(() => {
    logFunctionCall("useVoiceRecorder.clearRecording");
    if (
      mediaRecorderRef.current &&
      mediaRecorderRef.current.state !== "inactive"
    ) {
      mediaRecorderRef.current.stop();
    }
    cleanupActiveStream();
    revokeCurrentUrl();
    chunksRef.current = [];
    setIsRecording(false);
    setElapsedSeconds(0);
    setAudioBlob(null);
    setAudioUrl(null);
    setRecorderError(null);
  }, [cleanupActiveStream, revokeCurrentUrl]);

  useEffect(() => {
    return () => {
      cleanupActiveStream();
      revokeCurrentUrl();
    };
  }, [cleanupActiveStream, revokeCurrentUrl]);

  return {
    recorder: {
      isRecording,
      elapsedSeconds,
      audioBlob,
      audioUrl,
      mimeType,
      permissionDenied,
      recorderError,
    },
    startRecording,
    stopRecording,
    clearRecording,
  };
}
