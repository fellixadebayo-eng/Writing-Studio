import {
  collection,
  doc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  where,
  writeBatch,
  type DocumentReference,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import {
  Character,
  Location,
  Project,
  RelationshipLog,
  StoryEdge,
  StoryNode,
} from '../types';
import {
  buildCharacterPayload,
  buildEdgePayload,
  buildLocationPayload,
  buildNodePayload,
  buildProjectPayload,
  buildRelationshipLogPayload,
  clampVersionHistory,
  sanitizeProjectsForCloud,
  toIsoString,
} from './firestoreSanitize';

type SubcollectionKey =
  | 'nodes'
  | 'edges'
  | 'characters'
  | 'locations'
  | 'relationshipLogs';

const SUBCOLLECTIONS: SubcollectionKey[] = [
  'nodes',
  'edges',
  'characters',
  'locations',
  'relationshipLogs',
];

const BATCH_LIMIT = 400;

export interface CloudSnapshotIndex {
  projects: Map<string, string>;
  subcollections: Map<string, Map<SubcollectionKey, Map<string, string>>>;
}

export function createEmptySnapshotIndex(): CloudSnapshotIndex {
  return {
    projects: new Map(),
    subcollections: new Map(),
  };
}

function cloneSnapshotIndex(index: CloudSnapshotIndex): CloudSnapshotIndex {
  const projects = new Map(index.projects);
  const subcollections = new Map<string, Map<SubcollectionKey, Map<string, string>>>();
  for (const [projectId, subMap] of index.subcollections.entries()) {
    const nextSub = new Map<SubcollectionKey, Map<string, string>>();
    for (const [key, itemMap] of subMap.entries()) {
      nextSub.set(key, new Map(itemMap));
    }
    subcollections.set(projectId, nextSub);
  }
  return { projects, subcollections };
}

function fingerprint(payload: Record<string, unknown>): string {
  return JSON.stringify(payload);
}

function getOrCreateSubMap(
  index: CloudSnapshotIndex,
  projectId: string,
  subKey: SubcollectionKey
): Map<string, string> {
  let projSubs = index.subcollections.get(projectId);
  if (!projSubs) {
    projSubs = new Map();
    index.subcollections.set(projectId, projSubs);
  }
  let items = projSubs.get(subKey);
  if (!items) {
    items = new Map();
    projSubs.set(subKey, items);
  }
  return items;
}

type BatchOp =
  | { type: 'set'; ref: DocumentReference; data: Record<string, unknown> }
  | { type: 'update'; ref: DocumentReference; data: Record<string, unknown> }
  | { type: 'delete'; ref: DocumentReference };

async function commitBatchedOps(ops: BatchOp[]): Promise<void> {
  if (!db || ops.length === 0) return;
  for (let i = 0; i < ops.length; i += BATCH_LIMIT) {
    const chunk = ops.slice(i, i + BATCH_LIMIT);
    const batch = writeBatch(db);
    for (const op of chunk) {
      if (op.type === 'set') {
        batch.set(op.ref, op.data);
      } else if (op.type === 'update') {
        batch.update(op.ref, op.data);
      } else {
        batch.delete(op.ref);
      }
    }
    await batch.commit();
  }
}

export async function loadAllProjectsFromCloud(uid: string): Promise<{
  projects: Project[];
  index: CloudSnapshotIndex;
}> {
  const firestore = db;
  if (!firestore) {
    return { projects: [], index: createEmptySnapshotIndex() };
  }

  const projectsPath = `users/${uid}/projects`;
  const index = createEmptySnapshotIndex();

  try {
    const projQuery = query(
      collection(firestore, projectsPath),
      where('ownerId', '==', uid),
      limit(50)
    );
    const projSnap = await getDocs(projQuery);

    const loadedProjects: Project[] = await Promise.all(
      projSnap.docs.map(async (projDoc) => {
        const pData = projDoc.data();
        const projectId = projDoc.id;

        const [nodesSnap, edgesSnap, charsSnap, locsSnap, logsSnap] = await Promise.all(
          SUBCOLLECTIONS.map(async (subKey) => {
            const subPath = `${projectsPath}/${projectId}/${subKey}`;
            try {
              const q = query(
                collection(firestore, subPath),
                where('ownerId', '==', uid),
                where('projectId', '==', projectId),
                limit(500)
              );
              return await getDocs(q);
            } catch (subErr) {
              handleFirestoreError(subErr, OperationType.LIST, subPath);
            }
          })
        );

        const nodes: StoryNode[] = nodesSnap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            title: typeof data.title === 'string' ? data.title : '',
            orderIndex: typeof data.orderIndex === 'number' ? data.orderIndex : 1,
            timelineLabel: typeof data.timelineLabel === 'string' ? data.timelineLabel : '',
            synopsis: typeof data.synopsis === 'string' ? data.synopsis : '',
            manuscript: typeof data.manuscript === 'string' ? data.manuscript : '',
            position: {
              x: typeof data.position?.x === 'number' ? data.position.x : 120,
              y: typeof data.position?.y === 'number' ? data.position.y : 120,
            },
            characterIds: Array.isArray(data.characterIds) ? data.characterIds : [],
            locationIds: Array.isArray(data.locationIds) ? data.locationIds : [],
            versionHistory: clampVersionHistory(data.versionHistory),
            createdAt: toIsoString(data.createdAt),
            updatedAt: toIsoString(data.updatedAt),
          };
        });

        const edges: StoryEdge[] = edgesSnap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            source: typeof data.source === 'string' ? data.source : '',
            target: typeof data.target === 'string' ? data.target : '',
            sourceHandle: typeof data.sourceHandle === 'string' ? data.sourceHandle : null,
            targetHandle: typeof data.targetHandle === 'string' ? data.targetHandle : null,
            note: typeof data.note === 'string' ? data.note : '',
            createdAt: toIsoString(data.createdAt),
            updatedAt: toIsoString(data.updatedAt),
          };
        });

        const characters: Character[] = charsSnap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            name: typeof data.name === 'string' ? data.name : '',
            aliases: Array.isArray(data.aliases) ? data.aliases : [],
            category: data.category ?? 'supporting',
            traits: Array.isArray(data.traits) ? data.traits : [],
            backstory: typeof data.backstory === 'string' ? data.backstory : '',
            createdAt: toIsoString(data.createdAt),
            updatedAt: toIsoString(data.updatedAt),
          };
        });

        const locations: Location[] = locsSnap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            name: typeof data.name === 'string' ? data.name : '',
            region: typeof data.region === 'string' ? data.region : '',
            description: typeof data.description === 'string' ? data.description : '',
            significance: typeof data.significance === 'string' ? data.significance : '',
            createdAt: toIsoString(data.createdAt),
            updatedAt: toIsoString(data.updatedAt),
          };
        });

        const relationshipLogs: RelationshipLog[] = logsSnap.docs.map((d) => {
          const data = d.data();
          return {
            id: d.id,
            nodeId: typeof data.nodeId === 'string' ? data.nodeId : '',
            fromCharacterId: typeof data.fromCharacterId === 'string' ? data.fromCharacterId : '',
            toCharacterId: typeof data.toCharacterId === 'string' ? data.toCharacterId : '',
            relationType: typeof data.relationType === 'string' ? data.relationType : '',
            dynamicLabel: typeof data.dynamicLabel === 'string' ? data.dynamicLabel : '',
            summary: typeof data.summary === 'string' ? data.summary : '',
            intensity: typeof data.intensity === 'number' ? data.intensity : undefined,
            createdAt: toIsoString(data.createdAt),
            updatedAt: toIsoString(data.updatedAt),
          };
        });

        const project: Project = {
          id: projectId,
          title: typeof pData.title === 'string' ? pData.title : 'Proyek Tanpa Judul',
          genre: typeof pData.genre === 'string' ? pData.genre : '',
          description: typeof pData.description === 'string' ? pData.description : '',
          nodes,
          edges,
          characters,
          locations,
          relationshipLogs,
          createdAt: toIsoString(pData.createdAt),
          updatedAt: toIsoString(pData.updatedAt),
        };

        index.projects.set(projectId, fingerprint(buildProjectPayload(project, uid)));
        const nodeMap = getOrCreateSubMap(index, projectId, 'nodes');
        for (const n of nodes) nodeMap.set(n.id, fingerprint(buildNodePayload(n, uid, projectId)));
        const edgeMap = getOrCreateSubMap(index, projectId, 'edges');
        for (const e of edges) edgeMap.set(e.id, fingerprint(buildEdgePayload(e, uid, projectId)));
        const charMap = getOrCreateSubMap(index, projectId, 'characters');
        for (const c of characters) charMap.set(c.id, fingerprint(buildCharacterPayload(c, uid, projectId)));
        const locMap = getOrCreateSubMap(index, projectId, 'locations');
        for (const l of locations) locMap.set(l.id, fingerprint(buildLocationPayload(l, uid, projectId)));
        const logMap = getOrCreateSubMap(index, projectId, 'relationshipLogs');
        for (const r of relationshipLogs) logMap.set(r.id, fingerprint(buildRelationshipLogPayload(r, uid, projectId)));

        return project;
      })
    );

    loadedProjects.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    return { projects: loadedProjects, index };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, projectsPath);
  }
}

