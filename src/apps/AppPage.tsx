import { NavLink, useParams } from 'react-router-dom'
import { useData, useStore } from '../components/context'
import { Button, Empty, PageHeader } from '../components/ui'
import { NotFound } from '../pages/NotFound'
import { Clearance } from './Clearance'
import { Commission } from './Commission'
import { appById, isEnabled } from './registry'

const VIEWS: Record<string, typeof Clearance> = { clearance: Clearance, commission: Commission }

export function AppPage() {
  const { ventureId = '', appId = '', tab = 'overview', recordId } = useParams()
  const data = useData()
  const store = useStore()
  const venture = data.ventures.find((v) => v.id === ventureId)
  const app = appById(appId)
  const View = VIEWS[appId]
  if (!venture || !app || !View || !app.sections.some(([id]) => id === tab)) return <NotFound />
  const base = `/v/${ventureId}/apps/${appId}`
  return (
    <div key={`${ventureId}/${appId}/${tab}/${recordId}`}>
      <div className="mb-6 h-1" style={{ background: venture.accent }} />
      <PageHeader title={app.name} lead={app.purpose} crumbs={[['Headquarters', '/'], [venture.name, `/v/${venture.id}`], ['Applications', `/v/${venture.id}/apps`], [app.name]]} />
      {!isEnabled(data, ventureId, appId) ? (
        <Empty action={<Button variant="primary" onClick={() => void store.setApp(ventureId, appId, true)}>Enable {app.name}</Button>}>
          {app.name} is not enabled for {venture.name}. Any records created earlier are kept and return when you enable it.
        </Empty>
      ) : (
        <>
          <nav aria-label={`${app.name} sections`} className="mb-6 flex gap-1 overflow-x-auto border-b border-mist">
            {app.sections.map(([id, label]) => (
              <NavLink key={id} to={id === 'overview' ? base : `${base}/${id}`} end={id === 'overview'} className={`shrink-0 border-b-2 px-3 py-2 text-[13px] ${id === tab ? 'border-forest text-ink' : 'border-transparent text-muted hover:text-ink'}`}>
                {label}
              </NavLink>
            ))}
          </nav>
          <View ventureId={ventureId} tab={tab} recordId={recordId} />
        </>
      )}
    </div>
  )
}
