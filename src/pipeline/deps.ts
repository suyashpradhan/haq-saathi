import type { CaseState } from "@/domain/caseState";
import type { EventStore } from "@/db/eventStore";
import { selectProviders, type ProviderConfig, type Providers } from "@/providers";

export type PipelineDeps = {
  store: EventStore;
  config: ProviderConfig;
  /** Wall-clock time. */
  realNow: () => Date;
  /** Providers can be swapped; by default they come from config. */
  providers?: (state: CaseState) => Providers;
};

export function providersFor(deps: PipelineDeps, state: CaseState): Providers {
  return deps.providers?.(state) ?? selectProviders(deps.config);
}
