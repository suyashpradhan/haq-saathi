"use client";

import type { Messages } from "@/i18n";
import { NowIcon, PaperIcon, RupeeIcon, WitnessIcon } from "../ui/icons";

export const TABS = ["now", "haq", "gawah", "kagaz"] as const;
export type TabId = (typeof TABS)[number];

const LOOK = {
  now: { key: "tabNow", Icon: NowIcon },
  haq: { key: "tabHaq", Icon: RupeeIcon },
  gawah: { key: "tabGawah", Icon: WitnessIcon },
  kagaz: { key: "tabKagaz", Icon: PaperIcon },
} as const;

export function TabBar({
  current,
  onChange,
  m,
  badges = {},
}: {
  current: TabId;
  onChange: (tab: TabId) => void;
  m: Messages;
  badges?: Partial<Record<TabId, boolean>>;
}) {
  return (
    <nav className="border-line bg-surface border-t pb-[env(safe-area-inset-bottom)]">
      <div role="tablist" aria-orientation="horizontal" className="grid grid-cols-4">
        {TABS.map((tab) => {
          const { key, Icon } = LOOK[tab];
          const active = tab === current;
          return (
            <button
              key={tab}
              type="button"
              role="tab"
              id={`tab-${tab}`}
              aria-selected={active}
              aria-controls="case-panel"
              onClick={() => onChange(tab)}
              className={`press relative flex min-h-16 flex-col items-center justify-center gap-0.5 text-base ${
                active ? "text-primary font-semibold" : "text-ink-soft"
              }`}
            >
              {active ? (
                <span
                  aria-hidden="true"
                  className="bg-primary absolute inset-x-6 top-0 h-1 rounded-b-full"
                />
              ) : null}
              <span className="relative">
                <Icon className="size-7" />
                {badges[tab] ? (
                  <span
                    aria-hidden="true"
                    className="bg-urgent absolute -top-0.5 -right-1 size-2.5 rounded-full"
                  />
                ) : null}
              </span>
              {m[key]}
            </button>
          );
        })}
      </div>
    </nav>
  );
}
