import { CharacterCategory, RelationshipLog, StoryNode } from '../types';

export const CHARACTER_CATEGORY_OPTIONS: Array<{
  value: CharacterCategory;
  label: string;
}> = [
  { value: 'protagonist', label: 'Protagonis' },
  { value: 'antagonist', label: 'Antagonis' },
  { value: 'supporting', label: 'Pendukung' },
  { value: 'minor', label: 'Figuran' },
  { value: 'mention', label: 'Karakter Karangan' },
];

export const CHARACTER_CATEGORY_LABEL: Record<CharacterCategory, string> = {
  protagonist: 'Protagonis',
  antagonist: 'Antagonis',
  supporting: 'Pendukung',
  minor: 'Figuran',
  mention: 'Karakter Karangan',
};

export const RELATION_TYPE_SUGGESTIONS = [
  'Sekutu',
  'Sahabat',
  'Rival',
  'Musuh',
  'Keluarga',
  'Kekasih',
  'Mentor',
  'Rekan Kerja',
  'Asing',
  'Berpisah',
];

export function parseCommaList(raw: string): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const part of raw.split(',')) {
    const cleaned = part.trim();
    if (!cleaned) continue;
    const key = cleaned.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(cleaned);
  }
  return result;
}

export function makePairKey(idA: string, idB: string): string {
  return [idA, idB].sort().join('::');
}

export function sortRelationshipLogsChronologically(
  logs: RelationshipLog[],
  nodes: StoryNode[]
): RelationshipLog[] {
  const nodeOrderMap = new Map(nodes.map((n) => [n.id, n.orderIndex]));
  return [...logs].sort((a, b) => {
    const orderA = nodeOrderMap.get(a.nodeId) ?? Number.MAX_SAFE_INTEGER;
    const orderB = nodeOrderMap.get(b.nodeId) ?? Number.MAX_SAFE_INTEGER;
    if (orderA !== orderB) {
      return orderA - orderB;
    }
    const createdDiff = a.createdAt.localeCompare(b.createdAt);
    if (createdDiff !== 0) {
      return createdDiff;
    }
    return a.updatedAt.localeCompare(b.updatedAt);
  });
}
