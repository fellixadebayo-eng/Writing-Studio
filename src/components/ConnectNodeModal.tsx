import React, { useEffect, useState } from 'react';
import { Link2, X } from 'lucide-react';
import { StoryEdge, StoryNode } from '../types';
import { sortNodesByOrder } from '../utils/storage';

interface ConnectNodeModalProps {
  sourceNode: StoryNode | null;
  nodes: StoryNode[];
  edges: StoryEdge[];
  onClose: () => void;
  onConnect: (sourceId: string, targetId: string, note: string) => void;
}

export function ConnectNodeModal({
  sourceNode,
  nodes,
  edges,
  onClose,
  onConnect,
}: ConnectNodeModalProps) {
  const [targetId, setTargetId] = useState('');
  const [note, setNote] = useState('');
  const [error, setError] = useState('');

  const candidateNodes = sourceNode
    ? sortNodesByOrder(nodes).filter((node) => node.id !== sourceNode.id)
    : [];

  const existingTargets = new Set(
    sourceNode
      ? edges.filter((e) => e.source === sourceNode.id).map((e) => e.target)
      : []
  );

  useEffect(() => {
    if (sourceNode) {
      const firstAvailable = candidateNodes.find(
        (node) => !existingTargets.has(node.id)
      );
      setTargetId(firstAvailable?.id ?? '');
      setNote('');
      setError('');
    }
  }, [sourceNode?.id]);

  useEffect(() => {
    if (!sourceNode) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [sourceNode, onClose]);

  if (!sourceNode) return null;

  const availableNodes = candidateNodes.filter(
    (node) => !existingTargets.has(node.id)
  );

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!targetId) {
      setError('Pilih bab tujuan terlebih dahulu.');
      return;
    }
    onConnect(sourceNode.id, targetId, note.trim());
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 p-0 backdrop-blur-[2px] sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="connect-node-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="animate-sheet-up sm:animate-modal-in w-full max-w-md rounded-t-md border-t border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-primary)] sm:rounded-md sm:border">
        <div className="flex items-start justify-between gap-4 border-b border-[var(--border-hairline)] px-5 py-4">
          <div className="min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[var(--accent)]">
              Hubungkan Alur
            </p>
            <h2
              id="connect-node-title"
              className="mt-1 font-serif text-2xl font-bold leading-tight text-[var(--text-primary)]"
            >
              Hubungkan ke Bab Lain
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup dialog hubungkan bab"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-[var(--border-hairline)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 px-5 py-5">
          <div className="border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-xs">
            <span className="text-[var(--text-muted)]">Dari: </span>
            <span className="font-medium text-[var(--text-primary)]">
              {String(sourceNode.orderIndex).padStart(2, '0')}. {sourceNode.title}
            </span>
          </div>

          {availableNodes.length === 0 ? (
            <p className="border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-4 py-4 text-sm text-[var(--text-secondary)]">
              Semua bab lain sudah terhubung dari bab ini, atau tambahkan bab baru terlebih dahulu.
            </p>
          ) : (
            <>
              <div>
                <label
                  htmlFor="target-node-select"
                  className="block text-xs font-medium text-[var(--text-secondary)]"
                >
                  Pilih Bab Tujuan
                </label>
                <select
                  id="target-node-select"
                  value={targetId}
                  onChange={(e) => {
                    setTargetId(e.target.value);
                    if (error) setError('');
                  }}
                  className="mt-2 h-11 w-full border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 text-sm text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
                >
                  <option value="">-- Pilih bab --</option>
                  {availableNodes.map((node) => (
                    <option key={node.id} value={node.id}>
                      {String(node.orderIndex).padStart(2, '0')}. {node.title}
                      {node.timelineLabel ? ` (${node.timelineLabel})` : ''}
                    </option>
                  ))}
                </select>
                {error ? (
                  <p className="mt-1.5 text-xs text-[var(--danger)]">{error}</p>
                ) : null}
              </div>

              <div>
                <label
                  htmlFor="connect-edge-note"
                  className="block text-xs font-medium text-[var(--text-secondary)]"
                >
                  Catatan Hubungan (Opsional)
                </label>
                <textarea
                  id="connect-edge-note"
                  rows={3}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Contoh: Cabang alternatif bila tokoh memilih bertahan..."
                  className="mt-2 w-full resize-y border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none"
                />
              </div>
            </>
          )}

          <div className="flex items-center justify-end gap-2.5 border-t border-[var(--border-hairline)] pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-md border border-[var(--border-hairline)] bg-transparent px-4 py-2.5 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-surface-subtle)] whitespace-nowrap shrink-0"
            >
              Batal
            </button>
            {availableNodes.length > 0 ? (
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-md bg-[var(--btn-primary-bg)] px-4 py-2.5 text-xs font-semibold text-[var(--btn-primary-fg)] hover:bg-[var(--btn-primary-hover)] whitespace-nowrap shrink-0"
              >
                <Link2 className="h-3.5 w-3.5" />
                <span>Buat Jalur</span>
              </button>
            ) : null}
          </div>
        </form>
      </div>
    </div>
  );
}
