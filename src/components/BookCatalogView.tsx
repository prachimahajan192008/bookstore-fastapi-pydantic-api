import React, { useState } from 'react';
import { Edit3, Plus, RotateCcw, Search, Terminal, Trash2 } from 'lucide-react';
import { BOOK_GENRES } from '../types/bookstore.ts';
import type { Book } from '../types/bookstore.ts';
import type { EndpointKey } from './SwaggerDocsView.tsx';

interface BookCatalogViewProps {
  books: Book[];
  loading: boolean;
  error: string | null;
  onRetry: () => void;
  onAddBook: () => void;
  onEditBook: (book: Book) => void;
  onDeleted: () => void;
  onInspectInSwagger: (endpoint: EndpointKey, bookId: number) => void;
}

export function BookCatalogView({
  books,
  loading,
  error,
  onRetry,
  onAddBook,
  onEditBook,
  onDeleted,
  onInspectInSwagger,
}: BookCatalogViewProps) {
  const [search, setSearch] = useState('');
  const [genreFilter, setGenreFilter] = useState<string>('ALL');
  const [stockOnly, setStockOnly] = useState(false);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [resetting, setResetting] = useState(false);

  const filteredBooks = books.filter((b) => {
    if (genreFilter !== 'ALL' && b.genre !== genreFilter) return false;
    if (stockOnly && b.stock <= 0) return false;
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      if (
        !b.title.toLowerCase().includes(q) &&
        !b.author.toLowerCase().includes(q) &&
        !b.isbn.toLowerCase().includes(q)
      ) {
        return false;
      }
    }
    return true;
  });

  const totalUnits = books.reduce((sum, b) => sum + b.stock, 0);
  const totalValue = books.reduce((sum, b) => sum + b.price * b.stock, 0);
  const outOfStockCount = books.filter((b) => b.stock === 0).length;

  async function handleDelete(book: Book) {
    setDeletingId(book.id);
    try {
      const res = await fetch(`/api/books/${book.id}`, { method: 'DELETE' });
      if (res.ok) {
        onDeleted();
      }
    } finally {
      setDeletingId(null);
    }
  }

  async function handleResetSeed() {
    setResetting(true);
    try {
      const res = await fetch('/api/books/reset', { method: 'POST' });
      if (res.ok) {
        onDeleted();
      }
    } finally {
      setResetting(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* KPI Summary Strip */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-lg border border-slate-200 bg-white px-5 py-4">
          <p className="text-xs font-medium text-slate-500">Catalog Titles</p>
          <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-slate-900">
            {books.length}
          </p>
        </div>
        <div className="rounded-lg border border-slate-200 bg-white px-5 py-4">
          <p className="text-xs font-medium text-slate-500">Total Stock Units</p>
          <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-slate-900">
            {totalUnits}
          </p>
        </div>
        <div className="rounded-lg border border-slate-200 bg-white px-5 py-4">
          <p className="text-xs font-medium text-slate-500">Inventory Value</p>
          <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-slate-900">
            ${totalValue.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </p>
        </div>
        <div className="rounded-lg border border-slate-200 bg-white px-5 py-4">
          <p className="text-xs font-medium text-slate-500">Out of Stock</p>
          <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-slate-900">
            {outOfStockCount}
          </p>
        </div>
      </div>

      {/* Filter & Actions Bar */}
      <div className="flex flex-col gap-3 rounded-lg border border-slate-200 bg-white p-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-1 flex-wrap items-center gap-3">
          <div className="relative min-w-[220px] flex-1 sm:max-w-xs">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search title, author, or ISBN..."
              className="w-full rounded-md border border-slate-300 bg-white py-2 pl-9 pr-3 text-xs text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20"
            />
          </div>

          <select
            value={genreFilter}
            onChange={(e) => setGenreFilter(e.target.value)}
            aria-label="Filter by genre"
            className="rounded-md border border-slate-300 bg-white px-3 py-2 text-xs text-slate-800 focus:border-teal-600 focus:outline-none"
          >
            <option value="ALL">All Genres</option>
            {BOOK_GENRES.map((g) => (
              <option key={g} value={g}>
                {g}
              </option>
            ))}
          </select>

          <label className="inline-flex cursor-pointer items-center gap-2 rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700">
            <input
              type="checkbox"
              checked={stockOnly}
              onChange={(e) => setStockOnly(e.target.checked)}
              className="h-3.5 w-3.5 rounded border-slate-300 text-teal-700 focus:ring-teal-600"
            />
            In stock only
          </label>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleResetSeed}
            disabled={resetting}
            className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-60 whitespace-nowrap shrink-0"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            {resetting ? 'Resetting...' : 'Reset Seed Catalog'}
          </button>
          <button
            type="button"
            onClick={onAddBook}
            className="inline-flex items-center gap-1.5 rounded-md bg-teal-700 px-3.5 py-2 text-xs font-medium text-white transition-colors hover:bg-teal-800 whitespace-nowrap shrink-0"
          >
            <Plus className="h-3.5 w-3.5" />
            Add Book
          </button>
        </div>
      </div>

      {/* Data Grid */}
      <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
        {loading ? (
          <div className="divide-y divide-slate-100 p-4">
            {[1, 2, 3, 4].map((row) => (
              <div key={row} className="flex items-center justify-between py-3">
                <div className="h-4 w-56 animate-pulse rounded bg-slate-100" />
                <div className="h-4 w-24 animate-pulse rounded bg-slate-100" />
              </div>
            ))}
          </div>
        ) : error ? (
          <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
            <p className="text-sm font-medium text-red-700">{error}</p>
            <button
              type="button"
              onClick={onRetry}
              className="mt-3 rounded-md border border-slate-300 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              Retry Request
            </button>
          </div>
        ) : filteredBooks.length === 0 ? (
          <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
            <p className="text-sm font-medium text-slate-900">No books match your filters</p>
            <p className="mt-1 text-xs text-slate-500">
              Adjust your search terms or create a new book entry via the API.
            </p>
            <div className="mt-4 flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setSearch('');
                  setGenreFilter('ALL');
                  setStockOnly(false);
                }}
                className="rounded-md border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                Clear Filters
              </button>
              <button
                type="button"
                onClick={onAddBook}
                className="rounded-md bg-teal-700 px-3 py-2 text-xs font-medium text-white hover:bg-teal-800"
              >
                Add First Book
              </button>
            </div>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-600">
                  <th className="px-4 py-3 font-mono">ID</th>
                  <th className="px-4 py-3">Title & ISBN</th>
                  <th className="px-4 py-3">Author</th>
                  <th className="px-4 py-3">Genre</th>
                  <th className="px-4 py-3 text-right">Year</th>
                  <th className="px-4 py-3 text-right">Price</th>
                  <th className="px-4 py-3 text-right">Stock</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {filteredBooks.map((book) => (
                  <tr
                    key={book.id}
                    className="transition-colors hover:bg-slate-50/80"
                  >
                    <td className="px-4 py-3 font-mono text-xs tabular-nums text-slate-500">
                      #{book.id}
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-medium text-slate-900">{book.title}</div>
                      <div className="mt-0.5 font-mono text-xs text-slate-500">{book.isbn}</div>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-700">{book.author}</td>
                    <td className="px-4 py-3 text-xs text-slate-600">{book.genre}</td>
                    <td className="px-4 py-3 text-right font-mono text-xs tabular-nums text-slate-600">
                      {book.published_year}
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-xs font-medium tabular-nums text-slate-900">
                      ${book.price.toFixed(2)}
                    </td>
                    <td className="px-4 py-3 text-right font-mono text-xs tabular-nums">
                      {book.stock > 0 ? (
                        <span className="text-emerald-700">{book.stock} in stock</span>
                      ) : (
                        <span className="text-red-700">0 (Out)</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center justify-end gap-1">
                        <button
                          type="button"
                          onClick={() => onInspectInSwagger('get_book', book.id)}
                          title="Test in Swagger UI"
                          className="rounded p-1.5 text-slate-500 transition-colors hover:bg-slate-100 hover:text-teal-700"
                        >
                          <Terminal className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onEditBook(book)}
                          title="Edit book"
                          className="rounded p-1.5 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(book)}
                          disabled={deletingId === book.id}
                          title="Delete book"
                          className="rounded p-1.5 text-slate-500 transition-colors hover:bg-red-50 hover:text-red-700 disabled:opacity-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
