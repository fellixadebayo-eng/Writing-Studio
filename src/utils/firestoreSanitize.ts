import { Timestamp } from 'firebase/firestore';
import {
  Character,
  CharacterCategory,
  Location,
  Project,
  RelationshipLog,
  StoryEdge,
  StoryNode,
  StoryVersion,
} from '../types';

const VALID_ID_REGEX = /^[a-zA-Z0-9_\-]+$/;
const VALID_CATEGORIES = new Set<CharacterCategory>([
  'protagonist',
  'antagonist',
  'supporting',
  'minor',
  'mention',
]);

export function isValidFirestoreId(value: string): boolean {
  return value.length >= 1 && value.length <= 128 && VALID_ID_REGEX.test(value);
}

export function clampString(value: unknown, maxLength: number, fallback = ''): string {
  const str = typeof value === 'string' ? value : fallback;
  return str.length > maxLength ? str.slice(0, maxLength) : str;
}

export function clampStringList(value: unknown, maxItems: number, maxItemLen = 128): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
    .slice(0, maxItems)
    .map((item) => item.slice(0, maxItemLen));
}

export function clampVersionHistory(value: unknown): StoryVersion[] {
  if (!Array.isArray(value)) return [];
  const bounded: StoryVersion[] = [];
  let accumulatedChars = 0;
  const MAX_HISTORY_CHARS = 350_000;

  for (const raw of value.slice(0, 30)) {
    if (!raw || typeof raw !== 'object') continue;
    const item = raw as Partial<StoryVersion>;
    const content = typeof item.content === 'string' ? item.content.slice(0, 120_000) : '';
    if (accumulatedChars + content.length > MAX_HISTORY_CHARS && bounded.length > 0) {
      break;
    }
    accumulatedChars += content.length;
    bounded.push({
      id: clampString(item.id, 128, `ver-${bounded.length + 1}`),
      label: clampString(item.label, 120, `Versi ${bounded.length + 1}`),
      summary: clampString(item.summary, 400, ''),
      content,
      wordCount: typeof item.wordCount === 'number' && Number.isFinite(item.wordCount) ? item.wordCount : 0,
      createdAt:
        typeof item.createdAt === 'string' ? item.createdAt : new Date().toISOString(),
    });
  }
  return bounded;
}

export function toIsoString(value: unknown): string {
  if (value instanceof Timestamp) {
    return value.toDate().toISOString();
  }
  if (value && typeof value === 'object' && 'toDate' in value) {
    const fn = (value as { toDate?: unknown }).toDate;
    if (typeof fn === 'function') {
      return (fn as () => Date)().toISOString();
    }
  }
  if (typeof value === 'string' && value.trim()) {
    return value;
  }
  return new Date().toISOString();
}

export function sanitizeIdToken(raw: string, fallbackPrefix: string, index: number): string {
  const cleaned = raw.trim().replace(/[^a-zA-Z0-9_\-]/g, '-').slice(0, 128);
  if (isValidFirestoreId(cleaned)) {
    return cleaned;
  }
  return `${fallbackPrefix}-${Date.now().toString(36)}-${index}`;
}

