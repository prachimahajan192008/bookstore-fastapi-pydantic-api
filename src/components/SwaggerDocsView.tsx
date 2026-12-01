import React, { useEffect, useState } from 'react';
import {
  ChevronDown,
  ChevronRight,
  Copy,
  Check,
  ExternalLink,
  Play,
  RotateCcw,
} from 'lucide-react';
import { BOOK_GENRES } from '../types/bookstore.ts';
import type { Book } from '../types/bookstore.ts';

export type EndpointKey =
  | 'list_books'
  | 'create_book'
  | 'get_book'
  | 'update_book'
  | 'delete_book';

interface SwaggerDocsViewProps {
  books: Book[];
  focusedEndpoint: EndpointKey | null;
  focusedBookId: number | null;
  onCatalogMutated: () => void;
}

interface ExecutionResult {
  status: number;
  statusText: string;
  durationMs: number;
  curl: string;
  headers: Record<string, string>;
  body: unknown;
}

const VALID_POST_PRESET = JSON.stringify(
  {
    title: 'Clean Architecture',
    author: 'Robert C. Martin',
    isbn: '978-0134494166',
    price: 38.5,
    published_year: 2017,
    genre: 'Technology',
    stock: 14,
    description: "A craftsman's guide to software structure and design.",
  },
  null,
  2
);

const INVALID_POST_PRESET = JSON.stringify(
  {
    title: '   ',
    author: 'Jane Doe',
    isbn: 'not-an-isbn',
    price: -12.5,
    published_year: 1200,
    genre: 'SciFi',
    stock: -4,
  },
  null,
  2
);

const VALID_PUT_PRESET = JSON.stringify(
  {
    price: 42.0,
    stock: 25,
    description: 'Updated edition with revised distributed systems case studies.',
  },
  null,
  2
);

function getMethodColors(method: 'GET' | 'POST' | 'PUT' | 'DELETE') {
  switch (method) {
    case 'GET':
      return {
        badge: 'bg-sky-700 text-white',
        container: 'border-sky-200 bg-sky-50/40',
      };
    case 'POST':
      return {
        badge: 'bg-emerald-700 text-white',
        container: 'border-emerald-200 bg-emerald-50/40',
      };
    case 'PUT':
      return {
        badge: 'bg-amber-700 text-white',
        container: 'border-amber-200 bg-amber-50/40',
      };
    case 'DELETE':
      return {
        badge: 'bg-red-700 text-white',
        container: 'border-red-200 bg-red-50/40',
      };
  }
}

function getStatusBadgeClass(status: number) {
  if (status >= 200 && status < 300) return 'border-emerald-300 bg-emerald-50 text-emerald-800';
  if (status === 422) return 'border-amber-300 bg-amber-50 text-amber-800';
  return 'border-red-300 bg-red-50 text-red-800';
}

