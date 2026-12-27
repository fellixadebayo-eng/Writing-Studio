import { Project, StoryNode } from '../types';

const STORAGE_KEY = 'writing-studio.projects.v2';
const LEGACY_STORAGE_KEY = 'writing-studio.projects.v1';
const GEMINI_API_KEY_STORAGE = 'writing-studio.gemini-api-key';

export function loadGeminiApiKey(): string {
  try {
    return window.localStorage.getItem(GEMINI_API_KEY_STORAGE)?.trim() ?? '';
  } catch {
    return '';
  }
}

export function saveGeminiApiKey(apiKey: string): void {
  try {
    const trimmed = apiKey.trim();
    if (trimmed) {
      window.localStorage.setItem(GEMINI_API_KEY_STORAGE, trimmed);
    } else {
      window.localStorage.removeItem(GEMINI_API_KEY_STORAGE);
    }
  } catch {
    // Ignore storage errors gracefully
  }
}

export function countWords(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).length;
}

export function generateId(prefix: string): string {
  const randomPart =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().slice(0, 8)
      : Math.random().toString(36).slice(2, 10);
  return `${prefix}-${randomPart}`;
}

export function formatShortDate(isoDate: string): string {
  try {
    return new Intl.DateTimeFormat('id-ID', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    }).format(new Date(isoDate));
  } catch {
    return isoDate;
  }
}

export function formatDateTime(isoDate: string): string {
  try {
    return new Intl.DateTimeFormat('id-ID', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(isoDate));
  } catch {
    return isoDate;
  }
}

export function sortNodesByOrder(nodes: StoryNode[]): StoryNode[] {
  return [...nodes].sort((a, b) => {
    if (a.orderIndex !== b.orderIndex) {
      return a.orderIndex - b.orderIndex;
    }
    return a.createdAt.localeCompare(b.createdAt);
  });
}

export function loadProjects(): Project[] {
  try {
    // Clear legacy seeded dummy projects from previous stage
    if (window.localStorage.getItem(LEGACY_STORAGE_KEY)) {
      window.localStorage.removeItem(LEGACY_STORAGE_KEY);
    }
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return [];
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return [];
    }
    return parsed.map((proj) => {
      const p = proj as Partial<Project>;
      const nodes = Array.isArray(p.nodes)
        ? p.nodes.map((rawNode) => {
            const { googleDocsUrl: _legacyDocsUrl, ...node } = rawNode as typeof rawNode & {
              googleDocsUrl?: unknown;
            };
            const versionHistory = Array.isArray(node.versionHistory)
              ? node.versionHistory.map((rawVer) => {
                  const { googleDocsUrl: _legacyVerUrl, ...ver } = rawVer as typeof rawVer & {
                    googleDocsUrl?: unknown;
                  };
                  return ver;
                })
              : [];
            return {
              ...node,
              manuscript: typeof node.manuscript === 'string' ? node.manuscript : '',
              characterIds: Array.isArray(node.characterIds) ? node.characterIds : [],
              locationIds: Array.isArray(node.locationIds) ? node.locationIds : [],
              versionHistory,
            };
          })
        : [];
      return {
        ...p,
        nodes,
        edges: Array.isArray(p.edges) ? p.edges : [],
        characters: Array.isArray(p.characters) ? p.characters : [],
        locations: Array.isArray(p.locations) ? p.locations : [],
        relationshipLogs: Array.isArray(p.relationshipLogs) ? p.relationshipLogs : [],
      } as Project;
    });
  } catch {
    return [];
  }
}

export function saveProjects(projects: Project[]): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(projects));
  } catch {
    // Ignore storage quota failures gracefully in Stage 1 localStorage mode
  }
}
