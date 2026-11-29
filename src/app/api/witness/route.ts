import { connection } from "next/server";
import { runWitness, viewCase } from "@/pipeline";
import { providerStatus } from "@/providers/config";
import { serverDeps } from "@/server/deps";
import { readEvidence } from "@/server/evidence";
import { BadRequestError, handle, NOT_HEARD, reply } from "@/server/http";
import { EvidenceResponse, TranscribeResponse } from "@/server/schemas";

/**
 * Gawah: a bystander's recording (multipart "audio") becomes a hashed,
 * timestamped note, and any vehicle details join the case as heard facts.
 */
export async function POST(request: Request): Promise<Response> {
  await connection();
  return handle(async () => {
    const input = await readEvidence(request);
    const deps = serverDeps();
    const result = await runWitness(deps, input);
    if (!result.ok && result.reason === "no_recording") {
      throw new BadRequestError("A witness needs a recording.");
    }
    if (!result.ok) {
      return reply(
        TranscribeResponse,
        { ok: false, fallback: "retry", message: NOT_HEARD },
        { status: 422 },
      );
    }
    const view = viewCase(deps, input.caseId);
    return reply(EvidenceResponse, {
      ...view,
      mode: providerStatus(deps.config, { demo: view.state.isDemo }),
      recordId: result.record.witnessId,
      factsChanged: result.factsChanged,
    });
  });
}
