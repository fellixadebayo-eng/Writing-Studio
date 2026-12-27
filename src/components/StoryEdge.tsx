import React from 'react';
import {
  BaseEdge,
  EdgeLabelRenderer,
  getBezierPath,
  type Edge,
  type EdgeProps,
} from '@xyflow/react';

export interface StoryEdgeData extends Record<string, unknown> {
  note: string;
  onSelectEdge?: (edgeId: string) => void;
}

export type StoryFlowEdge = Edge<StoryEdgeData, 'storyEdge'>;

export function StoryEdge({
  id,
  sourceX,
  sourceY,
  targetX,
  targetY,
  sourcePosition,
  targetPosition,
  data,
  selected,
  markerEnd,
}: EdgeProps<StoryFlowEdge>) {
  const [edgePath, labelX, labelY] = getBezierPath({
    sourceX,
    sourceY,
    targetX,
    targetY,
    sourcePosition,
    targetPosition,
  });

  const noteText = data?.note?.trim() ?? '';

  return (
    <>
      <BaseEdge
        id={id}
        path={edgePath}
        markerEnd={markerEnd}
        interactionWidth={24}
        style={{
          stroke: selected ? 'var(--edge-selected)' : 'var(--edge-stroke)',
          strokeWidth: selected ? 2 : 1.35,
          transition: 'stroke 150ms ease, stroke-width 150ms ease',
        }}
      />
      <EdgeLabelRenderer>
        <div
          style={{
            position: 'absolute',
            transform: `translate(-50%, -50%) translate(${labelX}px, ${labelY}px)`,
            pointerEvents: 'all',
          }}
          className="nodrag nopan"
        >
          <button
            type="button"
            onClick={(event) => {
              event.stopPropagation();
              data?.onSelectEdge?.(id);
            }}
            title={noteText || 'Tambah catatan hubungan'}
            className={`max-w-[200px] truncate rounded-md border px-2.5 py-1 text-[11px] leading-tight transition-colors duration-150 ${
              selected
                ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--text-primary)]'
                : noteText
                  ? 'border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]'
                  : 'border-dashed border-[var(--border-strong)] bg-[var(--bg-canvas-deep)] text-[var(--text-muted)] opacity-80 hover:border-[var(--accent)] hover:text-[var(--text-primary)] hover:opacity-100'
            }`}
          >
            {noteText || 'Catatan'}
          </button>
        </div>
      </EdgeLabelRenderer>
    </>
  );
}
