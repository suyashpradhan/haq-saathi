import type { ReactNode, RefObject } from "react";
import type { Messages } from "@/i18n";

function Column({
  id,
  title,
  scrollRef,
  footer,
  children,
}: {
  id: string;
  title: string;
  scrollRef?: RefObject<HTMLDivElement | null>;
  footer?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section aria-labelledby={`${id}-title`} className="bg-canvas flex min-h-0 flex-col">
      <h2
        id={`${id}-title`}
        className="bg-surface border-line text-primary-strong border-b px-4 py-2.5 text-base font-bold tracking-wide uppercase"
      >
        {title}
      </h2>
      <div ref={scrollRef} className="min-h-0 flex-1 overflow-y-auto">
        {children}
      </div>
      {footer ? <div className="bg-surface border-line border-t p-3">{footer}</div> : null}
    </section>
  );
}

/**
 * The case on a laptop, for a helper sitting with the family: the talk on the
 * left, what the family is owed in the middle, the facts and evidence on the
 * right. Everything stays in view, so you can watch words turn into money.
 */
export function Workspace({
  m,
  header,
  talk,
  talkFooter,
  talkRef,
  owed,
  evidence,
  bottom,
}: {
  m: Messages;
  header: ReactNode;
  talk: ReactNode;
  talkFooter: ReactNode;
  talkRef: RefObject<HTMLDivElement | null>;
  owed: ReactNode;
  evidence: ReactNode;
  bottom: ReactNode;
}) {
  return (
    <div className="flex h-dvh flex-col">
      {header}
      <main className="divide-line grid min-h-0 flex-1 grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)_minmax(0,0.95fr)] divide-x">
        <Column id="col-talk" title={m.colConversation} scrollRef={talkRef} footer={talkFooter}>
          {talk}
        </Column>
        <Column id="col-owed" title={m.colOwed}>
          {owed}
        </Column>
        <Column id="col-evidence" title={m.colEvidence}>
          {evidence}
        </Column>
      </main>
      {bottom}
    </div>
  );
}
