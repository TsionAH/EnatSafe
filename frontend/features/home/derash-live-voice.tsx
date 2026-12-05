"use client";

import { Mic, Square } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui";
import { getApiBaseUrl } from "@/lib/api/client";
import type { AiIntent } from "@/lib/api/ai";
import {
  submitConfirmedDemoEmergencyReport,
  type EmergencyReportResponse,
} from "@/lib/api/emergency-reports";
import { payloadContainsBrowserCoordinates } from "@/lib/browser-geolocation";
import {
  classifyLiveConnectionError,
  classifyMicrophoneError,
  liveVoiceStatusLabel,
  type LiveVoiceUiState,
} from "@/lib/live-voice-status";
import {
  arrayBufferToBase64,
  base64ToArrayBuffer,
  downsampleTo16k,
  floatTo16BitPCM,
  pcmHasEnergy,
} from "@/lib/pcm";
import {
  decideAfterTranscriptConfirm,
  emergencyConfirmPrompt,
  mapReportResponseToUi,
  type ReportUiStatus,
} from "@/lib/voice-emergency-flow";

type Props = {
  onHint?: (intent: AiIntent, requiresConfirmation: boolean) => void;
  onModelText?: (text: string) => void;
  onUserTranscript?: (text: string) => void;
};

type ConfirmPhase =
  | "none"
  | "awaiting_transcript_confirm"
  | "awaiting_emergency_confirm"
  | "not_understood"
  | "clarify";

function liveWsUrl(): string {
  const httpBase = getApiBaseUrl();
  const wsBase = httpBase.replace(/^http/, "ws");
  return `${wsBase}/api/ai/live`;
}

