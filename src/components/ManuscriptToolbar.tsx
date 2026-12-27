import React from 'react';
import {
  AlertCircle,
  Bold,
  Check,
  Eye,
  FileText,
  Heading1,
  Heading2,
  Italic,
  List,
  ListOrdered,
  Loader2,
  Maximize2,
  Minimize2,
  PenLine,
  Quote,
  Save,
  Sparkles,
  Underline,
} from 'lucide-react';

export type EditorSubView = 'write' | 'preview' | 'history';
export type SaveStatus = 'saved' | 'saving' | 'error';

interface ManuscriptToolbarProps {
  orderIndex: number;
  title: string;
  versionCount: number;
  subView: EditorSubView;
  saveStatus: SaveStatus;
  isFocusMode: boolean;
  isExtracting: boolean;
  isExporting: boolean;
  onChangeSubView: (view: EditorSubView) => void;
  onToggleFocus: (next: boolean) => void;
  onSaveSnapshot: () => void;
  onExtractAi: () => void;
  onExportDocx: () => void;
  onBold: () => void;
  onItalic: () => void;
  onUnderline: () => void;
  onHeading1: () => void;
  onHeading2: () => void;
  onQuote: () => void;
  onBullet: () => void;
  onNumbered: () => void;
}

function SaveStatusIndicator({ status }: { status: SaveStatus }) {
  return (
    <span className="inline-flex items-center gap-1 font-mono text-[10px] text-[var(--text-muted)] whitespace-nowrap">
      {status === 'saving' ? (
        <>
          <Loader2 className="h-3 w-3 animate-spin text-[var(--accent)]" />
          <span>Menyimpan ke Cloud...</span>
        </>
      ) : status === 'error' ? (
        <>
          <AlertCircle className="h-3 w-3 text-[var(--danger)]" />
          <span className="text-[var(--danger)]">Error</span>
        </>
      ) : (
        <>
          <Check className="h-3 w-3 text-[var(--accent)]" />
          <span>Tersimpan</span>
        </>
      )}
    </span>
  );
}

