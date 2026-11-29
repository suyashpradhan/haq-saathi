import { connection } from "next/server";
import { createCase } from "@/pipeline/cases";
import { providerStatus } from "@/providers/config";
import { serverDeps } from "@/server/deps";
import { handle, readJson, reply, ttsView } from "@/server/http";
import { CreateCaseRequest, CreateCaseResponse } from "@/server/schemas";

/** Starts a case. */
export async function POST(request: Request): Promise<Response> {
  await connection();
  return handle(async () => {
    const input = await readJson(request, CreateCaseRequest);
    const deps = serverDeps();
    const created = await createCase(deps, {
      ...(input.preferredLanguage ? { preferredLanguage: input.preferredLanguage } : {}),
    });
    return reply(
      CreateCaseResponse,
      {
        ...created,
        mode: providerStatus(deps.config),
        tts: ttsView(created.tts, created.greeting.speech),
      },
      { status: 201 },
    );
  });
}
