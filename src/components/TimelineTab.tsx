import React, { useMemo, useState } from 'react';
import { ChevronRight, Clock, MapPin, User } from 'lucide-react';
import { Project } from '../types';
import { sortNodesByOrder } from '../utils/storage';

interface TimelineTabProps {
  project: Project;
  onOpenNodeDetail: (nodeId: string) => void;
}

export function TimelineTab({ project, onOpenNodeDetail }: TimelineTabProps) {
  const [characterFilter, setCharacterFilter] = useState<string>('all');
  const [locationFilter, setLocationFilter] = useState<string>('all');

  const charMap = useMemo(
    () => new Map(project.characters.map((c) => [c.id, c])),
    [project.characters]
  );
  const locMap = useMemo(
    () => new Map(project.locations.map((l) => [l.id, l])),
    [project.locations]
  );

  const orderedNodes = useMemo(() => {
    const sorted = sortNodesByOrder(project.nodes);
    return sorted.filter((node) => {
      if (characterFilter !== 'all' && !node.characterIds.includes(characterFilter)) {
        return false;
      }
      if (locationFilter !== 'all' && !node.locationIds.includes(locationFilter)) {
        return false;
      }
      return true;
    });
  }, [project.nodes, characterFilter, locationFilter]);

  const hasFilters = characterFilter !== 'all' || locationFilter !== 'all';

  return (
    <div className="w-full px-4 py-8 md:px-10 md:py-12 lg:px-14">
      <div className="mx-auto max-w-4xl space-y-8 pb-16">
        {/* Header */}
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--border-hairline)] pb-5">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[var(--accent)]">
              Kronologi Cerita
            </p>
            <h2 className="mt-1.5 font-serif text-3xl font-bold tracking-tight text-[var(--text-primary)]">
              Linimasa Bab
            </h2>
            <p className="mt-1.5 max-w-2xl text-sm text-[var(--text-muted)]">
              Seluruh bab diurutkan secara kronologis berdasarkan nomor urut. Ketuk item mana pun untuk membuka panel detail dan mengubah metadata.
            </p>
          </div>
          <span className="font-mono text-xs tabular-nums text-[var(--text-muted)]">
            {orderedNodes.length} dari {project.nodes.length} bab
          </span>
        </div>

        {/* Optional Quick Filters */}
        {project.characters.length > 0 || project.locations.length > 0 ? (
          <div className="flex flex-wrap items-center gap-3">
            {project.characters.length > 0 ? (
              <select
                value={characterFilter}
                onChange={(e) => setCharacterFilter(e.target.value)}
                aria-label="Filter berdasarkan tokoh"
                className="h-9 border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 text-xs text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
              >
                <option value="all">Semua Tokoh</option>
                {project.characters.map((char) => (
                  <option key={char.id} value={char.id}>
                    {char.name}
                  </option>
                ))}
              </select>
            ) : null}

            {project.locations.length > 0 ? (
              <select
                value={locationFilter}
                onChange={(e) => setLocationFilter(e.target.value)}
                aria-label="Filter berdasarkan lokasi"
                className="h-9 border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 text-xs text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
              >
                <option value="all">Semua Lokasi</option>
                {project.locations.map((loc) => (
                  <option key={loc.id} value={loc.id}>
                    {loc.name}
                  </option>
                ))}
              </select>
            ) : null}

            {hasFilters ? (
              <button
                type="button"
                onClick={() => {
                  setCharacterFilter('all');
                  setLocationFilter('all');
                }}
                className="text-xs font-medium text-[var(--accent)] hover:underline whitespace-nowrap"
              >
                Reset Filter
              </button>
            ) : null}
          </div>
        ) : null}

        {/* Vertical Timeline List */}
        {project.nodes.length === 0 ? (
          <div className="border border-dashed border-[var(--border-hairline)] bg-[var(--bg-surface)] px-6 py-14 text-center">
            <Clock className="mx-auto h-6 w-6 text-[var(--text-muted)]" />
            <h3 className="mt-4 font-serif text-2xl font-bold text-[var(--text-primary)]">
              Linimasa Masih Kosong
            </h3>
            <p className="mx-auto mt-2 max-w-md text-sm text-[var(--text-muted)]">
              Tambahkan bab terlebih dahulu di tab Kanvas untuk mulai membangun urutan waktu cerita.
            </p>
          </div>
        ) : orderedNodes.length === 0 ? (
          <div className="border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-6 py-12 text-center">
            <p className="text-sm text-[var(--text-muted)]">
              Tidak ada bab yang sesuai dengan filter tokoh atau lokasi yang dipilih.
            </p>
          </div>
        ) : (
          <ol className="relative space-y-5 before:absolute before:bottom-4 before:left-[15px] before:top-4 before:w-px before:bg-[var(--border-hairline)] md:before:left-[19px]">
            {orderedNodes.map((node) => {
              const taggedCharacters = node.characterIds
                .map((id) => charMap.get(id))
                .filter((c): c is NonNullable<typeof c> => Boolean(c));
              const taggedLocations = node.locationIds
                .map((id) => locMap.get(id))
                .filter((l): l is NonNullable<typeof l> => Boolean(l));

              return (
                <li key={node.id} className="relative pl-10 md:pl-14">
                  {/* Minimalist Numeric Index Node */}
                  <span className="absolute left-0 top-5 flex h-8 w-8 items-center justify-center border border-[var(--border-hairline)] bg-[var(--bg-canvas)] font-mono text-[11px] font-medium tabular-nums text-[var(--accent)] md:h-10 md:w-10 md:text-xs">
                    {String(node.orderIndex).padStart(2, '0')}
                  </span>

                  <button
                    type="button"
                    onClick={() => onOpenNodeDetail(node.id)}
                    className="group block w-full border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 text-left transition-colors hover:border-[var(--border-strong)] md:p-6"
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[var(--text-muted)]">
                          <span className="font-mono tabular-nums text-[var(--accent)]">
                            Urutan {node.orderIndex}
                          </span>
                          {node.timelineLabel ? (
                            <>
                              <span aria-hidden="true">·</span>
                              <span>{node.timelineLabel}</span>
                            </>
                          ) : null}
                        </div>

                        <h3 className="mt-2 font-serif text-2xl font-bold leading-snug text-[var(--text-primary)] group-hover:text-[var(--accent)]">
                          {node.title || 'Bab Tanpa Judul'}
                        </h3>

                        {node.synopsis ? (
                          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[var(--text-secondary)]">
                            {node.synopsis}
                          </p>
                        ) : (
                          <p className="mt-2 text-xs text-[var(--text-muted)]">
                            Belum ada sinopsis. Ketuk untuk melengkapi detail bab ini.
                          </p>
                        )}

                        {/* Compact Label Chips for Characters & Locations */}
                        {taggedCharacters.length > 0 || taggedLocations.length > 0 ? (
                          <div className="mt-4 flex flex-wrap gap-2">
                            {taggedCharacters.map((char) => (
                              <span
                                key={char.id}
                                className="inline-flex max-w-full items-center gap-1 rounded-sm border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-2 py-1 text-[11px] text-[var(--text-secondary)]"
                              >
                                <User className="h-3 w-3 shrink-0 text-[var(--accent)]" />
                                <span className="truncate">{char.name}</span>
                              </span>
                            ))}
                            {taggedLocations.map((loc) => (
                              <span
                                key={loc.id}
                                className="inline-flex max-w-full items-center gap-1 rounded-sm border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-2 py-1 text-[11px] text-[var(--text-secondary)]"
                              >
                                <MapPin className="h-3 w-3 shrink-0 text-[var(--text-muted)]" />
                                <span className="truncate">{loc.name}</span>
                              </span>
                            ))}
                          </div>
                        ) : null}
                      </div>

                      <ChevronRight className="mt-1 h-4 w-4 shrink-0 text-[var(--text-muted)] transition-transform group-hover:translate-x-0.5 group-hover:text-[var(--accent)]" />
                    </div>
                  </button>
                </li>
              );
            })}
          </ol>
        )}
      </div>
    </div>
  );
}
