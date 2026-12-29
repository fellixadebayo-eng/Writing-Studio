import React, { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, FileText, Loader2, Settings } from 'lucide-react';
import {
  AiExtractionResult,
  Character,
  CharacterCategory,
  Location,
  Project,
  RelationshipLog,
  StoryNode,
  ThemeMode,
  WorkspaceTab,
} from '../types';
import { CloudSyncStatus, StoryNodePatch } from '../hooks/useProjects';
import { exportFullManuscriptToDocx } from '../utils/exportDocx';
import { CanvasWorkspace } from './CanvasWorkspace';
import { TimelineTab } from './TimelineTab';
import { CharactersTab } from './CharactersTab';
import { RelationsTab } from './RelationsTab';
import { NodeInspectorPanel } from './NodeInspectorPanel';
import { EdgeNoteModal } from './EdgeNoteModal';
import { ConnectNodeModal } from './ConnectNodeModal';
import { SettingsModal } from './SettingsModal';
import { CloudSyncBadge } from './CloudSyncBadge';

interface ProjectWorkspaceProps {
  project: Project;
  activeTab: WorkspaceTab;
  theme: ThemeMode;
  userEmail?: string | null;
  cloudStatus: CloudSyncStatus;
  cloudError?: string | null;
  isLocalFallback?: boolean;
  localBackupCount?: number;
  onMigrateFromLocal: () => Promise<{ ok: boolean; count: number; error?: string }>;
  onRefreshFromCloud: () => Promise<void>;
  onLogout: () => Promise<void>;
  onToggleTheme: () => void;
  onChangeTab: (tab: WorkspaceTab) => void;
  onBackToDashboard: () => void;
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
  onUpdateEdge: (
    edgeId: string,
    patch: {
      source: string;
      target: string;
      sourceHandle?: string | null;
      targetHandle?: string | null;
    }
  ) => void;
  onUpdateEdgeNote: (edgeId: string, note: string) => void;
  onDeleteEdge: (edgeId: string) => void;
  onAddCharacter: (input: {
    name: string;
    aliases: string[];
    category: CharacterCategory;
    traits: string[];
    backstory: string;
  }) => void;
  onUpdateCharacter: (
    characterId: string,
    patch: Partial<
      Pick<Character, 'name' | 'aliases' | 'category' | 'traits' | 'backstory'>
    >
  ) => void;
  onDeleteCharacter: (characterId: string) => void;
  onAddLocation: (input: {
    name: string;
    region?: string;
    description?: string;
    significance?: string;
  }) => Location | null;
  onUpdateLocation: (
    locationId: string,
    patch: Partial<
      Pick<Location, 'name' | 'region' | 'description' | 'significance'>
    >
  ) => void;
  onDeleteLocation: (locationId: string) => void;
  onAddRelationshipLog: (input: {
    nodeId: string;
    fromCharacterId: string;
    toCharacterId: string;
    relationType: string;
    dynamicLabel?: string;
    summary: string;
  }) => void;
  onUpdateRelationshipLog: (
    logId: string,
    patch: Partial<
      Pick<
        RelationshipLog,
        | 'nodeId'
        | 'fromCharacterId'
        | 'toCharacterId'
        | 'relationType'
        | 'dynamicLabel'
        | 'summary'
      >
    >
  ) => void;
  onDeleteRelationshipLog: (logId: string) => void;
  onSaveNodeVersion: (nodeId: string, content: string, label?: string) => void;
  onDeleteNodeVersion: (nodeId: string, versionId: string) => void;
  onApplyAiExtraction: (nodeId: string, result: AiExtractionResult) => void;
  onImportProjects: (incoming: Project[], mode: 'merge' | 'replace') => void;
}

const WORKSPACE_TABS: Array<{ id: WorkspaceTab; label: string }> = [
  { id: 'kanvas', label: 'Kanvas' },
  { id: 'timeline', label: 'Timeline' },
  { id: 'tokoh', label: 'Tokoh' },
  { id: 'relasi', label: 'Relasi' },
];

