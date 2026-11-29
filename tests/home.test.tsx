// @vitest-environment jsdom
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import HomePage from "@/app/page";
import { messages } from "@/i18n";
import { landing } from "@/i18n/landing";
import { PM_RAHAT } from "@/rules/entitlements";
import { formatInr } from "@/rules/money";

const push = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));
const startCase = vi.fn(async (demo: boolean) => (demo ? "/case/demo-1" : "/case/live-1"));
vi.mock("@/components/client/startCase", () => ({ startCase: (demo: boolean) => startCase(demo) }));

describe("landing page", () => {
  beforeEach(() => {
    localStorage.clear();
    push.mockClear();
    startCase.mockClear();
  });

  it("opens in English and says what the product is, and that it is not a government site", () => {
    render(<HomePage />);
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(landing.hero.title.en);
    expect(screen.getAllByText(landing.independent.en).length).toBeGreaterThan(0);
    expect(screen.getAllByRole("button", { name: landing.start.en }).length).toBeGreaterThan(0);
    expect(screen.getAllByRole("button", { name: landing.demo.en })[0]).toBeEnabled();
  });

  it("lists all seven entitlements with amounts taken from the rules", () => {
    render(<HomePage />);
    const table = screen.getByRole("table");
    expect(within(table).getAllByRole("row")).toHaveLength(1 + 7);
    expect(table).toHaveTextContent(formatInr(PM_RAHAT.maxCover));
  });

  it("starts the demo case and goes to it", async () => {
    render(<HomePage />);
    fireEvent.click(screen.getAllByRole("button", { name: landing.demo.en })[0]!);
    await waitFor(() => expect(push).toHaveBeenCalledWith("/case/demo-1"));
    expect(startCase).toHaveBeenCalledWith(true);
  });

  it("opens the help sheet with 112, 15100 and 14416 as phone links", () => {
    render(<HomePage />);
    fireEvent.click(screen.getByRole("button", { name: messages.en.madad }));
    const sheet = screen.getByRole("dialog", { name: messages.en.madadTitle });
    const numbers = Array.from(sheet.querySelectorAll("a")).map((a) => a.getAttribute("href"));
    expect(numbers).toEqual(["tel:112", "tel:15100", "tel:14416"]);
    expect(sheet).toHaveTextContent("not legal advice");
    fireEvent.keyDown(window, { key: "Escape" });
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("switches the whole page to Hindi and remembers it", () => {
    render(<HomePage />);
    fireEvent.click(screen.getByRole("button", { name: "हिंदी" }));
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(landing.hero.title.hi);
    expect(screen.getAllByRole("button", { name: landing.demo.hi }).length).toBeGreaterThan(0);
    expect(localStorage.getItem("haq.uiLanguage")).toBe("hi");
  });
});
