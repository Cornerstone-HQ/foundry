import {
  CalendarDays, ChevronsLeft, ChevronsRight, Compass, FileText, FlaskConical, FolderKanban, Home, LayoutGrid, Landmark, Layers, Lightbulb,
  Megaphone, Menu, Package, Plus, Scale, Search, Settings, ShieldCheck, ListChecks, Users, Wallet, Workflow, Handshake, X, type LucideIcon,
} from 'lucide-react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { NavLink, useLocation, useMatch, useNavigate } from 'react-router-dom'
import { APPS, isEnabled } from '../apps/registry'
import { DEPARTMENTS } from '../data/blueprints'
import { BackupReminder } from './BackupReminder'
import { useAppState, useData, useEditor, type EditorRequest } from './context'
import { activeVentures } from './format'
import { SearchDialog } from './SearchDialog'
import { Button } from './ui'

type Item = [to: string, label: string, icon: LucideIcon]

const PORTFOLIO: Item[] = [
  ['/', 'Headquarters', Home], ['/ventures', 'Ventures & pipeline', Layers], ['/tasks', 'Tasks', ListChecks],
  ['/projects', 'Projects', FolderKanban], ['/calendar', 'Calendar', CalendarDays], ['/strategy', 'Strategy', Compass],
  ['/ideas', 'Idea incubator', Lightbulb], ['/apps', 'Applications', LayoutGrid], ['/documents', 'Shared documents', FileText], ['/finance', 'Finance', Wallet],
  ['/settings', 'Backup & data', Settings],
]

const ICONS: Record<string, LucideIcon> = {
  strategy: Compass, product: Package, research: FlaskConical, marketing: Megaphone, sales: Handshake, finance: Wallet,
  operations: Workflow, legal: Scale, people: Users, exit: ShieldCheck,
}

