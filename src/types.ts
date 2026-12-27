export type ThemeMode = 'dark' | 'light';

export type WorkspaceTab = 'kanvas' | 'timeline' | 'tokoh' | 'relasi';

export type CanvasViewMode = 'canvas' | 'list';

export type CharacterCategory =
  | 'protagonist'
  | 'antagonist'
  | 'supporting'
  | 'minor'
  | 'mention';

export interface StoryVersion {
  id: string;
  label: string;
  summary: string;
  content?: string;
  wordCount?: number;
  createdAt: string;
}

export interface NodePosition {
  x: number;
  y: number;
}

export interface StoryNode {
  id: string;
  title: string;
  orderIndex: number;
  timelineLabel: string;
  synopsis: string;
  manuscript?: string;
  position: NodePosition;
  characterIds: string[];
  locationIds: string[];
  versionHistory: StoryVersion[];
  createdAt: string;
  updatedAt: string;
}

export interface StoryEdge {
  id: string;
  source: string;
  target: string;
  sourceHandle?: string | null;
  targetHandle?: string | null;
  note: string;
  createdAt: string;
  updatedAt: string;
}

export interface Character {
  id: string;
  name: string;
  aliases: string[];
  category: CharacterCategory;
  traits: string[];
  backstory: string;
  createdAt: string;
  updatedAt: string;
}

export interface Location {
  id: string;
  name: string;
  region?: string;
  description: string;
  significance?: string;
  createdAt: string;
  updatedAt: string;
}

export interface RelationshipLog {
  id: string;
  nodeId: string;
  fromCharacterId: string;
  toCharacterId: string;
  relationType: string;
  dynamicLabel: string;
  summary: string;
  intensity?: number;
  createdAt: string;
  updatedAt: string;
}

export interface Project {
  id: string;
  title: string;
  genre: string;
  description: string;
  nodes: StoryNode[];
  edges: StoryEdge[];
  characters: Character[];
  locations: Location[];
  relationshipLogs: RelationshipLog[];
  createdAt: string;
  updatedAt: string;
}

export interface AiRelationChange {
  tokoh1: string;
  tokoh2: string;
  status: string;
  catatan: string;
}

export interface AiExtractionResult {
  sinopsis: string;
  tokoh: string[];
  lokasi: string[];
  perubahan_relasi: AiRelationChange[];
}
