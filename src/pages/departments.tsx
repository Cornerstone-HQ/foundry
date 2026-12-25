import { ExternalLink } from 'lucide-react'
import { useState } from 'react'
import { EXIT_CHECKLIST } from '../data/blueprints'
import { isWebUrl } from '../data/schema'
import { HORIZONS, PRODUCT_STATUSES, PRODUCT_TYPES, type ProductItem, type Venture } from '../data/types'
import { useData, useEditor, useStore } from '../components/context'
import { DocList } from '../components/Documents'
import { formatDay, labelOf } from '../components/format'
import { Goals } from '../components/Goals'
import { Milestones } from '../components/Projects'
import { Records } from '../components/Records'
import { Button, Empty, Section, Select } from '../components/ui'

const PROFILE = [
  ['overview', 'Company overview'], ['mission', 'Mission'], ['vision', 'Vision'], ['values', 'Values'],
  ['businessModel', 'Business model'], ['uvp', 'Unique value proposition'],
] as const

function Profile({ venture }: { venture: Venture }) {
  const store = useStore()
  const [draft, setDraft] = useState<Partial<Venture>>()
  return (
    <Section
      title="Company profile"
      actions={
        draft ? (
          <>
            <Button variant="primary" onClick={() => void store.update('ventures', venture.id, draft).then(() => setDraft(undefined))}>Save profile</Button>
            <Button onClick={() => setDraft(undefined)}>Cancel</Button>
          </>
        ) : (
          <Button onClick={() => setDraft(Object.fromEntries(PROFILE.map(([k]) => [k, venture[k]])))}>Edit profile</Button>
        )
      }
    >
      <dl className="rows">
        {PROFILE.map(([key, label]) => (
          <div key={key} className="grid gap-1 py-3 sm:grid-cols-[12rem_minmax(0,1fr)]">
            <dt className="eyebrow pt-1"><label htmlFor={`profile-${key}`}>{label}</label></dt>
            <dd className="whitespace-pre-wrap break-words">
              {draft ? (
                <textarea id={`profile-${key}`} rows={3} className="input" value={draft[key] ?? ''} onChange={(e) => setDraft({ ...draft, [key]: e.target.value })} />
              ) : (
                venture[key] || <span className="text-muted">Not written yet</span>
              )}
            </dd>
          </div>
        ))}
      </dl>
    </Section>
  )
}

export function Strategy({ venture }: { venture: Venture }) {
  const data = useData()
  const ventureId = venture.id
  return (
    <>
      <Profile venture={venture} />
      <Goals ventureId={ventureId} />
      <Records
        title="Key performance indicators" collection="kpis" defaults={{ ventureId }} items={data.kpis.filter((k) => k.ventureId === ventureId)}
        empty="Name the few numbers that show whether the business is working. Values are entered by you."
        render={(k) => (
          <span className="flex justify-between gap-3"><span>{k.name}</span><span className="text-muted">{k.current || '—'}{k.target && ` of ${k.target}`} {k.unit}</span></span>
        )}
      />
      <Records
        title="Decision history" collection="decisions" defaults={{ ventureId }}
        items={data.decisions.filter((d) => d.ventureId === ventureId).sort((a, b) => b.date.localeCompare(a.date))}
        empty="Record significant decisions with their context, so the reasoning survives."
        render={(d) => (<><span className="block">{d.title}</span><span className="text-xs text-muted">{formatDay(d.date)}{d.decision && ` · ${d.decision.slice(0, 120)}`}</span></>)}
      />
      <Milestones ventureId={ventureId} />
    </>
  )
}

const productLine = (p: ProductItem) => (
  <>
    <span className="block">{p.title}</span>
    <span className="text-xs text-muted">{[labelOf(PRODUCT_TYPES, p.type), labelOf(PRODUCT_STATUSES, p.status), formatDay(p.date)].filter(Boolean).join(' · ')}</span>
  </>
)

