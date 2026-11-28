import { connection } from "next/server";
import { demoStoryStart } from "@/demo";
import { createCase } from "@/pipeline/cases";
import { providerStatus } from "@/providers/config";
import { serverDeps } from "@/server/deps";
import { handle, readJson, reply, ttsView } from "@/server/http";
import { CreateCaseRequest, CreateCaseResponse } from "@/server/schemas";

/** Starts a case. { demo: true } starts the Ramesh story on its own clock. */
export async function POST(request: Request): Promise<Response> {
  await connection();
  return handle(async () => {
    const input = await readJson(request, CreateCaseRequest);
    const deps = serverDeps();
    const created = await createCase(deps, {
      ...(input.preferredLanguage ? { preferredLanguage: input.preferredLanguage } : {}),
      ...(input.demo ? { demo: { storyStart: demoStoryStart() } } : {}),
    });
    return reply(
      CreateCaseResponse,
      {
        ...created,
        mode: providerStatus(deps.config, { demo: input.demo }),
        tts: ttsView(created.tts, created.greeting.speech),
      },
      { status: 201 },
    );
  });
}
