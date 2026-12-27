import { useCallback, useEffect, useRef, useState } from 'react';
import { formatCloudErrorMessage } from '../firebase';
import { Project } from '../types';
import {
  CloudSnapshotIndex,
  createEmptySnapshotIndex,
  loadAllProjectsFromCloud,
  migrateLocalProjectsToCloud,
  syncProjectsToCloud,
} from '../utils/firestoreService';
import { loadProjects as loadLocalProjects, saveProjects as saveLocalProjects } from '../utils/storage';

export type CloudSyncStatus = 'idle' | 'loading' | 'saving' | 'saved' | 'error';

const CLOUD_SYNC_DEBOUNCE_MS = 1600;

interface UseCloudSyncOptions {
  uid: string | null;
  isLocalFallback: boolean;
  projects: Project[];
  setProjects: React.Dispatch<React.SetStateAction<Project[]>>;
  onResetSelection: () => void;
}

export function useCloudSync({
  uid,
  isLocalFallback,
  projects,
  setProjects,
  onResetSelection,
}: UseCloudSyncOptions) {
  const [cloudStatus, setCloudStatus] = useState<CloudSyncStatus>(
    uid ? 'loading' : 'idle'
  );
  const [cloudError, setCloudError] = useState<string | null>(null);
  const [hasLoadedCloud, setHasLoadedCloud] = useState(false);
  const [localBackupCount, setLocalBackupCount] = useState<number>(() => {
    try {
      return loadLocalProjects().length;
    } catch {
      return 0;
    }
  });

  const snapshotIndexRef = useRef<CloudSnapshotIndex>(createEmptySnapshotIndex());
  const debounceTimerRef = useRef<number | null>(null);
  const isSyncingRef = useRef(false);
  const pendingProjectsRef = useRef<Project[] | null>(null);
  const latestProjectsRef = useRef<Project[]>(projects);
  const skipNextSyncRef = useRef(false);
  const activeUidRef = useRef<string | null>(uid);

  latestProjectsRef.current = projects;
  activeUidRef.current = uid;

  const clearDebounce = useCallback(() => {
    if (debounceTimerRef.current !== null) {
      window.clearTimeout(debounceTimerRef.current);
      debounceTimerRef.current = null;
    }
  }, []);

  const runSync = useCallback(async (targetUid: string, snapshot: Project[]) => {
    if (isSyncingRef.current) {
      pendingProjectsRef.current = snapshot;
      return;
    }

    isSyncingRef.current = true;
    setCloudStatus('saving');
    setCloudError(null);

    try {
      const { nextIndex, writeCount } = await syncProjectsToCloud(
        targetUid,
        snapshot,
        snapshotIndexRef.current
      );
      if (activeUidRef.current === targetUid) {
        snapshotIndexRef.current = nextIndex;
        setCloudStatus('saved');
        if (writeCount === 0 && !pendingProjectsRef.current) {
          setCloudError(null);
        }
      }
    } catch (error) {
      if (activeUidRef.current === targetUid) {
        setCloudStatus('error');
        setCloudError(formatCloudErrorMessage(error));
      }
    } finally {
      isSyncingRef.current = false;
      const queued = pendingProjectsRef.current;
      pendingProjectsRef.current = null;
      if (queued && activeUidRef.current === targetUid) {
        void runSync(targetUid, queued);
      }
    }
  }, []);

  const refreshFromCloud = useCallback(async () => {
    if (!uid) return;
    clearDebounce();
    pendingProjectsRef.current = null;
    setCloudStatus('loading');
    setCloudError(null);

    try {
      const { projects: remoteProjects, index } = await loadAllProjectsFromCloud(uid);
      if (activeUidRef.current !== uid) return;
      snapshotIndexRef.current = index;
      skipNextSyncRef.current = true;
      setProjects(remoteProjects);
      setHasLoadedCloud(true);
      setCloudStatus('saved');
    } catch (error) {
      if (activeUidRef.current !== uid) return;
      setHasLoadedCloud(true);
      setCloudStatus('error');
      setCloudError(formatCloudErrorMessage(error));
    }
  }, [uid, clearDebounce, setProjects]);

  useEffect(() => {
    setLocalBackupCount(loadLocalProjects().length);
  }, []);

  // Load projects when authenticated UID changes
  useEffect(() => {
    clearDebounce();
    pendingProjectsRef.current = null;

    if (!uid) {
      snapshotIndexRef.current = createEmptySnapshotIndex();
      setHasLoadedCloud(false);
      onResetSelection();
      if (isLocalFallback) {
        setProjects(loadLocalProjects());
        setCloudStatus('saved');
        setCloudError(null);
      } else {
        setProjects([]);
        setCloudStatus('idle');
        setCloudError(null);
      }
      return;
    }

    onResetSelection();
    void refreshFromCloud();
  }, [uid, isLocalFallback, clearDebounce, refreshFromCloud, onResetSelection, setProjects]);

  // Persist changes (debounced Firestore sync in cloud mode, localStorage in fallback mode)
  useEffect(() => {
    if (isLocalFallback && !uid) {
      saveLocalProjects(projects);
      setLocalBackupCount(projects.length);
      setCloudStatus('saved');
      return;
    }

    if (!uid || !hasLoadedCloud) {
      return;
    }

    if (skipNextSyncRef.current) {
      skipNextSyncRef.current = false;
      return;
    }

    setCloudStatus('saving');
    setCloudError(null);
    clearDebounce();

    debounceTimerRef.current = window.setTimeout(() => {
      debounceTimerRef.current = null;
      void runSync(uid, latestProjectsRef.current);
    }, CLOUD_SYNC_DEBOUNCE_MS);
  }, [projects, uid, isLocalFallback, hasLoadedCloud, clearDebounce, runSync]);

  // Flush pending debounced writes before unmount
  useEffect(() => {
    return () => {
      clearDebounce();
    };
  }, [clearDebounce]);

  const flushCloudSync = useCallback(async () => {
    if (!uid || !hasLoadedCloud) return;
    if (debounceTimerRef.current !== null) {
      clearDebounce();
      await runSync(uid, latestProjectsRef.current);
    }
  }, [uid, hasLoadedCloud, clearDebounce, runSync]);

  const migrateFromLocal = useCallback(async (): Promise<{
    ok: boolean;
    count: number;
    error?: string;
  }> => {
    if (!uid) {
      return {
        ok: false,
        count: 0,
        error: 'Masuk dengan akun Google terlebih dahulu untuk migrasi ke cloud.',
      };
    }

    const localData = loadLocalProjects();
    if (localData.length === 0) {
      return {
        ok: false,
        count: 0,
        error: 'Tidak ditemukan data proyek di localStorage browser ini.',
      };
    }

    clearDebounce();
    setCloudStatus('saving');
    setCloudError(null);

    try {
      const { mergedProjects, nextIndex, migratedCount } =
        await migrateLocalProjectsToCloud(
          uid,
          localData,
          latestProjectsRef.current,
          snapshotIndexRef.current
        );
      snapshotIndexRef.current = nextIndex;
      skipNextSyncRef.current = true;
      setProjects(mergedProjects);
      setCloudStatus('saved');
      return { ok: true, count: migratedCount };
    } catch (error) {
      const msg = formatCloudErrorMessage(error);
      setCloudStatus('error');
      setCloudError(msg);
      return { ok: false, count: 0, error: msg };
    }
  }, [uid, clearDebounce, setProjects]);

  return {
    cloudStatus,
    cloudError,
    hasLoadedCloud: isLocalFallback ? true : hasLoadedCloud,
    localBackupCount,
    refreshFromCloud,
    migrateFromLocal,
    flushCloudSync,
  };
}
