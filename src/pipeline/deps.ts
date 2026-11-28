import type { CaseState } from "@/domain/caseState";
import type { EventStore } from "@/db/eventStore";
import {
  selectProviders,
  type DemoFixtures,
  type ProviderConfig,
  type Providers,
} from "@/providers";

export type PipelineDeps = {
  store: EventStore;
  config: ProviderConfig;
  fixtures: DemoFixtures;
  /** Wall-clock time. Demo cases shift it onto story time (caseNow). */
  realNow: () => Date;
  /** Tests can swap providers; by default they come from config and the case type. */
  providers?: (state: CaseState) => Providers;
};

export function providersFor(deps: PipelineDeps, state: CaseState): Providers {
  return (
    deps.providers?.(state) ??
    selectProviders(deps.config, { demo: state.isDemo, fixtures: deps.fixtures })
  );
}
