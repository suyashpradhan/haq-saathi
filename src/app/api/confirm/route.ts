import { connection } from "next/server";
import { runConfirm } from "@/pipeline/confirm";
import { providerStatus } from "@/providers/config";
import { serverDeps } from "@/server/deps";
import { BadRequestError, handle, readJson, reply, ttsView } from "@/server/http";
import { ConfirmRequest, TurnResponse } from "@/server/schemas";

/** A Haan / Nahi tap on a fact or on a yes/no question. */
export async function POST(request: Request): Promise<Response> {
  await connection();
  return handle(async () => {
    const input = await readJson(request, ConfirmRequest);
    const deps = serverDeps();
    const result = await runConfirm(deps, input);
    if (!result.ok) throw new BadRequestError(result.message);
    return reply(TurnResponse, {
      ...result,
      transcript: null,
      mode: providerStatus(deps.config, { demo: result.state.isDemo }),
      tts: ttsView(result.tts, result.reply.speech),
    });
  });
}
