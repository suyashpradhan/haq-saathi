"use client";

import { api } from "./api";

/** Read by the case screen: start listening (or play the demo) as soon as it opens. */
export const startFlag = (caseId: string) => `haq.start.${caseId}`;

/**
 * Creates a case and returns where to go. A live case opens listening; the
 * demo opens playing. Returns null when the server could not be reached.
 */
export async function startCase(demo: boolean): Promise<string | null> {
  const res = await api.createCase(demo);
  if (!res.ok) return null;
  try {
    sessionStorage.setItem(startFlag(res.data.caseId), demo ? "greet" : "listen");
  } catch {
    // Without storage the case screen simply waits for a tap.
  }
  return `/case/${res.data.caseId}`;
}
