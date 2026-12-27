import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  GitCompareArrows,
  Pencil,
  Plus,
  Trash2,
} from 'lucide-react';
import { Project, RelationshipLog } from '../types';
import { sortNodesByOrder } from '../utils/storage';
import {
  makePairKey,
  sortRelationshipLogsChronologically,
} from '../utils/storyMeta';
import { RelationLogForm } from './RelationLogForm';

interface RelationsTabProps {
  project: Project;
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
  onOpenNodeDetail: (nodeId: string) => void;
  onOpenCharactersTab: () => void;
}

type RelationViewMode = 'summary' | 'evolution';

export function RelationsTab({
  project,
  onAddRelationshipLog,
  onUpdateRelationshipLog,
  onDeleteRelationshipLog,
  onOpenNodeDetail,
  onOpenCharactersTab,
}: RelationsTabProps) {
  const [viewMode, setViewMode] = useState<RelationViewMode>('summary');
  const [selectedPairKey, setSelectedPairKey] = useState<string>('all');
  const [formOpen, setFormOpen] = useState(false);
  const [editingLog, setEditingLog] = useState<RelationshipLog | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const orderedNodes = useMemo(
    () => sortNodesByOrder(project.nodes),
    [project.nodes]
  );
  const nodeMap = useMemo(
    () => new Map(project.nodes.map((n) => [n.id, n])),
    [project.nodes]
  );
  const charMap = useMemo(
    () => new Map(project.characters.map((c) => [c.id, c])),
    [project.characters]
  );

  const chronologicalLogs = useMemo(
    () => sortRelationshipLogsChronologically(project.relationshipLogs, project.nodes),
    [project.relationshipLogs, project.nodes]
  );

  const summaryRows = useMemo(() => {
    const latestByPair = new Map<string, RelationshipLog>();
    const countByPair = new Map<string, number>();

    for (const log of chronologicalLogs) {
      const pairKey = makePairKey(log.fromCharacterId, log.toCharacterId);
      latestByPair.set(pairKey, log);
      countByPair.set(pairKey, (countByPair.get(pairKey) ?? 0) + 1);
    }

    return Array.from(latestByPair.entries()).map(([pairKey, latestLog]) => ({
      pairKey,
      latestLog,
      totalChanges: countByPair.get(pairKey) ?? 1,
      charA: charMap.get(latestLog.fromCharacterId),
      charB: charMap.get(latestLog.toCharacterId),
      node: nodeMap.get(latestLog.nodeId),
    }));
  }, [chronologicalLogs, charMap, nodeMap]);

  const filteredLogs = useMemo(() => {
    if (selectedPairKey === 'all') return chronologicalLogs;
    return chronologicalLogs.filter(
      (log) => makePairKey(log.fromCharacterId, log.toCharacterId) === selectedPairKey
    );
  }, [chronologicalLogs, selectedPairKey]);

  const canCreateLog = project.characters.length >= 2 && project.nodes.length >= 1;

  const defaultPairIds = useMemo(() => {
    if (selectedPairKey !== 'all') {
      const [idA, idB] = selectedPairKey.split('::');
      if (idA && idB) return [idA, idB];
    }
    return [project.characters[0]?.id ?? '', project.characters[1]?.id ?? ''];
  }, [selectedPairKey, project.characters]);

  const openCreateForm = () => {
    setEditingLog(null);
    setViewMode('evolution');
    setFormOpen(true);
  };

  const openEditForm = (log: RelationshipLog) => {
    setEditingLog(log);
    setViewMode('evolution');
    setFormOpen(true);
  };

  const handleSubmitForm = (input: {
    nodeId: string;
    fromCharacterId: string;
    toCharacterId: string;
    relationType: string;
    dynamicLabel: string;
    summary: string;
  }) => {
    if (editingLog) {
      onUpdateRelationshipLog(editingLog.id, input);
    } else {
      onAddRelationshipLog(input);
    }
  };

  const handleInspectPair = (pairKey: string) => {
    setSelectedPairKey(pairKey);
    setViewMode('evolution');
  };

  return (
    <div className="w-full px-4 py-8 md:px-10 md:py-12 lg:px-14">
      <div className="mx-auto max-w-6xl space-y-8 pb-16">
        {/* Header */}
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--border-hairline)] pb-5">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[var(--accent)]">
              Dinamika Naratif
            </p>
            <h2 className="mt-1.5 font-serif text-3xl font-bold tracking-tight text-[var(--text-primary)]">
              Relasi Antartokoh
            </h2>
            <p className="mt-1.5 max-w-2xl text-sm text-[var(--text-muted)]">
              Pantau status hubungan terkini dalam tabel ringkasan atau telusuri perubahan hubungan antar pasangan tokoh dari bab ke bab.
            </p>
          </div>

          <button
            type="button"
            disabled={!canCreateLog}
            onClick={openCreateForm}
            className="inline-flex h-10 items-center gap-2 rounded-sm bg-[var(--btn-primary-bg)] px-4 text-xs font-semibold text-[var(--btn-primary-fg)] transition-colors hover:bg-[var(--btn-primary-hover)] disabled:cursor-not-allowed disabled:opacity-45 whitespace-nowrap shrink-0"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Tambah Entri Relasi</span>
          </button>
        </div>

        {/* Toggle & Pair Filter Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div
            role="group"
            aria-label="Mode tampilan relasi"
            className="inline-flex rounded-sm border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-0.5"
          >
            <button
              type="button"
              onClick={() => setViewMode('summary')}
              className={`inline-flex h-9 items-center px-4 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                viewMode === 'summary'
                  ? 'bg-[var(--bg-surface-subtle)] text-[var(--text-primary)]'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-secondary)]'
              }`}
            >
              Tabel Ringkasan
            </button>
            <button
              type="button"
              onClick={() => setViewMode('evolution')}
              className={`inline-flex h-9 items-center px-4 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                viewMode === 'evolution'
                  ? 'bg-[var(--bg-surface-subtle)] text-[var(--text-primary)]'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-secondary)]'
              }`}
            >
              Evolusi per Bab
            </button>
          </div>

          {viewMode === 'evolution' && summaryRows.length > 0 ? (
            <div className="flex items-center gap-2">
              <label htmlFor="rel-pair-filter" className="sr-only">
                Filter pasangan tokoh
              </label>
              <select
                id="rel-pair-filter"
                value={selectedPairKey}
                onChange={(e) => setSelectedPairKey(e.target.value)}
                className="h-9 border border-[var(--border-hairline)] bg-[var(--bg-surface)] px-3 text-xs text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
              >
                <option value="all">Semua Pasangan Tokoh</option>
                {summaryRows.map((row) => (
                  <option key={row.pairKey} value={row.pairKey}>
                    {(row.charA?.name ?? 'Tokoh')} &amp; {(row.charB?.name ?? 'Tokoh')}
                  </option>
                ))}
              </select>
              {selectedPairKey !== 'all' ? (
                <button
                  type="button"
                  onClick={() => setSelectedPairKey('all')}
                  className="text-xs text-[var(--accent)] hover:underline whitespace-nowrap"
                >
                  Reset
                </button>
              ) : null}
            </div>
          ) : null}
        </div>

        {!canCreateLog ? (
          <div className="border border-dashed border-[var(--border-hairline)] bg-[var(--bg-surface)] px-6 py-12 text-center">
            <GitCompareArrows className="mx-auto h-6 w-6 text-[var(--text-muted)]" />
            <h3 className="mt-4 font-serif text-2xl font-bold text-[var(--text-primary)]">
              Siapkan Minimal Dua Tokoh &amp; Satu Bab
            </h3>
            <p className="mx-auto mt-2 max-w-md text-sm text-[var(--text-muted)]">
              {project.characters.length < 2
                ? 'Tambahkan setidaknya dua profil tokoh di tab Tokoh agar dapat mencatat hubungan antartokoh.'
                : 'Tambahkan minimal satu bab di Kanvas untuk menautkan perubahan hubungan.'}
            </p>
            {project.characters.length < 2 ? (
              <button
                type="button"
                onClick={onOpenCharactersTab}
                className="mt-6 inline-flex h-10 items-center rounded-sm bg-[var(--btn-primary-bg)] px-5 text-xs font-semibold text-[var(--btn-primary-fg)] hover:bg-[var(--btn-primary-hover)]"
              >
                Buka Tab Tokoh
              </button>
            ) : null}
          </div>
        ) : (
          <>
            <RelationLogForm
              isOpen={formOpen && viewMode === 'evolution'}
              editingLog={editingLog}
              orderedNodes={orderedNodes}
              characters={project.characters}
              defaultNodeId={orderedNodes[0]?.id ?? ''}
              defaultFromCharId={defaultPairIds[0]}
              defaultToCharId={defaultPairIds[1]}
              onClose={() => {
                setFormOpen(false);
                setEditingLog(null);
              }}
              onSubmit={handleSubmitForm}
            />

            {viewMode === 'summary' ? (
              summaryRows.length === 0 ? (
                <div className="border border-dashed border-[var(--border-hairline)] bg-[var(--bg-surface)] px-6 py-14 text-center">
                  <GitCompareArrows className="mx-auto h-6 w-6 text-[var(--text-muted)]" />
                  <h3 className="mt-4 font-serif text-2xl font-bold text-[var(--text-primary)]">
                    Belum Ada Catatan Relasi
                  </h3>
                  <p className="mx-auto mt-2 max-w-md text-sm text-[var(--text-muted)]">
                    Tambahkan entri evolusi hubungan pertama agar status terkini antar pasangan tokoh diringkas otomatis di tabel ini.
                  </p>
                  <button
                    type="button"
                    onClick={openCreateForm}
                    className="mt-6 inline-flex h-10 items-center gap-2 rounded-sm bg-[var(--btn-primary-bg)] px-5 text-xs font-semibold text-[var(--btn-primary-fg)] hover:bg-[var(--btn-primary-hover)]"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Catat Relasi Pertama</span>
                  </button>
                </div>
              ) : (
                <div className="overflow-x-auto border border-[var(--border-hairline)] bg-[var(--bg-surface)]">
                  <table className="w-full min-w-[680px] border-collapse text-left">
                    <thead>
                      <tr className="border-b border-[var(--border-hairline)] text-[11px] font-medium uppercase tracking-[0.12em] text-[var(--text-muted)]">
                        <th className="px-5 py-3.5">Tokoh 1</th>
                        <th className="px-5 py-3.5">Tokoh 2</th>
                        <th className="px-5 py-3.5">Status / Hubungan</th>
                        <th className="px-5 py-3.5">Catatan Tambahan</th>
                        <th className="px-5 py-3.5 text-right">Riwayat</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--border-hairline)] text-sm">
                      {summaryRows.map((row) => (
                        <tr
                          key={row.pairKey}
                          onClick={() => handleInspectPair(row.pairKey)}
                          className="cursor-pointer transition-colors hover:bg-[var(--bg-surface-subtle)]"
                        >
                          <td className="px-5 py-4 font-serif text-base font-semibold text-[var(--text-primary)]">
                            {row.charA?.name ?? 'Tokoh Dihapus'}
                          </td>
                          <td className="px-5 py-4 font-serif text-base font-semibold text-[var(--text-primary)]">
                            {row.charB?.name ?? 'Tokoh Dihapus'}
                          </td>
                          <td className="px-5 py-4">
                            <span className="font-medium text-[var(--accent)]">
                              {row.latestLog.relationType}
                            </span>
                            {row.latestLog.dynamicLabel ? (
                              <p className="mt-0.5 text-xs text-[var(--text-muted)]">
                                {row.latestLog.dynamicLabel}
                              </p>
                            ) : null}
                          </td>
                          <td className="max-w-xs px-5 py-4 text-xs leading-relaxed text-[var(--text-secondary)]">
                            <p className="line-clamp-2">
                              {row.latestLog.summary || 'Belum ada catatan tambahan.'}
                            </p>
                            {row.node ? (
                              <p className="mt-1 font-mono text-[11px] tabular-nums text-[var(--text-muted)]">
                                Terakhir di Bab {String(row.node.orderIndex).padStart(2, '0')}
                              </p>
                            ) : null}
                          </td>
                          <td className="px-5 py-4 text-right font-mono text-xs tabular-nums text-[var(--text-muted)] whitespace-nowrap">
                            {row.totalChanges} entri
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )
            ) : filteredLogs.length === 0 ? (
              <div className="border border-dashed border-[var(--border-hairline)] bg-[var(--bg-surface)] px-6 py-12 text-center">
                <p className="text-sm text-[var(--text-muted)]">
                  Belum ada log evolusi hubungan untuk filter pasangan tokoh ini.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {filteredLogs.map((log) => {
                  const charA = charMap.get(log.fromCharacterId);
                  const charB = charMap.get(log.toCharacterId);
                  const node = nodeMap.get(log.nodeId);
                  const isDeleting = confirmDeleteId === log.id;
                  return (
                    <article
                      key={log.id}
                      className="border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5 md:p-6"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--text-muted)]">
                            {node ? (
                              <button
                                type="button"
                                onClick={() => onOpenNodeDetail(node.id)}
                                className="font-mono tabular-nums text-[var(--accent)] hover:underline"
                              >
                                Bab {String(node.orderIndex).padStart(2, '0')}
                                {node.timelineLabel ? ` · ${node.timelineLabel}` : ''}
                              </button>
                            ) : (
                              <span>Bab tidak ditemukan</span>
                            )}
                            {node ? (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="truncate">{node.title}</span>
                              </>
                            ) : null}
                          </div>

                          <div className="mt-2 flex flex-wrap items-center gap-2 font-serif text-xl font-bold text-[var(--text-primary)]">
                            <span>{charA?.name ?? 'Tokoh'}</span>
                            <ArrowRight className="h-4 w-4 text-[var(--text-muted)]" />
                            <span>{charB?.name ?? 'Tokoh'}</span>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => openEditForm(log)}
                            aria-label="Ubah entri relasi"
                            className="flex h-8 w-8 items-center justify-center rounded-sm border border-[var(--border-hairline)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          {isDeleting ? (
                            <div className="flex items-center gap-1.5 pl-1">
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(null)}
                                className="text-[11px] text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                              >
                                Batal
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  onDeleteRelationshipLog(log.id);
                                  setConfirmDeleteId(null);
                                }}
                                className="bg-[var(--danger)] px-2.5 py-1 text-[11px] font-medium text-white"
                              >
                                Hapus
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(log.id)}
                              aria-label="Hapus entri relasi"
                              className="flex h-8 w-8 items-center justify-center rounded-sm border border-[var(--border-hairline)] text-[var(--text-muted)] hover:border-[var(--danger)] hover:text-[var(--danger)]"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      </div>

                      <div className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
                        <span className="font-semibold text-[var(--accent)]">
                          {log.relationType}
                        </span>
                        {log.dynamicLabel ? (
                          <>
                            <span aria-hidden="true" className="text-[var(--text-muted)]">
                              ·
                            </span>
                            <span className="text-[var(--text-secondary)]">
                              {log.dynamicLabel}
                            </span>
                          </>
                        ) : null}
                      </div>

                      {log.summary ? (
                        <p className="mt-2.5 max-w-3xl text-sm leading-relaxed text-[var(--text-secondary)]">
                          {log.summary}
                        </p>
                      ) : null}
                    </article>
                  );
                })}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