export function SwaggerDocsView({
  books,
  focusedEndpoint,
  focusedBookId,
  onCatalogMutated,
}: SwaggerDocsViewProps) {
  const [expanded, setExpanded] = useState<Record<EndpointKey, boolean>>({
    list_books: true,
    create_book: false,
    get_book: false,
    update_book: false,
    delete_book: false,
  });

  // Query state for GET /api/books
  const [qAuthor, setQAuthor] = useState('');
  const [qGenre, setQGenre] = useState('');
  const [qMinPrice, setQMinPrice] = useState('');
  const [qMaxPrice, setQMaxPrice] = useState('');
  const [qInStock, setQInStock] = useState('');
  const [qSearch, setQSearch] = useState('');
  const [qSkip, setQSkip] = useState('0');
  const [qLimit, setQLimit] = useState('20');

  // Path IDs
  const [getBookId, setGetBookId] = useState('1');
  const [putBookId, setPutBookId] = useState('1');
  const [deleteBookId, setDeleteBookId] = useState('1');

  // JSON Bodies
  const [postBody, setPostBody] = useState(VALID_POST_PRESET);
  const [putBody, setPutBody] = useState(VALID_PUT_PRESET);

  // Loading & Responses per endpoint
  const [loading, setLoading] = useState<Record<EndpointKey, boolean>>({
    list_books: false,
    create_book: false,
    get_book: false,
    update_book: false,
    delete_book: false,
  });
  const [results, setResults] = useState<Partial<Record<EndpointKey, ExecutionResult>>>({});
  const [copiedCurl, setCopiedCurl] = useState<string | null>(null);
  const [openApiPreviewOpen, setOpenApiPreviewOpen] = useState(false);
  const [openApiJson, setOpenApiJson] = useState<string>('');

  useEffect(() => {
    if (focusedEndpoint) {
      setExpanded((prev) => ({ ...prev, [focusedEndpoint]: true }));
    }
  }, [focusedEndpoint]);

  useEffect(() => {
    if (focusedBookId !== null) {
      const idStr = String(focusedBookId);
      setGetBookId(idStr);
      setPutBookId(idStr);
      setDeleteBookId(idStr);
    }
  }, [focusedBookId]);

  useEffect(() => {
    fetch('/openapi.json')
      .then((r) => r.json())
      .then((spec) => setOpenApiJson(JSON.stringify(spec, null, 2)))
      .catch(() => {});
  }, []);

  function toggleEndpoint(key: EndpointKey) {
    setExpanded((prev) => ({ ...prev, [key]: !prev[key] }));
  }

  function setAllExpanded(open: boolean) {
    setExpanded({
      list_books: open,
      create_book: open,
      get_book: open,
      update_book: open,
      delete_book: open,
    });
  }

  async function executeRequest(
    key: EndpointKey,
    method: 'GET' | 'POST' | 'PUT' | 'DELETE',
    path: string,
    rawBody?: string,
    mutates = false
  ) {
    setLoading((prev) => ({ ...prev, [key]: true }));
    const started = performance.now();
    const origin = window.location.origin;

    const curlParts = [`curl -X '${method}' '${origin}${path}'`, `-H 'accept: application/json'`];
    const init: RequestInit = { method, headers: { Accept: 'application/json' } };

    if (rawBody !== undefined) {
      curlParts.push(`-H 'Content-Type: application/json'`);
      curlParts.push(`-d '${rawBody.replace(/\s+/g, ' ').trim()}'`);
      init.headers = {
        ...init.headers,
        'Content-Type': 'application/json',
      };
      init.body = rawBody;
    }

    try {
      const response = await fetch(path, init);
      const durationMs = Math.round(performance.now() - started);
      let parsedBody: unknown;
      const text = await response.text();
      try {
        parsedBody = JSON.parse(text);
      } catch {
        parsedBody = text;
      }

      const headers: Record<string, string> = {};
      response.headers.forEach((value, name) => {
        if (name === 'content-type' || name === 'content-length') {
          headers[name] = value;
        }
      });

      setResults((prev) => ({
        ...prev,
        [key]: {
          status: response.status,
          statusText: response.statusText || (response.status === 422 ? 'Unprocessable Entity' : ''),
          durationMs,
          curl: curlParts.join(' \\\n  '),
          headers,
          body: parsedBody,
        },
      }));

      if (mutates && response.ok) {
        onCatalogMutated();
      }
    } catch {
      setResults((prev) => ({
        ...prev,
        [key]: {
          status: 500,
          statusText: 'Network Error',
          durationMs: Math.round(performance.now() - started),
          curl: curlParts.join(' \\\n  '),
          headers: {},
          body: { detail: 'Failed to reach API server' },
        },
      }));
    } finally {
      setLoading((prev) => ({ ...prev, [key]: false }));
    }
  }

  function handleRunListBooks() {
    const params = new URLSearchParams();
    if (qAuthor.trim()) params.set('author', qAuthor.trim());
    if (qGenre) params.set('genre', qGenre);
    if (qMinPrice.trim()) params.set('min_price', qMinPrice.trim());
    if (qMaxPrice.trim()) params.set('max_price', qMaxPrice.trim());
    if (qInStock) params.set('in_stock', qInStock);
    if (qSearch.trim()) params.set('search', qSearch.trim());
    if (qSkip.trim() && qSkip.trim() !== '0') params.set('skip', qSkip.trim());
    if (qLimit.trim() && qLimit.trim() !== '20') params.set('limit', qLimit.trim());

    const qs = params.toString();
    executeRequest('list_books', 'GET', qs ? `/api/books?${qs}` : '/api/books');
  }

  function copyCurlCommand(key: string, cmd: string) {
    navigator.clipboard.writeText(cmd);
    setCopiedCurl(key);
    setTimeout(() => setCopiedCurl(null), 1500);
  }

  function renderResponseBlock(key: EndpointKey) {
    const res = results[key];
    if (!res) return null;

    return (
      <div className="mt-4 border-t border-slate-200 pt-4">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-3">
            <span className="text-xs font-semibold text-slate-700">Server Response</span>
            <span
              className={`rounded border px-2 py-0.5 font-mono text-xs font-semibold tabular-nums ${getStatusBadgeClass(
                res.status
              )}`}
            >
              {res.status} {res.statusText}
            </span>
            <span className="font-mono text-xs tabular-nums text-slate-500">
              {res.durationMs} ms
            </span>
          </div>
          <button
            type="button"
            onClick={() => copyCurlCommand(key, res.curl)}
            className="inline-flex items-center gap-1.5 rounded border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900 whitespace-nowrap shrink-0"
          >
            {copiedCurl === key ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
            {copiedCurl === key ? 'Copied curl' : 'Copy curl'}
          </button>
        </div>

        <div className="space-y-2">
          <div className="rounded-md border border-slate-200 bg-slate-900 p-3 text-slate-100">
            <div className="mb-1.5 flex items-center justify-between text-[11px] font-mono text-slate-400">
              <span>Response Body (application/json)</span>
              {Object.entries(res.headers).length > 0 && (
                <span>
                  {Object.entries(res.headers)
                    .map(([k, v]) => `${k}: ${v}`)
                    .join(' · ')}
                </span>
              )}
            </div>
            <pre className="max-h-80 overflow-auto font-mono text-xs leading-relaxed text-emerald-300">
              {JSON.stringify(res.body, null, 2)}
            </pre>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Swagger / OpenAPI Specification Banner */}
      <div className="rounded-lg border border-slate-200 bg-white p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
              <span className="font-mono font-medium text-teal-700">OpenAPI 3.1.0</span>
              <span aria-hidden="true">·</span>
              <span>RESTful BookStore API</span>
              <span aria-hidden="true">·</span>
              <span>Swagger UI (/docs)</span>
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              BookStore REST API Documentation
            </h1>
            <p className="max-w-2xl text-sm leading-relaxed text-slate-600">
              Interactive Swagger UI wired directly to the live BookStore server. Test query
              filtering, Pydantic-style schema validation, duplicate ISBN checks, and CRUD
              operations with real HTTP status codes.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <a
              href="/openapi.json"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0"
            >
              <span>/openapi.json</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
            <button
              type="button"
              onClick={() => setOpenApiPreviewOpen((v) => !v)}
              className="rounded-md border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0"
            >
              {openApiPreviewOpen ? 'Hide Spec JSON' : 'Inspect Spec JSON'}
            </button>
            <button
              type="button"
              onClick={() =>
                setAllExpanded(!Object.values(expanded).every(Boolean))
              }
              className="rounded-md bg-slate-900 px-3 py-2 text-xs font-medium text-white transition-colors hover:bg-slate-800 whitespace-nowrap shrink-0"
            >
              {Object.values(expanded).every(Boolean) ? 'Collapse All' : 'Expand All'}
            </button>
          </div>
        </div>

        {openApiPreviewOpen && (
          <div className="mt-4 rounded-md border border-slate-200 bg-slate-900 p-4">
            <div className="mb-2 flex items-center justify-between text-xs font-mono text-slate-400">
              <span>GET /openapi.json</span>
              <span>3.1.0 Schema</span>
            </div>
            <pre className="max-h-72 overflow-auto font-mono text-xs text-slate-200">
              {openApiJson || 'Loading OpenAPI specification...'}
            </pre>
          </div>
        )}
      </div>

      {/* Books Endpoints Group */}
      <div className="space-y-3">
        <div className="flex items-center justify-between px-1">
          <div className="flex items-center gap-2">
            <h2 className="text-base font-semibold text-slate-900">Books</h2>
            <span className="text-xs text-slate-500">· 5 CRUD & filtering endpoints</span>
          </div>
          <span className="font-mono text-xs tabular-nums text-slate-500">
            {books.length} books currently stored
          </span>
        </div>

        {/* 1. GET /api/books */}
        <div className={`overflow-hidden rounded-lg border ${getMethodColors('GET').container}`}>
          <button
            type="button"
            onClick={() => toggleEndpoint('list_books')}
            className="flex w-full items-center justify-between gap-4 px-4 py-3 text-left transition-colors hover:bg-white/60"
          >
            <div className="flex min-w-0 items-center gap-3">
              <span className={`rounded px-2.5 py-1 font-mono text-xs font-semibold ${getMethodColors('GET').badge}`}>
                GET
              </span>
              <code className="font-mono text-sm font-semibold text-slate-900">/api/books</code>
              <span className="hidden truncate text-xs text-slate-600 sm:inline">
                List & filter books with pagination
              </span>
            </div>
            {expanded.list_books ? (
              <ChevronDown className="h-4 w-4 shrink-0 text-slate-500" />
            ) : (
              <ChevronRight className="h-4 w-4 shrink-0 text-slate-500" />
            )}
          </button>

          {expanded.list_books && (
            <div className="border-t border-sky-200 bg-white p-5">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs text-slate-600">
                  Filter by author, genre, price range, stock availability, or search term. Returns{' '}
                  <code className="rounded bg-slate-100 px-1 py-0.5 text-[11px]">200 OK</code> or{' '}
                  <code className="rounded bg-slate-100 px-1 py-0.5 text-[11px]">422</code> on invalid query constraints.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setQAuthor('');
                    setQGenre('');
                    setQMinPrice('');
                    setQMaxPrice('');
                    setQInStock('');
                    setQSearch('');
                    setQSkip('0');
                    setQLimit('20');
                  }}
                  className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-slate-800 whitespace-nowrap shrink-0"
                >
                  <RotateCcw className="h-3 w-3" />
                  Clear filters
                </button>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <div>
                  <label className="mb-1 block font-mono text-[11px] font-medium text-slate-600">
                    search <span className="text-slate-400">(string)</span>
                  </label>
                  <input
                    type="text"
                    value={qSearch}
                    onChange={(e) => setQSearch(e.target.value)}
                    placeholder="Python, Kleppmann..."
                    className="w-full rounded border border-slate-300 px-2.5 py-1.5 text-xs text-slate-900 focus:border-teal-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-mono text-[11px] font-medium text-slate-600">
                    author <span className="text-slate-400">(string)</span>
                  </label>
                  <input
                    type="text"
                    value={qAuthor}
                    onChange={(e) => setQAuthor(e.target.value)}
                    placeholder="Martin..."
                    className="w-full rounded border border-slate-300 px-2.5 py-1.5 text-xs text-slate-900 focus:border-teal-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-mono text-[11px] font-medium text-slate-600">
                    genre <span className="text-slate-400">(Genre enum)</span>
                  </label>
                  <select
                    value={qGenre}
                    onChange={(e) => setQGenre(e.target.value)}
                    className="w-full rounded border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-teal-600 focus:outline-none"
                  >
                    <option value="">All genres</option>
                    {BOOK_GENRES.map((g) => (
                      <option key={g} value={g}>
                        {g}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block font-mono text-[11px] font-medium text-slate-600">
                    in_stock <span className="text-slate-400">(boolean)</span>
                  </label>
                  <select
                    value={qInStock}
                    onChange={(e) => setQInStock(e.target.value)}
                    className="w-full rounded border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-teal-600 focus:outline-none"
                  >
                    <option value="">Any</option>
                    <option value="true">true (stock &gt; 0)</option>
                    <option value="false">false (stock == 0)</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block font-mono text-[11px] font-medium text-slate-600">
                    min_price <span className="text-slate-400">(float &ge; 0)</span>
                  </label>
                  <input
                    type="text"
                    value={qMinPrice}
                    onChange={(e) => setQMinPrice(e.target.value)}
                    placeholder="15.00"
                    className="w-full rounded border border-slate-300 px-2.5 py-1.5 font-mono text-xs tabular-nums text-slate-900 focus:border-teal-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-mono text-[11px] font-medium text-slate-600">
                    max_price <span className="text-slate-400">(float &ge; 0)</span>
                  </label>
                  <input
                    type="text"
                    value={qMaxPrice}
                    onChange={(e) => setQMaxPrice(e.target.value)}
                    placeholder="50.00"
                    className="w-full rounded border border-slate-300 px-2.5 py-1.5 font-mono text-xs tabular-nums text-slate-900 focus:border-teal-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-mono text-[11px] font-medium text-slate-600">
                    skip <span className="text-slate-400">(int &ge; 0)</span>
                  </label>
                  <input
                    type="text"
                    value={qSkip}
                    onChange={(e) => setQSkip(e.target.value)}
                    className="w-full rounded border border-slate-300 px-2.5 py-1.5 font-mono text-xs tabular-nums text-slate-900 focus:border-teal-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-mono text-[11px] font-medium text-slate-600">
                    limit <span className="text-slate-400">(1..100)</span>
                  </label>
                  <input
                    type="text"
                    value={qLimit}
                    onChange={(e) => setQLimit(e.target.value)}
                    className="w-full rounded border border-slate-300 px-2.5 py-1.5 font-mono text-xs tabular-nums text-slate-900 focus:border-teal-600 focus:outline-none"
                  />
                </div>
              </div>

              <div className="mt-4 flex items-center gap-3">
                <button
                  type="button"
                  onClick={handleRunListBooks}
                  disabled={loading.list_books}
                  className="inline-flex items-center gap-1.5 rounded-md bg-sky-700 px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-sky-800 disabled:opacity-60 whitespace-nowrap shrink-0"
                >
                  <Play className="h-3.5 w-3.5" />
                  {loading.list_books ? 'Executing...' : 'Execute'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setQMinPrice('80');
                    setQMaxPrice('20');
                  }}
                  className="rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-100 whitespace-nowrap shrink-0"
                >
                  Preset: Invalid Range (Test 422)
                </button>
              </div>

              {renderResponseBlock('list_books')}
            </div>
          )}
        </div>

        {/* 2. POST /api/books */}
        <div className={`overflow-hidden rounded-lg border ${getMethodColors('POST').container}`}>
          <button
            type="button"
            onClick={() => toggleEndpoint('create_book')}
            className="flex w-full items-center justify-between gap-4 px-4 py-3 text-left transition-colors hover:bg-white/60"
          >
            <div className="flex min-w-0 items-center gap-3">
              <span className={`rounded px-2.5 py-1 font-mono text-xs font-semibold ${getMethodColors('POST').badge}`}>
                POST
              </span>
              <code className="font-mono text-sm font-semibold text-slate-900">/api/books</code>
              <span className="hidden truncate text-xs text-slate-600 sm:inline">
                Create a new book with Pydantic schema validation
              </span>
            </div>
            {expanded.create_book ? (
              <ChevronDown className="h-4 w-4 shrink-0 text-slate-500" />
            ) : (
              <ChevronRight className="h-4 w-4 shrink-0 text-slate-500" />
            )}
          </button>

          {expanded.create_book && (
            <div className="border-t border-emerald-200 bg-white p-5">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-medium text-slate-700">
                  Request Body <code className="font-mono text-slate-500">(BookCreate · application/json)</code>
                </span>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setPostBody(VALID_POST_PRESET)}
                    className="rounded border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 whitespace-nowrap shrink-0"
                  >
                    Preset: Valid Book (201)
                  </button>
                  <button
                    type="button"
                    onClick={() => setPostBody(INVALID_POST_PRESET)}
                    className="rounded border border-amber-200 bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-800 hover:bg-amber-100 whitespace-nowrap shrink-0"
                  >
                    Preset: Invalid Fields (422)
                  </button>
                </div>
              </div>

              <textarea
                rows={11}
                value={postBody}
                onChange={(e) => setPostBody(e.target.value)}
                spellCheck={false}
                className="w-full rounded-md border border-slate-300 bg-slate-50 p-3 font-mono text-xs leading-relaxed text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none"
              />

              <div className="mt-4 flex items-center gap-3">
                <button
                  type="button"
                  onClick={() =>
                    executeRequest('create_book', 'POST', '/api/books', postBody, true)
                  }
                  disabled={loading.create_book}
                  className="inline-flex items-center gap-1.5 rounded-md bg-emerald-700 px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-emerald-800 disabled:opacity-60 whitespace-nowrap shrink-0"
                >
                  <Play className="h-3.5 w-3.5" />
                  {loading.create_book ? 'Executing...' : 'Execute'}
                </button>
              </div>

              {renderResponseBlock('create_book')}
            </div>
          )}
        </div>

        {/* 3. GET /api/books/{book_id} */}
        <div className={`overflow-hidden rounded-lg border ${getMethodColors('GET').container}`}>
          <button
            type="button"
            onClick={() => toggleEndpoint('get_book')}
            className="flex w-full items-center justify-between gap-4 px-4 py-3 text-left transition-colors hover:bg-white/60"
          >
            <div className="flex min-w-0 items-center gap-3">
              <span className={`rounded px-2.5 py-1 font-mono text-xs font-semibold ${getMethodColors('GET').badge}`}>
                GET
              </span>
              <code className="font-mono text-sm font-semibold text-slate-900">
                /api/books/{'{book_id}'}
              </code>
              <span className="hidden truncate text-xs text-slate-600 sm:inline">
                Retrieve single book by ID
              </span>
            </div>
            {expanded.get_book ? (
              <ChevronDown className="h-4 w-4 shrink-0 text-slate-500" />
            ) : (
              <ChevronRight className="h-4 w-4 shrink-0 text-slate-500" />
            )}
          </button>

          {expanded.get_book && (
            <div className="border-t border-sky-200 bg-white p-5">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block font-mono text-xs font-medium text-slate-700">
                    book_id <span className="text-red-600">*</span>{' '}
                    <span className="text-slate-400">(path · integer &ge; 1)</span>
                  </label>
                  <input
                    type="text"
                    value={getBookId}
                    onChange={(e) => setGetBookId(e.target.value)}
                    className="w-full rounded border border-slate-300 px-3 py-2 font-mono text-xs text-slate-900 focus:border-teal-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-600">
                    Quick Pick Existing Book
                  </label>
                  <select
                    value={books.some((b) => String(b.id) === getBookId) ? getBookId : ''}
                    onChange={(e) => {
                      if (e.target.value) setGetBookId(e.target.value);
                    }}
                    className="w-full rounded border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-teal-600 focus:outline-none"
                  >
                    <option value="">Select book...</option>
                    {books.map((b) => (
                      <option key={b.id} value={String(b.id)}>
                        #{b.id} — {b.title}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="mt-4 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() =>
                    executeRequest(
                      'get_book',
                      'GET',
                      `/api/books/${encodeURIComponent(getBookId.trim() || '0')}`
                    )
                  }
                  disabled={loading.get_book}
                  className="inline-flex items-center gap-1.5 rounded-md bg-sky-700 px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-sky-800 disabled:opacity-60 whitespace-nowrap shrink-0"
                >
                  <Play className="h-3.5 w-3.5" />
                  {loading.get_book ? 'Executing...' : 'Execute'}
                </button>
                <button
                  type="button"
                  onClick={() => setGetBookId('999')}
                  className="rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-600 hover:bg-slate-100 whitespace-nowrap shrink-0"
                >
                  Test 404 (ID 999)
                </button>
              </div>

              {renderResponseBlock('get_book')}
            </div>
          )}
        </div>

        {/* 4. PUT /api/books/{book_id} */}
        <div className={`overflow-hidden rounded-lg border ${getMethodColors('PUT').container}`}>
          <button
            type="button"
            onClick={() => toggleEndpoint('update_book')}
            className="flex w-full items-center justify-between gap-4 px-4 py-3 text-left transition-colors hover:bg-white/60"
          >
            <div className="flex min-w-0 items-center gap-3">
              <span className={`rounded px-2.5 py-1 font-mono text-xs font-semibold ${getMethodColors('PUT').badge}`}>
                PUT
              </span>
              <code className="font-mono text-sm font-semibold text-slate-900">
                /api/books/{'{book_id}'}
              </code>
              <span className="hidden truncate text-xs text-slate-600 sm:inline">
                Update book attributes with validation
              </span>
            </div>
            {expanded.update_book ? (
              <ChevronDown className="h-4 w-4 shrink-0 text-slate-500" />
            ) : (
              <ChevronRight className="h-4 w-4 shrink-0 text-slate-500" />
            )}
          </button>

          {expanded.update_book && (
            <div className="border-t border-amber-200 bg-white p-5">
              <div className="mb-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block font-mono text-xs font-medium text-slate-700">
                    book_id <span className="text-red-600">*</span>{' '}
                    <span className="text-slate-400">(path · integer &ge; 1)</span>
                  </label>
                  <input
                    type="text"
                    value={putBookId}
                    onChange={(e) => setPutBookId(e.target.value)}
                    className="w-full rounded border border-slate-300 px-3 py-2 font-mono text-xs text-slate-900 focus:border-teal-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-600">
                    Target Book
                  </label>
                  <select
                    value={books.some((b) => String(b.id) === putBookId) ? putBookId : ''}
                    onChange={(e) => {
                      if (e.target.value) setPutBookId(e.target.value);
                    }}
                    className="w-full rounded border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-teal-600 focus:outline-none"
                  >
                    <option value="">Select book...</option>
                    {books.map((b) => (
                      <option key={b.id} value={String(b.id)}>
                        #{b.id} — {b.title}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="mb-2 flex items-center justify-between">
                <span className="text-xs font-medium text-slate-700">
                  Request Body <code className="font-mono text-slate-500">(BookUpdate · application/json)</code>
                </span>
                <button
                  type="button"
                  onClick={() => setPutBody(VALID_PUT_PRESET)}
                  className="rounded border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-600 hover:bg-slate-100 whitespace-nowrap shrink-0"
                >
                  Reset Example
                </button>
              </div>
              <textarea
                rows={7}
                value={putBody}
                onChange={(e) => setPutBody(e.target.value)}
                spellCheck={false}
                className="w-full rounded-md border border-slate-300 bg-slate-50 p-3 font-mono text-xs leading-relaxed text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none"
              />

              <div className="mt-4">
                <button
                  type="button"
                  onClick={() =>
                    executeRequest(
                      'update_book',
                      'PUT',
                      `/api/books/${encodeURIComponent(putBookId.trim() || '0')}`,
                      putBody,
                      true
                    )
                  }
                  disabled={loading.update_book}
                  className="inline-flex items-center gap-1.5 rounded-md bg-amber-700 px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-amber-800 disabled:opacity-60 whitespace-nowrap shrink-0"
                >
                  <Play className="h-3.5 w-3.5" />
                  {loading.update_book ? 'Executing...' : 'Execute'}
                </button>
              </div>

              {renderResponseBlock('update_book')}
            </div>
          )}
        </div>

        {/* 5. DELETE /api/books/{book_id} */}
        <div className={`overflow-hidden rounded-lg border ${getMethodColors('DELETE').container}`}>
          <button
            type="button"
            onClick={() => toggleEndpoint('delete_book')}
            className="flex w-full items-center justify-between gap-4 px-4 py-3 text-left transition-colors hover:bg-white/60"
          >
            <div className="flex min-w-0 items-center gap-3">
              <span className={`rounded px-2.5 py-1 font-mono text-xs font-semibold ${getMethodColors('DELETE').badge}`}>
                DELETE
              </span>
              <code className="font-mono text-sm font-semibold text-slate-900">
                /api/books/{'{book_id}'}
              </code>
              <span className="hidden truncate text-xs text-slate-600 sm:inline">
                Remove a book from catalog
              </span>
            </div>
            {expanded.delete_book ? (
              <ChevronDown className="h-4 w-4 shrink-0 text-slate-500" />
            ) : (
              <ChevronRight className="h-4 w-4 shrink-0 text-slate-500" />
            )}
          </button>

          {expanded.delete_book && (
            <div className="border-t border-red-200 bg-white p-5">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block font-mono text-xs font-medium text-slate-700">
                    book_id <span className="text-red-600">*</span>{' '}
                    <span className="text-slate-400">(path · integer &ge; 1)</span>
                  </label>
                  <input
                    type="text"
                    value={deleteBookId}
                    onChange={(e) => setDeleteBookId(e.target.value)}
                    className="w-full rounded border border-slate-300 px-3 py-2 font-mono text-xs text-slate-900 focus:border-teal-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-600">
                    Target Book
                  </label>
                  <select
                    value={books.some((b) => String(b.id) === deleteBookId) ? deleteBookId : ''}
                    onChange={(e) => {
                      if (e.target.value) setDeleteBookId(e.target.value);
                    }}
                    className="w-full rounded border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-teal-600 focus:outline-none"
                  >
                    <option value="">Select book...</option>
                    {books.map((b) => (
                      <option key={b.id} value={String(b.id)}>
                        #{b.id} — {b.title}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="mt-4">
                <button
                  type="button"
                  onClick={() =>
                    executeRequest(
                      'delete_book',
                      'DELETE',
                      `/api/books/${encodeURIComponent(deleteBookId.trim() || '0')}`,
                      undefined,
                      true
                    )
                  }
                  disabled={loading.delete_book}
                  className="inline-flex items-center gap-1.5 rounded-md bg-red-700 px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-red-800 disabled:opacity-60 whitespace-nowrap shrink-0"
                >
                  <Play className="h-3.5 w-3.5" />
                  {loading.delete_book ? 'Executing...' : 'Execute'}
                </button>
              </div>

              {renderResponseBlock('delete_book')}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
