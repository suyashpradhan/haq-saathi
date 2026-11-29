"use client";

import Link from "next/link";
import { messages } from "@/i18n";
import { useUiLanguage } from "../client/prefs";
import { Wordmark } from "./Wordmark";

/** A calm page for anything unexpected: no stack traces, one way forward. */
export function ErrorScreen({
  kind,
  onRetry,
}: {
  kind: "error" | "notFound";
  onRetry?: () => void;
}) {
  const [lang] = useUiLanguage();
  const m = messages[lang];
  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col items-center justify-center gap-4 px-6 py-10 text-center">
      <Wordmark size="sm" />
      <h1 className="mt-4 text-2xl font-bold">
        {kind === "error" ? m.errorTitle : m.notFoundTitle}
      </h1>
      <p className="text-ink-soft text-lg">{kind === "error" ? m.errorBody : m.notFoundBody}</p>
      {onRetry ? (
        <button
          type="button"
          onClick={onRetry}
          className="press bg-primary min-h-14 rounded-2xl px-6 text-lg font-bold text-white"
        >
          {m.retry}
        </button>
      ) : null}
      <Link
        href="/"
        className="text-primary min-h-12 text-lg font-semibold underline underline-offset-4"
      >
        {m.goHome}
      </Link>
    </main>
  );
}
