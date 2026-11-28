import { connection } from "next/server";

/** Liveness probe for Docker. Reports no case data. */
export async function GET(): Promise<Response> {
  await connection();
  return Response.json({ status: "ok", time: new Date().toISOString() });
}
