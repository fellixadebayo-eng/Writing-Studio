import { useCallback, useMemo, useState } from 'react';
import {
  AiExtractionResult,
  Character,
  CharacterCategory,
  Location,
  Project,
  RelationshipLog,
  StoryNode,
} from '../types';
import {
  applyAiExtractionToProject,
  buildCharacterRecord,
  buildEdgeRecord,
  buildLocationRecord,
  buildRelationshipLogRecord,
  buildVersionRecord,
  createNewNodeRecord,
  createNewProjectRecord,
  mapActiveProject,
  StoryNodePatch,
} from '../utils/projectMutations';
import { CloudSyncStatus, useCloudSync } from './useCloudSync';

export type { StoryNodePatch, CloudSyncStatus };

export interface UseProjectsOptions {
  uid: string | null;
  isLocalFallback: boolean;
}

export function useProjects({ uid, isLocalFallback }: UseProjectsOptions) {
  const [projects, setProjects] = useState<Project[]>([]);
  const [activeProjectId, setActiveProjectId] = useState<string | null>(null);

  const handleResetSelection = useCallback(() => {
    setActiveProjectId(null);
  }, []);

  const {
    cloudStatus,
    cloudError,
    hasLoadedCloud,
    localBackupCount,
    refreshFromCloud,
    migrateFromLocal,
    flushCloudSync,
  } = useCloudSync({
    uid,
    isLocalFallback,
    projects,
    setProjects,
    onResetSelection: handleResetSelection,
  });

  const activeProject = useMemo(
    () => projects.find((p) => p.id === activeProjectId) ?? null,
    [projects, activeProjectId]
  );

  const createProject = useCallback(
    (input: { title: string; genre: string; description: string }): Project => {
      const newProject = createNewProjectRecord(input);
      setProjects((prev) => [newProject, ...prev]);
      setActiveProjectId(newProject.id);
      return newProject;
    },
    []
  );

  const deleteProject = useCallback((projectId: string) => {
    setProjects((prev) => prev.filter((p) => p.id !== projectId));
    setActiveProjectId((curr) => (curr === projectId ? null : curr));
  }, []);

  const addNode = useCallback((): StoryNode => {
    const current = projects.find((p) => p.id === activeProjectId);
    const newNode = createNewNodeRecord(current?.nodes ?? []);
    if (activeProjectId) {
      setProjects((prev) =>
        mapActiveProject(prev, activeProjectId, (project) => ({
          ...project,
          nodes: [...project.nodes, newNode],
          updatedAt: newNode.updatedAt,
        }))
      );
    }
    return newNode;
  }, [projects, activeProjectId]);

  const updateNode = useCallback(
    (nodeId: string, patch: StoryNodePatch) => {
      if (!activeProjectId) return;
      const now = new Date().toISOString();
      const onlyPosition =
        Object.keys(patch).length === 1 && patch.position !== undefined;
      setProjects((prev) =>
        mapActiveProject(prev, activeProjectId, (project) => ({
          ...project,
          updatedAt: onlyPosition ? project.updatedAt : now,
          nodes: project.nodes.map((node) =>
            node.id === nodeId
              ? {
                  ...node,
                  ...patch,
                  updatedAt: onlyPosition ? node.updatedAt : now,
                }
              : node
          ),
        }))
      );
    },
    [activeProjectId]
  );

  const deleteNode = useCallback(
    (nodeId: string) => {
      const now = new Date().toISOString();
      setProjects((prev) =>
        mapActiveProject(prev, activeProjectId, (project) => ({
          ...project,
          updatedAt: now,
          nodes: project.nodes.filter((n) => n.id !== nodeId),
          edges: project.edges.filter(
            (e) => e.source !== nodeId && e.target !== nodeId
          ),
          relationshipLogs: project.relationshipLogs.filter(
            (log) => log.nodeId !== nodeId
          ),
        }))
      );
    },
    [activeProjectId]
  );

  const createEdge = useCallback(
    (input: {
      source: string;
      target: string;
      sourceHandle?: string | null;
      targetHandle?: string | null;
      note?: string;
    }) => {
      if (!activeProjectId || input.source === input.target) return;
      setProjects((prev) =>
        mapActiveProject(prev, activeProjectId, (project) => {
          const exists = project.edges.some(
            (e) => e.source === input.source && e.target === input.target
          );
          if (exists) return project;
          const newEdge = buildEdgeRecord(input);
          return {
            ...project,
            updatedAt: newEdge.updatedAt,
            edges: [...project.edges, newEdge],
          };
        })
      );
    },
    [activeProjectId]
  );

  const updateEdgeNote = useCallback(
    (edgeId: string, note: string) => {
      const now = new Date().toISOString();
      setProjects((prev) =>
        mapActiveProject(prev, activeProjectId, (project) => ({
          ...project, updatedAt: now,
          edges: project.edges.map((edge) => (edge.id === edgeId ? { ...edge, note, updatedAt: now } : edge)),
        }))
      );
    },
    [activeProjectId]
  );

  const updateEdge = useCallback(
    (edgeId: string, patch: { source: string; target: string; sourceHandle?: string | null; targetHandle?: string | null }) => {
      if (!activeProjectId || patch.source === patch.target) return;
      const now = new Date().toISOString();
      setProjects((prev) =>
        mapActiveProject(prev, activeProjectId, (project) => {
          const duplicate = project.edges.some((e) => e.id !== edgeId && e.source === patch.source && e.target === patch.target);
          if (duplicate) return project;
          return {
            ...project, updatedAt: now,
            edges: project.edges.map((edge) => (edge.id === edgeId ? { ...edge, ...patch, updatedAt: now } : edge)),
          };
        })
      );
    },
    [activeProjectId]
  );

  const deleteEdge = useCallback(
    (edgeId: string) => {
      const now = new Date().toISOString();
      setProjects((prev) =>
        mapActiveProject(prev, activeProjectId, (project) => ({
          ...project,
          updatedAt: now,
          edges: project.edges.filter((e) => e.id !== edgeId),
        }))
      );
    },
    [activeProjectId]
  );

  const addCharacter = useCallback(
    (input: {
      name: string;
      aliases: string[];
      category: CharacterCategory;
      traits: string[];
      backstory: string;
    }) => {
      const newCharacter = buildCharacterRecord(input);
      setProjects((prev) =>
        mapActiveProject(prev, activeProjectId, (project) => ({
          ...project,
          updatedAt: newCharacter.updatedAt,
          characters: [...project.characters, newCharacter],
        }))
      );
    },
    [activeProjectId]
  );

  const updateCharacter = useCallback(
    (
      characterId: string,
      patch: Partial<
        Pick<Character, 'name' | 'aliases' | 'category' | 'traits' | 'backstory'>
      >
    ) => {
      const now = new Date().toISOString();
      setProjects((prev) =>
        mapActiveProject(prev, activeProjectId, (project) => ({
          ...project,
          updatedAt: now,
          characters: project.characters.map((char) =>
            char.id === characterId
              ? { ...char, ...patch, updatedAt: now }
              : char
          ),
        }))
      );
    },
    [activeProjectId]
  );

  const deleteCharacter = useCallback(
    (characterId: string) => {
      const now = new Date().toISOString();
      setProjects((prev) =>
        mapActiveProject(prev, activeProjectId, (project) => ({
          ...project,
          updatedAt: now,
          characters: project.characters.filter((c) => c.id !== characterId),
          nodes: project.nodes.map((node) => ({
            ...node,
            characterIds: node.characterIds.filter((id) => id !== characterId),
          })),
          relationshipLogs: project.relationshipLogs.filter(
            (log) =>
              log.fromCharacterId !== characterId &&
              log.toCharacterId !== characterId
          ),
        }))
      );
    },
    [activeProjectId]
  );

  const addLocation = useCallback(
    (input: {
      name: string;
      region?: string;
      description?: string;
      significance?: string;
    }): Location | null => {
      if (!activeProjectId || !input.name.trim()) return null;
      const newLocation = buildLocationRecord(input);
      setProjects((prev) =>
        mapActiveProject(prev, activeProjectId, (project) => ({
          ...project,
          updatedAt: newLocation.updatedAt,
          locations: [...project.locations, newLocation],
        }))
      );
      return newLocation;
    },
    [activeProjectId]
  );

  const updateLocation = useCallback(
    (
      locationId: string,
      patch: Partial<
        Pick<Location, 'name' | 'region' | 'description' | 'significance'>
      >
    ) => {
      const now = new Date().toISOString();
      setProjects((prev) =>
        mapActiveProject(prev, activeProjectId, (project) => ({
          ...project,
          updatedAt: now,
          locations: project.locations.map((loc) =>
            loc.id === locationId ? { ...loc, ...patch, updatedAt: now } : loc
          ),
        }))
      );
    },
    [activeProjectId]
  );

  const deleteLocation = useCallback(
    (locationId: string) => {
      const now = new Date().toISOString();
      setProjects((prev) =>
        mapActiveProject(prev, activeProjectId, (project) => ({
          ...project,
          updatedAt: now,
          locations: project.locations.filter((l) => l.id !== locationId),
          nodes: project.nodes.map((node) => ({
            ...node,
            locationIds: node.locationIds.filter((id) => id !== locationId),
          })),
        }))
      );
    },
    [activeProjectId]
  );

  const addRelationshipLog = useCallback(
    (input: {
      nodeId: string;
      fromCharacterId: string;
      toCharacterId: string;
      relationType: string;
      dynamicLabel?: string;
      summary: string;
    }) => {
      if (!activeProjectId || input.fromCharacterId === input.toCharacterId) {
        return;
      }
      const newLog = buildRelationshipLogRecord(input);
      setProjects((prev) =>
        mapActiveProject(prev, activeProjectId, (project) => ({
          ...project,
          updatedAt: newLog.updatedAt,
          relationshipLogs: [...project.relationshipLogs, newLog],
        }))
      );
    },
    [activeProjectId]
  );

  const updateRelationshipLog = useCallback(
    (
      logId: string,
      patch: Partial<
        Pick<
          RelationshipLog,
          | 'nodeId'
          | 'fromCharacterId'
          | 'toCharacterId'
          | 'relationType'
          | 'dynamicLabel'
          | 'summary'
        >
      >
    ) => {
      const now = new Date().toISOString();
      setProjects((prev) =>
        mapActiveProject(prev, activeProjectId, (project) => ({
          ...project,
          updatedAt: now,
          relationshipLogs: project.relationshipLogs.map((log) =>
            log.id === logId ? { ...log, ...patch, updatedAt: now } : log
          ),
        }))
      );
    },
    [activeProjectId]
  );

  const deleteRelationshipLog = useCallback(
    (logId: string) => {
      const now = new Date().toISOString();
      setProjects((prev) =>
        mapActiveProject(prev, activeProjectId, (project) => ({
          ...project,
          updatedAt: now,
          relationshipLogs: project.relationshipLogs.filter(
            (log) => log.id !== logId
          ),
        }))
      );
    },
    [activeProjectId]
  );

  const saveNodeVersion = useCallback(
    (nodeId: string, content: string, label?: string) => {
      if (!activeProjectId) return;
      const now = new Date().toISOString();
      setProjects((prev) =>
        mapActiveProject(prev, activeProjectId, (project) => ({
          ...project,
          updatedAt: now,
          nodes: project.nodes.map((node) => {
            if (node.id !== nodeId) return node;
            const snapshot = buildVersionRecord({
              content,
              existingCount: node.versionHistory.length,
              label,
            });
            return {
              ...node,
              manuscript: content,
              versionHistory: [snapshot, ...node.versionHistory],
              updatedAt: now,
            };
          }),
        }))
      );
    },
    [activeProjectId]
  );

  const deleteNodeVersion = useCallback(
    (nodeId: string, versionId: string) => {
      if (!activeProjectId) return;
      const now = new Date().toISOString();
      setProjects((prev) =>
        mapActiveProject(prev, activeProjectId, (project) => ({
          ...project,
          updatedAt: now,
          nodes: project.nodes.map((node) =>
            node.id === nodeId
              ? {
                  ...node,
                  versionHistory: node.versionHistory.filter(
                    (v) => v.id !== versionId
                  ),
                  updatedAt: now,
                }
              : node
          ),
        }))
      );
    },
    [activeProjectId]
  );

  const applyAiExtraction = useCallback(
    (nodeId: string, result: AiExtractionResult) => {
      if (!activeProjectId) return;
      setProjects((prev) =>
        mapActiveProject(prev, activeProjectId, (project) =>
          applyAiExtractionToProject(project, nodeId, result)
        )
      );
    },
    [activeProjectId]
  );

  const importProjects = useCallback(
    (incoming: Project[], mode: 'merge' | 'replace' = 'merge') => {
      setProjects((prev) => {
        if (mode === 'replace') return incoming;
        const incomingIds = new Set(incoming.map((p) => p.id));
        return [...incoming, ...prev.filter((p) => !incomingIds.has(p.id))];
      });
      if (mode === 'replace') setActiveProjectId(incoming[0]?.id ?? null);
      else if (incoming.length === 1 && activeProjectId) setActiveProjectId(incoming[0].id);
    },
    [activeProjectId]
  );

  return {
    projects, activeProject, activeProjectId, setActiveProjectId,
    createProject, deleteProject, addNode, updateNode, deleteNode,
    createEdge, updateEdge, updateEdgeNote, deleteEdge,
    addCharacter, updateCharacter, deleteCharacter,
    addLocation, updateLocation, deleteLocation,
    addRelationshipLog, updateRelationshipLog, deleteRelationshipLog,
    saveNodeVersion, deleteNodeVersion, applyAiExtraction, importProjects,
    cloudStatus, cloudError, hasLoadedCloud, localBackupCount,
    refreshFromCloud, migrateFromLocal, flushCloudSync,
  };
}