export function Layout({ children }: { children: ReactNode }) {
  const data = useData()
  const { error } = useAppState()
  const openEditor = useEditor()
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const ventureId = useMatch('/v/:ventureId/*')?.params.ventureId
  const venture = data.ventures.find((v) => v.id === ventureId)
  const [collapsed, setCollapsed] = useState(false)
  const [drawer, setDrawer] = useState(false)
  const [searching, setSearching] = useState(false)
  const quick = useRef<HTMLDetailsElement>(null)

  useEffect(() => {
    setDrawer(false)
    window.scrollTo?.(0, 0)
  }, [pathname])

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        setSearching(true)
      }
      if (event.key === 'Escape') {
        setDrawer(false)
        quick.current?.removeAttribute('open')
      }
    }
    const onPointer = (event: PointerEvent) => {
      if (!quick.current?.contains(event.target as Node)) quick.current?.removeAttribute('open')
    }
    window.addEventListener('keydown', onKey)
    window.addEventListener('pointerdown', onPointer)
    return () => {
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('pointerdown', onPointer)
    }
  }, [])

  const items: Item[] = venture
    ? [
        [`/v/${venture.id}`, 'Overview', Home], [`/v/${venture.id}/tasks`, 'Tasks', ListChecks],
        [`/v/${venture.id}/projects`, 'Projects', FolderKanban], [`/v/${venture.id}/calendar`, 'Calendar', CalendarDays],
        [`/v/${venture.id}/documents`, 'Knowledge base', FileText],
        ...DEPARTMENTS.filter((d) => venture.departments.includes(d.id)).map((d): Item => [`/v/${venture.id}/${d.id}`, d.name, ICONS[d.id]]),
        [`/v/${venture.id}/apps`, 'Applications', LayoutGrid],
        ...APPS.filter((a) => isEnabled(data, venture.id, a.id)).map((a): Item => [`/v/${venture.id}/apps/${a.id}`, a.name, a.icon]),
      ]
    : PORTFOLIO

  const create = (request: EditorRequest) => {
    quick.current?.removeAttribute('open')
    openEditor(request)
  }
  const scope = venture ? { ventureId: venture.id } : {}
  const ventures = activeVentures(data)

  const nav = (narrow: boolean) => (
    <>
      <div className={`mb-5 flex items-center gap-2 px-2 ${narrow ? 'justify-center' : ''}`}>
        <img src="./favicon.svg" alt="" className="h-7 w-7" />
        {!narrow && <span className="font-serif text-xl tracking-wide">Foundry</span>}
      </div>
      {!narrow && (
        <label className="mb-4 block px-2">
          <span className="eyebrow mb-1 block !text-brass">Workspace</span>
          <select
            className="w-full rounded-sm border border-white/15 bg-ink/40 px-2 py-1.5 text-[13px] text-ivory"
            value={venture?.id ?? ''}
            onChange={(e) => navigate(e.target.value ? `/v/${e.target.value}` : '/')}
          >
            <option value="">Portfolio Headquarters</option>
            {ventures.map((v) => <option key={v.id} value={v.id}>{v.name}</option>)}
            {venture?.archivedAt && <option value={venture.id}>{venture.name} (archived)</option>}
          </select>
        </label>
      )}
      <nav aria-label={venture ? `${venture.name} sections` : 'Portfolio sections'} className="flex-1 space-y-0.5 overflow-y-auto">
        {items.map(([to, label, Icon]) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/' || to === `/v/${venture?.id}` || to.endsWith('/apps')}
            title={label}
            aria-label={label}
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-sm px-2.5 py-1.5 text-[13px] ${narrow ? 'justify-center' : ''} ${isActive ? 'bg-ivory/12 text-ivory' : 'text-ivory/65 hover:text-ivory'}`
            }
          >
            <Icon size={16} strokeWidth={1.5} className="shrink-0" />
            {!narrow && label}
          </NavLink>
        ))}
        {venture && (
          <NavLink to="/" className={`mt-4 flex items-center gap-3 border-t border-white/10 px-2.5 pt-3 text-[13px] text-brass ${narrow ? 'justify-center' : ''}`} aria-label="Back to Headquarters">
            <Landmark size={16} strokeWidth={1.5} />
            {!narrow && 'Back to Headquarters'}
          </NavLink>
        )}
      </nav>
    </>
  )

  return (
    <div className="flex min-h-dvh" style={{ ['--accent' as string]: venture?.accent ?? '#263c36' }}>
      <aside className={`sticky top-0 hidden h-dvh shrink-0 flex-col bg-forest p-3 text-ivory md:flex ${collapsed ? 'w-16' : 'w-60'}`}>
        {nav(collapsed)}
        <button type="button" onClick={() => setCollapsed(!collapsed)} aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'} className="mt-2 self-end p-2 text-ivory/65 hover:text-ivory">
          {collapsed ? <ChevronsRight size={16} /> : <ChevronsLeft size={16} />}
        </button>
      </aside>

      {drawer && (
        <div className="fixed inset-0 z-30 flex md:hidden">
          <aside className="flex w-64 max-w-[80%] flex-col bg-forest p-3 text-ivory">{nav(false)}</aside>
          <button type="button" aria-label="Close menu" className="flex-1 bg-ink/50 pl-3 text-ivory" onClick={() => setDrawer(false)}>
            <X size={20} />
          </button>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <div className="sticky top-0 z-20 flex items-center gap-2 border-b border-mist bg-ivory/95 px-4 py-2.5 sm:px-8">
          <Button variant="quiet" className="md:!hidden" aria-label="Open menu" onClick={() => setDrawer(true)}><Menu size={18} /></Button>
          <span className="truncate font-serif text-base text-muted">{venture?.name ?? 'Portfolio Headquarters'}</span>
          <span className="flex-1" />
          <Button variant="quiet" onClick={() => setSearching(true)} aria-label="Search"><Search size={15} /><span className="hidden sm:inline">Search</span></Button>
          <details ref={quick} className="relative">
            <summary className="inline-flex list-none items-center gap-1.5 rounded-sm bg-forest px-3 py-1.5 text-[13px] font-medium text-ivory"><Plus size={15} /> New</summary>
            <div className="card absolute right-0 mt-1 flex w-44 flex-col p-1 shadow-lg">
              {([
                ['Task', { collection: 'tasks', defaults: scope }],
                ['Project', { collection: 'projects', defaults: scope }],
                ['Note', { collection: 'docs', defaults: scope }],
                ['Milestone', { collection: 'milestones', defaults: scope }],
                ['Idea', { collection: 'ideas' }],
                ['Venture', { collection: 'ventures', onSaved: (v) => navigate(`/v/${v.id}`) }],
              ] as [string, EditorRequest][]).map(([label, request]) => (
                <button key={label} type="button" className="rounded-sm px-3 py-1.5 text-left hover:bg-mist/70" onClick={() => create(request)}>{label}</button>
              ))}
            </div>
          </details>
        </div>
        {error && <p role="alert" className="border-b border-red-800/30 bg-red-50 px-4 py-2 text-red-800 sm:px-8">{error}</p>}
        {pathname !== '/settings' && <BackupReminder />}
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-8">{children}</main>
        <footer className="border-t border-mist px-4 py-3 text-xs text-muted sm:px-8">
          Data is stored only in this browser on this device. Do not keep confidential customer records, sensitive financial documents or passwords here.{' '}
          <NavLink to="/settings" className="underline">Back up your workspace</NavLink>
        </footer>
      </div>
      {searching && <SearchDialog onClose={() => setSearching(false)} />}
    </div>
  )
}
