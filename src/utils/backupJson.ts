import { saveAs } from 'file-saver';
import { Project, StoryNode } from '../types';
import { generateId } from './storage';

interface BackupEnvelope {
  app: 'writing-studio';
  version: number;
  exportedAt: string;
  scope: 'single-project' | 'all-projects';
  projects: Project[];
}

export interface BackupValidationResult {
  ok: true;
  projects: Project[];
  scope: 'single-project' | 'all-projects';
}

export interface BackupValidationError {
  ok: false;
  error: string;
}

function sanitizeFileSlug(raw: string): string {
  return (
    raw
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9-_]+/gi, '-')
      .replace(/-+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 64) || 'backup'
  );
}

function getDateStamp(): string {
  return new Date().toISOString().slice(0, 10);
}

export function exportSingleProjectJson(project: Project): void {
  const payload: BackupEnvelope = {
    app: 'writing-studio',
    version: 3,
    exportedAt: new Date().toISOString(),
    scope: 'single-project',
    projects: [project],
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: 'application/json;charset=utf-8',
  });
  saveAs(blob, `studio-${sanitizeFileSlug(project.title)}-${getDateStamp()}.json`);
}

export function exportAllProjectsJson(projects: Project[]): void {
  const payload: BackupEnvelope = {
    app: 'writing-studio',
    version: 3,
    exportedAt: new Date().toISOString(),
    scope: 'all-projects',
    projects,
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], {
    type: 'application/json;charset=utf-8',
  });
  saveAs(blob, `studio-semua-proyek-${getDateStamp()}.json`);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function normalizeNode(raw: unknown, fallbackIndex: number): StoryNode | null {
  if (!isRecord(raw)) return null;
  const now = new Date().toISOString();
  const posRaw = isRecord(raw.position) ? raw.position : null;
  const x =
    posRaw && typeof posRaw.x === 'number' && Number.isFinite(posRaw.x)
      ? posRaw.x
      : 120 + fallbackIndex * 300;
  const y =
    posRaw && typeof posRaw.y === 'number' && Number.isFinite(posRaw.y)
      ? posRaw.y
      : 120;

  return {
    id:
      typeof raw.id === 'string' && raw.id.trim()
        ? raw.id.trim()
        : generateId('node'),
    title:
      typeof raw.title === 'string' ? raw.title : `Bab ${fallbackIndex + 1}`,
    orderIndex:
      typeof raw.orderIndex === 'number' &&
      Number.isFinite(raw.orderIndex) &&
      raw.orderIndex >= 1
        ? Math.floor(raw.orderIndex)
        : fallbackIndex + 1,
    timelineLabel:
      typeof raw.timelineLabel === 'string' ? raw.timelineLabel : '',
    synopsis: typeof raw.synopsis === 'string' ? raw.synopsis : '',
    manuscript: typeof raw.manuscript === 'string' ? raw.manuscript : '',
    position: { x, y },
    characterIds: Array.isArray(raw.characterIds)
      ? raw.characterIds.filter((id): id is string => typeof id === 'string')
      : [],
    locationIds: Array.isArray(raw.locationIds)
      ? raw.locationIds.filter((id): id is string => typeof id === 'string')
      : [],
    versionHistory: Array.isArray(raw.versionHistory)
      ? raw.versionHistory.filter(isRecord).map((ver, vIdx) => ({
          id:
            typeof ver.id === 'string' && ver.id.trim()
              ? ver.id
              : generateId('ver'),
          label:
            typeof ver.label === 'string' ? ver.label : `Versi ${vIdx + 1}`,
          summary: typeof ver.summary === 'string' ? ver.summary : '',
          content: typeof ver.content === 'string' ? ver.content : undefined,
          wordCount:
            typeof ver.wordCount === 'number' ? ver.wordCount : undefined,
          createdAt: typeof ver.createdAt === 'string' ? ver.createdAt : now,
        }))
      : [],
    createdAt: typeof raw.createdAt === 'string' ? raw.createdAt : now,
    updatedAt: typeof raw.updatedAt === 'string' ? raw.updatedAt : now,
  };
}

function normalizeProject(raw: unknown): Project | null {
  if (!isRecord(raw)) return null;
  if (typeof raw.title !== 'string' || !raw.title.trim()) return null;
  if (!Array.isArray(raw.nodes)) return null;

  const now = new Date().toISOString();
  const nodes = raw.nodes
    .map((node, index) => normalizeNode(node, index))
    .filter((node): node is StoryNode => node !== null);

  return {
    id:
      typeof raw.id === 'string' && raw.id.trim()
        ? raw.id.trim()
        : generateId('proj'),
    title: raw.title.trim(),
    genre: typeof raw.genre === 'string' ? raw.genre : 'Umum',
    description: typeof raw.description === 'string' ? raw.description : '',
    nodes,
    edges: Array.isArray(raw.edges)
      ? (raw.edges.filter(isRecord) as unknown as Project['edges'])
      : [],
    characters: Array.isArray(raw.characters)
      ? (raw.characters.filter(isRecord) as unknown as Project['characters'])
      : [],
    locations: Array.isArray(raw.locations)
      ? (raw.locations.filter(isRecord) as unknown as Project['locations'])
      : [],
    relationshipLogs: Array.isArray(raw.relationshipLogs)
      ? (raw.relationshipLogs.filter(
          isRecord
        ) as unknown as Project['relationshipLogs'])
      : [],
    createdAt: typeof raw.createdAt === 'string' ? raw.createdAt : now,
    updatedAt: typeof raw.updatedAt === 'string' ? raw.updatedAt : now,
  };
}

export function validateBackupJson(
  rawText: string
): BackupValidationResult | BackupValidationError {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    return {
      ok: false,
      error: 'File tidak berisi JSON yang valid.',
    };
  }

  let candidateList: unknown[] = [];
  let scope: 'single-project' | 'all-projects' = 'all-projects';

  if (Array.isArray(parsed)) {
    candidateList = parsed;
    scope = parsed.length === 1 ? 'single-project' : 'all-projects';
  } else if (isRecord(parsed)) {
    if (Array.isArray(parsed.projects)) {
      candidateList = parsed.projects;
      scope =
        parsed.scope === 'single-project' || parsed.projects.length === 1
          ? 'single-project'
          : 'all-projects';
    } else if (isRecord(parsed.project)) {
      candidateList = [parsed.project];
      scope = 'single-project';
    } else {
      candidateList = [parsed];
      scope = 'single-project';
    }
  } else {
    return {
      ok: false,
      error: 'Struktur cadangan JSON tidak dikenali.',
    };
  }

  if (candidateList.length === 0) {
    return {
      ok: false,
      error: 'File cadangan tidak mengandung proyek apa pun.',
    };
  }

  const validProjects = candidateList
    .map((item) => normalizeProject(item))
    .filter((proj): proj is Project => proj !== null);

  if (validProjects.length === 0) {
    return {
      ok: false,
      error:
        'Format proyek di dalam JSON tidak sesuai. Pastikan proyek memiliki judul dan daftar bab (nodes).',
    };
  }

  return {
    ok: true,
    projects: validProjects,
    scope,
  };
}

export async function readAndValidateBackupFile(
  file: File
): Promise<BackupValidationResult | BackupValidationError> {
  if (!file.name.toLowerCase().endsWith('.json') && file.type && !file.type.includes('json')) {
    return {
      ok: false,
      error: 'Harap pilih file cadangan berformat .json.',
    };
  }

  try {
    const text = await file.text();
    return validateBackupJson(text);
  } catch {
    return {
      ok: false,
      error: 'Gagal membaca isi file cadangan.',
    };
  }
}
