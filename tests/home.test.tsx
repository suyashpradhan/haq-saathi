// @vitest-environment jsdom
import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import HomePage from "@/app/page";
import { messages } from "@/i18n";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));

describe("home page", () => {
  beforeEach(() => localStorage.clear());

  it("leads with the giant mic, and offers only the demo and a language switch besides", () => {
    render(<HomePage />);
    const buttons = screen.getAllByRole("button");
    expect(buttons[0]).toHaveAccessibleName("हिंदी");
    expect(screen.getByRole("button", { name: messages.hi.micLabel })).toBeEnabled();
    expect(screen.getByRole("button", { name: messages.hi.demoLink })).toBeInTheDocument();
    expect(buttons).toHaveLength(4);
  });

  it("switches the whole screen to English", () => {
    render(<HomePage />);
    fireEvent.click(screen.getByRole("button", { name: "English" }));
    expect(screen.getByRole("button", { name: messages.en.micLabel })).toBeInTheDocument();
    expect(screen.getByText(messages.en.tagline)).toBeInTheDocument();
    expect(localStorage.getItem("haq.uiLanguage")).toBe("en");
  });
});
