import React, { useMemo, useState } from 'react';
import { ChevronRight, Pencil, Plus, Search, Trash2, Users } from 'lucide-react';
import { Character, CharacterCategory, Location, Project, StoryNode } from '../types';
import { sortNodesByOrder } from '../utils/storage';
import {
  CHARACTER_CATEGORY_LABEL,
  CHARACTER_CATEGORY_OPTIONS,
} from '../utils/storyMeta';
import { CharacterFormModal } from './CharacterFormModal';
import { LocationsSection } from './LocationsSection';

interface CharactersTabProps {
  project: Project;
  onAddCharacter: (input: {
    name: string;
    aliases: string[];
    category: CharacterCategory;
    traits: string[];
    backstory: string;
  }) => void;
  onUpdateCharacter: (
    characterId: string,
    patch: Partial<
      Pick<Character, 'name' | 'aliases' | 'category' | 'traits' | 'backstory'>
    >
  ) => void;
  onDeleteCharacter: (characterId: string) => void;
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

type SubView = 'characters' | 'locations';

export function CharactersTab({
  project,
  onAddCharacter,
  onUpdateCharacter,
  onDeleteCharacter,
  onAddLocation,
  onUpdateLocation,
  onDeleteLocation,
  onOpenNodeDetail,
}: CharactersTabProps) {
  const [subView, setSubView] = useState<SubView>('characters');
  const [query, setQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<CharacterCategory | 'all'>('all');
  const [formOpen, setFormOpen] = useState(false);
  const [editingCharacter, setEditingCharacter] = useState<Character | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const orderedNodes = useMemo(
    () => sortNodesByOrder(project.nodes),
    [project.nodes]
  );

  const appearancesByCharacter = useMemo(() => {
    const map = new Map<string, StoryNode[]>();
    for (const char of project.characters) {
      map.set(
        char.id,
        orderedNodes.filter((n) => n.characterIds.includes(char.id))
      );
    }
    return map;
  }, [project.characters, orderedNodes]);

  const filteredCharacters = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    return project.characters.filter((char) => {
      if (categoryFilter !== 'all' && char.category !== categoryFilter) {
        return false;
      }
      if (!normalizedQuery) return true;
      const inName = char.name.toLowerCase().includes(normalizedQuery);
      const inAliases = char.aliases.some((alias) =>
        alias.toLowerCase().includes(normalizedQuery)
      );
      const inTraits = char.traits.some((trait) =>
        trait.toLowerCase().includes(normalizedQuery)
      );
      return inName || inAliases || inTraits;
    });
  }, [project.characters, query, categoryFilter]);

  const handleOpenCreate = () => {
    setEditingCharacter(null);
    setFormOpen(true);
  };

  const handleOpenEdit = (char: Character) => {
    setEditingCharacter(char);
    setFormOpen(true);
  };

  const handleSubmitForm = (input: {
    name: string;
    aliases: string[];
    category: CharacterCategory;
    traits: string[];
    backstory: string;
  }) => {
    if (editingCharacter) {
      onUpdateCharacter(editingCharacter.id, input);
    } else {
      onAddCharacter(input);
    }
  };

