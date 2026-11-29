export type HobbyImage = {
  id: string;
  src: string;
  alt: string;
  caption: string;
  href?: string;
};

export type ReadBook = {
  id: string;
  title: string;
  author: string;
  year: number;
  synopsis: string;
  coverUrl: string;
  status: "reading" | "finished";
  rating: number | null;
  review: string;
  href?: string;
};

export type Hobby = {
  id: string;
  title: string;
  category: string;
  description: string;
  image: string;
  gallery: HobbyImage[];
  books: ReadBook[];
};

export type HobbyEntry =
  | {
      kind: "drawing";
      id: string;
      hobbyTitle: string;
      hobbyDescription: string;
      image: HobbyImage;
    }
  | {
      kind: "book";
      id: string;
      hobbyTitle: string;
      hobbyDescription: string;
      book: ReadBook;
    };

// Placeholder content: replace with real drawings, covers, and reviews.
export const HOBBIES: Hobby[] = [
  {
    id: "digital-drawing",
    title: "Digital Drawing",
    category: "Art",
    description:
      "The items below are my drawings — small sketches, color studies, " +
      "and experiments in line and shape that I made along the way and " +
      "decided to keep.",
    image: "/hobbies/drawing-01.svg",
    gallery: [
      {
        id: "drawing-01",
        src: "/hobbies/drawing-01.svg",
        alt: "Placeholder drawing 01: abstract circles and lines",
        caption: "Color study 01 — placeholder",
        href: "/hobbies/drawing-01.svg",
      },
      {
        id: "drawing-02",
        src: "/hobbies/drawing-02.svg",
        alt: "Placeholder drawing 02: layered rectangles",
        caption: "Shape exploration — placeholder",
        href: "/hobbies/drawing-02.svg",
      },
      {
        id: "drawing-03",
        src: "/hobbies/drawing-03.svg",
        alt: "Placeholder drawing 03: curved strokes",
        caption: "Line work 03 — placeholder",
        href: "/hobbies/drawing-03.svg",
      },
    ],
    books: [],
  },
  {
    id: "reading",
    title: "Reading",
    category: "Books",
    description:
      "The items below are books I've read and ones I'm still working " +
      "through. I keep short, honest notes here — the kind you'd tell a " +
      "friend over coffee.",
    image: "/hobbies/reading.svg",
    gallery: [],
    books: [
      {
        id: "atomic-habits",
        title: "Atomic Habits",
        author: "James Clear",
        year: 2018,
        synopsis:
          "Placeholder synopsis about tiny changes compounding into " +
          "remarkable results and building systems around identity.",
        coverUrl:
          "https://i.gr-assets.com/images/S/compressed.photo.goodreads.com/books/1553383690l/13240544.jpg",
        status: "finished",
        rating: 5,
        review:
          "Placeholder review: practical, memorable, and worth revisiting.",
        href: "https://www.goodreads.com/book/show/13240544-atomic-habits",
      },
      {
        id: "the-pragmatic-programmer",
        title: "The Pragmatic Programmer",
        author: "Andrew Hunt and David Thomas",
        year: 1999,
        synopsis:
          "Placeholder synopsis about pragmatic thinking, small tools, " +
          "and habits that keep a codebase adaptable.",
        coverUrl:
          "https://i.gr-assets.com/images/S/compressed.photo.goodreads.com/books/1590825161l/40988678.jpg",
        status: "reading",
        rating: null,
        review: "Placeholder review: chapters are being worked through slowly.",
        href: "https://www.goodreads.com/book/show/40988678-the-pragmatic-programmer",
      },
    ],
  },
];

export function getHobbyEntries(hobbies: Hobby[]): HobbyEntry[] {
  return [
    ...hobbies.flatMap((hobby) =>
      hobby.gallery.map((image) => ({
        kind: "drawing" as const,
        id: `${hobby.id}:${image.id}`,
        hobbyTitle: hobby.title,
        hobbyDescription: hobby.description,
        image,
      })),
    ),
    ...hobbies.flatMap((hobby) =>
      hobby.books.map((book) => ({
        kind: "book" as const,
        id: `${hobby.id}:${book.id}`,
        hobbyTitle: hobby.title,
        hobbyDescription: hobby.description,
        book,
      })),
    ),
  ];
}
