// @vitest-environment jsdom
import { fireEvent, render, screen, within } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { GawahTab } from "@/components/case/GawahTab";
import { KagazTab, timeline } from "@/components/case/KagazTab";
import { DocView } from "@/components/papers/DocView";
import { SpeakerProvider } from "@/components/voice/Speaker";
import type { CaseState } from "@/domain/caseState";
import { buildClaimPack, spokenSummaryTemplate } from "@/documents";
import { messages } from "@/i18n";
import { viewCase } from "@/pipeline";
import type { Evaluation } from "@/rules/types";
import { rameshFullStory } from "../support/demoCase";

vi.mock("next/link", () => ({
  default: ({ href, children, ...rest }: { href: string; children: ReactNode }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

const m = messages.hi;
const wrap = (ui: ReactNode) => render(<SpeakerProvider>{ui}</SpeakerProvider>);
const analyser = { current: null };

let ramesh: { state: CaseState; evaluation: Evaluation };
let close = () => undefined as void;
beforeAll(async () => {
  const story = await rameshFullStory();
  const view = viewCase(story.env.deps, story.caseId);
  ramesh = { state: view.state, evaluation: view.evaluation };
  close = story.env.close;
});
afterAll(() => close());

function gawah(onConfirm = vi.fn(), onRecord = vi.fn(), state = ramesh.state) {
  wrap(
    <GawahTab
      state={state}
      lang="hi"
      m={m}
      micState="idle"
      startedAt={null}
      liveText=""
      analyser={analyser}
      working={false}
      added={null}
      notice={null}
      pickLanguage={null}
      answering={false}
      onRecord={onRecord}
      onConfirm={onConfirm}
    />,
  );
  return { onConfirm, onRecord };
}

describe("Gawah tab", () => {
  it("offers the bundled witness in a demo as one big button, until it has played", () => {
    const { onRecord } = gawah(vi.fn(), vi.fn(), { ...ramesh.state, witnesses: [] });
    fireEvent.click(screen.getByRole("button", { name: m.gawahDemo }));
    expect(onRecord).toHaveBeenCalledOnce();
  });

  it("hides the demo witness button once the bundled witness is in the case", () => {
    gawah();
    expect(screen.queryByRole("button", { name: m.gawahDemo })).not.toBeInTheDocument();
  });

  it("shows the account, its translation, the vehicle and what joined the case", () => {
    gawah();
    const card = screen.getByRole("article");
    expect(within(card).getByText(/white lorry/)).toBeInTheDocument();
    // Once as a vehicle chip, once as the fact added to the case.
    expect(within(card).getAllByText("KA 05…")).toHaveLength(2);
    expect(within(card).getByText(m.addedToCase)).toBeInTheDocument();
    expect(within(card).getByText(m.gawahSample)).toBeInTheDocument();
  });

  it("lets the family confirm a heard vehicle detail with Haan", () => {
    const { onConfirm } = gawah();
    fireEvent.click(screen.getAllByRole("button", { name: m.yes })[0]!);
    expect(onConfirm).toHaveBeenCalledWith(expect.any(String), "yes");
  });

  it("shows the short fingerprint, and the full one on tap", () => {
    gawah();
    const sha = ramesh.state.witnesses[0]!.sha256;
    expect(screen.getByText(`${sha.slice(0, 16)}…`)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: m.gawahHashShow }));
    expect(screen.getByText(sha)).toBeInTheDocument();
  });
});

describe("Kagaz tab", () => {
  it("puts the story in time order, from the accident to the last diary note", () => {
    const kinds = timeline(ramesh.state).map((t) => t.kind);
    expect(kinds).toEqual(["accident", "admitted", "witness", "diary", "diary"]);
  });

  it("shows the facts each diary note changed, and a way to the papers", () => {
    wrap(
      <KagazTab
        state={ramesh.state}
        lang="en"
        m={messages.en}
        micState="idle"
        startedAt={null}
        liveText=""
        analyser={analyser}
        working={false}
        added={null}
        notice={null}
        typing={false}
        setTyping={() => undefined}
        onMic={() => undefined}
        onType={() => undefined}
        listen={{ playing: false, busy: false, onPress: () => undefined }}
        papersHref="/case/x/papers"
      />,
    );
    expect(screen.getByText("0412/2026")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: messages.en.packMake })).toHaveAttribute(
      "href",
      "/case/x/papers",
    );
    expect(screen.getByRole("button", { name: /Hear the whole case/ })).toBeInTheDocument();
  });
});

describe("a printed paper", () => {
  it("draws a blank line for each unknown, labelled for screen readers", () => {
    const docs = buildClaimPack(ramesh.state, ramesh.evaluation, {
      spoken: spokenSummaryTemplate(ramesh.state, ramesh.evaluation, "en"),
      printable: "Summary.",
      language: "en",
      source: "template",
    });
    render(<DocView doc={docs[0]!} first />);
    expect(screen.getByRole("heading", { name: "Form I: hit-and-run claim" })).toBeInTheDocument();
    expect(screen.getAllByText("(blank, fill by hand)").length).toBeGreaterThan(3);
    expect(screen.getByText("Ramesh Kumar")).toBeInTheDocument();
  });
});
