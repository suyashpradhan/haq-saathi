import { afterEach, describe, expect, it, vi } from "vitest";
import { api } from "@/components/client/api";
import { demoStoryStart } from "@/demo";
import { createCase, replyTimeout, runTurn, TURN_BUDGET_MS, type TurnProgress } from "@/pipeline";
import { providerStatus } from "@/providers/config";
import { ttsView } from "@/server/http";
import { TurnResponse } from "@/server/schemas";
import { ndjson } from "@/server/stream";
import { keylessDeps } from "./support";

afterEach(() => vi.unstubAllGlobals());

describe("turn progress", () => {
  it("reports the words first (already masked), then that they were understood", async () => {
    const env = keylessDeps();
    const { caseId } = await createCase(env.deps, {});
    const seen: TurnProgress[] = [];
    const result = await runTurn(
      env.deps,
      { caseId, inputMode: "text", text: "Mera Aadhaar 2345 6789 0123 hai, accident hua" },
      (p) => seen.push(p),
    );
    expect(result.ok).toBe(true);
    expect(seen.map((p) => p.stage)).toEqual(["heard", "understood"]);
    const heard = seen[0];
    expect(heard?.stage === "heard" && heard.text).not.toContain("2345 6789 0123");
    env.close();
  });

  it("gives the reply what is left of the 4 second budget, but never less than 1.5 s", () => {
    expect(replyTimeout(0)).toBeLessThan(TURN_BUDGET_MS);
    expect(replyTimeout(1_000)).toBe(replyTimeout(0) - 1_000);
    expect(replyTimeout(10_000)).toBe(1_500);
  });
});

async function demoTurnBody() {
  const env = keylessDeps();
  const { caseId } = await createCase(env.deps, { demo: { storyStart: demoStoryStart() } });
  const result = await runTurn(env.deps, { caseId, inputMode: "demo" });
  if (!result.ok) throw new Error("demo turn failed");
  env.close();
  return {
    caseId,
    body: TurnResponse.parse({
      ...result,
      mode: providerStatus(env.deps.config, { demo: true }),
      tts: ttsView(result.tts, result.reply.speech),
    }),
  };
}

describe("streamed turn on the page", () => {
  it("passes progress along, then returns the answer from the last line", async () => {
    const { caseId, body } = await demoTurnBody();
    vi.stubGlobal("fetch", (_url: string, init: RequestInit) => {
      expect(new Headers(init.headers).get("accept")).toBe("application/x-ndjson");
      return Promise.resolve(
        ndjson((progress) => {
          progress({ stage: "heard", text: "Mere husband", language: "hinglish" });
          progress({ stage: "understood", factsChanged: 4 });
          return Promise.resolve({ status: 200, body });
        }),
      );
    });
    const stages: string[] = [];
    const res = await api.playDemoTurn(caseId, (p) => stages.push(p.stage));
    expect(stages).toEqual(["heard", "understood"]);
    expect(res.ok && res.data.turnId).toBe(body.turnId);
  });

  it("treats a stream that stops before the answer as a network problem", async () => {
    vi.stubGlobal("fetch", () =>
      Promise.resolve(
        new Response('{"type":"progress","stage":"understood","factsChanged":1}\n', {
          headers: { "content-type": "application/x-ndjson" },
        }),
      ),
    );
    const res = await api.sayText("c1", "hello", "text", undefined, () => undefined);
    expect(res).toEqual({ ok: false, kind: "network" });
  });

  it("turns a server failure inside the stream into a calm error, and 422 into not heard", async () => {
    vi.stubGlobal("fetch", () =>
      Promise.resolve(
        ndjson(() => {
          throw new Error("database is down");
        }),
      ),
    );
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    expect(await api.sayText("c1", "hello", "text", undefined, () => undefined)).toEqual({
      ok: false,
      kind: "error",
    });

    vi.stubGlobal("fetch", () =>
      Promise.resolve(
        ndjson(() =>
          Promise.resolve({
            status: 422,
            body: { ok: false, fallback: "retry", message: "Kuch sunai nahi diya" },
          }),
        ),
      ),
    );
    expect(await api.sayText("c1", "hello", "text", undefined, () => undefined)).toEqual({
      ok: false,
      kind: "not_heard",
    });
  });

  it("is never left hanging when the connection fails", async () => {
    vi.stubGlobal("fetch", () => Promise.reject(new TypeError("Failed to fetch")));
    expect(await api.sayText("c1", "hello", "text", undefined, () => undefined)).toEqual({
      ok: false,
      kind: "network",
    });
  });
});
