import React, { useState } from 'react';
import { CheckCircle2, Play, AlertTriangle } from 'lucide-react';
import { BOOK_GENRES } from '../types/bookstore.ts';

interface SchemaField {
  name: string;
  type: string;
  required: boolean;
  constraints: string;
}

const SCHEMAS: { name: string; description: string; fields: SchemaField[] }[] = [
  {
    name: 'BookCreate',
    description: 'Request schema validated on POST /api/books with ISBN normalization and whitespace trimming.',
    fields: [
      { name: 'title', type: 'str', required: true, constraints: 'min_length=1, max_length=200, non-blank' },
      { name: 'author', type: 'str', required: true, constraints: 'min_length=1, max_length=120, non-blank' },
      { name: 'isbn', type: 'str', required: true, constraints: 'ISBN-10 or ISBN-13 regex, strips hyphens' },
      { name: 'price', type: 'float', required: true, constraints: 'gt=0, le=10000, rounded to 2 decimals' },
      { name: 'published_year', type: 'int', required: true, constraints: 'ge=1450, le=2030' },
      { name: 'genre', type: 'Genre', required: true, constraints: BOOK_GENRES.join(' | ') },
      { name: 'stock', type: 'int', required: false, constraints: 'default=0, ge=0, le=100000' },
      { name: 'description', type: 'Optional[str]', required: false, constraints: 'default=None, max_length=1000' },
    ],
  },
  {
    name: 'BookUpdate',
    description: 'Partial update schema validated on PUT /api/books/{book_id}. Requires at least one field.',
    fields: [
      { name: 'title', type: 'Optional[str]', required: false, constraints: 'min_length=1, max_length=200' },
      { name: 'author', type: 'Optional[str]', required: false, constraints: 'min_length=1, max_length=120' },
      { name: 'isbn', type: 'Optional[str]', required: false, constraints: 'ISBN-10 or ISBN-13, unique check' },
      { name: 'price', type: 'Optional[float]', required: false, constraints: 'gt=0, le=10000' },
      { name: 'published_year', type: 'Optional[int]', required: false, constraints: 'ge=1450, le=2030' },
      { name: 'genre', type: 'Optional[Genre]', required: false, constraints: 'Enum member' },
      { name: 'stock', type: 'Optional[int]', required: false, constraints: 'ge=0, le=100000' },
      { name: 'description', type: 'Optional[str]', required: false, constraints: 'max_length=1000' },
    ],
  },
  {
    name: 'BookResponse',
    description: 'Serialized response model returned on GET, POST (201), and PUT (200) endpoints.',
    fields: [
      { name: 'id', type: 'int', required: true, constraints: 'Auto-increment integer primary key' },
      { name: '...BookBase', type: 'inherited', required: true, constraints: 'All validated BookBase attributes' },
      { name: 'created_at', type: 'datetime', required: true, constraints: 'ISO-8601 UTC timestamp' },
      { name: 'updated_at', type: 'datetime', required: true, constraints: 'ISO-8601 UTC timestamp' },
    ],
  },
];

const SAMPLE_VALID = JSON.stringify(
  {
    title: '  Refactoring  ',
    author: 'Martin Fowler',
    isbn: '978-0-13-475759-9',
    price: 49.995,
    published_year: 2018,
    genre: 'Technology',
    stock: 8,
  },
  null,
  2
);

const SAMPLE_INVALID = JSON.stringify(
  {
    title: '',
    author: 'Martin Fowler',
    isbn: '12345',
    price: 0,
    published_year: 999,
    genre: 'Poetry',
    stock: -5,
  },
  null,
  2
);

