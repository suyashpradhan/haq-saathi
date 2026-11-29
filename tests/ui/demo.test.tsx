// @vitest-environment jsdom
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { DemoBar } from "@/components/case/DemoBar";
import { NoticeBar } from "@/components/case/Listening";
import { MicHelp } from "@/components/case/MicHelp";
import type { DemoDirector } from "@/components/case/useDemoDirector";
import { DEMO_STEPS } from "@/demo/script";
import { messages } from "@/i18n";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));

const m = messages.en;

function director(over: Partial<DemoDirector> = {}): DemoDirector {
  return {
    isDemo: true,
    stepIndex: 2,
    total: DEMO_STEPS.length,
    step: DEMO_STEPS[2] ?? null,
    finished: false,
    busy: false,
    auto: false,
    setAuto: vi.fn(),
    next: vi.fn(() => Promise.resolve()),
    ...over,
  };
}

describe("demo bar", () => {
  it("says where the story is, and Next plays the next part", () => {
    const demo = director();
    render(<DemoBar demo={demo} lang="en" m={m} papersHref="/case/x/papers" />);
    expect(screen.getByText(/Sunita, part 3/)).toBeInTheDocument();
    expect(screen.getByRole("progressbar")).toHaveAttribute("aria-valuenow", "2");
    fireEvent.click(screen.getByRole("button", { name: /Next/ }));
    expect(demo.next).toHaveBeenCalledOnce();
  });

  it("has an auto play switch", () => {
    const demo = director({ auto: true });
    render(<DemoBar demo={demo} lang="en" m={m} papersHref="/case/x/papers" />);
    const toggle = screen.getByRole("switch", { name: m.demoAuto });
    expect(toggle).toHaveAttribute("aria-checked", "true");
    fireEvent.click(toggle);
    expect(demo.setAuto).toHaveBeenCalledWith(false);
  });

  it("cannot be pressed twice while a part is playing", () => {
    render(<DemoBar demo={director({ busy: true })} lang="en" m={m} papersHref="/p" />);
    expect(screen.getByRole("button", { name: /Next/ })).toBeDisabled();
  });

  it("ends with the papers and a way to watch again", () => {
    const demo = director({ finished: true, step: null, stepIndex: DEMO_STEPS.length });
    render(<DemoBar demo={demo} lang="en" m={m} papersHref="/case/x/papers" />);
    expect(screen.getByText(m.demoFinished)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: m.demoOpenPapers })).toHaveAttribute(
      "href",
      "/case/x/papers",
    );
    expect(screen.getByRole("button", { name: m.demoRestart })).toBeInTheDocument();
  });
});

describe("mic problems and retries", () => {
  it("explains how to allow the mic, with typing one tap away", () => {
    const onType = vi.fn();
    const onRetry = vi.fn();
    render(
      <MicHelp problem="denied" m={m} onRetry={onRetry} onType={onType} onClose={vi.fn()} />,
    );
    expect(screen.getByRole("alert")).toHaveTextContent(m.micHelpSteps);
    fireEvent.click(screen.getByRole("button", { name: m.typeInstead }));
    fireEvent.click(screen.getByRole("button", { name: m.micHelpTry }));
    expect(onType).toHaveBeenCalledOnce();
    expect(onRetry).toHaveBeenCalledOnce();
  });

  it("offers only typing when the browser cannot listen at all", () => {
    render(
      <MicHelp problem="unsupported" m={m} onRetry={vi.fn()} onType={vi.fn()} onClose={vi.fn()} />,
    );
    expect(screen.queryByRole("button", { name: m.micHelpTry })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: m.typeInstead })).toBeInTheDocument();
  });

  it("puts a retry button on a connection problem", () => {
    const retry = vi.fn();
    render(<NoticeBar notice={{ key: "networkError", id: 1, retry }} m={m} />);
    fireEvent.click(screen.getByRole("button", { name: m.retry }));
    expect(retry).toHaveBeenCalledOnce();
  });
});
