import React from 'react';
import { AlertCircle, Check, Cloud, Loader2, RefreshCw } from 'lucide-react';
import { CloudSyncStatus } from '../hooks/useCloudSync';

interface CloudSyncBadgeProps {
  status: CloudSyncStatus;
  error?: string | null;
  isLocalFallback?: boolean;
  onRetry?: () => void;
}

export function CloudSyncBadge({
  status,
  error,
  isLocalFallback = false,
  onRetry,
}: CloudSyncBadgeProps) {
  if (isLocalFallback) {
    return (
      <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-[var(--text-muted)] whitespace-nowrap shrink-0">
        <Cloud className="h-3.5 w-3.5 text-[var(--text-muted)]" />
        <span>Mode Lokal</span>
      </span>
    );
  }

  if (status === 'loading') {
    return (
      <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-[var(--text-muted)] whitespace-nowrap shrink-0">
        <Loader2 className="h-3.5 w-3.5 animate-spin text-[var(--accent)]" />
        <span>Memuat Cloud...</span>
      </span>
    );
  }

  if (status === 'saving') {
    return (
      <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-[var(--text-secondary)] whitespace-nowrap shrink-0">
        <Loader2 className="h-3.5 w-3.5 animate-spin text-[var(--accent)]" />
        <span>Menyimpan ke Cloud...</span>
      </span>
    );
  }

  if (status === 'error') {
    return (
      <button
        type="button"
        onClick={onRetry}
        title={error || 'Gagal menyinkronkan ke cloud. Klik untuk mencoba ulang.'}
        className="inline-flex items-center gap-1.5 font-mono text-[11px] text-[var(--danger)] hover:underline whitespace-nowrap shrink-0"
      >
        <AlertCircle className="h-3.5 w-3.5" />
        <span>Error</span>
        {onRetry ? <RefreshCw className="h-3 w-3" /> : null}
      </button>
    );
  }

  return (
    <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-[var(--text-muted)] whitespace-nowrap shrink-0">
      <Check className="h-3.5 w-3.5 text-[var(--accent)]" />
      <span>Tersimpan</span>
    </span>
  );
}
