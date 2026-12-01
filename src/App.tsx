import React, { useCallback, useEffect, useState } from 'react';
import {
  BookOpen,
  Code2,
  FileCode2,
  Library,
  Menu,
  Plus,
  X,
} from 'lucide-react';
import { BookCatalogView } from './components/BookCatalogView.tsx';
import { BookFormModal } from './components/BookFormModal.tsx';
import { FastApiSourceView } from './components/FastApiSourceView.tsx';
import { SchemasView } from './components/SchemasView.tsx';
import { SwaggerDocsView } from './components/SwaggerDocsView.tsx';
import type { EndpointKey } from './components/SwaggerDocsView.tsx';
import type { Book } from './types/bookstore.ts';

type WorkspaceTab = 'docs' | 'catalog' | 'schemas' | 'source';

function getTabFromPath(pathname: string): WorkspaceTab {
  if (pathname === '/catalog') return 'catalog';
  if (pathname === '/schemas') return 'schemas';
  if (pathname === '/source') return 'source';
  return 'docs';
}

const TAB_LABELS: Record<WorkspaceTab, string> = {
  docs: 'Swagger UI (/docs)',
  catalog: 'Book Catalog',
  schemas: 'Pydantic Schemas',
  source: 'FastAPI Source',
};

const ENDPOINT_INDEX: { key: EndpointKey; method: 'GET' | 'POST' | 'PUT' | 'DELETE'; path: string }[] = [
  { key: 'list_books', method: 'GET', path: '/api/books' },
  { key: 'create_book', method: 'POST', path: '/api/books' },
  { key: 'get_book', method: 'GET', path: '/api/books/{id}' },
  { key: 'update_book', method: 'PUT', path: '/api/books/{id}' },
  { key: 'delete_book', method: 'DELETE', path: '/api/books/{id}' },
];

function methodTextColor(method: 'GET' | 'POST' | 'PUT' | 'DELETE') {
  switch (method) {
    case 'GET':
      return 'text-sky-700';
    case 'POST':
      return 'text-emerald-700';
    case 'PUT':
      return 'text-amber-700';
    case 'DELETE':
      return 'text-red-700';
  }
}

