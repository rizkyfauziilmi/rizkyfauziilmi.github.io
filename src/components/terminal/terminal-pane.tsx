import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  type ComponentType,
  type RefObject,
} from "react";

import { InputGroup } from "@/components/ui/input-group";
import { useTerminalShell } from "@/hooks";
import type { TuiView } from "./commands";
import { buildPrompt } from "./shared";
import { BlockCaretInput, TerminalKeyBar, TerminalPrompt } from "./input";
import { CommandSuggestions, HaltedScreen, TerminalEntryView } from "./output";
import { ContactTui, CvTui, HobbyTui, ProjectsTui } from "./tui";

const DEFAULT_PLACEHOLDER = "type 'help'";

const TUI_VIEWS: Record<TuiView, ComponentType<{ onExit: () => void }>> = {
  projects: ProjectsTui,
  contact: ContactTui,
  cv: CvTui,
  hobby: HobbyTui,
};

interface TerminalPaneProps {
  inputRef: RefObject<HTMLTextAreaElement | null>;
  focusInput: () => void;
}

export function TerminalPane({ inputRef, focusInput }: TerminalPaneProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const {
    entries,
    value,
    cwd,
    isHalted,
    activeTui,
    changeValue,
    navigate,
    complete,
    suggestions,
    activeSuggestion,
    hasSelection,
    acceptCompletion,
    clearSuggestions,
    interruptLine,
    runValue,
    runHelp,
    leaveTui,
    powerOn,
  } = useTerminalShell({ inputRef, focusInput });
  const prompt = buildPrompt(cwd);

  const scrollToEnd = useCallback(() => {
    const container = scrollRef.current;
    if (!container) return;
    container.scrollTop = container.scrollHeight;
  }, []);

  useLayoutEffect(() => {
    scrollToEnd();
  }, [entries, value, suggestions, scrollToEnd]);

  useEffect(() => {
    const container = scrollRef.current;
    if (!container) return;

    // Content height can change after render (wrapped text, avatar image),
    // so scrolling on entries alone is not enough.
    const observer = new ResizeObserver(scrollToEnd);
    observer.observe(container);

    return () => observer.disconnect();
  }, [scrollToEnd]);

  const showsTui = !isHalted && activeTui !== null;
  const ActiveTui = activeTui ? TUI_VIEWS[activeTui] : null;

  return (
    // min-h-0 lets the pane shrink in the flex column; scrolling stays here
    // so the title bar is never pushed off-screen. The TUI owns its own scroll.
    <div
      ref={scrollRef}
      className={
        "min-h-0 flex-1 overscroll-contain px-3 py-2 font-mono text-sm sm:px-4 " +
        (showsTui ? "overflow-hidden" : "overflow-y-auto")
      }
    >
      {isHalted ? (
        <HaltedScreen onPowerOn={powerOn} />
      ) : ActiveTui ? (
        <ActiveTui onExit={leaveTui} />
      ) : (
        <div className="flex flex-col gap-1">
          {entries.map((entry) => (
            <TerminalEntryView key={entry.id} entry={entry} />
          ))}
          <TerminalKeyBar inputRef={inputRef} />
          <InputGroup variant="none-style">
            <TerminalPrompt prompt={prompt} />
            <BlockCaretInput
              inputRef={inputRef}
              value={value}
              prompt={prompt}
              onChange={changeValue}
              onHistoryNavigate={navigate}
              onComplete={complete}
              onAcceptCompletion={acceptCompletion}
              onCancelCompletion={clearSuggestions}
              hasCompletionSelection={hasSelection}
              onSubmit={runValue}
              onHelp={runHelp}
              onInterrupt={interruptLine}
              placeholder={DEFAULT_PLACEHOLDER}
            />
          </InputGroup>
          <CommandSuggestions
            names={suggestions}
            activeIndex={activeSuggestion}
          />
        </div>
      )}
    </div>
  );
}
