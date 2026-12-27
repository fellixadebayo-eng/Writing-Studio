import React, { useState, useEffect, useRef } from 'react';
import { X } from 'lucide-react';

interface CreateProjectModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreate: (input: { title: string; genre: string; description: string }) => void;
}

const GENRE_SUGGESTIONS = [
  'Fiksi Sejarah',
  'Drama Kontemporer',
  'Misteri',
  'Fiksi Ilmiah',
  'Fantasi',
  'Nonfiksi Naratif',
];

export function CreateProjectModal({
  isOpen,
  onClose,
  onCreate,
}: CreateProjectModalProps) {
  const [title, setTitle] = useState('');
  const [genre, setGenre] = useState('');
  const [description, setDescription] = useState('');
  const [error, setError] = useState('');
  const titleInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setTitle('');
      setGenre('');
      setDescription('');
      setError('');
      const timer = window.setTimeout(() => {
        titleInputRef.current?.focus();
      }, 60);
      return () => window.clearTimeout(timer);
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const cleanTitle = title.trim();
    if (!cleanTitle) {
      setError('Judul proyek wajib diisi.');
      titleInputRef.current?.focus();
      return;
    }
    onCreate({
      title: cleanTitle,
      genre: genre.trim() || 'Umum',
      description: description.trim(),
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="create-project-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="animate-modal-in w-full max-w-lg rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-primary)]">
        <div className="flex items-start justify-between gap-4 border-b border-[var(--border-hairline)] px-6 py-5">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[var(--accent)]">
              Koleksi Baru
            </p>
            <h2
              id="create-project-title"
              className="mt-1.5 font-serif text-3xl font-bold leading-tight tracking-tight text-[var(--text-primary)]"
            >
              Buat Proyek Baru
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup dialog"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-[var(--border-hairline)] text-[var(--text-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5 px-6 py-6">
          <div>
            <label
              htmlFor="project-title"
              className="block text-xs font-medium text-[var(--text-secondary)]"
            >
              Judul Proyek
            </label>
            <input
              ref={titleInputRef}
              id="project-title"
              type="text"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (error) setError('');
              }}
              placeholder="Contoh: Catatan dari Kota Lama"
              className="mt-2 w-full rounded-md border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none"
            />
            {error ? (
              <p className="mt-1.5 text-xs text-[var(--danger)]">{error}</p>
            ) : null}
          </div>

          <div>
            <label
              htmlFor="project-genre"
              className="block text-xs font-medium text-[var(--text-secondary)]"
            >
              Genre
            </label>
            <input
              id="project-genre"
              type="text"
              value={genre}
              onChange={(e) => setGenre(e.target.value)}
              placeholder="Contoh: Fiksi Sejarah, Misteri, Drama"
              className="mt-2 w-full rounded-md border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none"
            />
            <div className="mt-2.5 flex flex-wrap gap-x-3 gap-y-1.5">
              {GENRE_SUGGESTIONS.map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => setGenre(item)}
                  className="text-xs text-[var(--text-muted)] underline decoration-[var(--border-strong)] underline-offset-4 transition-colors hover:text-[var(--accent)] hover:decoration-[var(--accent)] whitespace-nowrap"
                >
                  {item}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label
              htmlFor="project-description"
              className="block text-xs font-medium text-[var(--text-secondary)]"
            >
              Deskripsi Singkat
            </label>
            <textarea
              id="project-description"
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Premis utama, latar waktu, atau arah naskah..."
              className="mt-2 w-full resize-y rounded-md border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-sm leading-relaxed text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none"
            />
          </div>

          <div className="flex items-center justify-end gap-3 border-t border-[var(--border-hairline)] pt-5">
            <button
              type="button"
              onClick={onClose}
              className="rounded-md border border-[var(--border-hairline)] bg-transparent px-4 py-2.5 text-xs font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--bg-surface-subtle)] whitespace-nowrap shrink-0"
            >
              Batal
            </button>
            <button
              type="submit"
              className="rounded-md bg-[var(--btn-primary-bg)] px-5 py-2.5 text-xs font-semibold text-[var(--btn-primary-fg)] transition-colors hover:bg-[var(--btn-primary-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--bg-surface)] whitespace-nowrap shrink-0"
            >
              Simpan & Buka Ruang Kerja
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
