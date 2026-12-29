import React, { useEffect, useRef, useState } from 'react';
import {
  BaseEdge,
  EdgeLabelRenderer,
  getBezierPath,
  useReactFlow,
  type Edge,
  type EdgeProps,
} from '@xyflow/react';
import { GripHorizontal, RotateCcw } from 'lucide-react';
import { type EdgeCurveOffset } from '../utils/edgeOffsets';

export interface StoryEdgeData extends Record<string, unknown> {
  note: string;
  offset?: EdgeCurveOffset;
  onSelectEdge?: (edgeId: string) => void;
  onChangeEdgeOffset?: (edgeId: string, offset: EdgeCurveOffset | null) => void;
}

export type StoryFlowEdge = Edge<StoryEdgeData, 'storyEdge'>;

const DRAG_THRESHOLD_PX = 5;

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
  const { getZoom } = useReactFlow();
  const [liveOffset, setLiveOffset] = useState<EdgeCurveOffset | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const cleanupDragRef = useRef<(() => void) | null>(null);
  const suppressClickRef = useRef(false);

  useEffect(() => {
    return () => {
      cleanupDragRef.current?.();
      cleanupDragRef.current = null;
    };
  }, []);

  const [defaultEdgePath, defaultLabelX, defaultLabelY] = getBezierPath({
    sourceX,
    sourceY,
    targetX,
    targetY,
    sourcePosition,
    targetPosition,
  });

  const activeOffset = liveOffset ?? data?.offset ?? { x: 0, y: 0 };
  const hasCustomOffset =
    Math.abs(activeOffset.x) >= 2 || Math.abs(activeOffset.y) >= 2;

  const labelX = hasCustomOffset
    ? defaultLabelX + activeOffset.x
    : defaultLabelX;
  const labelY = hasCustomOffset
    ? defaultLabelY + activeOffset.y
    : defaultLabelY;

  let edgePath = defaultEdgePath;
  if (hasCustomOffset) {
    // Hitung titik kontrol Bezier kuadratik agar puncak kurva (t = 0.5) tepat melewati posisi badge Catatan
    const controlX = 2 * labelX - 0.5 * (sourceX + targetX);
    const controlY = 2 * labelY - 0.5 * (sourceY + targetY);
    edgePath = `M ${sourceX},${sourceY} Q ${controlX},${controlY} ${targetX},${targetY}`;
  }

  const handlePointerDown = (event: React.PointerEvent<HTMLButtonElement>) => {
    if (event.button !== 0) return;
    event.stopPropagation();

    const startClientX = event.clientX;
    const startClientY = event.clientY;
    const startOffset = {
      x: data?.offset?.x ?? 0,
      y: data?.offset?.y ?? 0,
    };
    const zoom = Math.max(getZoom(), 0.1);
    let moved = false;
    let latestOffset: EdgeCurveOffset = startOffset;

    suppressClickRef.current = false;

    const handlePointerMove = (moveEvent: PointerEvent) => {
      const rawDx = moveEvent.clientX - startClientX;
      const rawDy = moveEvent.clientY - startClientY;

      if (!moved && Math.hypot(rawDx, rawDy) < DRAG_THRESHOLD_PX) {
        return;
      }

      if (!moved) {
        moved = true;
        setIsDragging(true);
      }

      latestOffset = {
        x: startOffset.x + rawDx / zoom,
        y: startOffset.y + rawDy / zoom,
      };
      setLiveOffset(latestOffset);
    };

    const cleanup = () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('pointercancel', handlePointerUp);
      cleanupDragRef.current = null;
    };

    const handlePointerUp = () => {
      cleanup();
      if (moved) {
        suppressClickRef.current = true;
        window.setTimeout(() => {
          suppressClickRef.current = false;
        }, 50);
        setIsDragging(false);
        setLiveOffset(null);
        data?.onChangeEdgeOffset?.(id, latestOffset);
      }
    };

    cleanupDragRef.current?.();
    cleanupDragRef.current = cleanup;
    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('pointercancel', handlePointerUp);
  };

  const handleResetOffset = (event: React.MouseEvent<HTMLButtonElement>) => {
    event.stopPropagation();
    setLiveOffset(null);
    data?.onChangeEdgeOffset?.(id, null);
  };

  const noteText = data?.note?.trim() ?? '';

  return (
    <>
      <BaseEdge
        id={id}
        path={edgePath}
        markerEnd={markerEnd}
        interactionWidth={24}
        style={{
          stroke:
            selected || isDragging
              ? 'var(--edge-selected)'
              : 'var(--edge-stroke)',
          strokeWidth: selected || isDragging ? 2 : 1.35,
          transition: isDragging
            ? 'stroke 120ms ease'
            : 'stroke 150ms ease, stroke-width 150ms ease',
        }}
      />
      <EdgeLabelRenderer>
        <div
          style={{
            position: 'absolute',
            transform: `translate(-50%, -50%) translate(${labelX}px, ${labelY}px)`,
            pointerEvents: 'all',
            touchAction: 'none',
          }}
          className="nodrag nopan group/edge-label flex items-center gap-1"
        >
          <button
            type="button"
            onPointerDown={handlePointerDown}
            onClick={(event) => {
              event.stopPropagation();
              if (suppressClickRef.current) {
                suppressClickRef.current = false;
                return;
              }
              data?.onSelectEdge?.(id);
            }}
            onDoubleClick={(event) => {
              event.stopPropagation();
              if (hasCustomOffset) {
                data?.onChangeEdgeOffset?.(id, null);
              }
            }}
            title={
              noteText
                ? `${noteText} — Seret untuk menggeser garis, klik untuk edit`
                : 'Seret untuk menggeser garis, klik untuk tambah catatan'
            }
            className={`inline-flex max-w-[220px] select-none items-center gap-1.5 rounded-md border px-2 py-1 text-[11px] leading-tight transition-colors duration-150 ${
              isDragging
                ? 'cursor-grabbing border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--text-primary)] shadow-sm'
                : selected
                  ? 'cursor-grab border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--text-primary)]'
                  : noteText
                    ? 'cursor-grab border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]'
                    : 'cursor-grab border-dashed border-[var(--border-strong)] bg-[var(--bg-canvas-deep)] text-[var(--text-muted)] opacity-85 hover:border-[var(--accent)] hover:text-[var(--text-primary)] hover:opacity-100'
            }`}
          >
            <GripHorizontal className="h-3 w-3 shrink-0 opacity-60" />
            <span className="truncate">{noteText || 'Catatan'}</span>
          </button>

          {hasCustomOffset && !isDragging ? (
            <button
              type="button"
              onPointerDown={(event) => event.stopPropagation()}
              onClick={handleResetOffset}
              title="Kembalikan lengkungan garis ke posisi awal"
              aria-label="Reset posisi garis catatan"
              className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-muted)] transition-all hover:border-[var(--accent)] hover:text-[var(--accent)] ${
                selected
                  ? 'opacity-100'
                  : 'opacity-0 group-hover/edge-label:opacity-100 focus:opacity-100'
              }`}
            >
              <RotateCcw className="h-3 w-3" />
            </button>
          ) : null}
        </div>
      </EdgeLabelRenderer>
    </>
  );
}
