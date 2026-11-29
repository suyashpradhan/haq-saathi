"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { startCase, type StartFlag } from "../client/startCase";

/** Opens a new case and goes to it; remembers which button is busy. */
export function useStart() {
  const router = useRouter();
  const [busy, setBusy] = useState<StartFlag | null>(null);
  const [failed, setFailed] = useState(false);

  async function open(flag: StartFlag) {
    setBusy(flag);
    setFailed(false);
    const href = await startCase(flag);
    if (!href) {
      setBusy(null);
      setFailed(true);
      return;
    }
    router.push(href);
  }

  return { busy, failed, open };
}

export type Start = ReturnType<typeof useStart>;
