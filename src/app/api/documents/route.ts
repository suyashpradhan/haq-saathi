import { connection } from "next/server";
import { shareText } from "@/documents";
import { runClaimPack, viewCase } from "@/pipeline";
import { providerStatus } from "@/providers/config";
import { serverDeps } from "@/server/deps";
import { handle, readJson, reply, ttsView } from "@/server/http";
import { DocumentsRequest, DocumentsResponse } from "@/server/schemas";

/** The claim pack: printable papers from templates and rules, plus the spoken summary. */
export async function POST(request: Request): Promise<Response> {
  await connection();
  return handle(async () => {
    const input = await readJson(request, DocumentsRequest);
    const deps = serverDeps();
    const pack = await runClaimPack(deps, {
      caseId: input.caseId,
      ...(input.language ? { language: input.language } : {}),
    });
    const view = viewCase(deps, input.caseId);
    return reply(DocumentsResponse, {
      ...view,
      mode: providerStatus(deps.config, { demo: view.state.isDemo }),
      documents: pack.documents,
      summary: pack.summary,
      tts: ttsView(pack.tts, pack.summary.spoken),
      shareText: shareText(view.state, view.evaluation, input.uiLanguage),
    });
  });
}
