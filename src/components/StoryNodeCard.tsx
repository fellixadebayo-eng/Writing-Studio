import React from 'react';
import { Handle, Position, type Node, type NodeProps } from '@xyflow/react';
import { FileText } from 'lucide-react';
import { StoryNode } from '../types';

export interface StoryNodeData extends Record<string, unknown> {
  storyNode: StoryNode;
  incomingCount: number;
  outgoingCount: number;
}

export type StoryFlowNode = Node<StoryNodeData, 'storyNode'>;

export function StoryNodeCard({ data, selected }: NodeProps<StoryFlowNode>) {
  const { storyNode, outgoingCount } = data;
  const orderText = String(storyNode.orderIndex).padStart(2, '0');
  const hasManuscript = Boolean(storyNode.manuscript?.trim());

  return (
    <div
      className={`group relative w-[264px] rounded-md border bg-[var(--bg-surface)] text-left transition-colors duration-150 ${
        selected
          ? 'border-[var(--accent)]'
          : 'border-[var(--border-hairline)] hover:border-[var(--border-strong)]'
      }`}
    >
      {/* Top Handle */}
      <Handle
        type="target"
        position={Position.Top}
        id="top"
        className="!h-2.5 !w-2.5 !rounded-full !border !border-[var(--border-strong)] !bg-[var(--bg-surface)] opacity-70 transition-all hover:!scale-125 hover:!border-[var(--accent)] hover:!bg-[var(--accent)] group-hover:opacity-100"
      />
      {/* Left Handle */}
      <Handle
        type="target"
        position={Position.Left}
        id="left"
        className="!h-2.5 !w-2.5 !rounded-full !border !border-[var(--border-strong)] !bg-[var(--bg-surface)] opacity-70 transition-all hover:!scale-125 hover:!border-[var(--accent)] hover:!bg-[var(--accent)] group-hover:opacity-100"
      />

      {/* Node Header */}
      <div className="flex items-center justify-between gap-2 border-b border-[var(--border-hairline)] px-4 py-2.5 text-[11px] text-[var(--text-muted)]">
        <div className="flex min-w-0 items-center gap-2">
          <span className="font-mono font-medium tabular-nums text-[var(--accent)]">
            {orderText}
          </span>
          {storyNode.timelineLabel ? (
            <>
              <span aria-hidden="true">·</span>
              <span className="truncate">{storyNode.timelineLabel}</span>
            </>
          ) : null}
        </div>
        {hasManuscript ? (
          <FileText
            className="h-3.5 w-3.5 shrink-0 text-[var(--accent)]"
            aria-label="Memiliki draf naskah"
          />
        ) : null}
      </div>

      {/* Node Body */}
      <div className="px-4 py-3.5">
        <h3 className="font-serif text-[19px] font-bold leading-snug tracking-tight text-[var(--text-primary)]">
          {storyNode.title || 'Bab Tanpa Judul'}
        </h3>
        <p className="mt-2 line-clamp-3 text-xs leading-relaxed text-[var(--text-muted)]">
          {storyNode.synopsis || 'Klik untuk menambahkan sinopsis, nomor urut, dan mulai menulis naskah.'}
        </p>
      </div>

      {/* Subtle Footer Metadata */}
      <div className="flex items-center justify-between gap-2 border-t border-[var(--border-hairline)] px-4 py-2 text-[11px] text-[var(--text-muted)]">
        <div className="flex min-w-0 items-center gap-2 font-mono tabular-nums">
          <span className="truncate">
            {outgoingCount > 0 ? `${outgoingCount} lanjutan` : 'Titik akhir'}
          </span>
          {storyNode.characterIds.length > 0 ? (
            <>
              <span aria-hidden="true">·</span>
              <span className="shrink-0">{storyNode.characterIds.length} tokoh</span>
            </>
          ) : null}
          {storyNode.locationIds.length > 0 ? (
            <>
              <span aria-hidden="true">·</span>
              <span className="shrink-0">{storyNode.locationIds.length} lokasi</span>
            </>
          ) : null}
        </div>
        <span className="shrink-0 text-[var(--text-muted)] group-hover:text-[var(--text-secondary)]">
          Detail
        </span>
      </div>

      {/* Right Handle */}
      <Handle
        type="source"
        position={Position.Right}
        id="right"
        className="!h-2.5 !w-2.5 !rounded-full !border !border-[var(--border-strong)] !bg-[var(--bg-surface)] opacity-70 transition-all hover:!scale-125 hover:!border-[var(--accent)] hover:!bg-[var(--accent)] group-hover:opacity-100"
      />
      {/* Bottom Handle */}
      <Handle
        type="source"
        position={Position.Bottom}
        id="bottom"
        className="!h-2.5 !w-2.5 !rounded-full !border !border-[var(--border-strong)] !bg-[var(--bg-surface)] opacity-70 transition-all hover:!scale-125 hover:!border-[var(--accent)] hover:!bg-[var(--accent)] group-hover:opacity-100"
      />
    </div>
  );
}
