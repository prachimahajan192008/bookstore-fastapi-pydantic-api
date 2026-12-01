import { BOOK_GENRES } from '../src/types/bookstore.ts';
import type {
  BookCreateInput,
  BookUpdateInput,
  Genre,
  ValidationErrorItem,
} from '../src/types/bookstore.ts';

const ISBN_REGEX = /^(?:\d{9}[\dX]|\d{13})$/;

export interface ValidationResult<T> {
  success: boolean;
  data?: T;
  errors?: ValidationErrorItem[];
}

export interface BookQueryParams {
  author?: string;
  genre?: Genre;
  min_price?: number;
  max_price?: number;
  in_stock?: boolean;
  search?: string;
  skip: number;
  limit: number;
}

function isGenre(value: unknown): value is Genre {
  return typeof value === 'string' && (BOOK_GENRES as readonly string[]).includes(value);
}

function normalizeIsbn(raw: string): string {
  return raw.replace(/[-\s]/g, '').toUpperCase();
}

export function validateBookId(rawId: string): ValidationResult<number> {
  const parsed = Number(rawId);
  if (!Number.isInteger(parsed) || parsed < 1 || String(parsed) !== rawId.trim()) {
    return {
      success: false,
      errors: [
        {
          type: 'int_parsing',
          loc: ['path', 'book_id'],
          msg: 'Input should be a valid integer greater than or equal to 1',
          input: rawId,
        },
      ],
    };
  }
  return { success: true, data: parsed };
}

export function validateBookQuery(query: Record<string, unknown>): ValidationResult<BookQueryParams> {
  const errors: ValidationErrorItem[] = [];
  const parsed: BookQueryParams = {
    skip: 0,
    limit: 20,
  };

  if (query.author !== undefined && query.author !== '') {
    if (typeof query.author !== 'string') {
      errors.push({
        type: 'string_type',
        loc: ['query', 'author'],
        msg: 'Input should be a valid string',
        input: query.author,
      });
    } else {
      parsed.author = query.author.trim();
    }
  }

  if (query.search !== undefined && query.search !== '') {
    if (typeof query.search !== 'string') {
      errors.push({
        type: 'string_type',
        loc: ['query', 'search'],
        msg: 'Input should be a valid string',
        input: query.search,
      });
    } else {
      parsed.search = query.search.trim();
    }
  }

  if (query.genre !== undefined && query.genre !== '') {
    if (!isGenre(query.genre)) {
      errors.push({
        type: 'enum',
        loc: ['query', 'genre'],
        msg: `Input should be one of: ${BOOK_GENRES.join(', ')}`,
        input: query.genre,
      });
    } else {
      parsed.genre = query.genre;
    }
  }

  if (query.min_price !== undefined && query.min_price !== '') {
    const val = Number(query.min_price);
    if (Number.isNaN(val) || val < 0) {
      errors.push({
        type: 'greater_than_equal',
        loc: ['query', 'min_price'],
        msg: 'Input should be a valid number greater than or equal to 0',
        input: query.min_price,
      });
    } else {
      parsed.min_price = val;
    }
  }

  if (query.max_price !== undefined && query.max_price !== '') {
    const val = Number(query.max_price);
    if (Number.isNaN(val) || val < 0) {
      errors.push({
        type: 'greater_than_equal',
        loc: ['query', 'max_price'],
        msg: 'Input should be a valid number greater than or equal to 0',
        input: query.max_price,
      });
    } else {
      parsed.max_price = val;
    }
  }

  if (
    parsed.min_price !== undefined &&
    parsed.max_price !== undefined &&
    parsed.min_price > parsed.max_price
  ) {
    errors.push({
      type: 'value_error',
      loc: ['query', 'min_price'],
      msg: 'min_price cannot be greater than max_price',
      input: { min_price: parsed.min_price, max_price: parsed.max_price },
    });
  }

  if (query.in_stock !== undefined && query.in_stock !== '') {
    const raw = String(query.in_stock).toLowerCase();
    if (raw === 'true' || raw === '1') {
      parsed.in_stock = true;
    } else if (raw === 'false' || raw === '0') {
      parsed.in_stock = false;
    } else {
      errors.push({
        type: 'bool_parsing',
        loc: ['query', 'in_stock'],
        msg: 'Input should be a valid boolean (true or false)',
        input: query.in_stock,
      });
    }
  }

  if (query.skip !== undefined && query.skip !== '') {
    const val = Number(query.skip);
    if (!Number.isInteger(val) || val < 0) {
      errors.push({
        type: 'greater_than_equal',
        loc: ['query', 'skip'],
        msg: 'Input should be a valid integer >= 0',
        input: query.skip,
      });
    } else {
      parsed.skip = val;
    }
  }

  if (query.limit !== undefined && query.limit !== '') {
    const val = Number(query.limit);
    if (!Number.isInteger(val) || val < 1 || val > 100) {
      errors.push({
        type: 'int_range',
        loc: ['query', 'limit'],
        msg: 'Input should be a valid integer between 1 and 100',
        input: query.limit,
      });
    } else {
      parsed.limit = val;
    }
  }

  if (errors.length > 0) {
    return { success: false, errors };
  }
  return { success: true, data: parsed };
}

