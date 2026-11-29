"use client";

import "./globals.css";

/** Last resort, when even the layout failed: plain words in both languages. */
export default function GlobalError({ reset }: { error: Error; reset: () => void }) {
  return (
    <html lang="hi">
      <body className="bg-canvas text-ink flex min-h-dvh items-center justify-center p-6 text-center">
        <main className="max-w-sm space-y-4">
          <h1 className="text-2xl font-bold">कुछ गड़बड़ हो गई · Something went wrong</h1>
          <p className="text-lg">फिर से कोशिश कीजिए। · Please try again.</p>
          <button
            type="button"
            onClick={reset}
            className="bg-primary min-h-14 rounded-2xl px-6 text-lg font-bold text-white"
          >
            फिर से कोशिश · Try again
          </button>
        </main>
      </body>
    </html>
  );
}
