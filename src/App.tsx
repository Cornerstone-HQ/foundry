import { useState } from 'react'
import { HashRouter, Route, Routes } from 'react-router-dom'
import { AppPage } from './apps/AppPage'
import { PortfolioApps, VentureApps } from './apps/Directory'
import { EditorContext, StoreContext, useAppState, type EditorRequest } from './components/context'
import { Editor } from './components/Editor'
import { Layout } from './components/Layout'
import type { Store } from './data/store'
import { Headquarters } from './pages/Headquarters'
import { Ideas } from './pages/Ideas'
import { ProjectDetail } from './pages/ProjectDetail'
import { NotFound } from './pages/NotFound'
import { CalendarPage, DocumentsPage, FinancePage, ProjectsPage, StrategyPage, TasksPage } from './pages/Portfolio'
import { Settings } from './pages/Settings'
import { Ventures } from './pages/Ventures'
import { Workspace } from './pages/Workspace'

export function App({ store }: { store: Store }) {
  return (
    <StoreContext.Provider value={store}>
      <Shell />
    </StoreContext.Provider>
  )
}

function Shell() {
  const { ready } = useAppState()
  const [editor, setEditor] = useState<{ request: EditorRequest; key: number }>()
  const open = (request: EditorRequest) => setEditor({ request, key: Date.now() })
  if (!ready) return <p className="p-8 text-muted">Opening your workspace…</p>
  return (
    <EditorContext.Provider value={open}>
      <HashRouter>
        <Layout>
          <Routes>
            <Route path="/" element={<Headquarters />} />
            <Route path="/ventures" element={<Ventures />} />
            <Route path="/tasks" element={<TasksPage />} />
            <Route path="/projects" element={<ProjectsPage />} />
            <Route path="/calendar" element={<CalendarPage />} />
            <Route path="/strategy" element={<StrategyPage />} />
            <Route path="/ideas" element={<Ideas />} />
            <Route path="/documents" element={<DocumentsPage />} />
            <Route path="/finance" element={<FinancePage />} />
            <Route path="/settings" element={<Settings />} />
            <Route path="/apps" element={<PortfolioApps />} />
            <Route path="/v/:ventureId/apps" element={<VentureApps />} />
            <Route path="/v/:ventureId/apps/:appId/:tab?/:recordId?" element={<AppPage />} />
            <Route path="/v/:ventureId/projects/:projectId" element={<ProjectDetail />} />
            <Route path="/v/:ventureId/:section?" element={<Workspace />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </Layout>
        {/* onSaved handlers navigate, so the editor lives inside the router. */}
        {editor && <Editor key={editor.key} request={editor.request} onClose={() => setEditor((current) => (current?.key === editor.key ? undefined : current))} />}
      </HashRouter>
    </EditorContext.Provider>
  )
}
