import type { FactKey } from "@/domain/facts";
import type { Language } from "@/domain/language";

/**
 * The Ramesh case (CLAUDE.md section 10), as Sunita tells it in Hinglish.
 * Each turn holds what the speech service would hear and what the extractor
 * and reply models would answer, so keyless demo mode runs the real pipeline.
 *
 * Story time starts at 02:40 IST on 29 Nov 2026, about three hours after the
 * accident; the demo case runs on that clock wherever and whenever it is opened.
 */
export const DEMO_STORY_START = "2026-11-29T02:40:00+05:30";

type ExtractedFact = { key: FactKey; value: unknown; confidence: number; quote: string };

export type DemoTurn = {
  id: string;
  transcript: string;
  language: Language;
  /** Minutes after the story start when this is said (used by tests and auto-play). */
  atMinute: number;
  extraction: {
    facts: ExtractedFact[];
    userSaidUnknown: FactKey[];
    language: Language;
    distressLevel: "low" | "medium" | "high";
  };
  /** The cached reply, valid only if the planner asks this question after the turn. */
  reply: { question: FactKey | null; speech: string; display: string } | null;
};

export const RAMESH_TURNS: DemoTurn[] = [
  {
    id: "t1",
    atMinute: 1,
    language: "hinglish",
    transcript:
      "Mere husband Ramesh Kumar ka accident ho gaya. Main unki wife Sunita hoon. Raat ko 9:40 ke aas paas Bangalore mein Hosur Road pe woh apni scooty chala rahe the. Ek safed truck ne peeche se maara aur ruka nahi, bhaag gaya.",
    extraction: {
      facts: [
        {
          key: "victimName",
          value: "Ramesh Kumar",
          confidence: 0.95,
          quote: "Mere husband Ramesh Kumar",
        },
        {
          key: "reporterRelation",
          value: "wife",
          confidence: 0.95,
          quote: "Main unki wife Sunita hoon",
        },
        {
          key: "accidentTime",
          value: "2026-11-28T21:40:00+05:30",
          confidence: 0.8,
          quote: "Raat ko 9:40 ke aas paas",
        },
        {
          key: "accidentPlace",
          value: { city: "Bengaluru", area: "Hosur Road" },
          confidence: 0.9,
          quote: "Bangalore mein Hosur Road pe",
        },
        {
          key: "victimRole",
          value: "driver",
          confidence: 0.9,
          quote: "woh apni scooty chala rahe the",
        },
        {
          key: "victimVehicleType",
          value: "two_wheeler",
          confidence: 0.9,
          quote: "apni scooty chala rahe the",
        },
        {
          key: "offendingVehicleDescription",
          value: "white truck",
          confidence: 0.85,
          quote: "Ek safed truck ne peeche se maara",
        },
      ],
      userSaidUnknown: [],
      language: "hinglish",
      distressLevel: "high",
    },
    reply: {
      question: "firFiled",
      speech:
        "Aap fikar mat kijiye, hum saath hain. Ramesh ji ko 18 ghante ke andar hospital mein bharti karana zaroori hai, tabhi ilaaj muft hoga. Kya police mein FIR ho gayi hai?",
      display:
        "Aap fikar mat kijiye, hum saath hain. Samajh gaye: raat 9:40 ke aas paas Hosur Road pe safed truck ne takkar maari. Ramesh ji ko 18 ghante ke andar hospital mein bharti karana zaroori hai, tabhi ilaaj muft hoga. Kya police mein FIR ho gayi hai?",
    },
  },
  {
    id: "t2",
    atMinute: 3,
    language: "hinglish",
    transcript:
      "Nahi, abhi FIR nahi hui. Hum seedha hospital aaye, saade baarah baje pahunche the. Pair ki haddi toot gayi hai, doctor bole jaan ko khatra nahi hai.",
    extraction: {
      facts: [
        { key: "firFiled", value: false, confidence: 0.95, quote: "Nahi, abhi FIR nahi hui" },
        {
          key: "hospitalAdmissionTime",
          value: "2026-11-29T00:30:00+05:30",
          confidence: 0.8,
          quote: "saade baarah baje pahunche the",
        },
        {
          key: "injurySeverity",
          value: "grievous",
          confidence: 0.9,
          quote: "Pair ki haddi toot gayi hai, doctor bole jaan ko khatra nahi hai",
        },
      ],
      userSaidUnknown: [],
      language: "hinglish",
      distressLevel: "medium",
    },
    reply: {
      question: "offendingVehicleIdentified",
      speech:
        "Achhi baat hai, woh samay pe hospital pahunch gaye. Muft ilaaj ka haq banta hai, ₹1.5 lakh tak. Aaj hi police mein FIR karwaiye. Truck ka number kisi ne dekha?",
      display:
        "Achhi baat hai, woh samay pe hospital pahunch gaye. Muft ilaaj ka haq banta hai, ₹1,50,000 tak. Aaj hi police mein FIR karwaiye. Jis truck ne takkar maari, uska number kisi ne dekha?",
    },
  },
  {
    id: "t3",
    atMinute: 5,
    language: "hinglish",
    transcript:
      "Nahi, humne number nahi dekha. Par wahan ek chai wale bhaiya the, unhone shayad dekha tha.",
    extraction: {
      facts: [
        {
          key: "offendingVehicleIdentified",
          value: "no",
          confidence: 0.75,
          quote: "Nahi, humne number nahi dekha",
        },
      ],
      userSaidUnknown: [],
      language: "hinglish",
      distressLevel: "medium",
    },
    reply: {
      question: "victimIsRegisteredOwner",
      speech:
        "Koi baat nahi, chai wale bhaiya ki baat bahut kaam aayegi. Kya scooty Ramesh ji ke apne naam pe hai?",
      display:
        "Koi baat nahi, chai wale bhaiya ki baat bahut kaam aayegi. Kya scooty Ramesh ji ke apne naam pe hai?",
    },
  },
  {
    id: "t4",
    atMinute: 7,
    language: "hinglish",
    transcript:
      "Haan, scooty unke apne naam pe hai. Insurance bhi hai, aur unka licence bhi hai. Woh 34 saal ke hain.",
    extraction: {
      facts: [
        {
          key: "victimIsRegisteredOwner",
          value: true,
          confidence: 0.9,
          quote: "Haan, scooty unke apne naam pe hai",
        },
        { key: "victimVehicleInsured", value: true, confidence: 0.85, quote: "Insurance bhi hai" },
        {
          key: "victimHasValidLicence",
          value: true,
          confidence: 0.9,
          quote: "unka licence bhi hai",
        },
        { key: "victimAge", value: 34, confidence: 0.95, quote: "Woh 34 saal ke hain" },
      ],
      userSaidUnknown: [],
      language: "hinglish",
      distressLevel: "low",
    },
    reply: {
      question: "policeConfirmationDone",
      speech:
        "Theek hai, yeh sab kaam aayega. Kya hospital ne bataya ki police ne system pe confirm kar diya hai?",
      display:
        "Theek hai, licence aur insurance ki baat kaam aayegi. Kya hospital ne bataya ki police ne system pe confirm kar diya hai?",
    },
  },
  {
    id: "t5",
    atMinute: 9,
    language: "hinglish",
    transcript: "Pata nahi, hospital waalon ne kuch nahi bataya. Unka SBI mein khata hai.",
    extraction: {
      facts: [
        {
          key: "victimHasBankAccount",
          value: true,
          confidence: 0.9,
          quote: "Unka SBI mein khata hai",
        },
      ],
      userSaidUnknown: ["policeConfirmationDone"],
      language: "hinglish",
      distressLevel: "low",
    },
    reply: {
      question: "pmsbyDebitSeen",
      speech: "Koi baat nahi. Passbook ya SMS mein ₹20 ka PMSBY wala kata hua dikhta hai?",
      display:
        "Koi baat nahi. Ek aur cheez: passbook ya SMS mein ₹20 ka PMSBY wala kata hua dikhta hai?",
    },
  },
  {
    id: "t6",
    atMinute: 11,
    language: "hinglish",
    transcript: "Woh 20 rupaye wala kata? Mujhe pata nahi, passbook ghar pe hai.",
    extraction: {
      facts: [],
      userSaidUnknown: ["pmsbyDebitSeen"],
      language: "hinglish",
      distressLevel: "low",
    },
    reply: {
      question: "permanentDisabilityKnown",
      speech:
        "Theek hai, passbook baad mein dekh lijiye. Kya doctor ne kaha ki koi hamesha ki takleef reh sakti hai?",
      display:
        "Theek hai, passbook baad mein dekh lijiye. Kya doctor ne kaha ki koi hamesha ki takleef reh sakti hai?",
    },
  },
];
