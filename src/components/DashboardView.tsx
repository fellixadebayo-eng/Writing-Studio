import React, { useRef, useState } from 'react';
import {
  ArrowUpRight,
  BookOpen,
  Download,
  Loader2,
  LogOut,
  Plus,
  RefreshCw,
  Trash2,
  Upload,
} from 'lucide-react';
import { Project, ThemeMode } from '../types';
import { CloudSyncStatus } from '../hooks/useCloudSync';
import { formatShortDate } from '../utils/storage';
import {
  exportAllProjectsJson,
  readAndValidateBackupFile,
} from '../utils/backupJson';
import { CreateProjectModal } from './CreateProjectModal';
import { CloudSyncBadge } from './CloudSyncBadge';

interface DashboardViewProps {
  projects: Project[];
  theme: ThemeMode;
  userEmail?: string | null;
  cloudStatus: CloudSyncStatus;
  cloudError?: string | null;
  isLocalFallback?: boolean;
  localBackupCount?: number;
  onToggleTheme: () => void;
  onOpenProject: (projectId: string) => void;
  onCreateProject: (input: {
    title: string;
    genre: string;
    description: string;
  }) => void;
  onDeleteProject: (projectId: string) => void;
  onImportProjects: (incoming: Project[], mode: 'merge' | 'replace') => void;
  onMigrateFromLocal: () => Promise<{ ok: boolean; count: number; error?: string }>;
  onRefreshFromCloud: () => Promise<void>;
  onLogout: () => Promise<void>;
}

