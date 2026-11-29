import type { Language } from "@/domain/language";
import { formatIstDateTime, readablePlate } from "@/i18n/format";
import { HIT_AND_RUN, PM_RAHAT } from "@/rules/entitlements";
import { formatInr } from "@/rules/money";
import type { ScriptId } from "@/rules/types";
import type { ScriptContext } from "./context";

export type Phrases = Record<Language, string>;
/** One sentence in every language, or null when the fact it needs is unknown. */
type Line = (c: ScriptContext) => Phrases | null;

const at = (iso: string | null, lang: Language) => (iso ? formatIstDateTime(iso, lang) : null);

function each(build: (lang: Language) => string): Phrases {
  return { hinglish: build("hinglish"), hi: build("hi"), en: build("en"), kn: build("kn") };
}

const accidentWhenWhere: Line = (c) => {
  if (!c.accidentAt && !c.place) return null;
  return each((l) => {
    const t = at(c.accidentAt, l);
    const p = c.place;
    switch (l) {
      case "hinglish":
        return `Accident${t ? ` ${t} ko` : ""}${p ? ` ${p} par` : ""} hua tha.`;
      case "hi":
        return `हादसा${t ? ` ${t} को` : ""}${p ? ` ${p} पर` : ""} हुआ था।`;
      case "en":
        return `The accident happened${p ? ` on ${p}` : ""}${t ? ` at ${t}` : ""}.`;
      case "kn":
        return `ಅಪಘಾತ${p ? ` ${p} ನಲ್ಲಿ` : ""}${t ? ` ${t} ಕ್ಕೆ` : ""} ಆಯಿತು.`;
    }
  });
};

const hospitalPmRahat: Line[] = [
  (c) => {
    const n = c.victimName;
    return {
      hinglish: n
        ? `Namaste. Patient ${n} ka road accident hua hai.`
        : "Namaste. Is patient ka road accident hua hai.",
      hi: n ? `नमस्ते। मरीज़ ${n} का सड़क हादसा हुआ है।` : "नमस्ते। इस मरीज़ का सड़क हादसा हुआ है।",
      en: n
        ? `Hello. The patient, ${n}, was in a road accident.`
        : "Hello. This patient was in a road accident.",
      kn: n ? `ನಮಸ್ಕಾರ. ರೋಗಿ ${n} ಅವರಿಗೆ ರಸ್ತೆ ಅಪಘಾತ ಆಗಿದೆ.` : "ನಮಸ್ಕಾರ. ಈ ರೋಗಿಗೆ ರಸ್ತೆ ಅಪಘಾತ ಆಗಿದೆ.",
    };
  },
  (c) => {
    if (!c.accidentAt) return null;
    return each((l) => {
      const t = at(c.accidentAt, l);
      const a = at(c.admittedAt, l);
      switch (l) {
        case "hinglish":
          return `Accident ${t} ko hua${a ? `, aur yahan ${a} ko bharti hue` : ""}.`;
        case "hi":
          return `हादसा ${t} को हुआ${a ? `, और यहाँ ${a} को भर्ती हुए` : ""}।`;
        case "en":
          return `The accident was at ${t}${a ? `, and they were admitted here at ${a}` : ""}.`;
        case "kn":
          return `ಅಪಘಾತ ${t} ಕ್ಕೆ ಆಯಿತು${a ? `, ಇಲ್ಲಿ ${a} ಕ್ಕೆ ದಾಖಲಾದರು` : ""}.`;
      }
    });
  },
  () => ({
    hinglish: "Kripya inka ilaaj PM-RAHAT cashless yojana mein register kijiye.",
    hi: "कृपया इनका इलाज PM-RAHAT कैशलेस योजना में दर्ज कीजिए।",
    en: "Please register this treatment under the PM-RAHAT cashless scheme.",
    kn: "ದಯವಿಟ್ಟು ಈ ಚಿಕಿತ್ಸೆಯನ್ನು PM-RAHAT ಕ್ಯಾಶ್‌ಲೆಸ್ ಯೋಜನೆಯಲ್ಲಿ ನೋಂದಾಯಿಸಿ.",
  }),
  () => {
    const amt = formatInr(PM_RAHAT.maxCover);
    const d = PM_RAHAT.coverDays;
    return {
      hinglish: `Is yojana mein accident se ${d} din tak ${amt} tak ka ilaaj muft hai.`,
      hi: `इस योजना में हादसे से ${d} दिन तक ${amt} तक का इलाज मुफ़्त है।`,
      en: `It covers treatment up to ${amt} for ${d} days from the accident.`,
      kn: `ಈ ಯೋಜನೆಯಲ್ಲಿ ಅಪಘಾತದಿಂದ ${d} ದಿನಗಳವರೆಗೆ ${amt} ವರೆಗೆ ಚಿಕಿತ್ಸೆ ಉಚಿತ.`,
    };
  },
  () => ({
    hinglish: "Police confirmation ke liye kripya thane ko bhi suchit kar dijiye.",
    hi: "पुलिस पुष्टि के लिए कृपया थाने को भी सूचना दे दीजिए।",
    en: "Please also inform the police so they can confirm it on the system.",
    kn: "ಪೊಲೀಸ್ ದೃಢೀಕರಣಕ್ಕಾಗಿ ದಯವಿಟ್ಟು ಠಾಣೆಗೂ ತಿಳಿಸಿ.",
  }),
];