export function sanitizeProjectsForCloud(projects: Project[]): Project[] {
  return projects.map((project, pIdx) => {
    const safeProjectId = sanitizeIdToken(project.id, 'proj', pIdx);
    const nodeIdMap = new Map<string, string>();
    const charIdMap = new Map<string, string>();
    const locIdMap = new Map<string, string>();

    const characters: Character[] = (project.characters ?? []).map((c, idx) => {
      const safeId = sanitizeIdToken(c.id, 'char', idx);
      charIdMap.set(c.id, safeId);
      const category = VALID_CATEGORIES.has(c.category) ? c.category : 'supporting';
      return {
        ...c,
        id: safeId,
        name: clampString(c.name, 150, 'Tokoh Tanpa Nama').trim() || 'Tokoh Tanpa Nama',
        aliases: clampStringList(c.aliases, 30, 120),
        category,
        traits: clampStringList(c.traits, 50, 120),
        backstory: clampString(c.backstory, 20000),
      };
    });

    const locations: Location[] = (project.locations ?? []).map((l, idx) => {
      const safeId = sanitizeIdToken(l.id, 'loc', idx);
      locIdMap.set(l.id, safeId);
      return {
        ...l,
        id: safeId,
        name: clampString(l.name, 150, 'Lokasi Tanpa Nama').trim() || 'Lokasi Tanpa Nama',
        region: clampString(l.region, 150),
        description: clampString(l.description, 10000),
        significance: clampString(l.significance, 5000),
      };
    });

    const nodes: StoryNode[] = (project.nodes ?? []).map((n, idx) => {
      const safeId = sanitizeIdToken(n.id, 'node', idx);
      nodeIdMap.set(n.id, safeId);
      const posX = typeof n.position?.x === 'number' && Number.isFinite(n.position.x) ? n.position.x : 120;
      const posY = typeof n.position?.y === 'number' && Number.isFinite(n.position.y) ? n.position.y : 120;
      const orderIndex =
        typeof n.orderIndex === 'number' && Number.isFinite(n.orderIndex) && n.orderIndex >= 1
          ? Math.min(n.orderIndex, 100000)
          : idx + 1;
      return {
        ...n,
        id: safeId,
        title: clampString(n.title, 200),
        orderIndex,
        timelineLabel: clampString(n.timelineLabel, 120),
        synopsis: clampString(n.synopsis, 5000),
        manuscript: clampString(n.manuscript, 250000),
        position: { x: posX, y: posY },
        characterIds: (n.characterIds ?? [])
          .map((id) => charIdMap.get(id) ?? id)
          .filter(isValidFirestoreId)
          .slice(0, 200),
        locationIds: (n.locationIds ?? [])
          .map((id) => locIdMap.get(id) ?? id)
          .filter(isValidFirestoreId)
          .slice(0, 200),
        versionHistory: clampVersionHistory(n.versionHistory),
      };
    });

    const edges: StoryEdge[] = (project.edges ?? [])
      .map((e, idx) => ({
        ...e,
        id: sanitizeIdToken(e.id, 'edge', idx),
        source: nodeIdMap.get(e.source) ?? e.source,
        target: nodeIdMap.get(e.target) ?? e.target,
        sourceHandle: typeof e.sourceHandle === 'string' ? e.sourceHandle.slice(0, 40) : null,
        targetHandle: typeof e.targetHandle === 'string' ? e.targetHandle.slice(0, 40) : null,
        note: clampString(e.note, 2000),
      }))
      .filter((e) => isValidFirestoreId(e.source) && isValidFirestoreId(e.target));

    const relationshipLogs: RelationshipLog[] = (project.relationshipLogs ?? [])
      .map((log, idx) => ({
        ...log,
        id: sanitizeIdToken(log.id, 'rel', idx),
        nodeId: nodeIdMap.get(log.nodeId) ?? log.nodeId,
        fromCharacterId: charIdMap.get(log.fromCharacterId) ?? log.fromCharacterId,
        toCharacterId: charIdMap.get(log.toCharacterId) ?? log.toCharacterId,
        relationType: clampString(log.relationType, 120),
        dynamicLabel: clampString(log.dynamicLabel, 120),
        summary: clampString(log.summary, 4000),
        intensity:
          typeof log.intensity === 'number' && Number.isFinite(log.intensity)
            ? Math.min(100, Math.max(0, log.intensity))
            : undefined,
      }))
      .filter(
        (log) =>
          isValidFirestoreId(log.nodeId) &&
          isValidFirestoreId(log.fromCharacterId) &&
          isValidFirestoreId(log.toCharacterId)
      );

    return {
      ...project,
      id: safeProjectId,
      title: clampString(project.title, 200, 'Proyek Tanpa Judul').trim() || 'Proyek Tanpa Judul',
      genre: clampString(project.genre, 100),
      description: clampString(project.description, 2000),
      nodes,
      edges,
      characters,
      locations,
      relationshipLogs,
    };
  });
}

