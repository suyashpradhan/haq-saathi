import { connection } from "next/server";
import { runSummary } from "@/pipeline";
import { serverDeps } from "@/server/deps";
import { handle, readJson, reply, ttsView } from "@/server/http";
import { SummaryRequest, SummaryResponse } from "@/server/schemas";

/** "Poori baat suniye": the case read back in the family's language. */
export async function POST(request: Request): Promise<Response> {
  await connection();
  return handle(async () => {
    const input = await readJson(request, SummaryRequest);
    const result = await runSummary(serverDeps(), {
      caseId: input.caseId,
      ...(input.language ? { language: input.language } : {}),
    });
    return reply(SummaryResponse, {
      summary: result.summary,
      tts: ttsView(result.tts, result.summary.spoken),
    });
  });
}
