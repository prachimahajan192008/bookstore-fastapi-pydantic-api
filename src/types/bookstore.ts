export const BOOK_GENRES = [
  'Fiction',
  'Non-Fiction',
  'Science',
  'Technology',
  'History',
  'Biography',
  'Fantasy',
  'Mystery',
] as const;

export type Genre = (typeof BOOK_GENRES)[number];

export interface Book {
  id: number;
  title: string;
  author: string;
  isbn: string;
  price: number;
  published_year: number;
  genre: Genre;
  stock: number;
  description: string | null;
  created_at: string;
  updated_at: string;
}

export interface BookCreateInput {
  title: string;
  author: string;
  isbn: string;
  price: number;
  published_year: number;
  genre: Genre;
  stock?: number;
  description?: string | null;
}

export interface BookUpdateInput {
  title?: string;
  author?: string;
  isbn?: string;
  price?: number;
  published_year?: number;
  genre?: Genre;
  stock?: number;
  description?: string | null;
}

export interface BookListResponse {
  total: number;
  skip: number;
  limit: number;
  items: Book[];
}

export interface ValidationErrorItem {
  type: string;
  loc: (string | number)[];
  msg: string;
  input: unknown;
}

export interface HTTPValidationError {
  detail: ValidationErrorItem[];
}

export interface SourceFileEntry {
  name: string;
  language: string;
  content: string;
}
