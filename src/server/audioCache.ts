import { randomUUID } from "node:crypto";

type Clip = { bytes: Uint8Array; mimeType: string; expiresAt: number };

const MAX_CLIPS = 50;
const TTL_MS = 15 * 60 * 1000;

// Reply audio lives briefly in memory so a turn can return a URL instead of bytes.
const globalForAudio = globalThis as typeof globalThis & { __haqAudio?: Map<string, Clip> };
const clips = (globalForAudio.__haqAudio ??= new Map<string, Clip>());

export function putClip(bytes: Uint8Array, mimeType: string, now = Date.now()): string {
  for (const [id, clip] of clips) if (clip.expiresAt <= now) clips.delete(id);
  while (clips.size >= MAX_CLIPS) {
    const oldest = clips.keys().next().value;
    if (oldest === undefined) break;
    clips.delete(oldest);
  }
  const id = randomUUID();
  clips.set(id, { bytes, mimeType, expiresAt: now + TTL_MS });
  return id;
}

export function getClip(id: string, now = Date.now()): Clip | null {
  const clip = clips.get(id);
  if (!clip || clip.expiresAt <= now) return null;
  return clip;
}
