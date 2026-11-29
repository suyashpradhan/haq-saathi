import { getDatabase } from "@/db/client";
import { createEventStore } from "@/db/eventStore";
import type { PipelineDeps } from "@/pipeline/deps";
import { readProviderConfig } from "@/providers/config";

/** Pipeline dependencies for a request: the SQLite event store, env providers. */
export function serverDeps(): PipelineDeps {
  return {
    store: createEventStore(getDatabase()),
    config: readProviderConfig(),
    realNow: () => new Date(),
  };
}
