import React, { useState } from 'react';
import { Check, MapPin, Plus, Users } from 'lucide-react';
import { Character, Location } from '../types';

interface NodeMetadataTagsProps {
  selectedCharacterIds: string[];
  selectedLocationIds: string[];
  characters: Character[];
  locations: Location[];
  onChangeCharacterIds: (nextIds: string[]) => void;
  onChangeLocationIds: (nextIds: string[]) => void;
  onAddLocation: (input: { name: string }) => Location | null;
  onOpenCharactersTab?: () => void;
}

export function NodeMetadataTags({
  selectedCharacterIds,
  selectedLocationIds,
  characters,
  locations,
  onChangeCharacterIds,
  onChangeLocationIds,
  onAddLocation,
  onOpenCharactersTab,
}: NodeMetadataTagsProps) {
  const [newLocationName, setNewLocationName] = useState('');

  const toggleCharacter = (charId: string) => {
    if (selectedCharacterIds.includes(charId)) {
      onChangeCharacterIds(selectedCharacterIds.filter((id) => id !== charId));
    } else {
      onChangeCharacterIds([...selectedCharacterIds, charId]);
    }
  };

  const toggleLocation = (locId: string) => {
    if (selectedLocationIds.includes(locId)) {
      onChangeLocationIds(selectedLocationIds.filter((id) => id !== locId));
    } else {
      onChangeLocationIds([...selectedLocationIds, locId]);
    }
  };

  const handleQuickAddLocation = (event?: React.FormEvent) => {
    if (event) event.preventDefault();
    const trimmed = newLocationName.trim();
    if (!trimmed) return;

    const existing = locations.find(
      (loc) => loc.name.trim().toLowerCase() === trimmed.toLowerCase()
    );
    if (existing) {
      if (!selectedLocationIds.includes(existing.id)) {
        onChangeLocationIds([...selectedLocationIds, existing.id]);
      }
      setNewLocationName('');
      return;
    }

    const created = onAddLocation({ name: trimmed });
    if (created) {
      onChangeLocationIds([...selectedLocationIds, created.id]);
    }
    setNewLocationName('');
  };

  return (
    <div className="space-y-5 border-t border-[var(--border-hairline)] pt-5">
      {/* Tokoh Tagging */}
      <div>
        <div className="flex items-center justify-between gap-2">
          <p className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--text-secondary)]">
            <Users className="h-3.5 w-3.5 text-[var(--text-muted)]" />
            <span>Tokoh Terlibat</span>
            <span className="font-mono text-[11px] tabular-nums text-[var(--text-muted)]">
              ({selectedCharacterIds.length})
            </span>
          </p>
          {onOpenCharactersTab ? (
            <button
              type="button"
              onClick={onOpenCharactersTab}
              className="text-[11px] font-medium text-[var(--accent)] hover:underline whitespace-nowrap shrink-0"
            >
              Kelola Tokoh
            </button>
          ) : null}
        </div>

        {characters.length === 0 ? (
          <p className="mt-2 text-xs leading-relaxed text-[var(--text-muted)]">
            Belum ada profil tokoh di proyek ini. Tambahkan tokoh terlebih dahulu di tab Tokoh.
          </p>
        ) : (
          <div className="mt-2.5 flex flex-wrap gap-2">
            {characters.map((char) => {
              const isSelected = selectedCharacterIds.includes(char.id);
              return (
                <button
                  key={char.id}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => toggleCharacter(char.id)}
                  className={`inline-flex min-h-[34px] max-w-full items-center gap-1.5 rounded-sm border px-2.5 py-1 text-xs transition-colors ${
                    isSelected
                      ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--text-primary)]'
                      : 'border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {isSelected ? (
                    <Check className="h-3 w-3 shrink-0 text-[var(--accent)]" />
                  ) : null}
                  <span className="truncate">{char.name}</span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Lokasi Tagging */}
      <div>
        <div className="flex items-center justify-between gap-2">
          <p className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--text-secondary)]">
            <MapPin className="h-3.5 w-3.5 text-[var(--text-muted)]" />
            <span>Lokasi Kejadian</span>
            <span className="font-mono text-[11px] tabular-nums text-[var(--text-muted)]">
              ({selectedLocationIds.length})
            </span>
          </p>
        </div>

        {locations.length > 0 ? (
          <div className="mt-2.5 flex flex-wrap gap-2">
            {locations.map((loc) => {
              const isSelected = selectedLocationIds.includes(loc.id);
              return (
                <button
                  key={loc.id}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => toggleLocation(loc.id)}
                  className={`inline-flex min-h-[34px] max-w-full items-center gap-1.5 rounded-sm border px-2.5 py-1 text-xs transition-colors ${
                    isSelected
                      ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--text-primary)]'
                      : 'border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {isSelected ? (
                    <Check className="h-3 w-3 shrink-0 text-[var(--accent)]" />
                  ) : null}
                  <span className="truncate">{loc.name}</span>
                </button>
              );
            })}
          </div>
        ) : (
          <p className="mt-2 text-xs text-[var(--text-muted)]">
            Belum ada lokasi tersimpan. Tambahkan lokasi baru di bawah.
          </p>
        )}

        <form onSubmit={handleQuickAddLocation} className="mt-3 flex items-center gap-2">
          <input
            type="text"
            value={newLocationName}
            onChange={(e) => setNewLocationName(e.target.value)}
            placeholder="Tambah lokasi baru..."
            aria-label="Tambah lokasi baru"
            className="h-9 min-w-0 flex-1 border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none"
          />
          <button
            type="submit"
            disabled={!newLocationName.trim()}
            className="inline-flex h-9 items-center gap-1 rounded-sm border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 text-xs font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--bg-surface-subtle)] disabled:cursor-not-allowed disabled:opacity-45 whitespace-nowrap shrink-0"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Tambah</span>
          </button>
        </form>
      </div>
    </div>
  );
}
