import { connection } from "next/server";
import { runDiary, viewCase } from "@/pipeline";
import { providerStatus } from "@/providers/config";
import { serverDeps } from "@/server/deps";
import { readEvidence } from "@/server/evidence";
import { handle, NOT_HEARD, reply } from "@/server/http";
import { EvidenceResponse, TranscribeResponse } from "@/server/schemas";

/** Kagaz diary: a spoken or typed update becomes a dated entry and any facts in it. */
export async function POST(request: Request): Promise<Response> {
  await connection();
  return handle(async () => {
    const input = await readEvidence(request);
    const deps = serverDeps();
    const result = await runDiary(deps, input);
    if (!result.ok) {
      return reply(
        TranscribeResponse,
        {
          ok: false,
          fallback: result.sttError === "client_side" ? "browser" : "retry",
          message: NOT_HEARD,
        },
        { status: 422 },
      );
    }
    const view = viewCase(deps, input.caseId);
    return reply(EvidenceResponse, {
      ...view,
      mode: providerStatus(deps.config, { demo: view.state.isDemo }),
      recordId: result.record.entryId,
      factsChanged: result.factsChanged,
    });
  });
}
