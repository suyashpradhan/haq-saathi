// @vitest-environment jsdom
import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { arrivedInBulk, FLOW_SEND_MS, FlowBox } from "@/components/case/FlowBox";
import { messages } from "@/i18n";

const m = messages.en;

describe("arrivedInBulk", () => {
  it("treats pastes and multi-character inserts as dictation", () => {
    expect(arrivedInBulk("insertFromPaste", null, 1)).toBe(true);
    expect(arrivedInBulk("insertReplacementText", null, 1)).toBe(true);
    expect(arrivedInBulk("insertText", "truck safed tha", 15)).toBe(true);
  });

  it("treats single keys and deletions as typing", () => {
    expect(arrivedInBulk("insertText", "a", 1)).toBe(false);
    expect(arrivedInBulk("deleteContentBackward", null, -1)).toBe(false);
    expect(arrivedInBulk("insertLineBreak", null, 1)).toBe(false);
  });
});

describe("FlowBox", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  const box = () => screen.getByRole("textbox", { name: m.flowLabel });
  const type = (text: string) => {
    for (let i = 1; i <= text.length; i++)
      fireEvent.change(box(), { target: { value: text.slice(0, i) } });
  };

  it("sends dictated words by themselves after a short pause, marked as Flow", () => {
    const onSend = vi.fn();
    render(<FlowBox id="f" m={m} busy={false} onSend={onSend} />);
    fireEvent.change(box(), { target: { value: "Truck safed tha, number KA 05 se shuru" } });
    expect(screen.getByRole("status")).toHaveTextContent(m.flowSending);
    act(() => {
      vi.advanceTimersByTime(FLOW_SEND_MS - 100);
    });
    expect(onSend).not.toHaveBeenCalled();
    act(() => {
      vi.advanceTimersByTime(100);
    });
    expect(onSend).toHaveBeenCalledWith("Truck safed tha, number KA 05 se shuru", "flow");
    expect(box()).toHaveValue("");
  });

  it("lets the helper stop the countdown to edit", () => {
    const onSend = vi.fn();
    render(<FlowBox id="f" m={m} busy={false} onSend={onSend} />);
    fireEvent.change(box(), { target: { value: "Raat 9:40 ke aas paas" } });
    fireEvent.click(screen.getByRole("button", { name: m.flowWait }));
    act(() => {
      vi.advanceTimersByTime(FLOW_SEND_MS * 2);
    });
    expect(onSend).not.toHaveBeenCalled();
    expect(box()).toHaveValue("Raat 9:40 ke aas paas");
  });

  it("waits for Enter when the words are typed by hand", () => {
    const onSend = vi.fn();
    render(<FlowBox id="f" m={m} busy={false} onSend={onSend} />);
    type("FIR nahi hui");
    act(() => {
      vi.advanceTimersByTime(FLOW_SEND_MS * 2);
    });
    expect(onSend).not.toHaveBeenCalled();
    fireEvent.keyDown(box(), { key: "Enter" });
    expect(onSend).toHaveBeenCalledWith("FIR nahi hui", "text");
  });

  it("holds dictated words while a reply is on its way, then sends them", () => {
    const onSend = vi.fn();
    const { rerender } = render(<FlowBox id="f" m={m} busy onSend={onSend} />);
    fireEvent.change(box(), { target: { value: "Haan, chai wale ne dekha" } });
    act(() => {
      vi.advanceTimersByTime(FLOW_SEND_MS);
    });
    expect(onSend).not.toHaveBeenCalled();
    expect(screen.getByRole("status")).toHaveTextContent(m.flowWaiting);
    rerender(<FlowBox id="f" m={m} busy={false} onSend={onSend} />);
    act(() => {
      vi.advanceTimersByTime(500);
    });
    expect(onSend).toHaveBeenCalledWith("Haan, chai wale ne dekha", "flow");
  });
});
