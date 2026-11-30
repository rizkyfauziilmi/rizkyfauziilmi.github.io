import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { Toaster } from "@/components/ui/toast";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { DRAWING_NOTE, type HobbyEntry } from "../../data";
import { HobbyDetail } from "./hobby-detail";
import { HobbyList } from "./hobby-list";

const DRAWING_DESCRIPTION =
  "The items below are my drawings — sketches and color studies.";
const BOOK_DESCRIPTION =
  "The items below are books I've read — with honest notes.";

const drawing: HobbyEntry = {
  kind: "drawing",
  id: "digital-drawing:drawing-01",
  hobbyTitle: "Digital Drawing",
  hobbyDescription: DRAWING_DESCRIPTION,
  image: {
    id: "drawing-01",
    src: "/hobbies/drawing-01.svg",
    alt: "Sample artwork with bold circles",
    caption: "Sample drawing",
    href: "/hobbies/drawing-01.svg",
  },
};

const book: HobbyEntry = {
  kind: "book",
  id: "reading:book-01",
  hobbyTitle: "Reading",
  hobbyDescription: BOOK_DESCRIPTION,
  book: {
    id: "book-01",
    title: "Sample Book",
    author: "Sample Author",
    year: 2024,
    synopsis: "A sample synopsis for the book.",
    coverUrl: "https://example.com/cover.jpg",
    status: "finished",
    rating: 4,
    review: "A sample review.",
    href: "https://www.goodreads.com/book/show/1",
  },
};

const entries = [drawing, book];

const writeText = vi.fn(() => Promise.resolve());

const renderDetail = (entry: HobbyEntry, onBack = vi.fn()) =>
  render(
    <>
      <Toaster />
      <HobbyDetail entry={entry} onBack={onBack} />
    </>,
  );

beforeEach(() => {
  writeText.mockReset();
  writeText.mockResolvedValue(undefined);
  Object.defineProperty(navigator, "clipboard", {
    configurable: true,
    value: { writeText },
  });
});

describe("HobbyList", () => {
  it("groups drawings and books and shows only overview text", () => {
    render(
      <HobbyList
        entries={entries}
        selectedIndex={0}
        onSelect={vi.fn()}
        onExit={vi.fn()}
      />,
    );

    const drawingGroup = screen.getByRole("group", {
      name: "Digital Drawing",
    });
    const bookGroup = screen.getByRole("group", { name: "Reading" });

    expect(within(drawingGroup).getByText("Digital Drawing")).toBeTruthy();
    expect(within(bookGroup).getByText("Reading")).toBeTruthy();
    expect(within(drawingGroup).getByText(DRAWING_DESCRIPTION)).toBeTruthy();
    expect(within(bookGroup).getByText(BOOK_DESCRIPTION)).toBeTruthy();
    expect(within(bookGroup).queryByText(DRAWING_DESCRIPTION)).toBeNull();
    expect(screen.getByRole("option", { name: /Sample drawing/ })).toBeTruthy();
    expect(screen.getByRole("option", { name: /Sample Book/ })).toBeTruthy();

    expect(screen.getByText("Sample artwork with bold circles")).toBeTruthy();
    expect(screen.getByText("A sample synopsis for the book.")).toBeTruthy();
    expect(screen.getByText(/Sample Author · 2024/)).toBeTruthy();
    expect(
      within(screen.getByRole("option", { name: /Sample Book/ })).getByText(
        "finished",
      ),
    ).toBeTruthy();

    expect(screen.queryByText("A sample review.")).toBeNull();
    expect(screen.queryByText("4/5")).toBeNull();
    expect(screen.queryByRole("group", { name: /actions/i })).toBeNull();
    expect(
      screen
        .getByRole("option", { name: /Sample drawing/ })
        .getAttribute("aria-selected"),
    ).toBe("true");
  });

  it("shows the drawing clarification without making it selectable", () => {
    render(
      <HobbyList
        entries={[book]}
        selectedIndex={0}
        onSelect={vi.fn()}
        onExit={vi.fn()}
      />,
    );

    const group = screen.getByRole("group", { name: "Digital Drawing" });
    expect(within(group).getByText(DRAWING_NOTE)).toBeTruthy();
    expect(within(group).queryByRole("option")).toBeNull();
    expect(screen.getByText(/1 entries/)).toBeTruthy();
  });

  it("scrolls the selected entry into view when the cursor moves", () => {
    const scrollIntoView = vi.spyOn(Element.prototype, "scrollIntoView");
    const onSelect = vi.fn();
    const onExit = vi.fn();
    const view = render(
      <HobbyList
        entries={entries}
        selectedIndex={0}
        onSelect={onSelect}
        onExit={onExit}
      />,
    );
    scrollIntoView.mockClear();

    view.rerender(
      <HobbyList
        entries={entries}
        selectedIndex={1}
        onSelect={onSelect}
        onExit={onExit}
      />,
    );

    expect(scrollIntoView).toHaveBeenCalledWith({ block: "nearest" });
    expect(
      screen
        .getByRole("option", { name: /Sample Book/ })
        .getAttribute("data-selected"),
    ).toBe("true");
  });

  it("forwards entry clicks and exit", () => {
    const onSelect = vi.fn();
    const onExit = vi.fn();
    render(
      <HobbyList
        entries={entries}
        selectedIndex={0}
        onSelect={onSelect}
        onExit={onExit}
      />,
    );

    fireEvent.click(screen.getByRole("option", { name: /Sample Book/ }));
    expect(onSelect).toHaveBeenCalledWith(1, book.id);

    fireEvent.click(screen.getByRole("button", { name: /back to terminal/i }));
    expect(onExit).toHaveBeenCalledOnce();
  });
});