export default function App() {
  const [activeTab, setActiveTab] = useState<WorkspaceTab>(() =>
    getTabFromPath(window.location.pathname)
  );
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [books, setBooks] = useState<Book[]>([]);
  const [loadingBooks, setLoadingBooks] = useState(true);
  const [booksError, setBooksError] = useState<string | null>(null);

  const [focusedEndpoint, setFocusedEndpoint] = useState<EndpointKey | null>(null);
  const [focusedBookId, setFocusedBookId] = useState<number | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<'create' | 'edit'>('create');
  const [editingBook, setEditingBook] = useState<Book | null>(null);

  const fetchBooks = useCallback(async () => {
    setLoadingBooks(true);
    setBooksError(null);
    try {
      const response = await fetch('/api/books?limit=100');
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
      const data = await response.json();
      setBooks(Array.isArray(data.items) ? data.items : []);
    } catch {
      setBooksError('Unable to load BookStore catalog from /api/books.');
    } finally {
      setLoadingBooks(false);
    }
  }, []);

  useEffect(() => {
    fetchBooks();
  }, [fetchBooks]);

  useEffect(() => {
    const onPopState = () => {
      setActiveTab(getTabFromPath(window.location.pathname));
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  function navigateTab(tab: WorkspaceTab) {
    setActiveTab(tab);
    setMobileMenuOpen(false);
    const nextPath = tab === 'docs' ? '/docs' : `/${tab}`;
    if (window.location.pathname !== nextPath) {
      window.history.pushState({}, '', nextPath);
    }
  }

  function handleJumpToEndpoint(key: EndpointKey, bookId: number | null = null) {
    setFocusedEndpoint(key);
    if (bookId !== null) {
      setFocusedBookId(bookId);
    }
    navigateTab('docs');
  }

  function openCreateModal() {
    setModalMode('create');
    setEditingBook(null);
    setModalOpen(true);
  }

  function openEditModal(book: Book) {
    setModalMode('edit');
    setEditingBook(book);
    setModalOpen(true);
  }

  const navItems: { id: WorkspaceTab; label: string; icon: React.ReactNode }[] = [
    { id: 'docs', label: 'Swagger UI (/docs)', icon: <BookOpen className="h-4 w-4" /> },
    { id: 'catalog', label: 'Book Catalog', icon: <Library className="h-4 w-4" /> },
    { id: 'schemas', label: 'Pydantic Schemas', icon: <Code2 className="h-4 w-4" /> },
    { id: 'source', label: 'FastAPI Source', icon: <FileCode2 className="h-4 w-4" /> },
  ];

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between bg-white px-4 py-5">
      <div className="space-y-6">
        <div className="flex items-center justify-between px-2">
          <span className="font-display text-base font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0">
            BookStore API
          </span>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            className="rounded p-1 text-slate-500 hover:bg-slate-100 lg:hidden"
            aria-label="Close navigation"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <nav className="space-y-1" aria-label="Workspace navigation">
          {navItems.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => navigateTab(item.id)}
                className={`flex w-full items-center gap-2.5 rounded-md px-3 py-2 text-left text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-teal-50 text-teal-800'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="border-t border-slate-200 pt-5">
          <p className="px-2 text-xs font-semibold text-slate-500">REST Endpoints</p>
          <div className="mt-2 space-y-1">
            {ENDPOINT_INDEX.map((ep) => (
              <button
                key={ep.key}
                type="button"
                onClick={() => handleJumpToEndpoint(ep.key)}
                className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left transition-colors hover:bg-slate-100"
              >
                <span className={`w-11 font-mono text-[11px] font-semibold ${methodTextColor(ep.method)}`}>
                  {ep.method}
                </span>
                <span className="truncate font-mono text-[11px] text-slate-700">{ep.path}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="border-t border-slate-200 px-2 pt-4 text-xs text-slate-500">
        <div>FastAPI · Pydantic · OpenAPI 3.1</div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 lg:flex">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 border-r border-slate-200 bg-white lg:block">
        <div className="sticky top-0 h-screen overflow-y-auto">{sidebarContent}</div>
      </aside>

      {/* Mobile Sidebar Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative z-50 w-64 border-r border-slate-200 bg-white">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 flex items-center justify-between gap-8 border-b border-slate-200 bg-white px-6 py-3.5">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="rounded-md p-1.5 text-slate-600 hover:bg-slate-100 lg:hidden"
              aria-label="Open navigation"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="flex items-center gap-2 text-sm">
              <span className="font-medium text-slate-500 whitespace-nowrap">BookStore API</span>
              <span className="text-slate-300">/</span>
              <span className="font-semibold text-slate-900 truncate">
                {TAB_LABELS[activeTab]}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-1.5 rounded-md bg-teal-700 px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-teal-800 whitespace-nowrap shrink-0"
          >
            <Plus className="h-3.5 w-3.5" />
            New Book
          </button>
        </header>

        {/* Main Workspace */}
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
          {activeTab === 'docs' && (
            <SwaggerDocsView
              books={books}
              focusedEndpoint={focusedEndpoint}
              focusedBookId={focusedBookId}
              onCatalogMutated={fetchBooks}
            />
          )}

          {activeTab === 'catalog' && (
            <BookCatalogView
              books={books}
              loading={loadingBooks}
              error={booksError}
              onRetry={fetchBooks}
              onAddBook={openCreateModal}
              onEditBook={openEditModal}
              onDeleted={fetchBooks}
              onInspectInSwagger={(ep, id) => handleJumpToEndpoint(ep, id)}
            />
          )}

          {activeTab === 'schemas' && <SchemasView />}

          {activeTab === 'source' && <FastApiSourceView />}
        </main>
      </div>

      <BookFormModal
        isOpen={modalOpen}
        mode={modalMode}
        initialBook={editingBook}
        onClose={() => setModalOpen(false)}
        onSaved={() => fetchBooks()}
      />
    </div>
  );
}
