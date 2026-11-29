import { act, fireEvent, renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import type { HobbyEntry } from "../../data";
import {
  createInitialHobbyTuiState,
  hobbyTuiReducer,
  useHobbyTui,
} from "./use-hobby-tui";

const ENTRIES: HobbyEntry[] = Array.from({ length: 4 }, (_, index) => ({
  kind: "drawing",
  id: `entry-${index}`,
  hobbyTitle: "Hobby",
  hobbyDescription: "Description for this hobby.",
  image: {
    id: `image-${index}`,
    src: "",
    alt: "",
    caption: `Entry ${index}`,
  },
}));

describe("hobbyTuiReducer", () => {
  it("wraps navigation in both directions", () => {
    let state = createInitialHobbyTuiState();
    state = hobbyTuiReducer(state, { type: "move", delta: -1, length: 4 });
    expect(state.selectedIndex).toBe(3);

    state = hobbyTuiReducer(state, { type: "move", delta: 1, length: 4 });
    expect(state.selectedIndex).toBe(0);
  });

  it("ignores movement when there are no entries", () => {
    const state = createInitialHobbyTuiState();
    expect(hobbyTuiReducer(state, { type: "move", delta: 1, length: 0 })).toBe(
      state,
    );
  });

  it("opens and closes the detail view", () => {
    let state = createInitialHobbyTuiState();
    const id = ENTRIES[0].id;

    state = hobbyTuiReducer(state, { type: "toggle", id });
    expect(state.expandedId).toBe(id);

    state = hobbyTuiReducer(state, { type: "close-detail" });
    expect(state.expandedId).toBeNull();
    expect(hobbyTuiReducer(state, { type: "close-detail" })).toBe(state);
  });

  it("does not navigate while the detail view is open", () => {
    const state = hobbyTuiReducer(createInitialHobbyTuiState(), {
      type: "toggle",
      id: ENTRIES[0].id,
    });

    expect(hobbyTuiReducer(state, { type: "move", delta: 1, length: 4 })).toBe(
      state,
    );
  });

  it("selecting another row moves the cursor and closes detail", () => {
    let state = hobbyTuiReducer(createInitialHobbyTuiState(), {
      type: "toggle",
      id: ENTRIES[0].id,
    });

    state = hobbyTuiReducer(state, {
      type: "select",
      index: 2,
      id: ENTRIES[2].id,
    });

    expect(state).toEqual({ selectedIndex: 2, expandedId: null });
  });

  it("clicking the already selected row toggles its detail", () => {
    const state = createInitialHobbyTuiState();

    const opened = hobbyTuiReducer(state, {
      type: "select",
      index: 0,
      id: ENTRIES[0].id,
    });
    const closed = hobbyTuiReducer(opened, {
      type: "select",
      index: 0,
      id: ENTRIES[0].id,
    });

    expect(opened.expandedId).toBe(ENTRIES[0].id);
    expect(closed.expandedId).toBeNull();
  });
});

describe("useHobbyTui", () => {
  it("navigates, expands, and exits from the keyboard", () => {
    const onExit = vi.fn();
    const { result } = renderHook(() => useHobbyTui(ENTRIES, onExit));

    act(() => fireEvent.keyDown(window, { key: "ArrowDown" }));
    expect(result.current.selectedIndex).toBe(1);

    act(() => fireEvent.keyDown(window, { key: "j" }));
    expect(result.current.selectedIndex).toBe(2);

    act(() => fireEvent.keyDown(window, { key: "k" }));
    expect(result.current.selectedIndex).toBe(1);

    act(() => fireEvent.keyDown(window, { key: "Enter" }));
    expect(result.current.expandedId).toBe(ENTRIES[1].id);

    act(() => fireEvent.keyDown(window, { key: "Escape" }));
    expect(result.current.expandedId).toBeNull();

    act(() => fireEvent.keyDown(window, { key: "q" }));
    expect(onExit).toHaveBeenCalledOnce();
  });

  it("exits with ctrl+c but not with other ctrl combinations", () => {
    const onExit = vi.fn();
    renderHook(() => useHobbyTui(ENTRIES, onExit));

    act(() => fireEvent.keyDown(window, { key: "a", ctrlKey: true }));
    expect(onExit).not.toHaveBeenCalled();

    act(() => fireEvent.keyDown(window, { key: "c", ctrlKey: true }));
    expect(onExit).toHaveBeenCalledOnce();
  });

  it("steps back with Esc/q and quits with ctrl+c from detail", () => {
    const onExit = vi.fn();
    const { result } = renderHook(() => useHobbyTui(ENTRIES, onExit));

    act(() => fireEvent.keyDown(window, { key: "Enter" }));
    expect(result.current.expandedId).toBe(ENTRIES[0].id);

    act(() => fireEvent.keyDown(window, { key: "q" }));
    expect(result.current.expandedId).toBeNull();
    expect(onExit).not.toHaveBeenCalled();

    act(() => fireEvent.keyDown(window, { key: "Enter" }));
    act(() => fireEvent.keyDown(window, { key: "Escape" }));
    expect(result.current.expandedId).toBeNull();

    act(() => fireEvent.keyDown(window, { key: "Enter" }));
    act(() => fireEvent.keyDown(window, { key: "c", ctrlKey: true }));
    expect(onExit).toHaveBeenCalledOnce();
  });

  it("ignores keys while composing or typing in a field", () => {
    const onExit = vi.fn();
    renderHook(() => useHobbyTui(ENTRIES, onExit));
    const input = document.createElement("input");
    document.body.append(input);

    try {
      act(() => fireEvent.keyDown(window, { key: "q", isComposing: true }));
      act(() => fireEvent.keyDown(input, { key: "q" }));
      expect(onExit).not.toHaveBeenCalled();
    } finally {
      input.remove();
    }
  });

  it("removes its window listener on unmount", () => {
    const onExit = vi.fn();
    const { unmount } = renderHook(() => useHobbyTui(ENTRIES, onExit));

    unmount();
    act(() => fireEvent.keyDown(window, { key: "q" }));

    expect(onExit).not.toHaveBeenCalled();
  });
});
