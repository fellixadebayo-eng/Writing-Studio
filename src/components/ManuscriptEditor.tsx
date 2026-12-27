import React, { useCallback, useEffect, useRef, useState } from 'react';
import { FileText, Loader2, Save, Settings, Sparkles } from 'lucide-react';
import {
  AiExtractionResult,
  Character,
  Location,
  StoryNode,
  StoryVersion,
} from '../types';
import { countWords, loadGeminiApiKey } from '../utils/storage';
import {
  applyInlineWrap,
  applyLinePrefix,
  estimateReadingTimeMinutes,
} from '../utils/markdownFormat';
import { extractChapterMetadataWithGemini } from '../utils/aiExtractor';
import { exportChapterToDocx } from '../utils/exportDocx';
import {
  EditorSubView,
  ManuscriptToolbar,
  SaveStatus,
} from './ManuscriptToolbar';
import { ManuscriptPreview } from './ManuscriptPreview';
import { VersionHistoryList } from './VersionHistoryList';

import { CloudSyncStatus } from '../hooks/useCloudSync';

interface ManuscriptEditorProps {
  node: StoryNode;
  projectTitle?: string;
  characters: Character[];
  locations: Location[];
  cloudStatus?: CloudSyncStatus;
  onCommitManuscript: (text: string) => void;
  onSaveVersion: (content: string, label?: string) => void;
  onDeleteVersion: (versionId: string) => void;
  onAiExtracted: (result: AiExtractionResult) => void;
  onOpenSettings?: () => void;
}

const AUTOSAVE_DELAY_MS = 600;