const farWithin = (): Phrases => {
  const m = HIT_AND_RUN.farToClaimsOfficerMonths;
  return {
    hinglish: `First Accident Report ${m} mahine ke andar Claims Enquiry Officer ko bhejni hoti hai.`,
    hi: `First Accident Report ${m} महीने के अंदर क्लेम जाँच अधिकारी को भेजनी होती है।`,
    en: `The First Accident Report must reach the Claims Enquiry Officer within ${m} month.`,
    kn: `First Accident Report ಅನ್ನು ${m} ತಿಂಗಳೊಳಗೆ Claims Enquiry Officer ಗೆ ಕಳುಹಿಸಬೇಕು.`,
  };
};

const policeFirHitAndRun: Line[] = [
  () => ({
    hinglish: "Namaste. Mujhe hit-and-run accident ki FIR darj karwani hai.",
    hi: "नमस्ते। मुझे हिट-एंड-रन हादसे की FIR दर्ज करवानी है।",
    en: "Hello. I need to file an FIR for a hit-and-run accident.",
    kn: "ನಮಸ್ಕಾರ. ಹಿಟ್-ಅಂಡ್-ರನ್ ಅಪಘಾತದ FIR ದಾಖಲಿಸಬೇಕು.",
  }),
  (c) =>
    each((l) => {
      const t = at(c.accidentAt, l);
      const p = c.place;
      switch (l) {
        case "hinglish":
          return `${c.victimName ?? "Ghayal vyakti"} ka accident${t ? ` ${t} ko` : ""}${p ? ` ${p} par` : ""} hua.`;
        case "hi":
          return `${c.victimName ?? "घायल व्यक्ति"} का हादसा${t ? ` ${t} को` : ""}${p ? ` ${p} पर` : ""} हुआ।`;
        case "en":
          return `${c.victimName ?? "The injured person"} was hit${p ? ` on ${p}` : ""}${t ? ` at ${t}` : ""}.`;
        case "kn":
          return `${c.victimName ?? "ಗಾಯಾಳು"} ಅವರಿಗೆ${p ? ` ${p} ನಲ್ಲಿ` : ""}${t ? ` ${t} ಕ್ಕೆ` : ""} ಅಪಘಾತ ಆಯಿತು.`;
      }
    }),
  (c) =>
    c.vehicle
      ? {
          hinglish: `Ek ${c.vehicle} ne takkar maari aur ruki nahi.`,
          hi: `एक ${c.vehicle} ने टक्कर मारी और रुकी नहीं।`,
          en: `A ${c.vehicle} hit them and did not stop.`,
          kn: `ಒಂದು ${c.vehicle} ಡಿಕ್ಕಿ ಹೊಡೆದು ನಿಲ್ಲದೆ ಹೋಯಿತು.`,
        }
      : {
          hinglish: "Takkar maarne wali gaadi ruki nahi.",
          hi: "टक्कर मारने वाली गाड़ी रुकी नहीं।",
          en: "The vehicle that hit them did not stop.",
          kn: "ಡಿಕ್ಕಿ ಹೊಡೆದ ಗಾಡಿ ನಿಲ್ಲಲಿಲ್ಲ.",
        },
  (c) => {
    if (!c.plate) return null;
    const p = readablePlate(c.plate.text);
    return c.plate.partial
      ? {
          hinglish: `Gaadi ka number ${p} se shuru hota tha.`,
          hi: `गाड़ी का नंबर ${p} से शुरू होता था।`,
          en: `Its number started with ${p}.`,
          kn: `ಗಾಡಿಯ ನಂಬರ್ ${p} ಇಂದ ಶುರುವಾಗುತ್ತಿತ್ತು.`,
        }
      : {
          hinglish: `Gaadi ka number ${p} tha.`,
          hi: `गाड़ी का नंबर ${p} था।`,
          en: `Its number was ${p}.`,
          kn: `ಗಾಡಿಯ ನಂಬರ್ ${p}.`,
        };
  },
  (c) =>
    c.hasWitness
      ? {
          hinglish: "Ek gawah ne gaadi dekhi thi. Unki recording mere paas hai.",
          hi: "एक गवाह ने गाड़ी देखी थी। उनकी रिकॉर्डिंग मेरे पास है।",
          en: "A witness saw the vehicle. I have their recording.",
          kn: "ಒಬ್ಬ ಸಾಕ್ಷಿ ಗಾಡಿಯನ್ನು ನೋಡಿದ್ದಾರೆ. ಅವರ ರೆಕಾರ್ಡಿಂಗ್ ನನ್ನ ಬಳಿ ಇದೆ.",
        }
      : null,
  () => ({
    hinglish: "Kripya yeh sab FIR mein likhiye aur mujhe FIR ki copy dijiye.",
    hi: "कृपया यह सब FIR में लिखिए और मुझे FIR की कॉपी दीजिए।",
    en: "Please write all of this in the FIR and give me a copy.",
    kn: "ದಯವಿಟ್ಟು ಇದನ್ನೆಲ್ಲಾ FIR ನಲ್ಲಿ ಬರೆದು, ನನಗೆ ಅದರ ಪ್ರತಿ ಕೊಡಿ.",
  }),
  farWithin,
];

