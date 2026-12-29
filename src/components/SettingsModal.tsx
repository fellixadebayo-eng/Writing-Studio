import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  Cloud,
  Download,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  LogOut,
  RefreshCw,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { Project } from '../types';
import { loadGeminiApiKey, saveGeminiApiKey } from '../utils/storage';
import {
  exportSingleProjectJson,
  readAndValidateBackupFile,
} from '../utils/backupJson';

interface SettingsModalProps {
  isOpen: boolean;
  project: Project;
  userEmail?: string | null;
  isLocalFallback?: boolean;
  localBackupCount?: number;
  onMigrateFromLocal?: () => Promise<{ ok: boolean; count: number; error?: string }>;
  onRefreshFromCloud?: () => Promise<void>;
  onLogout?: () => Promise<void>;
  onClose: () => void;
  onImportProjects: (incoming: Project[], mode: 'merge' | 'replace') => void;
}

export function SettingsModal({
  isOpen,
  project,
  userEmail,
  isLocalFallback = false,
  localBackupCount = 0,
  onMigrateFromLocal,
  onRefreshFromCloud,
  onLogout,
  onClose,
  onImportProjects,
}: SettingsModalProps) {
  const [apiKeyInput, setApiKeyInput] = useState('');
  const [showKey, setShowKey] = useState(false);
  const [keyStatus, setKeyStatus] = useState<string | null>(null);
  const [backupFeedback, setBackupFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);
  const [cloudFeedback, setCloudFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);
  const [isMigrating, setIsMigrating] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setApiKeyInput(loadGeminiApiKey());
      setShowKey(false);
      setKeyStatus(null);
      setBackupFeedback(null);
      setCloudFeedback(null);
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSaveKey = (event: React.FormEvent) => {
    event.preventDefault();
    saveGeminiApiKey(apiKeyInput);
    const trimmed = apiKeyInput.trim();
    setKeyStatus(
      trimmed
        ? 'API Key tersimpan secara lokal di browser ini.'
        : 'API Key dihapus dari penyimpanan lokal.'
    );
  };

  const handleClearKey = () => {
    setApiKeyInput('');
    saveGeminiApiKey('');
    setKeyStatus('API Key dihapus dari penyimpanan lokal.');
  };

  const handleExportActiveProject = () => {
    exportSingleProjectJson(project);
    setBackupFeedback({
      type: 'success',
      message: `Cadangan proyek "${project.title}" berhasil diunduh.`,
    });
  };

  const handleImportChange = async (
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
      message: `${result.projects.length} proyek berhasil dipulihkan dari file JSON.`,
    });
  };

  const handleMigrate = async () => {
    if (!onMigrateFromLocal) return;
    setCloudFeedback(null);
    setIsMigrating(true);
    const res = await onMigrateFromLocal();
    setIsMigrating(false);
    if (res.ok) {
      setCloudFeedback({
        type: 'success',
        message: `${res.count} proyek dari penyimpanan lokal berhasil disinkronkan ke Firestore.`,
      });
    } else {
      setCloudFeedback({
        type: 'error',
        message: res.error || 'Gagal memigrasikan data lokal.',
      });
    }
  };

  const handleRefresh = async () => {
    if (!onRefreshFromCloud) return;
    setCloudFeedback(null);
    setIsRefreshing(true);
    await onRefreshFromCloud();
    setIsRefreshing(false);
    setCloudFeedback({
      type: 'success',
      message: 'Data terbaru berhasil dimuat dari cloud.',
    });
  };

  const handleLogoutClick = async () => {
    if (!onLogout) return;
    setIsLoggingOut(true);
    try {
      await onLogout();
    } finally {
      setIsLoggingOut(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="animate-modal-in flex max-h-[90vh] w-full max-w-lg flex-col rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-primary)]">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-[var(--border-hairline)] px-6 py-5 shrink-0">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[var(--accent)]">
              Konfigurasi Workspace
            </p>
            <h2
              id="settings-modal-title"
              className="mt-1.5 font-serif text-2xl font-bold leading-tight tracking-tight text-[var(--text-primary)] sm:text-3xl"
            >
              Settings
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup pengaturan"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-[var(--border-hairline)] text-[var(--text-secondary)] transition-colors hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-6 overflow-y-auto px-6 py-6">
          {/* Cloud Account & Migration Section */}
          <div className="space-y-3 border-b border-[var(--border-hairline)] pb-6">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-xs font-medium text-[var(--text-primary)]">
                <Cloud className="h-4 w-4 text-[var(--accent)]" />
                <span>Akun &amp; Sinkronisasi Cloud</span>
              </div>
              {userEmail ? (
                <span className="truncate font-mono text-[10px] text-[var(--text-muted)]">
                  {userEmail}
                </span>
              ) : isLocalFallback ? (
                <span className="font-mono text-[10px] text-[var(--text-muted)]">
                  Mode Lokal
                </span>
              ) : null}
            </div>

            <p className="text-xs leading-relaxed text-[var(--text-muted)]">
              {isLocalFallback
                ? 'Berjalan dalam mode lokal sementara. Konfigurasikan Firebase untuk mengaktifkan sinkronisasi cloud antar perangkat.'
                : 'Semua proyek, bab, tokoh, lokasi, dan catatan relasi disinkronkan secara otomatis dan privat ke Firestore.'}
            </p>

            <div className="flex flex-wrap items-center gap-2.5">
              {!isLocalFallback && onMigrateFromLocal ? (
                <button
                  type="button"
                  onClick={handleMigrate}
                  disabled={isMigrating}
                  className="inline-flex h-9 items-center gap-1.5 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 text-xs font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--bg-surface-subtle)] disabled:opacity-60 whitespace-nowrap shrink-0"
                >
                  {isMigrating ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Upload className="h-3.5 w-3.5 text-[var(--accent)]" />
                  )}
                  <span>
                    Migrasi dari Lokal{localBackupCount > 0 ? ` (${localBackupCount})` : ''}
                  </span>
                </button>
              ) : null}

              {!isLocalFallback && onRefreshFromCloud ? (
                <button
                  type="button"
                  onClick={handleRefresh}
                  disabled={isRefreshing}
                  className="inline-flex h-9 items-center gap-1.5 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 text-xs font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--bg-surface-subtle)] disabled:opacity-60 whitespace-nowrap shrink-0"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
                  <span>Sinkronkan</span>
                </button>
              ) : null}

              {onLogout ? (
                <button
                  type="button"
                  onClick={handleLogoutClick}
                  disabled={isLoggingOut}
                  className="inline-flex h-9 items-center gap-1.5 rounded-md border border-[var(--border-hairline)] bg-transparent px-3.5 text-xs font-medium text-[var(--text-muted)] transition-colors hover:border-[var(--danger)] hover:text-[var(--danger)] disabled:opacity-60 whitespace-nowrap shrink-0"
                >
                  {isLoggingOut ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <LogOut className="h-3.5 w-3.5" />
                  )}
                  <span>{isLocalFallback ? 'Keluar Mode Lokal' : 'Logout'}</span>
                </button>
              ) : null}
            </div>

            {cloudFeedback ? (
              <p
                className={`text-xs ${
                  cloudFeedback.type === 'error'
                    ? 'text-[var(--danger)]'
                    : 'text-[var(--accent)]'
                }`}
              >
                {cloudFeedback.message}
              </p>
            ) : null}
          </div>

          {/* BYOK Gemini API Key Section */}
          <form onSubmit={handleSaveKey} className="space-y-4">
            <div className="flex items-center gap-2 text-xs font-medium text-[var(--text-primary)]">
              <KeyRound className="h-4 w-4 text-[var(--accent)]" />
              <span>Gemini API Key (BYOK)</span>
            </div>
            <p className="text-xs leading-relaxed text-[var(--text-muted)]">
              Key disimpan langsung di <span className="font-mono">localStorage</span> browser Anda dan dikirim hanya ke endpoint Gemini (<span className="font-mono">gemini-3.5-flash-lite</span>) saat mengekstrak metadata bab. Hindari menggunakan perangkat publik saat menyimpan key pribadi.
            </p>

            <div>
              <label
                htmlFor="gemini-api-key-input"
                className="block text-xs font-medium text-[var(--text-secondary)]"
              >
                API Key
              </label>
              <div className="relative mt-2 flex items-center">
                <input
                  id="gemini-api-key-input"
                  type={showKey ? 'text' : 'password'}
                  value={apiKeyInput}
                  onChange={(e) => {
                    setApiKeyInput(e.target.value);
                    if (keyStatus) setKeyStatus(null);
                  }}
                  autoComplete="off"
                  placeholder="AIza..."
                  className="h-10 w-full rounded-md border border-[var(--border-hairline)] bg-[var(--bg-canvas)] pl-3.5 pr-11 font-mono text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowKey((prev) => !prev)}
                  aria-label={showKey ? 'Sembunyikan API Key' : 'Tampilkan API Key'}
                  className="absolute right-2 flex h-7 w-7 items-center justify-center rounded text-[var(--text-muted)] transition-colors hover:text-[var(--text-primary)]"
                >
                  {showKey ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>

            {keyStatus ? (
              <p className="flex items-center gap-1.5 text-xs text-[var(--accent)]">
                <Check className="h-3.5 w-3.5 shrink-0" />
                <span>{keyStatus}</span>
              </p>
            ) : null}

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="submit"
                className="inline-flex h-9 items-center gap-2 rounded-md bg-[var(--btn-primary-bg)] px-4 text-xs font-semibold text-[var(--btn-primary-fg)] transition-colors hover:bg-[var(--btn-primary-hover)] whitespace-nowrap shrink-0"
              >
                <span>Simpan Key</span>
              </button>
              {apiKeyInput.trim() ? (
                <button
                  type="button"
                  onClick={handleClearKey}
                  className="inline-flex h-9 items-center gap-1.5 rounded-md border border-[var(--border-hairline)] px-3 text-xs text-[var(--text-muted)] transition-colors hover:border-[var(--danger)] hover:text-[var(--danger)] whitespace-nowrap shrink-0"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>Hapus Key</span>
                </button>
              ) : null}
            </div>
          </form>

          {/* Local JSON Backup Section */}
          <div className="border-t border-[var(--border-hairline)] pt-5">
            <p className="text-xs font-medium text-[var(--text-primary)]">
              Backup Lokal Proyek (JSON)
            </p>
            <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-muted)]">
              Unduh salinan lengkap proyek aktif (<span className="text-[var(--text-secondary)]">{project.title}</span>) atau pulihkan data dari file cadangan <span className="font-mono">.json</span>.
            </p>

            <div className="mt-4 flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={handleExportActiveProject}
                className="inline-flex h-9 items-center gap-2 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 text-xs font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--bg-surface-subtle)] whitespace-nowrap shrink-0"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Export JSON</span>
              </button>

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex h-9 items-center gap-2 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 text-xs font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--bg-surface-subtle)] whitespace-nowrap shrink-0"
              >
                <Upload className="h-3.5 w-3.5" />
                <span>Import JSON</span>
              </button>

              <input
                ref={fileInputRef}
                type="file"
                accept=".json,application/json"
                onChange={handleImportChange}
                className="hidden"
              />
            </div>

            {backupFeedback ? (
              <p
                className={`mt-3 text-xs ${
                  backupFeedback.type === 'error'
                    ? 'text-[var(--danger)]'
                    : 'text-[var(--accent)]'
                }`}
              >
                {backupFeedback.message}
              </p>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}
