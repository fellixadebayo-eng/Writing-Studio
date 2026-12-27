import React from 'react';
import {
  ArrowRight,
  ChevronRight,
  Link2,
  Plus,
} from 'lucide-react';
import { StoryEdge, StoryNode } from '../types';
import { countWords, sortNodesByOrder } from '../utils/storage';

interface MobileTreeListViewProps {
  nodes: StoryNode[];
  edges: StoryEdge[];
  selectedNodeId: string | null;
  onSelectNode: (nodeId: string) => void;
  onRequestConnect: (nodeId: string) => void;
  onSelectEdge: (edgeId: string) => void;
  onAddNode: () => void;
}

export function MobileTreeListView({
  nodes,
  edges,
  selectedNodeId,
  onSelectNode,
  onRequestConnect,
  onSelectEdge,
  onAddNode,
}: MobileTreeListViewProps) {
  const orderedNodes = sortNodesByOrder(nodes);
  const nodeMap = new Map(nodes.map((n) => [n.id, n]));

  if (orderedNodes.length === 0) {
    return (
      <div className="flex h-full w-full items-center justify-center p-6">
        <div className="max-w-md rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-8 text-center">
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[var(--accent)]">
            Mode Daftar / Tree
          </p>
          <h3 className="mt-2 font-serif text-3xl font-bold text-[var(--text-primary)]">
            Belum Ada Bab Cerita
          </h3>
          <p className="mt-2 text-sm leading-relaxed text-[var(--text-muted)]">
            Tambahkan bab pertama untuk mulai menyusun alur dan hubungan bercabang tanpa perlu menyeret node.
          </p>
          <button
            type="button"
            onClick={onAddNode}
            className="mt-6 inline-flex h-11 items-center gap-2 rounded-md bg-[var(--btn-primary-bg)] px-5 text-xs font-semibold text-[var(--btn-primary-fg)] hover:bg-[var(--btn-primary-hover)] whitespace-nowrap"
          >
            <Plus className="h-4 w-4" />
            <span>Tambah Bab</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full w-full overflow-y-auto px-4 py-6 sm:px-6 md:px-10">
      <div className="mx-auto max-w-4xl space-y-4 pb-16">
        {orderedNodes.map((node) => {
          const isSelected = selectedNodeId === node.id;
          const outgoingEdges = edges.filter((e) => e.source === node.id);
          const incomingCount = edges.filter((e) => e.target === node.id).length;
          const wordCount = countWords(node.manuscript ?? '');

          return (
            <article
              key={node.id}
              className={`rounded-md border bg-[var(--bg-surface)] transition-colors ${
                isSelected
                  ? 'border-[var(--accent)]'
                  : 'border-[var(--border-hairline)]'
              }`}
            >
              {/* Main Chapter Row */}
              <button
                type="button"
                onClick={() => onSelectNode(node.id)}
                className="flex w-full items-start justify-between gap-4 p-4 text-left sm:p-5"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[var(--text-muted)]">
                    <span className="font-mono font-medium tabular-nums text-[var(--accent)]">
                      {String(node.orderIndex).padStart(2, '0')}
                    </span>
                    {node.timelineLabel ? (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>{node.timelineLabel}</span>
                      </>
                    ) : null}
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">
                      {incomingCount} masuk · {outgoingEdges.length} keluar
                    </span>
                  </div>

                  <h3 className="mt-2 font-serif text-2xl font-bold leading-snug text-[var(--text-primary)]">
                    {node.title || 'Bab Tanpa Judul'}
                  </h3>

                  {node.synopsis ? (
                    <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-[var(--text-secondary)]">
                      {node.synopsis}
                    </p>
                  ) : (
                    <p className="mt-1.5 text-xs text-[var(--text-muted)]">
                      Ketuk untuk menambahkan sinopsis dan detail bab.
                    </p>
                  )}
                </div>

                <ChevronRight className="mt-1 h-4 w-4 shrink-0 text-[var(--text-muted)]" />
              </button>

              {/* Tree Branch Connections */}
              {outgoingEdges.length > 0 ? (
                <div className="border-t border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-4 py-3 sm:px-5">
                  <p className="mb-2 text-[11px] font-medium text-[var(--text-muted)]">
                    Cabang Lanjutan
                  </p>
                  <div className="space-y-2 pl-2">
                    {outgoingEdges.map((edge) => {
                      const targetNode = nodeMap.get(edge.target);
                      return (
                        <button
                          key={edge.id}
                          type="button"
                          onClick={() => onSelectEdge(edge.id)}
                          className="flex w-full items-start justify-between gap-3 border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 py-2.5 text-left transition-colors hover:border-[var(--border-strong)]"
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-2 text-xs font-medium text-[var(--text-primary)]">
                              <ArrowRight className="h-3.5 w-3.5 shrink-0 text-[var(--accent)]" />
                              <span className="truncate">
                                {targetNode
                                  ? `${String(targetNode.orderIndex).padStart(2, '0')}. ${targetNode.title}`
                                  : 'Bab Tujuan'}
                              </span>
                            </div>
                            <p className="mt-1 pl-5 text-xs text-[var(--text-muted)]">
                              {edge.note || 'Ketuk untuk menambah catatan hubungan'}
                            </p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ) : null}

              {/* Touch-Friendly Actions */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border-hairline)] px-4 py-3 sm:px-5">
                <button
                  type="button"
                  onClick={() => onRequestConnect(node.id)}
                  className="inline-flex h-10 items-center gap-2 rounded-md border border-[var(--border-hairline)] bg-transparent px-3.5 text-xs font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--bg-surface-subtle)] whitespace-nowrap shrink-0"
                >
                  <Link2 className="h-3.5 w-3.5" />
                  <span>Hubungkan ke Bab...</span>
                </button>

                <div className="flex items-center gap-2">
                  {wordCount > 0 ? (
                    <span className="font-mono text-[11px] tabular-nums text-[var(--text-muted)] whitespace-nowrap shrink-0">
                      {wordCount.toLocaleString('id-ID')} kata
                    </span>
                  ) : null}
                  <button
                    type="button"
                    onClick={() => onSelectNode(node.id)}
                    className="inline-flex h-10 items-center px-3 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] whitespace-nowrap shrink-0"
                  >
                    Buka Editor
                  </button>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
