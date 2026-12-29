import React, { useCallback, useEffect, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import { AlertCircle, Database, Loader2, Lock, LogIn, ShieldCheck } from 'lucide-react';
import {
  ALLOWED_EMAIL,
  auth,
  googleProvider,
  isFirebaseConfigured,
} from '../firebase';

export interface AuthSession {
  user: User | null;
  isLocalFallback: boolean;
  onLogout: () => Promise<void>;
}

interface AuthGateProps {
  children: (session: AuthSession) => React.ReactNode;
}

function isAuthorizedUser(candidate: User | null): boolean {
  if (!candidate) return false;
  const email = candidate.email?.trim().toLowerCase() ?? '';
  return email === ALLOWED_EMAIL.toLowerCase() && candidate.emailVerified === true;
}

function mapAuthErrorMessage(error: unknown): string {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code?: unknown }).code)
      : '';
  if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
    return 'Proses masuk dibatalkan. Silakan coba lagi.';
  }
  if (code === 'auth/popup-blocked') {
    return 'Popup masuk diblokir oleh browser. Izinkan popup untuk situs ini.';
  }
  if (code === 'auth/network-request-failed') {
    return 'Gagal terhubung ke layanan autentikasi. Periksa koneksi internet Anda.';
  }
  if (code === 'auth/unauthorized-domain') {
    return 'Domain ini belum didaftarkan di Firebase Authentication (Authorized Domains).';
  }
  return 'Gagal masuk dengan akun Google. Silakan coba beberapa saat lagi.';
}

