import React from 'react';
import { AlertCircle, RefreshCw } from 'lucide-react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error.message || 'Terjadi kesalahan tidak terduga.',
    };
  }

  componentDidCatch(error: Error): void {
    console.error('ErrorBoundary caught error:', error);
  }

  private getFriendlyMessage(raw: string): string {
    try {
      const parsed = JSON.parse(raw) as { error?: string; operationType?: string };
      if (parsed && typeof parsed.error === 'string') {
        if (parsed.error.includes('Quota exceeded')) {
          return 'Kuota harian database cloud telah tercapai. Silakan coba kembali besok setelah kuota direset.';
        }
        if (parsed.error.includes('permissions')) {
          return 'Akses ke database cloud ditolak. Pastikan Anda masuk dengan akun pemilik yang sah.';
        }
        return `Terjadi kendala saat ${parsed.operationType ?? 'memproses'} data cloud.`;
      }
    } catch {
      // Not a JSON-wrapped Firestore error
    }
    return raw;
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen w-full items-center justify-center bg-[var(--bg-canvas)] px-5 py-16 text-[var(--text-primary)]">
          <div className="w-full max-w-md rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-8">
            <div className="flex h-10 w-10 items-center justify-center rounded-md border border-[var(--danger)]/40 bg-[var(--danger-soft)] text-[var(--danger)]">
              <AlertCircle className="h-5 w-5" strokeWidth={1.5} />
            </div>
            <p className="mt-5 text-[11px] font-semibold uppercase tracking-[0.2em] text-[var(--danger)]">
              Gangguan Aplikasi
            </p>
            <h1 className="mt-2 font-serif text-3xl font-bold tracking-tight">
              Muat Ulang Ruang Kerja
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-[var(--text-muted)]">
              {this.getFriendlyMessage(this.state.message)}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-6 inline-flex h-10 items-center gap-2 rounded-md bg-[var(--btn-primary-bg)] px-5 text-xs font-semibold text-[var(--btn-primary-fg)] transition-colors hover:bg-[var(--btn-primary-hover)]"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>Muat Ulang Halaman</span>
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
