import type { CaseState } from "@/domain/caseState";
import { FACT_VALUE_SCHEMAS, type FactKey } from "@/domain/facts";
import type { Language } from "@/domain/language";
import type { ExtractorOutput } from "./schema";

/**
 * Keyless understanding. With no model key, plain word rules pick up the
 * phrases a family usually says ("truck bhaag gaya", "taang toot gayi",
 * "raat 9:40 baje", "KA 05"). Rough on purpose: it never guesses, every fact
 * quotes the exact words it came from, and the rules engine still decides the
 * money. With a key, the model does this job instead.
 */

type Fact = ExtractorOutput["facts"][number];
type Rule = { key: FactKey; value: unknown; pattern: RegExp; confidence?: number };

const SURE = 0.85;

/** First match wins, so the stronger meaning comes first. */
const RULES: Rule[] = [
  // The other vehicle did not stop.
  {
    key: "offendingVehicleIdentified",
    value: "no",
    pattern:
      /bh?aa?g (gaya|gayi|gaye|nikla|nikli)|ruk(a|i|e) nahi|nahi ruk|भाग (गया|गई|गए)|रुक(ा|ी|े) नहीं|did ?n[o']t stop|ran away|ran off|drove (off|away)|sped (off|away)|fled|hit[- ]and[- ]run|हिट एंड रन/i,
  },
  // How badly hurt. Death first.
  {
    key: "injurySeverity",
    value: "death",
    pattern: /maut|mar gaye|mar gaya|nahi rahe|guzar gaye|died|dead|death|मौत|मर गए|नहीं रहे|गुज़र गए/i,
  },
  {
    key: "injurySeverity",
    value: "life_threatening",
    pattern:
      /icu|ventilator|behosh|bey?hosh|unconscious|coma|critical|jaan ka khatra|बेहोश|आईसीयू|वेंटिलेटर|हालत गंभीर/i,
  },
  {
    key: "injurySeverity",
    value: "grievous",
    pattern:
      /toot (gayi|gaya|gaye)|tut (gayi|gaya)|fracture|haddi|operation|टूट (गई|गया|गए)|फ्रैक्चर|हड्डी|ऑपरेशन|broken|broke (his|her|their)/i,
  },
  {
    key: "injurySeverity",
    value: "minor",
    pattern: /halki chot|thodi chot|kharonch|scratch|minor|हल्की चोट|खरोंच/i,
  },
  // How the injured person was travelling.
  {
    key: "victimRole",
    value: "cyclist",
    pattern: /cycle chala|cycling|साइकिल चला/i,
  },
  {
    key: "victimRole",
    value: "driver",
    pattern:
      /chala (rahe|raha|rahi) (the|tha|thi)|चला (रहे|रहा|रही) (थे|था|थी)|was (driving|riding)|were (driving|riding)/i,
  },
  {
    key: "victimRole",
    value: "pillion",
    pattern: /peeche baith|pichhe baith|pillion|पीछे बैठ/i,
  },
  {
    key: "victimRole",
    value: "pedestrian",
    pattern:
      /paidal|sadak paar|road (cross|paar)|पैदल|सड़क पार|walking|pedestrian|crossing the road/i,
  },
  {
    key: "victimRole",
    value: "passenger",
    pattern:
      /(bus|auto|car|gaadi|taxi) mein (baithe|the|ja rahe)|passenger|सवारी|(बस|ऑटो|कार|गाड़ी) में (बैठे|थे)/i,
  },
  // The injured person's own vehicle.
  {
    key: "victimVehicleType",
    value: "two_wheeler",
    pattern:
      /\b(apni |unki )?(bike|scooty|scooter|motorcycle|two[- ]wheeler|activa)\b|बाइक|स्कूटी|स्कूटर|मोटरसाइकिल/i,
  },
  {
    key: "victimIsRegisteredOwner",
    value: true,
    pattern:
      /(unki|apni|khud ki|उनकी|अपनी) (apni |अपनी )?(hai|thi|है|थी)|apni (bike|gaadi|car|scooty)|their own|his own|her own/i,
  },
  {
    key: "victimHasValidLicence",
    value: false,
    pattern: /licen[cs]e nahi|licen[cs]e (bhi )?nahi (hai|tha)|लाइसेंस नहीं|no (driving )?licen[cs]e/i,
  },
  {
    key: "victimHasValidLicence",
    value: true,
    pattern:
      /licen[cs]e (bhi )?(hai|tha)|लाइसेंस (भी )?(है|था)|ha(s|d) (a |his |her )?(driving )?licen[cs]e/i,
  },
  {
    key: "victimVehicleInsured",
    value: true,
    pattern: /(insurance|bima|बीमा|इंश्योरेंस) (bhi )?(hai|tha|है|था)|is insured/i,
  },
  // The FIR. Upper case only: lower-case "fir" is Hinglish for "phir" (again).
  {
    key: "firFiled",
    value: false,
    pattern:
      /\bFIR (abhi |abhi tak |tak )?(nahi|nahin|not|isn't|hasn't|नहीं)|\bFIR (has|is|was|had) not|(not|n't|never)( yet)?( been)? (file|filed|register|registered|lodge|lodged|do|done)( yet)?( an| the| any| a)? FIR|(abhi tak|abhi) (koi )?FIR nahi|[Nn]o FIR|(एफआईआर|FIR) (अभी )?(तक )?नहीं/,
  },
  {
    key: "firFiled",
    value: true,
    pattern:
      /\bFIR (ho gayi|ho gai|ho chuki|kar di|karwa di|darj|likh|(is |was |has been )?(filed|registered))|filed (an |the )?FIR|(एफआईआर|FIR) (हो गई|दर्ज)/,
  },
  {
    key: "pmsbyDebitSeen",
    value: true,
    pattern: /pmsby|20 (rupaye|rupees|rs) (kata|kate|cut|debit)|20 रुपये कटे/i,
  },
];

const COLOURS =
  "safed|white|kaala|kala|black|laal|lal|red|neela|nila|blue|peela|yellow|hara|green|silver|grey|सफ़ेद|सफेद|काला|काली|लाल|नीला|नीली|पीला|पीली|हरा|हरी";
const VEHICLES =
  "truck|lorry|bus|car|gaadi|auto|tempo|tractor|jeep|dumper|tanker|bike|scooty|ट्रक|लॉरी|बस|कार|गाड़ी|ऑटो|टेम्पो|ट्रैक्टर|जीप|डंपर";
/** "ek safed truck ne", "a white truck hit": the vehicle that did the hitting. */
const OFFENDER = new RegExp(
  `((?:${COLOURS})\\s+)?(?:${VEHICLES})(?=\\s+(?:ne|se|वाले|ने|hit|hits|ran|did|knocked|banged))`,
  "i",
);
/** Indian plates: "KA 05", "KA-05-AB-1234". */
const PLATE = /\b([A-Z]{2})[\s-]?(\d{1,2})(?:[\s-]?([A-Z]{1,3}))?(?:[\s-]?(\d{1,4}))?\b/;

const CITIES =
  /\b(Bengaluru|Bangalore|Delhi|New Delhi|Mumbai|Pune|Hyderabad|Chennai|Kolkata|Jaipur|Lucknow|Ahmedabad|Patna|Bhopal|Indore|Nagpur|Mysuru|Mysore|Gurugram|Noida)\b/i;
const ROAD = /\b([A-Z][a-z]+(?: [A-Z][a-z]+)? (?:Road|Marg|Highway|Flyover|Chowk|Circle|Nagar))\b/;

const RELATION: [RegExp, string][] = [
  [/mere pati|मेरे पति|my husband/i, "wife"],
  [/meri patni|meri wife|मेरी पत्नी|my wife/i, "husband"],
  [/mera bhai|mere bhai|मेरा भाई|मेरे भाई|my brother/i, "sibling"],
  [/mera beta|mere bete|मेरा बेटा|my son/i, "parent"],
  [/mere papa|mere pita|मेरे पापा|मेरे पिता|my father/i, "child"],
];
const NAME =
  /(?:[Mm]ere pati|[Mm]eri patni|[Mm]era bhai|[Mm]ere bhai|[Mm]era beta|[Mm]ere bete|[Mm]ere papa|naam|[Mm]y husband|[Mm]y brother|[Mm]y son|[Mm]y father)\s+([A-Z][a-z]{2,20})\b/;

const TIME =
  /(raat|subah|shaam|sham|dopahar|रात|सुबह|शाम|दोपहर)?\s*(?:ke|को|के|at|around|about|lagbhag|करीब)?\s*(\d{1,2})(?:[:.](\d{2}))?\s*(baje|बजे|am|pm|a\.m\.|p\.m\.)/gi;
const HOSPITAL_WORDS = /aspatal|hospital|अस्पताल|admit|bharti|bharti|भर्ती|pahunch|पहुँच|पहुंच/i;

const YES = /^(haan|han|ha|ji|ji haan|yes|haa|हाँ|हां|जी|जी हाँ)[\s.!।]*$/i;
const NO = /^(nahi|nahin|na|no|नहीं|नही)\b/i;
const DONT_KNOW = /pata nahi|nahi pata|malum nahi|नहीं पता|पता नहीं|don'?t know|not sure/i;

const DEVANAGARI = /[ऀ-ॿ]/;
/** Words that are Hindi in Roman letters. "the" (थे) is left out: every English sentence has it. */
const HINGLISH =
  /\b(hai|tha|thi|ka|ki|ke|ne|se|mein|baje|nahi|gaya|gayi|raat|pe|aur|hua|unki|mere|meri)\b/gi;

function detectLanguage(text: string): Language {
  if (DEVANAGARI.test(text)) return "hi";
  // Two Hindi words, not one: "Ka" or "pe" can turn up in an English sentence.
  return (text.match(HINGLISH)?.length ?? 0) >= 2 ? "hinglish" : "en";
}

/** India time as an ISO string. */
function istIso(ms: number): string {
  return `${new Date(ms + 330 * 60_000).toISOString().slice(0, 19)}+05:30`;
}

/** The hour on a 24-hour clock, from "raat 9" or "9 pm"; null when it could be either. */
function hour24(hour: number, part: string): number | null {
  const p = part.toLowerCase();
  if (/raat|रात/.test(p)) return hour === 12 ? 0 : hour <= 5 ? hour : hour + 12;
  if (/shaam|sham|शाम|dopahar|दोपहर|pm|p\.m\./.test(p)) return hour === 12 ? 12 : hour + 12;
  if (/subah|सुबह|am|a\.m\./.test(p)) return hour === 12 ? 0 : hour;
  return null;
}

/** The latest moment at that clock time that is not in the future. */
function lastOccurrence(hour: number | null, rawHour: number, minute: number, now: Date): string {
  const candidates = hour === null ? [rawHour % 12, (rawHour % 12) + 12] : [hour];
  const nowIst = new Date(now.getTime() + 330 * 60_000);
  const best = candidates
    .map((h) => {
      let at = Date.UTC(
        nowIst.getUTCFullYear(),
        nowIst.getUTCMonth(),
        nowIst.getUTCDate(),
        h,
        minute,
      );
      at -= 330 * 60_000;
      if (at > now.getTime()) at -= 24 * 60 * 60_000;
      return at;
    })
    .sort((a, b) => b - a)[0]!;
  return istIso(best);
}

function clauseAround(text: string, index: number): string {
  const start = Math.max(
    0,
    ...[".", "।", "!", "?", ","].map((c) => text.lastIndexOf(c, index) + 1),
  );
  const ends = [".", "।", "!", "?", ","].map((c) => text.indexOf(c, index)).filter((i) => i >= 0);
  return text.slice(start, ends.length ? Math.min(...ends) : text.length);
}

function times(text: string, now: Date): Fact[] {
  const out: Fact[] = [];
  for (const m of text.matchAll(TIME)) {
    const rawHour = Number(m[2]);
    const minute = m[3] ? Number(m[3]) : 0;
    if (rawHour > 23 || minute > 59) continue;
    const part = `${m[1] ?? ""} ${m[4] ?? ""}`;
    const hour = rawHour > 12 ? rawHour : hour24(rawHour, part);
    const key: FactKey = HOSPITAL_WORDS.test(clauseAround(text, m.index))
      ? "hospitalAdmissionTime"
      : "accidentTime";
    if (out.some((f) => f.key === key)) continue;
    out.push({
      key,
      value: lastOccurrence(hour, rawHour, minute, now),
      confidence: hour === null ? 0.65 : SURE,
      quote: m[0].trim(),
    });
  }
  return inOrder(out, now);
}

const DAY_MS = 24 * 60 * 60_000;

/**
 * Both times in one story: the hospital comes after the accident. "Raat 9:40
 * ... raat 12:30 hospital" told at 10 PM means the accident was last night.
 */
function inOrder(found: Fact[], now: Date): Fact[] {
  const accident = found.find((f) => f.key === "accidentTime");
  const hospital = found.find((f) => f.key === "hospitalAdmissionTime");
  if (!accident || !hospital) return found;
  const a = Date.parse(accident.value as string);
  const h = Date.parse(hospital.value as string);
  if (h >= a) return found;
  if (h + DAY_MS <= now.getTime()) hospital.value = istIso(h + DAY_MS);
  else accident.value = istIso(a - DAY_MS);
  return found;
}

function answerToPending(text: string, state: CaseState): { fact?: Fact; unknown?: FactKey } {
  const pending = state.pendingQuestion;
  if (!pending || pending.isConfirmation) return {};
  const said = text.trim();
  if (DONT_KNOW.test(said)) return { unknown: pending.factKey };
  if (said.split(/\s+/).length > 6) return {};
  const quote = said.replace(/[\s.!।]+$/, "") || said;
  if (pending.factKey === "offendingVehicleIdentified" && NO.test(said)) {
    return { fact: { key: pending.factKey, value: "no", confidence: SURE, quote } };
  }
  const isBoolean = FACT_VALUE_SCHEMAS[pending.factKey].safeParse(true).success;
  if (!isBoolean) return {};
  if (YES.test(said))
    return { fact: { key: pending.factKey, value: true, confidence: SURE, quote } };
  if (NO.test(said))
    return { fact: { key: pending.factKey, value: false, confidence: SURE, quote } };
  return {};
}

export function matchStory(text: string, state: CaseState, now: Date): ExtractorOutput {
  const facts: Fact[] = [];
  const add = (fact: Fact) => {
    if (!facts.some((f) => f.key === fact.key)) facts.push(fact);
  };

  const pending = answerToPending(text, state);
  if (pending.fact) add(pending.fact);

  for (const rule of RULES) {
    const m = rule.pattern.exec(text);
    if (m)
      add({ key: rule.key, value: rule.value, confidence: rule.confidence ?? SURE, quote: m[0] });
  }

  const plate = PLATE.exec(text);
  if (plate) {
    const [, letters, district, series, digits] = plate;
    const full = Boolean(series && digits && digits.length === 4);
    add({
      key: "offendingVehicleNumber",
      value: `${letters}${district!.padStart(2, "0")}${series ?? ""}${digits ?? ""}${full ? "" : "*"}`,
      confidence: SURE,
      quote: plate[0],
    });
    // A number beats "bhaag gaya": part of it can still trace the vehicle.
    const i = facts.findIndex((f) => f.key === "offendingVehicleIdentified");
    const identified: Fact = {
      key: "offendingVehicleIdentified",
      value: full ? "yes" : "partial",
      confidence: SURE,
      quote: plate[0],
    };
    if (i >= 0) facts[i] = identified;
    else facts.push(identified);
  }

  const offender = OFFENDER.exec(text);
  if (offender)
    add({
      key: "offendingVehicleDescription",
      value: offender[0],
      confidence: SURE,
      quote: offender[0],
    });

  for (const t of times(text, now)) add(t);

  const city = CITIES.exec(text);
  const road = ROAD.exec(text);
  if (city || road) {
    add({
      key: "accidentPlace",
      value: { ...(city ? { city: city[1] } : {}), ...(road ? { area: road[1] } : {}) },
      confidence: SURE,
      quote: (road ?? city)![0],
    });
  }

  for (const [pattern, relation] of RELATION) {
    const m = pattern.exec(text);
    if (m) {
      add({ key: "reporterRelation", value: relation, confidence: SURE, quote: m[0] });
      break;
    }
  }
  const name = NAME.exec(text);
  if (name) add({ key: "victimName", value: name[1], confidence: SURE, quote: name[0] });

  const age = /(\d{1,2})\s*(saal|sal|years?|yrs|साल|वर्ष)/i.exec(text);
  if (age) add({ key: "victimAge", value: Number(age[1]), confidence: SURE, quote: age[0] });

  return {
    facts,
    userSaidUnknown: pending.unknown ? [pending.unknown] : [],
    language: detectLanguage(text),
    distressLevel: "medium",
  };
}
