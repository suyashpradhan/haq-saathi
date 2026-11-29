"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { FactKey } from "@/domain/facts";
import type { MessageKey, UiLanguage } from "@/i18n";
import {
  api,
  evidenceApi,
  type ApiResult,
  type CaseView,
  type EvidenceInput,
  type EvidenceView,
  type TtsSource,
  type TurnProgress,
  type TurnView,
} from "../client/api";
import { typeIn } from "./typeIn";

export type Phase = "loading" | "ready" | "thinking" | "failed";
/** A gentle message; "retry" sends the same request again. */
export type Notice = { key: MessageKey; id: number; retry?: () => void };
export type Working = "witness" | "diary" | "papers" | null;
/** How far a turn has got, so the page can say more than "please wait". */
export type Progress = "sending" | "heard" | "understood" | null;
export type Fallbacks = TurnView["fallbacks"];
/** What the last witness or diary note added, for the "Case mein jod diya" line. */
export type Added = { kind: "witness" | "diary"; id: string; facts: EvidenceView["factsChanged"] };

const NOTICE_MS = 6_000;
/** A notice with a retry button stays longer: the person may need a moment. */
const RETRY_NOTICE_MS = 15_000;
/** In the demo, a short "understanding" pause after the words, as a live turn would have. */
const DEMO_THINK_MS = 700;

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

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
  const [progress, setProgress] = useState<Progress>(null);
  const [typing, setTyping] = useState(false);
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

  /**
   * One turn. Live: the words show as soon as they are heard. Demo ("reveal"):
   * the bundled words type in, then a short pause, as if heard live.
   */
  const run = useCallback(
    (
      request: TurnRequest,
      opts: { pending: string | null; reveal?: boolean },
    ): Promise<boolean> => {
      async function attempt(): Promise<boolean> {
        setPhase("thinking");
        setProgress("sending");
        setPendingText(opts.pending);
        setNotice(null);
        let words: Promise<void> = Promise.resolve();
        const res = await request((p) => {
          if (!alive.current) return;
          if (p.stage === "understood") return setProgress("understood");
          setProgress("heard");
          if (!opts.reveal) return setPendingText(p.text);
          setTyping(true);
          words = typeIn(p.text, setPendingText, () => alive.current).then(() => setTyping(false));
        });
        await words;
        if (opts.reveal && res.ok) {
          setProgress("understood");
          await sleep(DEMO_THINK_MS);
        }
        if (!alive.current) return false;
        setPendingText(null);
        setProgress(null);
        setTyping(false);
        setPhase("ready");
        if (!res.ok) {
          const demoOver = res.kind === "not_heard" && view?.state.isDemo;
          const offline = res.kind === "network" || res.kind === "error";
          showNotice(
            demoOver ? "demoDone" : offline ? "networkError" : "notHeard",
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
    [showNotice, view?.state.isDemo],
  );

  const evidence = useCallback(
    (kind: "witness" | "diary", input: EvidenceInput): Promise<boolean> => {
      async function attempt(): Promise<boolean> {
        setWorking(kind);
        setNotice(null);
        const res = await evidenceApi[kind](caseId, input);
        if (!alive.current) return false;
        setWorking(null);
        if (!res.ok) {
          const demoOver = res.kind === "not_heard" && view?.state.isDemo && !input.blob;
          const offline = res.kind === "network" || res.kind === "error";
          showNotice(
            demoOver ? "demoNoMore" : offline ? "networkError" : "notHeard",
            offline ? () => void attempt() : undefined,
          );
          return false;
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
        return true;
      }
      return attempt();
    },
    [caseId, showNotice, view?.state.isDemo],
  );

  /** Makes the claim pack now (the demo's last step), so the papers page opens ready. */
  const makePapers = useCallback(
    (uiLanguage: UiLanguage): Promise<boolean> => {
      async function attempt(): Promise<boolean> {
        setWorking("papers");
        const res = await evidenceApi.documents(caseId, uiLanguage);
        if (!alive.current) return false;
        setWorking(null);
        if (!res.ok) {
          showNotice("networkError", () => void attempt());
          return false;
        }
        const r = res.data;
        setView({
          caseId: r.caseId,
          state: r.state,
          evaluation: r.evaluation,
          question: r.question,
          mode: r.mode,
        });
        return true;
      }
      return attempt();
    },
    [caseId, showNotice],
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
    progress,
    typing,
    fallbacks,
    showNotice,
    makePapers,
    recordWitness: (input: EvidenceInput) => evidence("witness", input),
    noteDiary: (input: EvidenceInput) =>
      evidence("diary", { ...(language ? { language } : {}), ...input }),
    reload: load,
    sayText: (text: string, mode: "text" | "voice" | "flow") =>
      run((p) => api.sayText(caseId, text, mode, language, p), { pending: text }),
    sayAudio: (blob: Blob) =>
      run((p) => api.sayAudio(caseId, blob, language, p), { pending: null }),
    playDemo: () => run((p) => api.playDemoTurn(caseId, p), { pending: null, reveal: true }),
    answer: (factKey: FactKey, answer: "yes" | "no") =>
      run(() => api.confirm(caseId, factKey, answer), { pending: null }),
  };
}
