import { ArrowRight } from 'lucide-react'
import { Link, useParams } from 'react-router-dom'
import { DEPARTMENTS } from '../data/blueprints'
import { useData, useStore } from '../components/context'
import { activeVentures, formatDay, toDay } from '../components/format'
import { Button, Empty, PageHeader } from '../components/ui'
import { NotFound } from '../pages/NotFound'
import { APPS, installationId, isEnabled, preference, type AppDefinition } from './registry'

function Description({ app }: { app: AppDefinition }) {
  return (
    <div className="flex gap-4">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-sm border border-brass/60 text-forest"><app.icon size={20} strokeWidth={1.5} /></span>
      <div className="min-w-0">
        <h2 className="text-2xl leading-tight">{app.name}</h2>
        <p className="eyebrow">{app.purpose}</p>
        <p className="mt-2 text-muted">{app.description}</p>
        <p className="mt-2 text-xs text-muted">
          {app.category} · Supports {app.departments.map((d) => DEPARTMENTS.find((x) => x.id === d)?.name).join(', ')} · Version {app.version}
        </p>
      </div>
    </div>
  )
}

export function PortfolioApps() {
  const data = useData()
  const store = useStore()
  const ventures = activeVentures(data)
  return (
    <>
      <PageHeader title="Applications" lead="Specialized tools that extend a venture’s departments. Turn each on only where it is useful." />
      <div className="space-y-5">
        {APPS.map((app) => {
          const using = ventures.filter((v) => isEnabled(data, v.id, app.id)).length
          return (
            <section key={app.id} aria-label={app.name} className="card p-5">
              <Description app={app} />
              <h3 className="eyebrow mt-5 mb-1 !font-sans">{using ? `Enabled for ${using} of ${ventures.length} ventures` : 'Not enabled for any venture'}</h3>
              {!ventures.length ? (
                <Empty>Create a venture to use this application.</Empty>
              ) : (
                <ul className="rows">
                  {ventures.map((v) => {
                    const on = isEnabled(data, v.id, app.id)
                    return (
                      <li key={v.id} className="flex flex-wrap items-center gap-3 py-2">
                        <span className="min-w-32 flex-1">{v.name}<span className="ml-2 text-xs text-muted">{on ? 'Enabled' : 'Off'}</span></span>
                        {on && <Link className="inline-flex items-center gap-1 text-xs underline" to={`/v/${v.id}/apps/${app.id}`}>Open {app.name}<ArrowRight size={12} /></Link>}
                        <Button aria-label={`${on ? 'Disable' : 'Enable'} ${app.name} for ${v.name}`} onClick={() => void store.setApp(v.id, app.id, !on)}>{on ? 'Disable' : 'Enable'}</Button>
                      </li>
                    )
                  })}
                </ul>
              )}
            </section>
          )
        })}
      </div>
      <p className="mt-4 text-xs text-muted">Disabling hides an application. Its records are kept and return when you enable it again.</p>
    </>
  )
}

export function VentureApps() {
  const { ventureId = '' } = useParams()
  const data = useData()
  const store = useStore()
  const venture = data.ventures.find((v) => v.id === ventureId)
  if (!venture) return <NotFound />
  const groups = [['Installed', APPS.filter((a) => isEnabled(data, ventureId, a.id))], ['Available', APPS.filter((a) => !isEnabled(data, ventureId, a.id))]] as const

  return (
    <>
      <PageHeader title="Applications" crumbs={[['Headquarters', '/'], [venture.name, `/v/${venture.id}`], ['Applications']]} lead={`Choose which applications ${venture.name} uses.`} />
      {groups.map(([heading, apps]) => (
        <section key={heading} aria-label={`${heading} applications`} className="mb-10">
          <h2 className="mb-3 text-xl">{heading}</h2>
          {!apps.length && <Empty>{heading === 'Installed' ? 'No applications are enabled for this venture yet.' : 'Every application is enabled.'}</Empty>}
          <div className="space-y-4">
            {apps.map((app) => {
              const installed = data.installations.find((i) => i.id === installationId(ventureId, app.id))
              const on = isEnabled(data, ventureId, app.id)
              return (
                <article key={app.id} className="card p-5">
                  <Description app={app} />
                  <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-mist pt-4">
                    <span className="mr-auto text-xs text-muted">
                      {on ? `Enabled · installed ${formatDay(toDay(new Date(installed!.installedAt)))}` : installed ? 'Disabled · records kept' : 'Not installed'}
                    </span>
                    {on && <Link className="inline-flex items-center gap-1 text-[13px] underline" to={`/v/${ventureId}/apps/${app.id}`}>Open<ArrowRight size={12} /></Link>}
                    <Button variant={on ? 'secondary' : 'primary'} aria-label={`${on ? 'Disable' : 'Enable'} ${app.name}`} onClick={() => void store.setApp(ventureId, app.id, !on)}>
                      {on ? 'Disable' : 'Enable'}
                    </Button>
                  </div>
                  {on && (
                    <details className="mt-3">
                      <summary className="text-[13px]">{app.name} settings</summary>
                      {app.preferences.map((p) => (
                        <label key={p.key} className="mt-3 block max-w-xs">
                          <span className="eyebrow mb-1 block">{p.label}</span>
                          <input
                            type="number" min="0" className="input" defaultValue={preference(data, ventureId, app.id, p.key)}
                            onBlur={(e) => {
                              if (e.target.value !== preference(data, ventureId, app.id, p.key))
                                void store.update('installations', installed!.id, { preferences: { ...installed!.preferences, [p.key]: e.target.value } })
                            }}
                          />
                          <span className="mt-1 block text-xs text-muted">{p.hint}. Saved when you leave the field.</span>
                        </label>
                      ))}
                    </details>
                  )}
                </article>
              )
            })}
          </div>
        </section>
      ))}
    </>
  )
}
