import React from 'react';
import { ArrowRight, Link2 } from 'lucide-react';
import { StoryEdge, StoryNode } from '../types';

interface NodeOutgoingLinksProps {
  nodeId: string;
  outgoingEdges: StoryEdge[];
  nodeMap: Map<string, StoryNode>;
  onRequestConnect: (nodeId: string) => void;
  onSelectEdge: (edgeId: string) => void;
}

export function NodeOutgoingLinks({
  nodeId,
  outgoingEdges,
  nodeMap,
  onRequestConnect,
  onSelectEdge,
}: NodeOutgoingLinksProps) {
  return (
    <div className="border-t border-[var(--border-hairline)] pt-5">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-medium text-[var(--text-secondary)]">
          Jalur Lanjutan ({outgoingEdges.length})
        </p>
        <button
          type="button"
          onClick={() => onRequestConnect(nodeId)}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--accent)] hover:underline whitespace-nowrap shrink-0"
        >
          <Link2 className="h-3.5 w-3.5" />
          <span>Hubungkan ke Bab...</span>
        </button>
      </div>

      {outgoingEdges.length === 0 ? (
        <p className="mt-2.5 text-xs text-[var(--text-muted)]">
          Belum ada jalur keluar dari bab ini.
        </p>
      ) : (
        <div className="mt-3 space-y-2">
          {outgoingEdges.map((edge) => {
            const target = nodeMap.get(edge.target);
            return (
              <button
                key={edge.id}
                type="button"
                onClick={() => onSelectEdge(edge.id)}
                className="flex w-full items-start justify-between gap-3 border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 py-2.5 text-left transition-colors hover:border-[var(--border-strong)]"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 text-xs font-medium text-[var(--text-primary)]">
                    <ArrowRight className="h-3 w-3 shrink-0 text-[var(--accent)]" />
                    <span className="truncate">
                      {target
                        ? `${String(target.orderIndex).padStart(2, '0')}. ${target.title}`
                        : 'Bab Tujuan'}
                    </span>
                  </div>
                  {edge.note ? (
                    <p className="mt-1 line-clamp-2 text-[11px] text-[var(--text-muted)]">
                      {edge.note}
                    </p>
                  ) : (
                    <p className="mt-1 text-[11px] text-[var(--text-muted)]">
                      Klik untuk tambah catatan hubungan
                    </p>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
