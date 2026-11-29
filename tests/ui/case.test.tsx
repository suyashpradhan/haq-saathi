// @vitest-environment jsdom
import { fireEvent, render, screen, within } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { EntitlementCard } from "@/components/case/EntitlementCard";
import { HaqTab } from "@/components/case/HaqTab";
import { QuestionCard } from "@/components/case/QuestionCard";
import { SpeakForMe } from "@/components/case/SpeakForMe";
import { UrgentCard } from "@/components/case/UrgentCard";
import { SpeakerProvider } from "@/components/voice/Speaker";
import type { CaseState } from "@/domain/caseState";
import { messages } from "@/i18n";
import type { Evaluation } from "@/rules/types";
import { buildScript } from "@/scripts";
import { rameshAfterWitness } from "../support/demoCase";

const m = messages.hi;
const wrap = (ui: ReactNode) => render(<SpeakerProvider>{ui}</SpeakerProvider>);

let ramesh: { state: CaseState; evaluation: Evaluation };
beforeAll(async () => {
  ramesh = await rameshAfterWitness();
});

describe("Haq tab", () => {
  it("shows an 'up to' total, never a promise, and groups by status with a word", () => {
    wrap(<HaqTab {...ramesh} lang="hi" m={m} onOpenScript={() => undefined} />);
    const total = screen.getByRole("region", { name: m.haqTotalLabel });
    expect(within(total).getByText(/^₹[\d,]+ तक$/)).toBeInTheDocument();
    expect(screen.getByText(m.haqTotalNote)).toBeInTheDocument();
    expect(screen.getByRole("region", { name: m.statusPakka })).toBeInTheDocument();
    expect(screen.getByRole("region", { name: m.statusMaybe })).toBeInTheDocument();
  });

  it("puts the not-legal-advice line and the 15100 number on every card", () => {
    wrap(<HaqTab {...ramesh} lang="hi" m={m} onOpenScript={() => undefined} />);
    const cards = screen.getAllByRole("article");
    expect(cards).toHaveLength(7);
    for (const card of cards) {
      expect(within(card).getByText(m.disclaimer, { exact: false })).toBeInTheDocument();
      expect(within(card).getByRole("link", { name: "15100" })).toHaveAttribute(
        "href",
        "tel:15100",
      );
    }
  });
});

describe("entitlement card", () => {
  it("reveals the exact words a fact came from", () => {
    const pmRahat = ramesh.evaluation.entitlements.find((e) => e.id === "pm_rahat")!;
    wrap(
      <EntitlementCard
        e={pmRahat}
        state={ramesh.state}
        scripts={["hospital_pm_rahat"]}
        lang="hi"
        m={m}
        onOpenScript={() => undefined}
      />,
    );
    const chip = screen.getByRole("button", { name: /अस्पताल पहुँचने का समय/ });
    expect(chip).toHaveAttribute("aria-expanded", "false");
    fireEvent.click(chip);
    expect(screen.getByText(/saade baarah baje pahunche the/)).toBeInTheDocument();
    expect(screen.getByText(m.saidByUser)).toBeInTheDocument();
  });

  it("offers Ye boliye for the scripts that protect it", () => {
    const onOpen = vi.fn();
    const pmRahat = ramesh.evaluation.entitlements.find((e) => e.id === "pm_rahat")!;
    wrap(
      <EntitlementCard
        e={pmRahat}
        state={ramesh.state}
        scripts={["hospital_pm_rahat"]}
        lang="hi"
        m={m}
        onOpenScript={onOpen}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: new RegExp(m.speakForMe) }));
    expect(onOpen).toHaveBeenCalledWith("hospital_pm_rahat");
  });
});

describe("urgent card", () => {
  it("counts down from the rules engine's clock", () => {
    const top = ramesh.evaluation.actions[0]!;
    const clock = ramesh.evaluation.clocks.find((c) => c.id === "pm_rahat_police_confirmation")!;
    const now = Date.parse(clock.deadline) - 19.5 * 3_600_000;
    wrap(
      <UrgentCard
        action={{ ...top, clockId: clock.id }}
        clock={clock}
        nowMs={now}
        lang="hi"
        m={m}
        onSpeakForMe={() => undefined}
        onRecordWitness={() => undefined}
      />,
    );
    expect(screen.getByText(/19 घंटे बचे/)).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: m.urgentTitle })).toBeInTheDocument();
  });
});

describe("question card", () => {
  it("gives Haan and Nahi buttons for a yes/no question", () => {
    const onAnswer = vi.fn();
    wrap(
      <QuestionCard
        question={{
          factKey: "firFiled",
          text: "Kya police mein FIR ho gayi hai?",
          answerKind: "yes_no",
          isConfirmation: false,
          reasonCode: "protect_deadline",
        }}
        language="hinglish"
        disabled={false}
        m={m}
        onAnswer={onAnswer}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: m.no }));
    expect(onAnswer).toHaveBeenCalledWith("no");
  });

  it("asks open questions without the buttons", () => {
    wrap(
      <QuestionCard
        question={{
          factKey: "victimAge",
          text: "Unki umar kitni hai?",
          answerKind: "open",
          isConfirmation: false,
          reasonCode: "case_detail",
        }}
        language="hinglish"
        disabled={false}
        m={m}
        onAnswer={() => undefined}
      />,
    );
    expect(screen.queryByRole("button", { name: m.yes })).not.toBeInTheDocument();
  });
});

describe("speak-for-me screen", () => {
  it("shows the lines in the family's language with English for the desk, and closes on Escape", () => {
    const onClose = vi.fn();
    const script = buildScript(
      "police_fir_hit_and_run",
      ramesh.state,
      ramesh.evaluation,
      "hinglish",
    );
    wrap(<SpeakForMe script={script} lang="hi" m={m} onClose={onClose} />);
    const dialog = screen.getByRole("dialog");
    expect(within(dialog).getByText(/KA 05 se shuru hota tha/)).toBeInTheDocument();
    expect(within(dialog).getByText("Its number started with KA 05.")).toBeInTheDocument();
    expect(within(dialog).getByRole("button", { name: new RegExp(m.sunaiye) })).toBeInTheDocument();
    expect(within(dialog).getByRole("button", { name: m.close })).toHaveFocus();
    fireEvent.keyDown(window, { key: "Escape" });
    expect(onClose).toHaveBeenCalled();
  });
});
