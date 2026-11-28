import type { Messages } from "./types";

export const en = {
  appName: "Haq Saathi",
  appNameNative: "हक़ साथी",
  tagline: "After an accident, your rights.",
  micLabel: "Tell us what happened",
  micHint: "Hindi, English, or your own language",
  micComingSoon: "The mic turns on in the next step",
  demoLink: "See the demo case",
  reassurance: "You are not alone. Let us go one step at a time.",
} as const satisfies Messages;