function getAudioContextConstructor(): typeof AudioContext {
  return (
    window.AudioContext ||
    (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
  );
}

const TRANSCRIPT_SETTLE_MS = 1400;

export function DerashLiveVoice({ onHint, onModelText, onUserTranscript }: Props) {
  const [consent, setConsent] = useState(false);
  const [uiState, setUiState] = useState<LiveVoiceUiState>("idle");
  const [statusNote, setStatusNote] = useState(liveVoiceStatusLabel("idle"));
  const [userTranscript, setUserTranscript] = useState("");
  const [modelTranscript, setModelTranscript] = useState("");
  const [micLevelNote, setMicLevelNote] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [confirmPhase, setConfirmPhase] = useState<ConfirmPhase>("none");
  const [reportStatus, setReportStatus] = useState<ReportUiStatus | null>(null);
  const [report, setReport] = useState<EmergencyReportResponse | null>(null);
  const [reportError, setReportError] = useState<string | null>(null);

  const wsRef = useRef<WebSocket | null>(null);
  const sessionIdRef = useRef(0);
  const startingRef = useRef(false);
  const captureContextRef = useRef<AudioContext | null>(null);
  const playbackContextRef = useRef<AudioContext | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const sourceNodeRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const muteGainRef = useRef<GainNode | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const playbackTimeRef = useRef(0);
  const playingSourcesRef = useRef<AudioBufferSourceNode[]>([]);
  const audioChunksSentRef = useRef(0);
  const energyChunksSentRef = useRef(0);
  const speakingTimerRef = useRef<number | null>(null);
  const pauseAudioSendRef = useRef(false);
  const transcriptSettleTimerRef = useRef<number | null>(null);
  const confirmPhaseRef = useRef<ConfirmPhase>("none");
  const userTranscriptRef = useRef("");
  const reportLockRef = useRef(false);

  function setConfirmPhaseSafe(next: ConfirmPhase) {
    confirmPhaseRef.current = next;
    setConfirmPhase(next);
  }

  function setLiveState(next: LiveVoiceUiState, note?: string) {
    setUiState(next);
    setStatusNote(note ?? liveVoiceStatusLabel(next));
  }

  function stopPlayback() {
    playingSourcesRef.current.forEach((source) => {
      try {
        source.stop();
      } catch {
        // already stopped
      }
    });
    playingSourcesRef.current = [];
    playbackTimeRef.current = 0;
  }

  function cleanupCapture() {
    processorRef.current?.disconnect();
    processorRef.current = null;
    sourceNodeRef.current?.disconnect();
    sourceNodeRef.current = null;
    muteGainRef.current?.disconnect();
    muteGainRef.current = null;
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    void captureContextRef.current?.close();
    captureContextRef.current = null;
  }

  function clearTranscriptSettleTimer() {
    if (transcriptSettleTimerRef.current !== null) {
      window.clearTimeout(transcriptSettleTimerRef.current);
      transcriptSettleTimerRef.current = null;
    }
  }

  function stopSession(options?: { preserveError?: boolean }) {
    startingRef.current = false;
    sessionIdRef.current += 1;
    pauseAudioSendRef.current = false;
    clearTranscriptSettleTimer();
    if (speakingTimerRef.current !== null) {
      window.clearTimeout(speakingTimerRef.current);
      speakingTimerRef.current = null;
    }
    stopPlayback();
    cleanupCapture();
    void playbackContextRef.current?.close();
    playbackContextRef.current = null;
    const ws = wsRef.current;
    wsRef.current = null;
    if (ws) {
      try {
        if (ws.readyState === WebSocket.OPEN) {
          ws.send(JSON.stringify({ type: "stop" }));
        }
        ws.close();
      } catch {
        // ignore close races
      }
    }
    setMicLevelNote(null);
    setConfirmPhaseSafe("none");
    if (!options?.preserveError) {
      setLiveState("idle", "Session stopped. Tap the microphone to start again.");
    }
  }

  useEffect(() => {
    return () => {
      stopSession();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function openTranscriptConfirm(transcript: string) {
    const trimmed = transcript.trim();
    pauseAudioSendRef.current = true;
    stopPlayback();
    clearTranscriptSettleTimer();
    if (!trimmed) {
      setConfirmPhaseSafe("not_understood");
      setLiveState(
        "listening",
        "Voice was not understood. No transcript was invented. Tap Try Again to speak once more.",
      );
      return;
    }
    setConfirmPhaseSafe("awaiting_transcript_confirm");
    setLiveState("processing", "Did I understand you correctly?");
  }

  function scheduleTranscriptConfirm(nextTranscript: string) {
    userTranscriptRef.current = nextTranscript;
    if (confirmPhaseRef.current !== "none") {
      return;
    }
    clearTranscriptSettleTimer();
    transcriptSettleTimerRef.current = window.setTimeout(() => {
      if (confirmPhaseRef.current !== "none") {
        return;
      }
      openTranscriptConfirm(userTranscriptRef.current);
    }, TRANSCRIPT_SETTLE_MS);
  }

  function tryAgain() {
    clearTranscriptSettleTimer();
    pauseAudioSendRef.current = false;
    setUserTranscript("");
    userTranscriptRef.current = "";
    setModelTranscript("");
    setReport(null);
    setReportStatus(null);
    setReportError(null);
    setConfirmPhaseSafe("none");
    setLiveState("listening", "Listening again. Speak in Amharic or English.");
  }

  function confirmTranscript() {
    const decision = decideAfterTranscriptConfirm(userTranscriptRef.current);
    if (decision.kind === "empty") {
      setConfirmPhaseSafe("not_understood");
      setLiveState(
        "listening",
        "Voice was not understood. No transcript was invented. Tap Try Again.",
      );
      return;
    }
    if (decision.kind === "emergency") {
      setConfirmPhaseSafe("awaiting_emergency_confirm");
      setLiveState("processing", emergencyConfirmPrompt(decision.transcript));
      return;
    }
    if (decision.kind === "clarify") {
      setConfirmPhaseSafe("clarify");
      setLiveState(
        "listening",
        "I am not sure what you need. Please say it again more clearly, or use typed input.",
      );
      pauseAudioSendRef.current = false;
      return;
    }
    // Ordinary conversation — never submit a report.
    setConfirmPhaseSafe("none");
    pauseAudioSendRef.current = false;
    onHint?.(decision.match.appIntent, decision.match.requiresConfirmation);
    const ws = wsRef.current;
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify({ type: "text", text: decision.transcript }));
    }
    setLiveState("listening", "Continuing conversation. Derash did not submit any report.");
  }

  async function confirmEmergencyAndSubmit() {
    if (reportLockRef.current || reportStatus === "SUBMITTING" || reportStatus === "ACCEPTED") {
      return;
    }
    const decision = decideAfterTranscriptConfirm(userTranscriptRef.current);
    if (decision.kind !== "emergency") {
      setReportError("Emergency submit blocked: confirmed transcript is not a help request.");
      setReportStatus("FAILED");
      return;
    }
    reportLockRef.current = true;
    setReportError(null);
    setReport(null);
    setReportStatus("SUBMITTING");
    setLiveState("processing", "Submitting demo emergency report…");
    const payload = { confirmed: true, is_simulated: true as const };
    if (payloadContainsBrowserCoordinates(payload)) {
      setReportStatus("FAILED");
      setReportError("Browser GPS must never be included in a demo report payload.");
      reportLockRef.current = false;
      return;
    }
    try {
      const result = await submitConfirmedDemoEmergencyReport();
      const ui = mapReportResponseToUi(result.status, false);
      setReport(result);
      setReportStatus(ui);
      if (ui === "ACCEPTED") {
        setLiveState(
          "idle",
          "Your demo emergency report was accepted by EnatSafe. Demo backend only — no services notified.",
        );
        pauseAudioSendRef.current = true;
        setConfirmPhaseSafe("none");
      } else {
        setLiveState("listening", "Demo report was rejected. Nothing was sent.");
        setConfirmPhaseSafe("none");
        pauseAudioSendRef.current = false;
      }
    } catch (err) {
      setReport(null);
      setReportStatus(mapReportResponseToUi(null, true));
      setReportError(
        err instanceof Error ? err.message : "Network or server error prevented submission.",
      );
      setLiveState("listening", "Submission failed. No successful acceptance was recorded.");
      pauseAudioSendRef.current = false;
      setConfirmPhaseSafe("none");
    } finally {
      reportLockRef.current = false;
    }
  }

  async function ensureAudioContextRunning(context: AudioContext): Promise<void> {
    if (context.state === "suspended") {
      await context.resume();
    }
  }

  async function playPcmBase64(data: string, mimeType: string) {
    if (confirmPhaseRef.current !== "none") {
      return;
    }
    const rateMatch = /rate=(\d+)/.exec(mimeType);
    const sampleRate = rateMatch ? Number(rateMatch[1]) : 24000;
    const context = playbackContextRef.current ?? new (getAudioContextConstructor())();
    playbackContextRef.current = context;
    await ensureAudioContextRunning(context);
    const pcm = base64ToArrayBuffer(data);
    const view = new DataView(pcm);
    const sampleCount = Math.floor(pcm.byteLength / 2);
    const floats = new Float32Array(sampleCount);
    for (let i = 0; i < sampleCount; i += 1) {
      floats[i] = view.getInt16(i * 2, true) / 0x8000;
    }
    const buffer = context.createBuffer(1, floats.length, sampleRate);
    buffer.copyToChannel(floats, 0);
    const source = context.createBufferSource();
    source.buffer = buffer;
    source.connect(context.destination);
    const startAt = Math.max(context.currentTime, playbackTimeRef.current);
    source.start(startAt);
    playbackTimeRef.current = startAt + buffer.duration;
    playingSourcesRef.current.push(source);
    setLiveState("speaking");
    if (speakingTimerRef.current !== null) {
      window.clearTimeout(speakingTimerRef.current);
    }
    speakingTimerRef.current = window.setTimeout(() => {
      if (confirmPhaseRef.current === "none") {
        setLiveState("listening");
      }
      speakingTimerRef.current = null;
    }, Math.max(400, buffer.duration * 1000));
    source.onended = () => {
      playingSourcesRef.current = playingSourcesRef.current.filter((item) => item !== source);
    };
  }

  async function requestMicrophoneStream(): Promise<MediaStream> {
    if (!navigator.mediaDevices?.getUserMedia) {
      throw Object.assign(new Error("This browser does not support microphone capture."), {
        name: "NotFoundError",
      });
    }
    const stream = await navigator.mediaDevices.getUserMedia({
      audio: {
        channelCount: 1,
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: true,
      },
    });
    const track = stream.getAudioTracks()[0];
    if (!track || track.readyState !== "live") {
      stream.getTracks().forEach((item) => item.stop());
      throw Object.assign(new Error("Microphone track did not become live."), {
        name: "NotReadableError",
      });
    }
    return stream;
  }

  function attachCapturePipeline(ws: WebSocket, stream: MediaStream) {
    const context = new (getAudioContextConstructor())();
    captureContextRef.current = context;
    const source = context.createMediaStreamSource(stream);
    sourceNodeRef.current = source;
    const processor = context.createScriptProcessor(2048, 1, 1);
    processorRef.current = processor;
    const muteGain = context.createGain();
    muteGain.gain.value = 0;
    muteGainRef.current = muteGain;

    audioChunksSentRef.current = 0;
    energyChunksSentRef.current = 0;

    processor.onaudioprocess = (event) => {
      if (ws.readyState !== WebSocket.OPEN || pauseAudioSendRef.current) {
        return;
      }
      const input = event.inputBuffer.getChannelData(0);
      const downsampled = downsampleTo16k(input, context.sampleRate);
      if (downsampled.length === 0) {
        return;
      }
      const pcm = floatTo16BitPCM(downsampled);
      audioChunksSentRef.current += 1;
      if (pcmHasEnergy(pcm)) {
        energyChunksSentRef.current += 1;
      }
      if (audioChunksSentRef.current === 8 || audioChunksSentRef.current % 40 === 0) {
        setMicLevelNote(
          energyChunksSentRef.current > 0
            ? `Microphone audio is being sent to Derash (${audioChunksSentRef.current} chunks).`
            : "Microphone is open but audio is quiet — speak closer to the mic.",
        );
      }
      ws.send(
        JSON.stringify({
          type: "audio",
          mime_type: "audio/pcm;rate=16000",
          data: arrayBufferToBase64(pcm),
        }),
      );
    };

    source.connect(processor);
    processor.connect(muteGain);
    muteGain.connect(context.destination);
  }

  async function startSession() {
    if (!consent) {
      setError("Confirm Gemini voice consent before starting.");
      setLiveState("consent_needed");
      return;
    }
    if (
      startingRef.current ||
      uiState === "connecting" ||
      uiState === "listening" ||
      uiState === "speaking" ||
      uiState === "processing" ||
      uiState === "microphone_active"
    ) {
      setError("Live is already starting or active. Press Stop before retrying.");
      return;
    }

    stopSession({ preserveError: true });
    startingRef.current = true;
    const sessionId = sessionIdRef.current + 1;
    sessionIdRef.current = sessionId;

    setError(null);
    setMicLevelNote(null);
    setUserTranscript("");
    userTranscriptRef.current = "";
    setModelTranscript("");
    setReport(null);
    setReportStatus(null);
    setReportError(null);
    setConfirmPhaseSafe("none");
    pauseAudioSendRef.current = false;

    setLiveState("microphone_active", "Requesting microphone permission…");
    try {
      const stream = await requestMicrophoneStream();
      if (sessionIdRef.current !== sessionId) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }
      streamRef.current = stream;
      const unlock = new (getAudioContextConstructor())();
      await ensureAudioContextRunning(unlock);
      playbackContextRef.current = unlock;
    } catch (err) {
      startingRef.current = false;
      const mapped = classifyMicrophoneError(err);
      setLiveState(mapped.state);
      setError(mapped.message);
      cleanupCapture();
      return;
    }

    setLiveState("connecting");
    let ws: WebSocket;
    try {
      ws = new WebSocket(liveWsUrl());
    } catch {
      startingRef.current = false;
      cleanupCapture();
      setLiveState("connection_failed");
      setError("Could not open WebSocket to the EnatSafe backend (port 8000).");
      return;
    }
    wsRef.current = ws;

    ws.onopen = () => {
      if (sessionIdRef.current !== sessionId) {
        return;
      }
      ws.send(JSON.stringify({ type: "start", consent: true }));
    };

    ws.onmessage = (event) => {
      void (async () => {
        if (sessionIdRef.current !== sessionId) {
          return;
        }
        const payload = JSON.parse(String(event.data)) as {
          type: string;
          state?: string;
          message?: string;
          code?: string;
          text?: string;
          role?: string;
          data?: string;
          mime_type?: string;
          intent?: AiIntent;
          requires_confirmation?: boolean;
          disclosure?: string;
        };
        if (payload.type === "error") {
          startingRef.current = false;
          const mapped = classifyLiveConnectionError(payload.code, payload.message);
          setLiveState(mapped.state, liveVoiceStatusLabel(mapped.state));
          setError(mapped.message);
          stopPlayback();
          cleanupCapture();
          try {
            ws.close();
          } catch {
            // ignore
          }
          return;
        }
        if (payload.type === "status") {
          if (payload.state === "connected") {
            startingRef.current = false;
            try {
              const stream = streamRef.current;
              if (!stream) {
                throw Object.assign(new Error("Microphone stream was lost."), {
                  name: "NotReadableError",
                });
              }
              if (!processorRef.current) {
                attachCapturePipeline(ws, stream);
              }
              const capture = captureContextRef.current;
              if (capture) {
                await ensureAudioContextRunning(capture);
              }
              setLiveState(
                "listening",
                payload.disclosure ?? "Listening. Speak in Amharic or English.",
              );
            } catch (err) {
              const mapped = classifyMicrophoneError(err);
              setLiveState(mapped.state);
              setError(mapped.message);
              stopSession({ preserveError: true });
            }
          } else if (payload.state === "interrupted") {
            stopPlayback();
            if (confirmPhaseRef.current === "none") {
              setLiveState("listening", "Interrupted — listening again.");
            }
          } else if (payload.state === "connecting") {
            setLiveState("connecting", "Gemini Live handshake in progress…");
          } else if (payload.state === "turn_complete") {
            if (confirmPhaseRef.current === "none" && userTranscriptRef.current.trim()) {
              openTranscriptConfirm(userTranscriptRef.current);
            } else if (confirmPhaseRef.current === "none") {
              setLiveState("listening");
            }
          }
          return;
        }
        if (payload.type === "transcript") {
          if (payload.role === "user" && payload.text) {
            if (confirmPhaseRef.current !== "none") {
              return;
            }
            setLiveState("processing");
            setUserTranscript((current) => {
              const next = `${current}${payload.text}`;
              userTranscriptRef.current = next;
              onUserTranscript?.(next);
              // Never navigate or submit from raw streaming transcript.
              scheduleTranscriptConfirm(next);
              return next;
            });
          }
          if (payload.role === "model" && payload.text) {
            setModelTranscript((current) => {
              const next = `${current}${payload.text}`;
              onModelText?.(next);
              return next;
            });
          }
          return;
        }
        if (payload.type === "audio" && payload.data) {
          await playPcmBase64(payload.data, payload.mime_type ?? "audio/pcm;rate=24000");
          return;
        }
        // Ignore automatic backend hints — Gemini must not trigger SOS/navigation.
      })();
    };

    ws.onerror = () => {
      if (sessionIdRef.current !== sessionId) {
        return;
      }
      startingRef.current = false;
      setLiveState("connection_failed");
      setError(
        "Browser could not open WebSocket to the EnatSafe backend (port 8000). Start the API, then retry.",
      );
      cleanupCapture();
    };

    ws.onclose = () => {
      if (sessionIdRef.current !== sessionId) {
        return;
      }
      startingRef.current = false;
      cleanupCapture();
      setMicLevelNote(null);
      setUiState((current) => {
        if (current === "connecting") {
          setError(
            "Live connection closed before Gemini finished the handshake. Stop, wait, then retry once.",
          );
          setStatusNote(liveVoiceStatusLabel("connection_failed"));
          return "connection_failed";
        }
        if (
          current === "connection_failed" ||
          current === "permission_required" ||
          current === "microphone_unavailable" ||
          current === "consent_needed"
        ) {
          return current;
        }
        setStatusNote("Session ended. Tap the microphone to start again.");
        return "idle";
      });
    };
  }

  const sessionActive =
    uiState === "connecting" ||
    uiState === "microphone_active" ||
    uiState === "listening" ||
    uiState === "processing" ||
    uiState === "speaking";

  return (
    <section
      aria-labelledby="derash-live"
      className="flex flex-col items-center gap-4 rounded-[2rem] bg-forest px-6 py-8 text-white"
    >
      <h2 id="derash-live" className="font-display text-lg font-semibold">
        DERASH AI Live
      </h2>
      <label className="flex max-w-sm items-start gap-3 text-left text-xs leading-5 text-cream/90">
        <input
          type="checkbox"
          checked={consent}
          onChange={(event) => setConsent(event.target.checked)}
          className="mt-1 size-4"
        />
        <span>
          I understand voice is sent to Google Gemini Live after I tap Start. EnatSafe does
          not store audio. A transcript alone never submits SOS — you must Confirm.
        </span>
      </label>
      <p
        role="status"
        aria-live="polite"
        className="text-center text-sm text-cream"
        data-live-state={uiState}
      >
        {statusNote}
      </p>
      <p className="text-center text-xs uppercase tracking-wide text-cream/70">
        State: {uiState.replaceAll("_", " ")}
      </p>
      {micLevelNote ? (
        <p role="status" className="text-center text-xs text-sand">
          {micLevelNote}
        </p>
      ) : null}

      {userTranscript ? (
        <div className="w-full rounded-2xl bg-white/10 px-3 py-2 text-sm text-cream">
          <p className="text-xs uppercase tracking-wide text-cream/70">Recognized text</p>
          <p className="mt-1">{userTranscript}</p>
        </div>
      ) : null}

      {confirmPhase === "awaiting_transcript_confirm" ? (
        <div className="w-full space-y-3 rounded-2xl border border-cream/30 bg-white/10 p-4 text-sm">
          <p className="font-medium">Did I understand you correctly?</p>
          <div className="flex flex-col gap-2 sm:flex-row">
            <Button type="button" variant="quiet" onClick={confirmTranscript}>
              Confirm
            </Button>
            <Button type="button" variant="quiet" onClick={tryAgain}>
              Try Again
            </Button>
          </div>
        </div>
      ) : null}

      {confirmPhase === "awaiting_emergency_confirm" ? (
        <div className="w-full space-y-3 rounded-2xl border border-sos/40 bg-sos/20 p-4 text-sm">
          <p className="font-medium">{emergencyConfirmPrompt(userTranscript)}</p>
          <div className="flex flex-col gap-2 sm:flex-row">
            <Button
              type="button"
              variant="sos"
              disabled={reportStatus === "SUBMITTING" || reportStatus === "ACCEPTED"}
              onClick={() => void confirmEmergencyAndSubmit()}
            >
              {reportStatus === "SUBMITTING" ? "Submitting…" : "Confirm & submit demo report"}
            </Button>
            <Button type="button" variant="quiet" onClick={tryAgain}>
              Cancel
            </Button>
          </div>
        </div>
      ) : null}

      {confirmPhase === "not_understood" || confirmPhase === "clarify" ? (
        <div className="w-full space-y-3 rounded-2xl bg-white/10 p-4 text-sm">
          <p>
            {confirmPhase === "not_understood"
              ? "The voice was not understood. No transcript was invented."
              : "Please clarify what you need."}
          </p>
          <Button type="button" variant="quiet" onClick={tryAgain}>
            Try Again
          </Button>
        </div>
      ) : null}

      {reportStatus ? (
        <div className="w-full space-y-2 rounded-2xl bg-white/10 p-4 text-sm text-cream">
          <p className="font-medium">Report status: {reportStatus}</p>
          {reportStatus === "ACCEPTED" && report ? (
            <p>
              Your demo emergency report was accepted by EnatSafe. Acceptance is by the demo
              backend only. No emergency services or contacts have been notified.
            </p>
          ) : null}
          {reportStatus === "REJECTED" ? (
            <p role="alert">Report rejected. Nothing was sent.</p>
          ) : null}
          {reportStatus === "FAILED" ? (
            <p role="alert">Submission failed. No successful acceptance was recorded.</p>
          ) : null}
          {reportError ? <p role="alert">{reportError}</p> : null}
          {report ? (
            <dl className="grid gap-1 text-xs">
              <div>
                <dt className="inline font-semibold">Reference: </dt>
                <dd className="inline">{report.report_id}</dd>
              </div>
              <div>
                <dt className="inline font-semibold">Time: </dt>
                <dd className="inline">{report.created_at}</dd>
              </div>
            </dl>
          ) : null}
        </div>
      ) : null}

      {sessionActive && confirmPhase === "none" && reportStatus !== "ACCEPTED" ? (
        <div className="flex flex-col items-center gap-3">
          <Button type="button" variant="quiet" onClick={() => stopSession()}>
            <Square className="mr-2 size-4" aria-hidden />
            Stop
          </Button>
          {userTranscript.trim() ? (
            <Button
              type="button"
              variant="quiet"
              onClick={() => openTranscriptConfirm(userTranscriptRef.current)}
            >
              I finished speaking
            </Button>
          ) : null}
        </div>
      ) : null}

      {!sessionActive ? (
        <div className="flex flex-col items-center gap-3">
          <button
            type="button"
            onClick={() => void startSession()}
            className="flex size-28 items-center justify-center rounded-full bg-cream text-forest shadow-lg focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-cream"
            aria-label="Start Derash Live microphone"
          >
            <Mic className="size-10" aria-hidden />
          </button>
          {(uiState === "connection_failed" ||
            uiState === "permission_required" ||
            uiState === "microphone_unavailable" ||
            uiState === "consent_needed" ||
            reportStatus === "ACCEPTED" ||
            reportStatus === "REJECTED" ||
            reportStatus === "FAILED") && (
            <Button type="button" variant="quiet" onClick={() => void startSession()}>
              {reportStatus ? "Start another voice session" : "Retry voice"}
            </Button>
          )}
        </div>
      ) : null}

      {error ? (
        <p role="alert" className="text-center text-sm text-sos-soft">
          {error}
        </p>
      ) : null}
      {modelTranscript ? (
        <p className="w-full rounded-2xl bg-white/10 px-3 py-2 text-xs text-cream">
          Derash: {modelTranscript}
        </p>
      ) : null}
      <p className="max-w-sm text-center text-[11px] leading-4 text-cream/70">
        Typed fallback remains available below. Microphone starts only after this button press.
        Gemini cannot submit emergency reports.
      </p>
    </section>
  );
}
