import { createEventStore } from "@/db/eventStore";
import { openDatabase } from "@/db/client";
import { DEMO_FIXTURES, demoStoryStart } from "@/demo";
import type { PipelineDeps } from "@/pipeline";
import { readProviderConfig } from "@/providers/config";

/** An in-memory pipeline with no keys and a clock the test moves by hand. */
export function keylessDeps(start: Date = demoStoryStart()) {
  const handle = openDatabase(":memory:");
  let now = start;
  const deps: PipelineDeps = {
    store: createEventStore(handle.db, () => now),
    config: readProviderConfig({}),
    fixtures: DEMO_FIXTURES,
    realNow: () => now,
  };
  return {
    deps,
    at: (minutes: number) => {
      now = new Date(start.getTime() + minutes * 60_000);
    },
    close: handle.close,
  };
}