export function validateBookCreate(body: unknown): ValidationResult<BookCreateInput> {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return {
      success: false,
      errors: [
        {
          type: 'model_attributes_type',
          loc: ['body'],
          msg: 'Input should be a valid JSON object',
          input: body,
        },
      ],
    };
  }

  const record = body as Record<string, unknown>;
  const errors: ValidationErrorItem[] = [];

  let title = '';
  if (record.title === undefined) {
    errors.push({ type: 'missing', loc: ['body', 'title'], msg: 'Field required', input: null });
  } else if (typeof record.title !== 'string') {
    errors.push({ type: 'string_type', loc: ['body', 'title'], msg: 'Input should be a valid string', input: record.title });
  } else {
    title = record.title.trim();
    if (title.length < 1 || title.length > 200) {
      errors.push({
        type: 'string_too_short',
        loc: ['body', 'title'],
        msg: 'Title must be between 1 and 200 non-whitespace characters',
        input: record.title,
      });
    }
  }

  let author = '';
  if (record.author === undefined) {
    errors.push({ type: 'missing', loc: ['body', 'author'], msg: 'Field required', input: null });
  } else if (typeof record.author !== 'string') {
    errors.push({ type: 'string_type', loc: ['body', 'author'], msg: 'Input should be a valid string', input: record.author });
  } else {
    author = record.author.trim();
    if (author.length < 1 || author.length > 120) {
      errors.push({
        type: 'string_too_short',
        loc: ['body', 'author'],
        msg: 'Author must be between 1 and 120 non-whitespace characters',
        input: record.author,
      });
    }
  }

  let isbn = '';
  if (record.isbn === undefined) {
    errors.push({ type: 'missing', loc: ['body', 'isbn'], msg: 'Field required', input: null });
  } else if (typeof record.isbn !== 'string') {
    errors.push({ type: 'string_type', loc: ['body', 'isbn'], msg: 'ISBN must be a string', input: record.isbn });
  } else {
    isbn = normalizeIsbn(record.isbn);
    if (!ISBN_REGEX.test(isbn)) {
      errors.push({
        type: 'value_error',
        loc: ['body', 'isbn'],
        msg: 'ISBN must be a valid 10-digit or 13-digit identifier',
        input: record.isbn,
      });
    }
  }

  let price = 0;
  if (record.price === undefined) {
    errors.push({ type: 'missing', loc: ['body', 'price'], msg: 'Field required', input: null });
  } else if (typeof record.price !== 'number' || Number.isNaN(record.price)) {
    errors.push({ type: 'float_parsing', loc: ['body', 'price'], msg: 'Input should be a valid number', input: record.price });
  } else if (record.price <= 0 || record.price > 10000) {
    errors.push({
      type: 'greater_than',
      loc: ['body', 'price'],
      msg: 'Input should be greater than 0 and at most 10000',
      input: record.price,
    });
  } else {
    price = Math.round(record.price * 100) / 100;
  }

  let published_year = 0;
  if (record.published_year === undefined) {
    errors.push({ type: 'missing', loc: ['body', 'published_year'], msg: 'Field required', input: null });
  } else if (typeof record.published_year !== 'number' || !Number.isInteger(record.published_year)) {
    errors.push({
      type: 'int_parsing',
      loc: ['body', 'published_year'],
      msg: 'Input should be a valid integer',
      input: record.published_year,
    });
  } else if (record.published_year < 1450 || record.published_year > 2030) {
    errors.push({
      type: 'int_range',
      loc: ['body', 'published_year'],
      msg: 'Published year must be between 1450 and 2030',
      input: record.published_year,
    });
  } else {
    published_year = record.published_year;
  }

  let genre: Genre = 'Technology';
  if (record.genre === undefined) {
    errors.push({ type: 'missing', loc: ['body', 'genre'], msg: 'Field required', input: null });
  } else if (!isGenre(record.genre)) {
    errors.push({
      type: 'enum',
      loc: ['body', 'genre'],
      msg: `Input should be one of: ${BOOK_GENRES.join(', ')}`,
      input: record.genre,
    });
  } else {
    genre = record.genre;
  }

  let stock = 0;
  if (record.stock !== undefined) {
    if (typeof record.stock !== 'number' || !Number.isInteger(record.stock)) {
      errors.push({
        type: 'int_parsing',
        loc: ['body', 'stock'],
        msg: 'Input should be a valid integer',
        input: record.stock,
      });
    } else if (record.stock < 0 || record.stock > 100000) {
      errors.push({
        type: 'greater_than_equal',
        loc: ['body', 'stock'],
        msg: 'Input should be greater than or equal to 0 and at most 100000',
        input: record.stock,
      });
    } else {
      stock = record.stock;
    }
  }

  let description: string | null = null;
  if (record.description !== undefined && record.description !== null) {
    if (typeof record.description !== 'string') {
      errors.push({
        type: 'string_type',
        loc: ['body', 'description'],
        msg: 'Input should be a valid string',
        input: record.description,
      });
    } else if (record.description.length > 1000) {
      errors.push({
        type: 'string_too_long',
        loc: ['body', 'description'],
        msg: 'Description should have at most 1000 characters',
        input: record.description,
      });
    } else {
      description = record.description.trim() || null;
    }
  }

  if (errors.length > 0) {
    return { success: false, errors };
  }

  return {
    success: true,
    data: {
      title,
      author,
      isbn,
      price,
      published_year,
      genre,
      stock,
      description,
    },
  };
}

