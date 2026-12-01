import type {
  Book,
  BookCreateInput,
  BookListResponse,
  BookUpdateInput,
} from '../src/types/bookstore.ts';
import type { BookQueryParams } from './validation.ts';

const SEED_BOOKS: BookCreateInput[] = [
  {
    title: 'Designing Data-Intensive Applications',
    author: 'Martin Kleppmann',
    isbn: '9781449373320',
    price: 44.99,
    published_year: 2017,
    genre: 'Technology',
    stock: 18,
    description: 'The big ideas behind reliable, scalable, and maintainable distributed systems.',
  },
  {
    title: 'Fluent Python',
    author: 'Luciano Ramalho',
    isbn: '9781492056355',
    price: 54.0,
    published_year: 2022,
    genre: 'Technology',
    stock: 12,
    description: 'Clear, concise, and effective programming in modern Python 3.',
  },
  {
    title: 'Project Hail Mary',
    author: 'Andy Weir',
    isbn: '9780593135204',
    price: 18.95,
    published_year: 2021,
    genre: 'Fiction',
    stock: 27,
    description: 'A lone astronaut must save the earth from disaster in an interstellar survival tale.',
  },
  {
    title: 'Sapiens: A Brief History of Humankind',
    author: 'Yuval Noah Harari',
    isbn: '9780062316097',
    price: 22.5,
    published_year: 2015,
    genre: 'History',
    stock: 9,
    description: 'From foraging bands to modern technological societies across 70,000 years.',
  },
  {
    title: 'The Gene: An Intimate History',
    author: 'Siddhartha Mukherjee',
    isbn: '9781476733500',
    price: 21.0,
    published_year: 2016,
    genre: 'Science',
    stock: 0,
    description: 'A chronicle of heredity, genetics, and the molecular code of life.',
  },
  {
    title: 'Dune',
    author: 'Frank Herbert',
    isbn: '9780441172719',
    price: 16.99,
    published_year: 1965,
    genre: 'Fantasy',
    stock: 31,
    description: 'Politics, ecology, and prophecy collide on the desert planet Arrakis.',
  },
  {
    title: 'Thinking, Fast and Slow',
    author: 'Daniel Kahneman',
    isbn: '9780374533557',
    price: 19.5,
    published_year: 2011,
    genre: 'Non-Fiction',
    stock: 15,
    description: 'Two systems drive the way we think: fast intuition and deliberate analysis.',
  },
  {
    title: 'The Hound of the Baskervilles',
    author: 'Arthur Conan Doyle',
    isbn: '9780140437867',
    price: 11.95,
    published_year: 1902,
    genre: 'Mystery',
    stock: 6,
    description: 'Sherlock Holmes investigates an ancient family curse on the Devonshire moors.',
  },
];

export class DuplicateISBNError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'DuplicateISBNError';
  }
}

class BookStoreRepository {
  private books: Map<number, Book> = new Map();
  private nextId = 1;

  constructor() {
    this.reset();
  }

  reset(): Book[] {
    this.books.clear();
    this.nextId = 1;
    const now = new Date().toISOString();
    for (const item of SEED_BOOKS) {
      const id = this.nextId++;
      this.books.set(id, {
        id,
        title: item.title,
        author: item.author,
        isbn: item.isbn,
        price: item.price,
        published_year: item.published_year,
        genre: item.genre,
        stock: item.stock ?? 0,
        description: item.description ?? null,
        created_at: now,
        updated_at: now,
      });
    }
    return Array.from(this.books.values());
  }

  list(query: BookQueryParams): BookListResponse {
    let items = Array.from(this.books.values());

    if (query.author) {
      const authorQ = query.author.toLowerCase();
      items = items.filter((b) => b.author.toLowerCase().includes(authorQ));
    }
    if (query.genre) {
      items = items.filter((b) => b.genre === query.genre);
    }
    if (query.min_price !== undefined) {
      items = items.filter((b) => b.price >= query.min_price!);
    }
    if (query.max_price !== undefined) {
      items = items.filter((b) => b.price <= query.max_price!);
    }
    if (query.in_stock === true) {
      items = items.filter((b) => b.stock > 0);
    } else if (query.in_stock === false) {
      items = items.filter((b) => b.stock === 0);
    }
    if (query.search) {
      const q = query.search.toLowerCase();
      items = items.filter(
        (b) =>
          b.title.toLowerCase().includes(q) ||
          b.author.toLowerCase().includes(q) ||
          b.isbn.toLowerCase().includes(q)
      );
    }

    const total = items.length;
    const paginated = items.slice(query.skip, query.skip + query.limit);
    return {
      total,
      skip: query.skip,
      limit: query.limit,
      items: paginated,
    };
  }

  getById(id: number): Book | null {
    return this.books.get(id) ?? null;
  }

  create(payload: BookCreateInput): Book {
    for (const existing of this.books.values()) {
      if (existing.isbn === payload.isbn) {
        throw new DuplicateISBNError(`A book with ISBN '${payload.isbn}' already exists.`);
      }
    }

    const now = new Date().toISOString();
    const id = this.nextId++;
    const book: Book = {
      id,
      title: payload.title,
      author: payload.author,
      isbn: payload.isbn,
      price: payload.price,
      published_year: payload.published_year,
      genre: payload.genre,
      stock: payload.stock ?? 0,
      description: payload.description ?? null,
      created_at: now,
      updated_at: now,
    };
    this.books.set(id, book);
    return book;
  }

  update(id: number, payload: BookUpdateInput): Book | null {
    const existing = this.books.get(id);
    if (!existing) {
      return null;
    }

    if (payload.isbn !== undefined) {
      for (const other of this.books.values()) {
        if (other.id !== id && other.isbn === payload.isbn) {
          throw new DuplicateISBNError(`Another book with ISBN '${payload.isbn}' already exists.`);
        }
      }
    }

    const updated: Book = {
      ...existing,
      ...payload,
      updated_at: new Date().toISOString(),
    };
    this.books.set(id, updated);
    return updated;
  }

  delete(id: number): boolean {
    return this.books.delete(id);
  }
}

export const bookRepository = new BookStoreRepository();