export function ProjectWorkspace({
  project,
  activeTab,
  userEmail,
  cloudStatus,
  cloudError,
  isLocalFallback = false,
  localBackupCount = 0,
  onMigrateFromLocal,
  onRefreshFromCloud,
  onLogout,
  onChangeTab,
  onBackToDashboard,
  onAddNode,
  onUpdateNode,
  onDeleteNode,
  onCreateEdge,
  onUpdateEdge,
  onUpdateEdgeNote,
  onDeleteEdge,
  onAddCharacter,
  onUpdateCharacter,
  onDeleteCharacter,
  onAddLocation,
  onUpdateLocation,
  onDeleteLocation,
  onAddRelationshipLog,
  onUpdateRelationshipLog,
  onDeleteRelationshipLog,
  onSaveNodeVersion,
  onDeleteNodeVersion,
  onApplyAiExtraction,
  onImportProjects,
}: ProjectWorkspaceProps) {
  // Overlay inspector state for opening chapter details from Timeline, Tokoh, or Relasi tabs
  const [drawerNodeId, setDrawerNodeId] = useState<string | null>(null);
  const [drawerEdgeId, setDrawerEdgeId] = useState<string | null>(null);
  const [drawerConnectSourceId, setDrawerConnectSourceId] = useState<string | null>(null);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isExportingAll, setIsExportingAll] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);

  useEffect(() => {
    setDrawerNodeId(null);
    setDrawerEdgeId(null);
    setDrawerConnectSourceId(null);
    setExportError(null);
  }, [project.id, activeTab]);

  const handleExportFullManuscript = async () => {
    setExportError(null);
    setIsExportingAll(true);
    try {
      await exportFullManuscriptToDocx(project);
    } catch {
      setExportError('Gagal mengekspor seluruh naskah ke .docx.');
    } finally {
      setIsExportingAll(false);
    }
  };

  const drawerNode = useMemo(
    () => project.nodes.find((n) => n.id === drawerNodeId) ?? null,
    [project.nodes, drawerNodeId]
  );

  const drawerEdge = useMemo(
    () => project.edges.find((e) => e.id === drawerEdgeId) ?? null,
    [project.edges, drawerEdgeId]
  );

  const drawerConnectSourceNode = useMemo(
    () => project.nodes.find((n) => n.id === drawerConnectSourceId) ?? null,
    [project.nodes, drawerConnectSourceId]
  );

  const nodeMap = useMemo(
    () => new Map(project.nodes.map((n) => [n.id, n])),
    [project.nodes]
  );

  const handleOpenNodeDetail = (nodeId: string) => {
    setDrawerEdgeId(null);
    setDrawerNodeId(nodeId);
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] w-full">
      {/* Project Sub-Header */}
      <div className="border-b border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-4 pt-5 md:px-10 lg:px-14">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3 md:gap-4">
            <button
              type="button"
              onClick={onBackToDashboard}
              className="inline-flex h-9 items-center gap-1.5 rounded-md border border-[var(--border-hairline)] bg-transparent px-3 text-xs font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--bg-surface-subtle)] whitespace-nowrap shrink-0"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Semua Proyek</span>
              <span className="sm:hidden">Kembali</span>
            </button>

            <div className="min-w-0">
              <div className="flex items-center gap-2 text-[11px] text-[var(--text-muted)]">
                <span className="truncate font-semibold uppercase tracking-[0.16em] text-[var(--accent)]">
                  {project.genre || 'Umum'}
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums whitespace-nowrap shrink-0">
                  {project.nodes.length} bab
                </span>
              </div>
              <h1 className="truncate font-serif text-xl font-bold leading-tight tracking-tight text-[var(--text-primary)] sm:text-2xl">
                {project.title}
              </h1>
            </div>
          </div>

          {/* Right sub-header utilities: Cloud Status, Export .docx & Settings */}
          <div className="flex items-center gap-3 shrink-0">
            <div className="hidden sm:block">
              <CloudSyncBadge
                status={cloudStatus}
                error={cloudError}
                isLocalFallback={isLocalFallback}
                onRetry={() => void onRefreshFromCloud()}
              />
            </div>

            <button
              type="button"
              onClick={handleExportFullManuscript}
              disabled={isExportingAll}
              className="inline-flex h-9 items-center gap-1.5 rounded-md border border-[var(--border-hairline)] bg-transparent px-3 text-xs font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--bg-surface-subtle)] disabled:opacity-60 whitespace-nowrap shrink-0"
            >
              {isExportingAll ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <FileText className="h-3.5 w-3.5 text-[var(--accent)]" />
              )}
              <span className="hidden md:inline">Export Seluruh Naskah (.docx)</span>
              <span className="md:hidden">Export .docx</span>
            </button>

            <button
              type="button"
              onClick={() => setIsSettingsOpen(true)}
              aria-label="Buka pengaturan workspace"
              title="Settings"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-[var(--border-hairline)] bg-transparent text-[var(--text-secondary)] transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--bg-surface-subtle)] hover:text-[var(--text-primary)]"
            >
              <Settings className="h-4 w-4" />
            </button>
          </div>
        </div>
        {exportError ? (
          <p className="mt-2 text-xs text-[var(--danger)]">{exportError}</p>
        ) : null}

        {/* Sub-header Tabs */}
        <div
          role="tablist"
          aria-label="Navigasi ruang kerja proyek"
          className="mt-4 flex items-center gap-6 overflow-x-auto"
        >
          {WORKSPACE_TABS.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                role="tab"
                type="button"
                aria-selected={isActive}
                onClick={() => onChangeTab(tab.id)}
                className={`relative pb-3 text-xs font-medium tracking-wide transition-colors whitespace-nowrap shrink-0 ${
                  isActive
                    ? 'text-[var(--text-primary)]'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-secondary)]'
                }`}
              >
                {tab.label}
                {isActive ? (
                  <span className="absolute inset-x-0 bottom-0 h-[2px] bg-[var(--accent)]" />
                ) : null}
              </button>
            );
          })}
        </div>
      </div>

      {/* Tab Body */}
      <div className="w-full">
        {activeTab === 'kanvas' ? (
          <CanvasWorkspace
            project={project}
            cloudStatus={cloudStatus}
            onAddNode={onAddNode}
            onUpdateNode={onUpdateNode}
            onDeleteNode={onDeleteNode}
            onCreateEdge={onCreateEdge}
            onUpdateEdge={onUpdateEdge}
            onUpdateEdgeNote={onUpdateEdgeNote}
            onDeleteEdge={onDeleteEdge}
            onAddLocation={onAddLocation}
            onOpenCharactersTab={() => onChangeTab('tokoh')}
            onSaveNodeVersion={onSaveNodeVersion}
            onDeleteNodeVersion={onDeleteNodeVersion}
            onApplyAiExtraction={onApplyAiExtraction}
            onOpenSettings={() => setIsSettingsOpen(true)}
          />
        ) : activeTab === 'timeline' ? (
          <TimelineTab
            project={project}
            onOpenNodeDetail={handleOpenNodeDetail}
          />
        ) : activeTab === 'tokoh' ? (
          <CharactersTab
            project={project}
            onAddCharacter={onAddCharacter}
            onUpdateCharacter={onUpdateCharacter}
            onDeleteCharacter={onDeleteCharacter}
            onAddLocation={onAddLocation}
            onUpdateLocation={onUpdateLocation}
            onDeleteLocation={onDeleteLocation}
            onOpenNodeDetail={handleOpenNodeDetail}
          />
        ) : (
          <RelationsTab
            project={project}
            onAddRelationshipLog={onAddRelationshipLog}
            onUpdateRelationshipLog={onUpdateRelationshipLog}
            onDeleteRelationshipLog={onDeleteRelationshipLog}
            onOpenNodeDetail={handleOpenNodeDetail}
            onOpenCharactersTab={() => onChangeTab('tokoh')}
          />
        )}
      </div>

      {/* Shared Node Detail Drawer / Mobile Sheet for non-Kanvas tabs */}
      {activeTab !== 'kanvas' ? (
        <>
          <NodeInspectorPanel
            isOverlay
            node={drawerNode}
            projectTitle={project.title}
            allNodes={project.nodes}
            edges={project.edges}
            characters={project.characters}
            locations={project.locations}
            cloudStatus={cloudStatus}
            onClose={() => setDrawerNodeId(null)}
            onUpdateNode={onUpdateNode}
            onDeleteNode={onDeleteNode}
            onAddLocation={onAddLocation}
            onRequestConnect={(nodeId) => setDrawerConnectSourceId(nodeId)}
            onSelectEdge={(edgeId) => {
              setDrawerNodeId(null);
              setDrawerEdgeId(edgeId);
            }}
            onOpenCharactersTab={
              activeTab !== 'tokoh' ? () => onChangeTab('tokoh') : undefined
            }
            onSaveNodeVersion={onSaveNodeVersion}
            onDeleteNodeVersion={onDeleteNodeVersion}
            onApplyAiExtraction={onApplyAiExtraction}
            onOpenSettings={() => setIsSettingsOpen(true)}
          />

          <EdgeNoteModal
            edge={drawerEdge}
            sourceNode={drawerEdge ? nodeMap.get(drawerEdge.source) : undefined}
            targetNode={drawerEdge ? nodeMap.get(drawerEdge.target) : undefined}
            onClose={() => setDrawerEdgeId(null)}
            onSave={onUpdateEdgeNote}
            onDelete={onDeleteEdge}
          />

          <ConnectNodeModal
            sourceNode={drawerConnectSourceNode}
            nodes={project.nodes}
            edges={project.edges}
            onClose={() => setDrawerConnectSourceId(null)}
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
        </>
      ) : null}

      {/* Workspace Settings Modal (Cloud, Logout, BYOK Gemini Key + Backup JSON) */}
      <SettingsModal
        isOpen={isSettingsOpen}
        project={project}
        userEmail={userEmail}
        isLocalFallback={isLocalFallback}
        localBackupCount={localBackupCount}
        onMigrateFromLocal={onMigrateFromLocal}
        onRefreshFromCloud={onRefreshFromCloud}
        onLogout={onLogout}
        onClose={() => setIsSettingsOpen(false)}
        onImportProjects={onImportProjects}
      />
    </div>
  );
}
