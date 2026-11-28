import { getDatabase } from "@/db/client";
import { createEventStore } from "@/db/eventStore";
import { DEMO_FIXTURES } from "@/demo";
import type { PipelineDeps } from "@/pipeline/deps";
import { readProviderConfig } from "@/providers/config";

/** Pipeline dependencies for a request: the SQLite event store, env providers, demo fixtures. */
export function serverDeps(): PipelineDeps {
  return {
    store: createEventStore(getDatabase()),
    config: readProviderConfig(),
    fixtures: DEMO_FIXTURES,
    realNow: () => new Date(),
  };
}