const policePmRahatConfirm: Line[] = [
  (c) => {
    const n = c.victimName;
    const h = c.hospital;
    return {
      hinglish: `Namaste. ${n ?? "Ek ghayal vyakti"}${h ? ` ${h} mein` : ""} PM-RAHAT muft ilaaj yojana mein bharti hain.`,
      hi: `नमस्ते। ${n ?? "एक घायल व्यक्ति"}${h ? ` ${h} में` : ""} PM-RAHAT मुफ़्त इलाज योजना में भर्ती हैं।`,
      en: `Hello. ${n ?? "An injured person"} is admitted${h ? ` at ${h}` : ""} under the PM-RAHAT free treatment scheme.`,
      kn: `ನಮಸ್ಕಾರ. ${n ?? "ಒಬ್ಬ ಗಾಯಾಳು"}${h ? ` ${h} ನಲ್ಲಿ` : ""} PM-RAHAT ಉಚಿತ ಚಿಕಿತ್ಸೆ ಯೋಜನೆಯಡಿ ದಾಖಲಾಗಿದ್ದಾರೆ.`,
    };
  },
  accidentWhenWhere,
  (c) =>
    c.firNumber
      ? {
          hinglish: `FIR number ${c.firNumber} hai.`,
          hi: `FIR नंबर ${c.firNumber} है।`,
          en: `The FIR number is ${c.firNumber}.`,
          kn: `FIR ನಂಬರ್ ${c.firNumber}.`,
        }
      : null,
  () => ({
    hinglish: "Kripya digital system par police confirmation kar dijiye.",
    hi: "कृपया डिजिटल सिस्टम पर पुलिस पुष्टि कर दीजिए।",
    en: "Please give the police confirmation on the digital system.",
    kn: "ದಯವಿಟ್ಟು ಡಿಜಿಟಲ್ ಸಿಸ್ಟಮ್‌ನಲ್ಲಿ ಪೊಲೀಸ್ ದೃಢೀಕರಣ ಮಾಡಿ.",
  }),
  (c) =>
    c.policeDeadline
      ? each((l) => {
          const d = at(c.policeDeadline, l);
          switch (l) {
            case "hinglish":
              return `Iski aakhri samay seema ${d} hai.`;
            case "hi":
              return `इसकी आख़िरी समय-सीमा ${d} है।`;
            case "en":
              return `The deadline is ${d}.`;
            case "kn":
              return `ಇದಕ್ಕೆ ಕೊನೆಯ ಸಮಯ ${d}.`;
          }
        })
      : null,
];

