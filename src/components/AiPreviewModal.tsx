import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  MapPin,
  Plus,
  Sparkles,
  Trash2,
  User,
  X,
} from 'lucide-react';
import {
  AiExtractionResult,
  AiRelationChange,
  Character,
  Location,
} from '../types';

interface AiPreviewModalProps {
  isOpen: boolean;
  chapterTitle: string;
  initialResult: AiExtractionResult | null;
  existingCharacters: Character[];
  existingLocations: Location[];
  onClose: () => void;
  onConfirm: (result: AiExtractionResult) => void;
}

function normalizeName(value: string): string {
  return value.trim().toLowerCase().replace(/\s+/g, ' ');
}

export function AiPreviewModal({
  isOpen,
  chapterTitle,
  initialResult,
  existingCharacters,
  existingLocations,
  onClose,
  onConfirm,
}: AiPreviewModalProps) {
  const [sinopsis, setSinopsis] = useState('');
  const [tokoh, setTokoh] = useState<string[]>([]);
  const [lokasi, setLokasi] = useState<string[]>([]);
  const [relasi, setRelasi] = useState<AiRelationChange[]>([]);

  const [newTokoh, setNewTokoh] = useState('');
  const [newLokasi, setNewLokasi] = useState('');

  useEffect(() => {
    if (isOpen && initialResult) {
      setSinopsis(initialResult.sinopsis);
      setTokoh([...initialResult.tokoh]);
      setLokasi([...initialResult.lokasi]);
      setRelasi(initialResult.perubahan_relasi.map((item) => ({ ...item })));
      setNewTokoh('');
      setNewLokasi('');
    }
  }, [isOpen, initialResult]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen || !initialResult) return null;

  const isExistingCharacter = (name: string): boolean => {
    const needle = normalizeName(name);
    if (!needle) return false;
    return existingCharacters.some(
      (c) =>
        normalizeName(c.name) === needle ||
        c.aliases.some((alias) => normalizeName(alias) === needle)
    );
  };

  const isExistingLocation = (name: string): boolean => {
    const needle = normalizeName(name);
    if (!needle) return false;
    return existingLocations.some((l) => normalizeName(l.name) === needle);
  };

  const handleAddTokoh = () => {
    const clean = newTokoh.trim();
    if (!clean) return;
    const existsInList = tokoh.some(
      (item) => normalizeName(item) === normalizeName(clean)
    );
    if (!existsInList) {
      setTokoh((prev) => [...prev, clean]);
    }
    setNewTokoh('');
  };

  const handleAddLokasi = () => {
    const clean = newLokasi.trim();
    if (!clean) return;
    const existsInList = lokasi.some(
      (item) => normalizeName(item) === normalizeName(clean)
    );
    if (!existsInList) {
      setLokasi((prev) => [...prev, clean]);
    }
    setNewLokasi('');
  };

  const handleAddRelasi = () => {
    setRelasi((prev) => [
      ...prev,
      { tokoh1: '', tokoh2: '', status: '', catatan: '' },
    ]);
  };

  const handleUpdateRelasi = (
    index: number,
    patch: Partial<AiRelationChange>
  ) => {
    setRelasi((prev) =>
      prev.map((item, idx) => (idx === index ? { ...item, ...patch } : item))
    );
  };

  const handleRemoveRelasi = (index: number) => {
    setRelasi((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const cleanedTokoh = tokoh.map((t) => t.trim()).filter(Boolean);
    const cleanedLokasi = lokasi.map((l) => l.trim()).filter(Boolean);
    const cleanedRelasi = relasi
      .map((r) => ({
        tokoh1: r.tokoh1.trim(),
        tokoh2: r.tokoh2.trim(),
        status: r.status.trim() || 'Perubahan Relasi',
        catatan: r.catatan.trim(),
      }))
      .filter((r) => r.tokoh1 && r.tokoh2 && normalizeName(r.tokoh1) !== normalizeName(r.tokoh2));

    onConfirm({
      sinopsis: sinopsis.trim(),
      tokoh: cleanedTokoh,
      lokasi: cleanedLokasi,
      perubahan_relasi: cleanedRelasi,
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="ai-preview-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="animate-modal-in flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-primary)]">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-[var(--border-hairline)] px-6 py-5">
          <div className="min-w-0">
            <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.18em] text-[var(--accent)]">
              <Sparkles className="h-3.5 w-3.5" />
              <span>Ekstraksi Bab · {chapterTitle || 'Tanpa Judul'}</span>
            </p>
            <h2
              id="ai-preview-title"
              className="mt-1.5 font-serif text-2xl font-bold leading-tight tracking-tight text-[var(--text-primary)] sm:text-3xl"
            >
              Preview & Konfirmasi Hasil AI
            </h2>
            <p className="mt-1 text-xs text-[var(--text-muted)]">
              Periksa dan sunting metadata sebelum diterapkan ke database proyek. Entitas bertanda Baru akan otomatis ditambahkan.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup dialog preview"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-[var(--border-hairline)] text-[var(--text-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Scrollable Body */}
        <form
          onSubmit={handleSubmit}
          className="flex min-h-0 flex-1 flex-col overflow-hidden"
        >
          <div className="min-h-0 flex-1 space-y-6 overflow-y-auto px-6 py-5">
            {/* Sinopsis */}
            <div>
              <label
                htmlFor="ai-preview-sinopsis"
                className="block text-xs font-medium text-[var(--text-secondary)]"
              >
                Sinopsis Bab
              </label>
              <textarea
                id="ai-preview-sinopsis"
                rows={4}
                value={sinopsis}
                onChange={(e) => setSinopsis(e.target.value)}
                placeholder="Ringkasan 2-3 kalimat kejadian utama bab ini..."
                className="mt-2 w-full resize-y rounded-md border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-sm leading-relaxed text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none"
              />
            </div>

            {/* Tokoh */}
            <div className="border-t border-[var(--border-hairline)] pt-5">
              <div className="flex items-center gap-2 text-xs font-medium text-[var(--text-secondary)]">
                <User className="h-3.5 w-3.5 text-[var(--accent)]" />
                <span>Tokoh Terdeteksi ({tokoh.length})</span>
              </div>
              {tokoh.length > 0 ? (
                <div className="mt-3 flex flex-wrap gap-2">
                  {tokoh.map((name, idx) => {
                    const isKnown = isExistingCharacter(name);
                    return (
                      <span
                        key={`${name}-${idx}`}
                        className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-2.5 py-1 text-xs text-[var(--text-primary)]"
                      >
                        <span>{name}</span>
                        <span
                          className={`font-mono text-[10px] uppercase tracking-wide ${
                            isKnown
                              ? 'text-[var(--text-muted)]'
                              : 'text-[var(--accent)]'
                          }`}
                        >
                          {isKnown ? 'Ada' : 'Baru'}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            setTokoh((prev) => prev.filter((_, i) => i !== idx))
                          }
                          aria-label={`Hapus tokoh ${name}`}
                          className="ml-0.5 text-[var(--text-muted)] hover:text-[var(--danger)]"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </span>
                    );
                  })}
                </div>
              ) : (
                <p className="mt-2 text-xs text-[var(--text-muted)]">
                  Belum ada tokoh pada daftar ini.
                </p>
              )}

              <div className="mt-3 flex gap-2">
                <input
                  type="text"
                  value={newTokoh}
                  onChange={(e) => setNewTokoh(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddTokoh();
                    }
                  }}
                  placeholder="Tambah nama tokoh..."
                  className="h-9 flex-1 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={handleAddTokoh}
                  className="inline-flex h-9 items-center gap-1.5 rounded-md border border-[var(--border-hairline)] px-3 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-surface-subtle)] whitespace-nowrap shrink-0"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Tambah</span>
                </button>
              </div>
            </div>

            {/* Lokasi */}
            <div className="border-t border-[var(--border-hairline)] pt-5">
              <div className="flex items-center gap-2 text-xs font-medium text-[var(--text-secondary)]">
                <MapPin className="h-3.5 w-3.5 text-[var(--accent)]" />
                <span>Lokasi Terdeteksi ({lokasi.length})</span>
              </div>
              {lokasi.length > 0 ? (
                <div className="mt-3 flex flex-wrap gap-2">
                  {lokasi.map((locName, idx) => {
                    const isKnown = isExistingLocation(locName);
                    return (
                      <span
                        key={`${locName}-${idx}`}
                        className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-2.5 py-1 text-xs text-[var(--text-primary)]"
                      >
                        <span>{locName}</span>
                        <span
                          className={`font-mono text-[10px] uppercase tracking-wide ${
                            isKnown
                              ? 'text-[var(--text-muted)]'
                              : 'text-[var(--accent)]'
                          }`}
                        >
                          {isKnown ? 'Ada' : 'Baru'}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            setLokasi((prev) => prev.filter((_, i) => i !== idx))
                          }
                          aria-label={`Hapus lokasi ${locName}`}
                          className="ml-0.5 text-[var(--text-muted)] hover:text-[var(--danger)]"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </span>
                    );
                  })}
                </div>
              ) : (
                <p className="mt-2 text-xs text-[var(--text-muted)]">
                  Belum ada lokasi pada daftar ini.
                </p>
              )}

              <div className="mt-3 flex gap-2">
                <input
                  type="text"
                  value={newLokasi}
                  onChange={(e) => setNewLokasi(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddLokasi();
                    }
                  }}
                  placeholder="Tambah nama lokasi..."
                  className="h-9 flex-1 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={handleAddLokasi}
                  className="inline-flex h-9 items-center gap-1.5 rounded-md border border-[var(--border-hairline)] px-3 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-surface-subtle)] whitespace-nowrap shrink-0"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Tambah</span>
                </button>
              </div>
            </div>

            {/* Perubahan Relasi */}
            <div className="border-t border-[var(--border-hairline)] pt-5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-[var(--text-secondary)]">
                  Perubahan Relasi ({relasi.length})
                </span>
                <button
                  type="button"
                  onClick={handleAddRelasi}
                  className="inline-flex items-center gap-1 text-xs font-medium text-[var(--accent)] hover:underline whitespace-nowrap shrink-0"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Tambah Relasi</span>
                </button>
              </div>

              {relasi.length === 0 ? (
                <p className="mt-2.5 text-xs text-[var(--text-muted)]">
                  Tidak ada perubahan relasi yang dicatat pada bab ini.
                </p>
              ) : (
                <div className="mt-3 space-y-3">
                  {relasi.map((item, idx) => (
                    <div
                      key={idx}
                      className="rounded-md border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-3.5"
                    >
                      <div className="flex items-start gap-2">
                        <div className="grid flex-1 grid-cols-1 gap-2 sm:grid-cols-[1fr_auto_1fr] sm:items-center">
                          <input
                            type="text"
                            value={item.tokoh1}
                            onChange={(e) =>
                              handleUpdateRelasi(idx, { tokoh1: e.target.value })
                            }
                            placeholder="Tokoh 1"
                            className="h-9 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none"
                          />
                          <ArrowRight className="hidden h-3.5 w-3.5 text-[var(--text-muted)] sm:block" />
                          <input
                            type="text"
                            value={item.tokoh2}
                            onChange={(e) =>
                              handleUpdateRelasi(idx, { tokoh2: e.target.value })
                            }
                            placeholder="Tokoh 2"
                            className="h-9 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none"
                          />
                        </div>
                        <button
                          type="button"
                          onClick={() => handleRemoveRelasi(idx)}
                          aria-label="Hapus entri perubahan relasi"
                          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md text-[var(--text-muted)] hover:bg-[var(--bg-surface-subtle)] hover:text-[var(--danger)]"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-3">
                        <input
                          type="text"
                          value={item.status}
                          onChange={(e) =>
                            handleUpdateRelasi(idx, { status: e.target.value })
                          }
                          placeholder="Status (mis: Memanas, Sekutu)"
                          className="h-9 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none"
                        />
                        <input
                          type="text"
                          value={item.catatan}
                          onChange={(e) =>
                            handleUpdateRelasi(idx, { catatan: e.target.value })
                          }
                          placeholder="Catatan singkat perubahan..."
                          className="h-9 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-2.5 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none sm:col-span-2"
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Footer Actions */}
          <div className="flex flex-wrap items-center justify-end gap-3 border-t border-[var(--border-hairline)] bg-[var(--bg-surface)] px-6 py-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-md border border-[var(--border-hairline)] bg-transparent px-4 py-2.5 text-xs font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--bg-surface-subtle)] whitespace-nowrap shrink-0"
            >
              Batal
            </button>
            <button
              type="submit"
              className="rounded-md bg-[var(--btn-primary-bg)] px-5 py-2.5 text-xs font-semibold text-[var(--btn-primary-fg)] transition-colors hover:bg-[var(--btn-primary-hover)] whitespace-nowrap shrink-0"
            >
              Terapkan & Update Database
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
