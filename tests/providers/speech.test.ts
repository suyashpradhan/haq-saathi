import { describe, expect, it } from "vitest";
import { fromSpeechLocale } from "@/providers/speechLanguage";
import { SarvamSTT } from "@/providers/stt";
import { SarvamTTS } from "@/providers/tts";

const audio = { bytes: new Uint8Array([1, 2, 3]), mimeType: "audio/webm" };

describe("SarvamSTT", () => {
  it("sends saaras:v4 with auto-detect and maps the language", async () => {
    let form: FormData | undefined;
    const fakeFetch: typeof fetch = (_url, init) => {
      form = init?.body as FormData;
      return Promise.resolve(
        Response.json({
          transcript: "Mere husband ka accident ho gaya",
          language_code: "hi-IN",
          language_probability: 0.93,
        }),
      );
    };
    const result = await new SarvamSTT("key", fakeFetch).transcribe(audio, {});
    expect(result).toMatchObject({ ok: true, language: "hinglish", confidence: 0.93 });
    expect(form?.get("model")).toBe("saaras:v4");
    expect(form?.get("language_code")).toBe("unknown");
  });

  it("treats an empty transcript as nothing heard", async () => {
    const fakeFetch: typeof fetch = () => Promise.resolve(Response.json({ transcript: "  " }));
    expect(await new SarvamSTT("key", fakeFetch).transcribe(audio, {})).toMatchObject({
      ok: false,
      error: { kind: "empty" },
    });
  });

  it("reports errors without throwing", async () => {
    const fakeFetch: typeof fetch = () => Promise.reject(new TypeError("network down"));
    expect(await new SarvamSTT("key", fakeFetch).transcribe(audio, {})).toMatchObject({
      ok: false,
      error: { kind: "http" },
    });
  });
});

describe("SarvamTTS", () => {
  it("decodes the base64 audio", async () => {
    const fakeFetch: typeof fetch = () =>
      Promise.resolve(Response.json({ audios: [Buffer.from("RIFF").toString("base64")] }));
    const result = await new SarvamTTS("key", fakeFetch).speak("Namaste", "hinglish");
    expect(result.kind).toBe("audio");
    if (result.kind === "audio") expect(Buffer.from(result.bytes).toString()).toBe("RIFF");
  });

  it("falls back to the browser's voice when the service fails", async () => {
    const fakeFetch: typeof fetch = () => Promise.resolve(new Response("down", { status: 503 }));
    expect(await new SarvamTTS("key", fakeFetch).speak("ನಮಸ್ಕಾರ", "kn")).toMatchObject({
      kind: "browser",
      locale: "kn-IN",
    });
  });
});

describe("fromSpeechLocale", () => {
  it("tells Hinglish from Hindi by script", () => {
    expect(fromSpeechLocale("hi-IN", "Pair ki haddi toot gayi")).toBe("hinglish");
    expect(fromSpeechLocale("hi-IN", "पैर की हड्डी टूट गई")).toBe("hi");
    expect(fromSpeechLocale(null, "ಬಿಳಿ ಲಾರಿ, number KA 05")).toBe("kn");
    expect(fromSpeechLocale("en-IN", "He was hit from behind")).toBe("en");
  });
});
