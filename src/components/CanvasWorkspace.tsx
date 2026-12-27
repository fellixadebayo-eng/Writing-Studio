import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Background,
  BackgroundVariant,
  ConnectionMode,
  Controls,
  MarkerType,
  ReactFlow,
  ReactFlowProvider,
  useEdgesState,
  useNodesState,
  useReactFlow,
  type Connection,
  type EdgeChangeset,
  type NodeChangeset,
  type OnEdgesChange,
  type OnNodeDrag,
  type OnNodesChange,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { ListTree, Maximize2, Network, Plus } from 'lucide-react';
import {
  AiExtractionResult,
  CanvasViewMode,
  Location,
  Project,
  StoryNode,
} from '../types';
import { CloudSyncStatus, StoryNodePatch } from '../hooks/useProjects';
import { StoryNodeCard, type StoryFlowNode } from './StoryNodeCard';
import { StoryEdge as StoryEdgeComponent, type StoryFlowEdge } from './StoryEdge';
import { MobileTreeListView } from './MobileTreeListView';
import { NodeInspectorPanel } from './NodeInspectorPanel';
import { EdgeNoteModal } from './EdgeNoteModal';
import { ConnectNodeModal } from './ConnectNodeModal';

interface CanvasWorkspaceProps {
  project: Project;
  cloudStatus?: CloudSyncStatus;
  onAddNode: () => StoryNode;
  onUpdateNode: (nodeId: string, patch: StoryNodePatch) => void;
  onDeleteNode: (nodeId: string) => void;
  onCreateEdge: (input: {
    source: string;
    target: string;
    sourceHandle?: string | null;
    targetHandle?: string | null;
    note?: string;
  }) => void;
  onUpdateEdgeNote: (edgeId: string, note: string) => void;
  onDeleteEdge: (edgeId: string) => void;
  onAddLocation: (input: { name: string }) => Location | null;
  onOpenCharactersTab: () => void;
  onSaveNodeVersion?: (nodeId: string, content: string, label?: string) => void;
  onDeleteNodeVersion?: (nodeId: string, versionId: string) => void;
  onApplyAiExtraction?: (nodeId: string, result: AiExtractionResult) => void;
  onOpenSettings?: () => void;
}

const NODE_TYPES = { storyNode: StoryNodeCard };
const EDGE_TYPES = { storyEdge: StoryEdgeComponent };

function buildFlowNodes(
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
      // Preserve React Flow internal initialization state (measured, width, height, dragging)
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

function buildFlowEdges(
  project: Project,
  selectedEdgeId: string | null,
  onSelectEdge: (edgeId: string) => void
): StoryFlowEdge[] {
  return project.edges.map((edge) => ({
    id: edge.id,
    source: edge.source,
    target: edge.target,
    sourceHandle: edge.sourceHandle ?? undefined,
    targetHandle: edge.targetHandle ?? undefined,
    type: 'storyEdge',
    selected: edge.id === selectedEdgeId,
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
      onSelectEdge,
    },
  }));
}

