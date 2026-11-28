import type { CaseState } from "@/domain/caseState";
import { lt } from "@/domain/language";
import type { Assessment } from "./assess";
import { HIT_AND_RUN, PM_RAHAT } from "./entitlements";
import { anyValue, readFact } from "./factView";
import type { Clock, ClockSeverity, EntitlementId } from "./types";

const HOUR_MS = 60 * 60 * 1000;

/** How loudly a clock should speak, by time left. UI urgency only, not law. */
export function clockSeverity(msRemaining: number): ClockSeverity {
  if (msRemaining <= 0) return "expired";
  if (msRemaining <= 6 * HOUR_MS) return "critical";
  if (msRemaining <= 24 * HOUR_MS) return "warning";
  return "info";
}

function addHours(iso: string, hours: number): Date {
  return new Date(Date.parse(iso) + hours * HOUR_MS);
}

function addMonths(iso: string, months: number): Date {
  const d = new Date(iso);
  d.setUTCMonth(d.getUTCMonth() + months);
  return d;
}

function makeClock(
  base: Omit<Clock, "deadline" | "msRemaining" | "severity">,
  deadline: Date,
  now: Date,
): Clock {
  const msRemaining = deadline.getTime() - now.getTime();
  return {
    ...base,
    deadline: deadline.toISOString(),
    msRemaining,
    severity: clockSeverity(msRemaining),
  };
}

/** Live deadlines. A clock shows as soon as its start time is heard, even before confirmation. */
export function computeClocks(
  state: CaseState,
  assessments: Record<EntitlementId, Assessment>,
  now: Date,
): Clock[] {
  const clocks: Clock[] = [];
  const accidentTime = anyValue(readFact(state, "accidentTime"));
  const admissionTime = anyValue(readFact(state, "hospitalAdmissionTime"));

  if (assessments.pm_rahat.status !== "lagu_nahi") {
    if (accidentTime && !admissionTime) {
      const deadline = addHours(accidentTime, PM_RAHAT.admissionWindowHours);
      if (deadline.getTime() > now.getTime()) {
        clocks.push(
          makeClock(
            {
              id: "pm_rahat_reach_hospital",
              entitlementId: "pm_rahat",
              label: lt("मुफ़्त इलाज के लिए अस्पताल पहुँचना", "Reach hospital for free treatment"),
              factKeys: ["hospitalAdmissionTime"],
            },
            deadline,
            now,
          ),
        );
      }
    }

    const policeDone = readFact(state, "policeConfirmationDone");
    if (admissionTime && !(policeDone.state === "firm" && policeDone.value)) {
      const severity = readFact(state, "injurySeverity");
      const lifeThreatening = severity.state !== "missing" && severity.value === "life_threatening";
      const hours = lifeThreatening
        ? PM_RAHAT.policeConfirmHours.lifeThreatening
        : PM_RAHAT.policeConfirmHours.standard;
      clocks.push(
        makeClock(
          {
            id: "pm_rahat_police_confirmation",
            entitlementId: "pm_rahat",
            label: lt("पुलिस की पुष्टि (मुफ़्त इलाज)", "Police confirmation (free treatment)"),
            factKeys: ["policeConfirmationDone", "injurySeverity"],
          },
          addHours(admissionTime, hours),
          now,
        ),
      );
    }

    if (accidentTime) {
      const cover = makeClock(
        {
          id: "pm_rahat_cover_window",
          entitlementId: "pm_rahat",
          label: lt("मुफ़्त इलाज की अवधि", "Free treatment period"),
          factKeys: [],
        },
        addHours(accidentTime, PM_RAHAT.coverDays * 24),
        now,
      );
      if (cover.severity !== "expired") clocks.push(cover);
    }
  }

  if (assessments.hit_and_run.status !== "lagu_nahi" && accidentTime) {
    clocks.push(
      makeClock(
        {
          id: "hit_and_run_far_to_ceo",
          entitlementId: "hit_and_run",
          label: lt(
            "पुलिस First Accident Report क्लेम अधिकारी को भेजे",
            "Police send the First Accident Report to the Claims Officer",
          ),
          factKeys: ["firFiled"],
        },
        addMonths(accidentTime, HIT_AND_RUN.farToClaimsOfficerMonths),
        now,
      ),
    );
  }

  return clocks.sort((a, b) => a.msRemaining - b.msRemaining);
}
