"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { FactKey } from "@/domain/facts";
import type { MessageKey } from "@/i18n";
import {
  api,
  evidenceApi,
  type ApiResult,
  type CaseView,
  type EvidenceInput,
  type EvidenceView,
  type TtsSource,
  type TurnView,
} from "../client/api";

export type Phase = "loading" | "ready" | "thinking" | "failed";
export type Notice = { key: MessageKey; id: number };
export type Working = "witness" | "diary" | null;
/** What the last witness or diary note added, for the "Case mein jod diya" line. */
export type Added = { kind: "witness" | "diary"; id: string; facts: EvidenceView["factsChanged"] };

const NOTICE_MS = 6_000;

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
  const [working, setWorking] = useState<Working>(null);
  const [added, setAdded] = useState<Added | null>(null);
  const onReplyRef = useRef(onReply);

  useEffect(() => {
    onReplyRef.current = onReply;
  }, [onReply]);

  const showNotice = useCallback((key: MessageKey) => setNotice({ key, id: Date.now() }), []);

  useEffect(() => {
    if (!notice) return;
    const id = window.setTimeout(() => setNotice(null), NOTICE_MS);
    return () => window.clearTimeout(id);
  }, [notice]);

  const load = useCallback(async () => {
    setPhase("loading");
    const res = await api.getCase(caseId);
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

  const run = useCallback(
    async (request: () => Promise<ApiResult<TurnView>>, pending: string | null) => {
      setPhase("thinking");
      setPendingText(pending);
      const res = await request();
      setPendingText(null);
      setPhase("ready");
      if (!res.ok) {
        const demoOver = res.kind === "not_heard" && view?.state.isDemo;
        showNotice(
          demoOver
            ? "demoDone"
            : res.kind === "network" || res.kind === "error"
              ? "networkError"
              : "notHeard",
        );
        return;
      }
      const turn = res.data;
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
    },
    [showNotice, view?.state.isDemo],
  );

  const evidence = useCallback(
    async (kind: "witness" | "diary", input: EvidenceInput) => {
      setWorking(kind);
      const res = await evidenceApi[kind](caseId, input);
      setWorking(null);
      if (!res.ok) {
        const demoOver = res.kind === "not_heard" && view?.state.isDemo && !input.blob;
        showNotice(
          demoOver
            ? "demoNoMore"
            : res.kind === "network" || res.kind === "error"
              ? "networkError"
              : "notHeard",
        );
        return;
      }
      const r = res.data;
      setView({
        caseId: r.caseId,
        state: r.state,
        evaluation: r.evaluation,
        question: r.question,
        mode: r.mode,
      });
      setAdded({ kind, id: r.recordId, facts: r.factsChanged });
    },
    [caseId, showNotice, view?.state.isDemo],
  );

  const language = view?.state.preferredLanguage ?? undefined;

  return {
    view,
    phase,
    notice,
    pendingText,
    voices,
    working,
    added,
    showNotice,
    recordWitness: (input: EvidenceInput) => evidence("witness", input),
    noteDiary: (input: EvidenceInput) =>
      evidence("diary", { ...(language ? { language } : {}), ...input }),
    reload: load,
    sayText: (text: string, mode: "text" | "voice") =>
      run(() => api.sayText(caseId, text, mode, language), text),
    sayAudio: (blob: Blob) => run(() => api.sayAudio(caseId, blob, language), null),
    playDemo: () => run(() => api.playDemoTurn(caseId), null),
    answer: (factKey: FactKey, answer: "yes" | "no") =>
      run(() => api.confirm(caseId, factKey, answer), null),
  };
}
