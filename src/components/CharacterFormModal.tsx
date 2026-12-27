import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { Character, CharacterCategory } from '../types';
import { CHARACTER_CATEGORY_OPTIONS, parseCommaList } from '../utils/storyMeta';

interface CharacterFormModalProps {
  isOpen: boolean;
  editingCharacter: Character | null;
  onClose: () => void;
  onSubmit: (input: {
    name: string;
    aliases: string[];
    category: CharacterCategory;
    traits: string[];
    backstory: string;
  }) => void;
}

export function CharacterFormModal({
  isOpen,
  editingCharacter,
  onClose,
  onSubmit,
}: CharacterFormModalProps) {
  const [name, setName] = useState('');
  const [aliasesRaw, setAliasesRaw] = useState('');
  const [category, setCategory] = useState<CharacterCategory>('protagonist');
  const [traitsRaw, setTraitsRaw] = useState('');
  const [backstory, setBackstory] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    if (editingCharacter) {
      setName(editingCharacter.name);
      setAliasesRaw(editingCharacter.aliases.join(', '));
      setCategory(editingCharacter.category);
      setTraitsRaw(editingCharacter.traits.join(', '));
      setBackstory(editingCharacter.backstory);
    } else {
      setName('');
      setAliasesRaw('');
      setCategory('protagonist');
      setTraitsRaw('');
      setBackstory('');
    }
    setError('');
  }, [isOpen, editingCharacter]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const trimmedName = name.trim();
    if (!trimmedName) {
      setError('Nama lengkap tokoh wajib diisi.');
      return;
    }
    onSubmit({
      name: trimmedName,
      aliases: parseCommaList(aliasesRaw),
      category,
      traits: parseCommaList(traitsRaw),
      backstory: backstory.trim(),
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-[2px]"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={editingCharacter ? 'Ubah profil tokoh' : 'Tambah profil tokoh'}
        className="animate-modal-in flex max-h-[90vh] w-full max-w-xl flex-col overflow-hidden border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-primary)]"
      >
        <div className="flex items-start justify-between gap-4 border-b border-[var(--border-hairline)] px-6 py-4">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[var(--accent)]">
              Arsip Tokoh
            </p>
            <h3 className="mt-1 font-serif text-2xl font-bold leading-tight">
              {editingCharacter ? 'Ubah Profil Tokoh' : 'Tambah Tokoh Baru'}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup formulir tokoh"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-sm border border-[var(--border-hairline)] text-[var(--text-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="min-h-0 flex-1 overflow-y-auto px-6 py-5">
          <div className="space-y-4">
            <div>
              <label
                htmlFor="char-name-input"
                className="block text-xs font-medium text-[var(--text-secondary)]"
              >
                Nama Lengkap
              </label>
              <input
                id="char-name-input"
                type="text"
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  if (error) setError('');
                }}
                placeholder="Misal: Andi Pratama"
                autoFocus
                className="mt-2 h-10 w-full border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none"
              />
              {error ? (
                <p className="mt-1.5 text-xs text-[var(--danger)]">{error}</p>
              ) : null}
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="char-category-select"
                  className="block text-xs font-medium text-[var(--text-secondary)]"
                >
                  Kategori Tokoh
                </label>
                <select
                  id="char-category-select"
                  value={category}
                  onChange={(e) => setCategory(e.target.value as CharacterCategory)}
                  className="mt-2 h-10 w-full border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 text-sm text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
                >
                  {CHARACTER_CATEGORY_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="char-aliases-input"
                  className="block text-xs font-medium text-[var(--text-secondary)]"
                >
                  Alias / Nama Panggilan
                </label>
                <input
                  id="char-aliases-input"
                  type="text"
                  value={aliasesRaw}
                  onChange={(e) => setAliasesRaw(e.target.value)}
                  placeholder="Andi, Mas Andi"
                  className="mt-2 h-10 w-full border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none"
                />
                <p className="mt-1 text-[11px] text-[var(--text-muted)]">
                  Pisahkan dengan koma.
                </p>
              </div>
            </div>

            <div>
              <label
                htmlFor="char-traits-input"
                className="block text-xs font-medium text-[var(--text-secondary)]"
              >
                Watak / Kepribadian
              </label>
              <input
                id="char-traits-input"
                type="text"
                value={traitsRaw}
                onChange={(e) => setTraitsRaw(e.target.value)}
                placeholder="Tenang, perfeksionis, keras kepala"
                className="mt-2 h-10 w-full border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none"
              />
              <p className="mt-1 text-[11px] text-[var(--text-muted)]">
                Pisahkan beberapa sifat dengan koma.
              </p>
            </div>

            <div>
              <label
                htmlFor="char-backstory-input"
                className="block text-xs font-medium text-[var(--text-secondary)]"
              >
                Latar Belakang (Backstory)
              </label>
              <textarea
                id="char-backstory-input"
                rows={4}
                value={backstory}
                onChange={(e) => setBackstory(e.target.value)}
                placeholder="Riwayat hidup, motivasi utama, konflik masa lalu, atau asal-usul tokoh..."
                className="mt-2 w-full resize-y border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-sm leading-relaxed text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none"
              />
            </div>
          </div>

          <div className="mt-6 flex items-center justify-end gap-3 border-t border-[var(--border-hairline)] pt-4">
            <button
              type="button"
              onClick={onClose}
              className="inline-flex h-10 items-center rounded-sm border border-[var(--border-hairline)] px-4 text-xs font-medium text-[var(--text-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text-primary)] whitespace-nowrap"
            >
              Batal
            </button>
            <button
              type="submit"
              className="inline-flex h-10 items-center rounded-sm bg-[var(--btn-primary-bg)] px-5 text-xs font-semibold text-[var(--btn-primary-fg)] transition-colors hover:bg-[var(--btn-primary-hover)] whitespace-nowrap"
            >
              {editingCharacter ? 'Simpan Perubahan' : 'Simpan Tokoh'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
