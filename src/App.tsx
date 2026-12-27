import React, { useCallback, useState } from 'react';
import { WorkspaceTab } from './types';
import { useTheme } from './hooks/useTheme';
import { useProjects } from './hooks/useProjects';
import { DashboardView } from './components/DashboardView';
import { ProjectWorkspace } from './components/ProjectWorkspace';
import { NavbarFallback } from './components/NavbarFallback';
import { AuthGate, type AuthSession } from './components/AuthGate';
import { ErrorBoundary } from './components/ErrorBoundary';

function StudioShell({ user, isLocalFallback, onLogout }: AuthSession) {
  const { theme, toggleTheme } = useTheme();
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('kanvas');

  const {
    projects,
    activeProject,
    setActiveProjectId,
    createProject,
    deleteProject,
    addNode,
    updateNode,
    deleteNode,
    createEdge,
    updateEdgeNote,
    deleteEdge,
    addCharacter,
    updateCharacter,
    deleteCharacter,
    addLocation,
    updateLocation,
    deleteLocation,
    addRelationshipLog,
    updateRelationshipLog,
    deleteRelationshipLog,
    saveNodeVersion,
    deleteNodeVersion,
    applyAiExtraction,
    importProjects,
    cloudStatus,
    cloudError,
    localBackupCount,
    refreshFromCloud,
    migrateFromLocal,
    flushCloudSync,
  } = useProjects({
    uid: user?.uid ?? null,
    isLocalFallback,
  });

  const handleCreateProject = useCallback(
    (input: { title: string; genre: string; description: string }) => {
      createProject(input);
      setActiveTab('kanvas');
    },
    [createProject]
  );

  const handleOpenProject = useCallback(
    (projectId: string) => {
      setActiveProjectId(projectId);
      setActiveTab('kanvas');
    },
    [setActiveProjectId]
  );

  const handleSafeLogout = useCallback(async () => {
    await flushCloudSync();
    await onLogout();
  }, [flushCloudSync, onLogout]);

  return (
    <>
      <NavbarFallback theme={theme} onToggleTheme={toggleTheme} />
      <main className="min-h-screen w-full bg-[var(--bg-canvas)] text-[var(--text-primary)]">
        {activeProject ? (
          <ProjectWorkspace
            project={activeProject}
            activeTab={activeTab}
            theme={theme}
            userEmail={user?.email ?? null}
            cloudStatus={cloudStatus}
            cloudError={cloudError}
            isLocalFallback={isLocalFallback}
            localBackupCount={localBackupCount}
            onMigrateFromLocal={migrateFromLocal}
            onRefreshFromCloud={refreshFromCloud}
            onLogout={handleSafeLogout}
            onToggleTheme={toggleTheme}
            onChangeTab={setActiveTab}
            onBackToDashboard={() => setActiveProjectId(null)}
            onAddNode={addNode}
            onUpdateNode={updateNode}
            onDeleteNode={deleteNode}
            onCreateEdge={createEdge}
            onUpdateEdgeNote={updateEdgeNote}
            onDeleteEdge={deleteEdge}
            onAddCharacter={addCharacter}
            onUpdateCharacter={updateCharacter}
            onDeleteCharacter={deleteCharacter}
            onAddLocation={addLocation}
            onUpdateLocation={updateLocation}
            onDeleteLocation={deleteLocation}
            onAddRelationshipLog={addRelationshipLog}
            onUpdateRelationshipLog={updateRelationshipLog}
            onDeleteRelationshipLog={deleteRelationshipLog}
            onSaveNodeVersion={saveNodeVersion}
            onDeleteNodeVersion={deleteNodeVersion}
            onApplyAiExtraction={applyAiExtraction}
            onImportProjects={importProjects}
          />
        ) : (
          <DashboardView
            projects={projects}
            theme={theme}
            userEmail={user?.email ?? null}
            cloudStatus={cloudStatus}
            cloudError={cloudError}
            isLocalFallback={isLocalFallback}
            localBackupCount={localBackupCount}
            onToggleTheme={toggleTheme}
            onOpenProject={handleOpenProject}
            onCreateProject={handleCreateProject}
            onDeleteProject={deleteProject}
            onImportProjects={importProjects}
            onMigrateFromLocal={migrateFromLocal}
            onRefreshFromCloud={refreshFromCloud}
            onLogout={handleSafeLogout}
          />
        )}
      </main>
    </>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AuthGate>{(session) => <StudioShell {...session} />}</AuthGate>
    </ErrorBoundary>
  );
}
