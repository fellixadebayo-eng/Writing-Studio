import {
  AiExtractionResult,
  Character,
  CharacterCategory,
  Location,
  Project,
  RelationshipLog,
  StoryEdge,
  StoryNode,
  StoryVersion,
} from '../types';
import { countWords, generateId } from './storage';

export type StoryNodePatch = Partial<
  Pick<
    StoryNode,
    | 'title'
    | 'orderIndex'
    | 'timelineLabel'
    | 'synopsis'
    | 'manuscript'
    | 'position'
    | 'characterIds'
    | 'locationIds'
    | 'versionHistory'
  >
>;

export function mapActiveProject(
  projects: Project[],
  activeProjectId: string | null,
  updater: (project: Project) => Project
): Project[] {
  if (!activeProjectId) return projects;
  return projects.map((project) =>
    project.id === activeProjectId ? updater(project) : project
  );
}

export function createNewProjectRecord(input: {
  title: string;
  genre: string;
  description: string;
}): Project {
  const now = new Date().toISOString();
  const firstNode: StoryNode = {
    id: generateId('node'),
    title: 'Pembukaan',
    orderIndex: 1,
    timelineLabel: 'Bab 1',
    synopsis: '',
    position: { x: 140, y: 120 },
    characterIds: [],
    locationIds: [],
    versionHistory: [],
    createdAt: now,
    updatedAt: now,
  };
  return {
    id: generateId('proj'),
    title: input.title,
    genre: input.genre,
    description: input.description,
    nodes: [firstNode],
    edges: [],
    characters: [],
    locations: [],
    relationshipLogs: [],
    createdAt: now,
    updatedAt: now,
  };
}

export function createNewNodeRecord(existingNodes: StoryNode[]): StoryNode {
  const now = new Date().toISOString();
  const maxOrder = existingNodes.reduce(
    (max, n) => (n.orderIndex > max ? n.orderIndex : max),
    0
  );
  const nextOrder = maxOrder + 1;

  let nextX = 120;
  let nextY = 120;
  if (existingNodes.length > 0) {
    const rightmost = existingNodes.reduce((acc, n) =>
      n.position.x > acc.position.x ? n : acc
    );
    nextX = rightmost.position.x + 330;
    nextY = rightmost.position.y + (existingNodes.length % 2 === 0 ? -36 : 36);
  }

  return {
    id: generateId('node'),
    title: `Bab ${nextOrder}`,
    orderIndex: nextOrder,
    timelineLabel: `Bab ${nextOrder}`,
    synopsis: '',
    position: { x: nextX, y: Math.max(20, nextY) },
    characterIds: [],
    locationIds: [],
    versionHistory: [],
    createdAt: now,
    updatedAt: now,
  };
}

export function buildEdgeRecord(input: {
  source: string;
  target: string;
  sourceHandle?: string | null;
  targetHandle?: string | null;
  note?: string;
}): StoryEdge {
  const now = new Date().toISOString();
  return {
    id: generateId('edge'),
    source: input.source,
    target: input.target,
    sourceHandle: input.sourceHandle ?? 'right',
    targetHandle: input.targetHandle ?? 'left',
    note: input.note?.trim() ?? '',
    createdAt: now,
    updatedAt: now,
  };
}

export function buildCharacterRecord(input: {
  name: string;
  aliases: string[];
  category: CharacterCategory;
  traits: string[];
  backstory: string;
}): Character {
  const now = new Date().toISOString();
  return {
    id: generateId('char'),
    name: input.name.trim(),
    aliases: input.aliases,
    category: input.category,
    traits: input.traits,
    backstory: input.backstory.trim(),
    createdAt: now,
    updatedAt: now,
  };
}

export function buildLocationRecord(input: {
  name: string;
  region?: string;
  description?: string;
  significance?: string;
}): Location {
  const now = new Date().toISOString();
  return {
    id: generateId('loc'),
    name: input.name.trim(),
    region: input.region?.trim() ?? '',
    description: input.description?.trim() ?? '',
    significance: input.significance?.trim() ?? '',
    createdAt: now,
    updatedAt: now,
  };
}

export function buildRelationshipLogRecord(input: {
  nodeId: string;
  fromCharacterId: string;
  toCharacterId: string;
  relationType: string;
  dynamicLabel?: string;
  summary: string;
}): RelationshipLog {
  const now = new Date().toISOString();
  return {
    id: generateId('rel'),
    nodeId: input.nodeId,
    fromCharacterId: input.fromCharacterId,
    toCharacterId: input.toCharacterId,
    relationType: input.relationType.trim(),
    dynamicLabel: input.dynamicLabel?.trim() ?? '',
    summary: input.summary.trim(),
    createdAt: now,
    updatedAt: now,
  };
}