export function ManuscriptToolbar({
  orderIndex,
  title,
  versionCount,
  subView,
  saveStatus,
  isFocusMode,
  isExtracting,
  isExporting,
  onChangeSubView,
  onToggleFocus,
  onSaveSnapshot,
  onExtractAi,
  onExportDocx,
  onBold,
  onItalic,
  onUnderline,
  onHeading1,
  onHeading2,
  onQuote,
  onBullet,
  onNumbered,
}: ManuscriptToolbarProps) {
  const formattingActions = [
    { id: 'bold', label: 'Bold (Ctrl+B)', icon: Bold, action: onBold },
    { id: 'italic', label: 'Italic (Ctrl+I)', icon: Italic, action: onItalic },
    { id: 'underline', label: 'Underline (Ctrl+U)', icon: Underline, action: onUnderline },
    { id: 'h1', label: 'Heading 1', icon: Heading1, action: onHeading1 },
    { id: 'h2', label: 'Heading 2', icon: Heading2, action: onHeading2 },
    { id: 'quote', label: 'Kutipan', icon: Quote, action: onQuote },
    { id: 'bullet', label: 'Daftar Poin', icon: List, action: onBullet },
    { id: 'numbered', label: 'Daftar Bernomor', icon: ListOrdered, action: onNumbered },
  ];

  return (
    <>
      {isFocusMode ? (
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-hairline)] bg-[var(--bg-surface)] px-4 py-3 md:px-8">
          <div className="min-w-0">
            <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-[var(--accent)]">
              Bab {String(orderIndex).padStart(2, '0')} · Mode Fokus
            </p>
            <h2 className="truncate font-serif text-lg font-bold text-[var(--text-primary)] sm:text-xl">
              {title || 'Bab Tanpa Judul'}
            </h2>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div className="hidden sm:block">
              <SaveStatusIndicator status={saveStatus} />
            </div>

            <button
              type="button"
              onClick={onSaveSnapshot}
              className="hidden h-8 items-center gap-1.5 rounded-md border border-[var(--border-hairline)] px-2.5 text-xs text-[var(--text-primary)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-surface-subtle)] md:inline-flex whitespace-nowrap"
            >
              <Save className="h-3.5 w-3.5" />
              <span>Snapshot</span>
            </button>

            <button
              type="button"
              onClick={() => onToggleFocus(false)}
              className="inline-flex h-8 items-center gap-1.5 rounded-md bg-[var(--btn-primary-bg)] px-3 text-xs font-semibold text-[var(--btn-primary-fg)] hover:bg-[var(--btn-primary-hover)] whitespace-nowrap"
            >
              <Minimize2 className="h-3.5 w-3.5" />
              <span>Keluar Fokus</span>
            </button>
          </div>
        </header>
      ) : null}

      <div
        className={`flex flex-wrap items-center justify-between gap-2 ${
          isFocusMode
            ? 'border-b border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-4 py-2 md:px-8'
            : ''
        }`}
      >
        <div
          role="tablist"
          aria-label="Tampilan editor naskah"
          className="inline-flex rounded-md border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-0.5"
        >
          <button
            type="button"
            role="tab"
            aria-selected={subView === 'write'}
            onClick={() => onChangeSubView('write')}
            className={`inline-flex h-7 items-center gap-1 rounded-[4px] px-2.5 text-[11px] font-medium transition-colors whitespace-nowrap ${
              subView === 'write'
                ? 'bg-[var(--bg-surface-subtle)] text-[var(--text-primary)]'
                : 'text-[var(--text-muted)] hover:text-[var(--text-secondary)]'
            }`}
          >
            <PenLine className="h-3 w-3" />
            <span>Tulis</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={subView === 'preview'}
            onClick={() => onChangeSubView('preview')}
            className={`inline-flex h-7 items-center gap-1 rounded-[4px] px-2.5 text-[11px] font-medium transition-colors whitespace-nowrap ${
              subView === 'preview'
                ? 'bg-[var(--bg-surface-subtle)] text-[var(--text-primary)]'
                : 'text-[var(--text-muted)] hover:text-[var(--text-secondary)]'
            }`}
          >
            <Eye className="h-3 w-3" />
            <span>Pratinjau</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={subView === 'history'}
            onClick={() => onChangeSubView('history')}
            className={`inline-flex h-7 items-center gap-1 rounded-[4px] px-2.5 text-[11px] font-medium transition-colors whitespace-nowrap ${
              subView === 'history'
                ? 'bg-[var(--bg-surface-subtle)] text-[var(--text-primary)]'
                : 'text-[var(--text-muted)] hover:text-[var(--text-secondary)]'
            }`}
          >
            <span>Riwayat ({versionCount})</span>
          </button>
        </div>

        <div className="flex items-center gap-2">
          {!isFocusMode ? (
            <>
              <SaveStatusIndicator status={saveStatus} />
              <button
                type="button"
                onClick={() => onToggleFocus(true)}
                aria-label="Perluas ke mode fokus layar penuh"
                title="Mode Fokus / Layar Penuh"
                className="inline-flex h-8 items-center gap-1.5 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-2.5 text-[11px] font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--bg-surface-subtle)] whitespace-nowrap"
              >
                <Maximize2 className="h-3 w-3" />
                <span>Fokus</span>
              </button>
            </>
          ) : (
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={onExtractAi}
                disabled={isExtracting}
                className="inline-flex h-7 items-center gap-1 rounded-md border border-[var(--border-hairline)] px-2.5 text-[11px] font-medium text-[var(--text-primary)] hover:border-[var(--border-strong)] disabled:opacity-60 whitespace-nowrap"
              >
                {isExtracting ? (
                  <Loader2 className="h-3 w-3 animate-spin" />
                ) : (
                  <Sparkles className="h-3 w-3 text-[var(--accent)]" />
                )}
                <span>Ekstrak AI</span>
              </button>
              <button
                type="button"
                onClick={onExportDocx}
                disabled={isExporting}
                className="inline-flex h-7 items-center gap-1 rounded-md border border-[var(--border-hairline)] px-2.5 text-[11px] font-medium text-[var(--text-primary)] hover:border-[var(--border-strong)] disabled:opacity-60 whitespace-nowrap"
              >
                <FileText className="h-3 w-3 text-[var(--accent)]" />
                <span className="hidden sm:inline">.docx</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {subView === 'write' ? (
        <div
          role="toolbar"
          aria-label="Toolbar pemformatan naskah"
          className={`flex flex-wrap items-center gap-1 border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-1 ${
            isFocusMode ? 'mx-4 mt-3 max-w-3xl self-center rounded-md md:w-full' : ''
          }`}
        >
          {formattingActions.map((btn) => {
            const Icon = btn.icon;
            return (
              <button
                key={btn.id}
                type="button"
                onClick={btn.action}
                title={btn.label}
                aria-label={btn.label}
                className="flex h-8 w-8 items-center justify-center rounded-[4px] text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-surface-subtle)] hover:text-[var(--text-primary)]"
              >
                <Icon className="h-3.5 w-3.5" />
              </button>
            );
          })}
        </div>
      ) : null}
    </>
  );
}
