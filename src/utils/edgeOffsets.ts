export interface EdgeCurveOffset {
  x: number;
  y: number;
}

export type ProjectEdgeOffsets = Record<string, EdgeCurveOffset>;

const EDGE_OFFSETS_STORAGE_KEY = 'writing-studio.edge-offsets';

type AllEdgeOffsets = Record<string, ProjectEdgeOffsets>;

function isValidOffset(value: unknown): value is EdgeCurveOffset {
  if (!value || typeof value !== 'object') return false;
  const record = value as Record<string, unknown>;
  return (
    typeof record.x === 'number' &&
    Number.isFinite(record.x) &&
    typeof record.y === 'number' &&
    Number.isFinite(record.y)
  );
}

function readAllOffsets(): AllEdgeOffsets {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(EDGE_OFFSETS_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return {};
    }
    return parsed as AllEdgeOffsets;
  } catch {
    return {};
  }
}

function writeAllOffsets(all: AllEdgeOffsets): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(EDGE_OFFSETS_STORAGE_KEY, JSON.stringify(all));
  } catch {
    // Abaikan jika quota storage penuh atau diblokir browser
  }
}

export function loadProjectEdgeOffsets(projectId: string): ProjectEdgeOffsets {
  if (!projectId) return {};
  const all = readAllOffsets();
  const projectMap = all[projectId];
  if (!projectMap || typeof projectMap !== 'object') return {};

  const clean: ProjectEdgeOffsets = {};
  for (const [edgeId, offset] of Object.entries(projectMap)) {
    if (isValidOffset(offset)) {
      clean[edgeId] = { x: Math.round(offset.x), y: Math.round(offset.y) };
    }
  }
  return clean;
}

export function saveEdgeOffset(
  projectId: string,
  edgeId: string,
  offset: EdgeCurveOffset | null
): void {
  if (!projectId || !edgeId) return;
  const all = readAllOffsets();
  const nextProjectMap: ProjectEdgeOffsets = { ...(all[projectId] ?? {}) };

  if (
    !offset ||
    (Math.abs(offset.x) < 2 && Math.abs(offset.y) < 2)
  ) {
    delete nextProjectMap[edgeId];
  } else {
    nextProjectMap[edgeId] = {
      x: Math.round(offset.x),
      y: Math.round(offset.y),
    };
  }

  if (Object.keys(nextProjectMap).length === 0) {
    delete all[projectId];
  } else {
    all[projectId] = nextProjectMap;
  }
  writeAllOffsets(all);
}

export function cleanupProjectEdgeOffsets(
  projectId: string,
  validEdgeIds: Set<string>
): boolean {
  if (!projectId) return false;
  const all = readAllOffsets();
  const projectMap = all[projectId];
  if (!projectMap) return false;

  let changed = false;
  const nextProjectMap: ProjectEdgeOffsets = {};
  for (const [edgeId, offset] of Object.entries(projectMap)) {
    if (validEdgeIds.has(edgeId) && isValidOffset(offset)) {
      nextProjectMap[edgeId] = offset;
    } else {
      changed = true;
    }
  }

  if (!changed) return false;
  if (Object.keys(nextProjectMap).length === 0) {
    delete all[projectId];
  } else {
    all[projectId] = nextProjectMap;
  }
  writeAllOffsets(all);
  return true;
}
