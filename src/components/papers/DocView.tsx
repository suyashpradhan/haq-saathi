import type { ClaimDocument, DocBlock } from "@/documents/types";

const BLANK_LINE = (
  <span className="border-ink inline-block w-full min-w-40 border-b border-dotted pt-5">
    <span className="sr-only">(blank, fill by hand)</span>
  </span>
);

function Block({ block }: { block: DocBlock }) {
  switch (block.kind) {
    case "heading":
      return <h3 className="mt-5 text-lg font-bold print:text-base">{block.text}</h3>;
    case "para":
      return <p className="mt-3 leading-relaxed">{block.text}</p>;
    case "note":
      return <p className="text-ink-soft mt-3 text-base italic print:text-sm">{block.text}</p>;
    case "fields": {
      const List = block.numbered ? "ol" : "ul";
      return (
        <List className={`mt-3 space-y-3 ${block.numbered ? "list-decimal pl-6" : ""}`}>
          {block.items.map((f) => (
            <li key={f.label} className="break-inside-avoid">
              <span className="font-semibold">{f.label}:</span>{" "}
              {f.value ? <span>{f.value}</span> : BLANK_LINE}
              {f.note ? (
                <span className="text-ink-soft block text-base italic print:text-sm">{f.note}</span>
              ) : null}
            </li>
          ))}
        </List>
      );
    }
    case "checklist":
      return (
        <ul className="mt-2 space-y-2">
          {block.items.map((item) => (
            <li key={item} className="flex gap-3">
              <span
                aria-hidden="true"
                className="border-ink mt-1 inline-block size-5 shrink-0 rounded border-2"
              />
              <span>{item}</span>
            </li>
          ))}
        </ul>
      );
    case "table":
      return (
        <div className="mt-3 overflow-x-auto print:overflow-visible">
          <table className="w-full min-w-[32rem] border-collapse text-base print:min-w-0 print:text-sm">
            <thead>
              <tr>
                {block.head.map((h) => (
                  <th key={h} className="border-line border px-2 py-1.5 text-left align-top">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {block.rows.map((row, i) => (
                <tr key={i} className="break-inside-avoid">
                  {row.map((cell, j) => (
                    <td key={j} className="border-line border px-2 py-1.5 align-top">
                      {cell}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    case "signature":
      return (
        <div className="mt-8 grid break-inside-avoid grid-cols-2 gap-6">
          {block.lines.map((line) => (
            <div key={line}>
              <div className="border-ink border-b pt-10" />
              <p className="mt-1 text-base print:text-sm">{line}</p>
            </div>
          ))}
        </div>
      );
  }
}

/** One paper, as it looks on screen and on A4. */
export function DocView({ doc, first }: { doc: ClaimDocument; first: boolean }) {
  return (
    <article
      id={`doc-${doc.kind}`}
      lang="en"
      className={`bg-surface rounded-card shadow-card w-full min-w-0 p-5 text-lg break-words print:rounded-none print:p-0 print:text-base print:shadow-none ${
        first ? "" : "print:break-before-page"
      }`}
    >
      <header className="border-ink border-b pb-3">
        <h2 className="text-2xl font-bold print:text-xl">{doc.title}</h2>
        <p className="text-ink-soft mt-1 text-base">{doc.subtitle}</p>
      </header>
      {doc.blocks.map((block, i) => (
        <Block key={i} block={block} />
      ))}
    </article>
  );
}
