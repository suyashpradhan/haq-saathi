import type { ReactNode } from "react";

/** A numbered page section, in the plain style of a public information page. */
export function Section({
  id,
  title,
  intro,
  tone = "surface",
  children,
}: {
  id: string;
  title: string;
  intro?: string;
  tone?: "surface" | "canvas";
  children: ReactNode;
}) {
  return (
    <section
      id={id}
      aria-labelledby={`${id}-title`}
      className={`border-line scroll-mt-4 border-b py-14 ${tone === "surface" ? "bg-surface" : "bg-canvas"}`}
    >
      <div className="mx-auto max-w-6xl px-5">
        <h2 id={`${id}-title`} className="text-[1.75rem] leading-tight font-bold">
          {title}
        </h2>
        <div className="bg-primary mt-3 h-1 w-16" aria-hidden="true" />
        {intro ? <p className="text-ink-soft mt-4 max-w-3xl text-xl leading-relaxed">{intro}</p> : null}
        <div className="mt-8">{children}</div>
      </div>
    </section>
  );
}
