import { connection } from "next/server";
import { viewCase } from "@/pipeline/cases";
import { providerStatus } from "@/providers/config";
import { serverDeps } from "@/server/deps";
import { handle, parseOrBadRequest, reply } from "@/server/http";
import { CaseResponse } from "@/server/schemas";
import { z } from "zod";

/** The case as it stands now: state, entitlements, clocks, and the next question. */
export async function GET(
  _request: Request,
  ctx: { params: Promise<{ id: string }> },
): Promise<Response> {
  await connection();
  return handle(async () => {
    const id = parseOrBadRequest(z.string().min(1).max(100), (await ctx.params).id);
    const deps = serverDeps();
    const view = viewCase(deps, id);
    return reply(CaseResponse, {
      ...view,
      mode: providerStatus(deps.config, { demo: view.state.isDemo }),
    });
  });
}
