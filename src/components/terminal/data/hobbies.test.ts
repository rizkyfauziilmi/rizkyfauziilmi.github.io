import { describe, expect, it } from "vitest";

import {
  DRAWING_HOBBY_TITLE,
  DRAWING_NOTE,
  getHobbyEntries,
  HOBBIES,
} from "./hobbies";

const EXPECTED_HREFS = [
  "https://www.goodreads.com/book/show/54493401-project-hail-mary",
  "https://www.goodreads.com/book/show/53091838-atomic-habits",
  "https://www.goodreads.com/book/show/57743808-funiculi-funicula---before-the-coffee-gets-cold",
  "https://www.goodreads.com/book/show/51536703-confessions",
  "https://www.goodreads.com/book/show/40672036-digital-minimalism",
  "https://www.goodreads.com/book/show/28446637-hujan",
  "https://www.goodreads.com/book/show/6688121-negeri-5-menara",
  "https://www.goodreads.com/book/show/12582489-muhammad-al-fatih-1453",
  "https://www.goodreads.com/book/show/36657793-hyouka",
  "https://www.goodreads.com/book/show/39997626-credit-roll-of-the-fool",
  "https://www.goodreads.com/book/show/43587006-the-kudryavka-sequence",
  "https://www.goodreads.com/book/show/54644237-approximating-the-distance-between-two-people",
  "https://www.goodreads.com/book/show/46256993-the-doll-that-took-a-detour",
  "https://www.goodreads.com/book/show/56280663-even-though-i-m-told-i-now-have-wings",
  "https://www.goodreads.com/book/show/25545511-kitab-tauhid",
  "https://www.goodreads.com/book/show/5740975-tasauf-modern",
  "https://www.goodreads.com/book/show/2767052-the-hunger-games",
];

const READING_INDEXES = [7, 14, 15, 16];

describe("HOBBIES", () => {
  it("keeps hobby metadata honest", () => {
    const ids = HOBBIES.map((hobby) => hobby.id);
    expect(ids).toEqual(["digital-drawing", "reading"]);
    expect(new Set(ids).size).toBe(ids.length);

    const [drawing, reading] = HOBBIES;
    expect(drawing.title).toBe(DRAWING_HOBBY_TITLE);
    expect(drawing.description).toBe(DRAWING_NOTE);
    expect(drawing.gallery).toEqual([]);
    expect(reading.books).toHaveLength(17);

    for (const hobby of HOBBIES) {
      expect(hobby.title.length).toBeGreaterThan(0);
      expect(hobby.category.length).toBeGreaterThan(0);
      expect(hobby.description.length).toBeGreaterThan(40);
      expect(hobby.description).not.toMatch(/placeholder/i);
    }
  });

  it("states that no finished drawings exist yet", () => {
    expect(DRAWING_NOTE).toBe(
      "Still learning — no finished drawings to show yet. I'll add work here once it's ready to share.",
    );
  });

  it("keeps the reading list in the supplied order and status", () => {
    const books = HOBBIES.flatMap((hobby) => hobby.books);
    expect(books).toHaveLength(17);
    expect(books.map((book) => book.href)).toEqual(EXPECTED_HREFS);
    expect(books.map((book) => book.status)).toEqual(
      EXPECTED_HREFS.map((_, index) =>
        READING_INDEXES.includes(index) ? "reading" : "finished",
      ),
    );
    expect(books.map((book) => book.rating)).toEqual([
      4.5,
      4,
      4,
      3.5,
      4.5,
      3.5,
      3,
      null,
      4,
      3.5,
      4,
      3.5,
      3,
      4,
      null,
      null,
      null,
    ]);
    expect(books.filter((book) => book.rating !== null)).toHaveLength(13);
    expect(
      books
        .filter((book) => book.rating !== null)
        .every((book) => book.review !== "—"),
    ).toBe(true);
    expect(
      books
        .filter((book) => book.rating === null)
        .every((book) => book.review === "—"),
    ).toBe(true);
    expect(books[0].review).toContain("Rocky");
    expect(books[1].review).toContain("identity-based change");
  });

  it("keeps synopses in English", () => {
    const indonesianWords =
      /\b(yang|dengan|untuk|dari|dalam|adalah|seorang|pada|telah|mereka|tidak|akan|ia|dia|ini|itu)\b/i;

    for (const book of HOBBIES.flatMap((hobby) => hobby.books)) {
      expect(book.synopsis).not.toMatch(indonesianWords);
    }
  });

  it("keeps book metadata complete", () => {
    const books = HOBBIES.flatMap((hobby) => hobby.books);

    for (const book of books) {
      expect(book.id.length).toBeGreaterThan(0);
      expect(book.title.length).toBeGreaterThan(0);
      expect(book.author.length).toBeGreaterThan(0);
      expect(book.year).toBeGreaterThan(0);
      expect(book.synopsis.length).toBeGreaterThan(40);
      expect(book.synopsis).not.toMatch(/placeholder/i);
      expect(book.coverUrl).toMatch(/^https:\/\//);
      expect(["reading", "finished"]).toContain(book.status);
      expect(book.href).toMatch(/^https:\/\/www\.goodreads\.com\//);
    }

    expect(new Set(books.map((book) => book.id)).size).toBe(books.length);
  });
});

describe("getHobbyEntries", () => {
  const entries = getHobbyEntries(HOBBIES);

  it("exposes only the 17 books as selectable entries", () => {
    expect(entries).toHaveLength(17);
    expect(entries.every((entry) => entry.kind === "book")).toBe(true);
    expect(new Set(entries.map((entry) => entry.id)).size).toBe(entries.length);
    expect([...new Set(entries.map((entry) => entry.hobbyTitle))]).toEqual([
      "Reading",
    ]);
  });

  it("puts books being read before finished books", () => {
    const entries = getHobbyEntries(HOBBIES);

    expect(
      entries.map((entry) => (entry.kind === "book" ? entry.book.href : null)),
    ).toEqual([
      ...READING_INDEXES.map((index) => EXPECTED_HREFS[index]),
      ...EXPECTED_HREFS.filter((_, index) => !READING_INDEXES.includes(index)),
    ]);
    expect(
      entries
        .slice(0, READING_INDEXES.length)
        .every(
          (entry) => entry.kind === "book" && entry.book.status === "reading",
        ),
    ).toBe(true);
    expect(
      entries
        .slice(READING_INDEXES.length)
        .every(
          (entry) => entry.kind === "book" && entry.book.status === "finished",
        ),
    ).toBe(true);
  });

  it("exposes overview fields for every entry", () => {
    for (const entry of entries) {
      expect(entry.id.length).toBeGreaterThan(0);
      expect(entry.hobbyTitle.length).toBeGreaterThan(0);
      expect(entry.hobbyDescription).toContain("items below");

      if (entry.kind === "book") {
        expect(entry.book.title.length).toBeGreaterThan(0);
        expect(entry.book.synopsis.length).toBeGreaterThan(40);
      }
    }
  });
});
