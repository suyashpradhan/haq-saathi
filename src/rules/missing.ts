import type { CaseState } from "@/domain/caseState";
import { FACT_KEYS, type FactKey } from "@/domain/facts";
import type { Assessment } from "./assess";
import { ENTITLEMENTS } from "./entitlements";
import { readFact } from "./factView";
import type { Clock, ClockId, EntitlementId, MissingFact, UrgentAction, Urgency } from "./types";
import { ENTITLEMENT_IDS } from "./types";

const URGENCY_RANK: Record<Urgency, number> = { high: 3, medium: 2, low: 1 };

function maxUrgency(a: Urgency, b: Urgency): Urgency {
  return URGENCY_RANK[a] >= URGENCY_RANK[b] ? a : b;
}

function clockUrgency(clock: Clock): Urgency {
  return clock.severity === "info" ? "medium" : "high";
}

/** Facts needed for the claim papers, not for deciding money. */
const PAPER_FACTS: FactKey[] = ["victimName", "accidentPlace", "hospitalName"];
const FIR_PAPER_FACTS: FactKey[] = ["policeStation", "firNumber"];

type Entry = {
  amounts: Map<EntitlementId, number>;
  urgency: Urgency;
  clockId: ClockId | null;
};

/**
 * Facts we still need, with how much money each could unlock or rule out and
 * how urgent it is. Facts whose outcome is simply in the future (a partial
 * plate not yet traced, disability not yet known) are not "missing".
 */
export function computeMissingFacts(
  state: CaseState,
  assessments: Record<EntitlementId, Assessment>,
  clocks: Clock[],
  actions: UrgentAction[],
): MissingFact[] {
  const entries = new Map<FactKey, Entry>();

  const add = (
    key: FactKey,
    urgency: Urgency,
    link?: { id: EntitlementId; amount: number },
    clockId?: ClockId,
  ) => {
    if (readFact(state, key).state === "firm" && !hasOrderConflict(assessments, key)) return;
    const entry = entries.get(key) ?? { amounts: new Map(), urgency: "low", clockId: null };
    entry.urgency = maxUrgency(entry.urgency, urgency);
    if (link) entry.amounts.set(link.id, Math.max(entry.amounts.get(link.id) ?? 0, link.amount));
    if (clockId && !entry.clockId) entry.clockId = clockId;
    entries.set(key, entry);
  };

  for (const id of ENTITLEMENT_IDS) {
    const a = assessments[id];
    if (a.status !== "ho_sakta_hai") continue;
    const ownClocks = clocks.filter((c) => c.entitlementId === id);
    const urgency = ownClocks.reduce(
      (u, c) => maxUrgency(u, clockUrgency(c)),
      ENTITLEMENTS[id].baseUrgency,
    );
    for (const blocker of a.blockers) {
      if (blocker.kind === "future_outcome") continue;
      add(blocker.key, urgency, { id, amount: a.amountMax ?? 0 });
    }
  }

  for (const clock of clocks) {
    const a = assessments[clock.entitlementId];
    for (const key of clock.factKeys) {
      add(
        key,
        clockUrgency(clock),
        { id: clock.entitlementId, amount: a.amountMax ?? 0 },
        clock.id,
      );
    }
  }

  if (actions.some((x) => x.id === "file_fir")) add("firFiled", "high");

  for (const key of PAPER_FACTS) add(key, "low");
  const fir = readFact(state, "firFiled");
  if (fir.state === "firm" && fir.value) for (const key of FIR_PAPER_FACTS) add(key, "low");

  const order = (k: FactKey) => FACT_KEYS.indexOf(k);
  return [...entries.entries()]
    .map(([key, entry]): MissingFact => {
      const reading = readFact(state, key);
      return {
        key,
        unlocksAmount: [...entry.amounts.values()].reduce((s, n) => s + n, 0),
        urgency: entry.urgency,
        entitlementIds: [...entry.amounts.keys()],
        reason:
          reading.state === "missing"
            ? "unknown"
            : reading.state === "soft"
              ? reading.why
              : "conflicting",
        clockId: entry.clockId,
      };
    })
    .sort(
      (a, b) =>
        URGENCY_RANK[b.urgency] - URGENCY_RANK[a.urgency] ||
        b.unlocksAmount - a.unlocksAmount ||
        order(a.key) - order(b.key),
    );
}

/** Accident and admission times that are each firm but out of order still need checking. */
function hasOrderConflict(assessments: Record<EntitlementId, Assessment>, key: FactKey): boolean {
  return assessments.pm_rahat.blockers.some((b) => b.key === key && b.kind === "conflicting");
}
