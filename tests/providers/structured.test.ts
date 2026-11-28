import { describe, expect, it } from "vitest";
import { z } from "zod";
import { FixtureLLM, OpenAILLM, parseJsonObject, runStructured } from "@/providers/llm";
import { ProviderCallError } from "@/providers/llm/structured";

const Schema = z.object({ speech: z.string().min(1) });

describe("runStructured", () => {
  it("accepts a valid first answer, even inside a ```json fence", async () => {
    const result = await runStructured("test", Schema, {
      first: () => Promise.resolve({ text: '```json\n{"speech":"Theek hai"}\n```', raw: null }),
      retry: () => Promise.reject(new Error("should not retry")),
    });
    expect(result).toMatchObject({ ok: true, value: { speech: "Theek hai" }, attempts: 1 });
  });

  it("retries once with the validation error, then succeeds", async () => {
    const feedback: string[] = [];
    const result = await runStructured("test", Schema, {
      first: () => Promise.resolve({ text: '{"speech":""}', raw: null }),
      retry: (_prev, why) => {
        feedback.push(why);
        return Promise.resolve({ text: '{"speech":"Theek hai"}', raw: null });
      },
    });
    expect(result).toMatchObject({ ok: true, attempts: 2 });
    expect(feedback[0]).toMatch(/speech/);
  });

  it("gives up after the retry with a typed failure", async () => {
    const result = await runStructured("test", Schema, {
      first: () => Promise.resolve({ text: "not json", raw: null }),
      retry: () => Promise.resolve({ text: "still not json", raw: null }),
    });
    expect(result).toMatchObject({ ok: false, attempts: 2, error: { kind: "invalid_output" } });
  });

  it("turns a provider error into a typed failure, never a throw", async () => {
    const result = await runStructured("test", Schema, {
      first: () => Promise.reject(new ProviderCallError({ kind: "timeout", message: "slow" })),
      retry: () => Promise.reject(new Error("unreachable")),
    });
    expect(result).toMatchObject({ ok: false, error: { kind: "timeout" } });
  });

  it("parses the object out of prose around it", () => {
    expect(parseJsonObject('Here you go: {"a":1} done')).toEqual({ a: 1 });
  });
});

describe("FixtureLLM", () => {
  it("answers by fixture key and fails softly for anything else", async () => {
    const llm = new FixtureLLM(new Map([["reply:t1", { speech: "Namaste" }]]));
    const base = { task: "reply" as const, system: "", user: "" };
    expect(await llm.json({ ...base, fixtureKey: "reply:t1" }, Schema)).toMatchObject({ ok: true });
    expect(await llm.json({ ...base, fixtureKey: "reply:t9" }, Schema)).toMatchObject({
      ok: false,
      error: { kind: "fixture_missing" },
    });
  });
});

describe("OpenAILLM", () => {
  const prompt = { task: "reply" as const, system: "Return JSON", user: "hi" };

  it("sends JSON mode and validates the answer", async () => {
    const bodies: unknown[] = [];
    const fakeFetch: typeof fetch = (_url, init) => {
      bodies.push(JSON.parse(String(init?.body)));
      return Promise.resolve(
        Response.json({ choices: [{ message: { content: '{"speech":"Theek hai"}' } }] }),
      );
    };
    const result = await new OpenAILLM("key", "model", 1000, fakeFetch).json(prompt, Schema);
    expect(result).toMatchObject({ ok: true, value: { speech: "Theek hai" } });
    expect(bodies[0]).toMatchObject({ model: "model", response_format: { type: "json_object" } });
  });

  it("reports HTTP errors as typed failures", async () => {
    const fakeFetch: typeof fetch = () => Promise.resolve(new Response("busy", { status: 429 }));
    const result = await new OpenAILLM("key", "model", 1000, fakeFetch).json(prompt, Schema);
    expect(result).toMatchObject({ ok: false, error: { kind: "http", status: 429 } });
  });
});
