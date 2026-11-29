import { describe, expect, it } from "vitest";
import { providerStatus, readProviderConfig } from "@/providers/config";

describe("readProviderConfig", () => {
  it("runs fully keyless: fixture answers and the browser's voice", () => {
    const config = readProviderConfig({});
    expect(config).toMatchObject({ llm: "fixture", stt: "browser", tts: "browser" });
    expect(providerStatus(config).voice).toBe("demo");
  });

  it("picks Anthropic first, then OpenAI, by which key is set", () => {
    expect(readProviderConfig({ ANTHROPIC_API_KEY: "a", OPENAI_API_KEY: "o" }).llm).toBe(
      "anthropic",
    );
    expect(readProviderConfig({ OPENAI_API_KEY: "o" }).llm).toBe("openai");
    expect(
      readProviderConfig({ LLM_PROVIDER: "openai", ANTHROPIC_API_KEY: "a", OPENAI_API_KEY: "o" })
        .llm,
    ).toBe("openai");
  });

  it("falls back, with a note, when the requested provider has no key", () => {
    const config = readProviderConfig({ LLM_PROVIDER: "anthropic", ANTHROPIC_API_KEY: "  " });
    expect(config.llm).toBe("fixture");
    expect(config.notes.join(" ")).toMatch(/LLM_PROVIDER=anthropic/);
  });

  it("uses claude-opus-5-5 unless ANTHROPIC_MODEL says otherwise", () => {
    expect(readProviderConfig({ ANTHROPIC_API_KEY: "a" }).anthropic?.model).toBe("claude-opus-5-5");
  });

  it("shows the live voice chip with a Sarvam key; a demo case never uses live models", () => {
    const config = readProviderConfig({ SARVAM_API_KEY: "s", ANTHROPIC_API_KEY: "a" });
    expect(providerStatus(config)).toMatchObject({
      voice: "live",
      llm: "anthropic",
      stt: "sarvam",
    });
    expect(providerStatus(config, { demo: true })).toMatchObject({
      voice: "live",
      llm: "fixture",
      stt: "fixture",
    });
  });
});