export function buildVersionRecord(input: {
  content: string;
  existingCount: number;
  label?: string;
}): StoryVersion {
  const now = new Date().toISOString();
  const cleanContent = input.content.trim();
  const words = countWords(cleanContent);
  const preview =
    cleanContent.length > 140
      ? `${cleanContent.slice(0, 140).trim()}...`
      : cleanContent || 'Draf kosong.';
  return {
    id: generateId('ver'),
    label: input.label?.trim() || `Versi ${input.existingCount + 1}`,
    summary: preview,
    content: input.content,
    wordCount: words,
    createdAt: now,
  };
}

function normalizeLookupName(value: string): string {
  return value.trim().toLowerCase().replace(/\s+/g, ' ');
}

function findMatchingCharacter(
  characters: Character[],
  rawName: string
): Character | undefined {
  const needle = normalizeLookupName(rawName);
  if (!needle) return undefined;
  return characters.find((char) => {
    if (normalizeLookupName(char.name) === needle) return true;
    return char.aliases.some((alias) => normalizeLookupName(alias) === needle);
  });
}

function findMatchingLocation(
  locations: Location[],
  rawName: string
): Location | undefined {
  const needle = normalizeLookupName(rawName);
  if (!needle) return undefined;
  return locations.find((loc) => normalizeLookupName(loc.name) === needle);
}

export function applyAiExtractionToProject(
  project: Project,
  nodeId: string,
  result: AiExtractionResult
): Project {
  const targetNode = project.nodes.find((n) => n.id === nodeId);
  if (!targetNode) return project;

  const now = new Date().toISOString();
  const nextCharacters = [...project.characters];
  const nextLocations = [...project.locations];
  const nextNodeCharIds = new Set(targetNode.characterIds);
  const nextNodeLocIds = new Set(targetNode.locationIds);

  const ensureCharacter = (rawName: string): Character | null => {
    const clean = rawName.trim();
    if (!clean) return null;
    const existing = findMatchingCharacter(nextCharacters, clean);
    if (existing) return existing;
    const created = buildCharacterRecord({
      name: clean,
      aliases: [],
      category: 'supporting',
      traits: [],
      backstory: '',
    });
    nextCharacters.push(created);
    return created;
  };

  const ensureLocation = (rawName: string): Location | null => {
    const clean = rawName.trim();
    if (!clean) return null;
    const existing = findMatchingLocation(nextLocations, clean);
    if (existing) return existing;
    const created = buildLocationRecord({
      name: clean,
      region: '',
      description: '',
      significance: '',
    });
    nextLocations.push(created);
    return created;
  };

  for (const name of result.tokoh) {
    const char = ensureCharacter(name);
    if (char) nextNodeCharIds.add(char.id);
  }

  for (const locName of result.lokasi) {
    const loc = ensureLocation(locName);
    if (loc) nextNodeLocIds.add(loc.id);
  }

  const newLogs: RelationshipLog[] = [];
  for (const rel of result.perubahan_relasi) {
    const fromChar = ensureCharacter(rel.tokoh1);
    const toChar = ensureCharacter(rel.tokoh2);
    if (!fromChar || !toChar || fromChar.id === toChar.id) continue;
    nextNodeCharIds.add(fromChar.id);
    nextNodeCharIds.add(toChar.id);
    newLogs.push(
      buildRelationshipLogRecord({
        nodeId,
        fromCharacterId: fromChar.id,
        toCharacterId: toChar.id,
        relationType: rel.status.trim() || 'Perubahan Relasi',
        dynamicLabel: rel.status.trim(),
        summary: rel.catatan.trim() || `Perubahan relasi antara ${fromChar.name} dan ${toChar.name}.`,
      })
    );
  }

  return {
    ...project,
    updatedAt: now,
    characters: nextCharacters,
    locations: nextLocations,
    nodes: project.nodes.map((node) =>
      node.id === nodeId
        ? {
            ...node,
            synopsis: result.sinopsis.trim() || node.synopsis,
            characterIds: Array.from(nextNodeCharIds),
            locationIds: Array.from(nextNodeLocIds),
            updatedAt: now,
          }
        : node
    ),
    relationshipLogs: [...project.relationshipLogs, ...newLogs],
  };
}
