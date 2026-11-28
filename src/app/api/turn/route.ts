import { connection } from "next/server";
import { runTurn, type TurnInput } from "@/pipeline/turn";
import { providerStatus } from "@/providers/config";
import { serverDeps } from "@/server/deps";
import {
  field,
  handle,
  NOT_HEARD,
  parseOrBadRequest,
  readAudio,
  readJson,
  reply,
  ttsView,
} from "@/server/http";
import { TranscribeResponse, TurnRequest, TurnResponse } from "@/server/schemas";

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

/**
 * One turn of the conversation (CLAUDE.md section 8). Send JSON with text, or
 * multipart with an "audio" file. A demo case with neither plays its next line.
 */
export async function POST(request: Request): Promise<Response> {
  await connection();
  return handle(async () => {
    const input = await readTurn(request);
    const deps = serverDeps();
    const result = await runTurn(deps, input);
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
    return reply(TurnResponse, {
      ...result,
      mode: providerStatus(deps.config, { demo: result.state.isDemo }),
      tts: ttsView(result.tts, result.reply.speech),
    });
  });
}
