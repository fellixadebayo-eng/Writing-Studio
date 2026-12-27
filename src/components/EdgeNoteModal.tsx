import React, { useEffect, useRef, useState } from 'react';
import { ArrowRight, Trash2, X } from 'lucide-react';
import { StoryEdge, StoryNode } from '../types';

interface EdgeNoteModalProps {
  edge: StoryEdge | null;
  sourceNode?: StoryNode;
  targetNode?: StoryNode;
  onClose: () => void;
  onSave: (edgeId: string, note: string) => void;
  onDelete: (edgeId: string) => void;
}

export function EdgeNoteModal({
  edge,
  sourceNode,
  targetNode,
  onClose,
  onSave,
  onDelete,
}: EdgeNoteModalProps) {
  const [note, setNote] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (edge) {
      setNote(edge.note);
      setConfirmDelete(false);
      const timer = window.setTimeout(() => inputRef.current?.focus(), 60);
      return () => window.clearTimeout(timer);
    }
  }, [edge]);

  useEffect(() => {
    if (!edge) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [edge, onClose]);

  if (!edge) return null;

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    onSave(edge.id, note.trim());
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 p-0 backdrop-blur-[2px] sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="edge-note-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="animate-sheet-up sm:animate-modal-in w-full max-w-md rounded-t-md border-t border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-primary)] sm:rounded-md sm:border">
        <div className="flex items-start justify-between gap-4 border-b border-[var(--border-hairline)] px-5 py-4">
          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[var(--accent)]">
              Jalur Cerita
            </p>
            <h2
              id="edge-note-title"
              className="mt-1 font-serif text-2xl font-bold leading-tight text-[var(--text-primary)]"
            >
              Catatan Hubungan
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup catatan hubungan"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-[var(--border-hairline)] text-[var(--text-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 px-5 py-5">
          <div className="flex items-center gap-2 border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-2.5 text-xs text-[var(--text-secondary)]">
            <span className="min-w-0 flex-1 truncate font-medium text-[var(--text-primary)]">
              {sourceNode?.title || 'Bab Asal'}
            </span>
            <ArrowRight className="h-3.5 w-3.5 shrink-0 text-[var(--accent)]" />
            <span className="min-w-0 flex-1 truncate text-right font-medium text-[var(--text-primary)]">
              {targetNode?.title || 'Bab Tujuan'}
            </span>
          </div>

          <div>
            <label
              htmlFor="edge-note-input"
              className="block text-xs font-medium text-[var(--text-secondary)]"
            >
              Edge Note / Alasan Transisi
            </label>
            <textarea
              ref={inputRef}
              id="edge-note-input"
              rows={3}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Contoh: Keputusan Raka memicu cabang investigasi di dermaga..."
              className="mt-2 w-full resize-y border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-sm leading-relaxed text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none"
            />
          </div>

          <div className="flex items-center justify-between gap-3 border-t border-[var(--border-hairline)] pt-4">
            {confirmDelete ? (
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    onDelete(edge.id);
                    onClose();
                  }}
                  className="bg-[var(--danger)] px-3 py-2 text-xs font-medium text-white whitespace-nowrap shrink-0"
                >
                  Hapus Garis
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDelete(false)}
                  className="text-xs text-[var(--text-muted)] hover:text-[var(--text-primary)] whitespace-nowrap"
                >
                  Batal
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                className="inline-flex items-center gap-1.5 text-xs text-[var(--text-muted)] transition-colors hover:text-[var(--danger)] whitespace-nowrap shrink-0"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Hapus Garis</span>
              </button>
            )}

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={onClose}
                className="rounded-md border border-[var(--border-hairline)] bg-transparent px-3.5 py-2 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-surface-subtle)] whitespace-nowrap shrink-0"
              >
                Tutup
              </button>
              <button
                type="submit"
                className="rounded-md bg-[var(--btn-primary-bg)] px-4 py-2 text-xs font-semibold text-[var(--btn-primary-fg)] hover:bg-[var(--btn-primary-hover)] whitespace-nowrap shrink-0"
              >
                Simpan
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