export function Product({ venture }: { venture: Venture }) {
  const data = useData()
  const openEditor = useEditor()
  const [type, setType] = useState('all')
  const ventureId = venture.id
  const items = data.product.filter((p) => p.ventureId === ventureId)
  const roadmap = items.filter((p) => p.type === 'feature' && p.status !== 'declined')
  return (
    <>
      <Section title="Roadmap" actions={<Button onClick={() => openEditor({ collection: 'product', defaults: { ventureId, type: 'feature' } })}>Add feature</Button>}>
        {!roadmap.length ? (
          <Empty>No roadmap features yet. Sort what you intend to build into Now, Next and Later.</Empty>
        ) : (
          <div className="grid gap-3 md:grid-cols-3">
            {HORIZONS.map(([key, label]) => (
              <div key={key} className="min-w-0 border-t-2 border-forest/70 pt-2">
                <h3 className="eyebrow mb-2 !font-sans">{label}</h3>
                <ul className="space-y-2">
                  {roadmap.filter((p) => p.horizon === key).map((p) => (
                    <li key={p.id}><button type="button" className="card w-full p-3 text-left break-words" onClick={() => openEditor({ collection: 'product', id: p.id })}>{productLine(p)}</button></li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        )}
      </Section>
      <div className="mb-2"><Select label="Item type" value={type} onChange={setType} options={[['all', 'All item types'], ...PRODUCT_TYPES]} /></div>
      <Records
        title="Catalog, backlog and records" collection="product" addLabel="Add item" defaults={{ ventureId, type: type === 'all' ? 'backlog' : type }}
        items={items.filter((p) => type === 'all' || p.type === type).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))}
        empty="Track products, backlog, requests, bugs, releases, feedback and validation experiments here."
        render={productLine}
      />
      <Section title="Repository and documentation">
        {isWebUrl(venture.repoUrl) ? (
          <a className="inline-flex items-center gap-1.5 break-all underline" href={venture.repoUrl} target="_blank" rel="noreferrer">{venture.repoUrl} <ExternalLink size={13} /></a>
        ) : (
          <Empty action={<Button onClick={() => openEditor({ collection: 'ventures', id: ventureId })}>Add repository link</Button>}>No repository linked. Foundry stores the link only and does not connect to GitHub.</Empty>
        )}
        <p className="mt-2 text-muted">Keep technical documentation in the knowledge base.</p>
      </Section>
    </>
  )
}

const RESEARCH_KINDS = ['research', 'interview', 'persona', 'finding']

export function Research({ venture }: { venture: Venture }) {
  const data = useData()
  const openEditor = useEditor()
  const ventureId = venture.id
  const competitors = data.competitors.filter((c) => c.ventureId === ventureId).sort((a, b) => a.name.localeCompare(b.name))
  const rows = [['pricing', 'Pricing'], ['positioning', 'Positioning'], ['audience', 'Audience'], ['strengths', 'Strengths'], ['weaknesses', 'Weaknesses'], ['differentiation', 'How we differ']] as const
  return (
    <>
      <Records
        title="Competitor profiles" collection="competitors" defaults={{ ventureId }} items={competitors}
        empty="No competitors recorded. Capture pricing, positioning, strengths and how you differ."
        render={(c) => (<><span className="block">{c.name}</span><span className="text-xs text-muted">{[c.positioning, c.pricing].filter(Boolean).join(' · ').slice(0, 140)}</span></>)}
      />
      {competitors.length > 1 && (
        <Section title="Competitive analysis">
          <div className="card overflow-x-auto">
            <table className="w-full min-w-[560px] table-fixed text-left align-top">
              <thead className="border-b border-mist"><tr><th className="w-32 px-3 py-2"><span className="sr-only">Attribute</span></th>{competitors.map((c) => <th key={c.id} className="px-3 py-2 font-serif text-base font-normal break-words">{c.name}</th>)}</tr></thead>
              <tbody className="divide-y divide-mist">
                {rows.map(([key, label]) => (
                  <tr key={key} className="align-top"><th className="eyebrow px-3 py-2 text-left">{label}</th>{competitors.map((c) => <td key={c.id} className="px-3 py-2 break-words whitespace-pre-wrap">{c[key] || '—'}</td>)}</tr>
                ))}
              </tbody>
            </table>
          </div>
        </Section>
      )}
      <Section title="Research, interviews and personas" actions={<Button onClick={() => openEditor({ collection: 'docs', defaults: { ventureId, departmentId: 'research', kind: 'research' } })}>Add research</Button>}>
        <DocList
          docs={data.docs.filter((d) => d.ventureId === ventureId && (RESEARCH_KINDS.includes(d.kind) || d.departmentId === 'research'))}
          empty="Keep market and industry research, customer interviews, personas, opportunities and threats, and validation findings here."
        />
      </Section>
    </>
  )
}

export function ExitReadiness({ venture }: { venture: Venture }) {
  const store = useStore()
  const done = EXIT_CHECKLIST.filter(([key]) => venture.exitChecks.includes(key)).length
  return (
    <Section title={`${done} of ${EXIT_CHECKLIST.length} in place`}>
      <progress className="mb-4 h-1.5 w-full accent-forest" value={done} max={EXIT_CHECKLIST.length} aria-label="Exit readiness progress" />
      <ul className="rows">
        {EXIT_CHECKLIST.map(([key, label]) => (
          <li key={key}>
            <label className="flex items-start gap-3 py-3">
              <input
                type="checkbox" className="mt-0.5" checked={venture.exitChecks.includes(key)}
                onChange={(e) => void store.update('ventures', venture.id, { exitChecks: e.target.checked ? [...venture.exitChecks, key] : venture.exitChecks.filter((k) => k !== key) })}
              />
              {label}
            </label>
          </li>
        ))}
      </ul>
      <p className="mt-3 text-xs text-muted">A self-assessment to organize your own work, not legal or valuation advice. Never record passwords or other secret credentials.</p>
    </Section>
  )
}
