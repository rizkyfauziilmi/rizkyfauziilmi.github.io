import {
  useCallback,
  useEffect,
  useRef,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
} from "react";

function hasFinePointer() {
  return window.matchMedia?.("(pointer: fine)").matches ?? true;
}

export function useTerminalFocus() {
  const inputRef = useRef<HTMLTextAreaElement>(null);

  // Defer to the next frame and ignore unfocused tabs so focus restoration
  // never pulls attention away from another window.
  const focusInput = useCallback(() => {
    requestAnimationFrame(() => {
      if (!document.hasFocus()) return;
      if (document.activeElement === inputRef.current) return;
      inputRef.current?.focus({ preventScroll: true });
    });
  }, []);

  useEffect(() => {
    // Touch devices should only open the keyboard when the input is tapped.
    if (hasFinePointer()) inputRef.current?.focus({ preventScroll: true });
  }, []);

  // Capture phase keeps clicks outside the control (including the title bar)
  // from stealing the terminal's exclusive focus. Touch devices keep native
  // tap/scroll behaviour and focus the input only when it is tapped.
  const onPointerDownCapture = useCallback(
    (event: ReactPointerEvent<HTMLElement>) => {
      if (!hasFinePointer()) return;
      if (window.getSelection()?.toString()) return;
      if (
        (event.target as HTMLElement).closest(
          "[data-slot='input-group-control'], [data-tui-interactive]",
        )
      ) {
        return;
      }
      event.preventDefault();
      focusInput();
    },
    [focusInput],
  );

  // Tab is blocked at the root so focus can never escape the terminal input.
  const onKeyDownCapture = useCallback(
    (event: ReactKeyboardEvent<HTMLElement>) => {
      if (event.key !== "Tab") return;
      event.preventDefault();
      focusInput();
    },
    [focusInput],
  );

  const onBlur = useCallback(() => {
    // Refocusing after a touch blur would reopen the mobile keyboard.
    if (!hasFinePointer()) return;
    focusInput();
  }, [focusInput]);

  return {
    inputRef,
    focusInput,
    onPointerDownCapture,
    onKeyDownCapture,
    onBlur,
  };
}
