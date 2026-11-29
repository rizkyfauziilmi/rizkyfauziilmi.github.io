import { describe, expect, it } from "vitest";

import { getHobbyEntries, HOBBIES } from "./hobbies";

describe("HOBBIES", () => {
  it("has unique hobby ids and complete metadata", () => {
    const ids = HOBBIES.map((hobby) => hobby.id);
    expect(ids).toEqual(["digital-drawing", "reading"]);
    expect(new Set(ids).size).toBe(ids.length);

    for (const hobby of HOBBIES) {
      expect(hobby.title.length).toBeGreaterThan(0);
      expect(hobby.category.length).toBeGreaterThan(0);
      expect(hobby.description.length).toBeGreaterThan(40);
      expect(hobby.description).not.toMatch(/^Placeholder:/);
      expect(hobby.image).toMatch(/^\/hobbies\//);
    }
  });

  it("keeps gallery entries complete with local placeholder images", () => {
    const images = HOBBIES.flatMap((hobby) => hobby.gallery);
    expect(images.length).toBeGreaterThan(0);

    for (const image of images) {
      expect(image.id.length).toBeGreaterThan(0);
      expect(image.src).toMatch(/^\/hobbies\//);
      expect(image.alt.length).toBeGreaterThan(0);
      expect(image.caption.length).toBeGreaterThan(0);
    }

    expect(new Set(images.map((image) => image.id)).size).toBe(images.length);
  });

  it("keeps book entries complete with Goodreads covers and valid ratings", () => {
    const books = HOBBIES.flatMap((hobby) => hobby.books);
    expect(books.length).toBeGreaterThan(0);

    for (const book of books) {
      expect(book.id.length).toBeGreaterThan(0);
      expect(book.title.length).toBeGreaterThan(0);
      expect(book.author.length).toBeGreaterThan(0);
      expect(book.year).toBeGreaterThan(0);
      expect(book.synopsis.length).toBeGreaterThan(40);
      expect(book.coverUrl).toMatch(/^https:\/\//);
      expect(["reading", "finished"]).toContain(book.status);
      expect(
        book.rating === null || (book.rating >= 1 && book.rating <= 5),
      ).toBe(true);
      expect(book.review.length).toBeGreaterThan(0);
      expect(book.href).toMatch(/^https:\/\/www\.goodreads\.com\//);
    }

    expect(new Set(books.map((book) => book.id)).size).toBe(books.length);
  });
});

describe("getHobbyEntries", () => {
  const entries = getHobbyEntries(HOBBIES);

  it("orders drawings before books and keeps ids unique", () => {
    expect(entries.map((entry) => entry.kind)).toEqual([
      "drawing",
      "drawing",
      "drawing",
      "book",
      "book",
    ]);
    expect(new Set(entries.map((entry) => entry.id)).size).toBe(entries.length);
  });

  it("labels groups with the hobby titles", () => {
    expect([...new Set(entries.map((entry) => entry.hobbyTitle))]).toEqual([
      "Digital Drawing",
      "Reading",
    ]);
  });

  it("exposes overview fields for every entry", () => {
    for (const entry of entries) {
      expect(entry.id.length).toBeGreaterThan(0);
      expect(entry.hobbyTitle.length).toBeGreaterThan(0);
      expect(entry.hobbyDescription).toContain("items below");

      if (entry.kind === "drawing") {
        expect(entry.image.caption.length).toBeGreaterThan(0);
        expect(entry.image.alt.length).toBeGreaterThan(0);
      } else {
        expect(entry.book.title.length).toBeGreaterThan(0);
        expect(entry.book.synopsis.length).toBeGreaterThan(40);
      }
    }
  });
});
