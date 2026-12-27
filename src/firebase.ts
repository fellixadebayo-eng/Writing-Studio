import { FirebaseApp, getApp, getApps, initializeApp } from 'firebase/app';
import { Auth, getAuth, GoogleAuthProvider } from 'firebase/auth';
import {
  doc,
  Firestore,
  getDocFromServer,
  getFirestore,
  initializeFirestore,
} from 'firebase/firestore';
import appletConfig from '../firebase-applet-config.json';

/**
 * Email tunggal yang diizinkan mengakses ruang kerja privat Writing Studio.
 * Sinkronkan nilai ini dengan aturan di `firestore.rules`.
 */
export const ALLOWED_EMAIL = 'fellixadebayo@gmail.com';

/**
 * Konfigurasi Firebase membaca environment variable Vite (VITE_FIREBASE_*)
 * terlebih dahulu sebagai override jika aplikasi di-deploy di luar AI Studio,
 * lalu fallback ke `firebase-applet-config.json` yang diprovisikan otomatis.
 *
 * Panduan konfigurasi manual (di file `.env` root proyek):
 *   VITE_FIREBASE_API_KEY=...
 *   VITE_FIREBASE_AUTH_DOMAIN=...
 *   VITE_FIREBASE_PROJECT_ID=...
 *   VITE_FIREBASE_STORAGE_BUCKET=...
 *   VITE_FIREBASE_MESSAGING_SENDER_ID=...
 *   VITE_FIREBASE_APP_ID=...
 *   VITE_FIREBASE_DATABASE_ID=...
 */
const env = import.meta.env;

export const firebaseConfig = {
  apiKey: (env.VITE_FIREBASE_API_KEY as string | undefined) || appletConfig?.apiKey || '',
  authDomain:
    (env.VITE_FIREBASE_AUTH_DOMAIN as string | undefined) || appletConfig?.authDomain || '',
  projectId:
    (env.VITE_FIREBASE_PROJECT_ID as string | undefined) || appletConfig?.projectId || '',
  storageBucket:
    (env.VITE_FIREBASE_STORAGE_BUCKET as string | undefined) ||
    appletConfig?.storageBucket ||
    '',
  messagingSenderId:
    (env.VITE_FIREBASE_MESSAGING_SENDER_ID as string | undefined) ||
    appletConfig?.messagingSenderId ||
    '',
  appId: (env.VITE_FIREBASE_APP_ID as string | undefined) || appletConfig?.appId || '',
};

const firestoreDatabaseId =
  (env.VITE_FIREBASE_DATABASE_ID as string | undefined) ||
  appletConfig?.firestoreDatabaseId ||
  '';

export const isFirebaseConfigured = Boolean(
  firebaseConfig.apiKey &&
    firebaseConfig.authDomain &&
    firebaseConfig.projectId &&
    firebaseConfig.appId &&
    firebaseConfig.projectId !== 'remixed-project-id'
);

let appInstance: FirebaseApp | null = null;
let authInstance: Auth | null = null;
let dbInstance: Firestore | null = null;
let providerInstance: GoogleAuthProvider | null = null;

if (isFirebaseConfigured) {
  try {
    appInstance = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
    authInstance = getAuth(appInstance);
    // Gunakan long-polling agar koneksi Firestore stabil di dalam iframe/proxy
    // sekaligus meneruskan firestoreDatabaseId eksplisit.
    try {
      dbInstance = initializeFirestore(
        appInstance,
        { experimentalForceLongPolling: true },
        firestoreDatabaseId || undefined
      );
    } catch {
      dbInstance = firestoreDatabaseId
        ? getFirestore(appInstance, firestoreDatabaseId)
        : getFirestore(appInstance);
    }
    providerInstance = new GoogleAuthProvider();
    providerInstance.setCustomParameters({ prompt: 'select_account' });
  } catch (error) {
    console.error('Gagal menginisialisasi Firebase:', error);
    appInstance = null;
    authInstance = null;
    dbInstance = null;
    providerInstance = null;
  }
}

export const app = appInstance;
export const auth = authInstance;
export const db = dbInstance;
export const googleProvider = providerInstance;

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const currentUser = auth?.currentUser ?? null;
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: currentUser?.uid,
      email: currentUser?.email,
      emailVerified: currentUser?.emailVerified,
      isAnonymous: currentUser?.isAnonymous,
      tenantId: currentUser?.tenantId,
      providerInfo:
        currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) ?? [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error:', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export function isQuotaExceededError(error: unknown): boolean {
  const message = error instanceof Error ? error.message : String(error);
  return (
    message.includes('Quota exceeded') ||
    message.includes('resource-exhausted')
  );
}

export function formatCloudErrorMessage(error: unknown): string {
  const raw = error instanceof Error ? error.message : String(error);
  if (isQuotaExceededError(error)) {
    return 'Kuota harian Firestore tercapai. Coba lagi besok setelah reset.';
  }
  if (raw.includes('Missing or insufficient permissions') || raw.includes('permission-denied')) {
    return 'Akses ditolak oleh aturan keamanan Firestore.';
  }
  if (raw.includes('the client is offline') || raw.includes('unavailable')) {
    return 'Perangkat sedang offline. Perubahan akan tersimpan saat terhubung.';
  }
  return 'Gagal menyinkronkan data ke cloud.';
}

async function testConnection(attempt = 0): Promise<void> {
  if (!db) return;
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return;
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    if (message.includes('the client is offline')) {
      if (attempt < 1) {
        window.setTimeout(() => {
          void testConnection(attempt + 1);
        }, 1200);
        return;
      }
      console.warn('Firestore connection check could not reach server while booting:', message);
    }
  }
}

if (typeof window !== 'undefined') {
  window.setTimeout(() => {
    void testConnection();
  }, 500);
}
