import type { FactKey } from "@/domain/facts";
import type { UiLanguage } from "./index";
import { formatIstDateTime, readablePlate } from "./format";

type Pair = { hi: string; en: string };

const ENUM_LABELS: Record<string, Pair> = {
  driver: { hi: "गाड़ी चला रहे थे", en: "driving" },
  pillion: { hi: "पीछे बैठे थे", en: "riding pillion" },
  passenger: { hi: "सवारी थे", en: "a passenger" },
  pedestrian: { hi: "पैदल थे", en: "walking" },
  cyclist: { hi: "साइकिल पर थे", en: "cycling" },
  two_wheeler: { hi: "दोपहिया", en: "two-wheeler" },
  car: { hi: "कार", en: "car" },
  auto: { hi: "ऑटो", en: "auto" },
  truck: { hi: "ट्रक", en: "truck" },
  bus: { hi: "बस", en: "bus" },
  bicycle: { hi: "साइकिल", en: "bicycle" },
  none: { hi: "कोई नहीं", en: "none" },
  partial: { hi: "आधा पता है", en: "partly known" },
  minor: { hi: "हल्की चोट", en: "minor injury" },
  grievous: { hi: "गंभीर चोट", en: "grievous injury" },
  life_threatening: { hi: "जान को ख़तरा", en: "life-threatening" },
  death: { hi: "मृत्यु", en: "death" },
  unknown_yet: { hi: "अभी पता नहीं", en: "not known yet" },
  hinglish: { hi: "हिंग्लिश", en: "Hinglish" },
  hi: { hi: "हिंदी", en: "Hindi" },
  en: { hi: "अंग्रेज़ी", en: "English" },
  kn: { hi: "कन्नड़", en: "Kannada" },
};

const YES_NO: Record<"yes" | "no", Pair> = {
  yes: { hi: "हाँ", en: "yes" },
  no: { hi: "नहीं", en: "no" },
};

/** A stored fact value, as a family member would read it. */
export function formatFactValue(key: FactKey, value: unknown, lang: UiLanguage): string {
  if (typeof value === "boolean") return YES_NO[value ? "yes" : "no"][lang];
  if (typeof value === "number") return String(value);
  if (typeof value === "string") {
    if (/^\d{4}-\d{2}-\d{2}T/.test(value)) return formatIstDateTime(value, lang);
    if (key === "offendingVehicleNumber") {
      return value.includes("*") ? `${readablePlate(value)}…` : readablePlate(value);
    }
    if (value === "yes" || value === "no") return YES_NO[value][lang];
    return ENUM_LABELS[value]?.[lang] ?? value;
  }
  if (value && typeof value === "object") {
    return Object.values(value)
      .filter((v): v is string => typeof v === "string")
      .join(", ");
  }
  return "";
}