export function ManuscriptEditor({
  node,
  projectTitle,
  characters,
  locations,
  cloudStatus,
  onCommitManuscript,
  onSaveVersion,
  onDeleteVersion,
  onAiExtracted,
  onOpenSettings,
}: ManuscriptEditorProps) {
  const [draft, setDraft] = useState(node.manuscript ?? '');
  const [saveStatus, setSaveStatus] = useState<SaveStatus>('saved');
  const [subView, setSubView] = useState<EditorSubView>('write');
  const [isFocusMode, setIsFocusMode] = useState(false);
  const [isExtracting, setIsExtracting] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: 'error' | 'info';
    message: string;
    needsSettings?: boolean;
  } | null>(null);

  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const saveTimerRef = useRef<number | null>(null);
  const latestDraftRef = useRef(draft);
  const latestNodeIdRef = useRef(node.id);
  const onCommitRef = useRef(onCommitManuscript);
  const isDirtyRef = useRef(false);

  latestDraftRef.current = draft;
  onCommitRef.current = onCommitManuscript;

  const clearTimer = () => {
    if (saveTimerRef.current !== null) {
      window.clearTimeout(saveTimerRef.current);
      saveTimerRef.current = null;
    }
  };

  const flushAutosave = useCallback(() => {
    clearTimer();
    if (isDirtyRef.current) {
      onCommitRef.current(latestDraftRef.current);
      isDirtyRef.current = false;
    }
    setSaveStatus('saved');
  }, []);

  useEffect(() => {
    const nextText = node.manuscript ?? '';
    if (latestNodeIdRef.current !== node.id) {
      flushAutosave();
      latestNodeIdRef.current = node.id;
      setDraft(nextText);
      latestDraftRef.current = nextText;
      setSaveStatus('saved');
      setSubView('write');
      setFeedback(null);
      setIsFocusMode(false);
    } else if (!isDirtyRef.current && nextText !== latestDraftRef.current) {
      setDraft(nextText);
      latestDraftRef.current = nextText;
    }
  }, [node.id, node.manuscript, flushAutosave]);

  useEffect(() => {
    return () => {
      clearTimer();
      if (isDirtyRef.current) {
        onCommitRef.current(latestDraftRef.current);
        isDirtyRef.current = false;
      }
    };
  }, []);

  useEffect(() => {
    if (!isFocusMode) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.stopPropagation();
        setIsFocusMode(false);
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [isFocusMode]);

  const scheduleAutosave = useCallback((nextValue: string) => {
    setDraft(nextValue);
    latestDraftRef.current = nextValue;
    isDirtyRef.current = true;
    setSaveStatus('saving');
    setFeedback(null);

    clearTimer();
    saveTimerRef.current = window.setTimeout(() => {
      onCommitRef.current(latestDraftRef.current);
      isDirtyRef.current = false;
      setSaveStatus('saved');
      saveTimerRef.current = null;
    }, AUTOSAVE_DELAY_MS);
  }, []);

  const applySelectionEdit = useCallback(
    (
      transform: (
        text: string,
        start: number,
        end: number
      ) => { nextText: string; nextStart: number; nextEnd: number }
    ) => {
      if (subView !== 'write') setSubView('write');
      const el = textareaRef.current;
      const current = latestDraftRef.current;
      const start = el ? el.selectionStart : current.length;
      const end = el ? el.selectionEnd : current.length;
      const { nextText, nextStart, nextEnd } = transform(current, start, end);
      scheduleAutosave(nextText);

      window.requestAnimationFrame(() => {
        const target = textareaRef.current;
        if (!target) return;
        target.focus();
        target.setSelectionRange(nextStart, nextEnd);
      });
    },
    [scheduleAutosave, subView]
  );

  const handleBold = () =>
    applySelectionEdit((t, s, e) => applyInlineWrap(t, s, e, '**', '**', 'teks tebal'));
  const handleItalic = () =>
    applySelectionEdit((t, s, e) => applyInlineWrap(t, s, e, '*', '*', 'teks miring'));
  const handleUnderline = () =>
    applySelectionEdit((t, s, e) => applyInlineWrap(t, s, e, '<u>', '</u>', 'teks bergaris bawah'));
  const handleHeading1 = () =>
    applySelectionEdit((t, s, e) => applyLinePrefix(t, s, e, 'h1'));
  const handleHeading2 = () =>
    applySelectionEdit((t, s, e) => applyLinePrefix(t, s, e, 'h2'));
  const handleQuote = () =>
    applySelectionEdit((t, s, e) => applyLinePrefix(t, s, e, 'blockquote'));
  const handleBullet = () =>
    applySelectionEdit((t, s, e) => applyLinePrefix(t, s, e, 'bullet'));
  const handleNumbered = () =>
    applySelectionEdit((t, s, e) => applyLinePrefix(t, s, e, 'numbered'));

  const handleEditorKeyDown = (event: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (!(event.metaKey || event.ctrlKey)) return;
    const key = event.key.toLowerCase();
    if (key === 'b') {
      event.preventDefault();
      handleBold();
    } else if (key === 'i') {
      event.preventDefault();
      handleItalic();
    } else if (key === 'u') {
      event.preventDefault();
      handleUnderline();
    } else if (key === 's') {
      event.preventDefault();
      flushAutosave();
    }
  };

  const handleSaveSnapshot = (label?: string) => {
    flushAutosave();
    if (!latestDraftRef.current.trim()) {
      setFeedback({
        type: 'error',
        message: 'Tulis naskah terlebih dahulu sebelum menyimpan snapshot.',
      });
      return;
    }
    onSaveVersion(latestDraftRef.current, label);
    setFeedback({ type: 'info', message: 'Snapshot versi berhasil diarsipkan.' });
  };

  const handleRestoreVersion = (version: StoryVersion) => {
    if (typeof version.content !== 'string') {
      setFeedback({
        type: 'error',
        message: `Versi "${version.label}" tidak memiliki salinan teks lengkap.`,
      });
      return;
    }
    clearTimer();
    setDraft(version.content);
    latestDraftRef.current = version.content;
    onCommitRef.current(version.content);
    isDirtyRef.current = false;
    setSaveStatus('saved');
    setSubView('write');
    setFeedback({
      type: 'info',
      message: `Teks dari "${version.label}" berhasil dipulihkan.`,
    });
  };

  const handleExtractAi = async () => {
    flushAutosave();
    setFeedback(null);
    const apiKey = loadGeminiApiKey();
    if (!apiKey) {
      setFeedback({
        type: 'error',
        message: 'Gemini API Key belum diatur di Settings.',
        needsSettings: true,
      });
      return;
    }
    const text = latestDraftRef.current.trim();
    if (!text) {
      setFeedback({
        type: 'error',
        message: 'Tulis teks naskah bab terlebih dahulu untuk diekstrak.',
      });
      return;
    }
    setIsExtracting(true);
    try {
      const result = await extractChapterMetadataWithGemini({
        apiKey,
        chapterTitle: node.title,
        chapterText: text,
        characters,
        locations,
      });
      onAiExtracted(result);
    } catch (err) {
      setFeedback({
        type: 'error',
        message:
          err instanceof Error
            ? err.message
            : 'Terjadi kesalahan saat mengekstrak metadata.',
      });
    } finally {
      setIsExtracting(false);
    }
  };

  const handleExportDocx = async () => {
    flushAutosave();
    setFeedback(null);
    setIsExporting(true);
    try {
      await exportChapterToDocx(
        { ...node, manuscript: latestDraftRef.current },
        projectTitle
      );
    } catch {
      setFeedback({
        type: 'error',
        message: 'Gagal mengekspor bab ke format .docx.',
      });
    } finally {
      setIsExporting(false);
    }
  };

  const wordCount = countWords(draft);
  const charCount = draft.length;
  const readingTime = estimateReadingTimeMinutes(wordCount);

  const effectiveSaveStatus: SaveStatus =
    saveStatus === 'saving' || cloudStatus === 'saving' || cloudStatus === 'loading'
      ? 'saving'
      : cloudStatus === 'error'
        ? 'error'
        : 'saved';

  return (
    <div
      className={
        isFocusMode
          ? 'fixed inset-0 z-50 flex h-screen w-screen flex-col bg-[var(--bg-canvas)] text-[var(--text-primary)]'
          : 'flex flex-col space-y-3'
      }
    >
      <ManuscriptToolbar
        orderIndex={node.orderIndex}
        title={node.title}
        versionCount={node.versionHistory.length}
        subView={subView}
        saveStatus={effectiveSaveStatus}
        isFocusMode={isFocusMode}
        isExtracting={isExtracting}
        isExporting={isExporting}
        onChangeSubView={setSubView}
        onToggleFocus={setIsFocusMode}
        onSaveSnapshot={() => handleSaveSnapshot()}
        onExtractAi={handleExtractAi}
        onExportDocx={handleExportDocx}
        onBold={handleBold}
        onItalic={handleItalic}
        onUnderline={handleUnderline}
        onHeading1={handleHeading1}
        onHeading2={handleHeading2}
        onQuote={handleQuote}
        onBullet={handleBullet}
        onNumbered={handleNumbered}
      />

      <div
        className={
          isFocusMode ? 'min-h-0 flex-1 overflow-y-auto px-4 py-4 md:px-8' : ''
        }
      >
        <div className={isFocusMode ? 'mx-auto flex h-full max-w-3xl flex-col' : ''}>
          {subView === 'write' ? (
            <textarea
              ref={textareaRef}
              value={draft}
              onChange={(e) => scheduleAutosave(e.target.value)}
              onKeyDown={handleEditorKeyDown}
              placeholder="Mulai menulis naskah bab ini... Gunakan toolbar untuk Bold, Italic, Underline, Heading, Kutipan, atau Daftar."
              className={`w-full border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none ${
                isFocusMode
                  ? 'min-h-[60vh] flex-1 resize-none border-0 bg-transparent px-1 py-4 text-[17px] leading-[1.9] focus:border-0 md:px-2'
                  : 'min-h-[300px] resize-y px-3.5 py-3 text-sm leading-[1.8]'
              }`}
            />
          ) : subView === 'preview' ? (
            <div
              className={
                isFocusMode
                  ? 'min-h-[60vh] px-1 py-2'
                  : 'min-h-[260px] border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-4 py-3'
              }
            >
              <ManuscriptPreview content={draft} isFocusMode={isFocusMode} />
            </div>
          ) : (
            <VersionHistoryList
              versions={node.versionHistory}
              onSaveSnapshot={handleSaveSnapshot}
              onRestoreVersion={handleRestoreVersion}
              onDeleteVersion={onDeleteVersion}
            />
          )}
        </div>
      </div>

      {feedback ? (
        <div
          className={`flex flex-wrap items-center justify-between gap-2 border px-3 py-2 text-xs ${
            isFocusMode ? 'mx-4 mb-2 max-w-3xl self-center md:w-full' : ''
          } ${
            feedback.type === 'error'
              ? 'border-[var(--danger)]/40 bg-[var(--danger-soft)] text-[var(--danger)]'
              : 'border-[var(--accent)]/40 bg-[var(--accent-soft)] text-[var(--text-primary)]'
          }`}
        >
          <span>{feedback.message}</span>
          {feedback.needsSettings && onOpenSettings ? (
            <button
              type="button"
              onClick={() => {
                setIsFocusMode(false);
                onOpenSettings();
              }}
              className="inline-flex items-center gap-1 font-medium underline underline-offset-2 whitespace-nowrap"
            >
              <Settings className="h-3 w-3" />
              <span>Buka Settings</span>
            </button>
          ) : null}
        </div>
      ) : null}

      <div
        className={`flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-t border-[var(--border-hairline)] font-mono text-[11px] tabular-nums text-[var(--text-muted)] ${
          isFocusMode ? 'bg-[var(--bg-surface)] px-4 py-2.5 md:px-8' : 'pt-2.5'
        }`}
      >
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <span>{wordCount.toLocaleString('id-ID')} kata</span>
          <span aria-hidden="true">·</span>
          <span>{charCount.toLocaleString('id-ID')} karakter</span>
          <span aria-hidden="true">·</span>
          <span>{readingTime}</span>
        </div>
        {isFocusMode ? (
          <span className="hidden text-[10px] text-[var(--text-muted)] sm:inline">
            Esc untuk keluar · Ctrl/Cmd + B/I/U
          </span>
        ) : null}
      </div>

      {!isFocusMode && subView !== 'history' ? (
        <div className="space-y-2 pt-1">
          <button
            type="button"
            onClick={() => handleSaveSnapshot()}
            className="inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-md border border-[var(--border-hairline)] bg-transparent px-3 text-xs font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--bg-surface-subtle)] whitespace-nowrap"
          >
            <Save className="h-3.5 w-3.5" />
            <span>Simpan Snapshot</span>
          </button>

          <button
            type="button"
            onClick={handleExtractAi}
            disabled={isExtracting}
            className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-md bg-[var(--btn-primary-bg)] px-4 text-xs font-semibold text-[var(--btn-primary-fg)] transition-colors hover:bg-[var(--btn-primary-hover)] disabled:cursor-not-allowed disabled:opacity-60 whitespace-nowrap"
          >
            {isExtracting ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                <span>Mengekstrak Metadata...</span>
              </>
            ) : (
              <>
                <Sparkles className="h-3.5 w-3.5" />
                <span>Ekstrak Metadata via AI</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleExportDocx}
            disabled={isExporting}
            className="inline-flex h-9 w-full items-center justify-center gap-2 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-4 text-xs font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--border-strong)] hover:bg-[var(--bg-surface-subtle)] disabled:opacity-60 whitespace-nowrap"
          >
            {isExporting ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <FileText className="h-3.5 w-3.5 text-[var(--accent)]" />
            )}
            <span>Export Bab Ini (.docx)</span>
          </button>
        </div>
      ) : null}
    </div>
  );
}