export function AuthGate({ children }: AuthGateProps) {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(!isFirebaseConfigured || !auth);
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [isLocalFallback, setIsLocalFallback] = useState(false);

  useEffect(() => {
    const authClient = auth;
    if (!isFirebaseConfigured || !authClient) {
      setAuthReady(true);
      return;
    }

    const unsubscribe = onAuthStateChanged(authClient, (currentUser) => {
      if (!currentUser) {
        setUser(null);
        setAuthReady(true);
        return;
      }

      if (!isAuthorizedUser(currentUser)) {
        setUser(null);
        setAuthError('Akses ditolak. Aplikasi ini bersifat privat.');
        setAuthReady(true);
        void signOut(authClient);
        return;
      }

      setAuthError(null);
      setUser(currentUser);
      setAuthReady(true);
    });

    return () => unsubscribe();
  }, []);

  const handleGoogleSignIn = useCallback(async () => {
    if (!auth || !googleProvider) return;
    setAuthError(null);
    setIsSigningIn(true);
    try {
      const credential = await signInWithPopup(auth, googleProvider);
      if (!isAuthorizedUser(credential.user)) {
        await signOut(auth);
        setUser(null);
        setAuthError('Akses ditolak. Aplikasi ini bersifat privat.');
        return;
      }
      setUser(credential.user);
    } catch (error) {
      setAuthError(mapAuthErrorMessage(error));
    } finally {
      setIsSigningIn(false);
    }
  }, []);

  const handleLogout = useCallback(async () => {
    if (isLocalFallback) {
      setIsLocalFallback(false);
      return;
    }
    if (!auth) return;
    await signOut(auth);
    setUser(null);
    setAuthError(null);
  }, [isLocalFallback]);

  // Mode fallback lokal hanya jika konfigurasi Firebase belum diisi
  if (!isFirebaseConfigured || !auth) {
    if (isLocalFallback) {
      return <>{children({ user: null, isLocalFallback: true, onLogout: handleLogout })}</>;
    }

    return (
      <div className="flex min-h-[calc(100vh-4rem)] w-full items-center justify-center bg-[var(--bg-canvas)] px-5 py-16 text-[var(--text-primary)]">
        <div className="w-full max-w-lg rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-8 md:p-10">
          <div className="flex h-11 w-11 items-center justify-center rounded-md border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--accent)]">
            <Database className="h-5 w-5" strokeWidth={1.5} />
          </div>

          <p className="mt-6 text-[11px] font-semibold uppercase tracking-[0.2em] text-[var(--accent)]">
            Konfigurasi Cloud
          </p>
          <h1 className="mt-2 font-serif text-3xl font-bold leading-tight tracking-tight sm:text-4xl">
            Writing Studio
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-[var(--text-muted)]">
            Konfigurasi Firebase belum terdeteksi. Untuk mengaktifkan autentikasi Google dan sinkronisasi Firestore, isi variabel berikut pada file <span className="font-mono text-[var(--text-secondary)]">.env</span> atau perbarui <span className="font-mono text-[var(--text-secondary)]">firebase-applet-config.json</span>.
          </p>

          <div className="mt-5 rounded-md border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-4 font-mono text-[11px] leading-relaxed text-[var(--text-secondary)]">
            <p>VITE_FIREBASE_API_KEY</p>
            <p>VITE_FIREBASE_AUTH_DOMAIN</p>
            <p>VITE_FIREBASE_PROJECT_ID</p>
            <p>VITE_FIREBASE_STORAGE_BUCKET</p>
            <p>VITE_FIREBASE_MESSAGING_SENDER_ID</p>
            <p>VITE_FIREBASE_APP_ID</p>
          </div>

          <button
            type="button"
            onClick={() => setIsLocalFallback(true)}
            className="mt-6 inline-flex h-10 w-full items-center justify-center gap-2 rounded-md bg-[var(--btn-primary-bg)] px-5 text-xs font-semibold text-[var(--btn-primary-fg)] transition-colors hover:bg-[var(--btn-primary-hover)]"
          >
            <span>Lanjutkan dalam Mode Lokal Sementara</span>
          </button>
        </div>
      </div>
    );
  }

  if (!authReady) {
    return (
      <div className="flex min-h-[calc(100vh-4rem)] w-full flex-col items-center justify-center bg-[var(--bg-canvas)] px-5 text-[var(--text-primary)]">
        <Loader2 className="h-5 w-5 animate-spin text-[var(--accent)]" />
        <p className="mt-4 font-mono text-xs tracking-wide text-[var(--text-muted)]">
          Memverifikasi sesi privat...
        </p>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="flex min-h-[calc(100vh-4rem)] w-full items-center justify-center bg-[var(--bg-canvas)] px-5 py-16 text-[var(--text-primary)]">
        <div className="w-full max-w-md rounded-md border border-[var(--border-hairline)] bg-[var(--bg-surface)]">
          {/* Header editorial */}
          <div className="border-b border-[var(--border-hairline)] px-8 pb-7 pt-8">
            <div className="flex items-center justify-between gap-4">
              <div className="flex h-10 w-10 items-center justify-center rounded-md border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--text-primary)]">
                <Lock className="h-4 w-4" strokeWidth={1.5} />
              </div>
              <span className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.16em] text-[var(--text-muted)]">
                <ShieldCheck className="h-3.5 w-3.5 text-[var(--accent)]" />
                <span>Arsip Privat</span>
              </span>
            </div>

            <p className="mt-6 text-[11px] font-semibold uppercase tracking-[0.2em] text-[var(--accent)]">
              Ruang Kerja Menulis
            </p>
            <h1 className="mt-2 font-serif text-4xl font-bold leading-[1.1] tracking-tight text-[var(--text-primary)]">
              Writing Studio
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-[var(--text-muted)]">
              Masuk menggunakan akun Google terdaftar untuk membuka arsip naskah, kanvas alur cerita, dan sinkronisasi cloud lintas perangkat.
            </p>
          </div>

          {/* Action area */}
          <div className="px-8 py-7">
            {authError ? (
              <div
                role="alert"
                className="mb-5 flex items-start gap-2.5 rounded-md border border-[var(--danger)]/40 bg-[var(--danger-soft)] px-3.5 py-3 text-xs leading-relaxed text-[var(--danger)]"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{authError}</span>
              </div>
            ) : null}

            <button
              type="button"
              onClick={handleGoogleSignIn}
              disabled={isSigningIn}
              className="inline-flex h-11 w-full items-center justify-center gap-2.5 rounded-md bg-[var(--btn-primary-bg)] px-5 text-sm font-medium text-[var(--btn-primary-fg)] transition-colors hover:bg-[var(--btn-primary-hover)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--bg-surface)] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSigningIn ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Menghubungkan akun...</span>
                </>
              ) : (
                <>
                  <LogIn className="h-4 w-4" />
                  <span>Masuk dengan Google</span>
                </>
              )}
            </button>

            <p className="mt-5 text-center font-mono text-[10px] leading-relaxed text-[var(--text-muted)]">
              Akses dibatasi secara ketat hanya untuk pemilik ruang kerja ini.
            </p>
          </div>
        </div>
      </div>
    );
  }

  return <>{children({ user, isLocalFallback: false, onLogout: handleLogout })}</>;
}
