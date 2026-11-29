"use client";

import { ErrorScreen } from "@/components/ui/ErrorScreen";

export default function RouteError({ reset }: { error: Error; reset: () => void }) {
  return <ErrorScreen kind="error" onRetry={reset} />;
}