function buildUpdateFields(
  payload: Record<string, unknown>,
  immutableKeys: string[]
): Record<string, unknown> {
  const result: Record<string, unknown> = { updatedAt: serverTimestamp() };
  for (const [key, value] of Object.entries(payload)) {
    if (!immutableKeys.includes(key)) {
      result[key] = value;
    }
  }
  return result;
}

export async function syncProjectsToCloud(
  uid: string,
  projects: Project[],
  currentIndex: CloudSnapshotIndex
): Promise<{ nextIndex: CloudSnapshotIndex; writeCount: number }> {
  if (!db) {
    return { nextIndex: currentIndex, writeCount: 0 };
  }

  const sanitized = sanitizeProjectsForCloud(projects);
  const nextIndex = cloneSnapshotIndex(currentIndex);
  const ops: BatchOp[] = [];
  const activeProjectIds = new Set<string>();
  const projectsPath = `users/${uid}/projects`;

  const syncSubcollection = (
    projectId: string,
    subKey: SubcollectionKey,
    items: Array<{ id: string } & Record<string, unknown>>,
    immutableKeys: string[]
  ) => {
    const prevMap = nextIndex.subcollections.get(projectId)?.get(subKey) ?? new Map<string, string>();
    const targetMap = getOrCreateSubMap(nextIndex, projectId, subKey);
    const seenIds = new Set<string>();

    for (const payload of items) {
      const id = payload.id;
      seenIds.add(id);
      const fp = fingerprint(payload);
      const docRef = doc(db!, `${projectsPath}/${projectId}/${subKey}`, id);
      const prevFp = prevMap.get(id);

      if (prevFp === undefined) {
        ops.push({
          type: 'set',
          ref: docRef,
          data: {
            ...payload,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          },
        });
        targetMap.set(id, fp);
      } else if (prevFp !== fp) {
        ops.push({
          type: 'update',
          ref: docRef,
          data: buildUpdateFields(payload, immutableKeys),
        });
        targetMap.set(id, fp);
      }
    }

    for (const oldId of Array.from(prevMap.keys())) {
      if (!seenIds.has(oldId)) {
        ops.push({
          type: 'delete',
          ref: doc(db!, `${projectsPath}/${projectId}/${subKey}`, oldId),
        });
        targetMap.delete(oldId);
      }
    }
  };

  for (const project of sanitized) {
    activeProjectIds.add(project.id);
    const pPayload = buildProjectPayload(project, uid);
    const pFp = fingerprint(pPayload);
    const pRef = doc(db, projectsPath, project.id);
    const prevPFp = nextIndex.projects.get(project.id);

    if (prevPFp === undefined) {
      ops.push({
        type: 'set',
        ref: pRef,
        data: {
          ...pPayload,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        },
      });
      nextIndex.projects.set(project.id, pFp);
    } else if (prevPFp !== pFp) {
      ops.push({
        type: 'update',
        ref: pRef,
        data: buildUpdateFields(pPayload, ['id', 'ownerId']),
      });
      nextIndex.projects.set(project.id, pFp);
    }

    syncSubcollection(
      project.id,
      'nodes',
      project.nodes.map((n) => buildNodePayload(n, uid, project.id)),
      ['id', 'ownerId', 'projectId']
    );
    syncSubcollection(
      project.id,
      'edges',
      project.edges.map((e) => buildEdgePayload(e, uid, project.id)),
      ['id', 'ownerId', 'projectId']
    );
    syncSubcollection(
      project.id,
      'characters',
      project.characters.map((c) => buildCharacterPayload(c, uid, project.id)),
      ['id', 'ownerId', 'projectId']
    );
    syncSubcollection(
      project.id,
      'locations',
      project.locations.map((l) => buildLocationPayload(l, uid, project.id)),
      ['id', 'ownerId', 'projectId']
    );
    syncSubcollection(
      project.id,
      'relationshipLogs',
      project.relationshipLogs.map((r) => buildRelationshipLogPayload(r, uid, project.id)),
      ['id', 'ownerId', 'projectId']
    );
  }

  for (const oldProjectId of Array.from(nextIndex.projects.keys())) {
    if (!activeProjectIds.has(oldProjectId)) {
      const subMap = nextIndex.subcollections.get(oldProjectId);
      if (subMap) {
        for (const [subKey, items] of subMap.entries()) {
          for (const itemId of items.keys()) {
            ops.push({
              type: 'delete',
              ref: doc(db, `${projectsPath}/${oldProjectId}/${subKey}`, itemId),
            });
          }
        }
      }
      ops.push({ type: 'delete', ref: doc(db, projectsPath, oldProjectId) });
      nextIndex.projects.delete(oldProjectId);
      nextIndex.subcollections.delete(oldProjectId);
    }
  }

  if (ops.length === 0) {
    return { nextIndex: currentIndex, writeCount: 0 };
  }

  try {
    await commitBatchedOps(ops);
    return { nextIndex, writeCount: ops.length };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, projectsPath);
  }
}

export async function migrateLocalProjectsToCloud(
  uid: string,
  localProjects: Project[],
  existingProjects: Project[],
  currentIndex: CloudSnapshotIndex
): Promise<{
  mergedProjects: Project[];
  nextIndex: CloudSnapshotIndex;
  migratedCount: number;
}> {
  const sanitizedLocal = sanitizeProjectsForCloud(localProjects);
  const localIds = new Set(sanitizedLocal.map((p) => p.id));
  const keptCloud = existingProjects.filter((p) => !localIds.has(p.id));
  const mergedProjects = [...sanitizedLocal, ...keptCloud];
  const { nextIndex } = await syncProjectsToCloud(uid, mergedProjects, currentIndex);
  return {
    mergedProjects,
    nextIndex,
    migratedCount: sanitizedLocal.length,
  };
}
