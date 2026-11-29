"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { FactKey } from "@/domain/facts";
import type { MessageKey } from "@/i18n";
import {
  api,
  type ApiResult,
  type CaseView,
  type TtsSource,
  type TurnProgress,
  type TurnView,
} from "../client/api";

export type Phase = "loading" | "ready" | "thinking" | "failed";
/** A gentle message; "retry" sends the same request again. */
export type Notice = { key: MessageKey; id: number; retry?: () => void };
/** How far a turn has got, so the page can say more than "please wait". */
export type Progress = "sending" | "heard" | "understood" | null;
export type Fallbacks = TurnView["fallbacks"];

const NOTICE_MS = 6_000;
/** A notice with a retry button stays longer: the person may need a moment. */
const RETRY_NOTICE_MS = 15_000;

/**
 * The case screen's data: loads the case, sends each turn, and keeps the
 * latest view. Everything shown comes from the server's rules output.
 */
export function useCaseSession(caseId: string, onReply: (turn: TurnView) => void) {
  const [view, setView] = useState<CaseView | null>(null);
  const [phase, setPhase] = useState<Phase>("loading");
  const [notice, setNotice] = useState<Notice | null>(null);
  const [pendingText, setPendingText] = useState<string | null>(null);
  const [voices, setVoices] = useState<Record<string, TtsSource>>({});
  const [progress, setProgress] = useState<Progress>(null);
  const [fallbacks, setFallbacks] = useState<Fallbacks>([]);
  const onReplyRef = useRef(onReply);
  const alive = useRef(true);

  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  useEffect(() => {
    onReplyRef.current = onReply;
  }, [onReply]);

  const showNotice = useCallback(
    (key: MessageKey, retry?: () => void) =>
      setNotice({ key, id: Date.now(), ...(retry ? { retry } : {}) }),
    [],
  );

  useEffect(() => {
    if (!notice) return;
    const id = window.setTimeout(() => setNotice(null), notice.retry ? RETRY_NOTICE_MS : NOTICE_MS);
    return () => window.clearTimeout(id);
  }, [notice]);

  const load = useCallback(async () => {
    setPhase("loading");
    const res = await api.getCase(caseId);
    if (!alive.current) return;
    if (res.ok) {
      setView(res.data);
      setPhase("ready");
    } else {
      setPhase("failed");
    }
  }, [caseId]);

  useEffect(() => {
    let live = true;
    void api.getCase(caseId).then((res) => {
      if (!live) return;
      if (res.ok) {
        setView(res.data);
        setPhase("ready");
      } else setPhase("failed");
    });
    return () => {
      live = false;
    };
  }, [caseId]);

  type TurnRequest = (onProgress: (p: TurnProgress) => void) => Promise<ApiResult<TurnView>>;

  /** One turn: the words show as soon as they are heard, then the answer replaces the wait. */
  const run = useCallback(
    (request: TurnRequest, pending: string | null): Promise<boolean> => {
      async function attempt(): Promise<boolean> {
        setPhase("thinking");
        setProgress("sending");
        setPendingText(pending);
        setNotice(null);
        const res = await request((p) => {
          if (!alive.current) return;
          if (p.stage === "understood") return setProgress("understood");
          setProgress("heard");
          setPendingText(p.text);
        });
        if (!alive.current) return false;
        setPendingText(null);
        setProgress(null);
        setPhase("ready");
        if (!res.ok) {
          const offline = res.kind === "network" || res.kind === "error";
          showNotice(
            offline ? "networkError" : "notHeard",
            offline ? () => void attempt() : undefined,
          );
          return false;
        }
        const turn = res.data;
        setFallbacks(turn.fallbacks);
        setView({
          caseId: turn.caseId,
          state: turn.state,
          evaluation: turn.evaluation,
          question: turn.question,
          mode: turn.mode,
        });
        const saathi = turn.state.turns.findLast((t) => t.role === "saathi");
        if (saathi) setVoices((v) => ({ ...v, [saathi.turnId]: turn.tts }));
        onReplyRef.current(turn);
        return true;
      }
      return attempt();
    },
    [showNotice],
  );

  const language = view?.state.preferredLanguage ?? undefined;

  return {
    view,
    phase,
    notice,
    pendingText,
    voices,
    progress,
    fallbacks,
    showNotice,
    reload: load,
    sayText: (text: string, mode: "text" | "voice" | "flow") =>
      run((p) => api.sayText(caseId, text, mode, language, p), text),
    sayAudio: (blob: Blob) => run((p) => api.sayAudio(caseId, blob, language, p), null),
    answer: (factKey: FactKey, answer: "yes" | "no") =>
      run(() => api.confirm(caseId, factKey, answer), null),
  };
}
