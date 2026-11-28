// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import HomePage from "@/app/page";
import { messages } from "@/i18n";

describe("home page", () => {
  it("shows exactly one primary action: the mic", () => {
    render(<HomePage />);
    const buttons = screen.getAllByRole("button");
    expect(buttons).toHaveLength(1);
    expect(buttons[0]).toHaveAccessibleName(messages.hi.micLabel);
  });
});