const policeFarRequest: Line[] = [
  (c) => {
    const tail = (fir: string, sep: string) =>
      `${c.firNumber ? `${sep}${fir} ${c.firNumber}` : ""}${c.policeStation ? `${sep}${c.policeStation}` : ""}`;
    return {
      hinglish: `Namaste. Yeh hit-and-run case hai${tail("FIR number", ", ")}.`,
      hi: `नमस्ते। यह हिट-एंड-रन केस है${tail("FIR नंबर", ", ")}।`,
      en: `Hello. This is a hit-and-run case${tail("FIR number", ", ")}.`,
      kn: `ನಮಸ್ಕಾರ. ಇದು ಹಿಟ್-ಅಂಡ್-ರನ್ ಪ್ರಕರಣ${tail("FIR ನಂಬರ್", ", ")}.`,
    };
  },
  () => ({
    hinglish:
      "Kripya First Accident Report Claims Enquiry Officer (SDM / Tehsildar) ko bhej dijiye.",
    hi: "कृपया First Accident Report क्लेम जाँच अधिकारी (SDM / तहसीलदार) को भेज दीजिए।",
    en: "Please send the First Accident Report to the Claims Enquiry Officer (SDM / Tehsildar).",
    kn: "ದಯವಿಟ್ಟು First Accident Report ಅನ್ನು Claims Enquiry Officer (SDM / ತಹಶೀಲ್ದಾರ್) ಗೆ ಕಳುಹಿಸಿ.",
  }),
  (c) =>
    c.farDeadline
      ? each((l) => {
          const d = at(c.farDeadline, l);
          switch (l) {
            case "hinglish":
              return `Iski samay seema ${d} hai.`;
            case "hi":
              return `इसकी समय-सीमा ${d} है।`;
            case "en":
              return `The deadline is ${d}.`;
            case "kn":
              return `ಇದರ ಕೊನೆಯ ದಿನಾಂಕ ${d}.`;
          }
        })
      : farWithin(),
  () => ({
    hinglish: "Us daftar ka pata bhi bata dijiye.",
    hi: "उस दफ़्तर का पता भी बता दीजिए।",
    en: "Please also tell me that office's address.",
    kn: "ಆ ಕಚೇರಿಯ ವಿಳಾಸವನ್ನೂ ತಿಳಿಸಿ.",
  }),
];

export const SCRIPT_LINES: Record<ScriptId, Line[]> = {
  hospital_pm_rahat: hospitalPmRahat,
  police_fir_hit_and_run: policeFirHitAndRun,
  police_pm_rahat_confirm: policePmRahatConfirm,
  police_far_request: policeFarRequest,
};
