import { MarkerType } from '@xyflow/react';
import { Project } from '../types';
import { type StoryFlowNode } from '../components/StoryNodeCard';
import { type StoryFlowEdge } from '../components/StoryEdge';
import { EdgeCurveOffset, ProjectEdgeOffsets } from './edgeOffsets';

export function buildFlowNodes(
  project: Project,
  selectedNodeId: string | null,
  prevNodes?: StoryFlowNode[]
): StoryFlowNode[] {
  const incomingCounts = new Map<string, number>();
  const outgoingCounts = new Map<string, number>();

  for (const edge of project.edges) {
    outgoingCounts.set(edge.source, (outgoingCounts.get(edge.source) ?? 0) + 1);
    incomingCounts.set(edge.target, (incomingCounts.get(edge.target) ?? 0) + 1);
  }

  const prevById = new Map((prevNodes ?? []).map((node) => [node.id, node]));

  return project.nodes.map((storyNode) => {
    const existing = prevById.get(storyNode.id);
    const data = {
      storyNode,
      incomingCount: incomingCounts.get(storyNode.id) ?? 0,
      outgoingCount: outgoingCounts.get(storyNode.id) ?? 0,
    };

    if (existing) {
      return {
        ...existing,
        type: 'storyNode',
        position: existing.dragging ? existing.position : storyNode.position,
        selected:
          selectedNodeId !== null
            ? storyNode.id === selectedNodeId
            : existing.selected,
        data,
      };
    }

    return {
      id: storyNode.id,
      type: 'storyNode',
      position: storyNode.position,
      selected: storyNode.id === selectedNodeId,
      data,
    };
  });
}

export function buildFlowEdges(
  project: Project,
  selectedEdgeId: string | null,
  edgeOffsets: ProjectEdgeOffsets,
  onSelectEdge: (edgeId: string) => void,
  onChangeEdgeOffset: (edgeId: string, offset: EdgeCurveOffset | null) => void
): StoryFlowEdge[] {
  return project.edges.map((edge) => ({
    id: edge.id,
    source: edge.source,
    target: edge.target,
    sourceHandle: edge.sourceHandle ?? undefined,
    targetHandle: edge.targetHandle ?? undefined,
    type: 'storyEdge',
    selected: edge.id === selectedEdgeId,
    reconnectable: true,
    markerEnd: {
      type: MarkerType.ArrowClosed,
      width: 14,
      height: 14,
      color:
        edge.id === selectedEdgeId
          ? 'var(--edge-selected)'
          : 'var(--edge-stroke)',
    },
    data: {
      note: edge.note,
      offset: edgeOffsets[edge.id],
      onSelectEdge,
      onChangeEdgeOffset,
    },
  }));
}
