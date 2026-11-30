import { createRef, type ReactNode } from "react";
import { act, renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { ThemeProvider } from "@/components/theme";
import { PROMPT } from "@/components/terminal/shared";
import { useTerminalShell } from "./use-terminal-shell";

function Wrapper({ children }: { children: ReactNode }) {
  return <ThemeProvider>{children}</ThemeProvider>;
}

function setup() {
  const focusInput = vi.fn();
  const inputRef = createRef<HTMLTextAreaElement>();
  const hook = renderHook(() => useTerminalShell({ inputRef, focusInput }), {
    wrapper: Wrapper,
  });

  return { ...hook, focusInput };
}

describe("useTerminalShell", () => {
  it("submits the current value, clears the input, and restores focus", () => {
    const { result, focusInput } = setup();

    act(() => result.current.changeValue("echo hi"));
    expect(result.current.value).toBe("echo hi");

    act(() => result.current.runValue());

    expect(result.current.value).toBe("");
    expect(focusInput).toHaveBeenCalledTimes(1);
    expect(
      result.current.entries.some(
        (entry) => entry.kind === "input" && entry.text === "echo hi",
      ),
    ).toBe(true);
  });

  it("interrupts the line, marks it, and restores focus without running it", () => {
    const { result, focusInput } = setup();

    act(() => result.current.changeValue("asdf"));
    act(() => result.current.interruptLine());

    expect(result.current.value).toBe("");
    expect(focusInput).toHaveBeenCalledTimes(1);
    expect(result.current.entries).toEqual([
      { id: 0, kind: "input", text: "asdf^C", prompt: PROMPT },
    ]);
  });

  it("clears active completions when interrupting", () => {
    const { result } = setup();

    act(() => result.current.changeValue("s"));
    act(() => result.current.complete());
    expect(result.current.suggestions).not.toEqual([]);

    act(() => result.current.interruptLine());

    expect(result.current.suggestions).toEqual([]);
    expect(result.current.entries.at(-1)?.text).toBe("s^C");
  });

  it("runs help through the same submit path", () => {
    const { result } = setup();

    act(() => result.current.runHelp());

    expect(result.current.value).toBe("");
    expect(
      result.current.entries.some(
        (entry) => entry.kind === "input" && entry.text === "help",
      ),
    ).toBe(true);
  });

  it("completes a known command and clears suggestions when typing again", () => {
    const { result } = setup();

    act(() => result.current.changeValue("the"));
    act(() => result.current.complete());

    expect(result.current.value).toBe("theme ");

    act(() => result.current.changeValue("them"));
    expect(result.current.suggestions).toEqual([]);
  });

  it("completes an argument value from the registry", () => {
    const { result } = setup();

    act(() => result.current.changeValue("theme d"));
    act(() => result.current.complete());

    expect(result.current.value).toBe("theme dark ");
  });

  it("exposes ambiguous completions and clears them on submit", () => {
    const { result } = setup();

    act(() => result.current.changeValue("s"));
    act(() => result.current.complete());
    expect(result.current.suggestions).toEqual(["shutdown", "sudo"]);

    act(() => result.current.runValue());
    expect(result.current.suggestions).toEqual([]);
  });

  it("cycles ambiguous completions and accepts without submitting", () => {
    const { result } = setup();

    act(() => result.current.changeValue("s"));
    act(() => result.current.complete());
    expect(result.current.activeSuggestion).toBe(0);

    act(() => result.current.complete());
    expect(result.current.value).toBe("s");
    expect(result.current.activeSuggestion).toBe(1);

    const entryCount = result.current.entries.length;
    let accepted = false;
    act(() => {
      accepted = result.current.acceptCompletion();
    });

    expect(accepted).toBe(true);
    expect(result.current.suggestions).toEqual([]);
    expect(result.current.entries).toHaveLength(entryCount);
  });

  it("keeps filesystem deletions visible to later commands", () => {
    const { result } = setup();
    const lastOutput = () =>
      result.current.entries.findLast((entry) => entry.kind === "output")?.text;

    act(() => result.current.changeValue("ls"));
    act(() => result.current.runValue());
    expect(lastOutput()).toContain("Documents");

    act(() => result.current.changeValue("rm -rf Documents"));
    act(() => result.current.runValue());

    act(() => result.current.changeValue("ls"));
    act(() => result.current.runValue());
    expect(lastOutput()).not.toContain("Documents");
  });

  it("keeps the working directory when a protected path is removed", () => {
    const { result } = setup();

    act(() => result.current.changeValue("rm -rf /home/"));
    act(() => result.current.runValue());
    expect(result.current.entries.at(-1)?.text).toContain("Permission denied");

    act(() => result.current.changeValue("ls"));
    act(() => result.current.runValue());
    expect(result.current.entries.at(-1)?.text).toContain("Documents");
  });

  it("updates the prompt and relative completion after cd", () => {
    const { result } = setup();

    act(() => result.current.changeValue("cd Documents"));
    act(() => result.current.runValue());

    expect(result.current.cwd).toBe("/home/rizkyfauziilmi/Documents");
    // The submitted line keeps the prompt it was typed at.
    expect(result.current.entries.at(-1)?.prompt).toBe(PROMPT);

    act(() => result.current.changeValue("ls no"));
    act(() => result.current.complete());
    expect(result.current.value).toBe("ls notes.txt ");

    act(() => result.current.changeValue("cd .."));
    act(() => result.current.runValue());
    expect(result.current.cwd).toBe("/home/rizkyfauziilmi");
    expect(result.current.entries.at(-1)?.prompt).toBe(
      "rizkyfauziilmi@portofolio:~/Documents$",
    );
  });

  it("completes a path from the live filesystem", () => {
    const { result } = setup();

    act(() => result.current.changeValue("ls .ba"));
    act(() => result.current.complete());

    expect(result.current.value).toBe("ls .bashrc ");
  });

  it("supports a create, write, read, and remove workflow", () => {
    const { result } = setup();
    const run = (command: string) => {
      act(() => result.current.changeValue(command));
      act(() => result.current.runValue());
    };
    const lastOutput = () =>
      result.current.entries.findLast((entry) => entry.kind === "output")?.text;

    run("mkdir notes");
    run("touch notes/hello.txt");
    run('echo "Halo" > notes/hello.txt');
    run('echo "Baris 2" >> notes/hello.txt');
    run("cat -n notes/hello.txt");

    expect(lastOutput()).toBe("     1\tHalo\n     2\tBaris 2");

    run("rm -r notes");
    run("cat notes/hello.txt");

    expect(lastOutput()).toBe(
      "cat: notes/hello.txt: No such file or directory",
    );
  });

  it("exits an active TUI and restores focus", () => {
    const { result, focusInput } = setup();

    act(() => result.current.changeValue("projects"));
    act(() => result.current.runValue());
    expect(result.current.activeTui).toBe("projects");

    act(() => result.current.leaveTui());

    expect(result.current.activeTui).toBeNull();
    expect(focusInput).toHaveBeenCalledTimes(2);
  });

  it("runs the hobby command and restores focus on exit", () => {
    const { result, focusInput } = setup();

    act(() => result.current.changeValue("hobby"));
    act(() => result.current.runValue());
    expect(result.current.activeTui).toBe("hobby");

    act(() => result.current.leaveTui());

    expect(result.current.activeTui).toBeNull();
    expect(focusInput).toHaveBeenCalledTimes(2);
  });
});
