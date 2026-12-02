import type { RefObject } from "react";

import { Button } from "@/components/ui/button";

interface TerminalKeyBarProps {
  inputRef: RefObject<HTMLTextAreaElement | null>;
}

const KEYS = [
  { id: "tab", label: "Tab", key: "Tab", description: "Complete command" },
  {
    id: "escape",
    label: "Esc",
    key: "Escape",
    description: "Close suggestion",
  },
  {
    id: "interrupt",
    label: "Ctrl C",
    key: "c",
    ctrlKey: true,
    description: "Interrupt line",
  },
  { id: "up", label: "↑", key: "ArrowUp", description: "Previous history" },
  { id: "down", label: "↓", key: "ArrowDown", description: "Next history" },
  { id: "enter", label: "Enter", key: "Enter", description: "Run command" },
] as const;

/** Touch-friendly control keys for the native mobile keyboard. */
export function TerminalKeyBar({ inputRef }: TerminalKeyBarProps) {
  const press = (key: string, ctrlKey = false) => {
    const input = inputRef.current;
    if (!input) return;

    input.dispatchEvent(
      new KeyboardEvent("keydown", {
        key,
        ctrlKey,
        bubbles: true,
        cancelable: true,
      }),
    );
  };

  return (
    <div
      role="toolbar"
      aria-label="Terminal keys"
      data-slot="terminal-key-bar"
      data-tui-interactive=""
      className="flex flex-wrap gap-1 sm:hidden"
    >
      {KEYS.map((key) => (
        <Button
          key={key.id}
          type="button"
          variant="tui"
          size="tui"
          tabIndex={-1}
          aria-label={key.description}
          onPointerDown={(event) => event.preventDefault()}
          onClick={() => press(key.key, "ctrlKey" in key && key.ctrlKey)}
        >
          {key.label}
        </Button>
      ))}
    </div>
  );
}