export function SchemasView() {
  const [mode, setMode] = useState<'create' | 'update'>('create');
  const [payloadText, setPayloadText] = useState(SAMPLE_VALID);
  const [validating, setValidating] = useState(false);
  const [validationOutput, setValidationOutput] = useState<{
    status: number;
    data: unknown;
  } | null>(null);

  async function runValidation() {
    setValidating(true);
    try {
      const response = await fetch(`/api/validate?mode=${mode}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: payloadText,
      });
      const data = await response.json();
      setValidationOutput({ status: response.status, data });
    } catch {
      setValidationOutput({
        status: 500,
        data: { detail: 'Validation request failed' },
      });
    } finally {
      setValidating(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Live Schema Validator Playground */}
      <div className="rounded-lg border border-slate-200 bg-white p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">
              Live Pydantic Schema Validator
            </h2>
            <p className="mt-1 text-xs text-slate-600">
              Dry-run any JSON payload against the server validator without modifying catalog data.
            </p>
          </div>
          <div className="flex items-center gap-1 rounded-md border border-slate-200 bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => setMode('create')}
              className={`rounded px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                mode === 'create'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              BookCreate
            </button>
            <button
              type="button"
              onClick={() => setMode('update')}
              className={`rounded px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                mode === 'update'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              BookUpdate
            </button>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-2">
          <div>
            <div className="mb-2 flex items-center justify-between">
              <span className="text-xs font-medium text-slate-700">Input JSON</span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setPayloadText(SAMPLE_VALID)}
                  className="rounded border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 whitespace-nowrap shrink-0"
                >
                  Load Valid (Normalizes ISBN & Price)
                </button>
                <button
                  type="button"
                  onClick={() => setPayloadText(SAMPLE_INVALID)}
                  className="rounded border border-amber-200 bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-800 hover:bg-amber-100 whitespace-nowrap shrink-0"
                >
                  Load Invalid
                </button>
              </div>
            </div>
            <textarea
              rows={11}
              value={payloadText}
              onChange={(e) => setPayloadText(e.target.value)}
              spellCheck={false}
              className="w-full rounded-md border border-slate-300 bg-slate-50 p-3 font-mono text-xs leading-relaxed text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none"
            />
            <button
              type="button"
              onClick={runValidation}
              disabled={validating}
              className="mt-3 inline-flex items-center gap-1.5 rounded-md bg-teal-700 px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-teal-800 disabled:opacity-60 whitespace-nowrap shrink-0"
            >
              <Play className="h-3.5 w-3.5" />
              {validating ? 'Validating...' : 'Validate Payload'}
            </button>
          </div>

          <div className="flex flex-col">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-xs font-medium text-slate-700">Validation Result</span>
              {validationOutput && (
                <span
                  className={`inline-flex items-center gap-1 font-mono text-xs font-semibold ${
                    validationOutput.status === 200 ? 'text-emerald-700' : 'text-amber-700'
                  }`}
                >
                  {validationOutput.status === 200 ? (
                    <>
                      <CheckCircle2 className="h-3.5 w-3.5" /> 200 Valid Schema
                    </>
                  ) : (
                    <>
                      <AlertTriangle className="h-3.5 w-3.5" /> {validationOutput.status} HTTPValidationError
                    </>
                  )}
                </span>
              )}
            </div>
            <div className="flex-1 rounded-md border border-slate-200 bg-slate-900 p-4">
              {validationOutput ? (
                <pre className="max-h-72 overflow-auto font-mono text-xs leading-relaxed text-slate-100">
                  {JSON.stringify(validationOutput.data, null, 2)}
                </pre>
              ) : (
                <div className="flex h-full min-h-[200px] items-center justify-center text-xs text-slate-400">
                  Run Validate Payload to inspect normalized output or Pydantic error locations.
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Schema Tables */}
      <div className="space-y-4">
        {SCHEMAS.map((schema) => (
          <div key={schema.name} className="overflow-hidden rounded-lg border border-slate-200 bg-white">
            <div className="border-b border-slate-200 bg-slate-50 px-5 py-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-mono text-sm font-semibold text-slate-900">{schema.name}</h3>
                <span className="text-xs text-slate-500">{schema.fields.length} fields</span>
              </div>
              <p className="mt-1 text-xs text-slate-600">{schema.description}</p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500">
                    <th className="px-5 py-2.5 font-medium">Field</th>
                    <th className="px-5 py-2.5 font-medium">Type</th>
                    <th className="px-5 py-2.5 font-medium">Required</th>
                    <th className="px-5 py-2.5 font-medium">Validation Constraints</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {schema.fields.map((f) => (
                    <tr key={f.name}>
                      <td className="px-5 py-2.5 font-mono font-medium text-slate-900">{f.name}</td>
                      <td className="px-5 py-2.5 font-mono text-teal-700">{f.type}</td>
                      <td className="px-5 py-2.5 text-slate-600">
                        {f.required ? 'Required' : 'Optional'}
                      </td>
                      <td className="px-5 py-2.5 font-mono text-slate-600">{f.constraints}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