export function buildProjectPayload(project: Project, uid: string) {
  return {
    id: project.id,
    ownerId: uid,
    title: clampString(project.title, 200, 'Proyek Tanpa Judul').trim() || 'Proyek Tanpa Judul',
    genre: clampString(project.genre, 100),
    description: clampString(project.description, 2000),
  };
}

export function buildNodePayload(node: StoryNode, uid: string, projectId: string) {
  return {
    id: node.id,
    ownerId: uid,
    projectId,
    title: clampString(node.title, 200),
    orderIndex:
      typeof node.orderIndex === 'number' && Number.isFinite(node.orderIndex) && node.orderIndex >= 1
        ? Math.min(node.orderIndex, 100000)
        : 1,
    timelineLabel: clampString(node.timelineLabel, 120),
    synopsis: clampString(node.synopsis, 5000),
    manuscript: clampString(node.manuscript, 250000),
    position: {
      x: typeof node.position?.x === 'number' && Number.isFinite(node.position.x) ? node.position.x : 120,
      y: typeof node.position?.y === 'number' && Number.isFinite(node.position.y) ? node.position.y : 120,
    },
    characterIds: clampStringList(node.characterIds, 200, 128),
    locationIds: clampStringList(node.locationIds, 200, 128),
    versionHistory: clampVersionHistory(node.versionHistory),
  };
}

export function buildEdgePayload(edge: StoryEdge, uid: string, projectId: string) {
  return {
    id: edge.id,
    ownerId: uid,
    projectId,
    source: edge.source,
    target: edge.target,
    sourceHandle: typeof edge.sourceHandle === 'string' ? edge.sourceHandle.slice(0, 40) : null,
    targetHandle: typeof edge.targetHandle === 'string' ? edge.targetHandle.slice(0, 40) : null,
    note: clampString(edge.note, 2000),
  };
}

export function buildCharacterPayload(character: Character, uid: string, projectId: string) {
  const category = VALID_CATEGORIES.has(character.category) ? character.category : 'supporting';
  return {
    id: character.id,
    ownerId: uid,
    projectId,
    name: clampString(character.name, 150, 'Tokoh Tanpa Nama').trim() || 'Tokoh Tanpa Nama',
    aliases: clampStringList(character.aliases, 30, 120),
    category,
    traits: clampStringList(character.traits, 50, 120),
    backstory: clampString(character.backstory, 20000),
  };
}

export function buildLocationPayload(location: Location, uid: string, projectId: string) {
  return {
    id: location.id,
    ownerId: uid,
    projectId,
    name: clampString(location.name, 150, 'Lokasi Tanpa Nama').trim() || 'Lokasi Tanpa Nama',
    region: clampString(location.region, 150),
    description: clampString(location.description, 10000),
    significance: clampString(location.significance, 5000),
  };
}

export function buildRelationshipLogPayload(
  log: RelationshipLog,
  uid: string,
  projectId: string
): { id: string } & Record<string, unknown> {
  const base: { id: string } & Record<string, unknown> = {
    id: log.id,
    ownerId: uid,
    projectId,
    nodeId: log.nodeId,
    fromCharacterId: log.fromCharacterId,
    toCharacterId: log.toCharacterId,
    relationType: clampString(log.relationType, 120),
    dynamicLabel: clampString(log.dynamicLabel, 120),
    summary: clampString(log.summary, 4000),
  };
  if (typeof log.intensity === 'number' && Number.isFinite(log.intensity)) {
    base.intensity = Math.min(100, Math.max(0, log.intensity));
  }
  return base;
}
