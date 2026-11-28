import type { FactKey } from "@/domain/facts";
import type { Language } from "@/domain/language";

/**
 * The tea-stall owner on Hosur Road, speaking Kannada with some Hindi, and
 * the cached WITNESS model answer for that recording.
 */
export const RAMESH_WITNESS = [
  {
    id: "g1",
    language: "kn" as Language,
    atMinute: 15,
    durationSec: 34,
    transcript:
      "ನಾನು ಇಲ್ಲೇ ಟೀ ಅಂಗಡಿ ನಡೆಸ್ತೀನಿ. ರಾತ್ರಿ ಒಂಬತ್ತೂವರೆ ಹತ್ತಿರ ಒಂದು ಬಿಳಿ ಲಾರಿ ಸ್ಕೂಟರ್‌ಗೆ ಹಿಂದಿನಿಂದ ಗುದ್ದಿತು. Number KA 05 ಇಂದ ಶುರು ಆಗಿತ್ತು, ಬಾಕಿ ನೋಡಲಿಲ್ಲ. गाड़ी रुकी नहीं, बहुत तेज़ भागी, Silk Board ಕಡೆ ಹೋಯ್ತು.",
    output: {
      transcriptClean:
        "ನಾನು ಇಲ್ಲೇ ಟೀ ಅಂಗಡಿ ನಡೆಸ್ತೀನಿ. ರಾತ್ರಿ ಒಂಬತ್ತೂವರೆ ಹತ್ತಿರ ಒಂದು ಬಿಳಿ ಲಾರಿ ಸ್ಕೂಟರ್‌ಗೆ ಹಿಂದಿನಿಂದ ಗುದ್ದಿತು. Number KA 05 ಇಂದ ಶುರು ಆಗಿತ್ತು, ಬಾಕಿ ನೋಡಲಿಲ್ಲ. गाड़ी रुकी नहीं, बहुत तेज़ भागी, Silk Board ಕಡೆ ಹೋಯ್ತು.",
      translationEn:
        "I run a tea shop right here. At around half past nine at night, a white lorry hit the scooter from behind. The number started with KA 05; I did not see the rest. The vehicle did not stop, it went off very fast, towards Silk Board.",
      vehicle: {
        type: "truck",
        colour: "white",
        make: null,
        numberPartial: "KA05*",
        direction: "towards Silk Board",
        speedImpression: "very fast",
      },
      event:
        "A white lorry hit a scooter from behind at around half past nine at night and drove away without stopping.",
      witnessDetails: { nameIfGiven: null, phoneIfGiven: null, role: "tea stall owner" },
      quotes: {
        type: "ಬಿಳಿ ಲಾರಿ",
        colour: "ಬಿಳಿ ಲಾರಿ",
        numberPartial: "Number KA 05 ಇಂದ ಶುರು ಆಗಿತ್ತು",
        direction: "Silk Board ಕಡೆ ಹೋಯ್ತು",
        speedImpression: "बहुत तेज़ भागी",
      },
    },
  },
] as const;

type DiaryFact = { key: FactKey; value: unknown; confidence: number; quote: string };

/** Two spoken diary notes from the next morning, with cached EXTRACTOR answers. */
export const RAMESH_DIARY: {
  id: string;
  language: Language;
  atMinute: number;
  transcript: string;
  extraction: {
    facts: DiaryFact[];
    userSaidUnknown: FactKey[];
    language: Language;
    distressLevel: "low";
  };
}[] = [
  {
    id: "k1",
    language: "hinglish",
    atMinute: 30,
    transcript:
      "Madiwala police station mein FIR ho gayi. FIR number 0412/2026 hai. Unhone truck ka KA 05 wala number aur chai wale bhaiya ki baat bhi likhi.",
    extraction: {
      facts: [
        {
          key: "firFiled",
          value: true,
          confidence: 0.95,
          quote: "Madiwala police station mein FIR ho gayi",
        },
        {
          key: "policeStation",
          value: "Madiwala police station",
          confidence: 0.9,
          quote: "Madiwala police station mein FIR ho gayi",
        },
        {
          key: "firNumber",
          value: "0412/2026",
          confidence: 0.9,
          quote: "FIR number 0412/2026 hai",
        },
      ],
      userSaidUnknown: [],
      language: "hinglish",
      distressLevel: "low",
    },
  },
  {
    id: "k2",
    language: "hinglish",
    atMinute: 40,
    transcript:
      "Hospital waalon ne bataya ki police ne PM-RAHAT wala confirmation system pe kar diya hai.",
    extraction: {
      facts: [
        {
          key: "policeConfirmationDone",
          value: true,
          confidence: 0.85,
          quote: "police ne PM-RAHAT wala confirmation system pe kar diya hai",
        },
      ],
      userSaidUnknown: [],
      language: "hinglish",
      distressLevel: "low",
    },
  },
];
