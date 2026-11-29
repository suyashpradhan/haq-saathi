import type { CaseState } from "@/domain/caseState";
import { lt } from "@/domain/language";
import type { Assessment } from "./assess";
import { PM_RAHAT } from "./entitlements";
import { anyValue, readFact } from "./factView";
import type { Clock, EntitlementId, UrgentAction } from "./types";

/** Base order when nothing is about to expire (CLAUDE.md section 10: FIR, hospital, witness). */
const PRIORITY = {
  reach_hospital: 100,
  file_fir: 90,
  register_pm_rahat: 85,
  police_confirm_pm_rahat: 80,
  record_witness: 70,
  request_far: 40,
} as const;

/** A clock about to run out jumps the queue. */
function boost(clock: Clock | undefined): number {
  if (!clock) return 0;
  if (clock.severity === "expired" || clock.severity === "critical") return 50;
  return 0;
}

/** Ask the FIR to mention only what the family actually has: never an imagined number or witness. */
function firHitAndRunText(hasNumber: boolean, hasWitness: boolean) {
  if (hasNumber && hasWitness)
    return lt(
      "आज ही थाने में FIR दर्ज कराइए: गाड़ी का अधूरा नंबर और गवाह का ज़िक्र ज़रूर कराइए।",
      "File the FIR at the police station today: make sure it mentions the partial number and the witness.",
    );
  if (hasNumber)
    return lt(
      "आज ही थाने में FIR दर्ज कराइए: गाड़ी का अधूरा नंबर ज़रूर लिखवाइए।",
      "File the FIR at the police station today: make sure it mentions the partial number.",
    );
  if (hasWitness)
    return lt(
      "आज ही थाने में FIR दर्ज कराइए: गवाह का ज़िक्र ज़रूर कराइए।",
      "File the FIR at the police station today: make sure it mentions the witness.",
    );
  return lt(
    "आज ही थाने में FIR दर्ज कराइए: लिखवाइए कि टक्कर मारने वाली गाड़ी रुकी नहीं।",
    "File the FIR at the police station today: make sure it says the vehicle that hit them did not stop.",
  );
}

export function computeActions(
  state: CaseState,
  assessments: Record<EntitlementId, Assessment>,
  clocks: Clock[],
): UrgentAction[] {
  const actions: UrgentAction[] = [];
  const clock = (id: Clock["id"]) => clocks.find((c) => c.id === id);
  const identified = anyValue(readFact(state, "offendingVehicleIdentified"));
  const hitAndRunLike = identified === "no" || identified === "partial";
  const fir = readFact(state, "firFiled");
  const firDone = fir.state === "firm" && fir.value;
  const pmRahatOpen = assessments.pm_rahat.status !== "lagu_nahi";
  const admitted = anyValue(readFact(state, "hospitalAdmissionTime")) !== undefined;
  const police = readFact(state, "policeConfirmationDone");
  const policeDone = police.state === "firm" && police.value;

  const reach = clock("pm_rahat_reach_hospital");
  // After a death, "get them admitted" is the wrong thing to say.
  const died = anyValue(readFact(state, "injurySeverity")) === "death";
  if (reach && reach.severity !== "expired" && !died) {
    actions.push({
      id: "reach_hospital",
      priority: PRIORITY.reach_hospital + boost(reach),
      text: lt(
        `${PM_RAHAT.admissionWindowHours} घंटे के अंदर अस्पताल में भर्ती कराइए, तभी इलाज मुफ़्त होगा।`,
        `Get them admitted to hospital within ${PM_RAHAT.admissionWindowHours} hours so treatment is free.`,
      ),
      clockId: reach.id,
      scriptId: null,
    });
  }

  if (!firDone) {
    actions.push({
      id: "file_fir",
      priority: PRIORITY.file_fir,
      text: hitAndRunLike
        ? firHitAndRunText(
            anyValue(readFact(state, "offendingVehicleNumber")) !== undefined,
            state.witnesses.length > 0,
          )
        : lt(
            "आज ही थाने में FIR दर्ज कराइए और उसकी कॉपी लीजिए।",
            "File the FIR at the police station today and take a copy.",
          ),
      clockId: null,
      scriptId: hitAndRunLike ? "police_fir_hit_and_run" : null,
    });
  }

  const policeClock = clock("pm_rahat_police_confirmation");
  if (pmRahatOpen && admitted && !policeDone) {
    actions.push({
      id: "register_pm_rahat",
      priority: PRIORITY.register_pm_rahat,
      text: lt(
        "अस्पताल से कहिए कि मरीज़ को PM-RAHAT मुफ़्त इलाज योजना में दर्ज करें।",
        "Ask the hospital to register the patient under the PM-RAHAT free treatment scheme.",
      ),
      clockId: null,
      scriptId: "hospital_pm_rahat",
    });
    if (policeClock) {
      actions.push({
        id: "police_confirm_pm_rahat",
        priority: PRIORITY.police_confirm_pm_rahat + boost(policeClock),
        text: lt(
          "पुलिस से कहिए कि सिस्टम पर मुफ़्त इलाज की पुष्टि समय पर करें।",
          "Ask the police to confirm the free treatment on the system in time.",
        ),
        clockId: policeClock.id,
        scriptId: "police_pm_rahat_confirm",
      });
    }
  }

  if (hitAndRunLike && state.witnesses.length === 0) {
    actions.push({
      id: "record_witness",
      priority: PRIORITY.record_witness,
      text: lt(
        "किसी ने एक्सीडेंट देखा हो, तो अभी उनका नाम और फ़ोन नंबर लिख लीजिए।",
        "If anyone saw the accident, write down their name and phone number now.",
      ),
      clockId: null,
      scriptId: null,
    });
  }

  if (assessments.hit_and_run.status !== "lagu_nahi" && firDone) {
    const far = clock("hit_and_run_far_to_ceo");
    actions.push({
      id: "request_far",
      priority: PRIORITY.request_far + boost(far),
      text: lt(
        "पुलिस से कहिए कि First Accident Report क्लेम अधिकारी को भेजें, और उस दफ़्तर का पता पूछिए।",
        "Ask the police to send the First Accident Report to the Claims Officer, and ask for that office's address.",
      ),
      clockId: far?.id ?? null,
      scriptId: "police_far_request",
    });
  }

  return actions.sort((a, b) => b.priority - a.priority);
}
