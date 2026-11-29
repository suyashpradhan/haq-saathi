"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { getRecognition, readTranscript, type Recognition } from "./speechRecognition";

/** "audio": record and send to the speech service. "browser": the browser transcribes live. */
export type RecorderMode = "audio" | "browser";

export type RecordingResult =
  | { kind: "audio"; blob: Blob }
  | { kind: "text"; text: string }
  | { kind: "empty" }
  | { kind: "denied" }
  | { kind: "unsupported" }
  | { kind: "failed" };

export type RecorderStatus = "idle" | "starting" | "listening";

/** Stop after this much quiet once someone has spoken (the brief asks for 2.5 s). */
const SILENCE_MS = 2_500;
const NO_SPEECH_MS = 10_000;
const MAX_MS = 90_000;
const SPEECH_LEVEL = 0.035;

type Session = {
  stream: MediaStream | null;
  audioCtx: AudioContext | null;
  recorder: MediaRecorder | null;
  chunks: Blob[];
  recognition: Recognition | null;
  words: { final: string; interim: string };
  startedAt: number;
  lastSound: number;
  heard: boolean;
  frame: number;
  stopping: boolean;
};

function pickMimeType(): string | undefined {
  const options = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/ogg;codecs=opus"];
  return options.find((t) => MediaRecorder.isTypeSupported(t));
}

function release(s: Session) {
  cancelAnimationFrame(s.frame);
  s.stream?.getTracks().forEach((t) => t.stop());
  void s.audioCtx?.close().catch(() => undefined);
}

export function useRecorder(opts: {
  mode: RecorderMode;
  locale: string;
  onResult: (result: RecordingResult) => void;
}) {
  const { mode, locale } = opts;
  const [status, setStatus] = useState<RecorderStatus>("idle");
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [liveText, setLiveText] = useState("");
  const analyser = useRef<AnalyserNode | null>(null);
  const session = useRef<Session | null>(null);
  const onResult = useRef(opts.onResult);

  useEffect(() => {
    onResult.current = opts.onResult;
  }, [opts.onResult]);

  const finish = useCallback(async (forced?: RecordingResult) => {
    const s = session.current;
    if (!s || s.stopping) return;
    s.stopping = true;
    cancelAnimationFrame(s.frame);

    let result: RecordingResult = forced ?? { kind: "empty" };
    if (!forced && s.recorder) {
      const recorder = s.recorder;
      if (recorder.state !== "inactive") {
        await new Promise<void>((resolve) => {
          recorder.onstop = () => resolve();
          recorder.stop();
        });
      }
      const blob = new Blob(s.chunks, { type: recorder.mimeType || "audio/webm" });
      result = blob.size > 0 && s.heard ? { kind: "audio", blob } : { kind: "empty" };
    }
    if (!forced && s.recognition) {
      const recognition = s.recognition;
      await new Promise<void>((resolve) => {
        const timer = window.setTimeout(resolve, 1_500);
        recognition.onend = () => {
          window.clearTimeout(timer);
          resolve();
        };
        recognition.stop();
      });
      const text = `${s.words.final} ${s.words.interim}`.trim();
      result = text ? { kind: "text", text } : { kind: "empty" };
    }

    release(s);
    analyser.current = null;
    session.current = null;
    setStatus("idle");
    setStartedAt(null);
    setLiveText("");
    onResult.current(result);
  }, []);

  const stop = useCallback(() => void finish(), [finish]);

  /** Give up while still waiting for the microphone (an unanswered permission prompt). */
  const cancel = useCallback(() => {
    const s = session.current;
    if (!s) return;
    s.stopping = true;
    s.recognition?.abort();
    release(s);
    analyser.current = null;
    session.current = null;
    setStatus("idle");
    setStartedAt(null);
    setLiveText("");
  }, []);

  const start = useCallback(async () => {
    if (session.current) return;
    const Recognition = getRecognition();
    const canRecord = typeof MediaRecorder !== "undefined" && !!navigator.mediaDevices;
    if ((mode === "browser" && !Recognition) || (mode === "audio" && !canRecord)) {
      onResult.current({ kind: "unsupported" });
      return;
    }
    const s: Session = {
      stream: null,
      audioCtx: null,
      recorder: null,
      chunks: [],
      recognition: null,
      words: { final: "", interim: "" },
      startedAt: Date.now(),
      lastSound: Date.now(),
      heard: false,
      frame: 0,
      stopping: false,
    };
    session.current = s;
    setStatus("starting");

    try {
      s.stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true },
      });
    } catch (err) {
      const denied = err instanceof DOMException && err.name === "NotAllowedError";
      // The browser's recognizer can still work without a level meter.
      if (mode === "audio" || denied) {
        session.current = null;
        setStatus("idle");
        onResult.current({ kind: denied ? "denied" : "failed" });
        return;
      }
    }
    if (session.current !== s) return release(s);

    if (s.stream) {
      s.audioCtx = new AudioContext();
      const node = s.audioCtx.createAnalyser();
      node.fftSize = 512;
      s.audioCtx.createMediaStreamSource(s.stream).connect(node);
      analyser.current = node;
    }

    if (mode === "audio" && s.stream) {
      const mimeType = pickMimeType();
      s.recorder = new MediaRecorder(s.stream, mimeType ? { mimeType } : undefined);
      s.recorder.ondataavailable = (e) => {
        if (e.data.size > 0) s.chunks.push(e.data);
      };
      s.recorder.start(250);
    } else if (Recognition) {
      const r = new Recognition();
      r.lang = locale;
      r.continuous = true;
      r.interimResults = true;
      r.onresult = (e) => {
        s.words = readTranscript(e);
        s.heard = true;
        s.lastSound = Date.now();
        setLiveText(`${s.words.final} ${s.words.interim}`.trim());
      };
      r.onerror = (e) => {
        if (e.error === "not-allowed" || e.error === "service-not-allowed") {
          void finish({ kind: "denied" });
        }
      };
      // Some browsers end a "continuous" session on their own after a pause.
      r.onend = () => void finish();
      s.recognition = r;
      r.start();
    }

    const samples = new Float32Array(512);
    const tick = () => {
      const now = Date.now();
      const node = analyser.current;
      if (node) {
        node.getFloatTimeDomainData(samples);
        let sum = 0;
        for (const v of samples) sum += v * v;
        if (Math.sqrt(sum / samples.length) > SPEECH_LEVEL) {
          s.heard = true;
          s.lastSound = now;
        }
      }
      const elapsed = now - s.startedAt;
      if (
        (s.heard && now - s.lastSound > SILENCE_MS) ||
        (!s.heard && elapsed > NO_SPEECH_MS) ||
        elapsed > MAX_MS
      ) {
        void finish();
        return;
      }
      s.frame = requestAnimationFrame(tick);
    };
    s.frame = requestAnimationFrame(tick);
    setStatus("listening");
    setStartedAt(s.startedAt);
  }, [finish, locale, mode]);

  useEffect(
    () => () => {
      const s = session.current;
      if (!s) return;
      s.stopping = true;
      s.recognition?.abort();
      if (s.recorder?.state === "recording") s.recorder.stop();
      release(s);
      session.current = null;
    },
    [],
  );

  return { status, startedAt, liveText, analyser, start, stop, cancel };
}
