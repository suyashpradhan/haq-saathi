"use client";

import { useEffect, useState } from "react";

/** Case time (story time for the demo), ticking so countdowns stay current. */
export function useCaseNow(offsetMs: number, everyMs = 15_000): number {
  const [real, setReal] = useState(() => Date.now());
  useEffect(() => {
    const id = window.setInterval(() => setReal(Date.now()), everyMs);
    return () => window.clearInterval(id);
  }, [everyMs]);
  return real + offsetMs;
}
