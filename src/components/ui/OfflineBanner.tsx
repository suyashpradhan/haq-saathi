"use client";

import type { Messages } from "@/i18n";
import { useOnline } from "../client/useOnline";
import { OfflineIcon } from "./icons";

export function OfflineBanner({ m }: { m: Messages }) {
  const online = useOnline();
  if (online) return null;
  return (
    <p
      role="status"
      className="bg-ink flex items-center gap-2 px-4 py-2 text-base font-semibold text-white"
    >
      <OfflineIcon className="size-5 shrink-0" />
      {m.offline}
    </p>
  );
}