export function DashboardView({
  projects,
  userEmail,
  cloudStatus,
  cloudError,
  isLocalFallback = false,
  localBackupCount = 0,
  onOpenProject,
  onCreateProject,
  onDeleteProject,
  onImportProjects,
  onMigrateFromLocal,
  onRefreshFromCloud,
  onLogout,
}: DashboardViewProps) {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);
  const [isMigrating, setIsMigrating] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [backupFeedback, setBackupFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleMigrateClick = async () => {
    setIsMigrating(true);
    setBackupFeedback(null);
    const res = await onMigrateFromLocal();
    setIsMigrating(false);
    if (res.ok) {
      setBackupFeedback({
        type: 'success',
        message: `${res.count} proyek dari penyimpanan lokal berhasil dipindahkan ke Firestore.`,
      });
    } else {
      setBackupFeedback({
        type: 'error',
        message: res.error || 'Gagal memigrasikan data lokal.',
      });
    }
  };

  const handleLogoutClick = async () => {
    setIsLoggingOut(true);
    try {
      await onLogout();
    } finally {
      setIsLoggingOut(false);
    }
  };

  const handleExportAll = () => {
    exportAllProjectsJson(projects);
    setBackupFeedback({
      type: 'success',
      message: `${projects.length} proyek berhasil diekspor ke file JSON.`,
    });
  };

  const handleImportFile = async (
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    const result = await readAndValidateBackupFile(file);
    if (!result.ok) {
      setBackupFeedback({ type: 'error', message: result.error });
      return;
    }

    onImportProjects(result.projects, 'merge');
    setBackupFeedback({
      type: 'success',
      message: `${result.projects.length} proyek berhasil dimuat dari cadangan JSON.`,
    });
  };

  const totalChapters = projects.reduce((acc, p) => acc + p.nodes.length, 0);
  const totalEdges = projects.reduce((acc, p) => acc + p.edges.length, 0);

  return (
    <div className="w-full px-5 pb-24 pt-28 md:px-10 md:pt-32 lg:px-14">
      {/* Editorial Lead Section */}
      <section className="border-b border-[var(--border-hairline)] pb-10 md:pb-12">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[var(--accent)]">
              Ruang Kerja Menulis
            </p>
            <h1
              className="mt-3 font-serif text-4xl font-bold leading-[1.1] tracking-tight text-[var(--text-primary)] sm:text-5xl lg:text-6xl"
              style={{ textWrap: 'balance' }}
            >
              Writing Studio
            </h1>
            <p className="mt-4 max-w-xl text-sm leading-relaxed text-[var(--text-muted)] md:text-[15px]">
              Arsip naskah multi-proyek untuk memetakan struktur bab, cabang alur cerita, dan catatan hubungan antarbab dalam satu ruang kerja minimalis.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            {!isLocalFallback && localBackupCount > 0 ? (
              <button
                type="button"
                onClick={handleMigrateClick}
                disabled={isMigrating}
                className="inline-flex h-10 items-center gap-1.5 rounded-md border border-[var(--accent)]/50 bg-[var(--accent-soft)] px-3.5 text-xs font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--accent)] disabled:opacity-60 whitespace-nowrap shrink-0"
              >
                {isMigrating ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Upload className="h-3.5 w-3.5 text-[var(--accent)]" />
                )}
                <span>Migrasi dari Lokal ({localBackupCount})</span>
              </button>
            ) : null}

            {projects.length > 0 ? (
              <button
                type="button"
                onClick={handleExportAll}
                className="inline-flex h-10 items-center gap-1.5 rounded-md border border-[var(--border-hairline)] bg-transparent px-3.5 text-xs font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--bg-surface-subtle)] whitespace-nowrap shrink-0"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Export JSON</span>
              </button>
            ) : null}

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex h-10 items-center gap-1.5 rounded-md border border-[var(--border-hairline)] bg-transparent px-3.5 text-xs font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--bg-surface-subtle)] whitespace-nowrap shrink-0"
            >
              <Upload className="h-3.5 w-3.5" />
              <span>Import JSON</span>
            </button>

            <input
              ref={fileInputRef}
              type="file"
              accept=".json,application/json"
              onChange={handleImportFile}
              className="hidden"
            />

            {projects.length > 0 ? (
              <button
                type="button"
                onClick={() => setIsModalOpen(true)}
                className="inline-flex h-10 items-center gap-2 rounded-md bg-[var(--btn-primary-bg)] px-5 text-xs font-semibold text-[var(--btn-primary-fg)] transition-colors hover:bg-[var(--btn-primary-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--bg-canvas)] whitespace-nowrap shrink-0"
              >
                <Plus className="h-4 w-4" />
                <span>Buat Proyek Baru</span>
              </button>
            ) : null}

            <button
              type="button"
              onClick={handleLogoutClick}
              disabled={isLoggingOut}
              title={userEmail ? `Logout (${userEmail})` : 'Logout'}
              className="inline-flex h-10 items-center gap-1.5 rounded-md border border-[var(--border-hairline)] bg-transparent px-3.5 text-xs font-medium text-[var(--text-muted)] transition-colors hover:border-[var(--danger)] hover:text-[var(--danger)] disabled:opacity-60 whitespace-nowrap shrink-0"
            >
              {isLoggingOut ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <LogOut className="h-3.5 w-3.5" />
              )}
              <span>{isLocalFallback ? 'Keluar Lokal' : 'Logout'}</span>
            </button>
          </div>
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-[var(--text-muted)]">
            <CloudSyncBadge
              status={cloudStatus}
              error={cloudError}
              isLocalFallback={isLocalFallback}
              onRetry={() => void onRefreshFromCloud()}
            />
            {userEmail ? (
              <>
                <span aria-hidden="true">·</span>
                <span className="truncate font-mono text-[11px] text-[var(--text-muted)]">
                  {userEmail}
                </span>
              </>
            ) : null}
            {!isLocalFallback ? (
              <button
                type="button"
                onClick={() => void onRefreshFromCloud()}
                disabled={cloudStatus === 'loading'}
                className="inline-flex items-center gap-1 text-[11px] text-[var(--text-muted)] transition-colors hover:text-[var(--text-primary)] disabled:opacity-50"
              >
                <RefreshCw
                  className={`h-3 w-3 ${cloudStatus === 'loading' ? 'animate-spin' : ''}`}
                />
                <span>Sinkronkan</span>
              </button>
            ) : null}
          </div>

          {projects.length > 0 ? (
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[var(--text-muted)]">
              <span>
                <strong className="font-mono font-medium tabular-nums text-[var(--text-primary)]">
                  {projects.length}
                </strong>{' '}
                Proyek
              </span>
              <span aria-hidden="true">·</span>
              <span>
                <strong className="font-mono font-medium tabular-nums text-[var(--text-primary)]">
                  {totalChapters}
                </strong>{' '}
                Bab
              </span>
              <span aria-hidden="true">·</span>
              <span>
                <strong className="font-mono font-medium tabular-nums text-[var(--text-primary)]">
                  {totalEdges}
                </strong>{' '}
                Jalur hubungan
              </span>
            </div>
          ) : null}
        </div>

        {cloudError ? (
          <div className="mt-4 flex items-center justify-between gap-3 rounded-md border border-[var(--danger)]/40 bg-[var(--danger-soft)] px-4 py-2.5 text-xs text-[var(--danger)]">
            <span>{cloudError}</span>
            <button
              type="button"
              onClick={() => void onRefreshFromCloud()}
              className="text-[11px] font-medium underline underline-offset-2 whitespace-nowrap"
            >
              Coba Lagi
            </button>
          </div>
        ) : null}

        {backupFeedback ? (
          <div
            className={`mt-4 flex items-center justify-between gap-3 border px-4 py-2.5 text-xs ${
              backupFeedback.type === 'error'
                ? 'border-[var(--danger)]/40 bg-[var(--danger-soft)] text-[var(--danger)]'
                : 'border-[var(--accent)]/40 bg-[var(--accent-soft)] text-[var(--text-primary)]'
            }`}
          >
            <span>{backupFeedback.message}</span>
            <button
              type="button"
              onClick={() => setBackupFeedback(null)}
              className="text-[11px] opacity-75 hover:opacity-100 whitespace-nowrap"
            >
              Tutup
            </button>
          </div>
        ) : null}
      </section>

      {/* Projects Grid or Minimalist Empty State */}
      <section className="mt-10 md:mt-14" aria-label="Daftar Proyek">
        {cloudStatus === 'loading' && projects.length === 0 ? (
          <div className="flex min-h-[38vh] flex-col items-center justify-center rounded-md border border-[var(--border-hairline)] bg-[var(--bg-canvas-deep)] px-6 py-20 text-center">
            <Loader2 className="h-6 w-6 animate-spin text-[var(--accent)]" />
            <p className="mt-4 font-mono text-xs text-[var(--text-muted)]">
              Memuat arsip proyek dari Firestore...
            </p>
          </div>
        ) : projects.length === 0 ? (
          <div className="flex min-h-[42vh] flex-col items-center justify-center rounded-md border border-[var(--border-hairline)] bg-[var(--bg-canvas-deep)] px-6 py-20 text-center md:px-12 md:py-24">
            <div className="flex h-12 w-12 items-center justify-center rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-muted)]">
              <BookOpen className="h-5 w-5" strokeWidth={1.5} />
            </div>

            <p className="mt-6 text-[11px] font-semibold uppercase tracking-[0.2em] text-[var(--accent)]">
              Koleksi Kosong
            </p>
            <h2 className="mt-2 font-serif text-3xl font-bold tracking-tight text-[var(--text-primary)] md:text-4xl">
              Belum Ada Proyek Cerita
            </h2>
            <p className="mt-3 max-w-md text-sm leading-relaxed text-[var(--text-muted)]">
              Mulai naskah pertama Anda untuk menyusun bab, memetakan alur bercabang, dan menulis langsung di editor fokus bawaan Studio.
            </p>

            <button
              type="button"
              onClick={() => setIsModalOpen(true)}
              className="mt-8 inline-flex h-11 items-center gap-2 rounded-md bg-[var(--btn-primary-bg)] px-6 text-sm font-medium text-[var(--btn-primary-fg)] transition-colors hover:bg-[var(--btn-primary-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--bg-canvas-deep)] whitespace-nowrap shrink-0"
            >
              <Plus className="h-4 w-4" />
              <span>Buat Proyek Baru</span>
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
            {projects.map((project, index) => {
              const displayIndex = String(index + 1).padStart(2, '0');
              const isConfirmingDelete = pendingDeleteId === project.id;

              return (
                <article
                  key={project.id}
                  className="group relative flex flex-col justify-between rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] transition-colors duration-200 hover:border-[var(--border-strong)]"
                >
                  <button
                    type="button"
                    onClick={() => onOpenProject(project.id)}
                    className="flex flex-1 flex-col p-6 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--accent)] md:p-7"
                  >
                    <div className="flex items-center justify-between gap-4 text-xs text-[var(--text-muted)]">
                      <div className="flex min-w-0 items-center gap-2">
                        <span className="font-mono tabular-nums text-[var(--accent)]">
                          {displayIndex}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="truncate uppercase tracking-[0.12em] text-[11px]">
                          {project.genre || 'Umum'}
                        </span>
                      </div>
                      <ArrowUpRight className="h-4 w-4 shrink-0 text-[var(--text-muted)] transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-[var(--text-primary)]" />
                    </div>

                    <h2 className="mt-5 font-serif text-2xl font-bold leading-snug tracking-tight text-[var(--text-primary)] md:text-[1.7rem]">
                      {project.title}
                    </h2>

                    <p className="mt-3 line-clamp-3 text-sm leading-relaxed text-[var(--text-muted)]">
                      {project.description || 'Belum ada deskripsi singkat untuk proyek ini.'}
                    </p>
                  </button>

                  <div className="flex items-center justify-between gap-3 border-t border-[var(--border-hairline)] px-6 py-3.5 text-xs text-[var(--text-muted)] md:px-7">
                    <div className="flex min-w-0 items-center gap-2 tabular-nums">
                      <span className="font-mono">{project.nodes.length} bab</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono">{project.edges.length} jalur</span>
                      <span aria-hidden="true" className="hidden sm:inline">
                        ·
                      </span>
                      <span className="hidden truncate sm:inline">
                        {formatShortDate(project.updatedAt)}
                      </span>
                    </div>

                    {isConfirmingDelete ? (
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setPendingDeleteId(null);
                          }}
                          className="text-xs text-[var(--text-muted)] hover:text-[var(--text-primary)] whitespace-nowrap"
                        >
                          Batal
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onDeleteProject(project.id);
                            setPendingDeleteId(null);
                          }}
                          className="text-xs font-medium text-[var(--danger)] hover:underline whitespace-nowrap"
                        >
                          Hapus
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setPendingDeleteId(project.id);
                        }}
                        aria-label={`Hapus proyek ${project.title}`}
                        className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md text-[var(--text-muted)] transition-colors hover:bg-[var(--bg-surface-subtle)] hover:text-[var(--danger)]"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      <CreateProjectModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onCreate={onCreateProject}
      />
    </div>
  );
}
