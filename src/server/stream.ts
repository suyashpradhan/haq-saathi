import { errorBody } from "./http";

export const NDJSON = "application/x-ndjson";

/** The page asks for progress lines by sending Accept: application/x-ndjson. */
export function wantsStream(request: Request): boolean {
  return (request.headers.get("accept") ?? "").includes(NDJSON);
}

/** The last line of a stream: what the plain JSON response would have been. */
export type StreamResult = { type: "result"; status: number; body: unknown };

/**
 * One JSON object per line: progress events while the work runs, then exactly
 * one result line carrying the status and body a normal response would have.
 */
export function ndjson(
  run: (progress: (event: object) => void) => Promise<{ status: number; body: unknown }>,
): Response {
  const encoder = new TextEncoder();
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const line = (event: object) =>
        controller.enqueue(encoder.encode(`${JSON.stringify(event)}\n`));
      let result: StreamResult;
      try {
        const { status, body } = await run((event) => line({ type: "progress", ...event }));
        result = { type: "result", status, body };
      } catch (e) {
        result = { type: "result", ...errorBody(e) };
      }
      line(result);
      controller.close();
    },
  });
  return new Response(stream, {
    headers: { "Content-Type": NDJSON, "Cache-Control": "no-store", "X-Accel-Buffering": "no" },
  });
}
