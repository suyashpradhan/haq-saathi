import { describe, expect, it } from "vitest";
import { messages, UI_LANGUAGES } from "@/i18n";

describe("i18n", () => {
  it("every UI language has the same keys as Hindi, all non-empty", () => {
    const reference = Object.keys(messages.hi).sort();
    for (const lang of UI_LANGUAGES) {
      expect(Object.keys(messages[lang]).sort()).toEqual(reference);
      for (const value of Object.values(messages[lang])) {
        expect(value.trim().length).toBeGreaterThan(0);
      }
    }
  });
});
