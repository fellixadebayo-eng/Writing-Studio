import React, { useEffect, useState } from 'react';
import {
  FileText,
  Loader2,
  Trash2,
  X,
} from 'lucide-react';
import {
  AiExtractionResult,
  Character,
  Location,
  StoryEdge,
  StoryNode,
} from '../types';
import { CloudSyncStatus, StoryNodePatch } from '../hooks/useProjects';
import { formatShortDate } from '../utils/storage';
import { exportChapterToDocx } from '../utils/exportDocx';
import { NodeMetadataTags } from './NodeMetadataTags';
import { NodeOutgoingLinks } from './NodeOutgoingLinks';
import { ManuscriptEditor } from './ManuscriptEditor';
import { AiPreviewModal } from './AiPreviewModal';

interface NodeInspectorPanelProps {
  node: StoryNode | null;
  projectTitle?: string;
  allNodes: StoryNode[];
  edges: StoryEdge[];
  characters: Character[];
  locations: Location[];
  cloudStatus?: CloudSyncStatus;
  onClose: () => void;
  onUpdateNode: (nodeId: string, patch: StoryNodePatch) => void;
  onDeleteNode: (nodeId: string) => void;
  onAddLocation: (input: { name: string }) => Location | null;
  onRequestConnect: (nodeId: string) => void;
  onSelectEdge: (edgeId: string) => void;
  onOpenCharactersTab?: () => void;
  onSaveNodeVersion?: (nodeId: string, content: string, label?: string) => void;
  onDeleteNodeVersion?: (nodeId: string, versionId: string) => void;
  onApplyAiExtraction?: (nodeId: string, result: AiExtractionResult) => void;
  onOpenSettings?: () => void;
  isOverlay?: boolean;
}

type InspectorTab = 'detail' | 'history';

