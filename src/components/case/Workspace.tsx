"use client";

import type { ReactNode, RefObject } from "react";
import type { Messages } from "@/i18n";
import { ChatIcon, PaperIcon, RupeeIcon, WitnessIcon } from "../ui/icons";

export const SIDE_TABS = ["haq", "facts", "gawah", "kagaz"] as const;
export type SideTab = (typeof SIDE_TABS)[number];

const LOOK = {
  haq: { key: "tabHaq", Icon: RupeeIcon },
  facts: { key: "tabFacts", Icon: ChatIcon },
  gawah: { key: "tabGawah", Icon: WitnessIcon },
  kagaz: { key: "tabKagaz", Icon: PaperIcon },
} as const;

/**
 * The case on a laptop. The main area holds only what to do now: the urgent
 * action, the one question and the place to speak. Everything else waits in
 * the side tabs until someone asks for it.
 */
export function Workspace({
  m,
  header,
  top,
  main,
  mainRef,
  mainFooter,
  side,
  sideTab,
  onSideTab,
  bottom,
}: {
  m: Messages;
  header: ReactNode;
  /** Stays in view above the talk: the one thing to do now. */
  top: ReactNode;
  main: ReactNode;
  mainRef: RefObject<HTMLDivElement | null>;
  mainFooter: ReactNode;
  side: ReactNode;
  sideTab: SideTab;
  onSideTab: (tab: SideTab) => void;
  bottom: ReactNode;
}) {
  return (
    <div className="flex h-dvh flex-col">
      {header}
      <div className="grid min-h-0 flex-1 grid-cols-[minmax(0,1fr)_min(440px,38vw)]">
        <main className="flex min-h-0 flex-col">
          {top ? <div className="mx-auto w-full max-w-2xl px-6 pt-5 pb-1">{top}</div> : null}
          <div ref={mainRef} className="min-h-0 flex-1 overflow-y-auto">
            <div className="mx-auto flex max-w-2xl flex-col gap-4 px-6 py-5">{main}</div>
          </div>
          {mainFooter ? (
            <div className="mx-auto w-full max-w-2xl px-6 pt-2 pb-5">{mainFooter}</div>
          ) : null}
        </main>

        <aside
          aria-label={m.caseDetails}
          className="bg-surface border-line flex min-h-0 flex-col border-l"
        >
          <div role="tablist" aria-label={m.caseDetails} className="border-line flex border-b px-2">
            {SIDE_TABS.map((tab) => {
              const { key, Icon } = LOOK[tab];
              const active = tab === sideTab;
              return (
                <button
                  key={tab}
                  type="button"
                  role="tab"
                  id={`side-${tab}`}
                  aria-selected={active}
                  aria-controls="side-panel"
                  onClick={() => onSideTab(tab)}
                  className={`press relative flex min-h-14 flex-1 items-center justify-center gap-1.5 text-base ${
                    active ? "text-primary font-semibold" : "text-ink-soft"
                  }`}
                >
                  <Icon className="size-5" />
                  {m[key]}
                  {active ? (
                    <span
                      aria-hidden="true"
                      className="bg-primary absolute inset-x-3 bottom-0 h-0.5 rounded-full"
                    />
                  ) : null}
                </button>
              );
            })}
          </div>
          <div
            id="side-panel"
            role="tabpanel"
            aria-labelledby={`side-${sideTab}`}
            className="bg-canvas/60 min-h-0 flex-1 overflow-y-auto"
          >
            {side}
          </div>
        </aside>
      </div>
      {bottom}
    </div>
  );
}
