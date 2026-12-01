import React, { useEffect, useState } from 'react';
import { Check, Copy, Download } from 'lucide-react';
import type { SourceFileEntry } from '../types/bookstore.ts';

export function FastApiSourceView() {
  const [files, setFiles] = useState<SourceFileEntry[]>([]);
  const [activeFile, setActiveFile] = useState<string>('main.py');
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    fetch('/api/source')
      .then((r) => r.json())
      .then((data) => {
        if (Array.isArray(data.files)) {
          setFiles(data.files);
          if (data.files.length > 0) {
            setActiveFile(data.files[0].name);
          }
        }
      })
      .finally(() => setLoading(false));
  }, []);

  const current = files.find((f) => f.name === activeFile);

  function handleCopy() {
    if (!current) return;
    navigator.clipboard.writeText(current.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  function handleDownload() {
    if (!current) return;
    const blob = new Blob([current.content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = current.name;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-4">
      <div className="rounded-lg border border-slate-200 bg-white p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">
              FastAPI + Pydantic Python 3 Package
            </h2>
            <p className="mt-0.5 text-xs text-slate-600">
              Complete runnable Python source in <code className="font-mono text-slate-800">/fastapi_bookstore</code> ready for{' '}
              <code className="font-mono text-slate-800">uvicorn main:app --reload</code> and{' '}
              <code className="font-mono text-slate-800">pytest</code>.
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleCopy}
              disabled={!current}
              className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50 whitespace-nowrap shrink-0"
            >
              {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
              {copied ? 'Copied' : 'Copy File'}
            </button>
            <button
              type="button"
              onClick={handleDownload}
              disabled={!current}
              className="inline-flex items-center gap-1.5 rounded-md bg-slate-900 px-3 py-2 text-xs font-medium text-white hover:bg-slate-800 disabled:opacity-50 whitespace-nowrap shrink-0"
            >
              <Download className="h-3.5 w-3.5" />
              Download
            </button>
          </div>
        </div>

        {/* File Tabs */}
        <div className="mt-4 flex flex-wrap items-center gap-1.5 border-b border-slate-200 pb-3">
          {files.map((file) => (
            <button
              key={file.name}
              type="button"
              onClick={() => setActiveFile(file.name)}
              className={`rounded-md px-3 py-1.5 font-mono text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                activeFile === file.name
                  ? 'bg-teal-700 text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {file.name}
            </button>
          ))}
        </div>

        {/* Code Viewer */}
        <div className="mt-4 overflow-hidden rounded-md border border-slate-200 bg-slate-900">
          {loading ? (
            <div className="p-6 text-xs text-slate-400">Loading FastAPI source files...</div>
          ) : current ? (
            <pre className="max-h-[600px] overflow-auto p-4 font-mono text-xs leading-relaxed text-slate-100">
              {current.content}
            </pre>
          ) : (
            <div className="p-6 text-xs text-slate-400">No source file selected.</div>
          )}
        </div>
      </div>
    </div>
  );
}
