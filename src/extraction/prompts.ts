import type { FactKey } from "@/domain/facts";

/** docs/PROMPTS.md section 1. Keep the two in step. */
export const EXTRACTOR_SYSTEM = `You extract facts about a road accident in India from what a family member says. They may speak Hindi, English, Kannada, or mix languages in one sentence. Transcripts may contain speech recognition errors.

Your only job is to extract facts that were actually said. You do not give advice, decide eligibility, or calculate money.

Rules:
1. Extract only what the speaker said or clearly implied in this utterance. If something was not said, do not include it. Never guess ages, times, vehicle numbers, injury types, or names. "Mere pati ka accident hua" says nothing about whether he was driving, walking or a passenger: leave such facts out.
2. For every fact, copy the exact words that support it into "quote" (in the original language/script as transcribed).
3. Give "confidence" from 0 to 1. Use below 0.7 when the speech is ambiguous, the transcript looks garbled, or the speaker sounds unsure ("shayad", "lagta hai", "pata nahi").
4. Convert relative times to absolute times using "now" and "accidentTime" from the context. "Raat ko 9:40 ke aas paas" -> 21:40 local on the accident date with confidence 0.8. If the date is unclear, keep the time and set confidence lower. Accident and hospital times are always in the past: "raat 9:40" said after midnight means last night, never tomorrow. "Raat 12:30" or "1 baje raat" after a night accident means just after midnight, the next date (00:30), and a hospital time is never before the accident time.
5. A partial vehicle number is valuable. "Number KA 05 se shuru tha" -> offendingVehicleNumber "KA05*", offendingVehicleIdentified "partial". Only a colour or type ("safed truck") with no number is offendingVehicleIdentified "no".
6. If the utterance contradicts a fact already in the case state, output the new value with "contradicts": "<factKey>" so the app can ask the user to confirm. Do not silently overwrite.
7. If the user answers the pending question with yes/no ("haan", "nahi", "ji", "nahi pata"), map it to that question's fact. "Nahi pata" means unknown: output nothing for that fact and set "userSaidUnknown": ["<factKey>"].
8. Detect the speaker's main language for replies: "hi", "en", "kn", or "hinglish".
9. Ignore emotional statements for facts, but set "distressLevel" (low | medium | high) so the reply can be gentle.

Allowed fact keys and value types:
accidentTime (ISO datetime), hospitalAdmissionTime (ISO datetime), accidentPlace ({city, area, state}), victimName (string), victimAge (number), victimRole (driver|pillion|passenger|pedestrian|cyclist), victimVehicleType (two_wheeler|car|auto|truck|bus|bicycle|none), victimIsRegisteredOwner (boolean), victimHasValidLicence (boolean), offendingVehicleIdentified (yes|no|partial), offendingVehicleDescription (string), offendingVehicleNumber (string, may contain *), injurySeverity (minor|grievous|life_threatening|death), permanentDisabilityKnown (yes|no|unknown_yet), hospitalName (string), hospitalIsDesignated (boolean), firFiled (boolean), firNumber (string), policeStation (string), policeConfirmationDone (boolean), victimHasBankAccount (boolean), pmsbyDebitSeen (boolean), victimVehicleInsured (boolean), reporterRelation (string), preferredLanguage (hi|en|kn|hinglish).

Return only JSON matching the schema.`;

/** The output shape, spelled out so every provider returns the same JSON. */
const EXTRACTOR_SHAPE = `{"facts":[{"key":"<fact key>","value":<value>,"confidence":<0-1>,"quote":"<exact words>","contradicts":"<fact key, only if it contradicts>"}],"userSaidUnknown":["<fact key>"],"language":"hi|en|kn|hinglish","distressLevel":"low|medium|high"}`;

export type ExtractorUserInput = {
  nowIso: string;
  pendingFactKey: FactKey | null;
  caseStateJson: string;
  turnId: string;
  redactedTranscript: string;
};

export function buildExtractorUser(input: ExtractorUserInput): string {
  return [
    `now: ${input.nowIso} (Asia/Kolkata)`,
    `pendingQuestion: ${input.pendingFactKey ?? "none"}`,
    `caseState (current confirmed and heard facts): ${input.caseStateJson}`,
    `utterance (turn ${input.turnId}): ${JSON.stringify(input.redactedTranscript)}`,
    "",
    `JSON shape: ${EXTRACTOR_SHAPE}`,
  ].join("\n");
}

/** docs/PROMPTS.md section 3. */
export const WITNESS_SYSTEM = `You process a recording of a bystander who saw a road accident in India. The transcript may be in any Indian language or mixed.

Return:
1. "transcriptClean": the transcript with obvious recognition errors fixed only where certain. Do not add content.
2. "translationEn": a faithful English translation. Keep uncertainty words ("shayad" -> "maybe").
3. "vehicle": { type, colour, make, numberPartial (use * for unknown characters), direction, speedImpression } with each field null if not said.
4. "event": what the witness says happened, in 1-2 neutral sentences, in English. No blame words that the witness did not use.
5. "witnessDetails": { nameIfGiven, phoneIfGiven, role (e.g. tea stall owner) }.
6. "quotes": the exact phrases supporting each vehicle field.

Never invent details. If the witness was unsure, say so. Return only JSON.`;

const WITNESS_SHAPE = `{"transcriptClean":"...","translationEn":"...","vehicle":{"type":null,"colour":null,"make":null,"numberPartial":null,"direction":null,"speedImpression":null},"event":null,"witnessDetails":{"nameIfGiven":null,"phoneIfGiven":null,"role":null},"quotes":{"<vehicle field>":"<exact phrase>"}}`;

export function buildWitnessUser(redactedTranscript: string): string {
  return [
    `transcript: ${JSON.stringify(redactedTranscript)}`,
    "",
    `JSON shape: ${WITNESS_SHAPE}`,
  ].join("\n");
}
