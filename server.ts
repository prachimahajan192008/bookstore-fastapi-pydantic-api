import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { buildOpenApiSpec } from './server/openapi.ts';
import { bookRepository, DuplicateISBNError } from './server/store.ts';
import {
  validateBookCreate,
  validateBookId,
  validateBookQuery,
  validateBookUpdate,
} from './server/validation.ts';
import type { SourceFileEntry } from './src/types/bookstore.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

async function startServer() {
  const app = express();
  app.use(express.json());

  // Graceful JSON syntax error handler returning 422 Pydantic-style payload
  app.use((err: unknown, _req: express.Request, res: express.Response, next: express.NextFunction) => {
    if (err instanceof SyntaxError && 'body' in err) {
      res.status(422).json({
        detail: [
          {
            type: 'json_invalid',
            loc: ['body'],
            msg: 'JSON decode error: malformed JSON payload',
            input: null,
          },
        ],
      });
      return;
    }
    next(err);
  });

  app.get('/api/health', (_req, res) => {
    res.status(200).json({ status: 'healthy', service: 'bookstore-api', timestamp: new Date().toISOString() });
  });

  app.get('/openapi.json', (req, res) => {
    const protocol = req.headers['x-forwarded-proto'] || req.protocol || 'http';
    const host = req.get('host');
    const serverUrl = host ? `${protocol}://${host}` : '';
    res.status(200).json(buildOpenApiSpec(serverUrl));
  });

  app.get('/api/source', (_req, res) => {
    const fastApiDir = path.resolve(__dirname, 'fastapi_bookstore');
    const fileNames = [
      'main.py',
      'schemas.py',
      'database.py',
      'test_main.py',
      'requirements.txt',
      'README.md',
    ];
    const files: SourceFileEntry[] = [];
    for (const name of fileNames) {
      const fullPath = path.join(fastApiDir, name);
      if (fs.existsSync(fullPath)) {
        const ext = path.extname(name);
        const language = ext === '.py' ? 'python' : ext === '.md' ? 'markdown' : 'text';
        files.push({
          name,
          language,
          content: fs.readFileSync(fullPath, 'utf-8'),
        });
      }
    }
    res.status(200).json({ files });
  });

  app.post('/api/validate', (req, res) => {
    const mode = req.query.mode === 'update' ? 'update' : 'create';
    const result = mode === 'update' ? validateBookUpdate(req.body) : validateBookCreate(req.body);
    if (!result.success) {
      res.status(422).json({ detail: result.errors });
      return;
    }
    res.status(200).json({ valid: true, normalized: result.data });
  });

  app.get('/api/books', (req, res) => {
    const validated = validateBookQuery(req.query as Record<string, unknown>);
    if (!validated.success || !validated.data) {
      res.status(422).json({ detail: validated.errors });
      return;
    }
    const result = bookRepository.list(validated.data);
    res.status(200).json(result);
  });

  app.post('/api/books/reset', (_req, res) => {
    const items = bookRepository.reset();
    res.status(200).json({ message: 'Catalog reset to default seed books', total: items.length, items });
  });

  app.post('/api/books', (req, res) => {
    const validated = validateBookCreate(req.body);
    if (!validated.success || !validated.data) {
      res.status(422).json({ detail: validated.errors });
      return;
    }
    try {
      const created = bookRepository.create(validated.data);
      res.status(201).json(created);
    } catch (error) {
      if (error instanceof DuplicateISBNError) {
        res.status(409).json({ detail: error.message });
        return;
      }
      res.status(500).json({ detail: 'Internal server error' });
    }
  });

  app.get('/api/books/:id', (req, res) => {
    const idCheck = validateBookId(req.params.id);
    if (!idCheck.success || idCheck.data === undefined) {
      res.status(422).json({ detail: idCheck.errors });
      return;
    }
    const book = bookRepository.getById(idCheck.data);
    if (!book) {
      res.status(404).json({ detail: `Book with id ${idCheck.data} not found` });
      return;
    }
    res.status(200).json(book);
  });

  app.put('/api/books/:id', (req, res) => {
    const idCheck = validateBookId(req.params.id);
    if (!idCheck.success || idCheck.data === undefined) {
      res.status(422).json({ detail: idCheck.errors });
      return;
    }
    const validated = validateBookUpdate(req.body);
    if (!validated.success || !validated.data) {
      res.status(422).json({ detail: validated.errors });
      return;
    }
    try {
      const updated = bookRepository.update(idCheck.data, validated.data);
      if (!updated) {
        res.status(404).json({ detail: `Book with id ${idCheck.data} not found` });
        return;
      }
      res.status(200).json(updated);
    } catch (error) {
      if (error instanceof DuplicateISBNError) {
        res.status(409).json({ detail: error.message });
        return;
      }
      res.status(500).json({ detail: 'Internal server error' });
    }
  });

  app.delete('/api/books/:id', (req, res) => {
    const idCheck = validateBookId(req.params.id);
    if (!idCheck.success || idCheck.data === undefined) {
      res.status(422).json({ detail: idCheck.errors });
      return;
    }
    const deleted = bookRepository.delete(idCheck.data);
    if (!deleted) {
      res.status(404).json({ detail: `Book with id ${idCheck.data} not found` });
      return;
    }
    res.status(200).json({ message: 'Book deleted successfully', deleted_id: idCheck.data });
  });

  if (!isProduction) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`BookStore REST API & Swagger UI running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
