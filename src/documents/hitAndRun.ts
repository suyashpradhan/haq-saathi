import type { CaseState } from "@/domain/caseState";
import { HIT_AND_RUN } from "@/rules/entitlements";
import { onPaper, paperText, placeText, timeText } from "./facts";
import type { ClaimDocument, DocBlock } from "./types";

const BLANK = "....................";

const INJURED_OPENING = `I, ${BLANK} son/daughter/widow of Shri ${BLANK} residing at ${BLANK} having been grievously injured in motor vehicle accident hereby apply for grant of compensation for the grievous injuries sustained. Necessary particulars in respect of the injury sustained by me are given below:`;

function legalRepOpening(victim: string | null, when: string | null, where: string | null) {
  return `I, ${BLANK} son of/daughter of/widow of Shri ${BLANK} residing at ${BLANK} hereby apply as a legal representative for the grant of compensation on account of death/injuries sustained by Shri/Shrimati/Kumari ${victim ?? BLANK} who died/had sustained injuries in a motor vehicle accident on ${when ?? BLANK} at ${where ?? BLANK}. Particulars in respect of accident and other information are given below:`;
}

function otherInformation(state: CaseState): string | null {
  const parts: string[] = [];
  const vehicle = paperText(state, "offendingVehicleDescription");
  const plate = paperText(state, "offendingVehicleNumber");
  if (vehicle || plate) {
    parts.push(
      `The offending vehicle did not stop. Described as: ${[vehicle, plate ? `number ${plate}` : null].filter(Boolean).join(", ")}.`,
    );
  }
  for (const w of state.witnesses) {
    parts.push(
      `A bystander's account was recorded on ${timeText(w.recordedAt) ?? BLANK} (${w.durationSec} seconds, SHA-256 ${w.sha256.slice(0, 16)}...).`,
    );
  }
  return parts.length > 0 ? parts.join(" ") : null;
}

/** Form I of the 2022 scheme, wording as notified, filled only from what the family said. */
export function formI(state: CaseState): ClaimDocument {
  const severity = onPaper(state, "injurySeverity");
  const victim = paperText(state, "victimName");
  const accidentAt = timeText(onPaper(state, "accidentTime"));
  const place = placeText(state);
  const station = paperText(state, "policeStation");
  const fir = paperText(state, "firNumber");

  const opening: DocBlock[] =
    severity === "death"
      ? [{ kind: "para", text: legalRepOpening(victim, accidentAt, place) }]
      : severity
        ? [{ kind: "para", text: INJURED_OPENING }]
        : [
            { kind: "note", text: "Use the paragraph that applies and strike out the other." },
            { kind: "para", text: INJURED_OPENING },
            { kind: "para", text: legalRepOpening(victim, accidentAt, place) },
          ];

  return {
    kind: "hit_and_run_form_i",
    title: "Form I: hit-and-run claim",
    subtitle: "Form of application for compensation from Hit and Run Compensation Fund",
    blocks: [
      {
        kind: "para",
        text: `To: ${HIT_AND_RUN.office.en}${place ? `, for an accident at ${place}` : ""}.`,
      },
      ...opening,
      {
        kind: "fields",
        numbered: true,
        items: [
          {
            label:
              "Name and father's name of person injured/dead (husband's name in case of married woman or widow)",
            value: victim,
            note: "Add the father's or husband's name by hand.",
          },
          { label: "Address of the person injured/dead", value: null },
          {
            label: "Age / Date of Birth",
            value: onPaper(state, "victimAge")?.toString() ?? null,
          },
          { label: "Sex of the person injured/dead", value: null },
          {
            label:
              "Aadhaar Number of the claimant in case of grievous hurt or Aadhaar Number of legal representative",
            value: null,
            note: "Write by hand. Haq Saathi never stores Aadhaar numbers.",
          },
          {
            label: "Copy of Passbook of the bank account of person injured/legal representative",
            value: onPaper(state, "victimHasBankAccount") ? "Copy attached" : null,
          },
          {
            label: "Place, date and time of the accident",
            value: place || accidentAt ? [place, accidentAt].filter(Boolean).join(", ") : null,
          },
          { label: "Occupation of the person injured/dead", value: null },
          { label: "Nature of injuries sustained", value: paperText(state, "injurySeverity") },
          {
            label:
              "Name and address of Police Station in whose jurisdiction accident took place or was registered",
            value: station ? `${station}${fir ? ` (FIR No. ${fir})` : ""}` : null,
          },
          {
            label:
              "Name and address of the Hospital/Medical Officer/Practitioner who attended on the injured/dead",
            value: paperText(state, "hospitalName"),
          },
          { label: "Name and address of the claimant/claimants", value: null },
          {
            label: "Relationship with the deceased",
            value: severity === "death" ? paperText(state, "reporterRelation") : null,
          },
          {
            label:
              "Copy of bill given by the Hospital which has provided cashless treatment as per Scheme framed under section 162 of the Act",
            value: null,
            note: "Attach it if the hospital treated them free under PM-RAHAT.",
          },
          {
            label:
              "Any other information that may be considered necessary or helpful in the disposal of the claim",
            value: otherInformation(state),
          },
        ],
      },
      {
        kind: "para",
        text: "I hereby swear and affirm that all the facts noted above are true to the best of my knowledge and belief.",
      },
      { kind: "signature", lines: ["Signature of the claimant", "Date"] },
      { kind: "heading", text: "Attach" },
      { kind: "checklist", items: HIT_AND_RUN.documents.map((d) => d.en) },
      { kind: "note", text: HIT_AND_RUN.deadlineText.en },
    ],
  };
}

/** Form IV, the undertaking to refund, with a plain line on what it means. */
export function formIvNote(state: CaseState): ClaimDocument {
  const victim = paperText(state, "victimName") ?? BLANK;
  return {
    kind: "hit_and_run_form_iv_note",
    title: "Form IV: undertaking to refund",
    subtitle: "Undertaking for refund of claim (under section 163 of the Motor Vehicles Act, 1988)",
    blocks: [
      {
        kind: "note",
        text: "What this means: if you later get compensation for the same accident in another way (for example from the tribunal, once the vehicle is traced), the hit-and-run amount is paid back to the fund. Submit it with Form I.",
      },
      {
        kind: "para",
        text: `I/We ${BLANK} as legal representative(s) of the deceased/injured ${victim} hereby give undertaking that I/we shall refund the amount of compensation that may be awarded to me/us under section 161 of the Act, to the Hit and Run Compensation Fund of the Motor Vehicle Accident Fund in case I/we am/are awarded any other compensation or amount in lieu of or by way of satisfaction of a claim for compensation in respect of death or grievous hurt to ${victim} under any other provisions of the Motor Vehicles Act, 1988 or any other law for the time being in force or otherwise.`,
      },
      {
        kind: "signature",
        lines: ["Signature of the legal representative of the deceased/injured person", "Date"],
      },
    ],
  };
}
