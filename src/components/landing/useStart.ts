"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { startCase } from "../client/startCase";

/** Opens a new case (or the demo) and goes to it; remembers which button is busy. */
export function useStart() {
  const router = useRouter();
  const [busy, setBusy] = useState<"case" | "demo" | null>(null);
  const [failed, setFailed] = useState(false);

  async function open(demo: boolean) {
    setBusy(demo ? "demo" : "case");
    setFailed(false);
    const href = await startCase(demo);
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
