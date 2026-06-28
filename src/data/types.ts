export interface Heading {
  type: 'heading';
  text: string;
}

export interface Verse {
  type: 'verse';
  n: number;
  text: string;
}

export interface Note {
  type: 'note';
  text: string;
}

export type Item = Heading | Verse | Note;

export interface Chapter {
  number: number | string;
  items: Item[];
}

export interface Book {
  name: string;
  translation: string | null;
  section: 'tanakh' | 'deuterocanonical' | 'brit_hadashah';
  chapters: Chapter[];
}

export interface BookEntry {
  order: number;
  name: string;
  translation: string | null;
  section: 'tanakh' | 'deuterocanonical' | 'brit_hadashah';
  file: string;
  chapters: number;
}

export interface Meta {
  title: string;
  language: string;
  books: number;
  chapters: number;
  verses: number;
  headings: number;
  notes: number;
  sections: {
    tanakh: number;
    deuterocanonical: number;
    brit_hadashah: number;
  };
  name_tokens: Record<string, { meaning: string; image: string }>;
  token_counts: {
    YHWH: number;
    MASHIAH: number;
  };
}

export interface Manifest {
  meta: Meta;
  books: BookEntry[];
}

export interface Bookmark {
  bookFile: string;
  chapter: number | string;
  verse: number;
}

export interface Favorite {
  bookName: string;
  translation: string | null;
  chapter: number | string;
  n: number;
  text: string;
  bookFile: string;
}