export function NodeInspectorPanel({
  node,
  projectTitle,
  allNodes,
  edges,
  characters,
  locations,
  cloudStatus,
  onClose,
  onUpdateNode,
  onDeleteNode,
  onAddLocation,
  onRequestConnect,
  onSelectEdge,
  onOpenCharactersTab,
  onSaveNodeVersion,
  onDeleteNodeVersion,
  onApplyAiExtraction,
  onOpenSettings,
  isOverlay = false,
}: NodeInspectorPanelProps) {
  const [activeTab, setActiveTab] = useState<InspectorTab>('detail');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [aiPreviewData, setAiPreviewData] = useState<AiExtractionResult | null>(
    null
  );
  const [isExportingDocx, setIsExportingDocx] = useState(false);
  const [detailToast, setDetailToast] = useState<string | null>(null);

  useEffect(() => {
    setActiveTab('detail');
    setConfirmDelete(false);
    setAiPreviewData(null);
    setDetailToast(null);
  }, [node?.id]);

  useEffect(() => {
    if (!node || aiPreviewData) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [node, aiPreviewData, onClose]);

  const handleQuickExportChapter = async () => {
    if (!node) return;
    setIsExportingDocx(true);
    setDetailToast(null);
    try {
      await exportChapterToDocx(node, projectTitle);
    } catch {
      setDetailToast('Gagal mengekspor bab ke format .docx.');
    } finally {
      setIsExportingDocx(false);
    }
  };

  if (!node) return null;

  const outgoingEdges = edges.filter((e) => e.source === node.id);
  const nodeMap = new Map(allNodes.map((n) => [n.id, n]));

  const content = (
    <div className="flex h-full min-h-0 flex-col bg-[var(--bg-surface)] text-[var(--text-primary)]">
      {/* Mobile drag indicator */}
      <div className="flex justify-center pt-2.5 lg:hidden">
        <span className="h-1 w-10 rounded-full bg-[var(--border-strong)]" />
      </div>

      {/* Header */}
      <div className="flex items-start justify-between gap-3 border-b border-[var(--border-hairline)] px-5 py-4">
        <div className="min-w-0">
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[var(--accent)]">
            Bab {String(node.orderIndex).padStart(2, '0')}
            {node.timelineLabel ? ` · ${node.timelineLabel}` : ''}
          </p>
          <h2 className="mt-1 truncate font-serif text-2xl font-bold leading-tight text-[var(--text-primary)]">
            {node.title || 'Bab Tanpa Judul'}
          </h2>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Tutup panel detail bab"
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-[var(--border-hairline)] text-[var(--text-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Sub-tabs */}
      <div className="flex border-b border-[var(--border-hairline)] px-5">
        <button
          type="button"
          onClick={() => setActiveTab('detail')}
          className={`relative py-3 pr-5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
            activeTab === 'detail'
              ? 'text-[var(--text-primary)]'
              : 'text-[var(--text-muted)] hover:text-[var(--text-secondary)]'
          }`}
        >
          Detail Bab
          {activeTab === 'detail' ? (
            <span className="absolute inset-x-0 bottom-0 h-[1.5px] bg-[var(--accent)]" />
          ) : null}
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('history')}
          className={`relative py-3 px-4 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
            activeTab === 'history'
              ? 'text-[var(--text-primary)]'
              : 'text-[var(--text-muted)] hover:text-[var(--text-secondary)]'
          }`}
        >
          Naskah
          {activeTab === 'history' ? (
            <span className="absolute inset-x-0 bottom-0 h-[1.5px] bg-[var(--accent)]" />
          ) : null}
        </button>
      </div>

      {/* Scrollable body */}
      <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5">
        {activeTab === 'detail' ? (
          <div className="space-y-5">
            <div>
              <label
                htmlFor="node-title-input"
                className="block text-xs font-medium text-[var(--text-secondary)]"
              >
                Judul Bab
              </label>
              <input
                id="node-title-input"
                type="text"
                value={node.title}
                onChange={(e) => onUpdateNode(node.id, { title: e.target.value })}
                placeholder="Masukkan judul bab"
                className="mt-2 h-10 w-full border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <label
                  htmlFor="node-order-input"
                  className="block text-xs font-medium text-[var(--text-secondary)]"
                >
                  Nomor Urut
                </label>
                <input
                  id="node-order-input"
                  type="number"
                  min={1}
                  step={1}
                  value={node.orderIndex}
                  onChange={(e) => {
                    const parsed = Number.parseInt(e.target.value, 10);
                    onUpdateNode(node.id, {
                      orderIndex: Number.isNaN(parsed) || parsed < 1 ? 1 : parsed,
                    });
                  }}
                  className="mt-2 h-10 w-full border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 font-mono text-sm tabular-nums text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
                />
              </div>

              <div className="sm:col-span-2">
                <label
                  htmlFor="node-time-input"
                  className="block text-xs font-medium text-[var(--text-secondary)]"
                >
                  Penanda Waktu
                </label>
                <input
                  id="node-time-input"
                  type="text"
                  value={node.timelineLabel}
                  onChange={(e) =>
                    onUpdateNode(node.id, { timelineLabel: e.target.value })
                  }
                  placeholder="Contoh: Oktober 1918 · Pagi"
                  className="mt-2 h-10 w-full border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none"
                />
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <button
                type="button"
                onClick={handleQuickExportChapter}
                disabled={isExportingDocx}
                className="inline-flex h-9 w-full items-center justify-center gap-2 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-4 text-xs font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--bg-surface-subtle)] disabled:opacity-60 whitespace-nowrap"
              >
                {isExportingDocx ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <FileText className="h-3.5 w-3.5 text-[var(--accent)]" />
                )}
                <span>Export Bab Ini (.docx)</span>
              </button>
              {detailToast ? (
                <p className="text-xs text-[var(--danger)]">{detailToast}</p>
              ) : null}
            </div>

            <div>
              <label
                htmlFor="node-synopsis-input"
                className="block text-xs font-medium text-[var(--text-secondary)]"
              >
                Sinopsis Singkat
              </label>
              <textarea
                id="node-synopsis-input"
                rows={4}
                value={node.synopsis}
                onChange={(e) =>
                  onUpdateNode(node.id, { synopsis: e.target.value })
                }
                placeholder="Ringkasan kejadian utama, konflik, atau tujuan adegan dalam bab ini..."
                className="mt-2 w-full resize-y border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-sm leading-relaxed text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none"
              />
            </div>

            {/* Metadata Tagging: Tokoh & Lokasi */}
            <NodeMetadataTags
              selectedCharacterIds={node.characterIds}
              selectedLocationIds={node.locationIds}
              characters={characters}
              locations={locations}
              onChangeCharacterIds={(characterIds) =>
                onUpdateNode(node.id, { characterIds })
              }
              onChangeLocationIds={(locationIds) =>
                onUpdateNode(node.id, { locationIds })
              }
              onAddLocation={onAddLocation}
              onOpenCharactersTab={onOpenCharactersTab}
            />

            <NodeOutgoingLinks
              nodeId={node.id}
              outgoingEdges={outgoingEdges}
              nodeMap={nodeMap}
              onRequestConnect={onRequestConnect}
              onSelectEdge={onSelectEdge}
            />
          </div>
        ) : (
          <ManuscriptEditor
            node={node}
            projectTitle={projectTitle}
            characters={characters}
            locations={locations}
            cloudStatus={cloudStatus}
            onCommitManuscript={(text) =>
              onUpdateNode(node.id, { manuscript: text })
            }
            onSaveVersion={(content, label) => {
              onSaveNodeVersion?.(node.id, content, label);
            }}
            onDeleteVersion={(versionId) => {
              onDeleteNodeVersion?.(node.id, versionId);
            }}
            onAiExtracted={(result) => setAiPreviewData(result)}
            onOpenSettings={onOpenSettings}
          />
        )}
      </div>

      {/* Footer Danger Zone */}
      <div className="flex items-center justify-between gap-3 border-t border-[var(--border-hairline)] px-5 py-3.5">
        <span className="font-mono text-[11px] tabular-nums text-[var(--text-muted)]">
          Diperbarui {formatShortDate(node.updatedAt)}
        </span>

        {confirmDelete ? (
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setConfirmDelete(false)}
              className="text-xs text-[var(--text-muted)] hover:text-[var(--text-primary)] whitespace-nowrap"
            >
              Batal
            </button>
            <button
              type="button"
              onClick={() => {
                onDeleteNode(node.id);
                onClose();
              }}
              className="bg-[var(--danger)] px-3 py-1.5 text-xs font-medium text-white whitespace-nowrap shrink-0"
            >
              Hapus Bab
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setConfirmDelete(true)}
            className="inline-flex items-center gap-1.5 text-xs text-[var(--text-muted)] transition-colors hover:text-[var(--danger)] whitespace-nowrap shrink-0"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span>Hapus Bab</span>
          </button>
        )}
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Docked Right Side Panel or Overlay Drawer */}
      {isOverlay ? (
        <div
          className="fixed inset-0 z-40 hidden justify-end bg-black/50 backdrop-blur-[1px] lg:flex"
          onClick={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
        >
          <aside
            role="dialog"
            aria-modal="true"
            aria-label="Panel detail bab"
            className="animate-panel-in flex h-full w-[400px] shrink-0 flex-col border-l border-[var(--border-hairline)] xl:w-[430px]"
          >
            {content}
          </aside>
        </div>
      ) : (
        <aside
          aria-label="Panel detail bab"
          className="animate-panel-in hidden h-full w-[380px] shrink-0 border-l border-[var(--border-hairline)] lg:block xl:w-[410px]"
        >
          {content}
        </aside>
      )}

      {/* Mobile Bottom Sheet Overlay */}
      <div
        className="fixed inset-0 z-40 flex items-end bg-black/55 backdrop-blur-[2px] lg:hidden"
        onClick={(e) => {
          if (e.target === e.currentTarget) onClose();
        }}
      >
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Detail bab"
          className="animate-sheet-up flex max-h-[86vh] w-full flex-col overflow-hidden border-t border-[var(--border-hairline)] bg-[var(--bg-surface)]"
        >
          {content}
        </div>
      </div>
      {/* AI Extraction Preview & Confirmation Modal */}
      <AiPreviewModal
        isOpen={aiPreviewData !== null}
        chapterTitle={node.title}
        initialResult={aiPreviewData}
        existingCharacters={characters}
        existingLocations={locations}
        onClose={() => setAiPreviewData(null)}
        onConfirm={(confirmed) => {
          onApplyAiExtraction?.(node.id, confirmed);
          setAiPreviewData(null);
          setActiveTab('detail');
        }}
      />
    </>
  );
}
