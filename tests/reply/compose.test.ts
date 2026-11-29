import { describe, expect, it } from "vitest";
import { FACT_KEYS } from "@/domain/facts";
import { LANGUAGES } from "@/domain/language";
import { FixtureLLM } from "@/providers/llm";
import { composeReply, numbersAreLocked, templatedReply, type ReplyContext } from "@/reply/compose";
import { QUESTION_TEXT } from "@/reply/questions";
import { timeLeftText } from "@/reply/templates";

const ctx = (over: Partial<ReplyContext> = {}): ReplyContext => ({
  language: "hinglish",
  distressLevel: "low",
  understood: true,
  whatWeUnderstood: [{ fact: "Injury", value: "grievous", quote: "pair toot gaya" }],
  urgentAction: {
    id: "police_confirm_pm_rahat",
    text: "Police must confirm",
    timeLeft: "18 ghante",
  },
  nextQuestion: {
    factKey: "firFiled",
    text: QUESTION_TEXT.firFiled.hinglish,
    isConfirmation: false,
    whyItMatters: "A running deadline depends on this.",
  },
  lockedNumbers: ["time left: 18 ghante", "Free treatment: up to ₹1,50,000 (₹1.5 lakh)"],
  ...over,
});

const llmSaying = (speech: string) =>
  new FixtureLLM(new Map([["reply:k", { speech, display: speech }]]));

describe("reply composer", () => {
  it("has a question in every language for every fact", () => {
    for (const key of FACT_KEYS) {
      for (const lang of LANGUAGES)
        expect(QUESTION_TEXT[key][lang].length, `${key} ${lang}`).toBeGreaterThan(3);
    }
  });

  it("uses the model's words when every number is locked", async () => {
    const r = await composeReply(
      llmSaying("18 ghante bache hain, ₹1.5 lakh tak ilaaj muft."),
      ctx(),
      "reply:k",
    );
    expect(r.source).toBe("llm");
  });

  it("falls back to the template when the model invents a number", async () => {
    const r = await composeReply(llmSaying("Aapko ₹5 lakh milenge."), ctx(), "reply:k");
    expect(r.source).toBe("template");
    expect(numbersAreLocked({ speech: "₹5 lakh", display: "" }, ctx())).toBe(false);
  });

  it("falls back to the template when the model fails", async () => {
    const r = await composeReply(new FixtureLLM(new Map()), ctx(), "reply:missing");
    expect(r).toMatchObject({ source: "template" });
    expect(r.speech).toContain("18 ghante");
    expect(r.speech).toContain(QUESTION_TEXT.firFiled.hinglish);
  });

  it("builds a calm template in all four languages", () => {
    for (const language of LANGUAGES) {
      const r = templatedReply(
        ctx({ language, distressLevel: "high", urgentAction: null, nextQuestion: null }),
      );
      expect(r.speech.length).toBeGreaterThan(10);
    }
    expect(templatedReply(ctx({ understood: false })).speech).toContain("samajh nahi aaya");
  });

  it("rounds time left down and never shows a negative clock", () => {
    expect(timeLeftText(18.9 * 3_600_000, "en")).toBe("18 hours");
    expect(timeLeftText(47.5 * 3_600_000, "en")).toBe("47 hours");
    expect(timeLeftText(714 * 3_600_000, "hinglish")).toBe("29 din");
    expect(timeLeftText(90 * 60_000, "hinglish")).toBe("1 ghanta");
    expect(timeLeftText(30_000, "hi")).toBe("1 मिनट");
    expect(timeLeftText(-1, "kn")).toBeNull();
  });
});
