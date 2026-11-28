import { connection } from "next/server";
import { selectProviders } from "@/providers/select";
import { getClip } from "@/server/audioCache";
import { serverDeps } from "@/server/deps";
import { handle, readJson, reply } from "@/server/http";
import { TtsRequest, TtsView } from "@/server/schemas";
import { z } from "zod";

const audioResponse = (bytes: Uint8Array, mimeType: string) =>
  new Response(new Uint8Array(bytes), {
    headers: { "Content-Type": mimeType, "Cache-Control": "private, max-age=900" },
  });

/**
 * Text to voice. Returns audio when Sarvam is set up; otherwise JSON telling
 * the page to speak with speechSynthesis in the right locale.
 */
export async function POST(request: Request): Promise<Response> {
  await connection();
  return handle(async () => {
    const input = await readJson(request, TtsRequest);
    const deps = serverDeps();
    const tts = selectProviders(deps.config, { demo: false, fixtures: deps.fixtures }).tts;
    const result = await tts.speak(input.text, input.language);
    if (result.kind === "audio") return audioResponse(result.bytes, result.mimeType);
    return reply(TtsView, { mode: "browser", locale: result.locale, text: input.text });
  });
}

/** A reply clip a turn already made: /api/tts?id=... */
export async function GET(request: Request): Promise<Response> {
  await connection();
  return handle(() => {
    const id = z.uuid().safeParse(new URL(request.url).searchParams.get("id"));
    const clip = id.success ? getClip(id.data) : null;
    if (!clip)
      return Promise.resolve(
        Response.json(
          { error: "not_found", message: "Awaaz ab uplabdh nahi hai." },
          { status: 404 },
        ),
      );
    return Promise.resolve(audioResponse(clip.bytes, clip.mimeType));
  });
}
