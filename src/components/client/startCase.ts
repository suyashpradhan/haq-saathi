"use client";

import { api } from "./api";

/** Read by the case screen: start listening, or send the example story, as soon as it opens. */
export const startFlag = (caseId: string) => `haq.start.${caseId}`;
export type StartFlag = "listen" | "example";

/** Creates a case and returns where to go, or null when the server could not be reached. */
export async function startCase(flag: StartFlag): Promise<string | null> {
  const res = await api.createCase();
  if (!res.ok) return null;
  try {
    sessionStorage.setItem(startFlag(res.data.caseId), flag);
  } catch {
    // Without storage the case screen simply waits for a tap.
  }
  return `/case/${res.data.caseId}`;
}
