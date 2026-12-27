import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { Character, RelationshipLog, StoryNode } from '../types';
import { RELATION_TYPE_SUGGESTIONS } from '../utils/storyMeta';

interface RelationLogFormProps {
  isOpen: boolean;
  editingLog: RelationshipLog | null;
  orderedNodes: StoryNode[];
  characters: Character[];
  defaultNodeId: string;
  defaultFromCharId: string;
  defaultToCharId: string;
  onClose: () => void;
  onSubmit: (input: {
    nodeId: string;
    fromCharacterId: string;
    toCharacterId: string;
    relationType: string;
    dynamicLabel: string;
    summary: string;
  }) => void;
}

export function RelationLogForm({
  isOpen,
  editingLog,
  orderedNodes,
  characters,
  defaultNodeId,
  defaultFromCharId,
  defaultToCharId,
  onClose,
  onSubmit,
}: RelationLogFormProps) {
  const [nodeId, setNodeId] = useState(defaultNodeId);
  const [fromCharId, setFromCharId] = useState(defaultFromCharId);
  const [toCharId, setToCharId] = useState(defaultToCharId);
  const [relationType, setRelationType] = useState('');
  const [dynamicLabel, setDynamicLabel] = useState('');
  const [summary, setSummary] = useState('');
  const [formError, setFormError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    if (editingLog) {
      setNodeId(editingLog.nodeId);
      setFromCharId(editingLog.fromCharacterId);
      setToCharId(editingLog.toCharacterId);
      setRelationType(editingLog.relationType);
      setDynamicLabel(editingLog.dynamicLabel);
      setSummary(editingLog.summary);
    } else {
      setNodeId(defaultNodeId);
      setFromCharId(defaultFromCharId);
      setToCharId(defaultToCharId);
      setRelationType('');
      setDynamicLabel('');
      setSummary('');
    }
    setFormError('');
  }, [isOpen, editingLog, defaultNodeId, defaultFromCharId, defaultToCharId]);

  if (!isOpen) return null;

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!nodeId) {
      setFormError('Pilih bab terjadinya perubahan hubungan.');
      return;
    }
    if (!fromCharId || !toCharId || fromCharId === toCharId) {
      setFormError('Pilih dua tokoh yang berbeda.');
      return;
    }
    if (!relationType.trim()) {
      setFormError('Status atau jenis hubungan wajib diisi.');
      return;
    }
    onSubmit({
      nodeId,
      fromCharacterId: fromCharId,
      toCharacterId: toCharId,
      relationType: relationType.trim(),
      dynamicLabel: dynamicLabel.trim(),
      summary: summary.trim(),
    });
    onClose();
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 md:p-6"
    >
      <div className="flex items-start justify-between gap-3 border-b border-[var(--border-hairline)] pb-4">
        <h3 className="font-serif text-xl font-bold text-[var(--text-primary)]">
          {editingLog
            ? 'Ubah Entri Perubahan Relasi'
            : 'Catat Perubahan Hubungan Baru'}
        </h3>
        <button
          type="button"
          onClick={onClose}
          aria-label="Tutup formulir relasi"
          className="flex h-8 w-8 items-center justify-center rounded-sm border border-[var(--border-hairline)] text-[var(--text-muted)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-3">
        <div>
          <label htmlFor="rel-node-select" className="block text-xs font-medium text-[var(--text-secondary)]">
            Bab / Node
          </label>
          <select
            id="rel-node-select"
            value={nodeId}
            onChange={(e) => setNodeId(e.target.value)}
            className="mt-2 h-10 w-full border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 text-xs text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
          >
            {orderedNodes.map((n) => (
              <option key={n.id} value={n.id}>
                {String(n.orderIndex).padStart(2, '0')}. {n.title || 'Bab Tanpa Judul'}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="rel-from-select" className="block text-xs font-medium text-[var(--text-secondary)]">
            Tokoh 1
          </label>
          <select
            id="rel-from-select"
            value={fromCharId}
            onChange={(e) => setFromCharId(e.target.value)}
            className="mt-2 h-10 w-full border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 text-xs text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
          >
            {characters.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="rel-to-select" className="block text-xs font-medium text-[var(--text-secondary)]">
            Tokoh 2
          </label>
          <select
            id="rel-to-select"
            value={toCharId}
            onChange={(e) => setToCharId(e.target.value)}
            className="mt-2 h-10 w-full border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 text-xs text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
          >
            {characters.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="rel-status-input" className="block text-xs font-medium text-[var(--text-secondary)]">
            Status Baru
          </label>
          <input
            id="rel-status-input"
            type="text"
            list="relation-type-suggestions"
            value={relationType}
            onChange={(e) => {
              setRelationType(e.target.value);
              if (formError) setFormError('');
            }}
            placeholder="Misal: Sekutu, Rival, Musuh"
            className="mt-2 h-10 w-full border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none"
          />
          <datalist id="relation-type-suggestions">
            {RELATION_TYPE_SUGGESTIONS.map((item) => (
              <option key={item} value={item} />
            ))}
          </datalist>
        </div>

        <div className="md:col-span-2">
          <label htmlFor="rel-dynamic-input" className="block text-xs font-medium text-[var(--text-secondary)]">
            Label Dinamika Singkat (Opsional)
          </label>
          <input
            id="rel-dynamic-input"
            type="text"
            value={dynamicLabel}
            onChange={(e) => setDynamicLabel(e.target.value)}
            placeholder="Misal: Mulai saling percaya setelah insiden stasiun"
            className="mt-2 h-10 w-full border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none"
          />
        </div>

        <div className="md:col-span-3">
          <label htmlFor="rel-summary-input" className="block text-xs font-medium text-[var(--text-secondary)]">
            Catatan Kejadian
          </label>
          <textarea
            id="rel-summary-input"
            rows={3}
            value={summary}
            onChange={(e) => setSummary(e.target.value)}
            placeholder="Jelaskan peristiwa yang mengubah hubungan kedua tokoh pada bab ini..."
            className="mt-2 w-full resize-y border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-sm leading-relaxed text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none"
          />
        </div>
      </div>

      {formError ? (
        <p className="mt-3 text-xs text-[var(--danger)]">{formError}</p>
      ) : null}

      <div className="mt-5 flex items-center justify-end gap-3 border-t border-[var(--border-hairline)] pt-4">
        <button
          type="button"
          onClick={onClose}
          className="inline-flex h-9 items-center rounded-sm border border-[var(--border-hairline)] px-4 text-xs font-medium text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
        >
          Batal
        </button>
        <button
          type="submit"
          className="inline-flex h-9 items-center rounded-sm bg-[var(--btn-primary-bg)] px-5 text-xs font-semibold text-[var(--btn-primary-fg)] hover:bg-[var(--btn-primary-hover)]"
        >
          {editingLog ? 'Simpan Perubahan' : 'Simpan Entri'}
        </button>
      </div>
    </form>
  );
}
