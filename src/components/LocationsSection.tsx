import React, { useMemo, useState } from 'react';
import { ChevronRight, MapPin, Pencil, Plus, Trash2, X } from 'lucide-react';
import { Location, StoryNode } from '../types';
import { sortNodesByOrder } from '../utils/storage';

interface LocationsSectionProps {
  locations: Location[];
  nodes: StoryNode[];
  onAddLocation: (input: {
    name: string;
    region?: string;
    description?: string;
    significance?: string;
  }) => Location | null;
  onUpdateLocation: (
    locationId: string,
    patch: Partial<
      Pick<Location, 'name' | 'region' | 'description' | 'significance'>
    >
  ) => void;
  onDeleteLocation: (locationId: string) => void;
  onOpenNodeDetail: (nodeId: string) => void;
}

export function LocationsSection({
  locations,
  nodes,
  onAddLocation,
  onUpdateLocation,
  onDeleteLocation,
  onOpenNodeDetail,
}: LocationsSectionProps) {
  const [formOpen, setFormOpen] = useState(false);
  const [editingLocation, setEditingLocation] = useState<Location | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const [name, setName] = useState('');
  const [region, setRegion] = useState('');
  const [description, setDescription] = useState('');
  const [significance, setSignificance] = useState('');
  const [error, setError] = useState('');

  const orderedNodes = useMemo(() => sortNodesByOrder(nodes), [nodes]);

  const nodesByLocation = useMemo(() => {
    const map = new Map<string, StoryNode[]>();
    for (const loc of locations) {
      map.set(
        loc.id,
        orderedNodes.filter((n) => n.locationIds.includes(loc.id))
      );
    }
    return map;
  }, [locations, orderedNodes]);

  const openCreateForm = () => {
    setEditingLocation(null);
    setName('');
    setRegion('');
    setDescription('');
    setSignificance('');
    setError('');
    setFormOpen(true);
  };

  const openEditForm = (loc: Location) => {
    setEditingLocation(loc);
    setName(loc.name);
    setRegion(loc.region ?? '');
    setDescription(loc.description ?? '');
    setSignificance(loc.significance ?? '');
    setError('');
    setFormOpen(true);
  };

  const closeForm = () => {
    setFormOpen(false);
    setEditingLocation(null);
    setError('');
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setError('Nama lokasi wajib diisi.');
      return;
    }
    if (editingLocation) {
      onUpdateLocation(editingLocation.id, {
        name: trimmed,
        region: region.trim(),
        description: description.trim(),
        significance: significance.trim(),
      });
    } else {
      onAddLocation({
        name: trimmed,
        region: region.trim(),
        description: description.trim(),
        significance: significance.trim(),
      });
    }
    closeForm();
  };

  return (
    <div className="space-y-8">
      {/* Header Row */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--border-hairline)] pb-5">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[var(--accent)]">
            Indeks Latar
          </p>
          <h2 className="mt-1.5 font-serif text-3xl font-bold tracking-tight text-[var(--text-primary)]">
            Indeks Lokasi
          </h2>
          <p className="mt-1.5 max-w-2xl text-sm text-[var(--text-muted)]">
            Daftar seluruh lokasi cerita beserta rekaman bab yang pernah berlangsung di setiap tempat.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreateForm}
          className="inline-flex h-10 items-center gap-2 rounded-sm bg-[var(--btn-primary-bg)] px-4 text-xs font-semibold text-[var(--btn-primary-fg)] transition-colors hover:bg-[var(--btn-primary-hover)] whitespace-nowrap shrink-0"
        >
          <Plus className="h-3.5 w-3.5" />
          <span>Tambah Lokasi</span>
        </button>
      </div>

      {/* Inline Create/Edit Form */}
      {formOpen ? (
        <form
          onSubmit={handleSubmit}
          className="border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 md:p-6"
        >
          <div className="flex items-start justify-between gap-3 border-b border-[var(--border-hairline)] pb-4">
            <h3 className="font-serif text-xl font-bold text-[var(--text-primary)]">
              {editingLocation ? 'Ubah Lokasi' : 'Lokasi Baru'}
            </h3>
            <button
              type="button"
              onClick={closeForm}
              aria-label="Tutup formulir lokasi"
              className="flex h-8 w-8 items-center justify-center rounded-sm border border-[var(--border-hairline)] text-[var(--text-muted)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <label
                htmlFor="loc-name-input"
                className="block text-xs font-medium text-[var(--text-secondary)]"
              >
                Nama Lokasi
              </label>
              <input
                id="loc-name-input"
                type="text"
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  if (error) setError('');
                }}
                placeholder="Misal: Perpustakaan Lama"
                autoFocus
                className="mt-2 h-10 w-full border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none"
              />
              {error ? (
                <p className="mt-1.5 text-xs text-[var(--danger)]">{error}</p>
              ) : null}
            </div>

            <div>
              <label
                htmlFor="loc-region-input"
                className="block text-xs font-medium text-[var(--text-secondary)]"
              >
                Wilayah / Kawasan (Opsional)
              </label>
              <input
                id="loc-region-input"
                type="text"
                value={region}
                onChange={(e) => setRegion(e.target.value)}
                placeholder="Misal: Kota Tua, Jakarta"
                className="mt-2 h-10 w-full border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none"
              />
            </div>

            <div className="md:col-span-2">
              <label
                htmlFor="loc-desc-input"
                className="block text-xs font-medium text-[var(--text-secondary)]"
              >
                Deskripsi Lokasi
              </label>
              <textarea
                id="loc-desc-input"
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Suasana, detail arsitektur, atau ciri khas tempat ini..."
                className="mt-2 w-full resize-y border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-sm leading-relaxed text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none"
              />
            </div>

            <div className="md:col-span-2">
              <label
                htmlFor="loc-sig-input"
                className="block text-xs font-medium text-[var(--text-secondary)]"
              >
                Catatan Penting / Makna Cerita (Opsional)
              </label>
              <input
                id="loc-sig-input"
                type="text"
                value={significance}
                onChange={(e) => setSignificance(e.target.value)}
                placeholder="Misal: Tempat pertemuan rahasia pertama"
                className="mt-2 h-10 w-full border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none"
              />
            </div>
          </div>

          <div className="mt-5 flex items-center justify-end gap-3 border-t border-[var(--border-hairline)] pt-4">
            <button
              type="button"
              onClick={closeForm}
              className="inline-flex h-9 items-center rounded-sm border border-[var(--border-hairline)] px-4 text-xs font-medium text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
            >
              Batal
            </button>
            <button
              type="submit"
              className="inline-flex h-9 items-center rounded-sm bg-[var(--btn-primary-bg)] px-5 text-xs font-semibold text-[var(--btn-primary-fg)] hover:bg-[var(--btn-primary-hover)]"
            >
              {editingLocation ? 'Simpan Perubahan' : 'Simpan Lokasi'}
            </button>
          </div>
        </form>
      ) : null}

      {/* Location Cards List */}
      {locations.length === 0 ? (
        <div className="border border-dashed border-[var(--border-hairline)] bg-[var(--bg-surface)] px-6 py-14 text-center">
          <MapPin className="mx-auto h-6 w-6 text-[var(--text-muted)]" />
          <h3 className="mt-4 font-serif text-2xl font-bold text-[var(--text-primary)]">
            Belum Ada Lokasi Tercatat
          </h3>
          <p className="mx-auto mt-2 max-w-md text-sm text-[var(--text-muted)]">
            Tambahkan lokasi di sini atau langsung saat men-tag bab di panel detail pada kanvas.
          </p>
          <button
            type="button"
            onClick={openCreateForm}
            className="mt-6 inline-flex h-10 items-center gap-2 rounded-sm bg-[var(--btn-primary-bg)] px-5 text-xs font-semibold text-[var(--btn-primary-fg)] hover:bg-[var(--btn-primary-hover)]"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Tambah Lokasi Pertama</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          {locations.map((loc) => {
            const linkedNodes = nodesByLocation.get(loc.id) ?? [];
            const isDeleting = confirmDeleteId === loc.id;
            return (
              <article
                key={loc.id}
                className="flex flex-col border border-[var(--border-hairline)] bg-[var(--bg-surface)]"
              >
                <div className="border-b border-[var(--border-hairline)] p-5 md:p-6">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[var(--text-muted)]">
                        {loc.region ? (
                          <>
                            <span>{loc.region}</span>
                            <span aria-hidden="true">·</span>
                          </>
                        ) : null}
                        <span className="font-mono tabular-nums">
                          {linkedNodes.length} bab
                        </span>
                      </div>
                      <h3 className="mt-1.5 font-serif text-2xl font-bold leading-snug text-[var(--text-primary)]">
                        {loc.name}
                      </h3>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => openEditForm(loc)}
                        aria-label={`Ubah lokasi ${loc.name}`}
                        className="flex h-8 w-8 items-center justify-center rounded-sm border border-[var(--border-hairline)] text-[var(--text-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      {isDeleting ? (
                        <div className="flex items-center gap-1.5 pl-1">
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="text-[11px] text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                          >
                            Batal
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              onDeleteLocation(loc.id);
                              setConfirmDeleteId(null);
                            }}
                            className="bg-[var(--danger)] px-2.5 py-1 text-[11px] font-medium text-white"
                          >
                            Hapus
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(loc.id)}
                          aria-label={`Hapus lokasi ${loc.name}`}
                          className="flex h-8 w-8 items-center justify-center rounded-sm border border-[var(--border-hairline)] text-[var(--text-muted)] transition-colors hover:border-[var(--danger)] hover:text-[var(--danger)]"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  {loc.description ? (
                    <p className="mt-3 text-sm leading-relaxed text-[var(--text-secondary)]">
                      {loc.description}
                    </p>
                  ) : null}

                  {loc.significance ? (
                    <p className="mt-2 text-xs text-[var(--text-muted)]">
                      Makna: {loc.significance}
                    </p>
                  ) : null}
                </div>

                {/* Automatic Chapter Occurrence Index */}
                <div className="flex-1 bg-[var(--bg-canvas)] px-5 py-4 md:px-6">
                  <p className="text-[11px] font-medium text-[var(--text-muted)]">
                    Kejadian di Lokasi Ini ({linkedNodes.length})
                  </p>
                  {linkedNodes.length === 0 ? (
                    <p className="mt-2 text-xs text-[var(--text-muted)]">
                      Belum ada bab yang men-tag lokasi ini.
                    </p>
                  ) : (
                    <div className="mt-2.5 divide-y divide-[var(--border-hairline)]">
                      {linkedNodes.map((node) => (
                        <button
                          key={node.id}
                          type="button"
                          onClick={() => onOpenNodeDetail(node.id)}
                          className="group flex w-full items-start justify-between gap-3 py-3 text-left transition-colors hover:text-[var(--accent)]"
                        >
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2 text-xs">
                              <span className="font-mono tabular-nums text-[var(--accent)]">
                                {String(node.orderIndex).padStart(2, '0')}
                              </span>
                              {node.timelineLabel ? (
                                <>
                                  <span aria-hidden="true" className="text-[var(--text-muted)]">
                                    ·
                                  </span>
                                  <span className="text-[var(--text-muted)]">
                                    {node.timelineLabel}
                                  </span>
                                </>
                              ) : null}
                            </div>
                            <p className="mt-0.5 font-serif text-base font-semibold text-[var(--text-primary)] group-hover:text-[var(--accent)]">
                              {node.title || 'Bab Tanpa Judul'}
                            </p>
                            {node.synopsis ? (
                              <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-[var(--text-muted)]">
                                {node.synopsis}
                              </p>
                            ) : null}
                          </div>
                          <ChevronRight className="mt-1 h-4 w-4 shrink-0 text-[var(--text-muted)] group-hover:text-[var(--accent)]" />
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
