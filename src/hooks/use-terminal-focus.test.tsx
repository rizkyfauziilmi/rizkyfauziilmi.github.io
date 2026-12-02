import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { useTerminalFocus } from "./use-terminal-focus";

function Harness() {
  const { inputRef } = useTerminalFocus();
  return <textarea ref={inputRef} aria-label="Terminal input" />;
}

function stubPointer(matches: boolean) {
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches,
    media: query,
    onchange: null,
    addListener: () => {},
    removeListener: () => {},
    addEventListener: () => {},
    removeEventListener: () => {},
    dispatchEvent: () => false,
  }));
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("useTerminalFocus", () => {
  it("autofocuses the input on devices with a fine pointer", () => {
    stubPointer(true);

    render(<Harness />);

    expect(document.activeElement).toBe(
      screen.getByRole("textbox", { name: "Terminal input" }),
    );
  });

  it("leaves touch devices unfocused until the input is tapped", () => {
    stubPointer(false);

    render(<Harness />);

    expect(document.activeElement).not.toBe(
      screen.getByRole("textbox", { name: "Terminal input" }),
    );
  });
});