  return (
    <div className="w-full px-4 py-8 md:px-10 md:py-12 lg:px-14">
      <div className="mx-auto max-w-6xl space-y-8 pb-16">
        {/* Sub-view Toggle */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div
            role="group"
            aria-label="Bagian database tokoh dan lokasi"
            className="inline-flex rounded-sm border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-0.5"
          >
            <button
              type="button"
              onClick={() => setSubView('characters')}
              className={`inline-flex h-9 items-center gap-2 px-4 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                subView === 'characters'
                  ? 'bg-[var(--bg-surface-subtle)] text-[var(--text-primary)]'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-secondary)]'
              }`}
            >
              <span>Daftar Tokoh</span>
              <span className="font-mono text-[11px] tabular-nums text-[var(--text-muted)]">
                {project.characters.length}
              </span>
            </button>
            <button
              type="button"
              onClick={() => setSubView('locations')}
              className={`inline-flex h-9 items-center gap-2 px-4 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                subView === 'locations'
                  ? 'bg-[var(--bg-surface-subtle)] text-[var(--text-primary)]'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-secondary)]'
              }`}
            >
              <span>Indeks Lokasi</span>
              <span className="font-mono text-[11px] tabular-nums text-[var(--text-muted)]">
                {project.locations.length}
              </span>
            </button>
          </div>
        </div>

        {subView === 'locations' ? (
          <LocationsSection
            locations={project.locations}
            nodes={project.nodes}
            onAddLocation={onAddLocation}
            onUpdateLocation={onUpdateLocation}
            onDeleteLocation={onDeleteLocation}
            onOpenNodeDetail={onOpenNodeDetail}
          />
        ) : (
          <div className="space-y-8">
            {/* Characters Header */}
            <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--border-hairline)] pb-5">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[var(--accent)]">
                  Ensiklopedia Karakter
                </p>
                <h2 className="mt-1.5 font-serif text-3xl font-bold tracking-tight text-[var(--text-primary)]">
                  Database Tokoh
                </h2>
                <p className="mt-1.5 max-w-2xl text-sm text-[var(--text-muted)]">
                  Kelola profil, alias, watak, dan latar belakang tokoh. Jejak kemunculan diperbarui otomatis dari bab yang men-tag tokoh tersebut.
                </p>
              </div>
              <button
                type="button"
                onClick={handleOpenCreate}
                className="inline-flex h-10 items-center gap-2 rounded-sm bg-[var(--btn-primary-bg)] px-4 text-xs font-semibold text-[var(--btn-primary-fg)] transition-colors hover:bg-[var(--btn-primary-hover)] whitespace-nowrap shrink-0"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Tambah Tokoh</span>
              </button>
            </div>

            {/* Search & Category Filter */}
            {project.characters.length > 0 ? (
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                <div className="relative flex-1 sm:max-w-sm">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
                  <input
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Cari nama, alias, atau watak..."
                    aria-label="Cari tokoh"
                    className="h-10 w-full border border-[var(--border-hairline)] bg-[var(--bg-surface)] pl-9 pr-3 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none"
                  />
                </div>
                <select
                  value={categoryFilter}
                  onChange={(e) =>
                    setCategoryFilter(e.target.value as CharacterCategory | 'all')
                  }
                  aria-label="Filter kategori tokoh"
                  className="h-10 border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 text-xs text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none sm:w-52"
                >
                  <option value="all">Semua Kategori</option>
                  {CHARACTER_CATEGORY_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
            ) : null}

            {/* Empty State or Cards */}
            {project.characters.length === 0 ? (
              <div className="border border-dashed border-[var(--border-hairline)] bg-[var(--bg-surface)] px-6 py-14 text-center">
                <Users className="mx-auto h-6 w-6 text-[var(--text-muted)]" />
                <h3 className="mt-4 font-serif text-2xl font-bold text-[var(--text-primary)]">
                  Belum Ada Profil Tokoh
                </h3>
                <p className="mx-auto mt-2 max-w-md text-sm text-[var(--text-muted)]">
                  Mulai tambahkan tokoh utama, antagonis, atau figuran agar dapat di-tag langsung di setiap bab dan dipetakan hubungannya.
                </p>
                <button
                  type="button"
                  onClick={handleOpenCreate}
                  className="mt-6 inline-flex h-10 items-center gap-2 rounded-sm bg-[var(--btn-primary-bg)] px-5 text-xs font-semibold text-[var(--btn-primary-fg)] hover:bg-[var(--btn-primary-hover)]"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Tambah Tokoh Pertama</span>
                </button>
              </div>
            ) : filteredCharacters.length === 0 ? (
              <div className="border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-6 py-12 text-center">
                <p className="text-sm text-[var(--text-muted)]">
                  Tidak ada tokoh yang cocok dengan pencarian atau filter saat ini.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                {filteredCharacters.map((char) => {
                  const appearances = appearancesByCharacter.get(char.id) ?? [];
                  const isDeleting = confirmDeleteId === char.id;
                  return (
                    <article
                      key={char.id}
                      className="flex flex-col border border-[var(--border-hairline)] bg-[var(--bg-surface)]"
                    >
                      <div className="border-b border-[var(--border-hairline)] p-5 md:p-6">
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[var(--text-muted)]">
                              <span className="font-medium text-[var(--accent)]">
                                {CHARACTER_CATEGORY_LABEL[char.category]}
                              </span>
                              <span aria-hidden="true">·</span>
                              <span className="font-mono tabular-nums">
                                {appearances.length} kemunculan
                              </span>
                            </div>
                            <h3 className="mt-1.5 font-serif text-2xl font-bold leading-snug text-[var(--text-primary)]">
                              {char.name}
                            </h3>
                            {char.aliases.length > 0 ? (
                              <p className="mt-1 text-xs text-[var(--text-muted)]">
                                Alias: {char.aliases.join(', ')}
                              </p>
                            ) : null}
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => handleOpenEdit(char)}
                              aria-label={`Ubah tokoh ${char.name}`}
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
                                    onDeleteCharacter(char.id);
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
                                onClick={() => setConfirmDeleteId(char.id)}
                                aria-label={`Hapus tokoh ${char.name}`}
                                className="flex h-8 w-8 items-center justify-center rounded-sm border border-[var(--border-hairline)] text-[var(--text-muted)] transition-colors hover:border-[var(--danger)] hover:text-[var(--danger)]"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            )}
                          </div>
                        </div>

                        {char.traits.length > 0 ? (
                          <div className="mt-4">
                            <p className="text-[11px] font-medium text-[var(--text-muted)]">
                              Watak & Kepribadian
                            </p>
                            <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
                              {char.traits.join(' · ')}
                            </p>
                          </div>
                        ) : null}

                        {char.backstory ? (
                          <div className="mt-4">
                            <p className="text-[11px] font-medium text-[var(--text-muted)]">
                              Latar Belakang
                            </p>
                            <p className="mt-1 text-sm leading-relaxed text-[var(--text-secondary)]">
                              {char.backstory}
                            </p>
                          </div>
                        ) : null}
                      </div>

                      {/* Jejak Kemunculan */}
                      <div className="flex-1 bg-[var(--bg-canvas)] px-5 py-4 md:px-6">
                        <p className="text-[11px] font-medium text-[var(--text-muted)]">
                          Jejak Kemunculan ({appearances.length})
                        </p>
                        {appearances.length === 0 ? (
                          <p className="mt-2 text-xs text-[var(--text-muted)]">
                            Belum ditandai di bab mana pun.
                          </p>
                        ) : (
                          <div className="mt-2.5 divide-y divide-[var(--border-hairline)]">
                            {appearances.map((node) => (
                              <button
                                key={node.id}
                                type="button"
                                onClick={() => onOpenNodeDetail(node.id)}
                                className="group flex w-full items-start justify-between gap-3 py-3 text-left transition-colors"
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
        )}
      </div>

      <CharacterFormModal
        isOpen={formOpen}
        editingCharacter={editingCharacter}
        onClose={() => setFormOpen(false)}
        onSubmit={handleSubmitForm}
      />
    </div>
  );
}