function CanvasWorkspaceInner({
  project,
  cloudStatus,
  onAddNode,
  onUpdateNode,
  onDeleteNode,
  onCreateEdge,
  onUpdateEdgeNote,
  onDeleteEdge,
  onAddLocation,
  onOpenCharactersTab,
  onSaveNodeVersion,
  onDeleteNodeVersion,
  onApplyAiExtraction,
  onOpenSettings,
}: CanvasWorkspaceProps) {
  const { fitView } = useReactFlow();

  // Default to list/tree view on mobile viewports, canvas on desktop
  const [viewMode, setViewMode] = useState<CanvasViewMode>(() => {
    if (typeof window !== 'undefined' && window.innerWidth < 768) {
      return 'list';
    }
    return 'canvas';
  });

  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [selectedEdgeId, setSelectedEdgeId] = useState<string | null>(null);
  const [connectSourceId, setConnectSourceId] = useState<string | null>(null);

  const handleSelectEdge = useCallback((edgeId: string) => {
    setSelectedNodeId(null);
    setSelectedEdgeId(edgeId);
  }, []);

  // Official React Flow state hooks ensure node initialization, measured dimensions, selection, and dragging work cleanly
  const [nodes, setNodes, baseOnNodesChange] = useNodesState<StoryFlowNode>(
    buildFlowNodes(project, null)
  );
  const [edges, setEdges, baseOnEdgesChange] = useEdgesState<StoryFlowEdge>(
    buildFlowEdges(project, null, handleSelectEdge)
  );

  const lastProjectIdRef = useRef<string>(project.id);

  // Sync external project updates into React Flow state while preserving measured/initialized fields
  useEffect(() => {
    const projectSwitched = lastProjectIdRef.current !== project.id;
    lastProjectIdRef.current = project.id;

    if (projectSwitched) {
      setSelectedNodeId(null);
      setSelectedEdgeId(null);
      setConnectSourceId(null);
      setNodes(buildFlowNodes(project, null));
      setEdges(buildFlowEdges(project, null, handleSelectEdge));
      return;
    }

    setNodes((prev) => buildFlowNodes(project, selectedNodeId, prev));
  }, [project, selectedNodeId, setNodes, setEdges, handleSelectEdge]);

  useEffect(() => {
    setEdges(buildFlowEdges(project, selectedEdgeId, handleSelectEdge));
  }, [project.edges, selectedEdgeId, handleSelectEdge, setEdges]);

  // Refit view cleanly after switching back to canvas or switching project
  useEffect(() => {
    if (viewMode !== 'canvas' || project.nodes.length === 0) return;
    const rafId = window.requestAnimationFrame(() => {
      fitView({ padding: 0.22, duration: 200 });
    });
    return () => window.cancelAnimationFrame(rafId);
  }, [viewMode, project.id, fitView]);

  // Apply ALL React Flow changes (dimensions, position, select, remove, etc.) directly first, then persist settled positions
  const handleNodesChange: OnNodesChange<StoryFlowNode> = useCallback(
    (changes: NodeChangeset<StoryFlowNode>) => {
      baseOnNodesChange(changes);

      for (const change of changes.getByType('position')) {
        if (change.position && change.dragging === false) {
          onUpdateNode(change.id, { position: change.position });
        }
      }
    },
    [baseOnNodesChange, onUpdateNode]
  );

  const handleEdgesChange: OnEdgesChange<StoryFlowEdge> = useCallback(
    (changes: EdgeChangeset<StoryFlowEdge>) => {
      baseOnEdgesChange(changes);
    },
    [baseOnEdgesChange]
  );

  const handleNodeDragStop: OnNodeDrag<StoryFlowNode> = useCallback(
    (_event, draggedNode) => {
      onUpdateNode(draggedNode.id, { position: draggedNode.position });
    },
    [onUpdateNode]
  );

  const handleConnect = useCallback(
    (connection: Connection) => {
      if (!connection.source || !connection.target) return;
      if (connection.source === connection.target) return;
      onCreateEdge({
        source: connection.source,
        target: connection.target,
        sourceHandle: connection.sourceHandle,
        targetHandle: connection.targetHandle,
        note: '',
      });
    },
    [onCreateEdge]
  );

  const handleAddChapter = useCallback(() => {
    const created = onAddNode();
    setSelectedEdgeId(null);
    setSelectedNodeId(created.id);
    if (viewMode === 'canvas') {
      window.setTimeout(() => {
        fitView({ padding: 0.25, duration: 220 });
      }, 90);
    }
  }, [onAddNode, viewMode, fitView]);

  const selectedNode = useMemo(
    () => project.nodes.find((n) => n.id === selectedNodeId) ?? null,
    [project.nodes, selectedNodeId]
  );

  const selectedEdge = useMemo(
    () => project.edges.find((e) => e.id === selectedEdgeId) ?? null,
    [project.edges, selectedEdgeId]
  );

  const connectSourceNode = useMemo(
    () => project.nodes.find((n) => n.id === connectSourceId) ?? null,
    [project.nodes, connectSourceId]
  );

  const nodeMap = useMemo(
    () => new Map(project.nodes.map((n) => [n.id, n])),
    [project.nodes]
  );

  return (
    <div className="w-full">
      {/* Workspace Action Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-hairline)] bg-[var(--bg-surface)] px-4 py-2.5 md:px-10 lg:px-14">
        <div className="flex items-center gap-2">
          {/* Segmented View Toggle */}
          <div
            role="group"
            aria-label="Mode tampilan alur"
            className="inline-flex rounded-md border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-0.5"
          >
            <button
              type="button"
              onClick={() => setViewMode('canvas')}
              className={`inline-flex h-8 items-center gap-1.5 rounded-[4px] px-3 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                viewMode === 'canvas'
                  ? 'bg-[var(--bg-surface-subtle)] text-[var(--text-primary)]'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-secondary)]'
              }`}
            >
              <Network className="h-3.5 w-3.5" />
              <span>Kanvas</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('list')}
              className={`inline-flex h-8 items-center gap-1.5 rounded-[4px] px-3 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                viewMode === 'list'
                  ? 'bg-[var(--bg-surface-subtle)] text-[var(--text-primary)]'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-secondary)]'
              }`}
            >
              <ListTree className="h-3.5 w-3.5" />
              <span>Daftar / Tree</span>
            </button>
          </div>

          {viewMode === 'canvas' ? (
            <button
              type="button"
              onClick={() => fitView({ padding: 0.22, duration: 220 })}
              className="hidden h-9 items-center gap-1.5 rounded-md border border-[var(--border-hairline)] bg-transparent px-3 text-xs text-[var(--text-primary)] transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--bg-surface-subtle)] sm:inline-flex whitespace-nowrap shrink-0"
            >
              <Maximize2 className="h-3.5 w-3.5" />
              <span>Pusatkan</span>
            </button>
          ) : null}
        </div>

        <div className="flex items-center gap-3">
          <span className="hidden text-xs font-mono tabular-nums text-[var(--text-muted)] md:inline">
            {project.nodes.length} bab · {project.edges.length} jalur
          </span>
          <button
            type="button"
            onClick={handleAddChapter}
            className="inline-flex h-9 items-center gap-1.5 rounded-md bg-[var(--btn-primary-bg)] px-4 text-xs font-semibold text-[var(--btn-primary-fg)] transition-colors hover:bg-[var(--btn-primary-hover)] whitespace-nowrap shrink-0"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Tambah Bab</span>
          </button>
        </div>
      </div>

      {/* Explicit-Height Stage prevents ResizeObserver loop notifications */}
      <div className="relative flex h-[calc(100vh-236px)] min-h-[480px] w-full overflow-hidden">
        <div className="relative h-full w-full flex-1 overflow-hidden">
          {viewMode === 'canvas' ? (
            <div className="h-full w-full">
              <ReactFlow
                nodes={nodes}
                edges={edges}
                nodeTypes={NODE_TYPES}
                edgeTypes={EDGE_TYPES}
                onNodesChange={handleNodesChange}
                onEdgesChange={handleEdgesChange}
                onNodeDragStop={handleNodeDragStop}
                onConnect={handleConnect}
                connectionMode={ConnectionMode.Loose}
                onNodeClick={(_, node) => {
                  setSelectedEdgeId(null);
                  setSelectedNodeId(node.id);
                }}
                onEdgeClick={(_, edge) => {
                  setSelectedNodeId(null);
                  setSelectedEdgeId(edge.id);
                }}
                onPaneClick={() => {
                  setSelectedNodeId(null);
                  setSelectedEdgeId(null);
                }}
                fitView
                fitViewOptions={{ padding: 0.22 }}
                minZoom={0.25}
                maxZoom={1.75}
                deleteKeyCode={null}
              >
                <Background
                  variant={BackgroundVariant.Dots}
                  gap={24}
                  size={1.2}
                  color="var(--dot-color)"
                />
                <Controls position="bottom-left" showInteractive={false} />
              </ReactFlow>
            </div>
          ) : (
            <MobileTreeListView
              nodes={project.nodes}
              edges={project.edges}
              selectedNodeId={selectedNodeId}
              onSelectNode={(nodeId) => {
                setSelectedEdgeId(null);
                setSelectedNodeId(nodeId);
              }}
              onRequestConnect={(nodeId) => setConnectSourceId(nodeId)}
              onSelectEdge={handleSelectEdge}
              onAddNode={handleAddChapter}
            />
          )}

          {/* Empty Canvas State Overlay */}
          {viewMode === 'canvas' && project.nodes.length === 0 ? (
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center p-6">
              <div className="pointer-events-auto max-w-md rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-8 text-center">
                <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[var(--accent)]">
                  Kanvas Kosong
                </p>
                <h3 className="mt-2 font-serif text-3xl font-bold text-[var(--text-primary)]">
                  Mulai dari Bab Pertama
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[var(--text-muted)]">
                  Tambahkan kotak bab baru, seret untuk mengatur posisi, lalu tarik garis antartitik untuk membentuk alur linier maupun bercabang.
                </p>
                <button
                  type="button"
                  onClick={handleAddChapter}
                  className="mt-6 inline-flex h-10 items-center gap-2 rounded-md bg-[var(--btn-primary-bg)] px-5 text-xs font-semibold text-[var(--btn-primary-fg)] hover:bg-[var(--btn-primary-hover)] whitespace-nowrap"
                >
                  <Plus className="h-4 w-4" />
                  <span>Tambah Bab</span>
                </button>
              </div>
            </div>
          ) : null}
        </div>

        {/* Desktop Docked Inspector / Mobile Bottom Sheet */}
        <NodeInspectorPanel
          node={selectedNode}
          projectTitle={project.title}
          allNodes={project.nodes}
          edges={project.edges}
          characters={project.characters}
          locations={project.locations}
          cloudStatus={cloudStatus}
          onClose={() => setSelectedNodeId(null)}
          onUpdateNode={onUpdateNode}
          onDeleteNode={onDeleteNode}
          onAddLocation={onAddLocation}
          onRequestConnect={(nodeId) => setConnectSourceId(nodeId)}
          onSelectEdge={handleSelectEdge}
          onOpenCharactersTab={onOpenCharactersTab}
          onSaveNodeVersion={onSaveNodeVersion}
          onDeleteNodeVersion={onDeleteNodeVersion}
          onApplyAiExtraction={onApplyAiExtraction}
          onOpenSettings={onOpenSettings}
        />
      </div>

      {/* Edge Note Modal */}
      <EdgeNoteModal
        edge={selectedEdge}
        sourceNode={selectedEdge ? nodeMap.get(selectedEdge.source) : undefined}
        targetNode={selectedEdge ? nodeMap.get(selectedEdge.target) : undefined}
        onClose={() => setSelectedEdgeId(null)}
        onSave={onUpdateEdgeNote}
        onDelete={onDeleteEdge}
      />

      {/* Connect Node Modal */}
      <ConnectNodeModal
        sourceNode={connectSourceNode}
        nodes={project.nodes}
        edges={project.edges}
        onClose={() => setConnectSourceId(null)}
        onConnect={(source, target, note) =>
          onCreateEdge({
            source,
            target,
            sourceHandle: 'right',
            targetHandle: 'left',
            note,
          })
        }
      />
    </div>
  );
}

export function CanvasWorkspace(props: CanvasWorkspaceProps) {
  return (
    <ReactFlowProvider>
      <CanvasWorkspaceInner {...props} />
    </ReactFlowProvider>
  );
}
