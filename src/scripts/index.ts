import type { CaseState } from "@/domain/caseState";
import { lt, type Language, type LocalText } from "@/domain/language";
import type { EntitlementId, Evaluation, ScriptId } from "@/rules/types";
import { scriptContext } from "./context";
import { SCRIPT_LINES } from "./templates";

/**
 * Speak-for-me: the exact lines to say at a desk, filled only from what the
 * family told us and from the rules engine. Never written by the LLM.
 */
export type Script = {
  id: ScriptId;
  title: LocalText;
  language: Language;
  /** In the family's language, to read out or play. */
  lines: string[];
  /** The same in simple English, for the person behind the desk. */
  english: string[];
};

export const SCRIPT_TITLES: Record<ScriptId, LocalText> = {
  hospital_pm_rahat: lt("अस्पताल डेस्क पर", "At the hospital desk"),
  police_fir_hit_and_run: lt("थाने में: FIR", "At the police station: FIR"),
  police_pm_rahat_confirm: lt(
    "थाने में: मुफ़्त इलाज की पुष्टि",
    "At the police station: treatment confirmation",
  ),
  police_far_request: lt(
    "थाने में: First Accident Report",
    "At the police station: First Accident Report",
  ),
};

/** Which money card each script protects, so the card can offer "Ye boliye". */
export const SCRIPT_ENTITLEMENT: Record<ScriptId, EntitlementId> = {
  hospital_pm_rahat: "pm_rahat",
  police_pm_rahat_confirm: "pm_rahat",
  police_fir_hit_and_run: "hit_and_run",
  police_far_request: "hit_and_run",
};

export function buildScript(
  id: ScriptId,
  state: CaseState,
  evaluation: Evaluation,
  language: Language,
): Script {
  const ctx = scriptContext(state, evaluation);
  const phrases = SCRIPT_LINES[id].map((line) => line(ctx)).filter((p) => p !== null);
  return {
    id,
    title: SCRIPT_TITLES[id],
    language,
    lines: phrases.map((p) => p[language]),
    english: phrases.map((p) => p.en),
  };
}

/** Scripts the rules engine currently asks for, most urgent first. */
export function activeScriptIds(evaluation: Evaluation): ScriptId[] {
  const ids = evaluation.actions.map((a) => a.scriptId).filter((s) => s !== null);
  return [...new Set(ids)];
}
