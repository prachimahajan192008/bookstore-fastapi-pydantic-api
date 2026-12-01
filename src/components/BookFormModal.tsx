import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { BOOK_GENRES } from '../types/bookstore.ts';
import type { Book, Genre, HTTPValidationError, ValidationErrorItem } from '../types/bookstore.ts';

interface BookFormModalProps {
  isOpen: boolean;
  mode: 'create' | 'edit';
  initialBook?: Book | null;
  onClose: () => void;
  onSaved: (book: Book) => void;
}

export function BookFormModal({
  isOpen,
  mode,
  initialBook,
  onClose,
  onSaved,
}: BookFormModalProps) {
  const [title, setTitle] = useState('');
  const [author, setAuthor] = useState('');
  const [isbn, setIsbn] = useState('');
  const [price, setPrice] = useState('29.99');
  const [publishedYear, setPublishedYear] = useState('2024');
  const [genre, setGenre] = useState<Genre>('Technology');
  const [stock, setStock] = useState('10');
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [generalError, setGeneralError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!isOpen) return;
    setGeneralError(null);
    setFieldErrors({});
    if (mode === 'edit' && initialBook) {
      setTitle(initialBook.title);
      setAuthor(initialBook.author);
      setIsbn(initialBook.isbn);
      setPrice(String(initialBook.price));
      setPublishedYear(String(initialBook.published_year));
      setGenre(initialBook.genre);
      setStock(String(initialBook.stock));
      setDescription(initialBook.description ?? '');
    } else {
      setTitle('');
      setAuthor('');
      setIsbn('');
      setPrice('29.99');
      setPublishedYear('2024');
      setGenre('Technology');
      setStock('10');
      setDescription('');
    }
  }, [isOpen, mode, initialBook]);

  if (!isOpen) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setGeneralError(null);
    setFieldErrors({});

    const payload = {
      title,
      author,
      isbn,
      price: price === '' ? null : Number(price),
      published_year: publishedYear === '' ? null : Number(publishedYear),
      genre,
      stock: stock === '' ? 0 : Number(stock),
      description: description.trim() === '' ? null : description.trim(),
    };

    try {
      const url =
        mode === 'edit' && initialBook ? `/api/books/${initialBook.id}` : '/api/books';
      const method = mode === 'edit' ? 'PUT' : 'POST';

      const response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await response.json();

      if (!response.ok) {
        if (response.status === 422 && Array.isArray((data as HTTPValidationError).detail)) {
          const mapped: Record<string, string> = {};
          for (const err of (data as HTTPValidationError).detail as ValidationErrorItem[]) {
            const field = String(err.loc[err.loc.length - 1] ?? 'body');
            if (!mapped[field]) {
              mapped[field] = err.msg;
            }
          }
          setFieldErrors(mapped);
          setGeneralError('Validation failed (HTTP 422 Unprocessable Entity). Review highlighted fields.');
        } else {
          setGeneralError(
            typeof data.detail === 'string'
              ? `${data.detail} (HTTP ${response.status})`
              : `Request failed with HTTP ${response.status}`
          );
        }
        return;
      }

      onSaved(data as Book);
      onClose();
    } catch {
      setGeneralError('Network error while communicating with BookStore API.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="book-modal-title"
    >
      <div className="w-full max-w-xl rounded-lg border border-slate-200 bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <div>
            <h2 id="book-modal-title" className="text-base font-semibold text-slate-900">
              {mode === 'edit' ? `Edit Book #${initialBook?.id}` : 'Add New Book'}
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Validated against {mode === 'edit' ? 'BookUpdate' : 'BookCreate'} Pydantic schema
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
            aria-label="Close modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 px-6 py-5">
          {generalError && (
            <div className="rounded-md border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
              {generalError}
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-xs font-medium text-slate-700" htmlFor="book-title">
                Title <span className="text-red-600">*</span>
              </label>
              <input
                id="book-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Clean Architecture"
                className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20"
              />
              {fieldErrors.title && (
                <p className="mt-1 text-xs text-red-600">{fieldErrors.title}</p>
              )}
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-700" htmlFor="book-author">
                Author <span className="text-red-600">*</span>
              </label>
              <input
                id="book-author"
                type="text"
                value={author}
                onChange={(e) => setAuthor(e.target.value)}
                placeholder="Robert C. Martin"
                className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20"
              />
              {fieldErrors.author && (
                <p className="mt-1 text-xs text-red-600">{fieldErrors.author}</p>
              )}
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-700" htmlFor="book-isbn">
                ISBN (10 or 13 digits) <span className="text-red-600">*</span>
              </label>
              <input
                id="book-isbn"
                type="text"
                value={isbn}
                onChange={(e) => setIsbn(e.target.value)}
                placeholder="978-0134494166"
                className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 font-mono text-sm text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20"
              />
              {fieldErrors.isbn && (
                <p className="mt-1 text-xs text-red-600">{fieldErrors.isbn}</p>
              )}
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-700" htmlFor="book-genre">
                Genre <span className="text-red-600">*</span>
              </label>
              <select
                id="book-genre"
                value={genre}
                onChange={(e) => setGenre(e.target.value as Genre)}
                className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20"
              >
                {BOOK_GENRES.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>
              {fieldErrors.genre && (
                <p className="mt-1 text-xs text-red-600">{fieldErrors.genre}</p>
              )}
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-700" htmlFor="book-price">
                Price (USD) <span className="text-red-600">*</span>
              </label>
              <input
                id="book-price"
                type="number"
                step="0.01"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 font-mono text-sm tabular-nums text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20"
              />
              {fieldErrors.price && (
                <p className="mt-1 text-xs text-red-600">{fieldErrors.price}</p>
              )}
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-700" htmlFor="book-year">
                Published Year <span className="text-red-600">*</span>
              </label>
              <input
                id="book-year"
                type="number"
                value={publishedYear}
                onChange={(e) => setPublishedYear(e.target.value)}
                className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 font-mono text-sm tabular-nums text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20"
              />
              {fieldErrors.published_year && (
                <p className="mt-1 text-xs text-red-600">{fieldErrors.published_year}</p>
              )}
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-700" htmlFor="book-stock">
                Stock Quantity
              </label>
              <input
                id="book-stock"
                type="number"
                value={stock}
                onChange={(e) => setStock(e.target.value)}
                className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 font-mono text-sm tabular-nums text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20"
              />
              {fieldErrors.stock && (
                <p className="mt-1 text-xs text-red-600">{fieldErrors.stock}</p>
              )}
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-xs font-medium text-slate-700" htmlFor="book-desc">
                Description
              </label>
              <textarea
                id="book-desc"
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Optional editorial summary (max 1000 chars)"
                className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20"
              />
              {fieldErrors.description && (
                <p className="mt-1 text-xs text-red-600">{fieldErrors.description}</p>
              )}
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 border-t border-slate-200 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-md border border-slate-300 bg-white px-4 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-md bg-teal-700 px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-teal-800 disabled:opacity-60 whitespace-nowrap shrink-0"
            >
              {submitting ? 'Validating...' : mode === 'edit' ? 'Save Changes' : 'Create Book'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
