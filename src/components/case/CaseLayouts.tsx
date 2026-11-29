"use client";

import type { ReactNode, RefObject } from "react";

/**
 * Laptop: a web-app workspace. Left, the conversation with the input pinned
 * at the bottom; right, what to do now and what the family may be owed.
 * Each pane scrolls on its own.
 */
export function TwoPane({
  header,
  talkLabel,
  talk,
  talkRef,
  input,
  results,
  overlay,
}: {
  header: ReactNode;
  talkLabel: string;
  talk: ReactNode;
  talkRef: RefObject<HTMLDivElement | null>;
  input: ReactNode;
  results: ReactNode;
  overlay: ReactNode;
}) {
  return (
    <div className="flex h-dvh flex-col">
      {header}
      <div className="grid min-h-0 flex-1 grid-cols-[minmax(380px,5fr)_7fr]">
        <section
          aria-label={talkLabel}
          className="bg-surface border-line flex min-h-0 flex-col border-r"
        >
          <div ref={talkRef} className="flex-1 overflow-y-auto px-6 py-6">
            {talk}
          </div>
          <div className="border-line bg-surface border-t px-4 pt-3 pb-3">{input}</div>
        </section>
        <main className="min-h-0 overflow-y-auto">
          <div className="mx-auto flex max-w-3xl flex-col gap-6 px-8 py-6">{results}</div>
        </main>
      </div>
      {overlay}
    </div>
  );
}

/** Phone: one column, top to bottom, the input docked at the bottom. */
export function OneColumn({
  header,
  scrollerRef,
  body,
  footer,
  overlay,
}: {
  header: ReactNode;
  scrollerRef: RefObject<HTMLElement | null>;
  body: ReactNode;
  footer: ReactNode;
  overlay: ReactNode;
}) {
  return (
    <div className="flex h-dvh flex-col">
      {header}
      <main ref={scrollerRef} className="flex-1 overflow-y-auto">
        <div className="mx-auto flex w-full max-w-2xl flex-col gap-5 px-4 pt-4 pb-6">{body}</div>
      </main>
      {footer}
      {overlay}
    </div>
  );
}
