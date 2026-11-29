import { connection } from "next/server";
import type { PipelineDeps } from "@/pipeline";
import { runTurn, type TurnInput, type TurnProgress } from "@/pipeline/turn";
import { providerStatus } from "@/providers/config";
import { serverDeps } from "@/server/deps";
import {
  field,
  handle,
  NOT_HEARD,
  parseOrBadRequest,
  readAudio,
  readJson,
  ttsView,
} from "@/server/http";
import { TranscribeResponse, TurnRequest, TurnResponse } from "@/server/schemas";
import { ndjson, wantsStream } from "@/server/stream";

async function readTurn(request: Request): Promise<TurnInput> {
  if ((request.headers.get("content-type") ?? "").includes("multipart/form-data")) {
    const form = await request.formData();
    const fields = parseOrBadRequest(TurnRequest, {
      caseId: field(form, "caseId"),
      text: field(form, "text"),
      language: field(form, "language"),
      inputMode: field(form, "inputMode") ?? "voice",
    });
    const audio = await readAudio(form.get("audio"));
    return { ...stripUndefined(fields), ...(audio ? { audio } : {}) };
  }
  return stripUndefined(await readJson(request, TurnRequest));
}

function stripUndefined(fields: ReturnType<typeof TurnRequest.parse>): TurnInput {
  return {
    caseId: fields.caseId,
    inputMode: fields.inputMode,
    ...(fields.text ? { text: fields.text } : {}),
    ...(fields.language ? { language: fields.language } : {}),
  };
}

async function turn(
  deps: PipelineDeps,
  input: TurnInput,
  onProgress?: (p: TurnProgress) => void,
): Promise<{ status: number; body: unknown }> {
  const result = await runTurn(deps, input, onProgress);
  if (!result.ok) {
    return {
      status: 422,
      body: TranscribeResponse.parse({
        ok: false,
        fallback: result.sttError === "client_side" ? "browser" : "retry",
        message: NOT_HEARD,
      }),
    };
  }
  return {
    status: 200,
    body: TurnResponse.parse({
      ...result,
      mode: providerStatus(deps.config, { demo: result.state.isDemo }),
      tts: ttsView(result.tts, result.reply.speech),
    }),
  };
}

/**
 * One turn of the conversation (CLAUDE.md section 8). Send JSON with text, or
 * multipart with an "audio" file. A demo case with neither plays its next line.
 * With Accept: application/x-ndjson the transcript and progress arrive first.
 */
export async function POST(request: Request): Promise<Response> {
  await connection();
  return handle(async () => {
    const input = await readTurn(request);
    const deps = serverDeps();
    if (wantsStream(request)) return ndjson((progress) => turn(deps, input, progress));
    const { status, body } = await turn(deps, input);
    return Response.json(body, { status });
  });
}