export function validateBookUpdate(body: unknown): ValidationResult<BookUpdateInput> {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return {
      success: false,
      errors: [
        {
          type: 'model_attributes_type',
          loc: ['body'],
          msg: 'Input should be a valid JSON object',
          input: body,
        },
      ],
    };
  }

  const record = body as Record<string, unknown>;
  const errors: ValidationErrorItem[] = [];
  const updates: BookUpdateInput = {};
  let hasAnyField = false;

  if (record.title !== undefined) {
    hasAnyField = true;
    if (typeof record.title !== 'string') {
      errors.push({ type: 'string_type', loc: ['body', 'title'], msg: 'Input should be a valid string', input: record.title });
    } else {
      const cleaned = record.title.trim();
      if (cleaned.length < 1 || cleaned.length > 200) {
        errors.push({
          type: 'string_too_short',
          loc: ['body', 'title'],
          msg: 'Title must be between 1 and 200 non-whitespace characters',
          input: record.title,
        });
      } else {
        updates.title = cleaned;
      }
    }
  }

  if (record.author !== undefined) {
    hasAnyField = true;
    if (typeof record.author !== 'string') {
      errors.push({ type: 'string_type', loc: ['body', 'author'], msg: 'Input should be a valid string', input: record.author });
    } else {
      const cleaned = record.author.trim();
      if (cleaned.length < 1 || cleaned.length > 120) {
        errors.push({
          type: 'string_too_short',
          loc: ['body', 'author'],
          msg: 'Author must be between 1 and 120 non-whitespace characters',
          input: record.author,
        });
      } else {
        updates.author = cleaned;
      }
    }
  }

  if (record.isbn !== undefined) {
    hasAnyField = true;
    if (typeof record.isbn !== 'string') {
      errors.push({ type: 'string_type', loc: ['body', 'isbn'], msg: 'ISBN must be a string', input: record.isbn });
    } else {
      const normalized = normalizeIsbn(record.isbn);
      if (!ISBN_REGEX.test(normalized)) {
        errors.push({
          type: 'value_error',
          loc: ['body', 'isbn'],
          msg: 'ISBN must be a valid 10-digit or 13-digit identifier',
          input: record.isbn,
        });
      } else {
        updates.isbn = normalized;
      }
    }
  }

  if (record.price !== undefined) {
    hasAnyField = true;
    if (typeof record.price !== 'number' || Number.isNaN(record.price)) {
      errors.push({ type: 'float_parsing', loc: ['body', 'price'], msg: 'Input should be a valid number', input: record.price });
    } else if (record.price <= 0 || record.price > 10000) {
      errors.push({
        type: 'greater_than',
        loc: ['body', 'price'],
        msg: 'Input should be greater than 0 and at most 10000',
        input: record.price,
      });
    } else {
      updates.price = Math.round(record.price * 100) / 100;
    }
  }

  if (record.published_year !== undefined) {
    hasAnyField = true;
    if (typeof record.published_year !== 'number' || !Number.isInteger(record.published_year)) {
      errors.push({
        type: 'int_parsing',
        loc: ['body', 'published_year'],
        msg: 'Input should be a valid integer',
        input: record.published_year,
      });
    } else if (record.published_year < 1450 || record.published_year > 2030) {
      errors.push({
        type: 'int_range',
        loc: ['body', 'published_year'],
        msg: 'Published year must be between 1450 and 2030',
        input: record.published_year,
      });
    } else {
      updates.published_year = record.published_year;
    }
  }

  if (record.genre !== undefined) {
    hasAnyField = true;
    if (!isGenre(record.genre)) {
      errors.push({
        type: 'enum',
        loc: ['body', 'genre'],
        msg: `Input should be one of: ${BOOK_GENRES.join(', ')}`,
        input: record.genre,
      });
    } else {
      updates.genre = record.genre;
    }
  }

  if (record.stock !== undefined) {
    hasAnyField = true;
    if (typeof record.stock !== 'number' || !Number.isInteger(record.stock)) {
      errors.push({
        type: 'int_parsing',
        loc: ['body', 'stock'],
        msg: 'Input should be a valid integer',
        input: record.stock,
      });
    } else if (record.stock < 0 || record.stock > 100000) {
      errors.push({
        type: 'greater_than_equal',
        loc: ['body', 'stock'],
        msg: 'Input should be greater than or equal to 0 and at most 100000',
        input: record.stock,
      });
    } else {
      updates.stock = record.stock;
    }
  }

  if (record.description !== undefined) {
    hasAnyField = true;
    if (record.description === null) {
      updates.description = null;
    } else if (typeof record.description !== 'string') {
      errors.push({
        type: 'string_type',
        loc: ['body', 'description'],
        msg: 'Input should be a valid string',
        input: record.description,
      });
    } else if (record.description.length > 1000) {
      errors.push({
        type: 'string_too_long',
        loc: ['body', 'description'],
        msg: 'Description should have at most 1000 characters',
        input: record.description,
      });
    } else {
      updates.description = record.description.trim() || null;
    }
  }

  if (!hasAnyField) {
    errors.push({
      type: 'value_error',
      loc: ['body'],
      msg: 'At least one field must be provided for update',
      input: body,
    });
  }

  if (errors.length > 0) {
    return { success: false, errors };
  }

  return { success: true, data: updates };
}