describe("HobbyDetail", () => {
  it("shows the drawing, its caption, and back without actions", () => {
    const onBack = vi.fn();
    renderDetail(drawing, onBack);

    expect(
      screen.getByRole("heading", { name: "Sample drawing" }),
    ).toBeTruthy();
    expect(screen.getByText("Sample artwork with bold circles")).toBeTruthy();
    expect(
      screen.getByRole("img", { name: "Sample artwork with bold circles" }),
    ).toBeTruthy();

    const open = screen.getByRole("link", { name: /Open Sample drawing/i });
    expect(open.getAttribute("href")).toBe("/hobbies/drawing-01.svg");
    expect(open.getAttribute("target")).toBe("_blank");
    expect(open.getAttribute("rel")).toBe("noreferrer");

    expect(screen.queryByRole("group", { name: /actions/i })).toBeNull();
    expect(screen.queryByRole("button", { name: /copy URL/i })).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: /back to list/i }));
    expect(onBack).toHaveBeenCalledOnce();
  });

  it("shows the full book entry and falls back to the title on cover error", () => {
    renderDetail(book);

    expect(screen.getByRole("heading", { name: "Sample Book" })).toBeTruthy();
    expect(screen.getByText(/Sample Author · 2024/)).toBeTruthy();
    expect(screen.getByText("finished")).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Synopsis" })).toBeTruthy();
    const reviewHeading = screen.getByRole("heading", { name: "Review" });
    expect(reviewHeading).toBeTruthy();
    expect(reviewHeading.parentElement).not.toBeNull();
    expect(
      within(reviewHeading.parentElement as HTMLElement).getByText("4/5"),
    ).toBeTruthy();
    expect(screen.getByText("A sample synopsis for the book.")).toBeTruthy();
    expect(screen.getByText("A sample review.")).toBeTruthy();

    const goodreads = screen.getByRole("link", { name: /open Goodreads/i });
    expect(goodreads.getAttribute("href")).toBe(
      "https://www.goodreads.com/book/show/1",
    );
    expect(goodreads.className).toContain("font-mono");

    fireEvent.error(screen.getByRole("img", { name: "Sample Book cover" }));

    expect(screen.queryByRole("img", { name: "Sample Book cover" })).toBeNull();
    expect(screen.getAllByText("Sample Book").length).toBeGreaterThan(0);
  });

  it("moves between book actions with arrow and h/l keys", () => {
    renderDetail(book);

    const copy = screen.getByRole("button", { name: /copy URL/i });
    const open = screen.getByRole("link", { name: /open Goodreads/i });

    expect(copy.hasAttribute("data-tui-active")).toBe(true);
    fireEvent.keyDown(window, { key: "ArrowRight" });
    expect(open.hasAttribute("data-tui-active")).toBe(true);
    fireEvent.keyDown(window, { key: "ArrowLeft" });
    expect(copy.hasAttribute("data-tui-active")).toBe(true);
    fireEvent.keyDown(window, { key: "l" });
    expect(open.hasAttribute("data-tui-active")).toBe(true);
    fireEvent.keyDown(window, { key: "h" });
    expect(copy.hasAttribute("data-tui-active")).toBe(true);
  });

  it("copies the Goodreads URL from the book action", async () => {
    renderDetail(book);

    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: /copy URL/i }));
    });

    expect(writeText).toHaveBeenCalledWith(book.book.href);
    await waitFor(() =>
      expect(screen.getByText("Copied to clipboard")).toBeTruthy(),
    );
  });
});
