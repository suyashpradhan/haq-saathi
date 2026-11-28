import { connection } from "next/server";
import { reduceCase } from "@/domain/reducer";
import { redactSensitive } from "@/extraction/redact";
import { providersFor } from "@/pipeline/deps";
import { selectProviders } from "@/providers/select";
import { serverDeps } from "@/server/deps";
import {
  BadRequestError,
  field,
  handle,
  NOT_HEARD,
  parseOrBadRequest,
  readAudio,
  reply,
} from "@/server/http";
import { TranscribeFields, TranscribeResponse } from "@/server/schemas";

/**
 * Audio in, redacted text out. Without a Sarvam key the answer says to use
 * the browser's own speech recognition instead.
 */
export async function POST(request: Request): Promise<Response> {
  await connection();
  return handle(async () => {
    if (!(request.headers.get("content-type") ?? "").includes("multipart/form-data")) {
      throw new BadRequestError("Send the recording as multipart form data with an 'audio' file.");
    }
    const form = await request.formData();
    const fields = parseOrBadRequest(TranscribeFields, {
      caseId: field(form, "caseId"),
      language: field(form, "language"),
    });
    const audio = await readAudio(form.get("audio"));
    const deps = serverDeps();

    let stt = selectProviders(deps.config, { demo: false, fixtures: deps.fixtures }).stt;
    let fixtureKey: string | undefined;
    if (fields.caseId) {
      const state = reduceCase(fields.caseId, deps.store.load(fields.caseId));
      stt = providersFor(deps, state).stt;
      if (state.isDemo) fixtureKey = `turn:${state.turns.filter((t) => t.role === "user").length}`;
    }

    const result = await stt.transcribe(audio ?? null, {
      ...(fields.language ? { language: fields.language } : {}),
      ...(fixtureKey ? { fixtureKey } : {}),
    });
    if (!result.ok) {
      return reply(
        TranscribeResponse,
        {
          ok: false,
          fallback: result.error.kind === "client_side" ? "browser" : "retry",
          message: NOT_HEARD,
        },
        { status: result.error.kind === "client_side" ? 200 : 422 },
      );
    }
    return reply(TranscribeResponse, {
      ok: true,
      text: redactSensitive(result.text).text,
      language: result.language,
      confidence: result.confidence,
      provider: result.provider,
    });
  });
}
