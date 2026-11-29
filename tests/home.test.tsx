// @vitest-environment jsdom
import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import HomePage from "@/app/page";
import { messages } from "@/i18n";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));

describe("home page", () => {
  beforeEach(() => localStorage.clear());

  it("leads with the giant mic; besides it only help, the demo and a language switch", () => {
    render(<HomePage />);
    const buttons = screen.getAllByRole("button");
    expect(buttons[0]).toHaveAccessibleName(messages.hi.madad);
    expect(buttons[1]).toHaveAccessibleName("हिंदी");
    expect(screen.getByRole("button", { name: messages.hi.micLabel })).toBeEnabled();
    expect(screen.getByRole("button", { name: messages.hi.demoLink })).toBeInTheDocument();
    expect(buttons).toHaveLength(5);
  });

  it("opens the help sheet with 112, 15100 and 14416 as phone links", () => {
    render(<HomePage />);
    fireEvent.click(screen.getByRole("button", { name: messages.hi.madad }));
    const sheet = screen.getByRole("dialog", { name: messages.hi.madadTitle });
    const numbers = Array.from(sheet.querySelectorAll("a")).map((a) => a.getAttribute("href"));
    expect(numbers).toEqual(["tel:112", "tel:15100", "tel:14416"]);
    expect(sheet).toHaveTextContent("कानूनी सलाह नहीं");
    fireEvent.keyDown(window, { key: "Escape" });
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("switches the whole screen to English", () => {
    render(<HomePage />);
    fireEvent.click(screen.getByRole("button", { name: "English" }));
    expect(screen.getByRole("button", { name: messages.en.micLabel })).toBeInTheDocument();
    expect(screen.getByText(messages.en.tagline)).toBeInTheDocument();
    expect(localStorage.getItem("haq.uiLanguage")).toBe("en");
  });
});
