import React, { useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  History,
  RotateCcw,
  Save,
  Trash2,
} from 'lucide-react';
import { StoryVersion } from '../types';
import { formatDateTime } from '../utils/storage';

interface VersionHistoryListProps {
  versions: StoryVersion[];
  onSaveSnapshot: (label?: string) => void;
  onRestoreVersion: (version: StoryVersion) => void;
  onDeleteVersion: (versionId: string) => void;
}

export function VersionHistoryList({
  versions,
  onSaveSnapshot,
  onRestoreVersion,
  onDeleteVersion,
}: VersionHistoryListProps) {
  const [labelInput, setLabelInput] = useState('');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const handleSave = () => {
    onSaveSnapshot(labelInput);
    setLabelInput('');
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-2 sm:flex-row">
        <input
          type="text"
          value={labelInput}
          onChange={(e) => setLabelInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              handleSave();
            }
          }}
          placeholder={`Label snapshot (opsional, mis: Versi ${versions.length + 1})`}
          className="h-9 flex-1 border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none"
        />
        <button
          type="button"
          onClick={handleSave}
          className="inline-flex h-9 items-center justify-center gap-1.5 rounded-md bg-[var(--btn-primary-bg)] px-3.5 text-xs font-semibold text-[var(--btn-primary-fg)] transition-colors hover:bg-[var(--btn-primary-hover)] whitespace-nowrap shrink-0"
        >
          <Save className="h-3.5 w-3.5" />
          <span>Simpan Snapshot</span>
        </button>
      </div>

      <div className="flex items-center gap-2 border-t border-[var(--border-hairline)] pt-4 text-xs font-medium text-[var(--text-secondary)]">
        <History className="h-3.5 w-3.5 text-[var(--accent)]" />
        <span>Arsip Versi Tersimpan ({versions.length})</span>
      </div>

      {versions.length === 0 ? (
        <div className="border border-dashed border-[var(--border-hairline)] px-5 py-8 text-center">
          <p className="text-xs text-[var(--text-muted)]">
            Belum ada snapshot versi pada bab ini. Simpan draf saat ini agar dapat dipulihkan kapan saja.
          </p>
        </div>
      ) : (
        <div className="divide-y divide-[var(--border-hairline)] border-t border-[var(--border-hairline)]">
          {versions.map((version) => {
            const isExpanded = expandedId === version.id;
            const isConfirming = confirmDeleteId === version.id;
            const hasFullContent = typeof version.content === 'string';

            return (
              <div key={version.id} className="py-3.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate text-xs font-medium text-[var(--text-primary)]">
                      {version.label}
                    </p>
                    <p className="mt-0.5 font-mono text-[10px] tabular-nums text-[var(--text-muted)]">
                      {formatDateTime(version.createdAt)}
                      {typeof version.wordCount === 'number'
                        ? ` · ${version.wordCount} kata`
                        : ''}
                    </p>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => onRestoreVersion(version)}
                      className="inline-flex h-7 items-center gap-1 rounded-md border border-[var(--border-hairline)] px-2 text-[11px] font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--bg-surface-subtle)] whitespace-nowrap"
                    >
                      <RotateCcw className="h-3 w-3" />
                      <span>Restore</span>
                    </button>

                    {isConfirming ? (
                      <button
                        type="button"
                        onClick={() => {
                          onDeleteVersion(version.id);
                          setConfirmDeleteId(null);
                        }}
                        className="px-1.5 text-[11px] font-medium text-[var(--danger)] hover:underline whitespace-nowrap"
                      >
                        Hapus
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(version.id)}
                        aria-label={`Hapus versi ${version.label}`}
                        className="flex h-7 w-7 items-center justify-center rounded-md text-[var(--text-muted)] hover:bg-[var(--bg-surface-subtle)] hover:text-[var(--danger)]"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    )}
                  </div>
                </div>

                <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-[var(--text-muted)]">
                  {version.summary}
                </p>

                {hasFullContent ? (
                  <div className="mt-2">
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedId(isExpanded ? null : version.id)
                      }
                      className="inline-flex items-center gap-1 text-[11px] text-[var(--accent)] hover:underline"
                    >
                      {isExpanded ? (
                        <>
                          <ChevronUp className="h-3 w-3" />
                          <span>Sembunyikan pratinjau</span>
                        </>
                      ) : (
                        <>
                          <ChevronDown className="h-3 w-3" />
                          <span>Lihat pratinjau versi</span>
                        </>
                      )}
                    </button>

                    {isExpanded ? (
                      <pre className="mt-2 max-h-56 overflow-y-auto whitespace-pre-wrap break-words border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-3 font-sans text-xs leading-relaxed text-[var(--text-secondary)]">
                        {version.content}
                      </pre>
                    ) : null}
                  </div>
                ) : null}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
