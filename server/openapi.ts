import { BOOK_GENRES } from '../src/types/bookstore.ts';

export function buildOpenApiSpec(serverUrl = '') {
  return {
    openapi: '3.1.0',
    info: {
      title: 'BookStore REST API',
      version: '1.0.0',
      description:
        'Asynchronous CRUD REST API with Pydantic-style schema validation, query filtering, explicit HTTP status codes, and interactive Swagger UI (/docs).',
    },
    servers: serverUrl ? [{ url: serverUrl, description: 'Active API Server' }] : [{ url: '/', description: 'Relative Server' }],
    tags: [
      { name: 'Books', description: 'Book inventory CRUD & query filtering endpoints' },
      { name: 'System', description: 'Health check and catalog seed reset' },
    ],
    paths: {
      '/api/books': {
        get: {
          tags: ['Books'],
          summary: 'List & Filter Books',
          operationId: 'list_books_api_books_get',
          description:
            'Retrieve paginated books with optional filtering by author, genre, price range, stock availability, and full-text search.',
          parameters: [
            { name: 'author', in: 'query', required: false, schema: { type: 'string' }, description: 'Filter by partial author name (case-insensitive)' },
            { name: 'genre', in: 'query', required: false, schema: { $ref: '#/components/schemas/Genre' }, description: 'Filter by exact genre enum' },
            { name: 'min_price', in: 'query', required: false, schema: { type: 'number', minimum: 0 }, description: 'Minimum retail price (USD)' },
            { name: 'max_price', in: 'query', required: false, schema: { type: 'number', minimum: 0 }, description: 'Maximum retail price (USD)' },
            { name: 'in_stock', in: 'query', required: false, schema: { type: 'boolean' }, description: 'Filter books with stock > 0 (true) or stock == 0 (false)' },
            { name: 'search', in: 'query', required: false, schema: { type: 'string' }, description: 'Search title, author, or ISBN' },
            { name: 'skip', in: 'query', required: false, schema: { type: 'integer', minimum: 0, default: 0 }, description: 'Pagination offset' },
            { name: 'limit', in: 'query', required: false, schema: { type: 'integer', minimum: 1, maximum: 100, default: 20 }, description: 'Maximum items per page' },
          ],
          responses: {
            '200': {
              description: 'Successful Response',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/BookListResponse' },
                },
              },
            },
            '422': {
              description: 'Validation Error',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/HTTPValidationError' },
                },
              },
            },
          },
        },
        post: {
          tags: ['Books'],
          summary: 'Create a New Book',
          operationId: 'create_book_api_books_post',
          description: 'Validate request payload against BookCreate schema, normalize ISBN, and persist a new book.',
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/BookCreate' },
              },
            },
          },
          responses: {
            '201': {
              description: 'Book Created',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/BookResponse' },
                },
              },
            },
            '409': {
              description: 'Duplicate ISBN Conflict',
            },
            '422': {
              description: 'Validation Error',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/HTTPValidationError' },
                },
              },
            },
          },
        },
      },
      '/api/books/{book_id}': {
        get: {
          tags: ['Books'],
          summary: 'Retrieve Book by ID',
          operationId: 'get_book_api_books__book_id__get',
          parameters: [
            { name: 'book_id', in: 'path', required: true, schema: { type: 'integer', minimum: 1 }, description: 'Positive integer ID of the book' },
          ],
          responses: {
            '200': {
              description: 'Successful Response',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/BookResponse' },
                },
              },
            },
            '404': { description: 'Book Not Found' },
            '422': {
              description: 'Validation Error',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/HTTPValidationError' },
                },
              },
            },
          },
        },
        put: {
          tags: ['Books'],
          summary: 'Update Book by ID',
          operationId: 'update_book_api_books__book_id__put',
          parameters: [
            { name: 'book_id', in: 'path', required: true, schema: { type: 'integer', minimum: 1 }, description: 'Positive integer ID of the book' },
          ],
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/BookUpdate' },
              },
            },
          },
          responses: {
            '200': {
              description: 'Book Updated',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/BookResponse' },
                },
              },
            },
            '404': { description: 'Book Not Found' },
            '409': { description: 'Duplicate ISBN Conflict' },
            '422': {
              description: 'Validation Error',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/HTTPValidationError' },
                },
              },
            },
          },
        },
        delete: {
          tags: ['Books'],
          summary: 'Delete Book by ID',
          operationId: 'delete_book_api_books__book_id__delete',
          parameters: [
            { name: 'book_id', in: 'path', required: true, schema: { type: 'integer', minimum: 1 }, description: 'Positive integer ID of the book' },
          ],
          responses: {
            '200': {
              description: 'Book Deleted',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/DeleteBookResponse' },
                },
              },
            },
            '404': { description: 'Book Not Found' },
            '422': {
              description: 'Validation Error',
              content: {
                'application/json': {
                  schema: { $ref: '#/components/schemas/HTTPValidationError' },
                },
              },
            },
          },
        },
      },
      '/api/health': {
        get: {
          tags: ['System'],
          summary: 'Health Check',
          operationId: 'health_check_api_health_get',
          responses: {
            '200': { description: 'Service Healthy' },
          },
        },
      },
    },
    components: {
      schemas: {
        Genre: {
          type: 'string',
          enum: [...BOOK_GENRES],
          title: 'Genre',
        },
        BookCreate: {
          type: 'object',
          required: ['title', 'author', 'isbn', 'price', 'published_year', 'genre'],
          properties: {
            title: { type: 'string', minLength: 1, maxLength: 200, example: 'Clean Architecture' },
            author: { type: 'string', minLength: 1, maxLength: 120, example: 'Robert C. Martin' },
            isbn: { type: 'string', pattern: '^(?:\\d{9}[\\dX]|\\d{13})$', example: '978-0134494166' },
            price: { type: 'number', exclusiveMinimum: 0, maximum: 10000, example: 38.5 },
            published_year: { type: 'integer', minimum: 1450, maximum: 2030, example: 2017 },
            genre: { $ref: '#/components/schemas/Genre', example: 'Technology' },
            stock: { type: 'integer', minimum: 0, maximum: 100000, default: 0, example: 14 },
            description: { type: ['string', 'null'], maxLength: 1000, default: null },
          },
          title: 'BookCreate',
        },
        BookUpdate: {
          type: 'object',
          properties: {
            title: { type: ['string', 'null'], minLength: 1, maxLength: 200 },
            author: { type: ['string', 'null'], minLength: 1, maxLength: 120 },
            isbn: { type: ['string', 'null'] },
            price: { type: ['number', 'null'], exclusiveMinimum: 0, maximum: 10000 },
            published_year: { type: ['integer', 'null'], minimum: 1450, maximum: 2030 },
            genre: { $ref: '#/components/schemas/Genre' },
            stock: { type: ['integer', 'null'], minimum: 0, maximum: 100000 },
            description: { type: ['string', 'null'], maxLength: 1000 },
          },
          title: 'BookUpdate',
        },
        BookResponse: {
          type: 'object',
          required: ['id', 'title', 'author', 'isbn', 'price', 'published_year', 'genre', 'stock', 'created_at', 'updated_at'],
          properties: {
            id: { type: 'integer', example: 1 },
            title: { type: 'string' },
            author: { type: 'string' },
            isbn: { type: 'string' },
            price: { type: 'number' },
            published_year: { type: 'integer' },
            genre: { $ref: '#/components/schemas/Genre' },
            stock: { type: 'integer' },
            description: { type: ['string', 'null'] },
            created_at: { type: 'string', format: 'date-time' },
            updated_at: { type: 'string', format: 'date-time' },
          },
          title: 'BookResponse',
        },
        BookListResponse: {
          type: 'object',
          required: ['total', 'skip', 'limit', 'items'],
          properties: {
            total: { type: 'integer' },
            skip: { type: 'integer' },
            limit: { type: 'integer' },
            items: { type: 'array', items: { $ref: '#/components/schemas/BookResponse' } },
          },
          title: 'BookListResponse',
        },
        DeleteBookResponse: {
          type: 'object',
          required: ['message', 'deleted_id'],
          properties: {
            message: { type: 'string' },
            deleted_id: { type: 'integer' },
          },
          title: 'DeleteBookResponse',
        },
        ValidationError: {
          type: 'object',
          required: ['loc', 'msg', 'type'],
          properties: {
            loc: { type: 'array', items: { type: ['string', 'integer'] } },
            msg: { type: 'string' },
            type: { type: 'string' },
            input: {},
          },
          title: 'ValidationError',
        },
        HTTPValidationError: {
          type: 'object',
          properties: {
            detail: { type: 'array', items: { $ref: '#/components/schemas/ValidationError' } },
          },
          title: 'HTTPValidationError',
        },
      },
    },
  };
}
