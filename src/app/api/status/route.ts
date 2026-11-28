import { connection } from "next/server";
import { providerStatus, readProviderConfig } from "@/providers/config";
import { handle, reply } from "@/server/http";
import { ProviderStatusView } from "@/server/schemas";

/** Which providers are live, for the "Demo voice" / "Live voice" chip. Never reveals keys. */
export async function GET(): Promise<Response> {
  await connection();
  return handle(() =>
    Promise.resolve(reply(ProviderStatusView, providerStatus(readProviderConfig()))),
  );
}
