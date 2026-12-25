import { Pencil, Plus } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useData, useEditor, useStore } from '../components/context'
import { DocList } from '../components/Documents'
import { formatDay, labelOf, money, today } from '../components/format'
import { Button, Empty, Section, Segmented, Select } from '../components/ui'
import { clientSummary, costAmount, engagementEconomics, estimateTotals, round, type Economics } from './calc'
import { DataTable, Facts } from './DataTable'
import { ReminderButton, ReminderList } from './reminders'
import { APPROVALS, COST_CATEGORIES, ENGAGEMENT_STATUSES, ESTIMATE_STATUSES, LINE_KINDS, PRICING_MODELS, type ChangeOrder, type Engagement, type Estimate } from './types'

interface Props { ventureId: string; tab: string; recordId?: string }

function useScoped(ventureId: string) {
  const data = useData()
  const own = <T extends { ventureId: string }>(list: T[]) => list.filter((r) => r.ventureId === ventureId)
  return {
    data, engagements: own(data.engagements), estimates: own(data.estimates), services: own(data.services),
    changes: own(data.changeOrders), time: own(data.timeEntries), costs: own(data.costs), payments: own(data.payments),
    clientName: (id: string) => data.clients.find((c) => c.id === id)?.name ?? '—',
    projectName: (id: string) => data.projects.find((p) => p.id === id)?.name ?? '—',
    engagementName: (id: string) => data.engagements.find((e) => e.id === id)?.name ?? '—',
  }
}

const Add = ({ onClick, children }: { onClick: () => void; children: ReactNode }) => (
  <Button variant="primary" onClick={onClick}><Plus size={14} /> {children}</Button>
)
const percent = (value: number | null) => (value === null ? '—' : `${(value * 100).toFixed(1)}%`)
const perHour = (value: number | null) => (value === null ? '—' : `${money(value)}/h`)

const FORMULAS = 'Agreed value = original fee + approved change orders. Contribution = agreed value − direct costs − hours × internal hourly cost. Hourly earnings = (agreed value − direct costs) ÷ hours. Contribution is not profit: overhead and taxes are not included.'

function Figures({ items }: { items: [string, string][] }) {
  return (
    <dl className="card mb-6 grid grid-cols-2 gap-4 p-5 lg:grid-cols-4">
      {items.map(([label, value]) => <div key={label}><dt className="eyebrow">{label}</dt><dd className="mt-1 font-serif text-2xl break-words">{value}</dd></div>)}
    </dl>
  )
}

function Overview({ ventureId }: Props) {
  const { data, engagements, estimates, payments, engagementName } = useScoped(ventureId)
  const base = `/v/${ventureId}/apps/commission`
  const openEditor = useEditor()
  if (!engagements.length && !estimates.length)
    return (
      <Empty action={<><Add onClick={() => openEditor({ collection: 'services', defaults: { ventureId } })}>Service</Add><Button onClick={() => openEditor({ collection: 'estimates', defaults: { ventureId } })}>New estimate</Button></>}>
        Define what you sell, prepare an estimate, then track the engagement it becomes. Figures appear only from what you record.
      </Empty>
    )
  const counted = engagements.filter((e) => e.status !== 'cancelled')
  const figures = counted.map((e) => [e, engagementEconomics(data, e)] as const)
  const total = (pick: (f: Economics) => number) => money(round(figures.reduce((n, [, f]) => n + pick(f), 0)))
  const quoted = round(estimates.filter((e) => ['sent', 'accepted'].includes(e.status)).reduce((n, e) => n + estimateTotals(data, e).total, 0))
  const changed = figures.filter(([, f]) => f.scopeChanges)
  const unpaid = payments.filter((p) => !p.receivedDate && counted.some((e) => e.id === p.engagementId))
  const invoices = unpaid.filter((p) => p.invoicedDate)
  const due = unpaid.filter((p) => p.dueDate).sort((a, b) => a.dueDate.localeCompare(b.dueDate))
  const paymentRows = (rows: typeof payments, empty: string) =>
    rows.length ? (
      <ul className="rows">
        {rows.map((p) => (
          <li key={p.id} className="flex flex-wrap justify-between gap-2 py-2">
            <Link className="hover:underline" to={`${base}/engagements/${p.engagementId}`}>{p.description} · {engagementName(p.engagementId)}</Link>
            <span className={`text-xs ${p.dueDate && p.dueDate < today() ? 'font-medium text-red-800' : 'text-muted'}`}>{money(costAmount(data, p))}{p.dueDate && ` · due ${formatDay(p.dueDate)}`}</span>
          </li>
        ))}
      </ul>
    ) : <Empty>{empty}</Empty>

  return (
    <>
      <Figures items={[
        ['Quoted (sent or accepted)', money(quoted)], ['Agreed value', total((f) => f.agreed)], ['Invoiced', total((f) => f.invoiced)], ['Received', total((f) => f.received)],
      ]} />
      <Figures items={[
        ['Active engagements', String(engagements.filter((e) => e.status === 'active').length)], ['Recorded direct expenses', total((f) => f.actualDirect)],
        ['Estimated labor, recorded hours', total((f) => f.actualLabor)], ['Contribution on recorded costs', total((f) => f.toDate)],
      ]} />
      <p className="mb-8 text-xs text-muted">Projected contribution, using estimates: {total((f) => f.projected)}. Cancelled engagements are excluded. {FORMULAS}</p>
      <div className="grid gap-x-10 lg:grid-cols-2">
        <div className="min-w-0">
          <Section title="Outstanding invoices">{paymentRows(invoices, 'No recorded invoices are awaiting payment.')}</Section>
          <Section title="Upcoming payment deadlines">{paymentRows(due.slice(0, 6), 'No unpaid payments have a due date.')}</Section>
        </div>
        <Section title="Engagements with scope changes">
          {changed.length ? (
            <ul className="rows">{changed.map(([e, f]) => <li key={e.id} className="flex justify-between gap-2 py-2"><Link className="hover:underline" to={`${base}/engagements/${e.id}`}>{e.name}</Link><span className="text-xs text-muted">{f.scopeChanges} approved · +{money(f.changeFees)}</span></li>)}</ul>
          ) : <Empty>No approved change orders.</Empty>}
        </Section>
      </div>
    </>
  )
}

function Services({ ventureId }: Props) {
  const { services } = useScoped(ventureId)
  const openEditor = useEditor()
  return (
    <Section title="Service catalog" actions={<Add onClick={() => openEditor({ collection: 'services', defaults: { ventureId } })}>Service</Add>}>
      <DataTable
        rows={services}
        text={(s) => `${s.name} ${s.description} ${s.deliverables}`}
        onOpen={(s) => openEditor({ collection: 'services', id: s.id })}
        empty="No services yet. Define what you offer so estimates start from consistent prices and hours."
        filters={[{ label: 'Pricing', options: PRICING_MODELS, value: (s) => s.pricingModel }]}
        columns={[
          { label: 'Service', cell: (s) => s.name },
          { label: 'Pricing', cell: (s) => labelOf(PRICING_MODELS, s.pricingModel) },
          { label: 'Base price', right: true, cell: (s) => money(s.basePrice) },
          { label: 'Hours', right: true, cell: (s) => s.hours },
          { label: 'Projected contribution', right: true, cell: (s) => money(round(s.basePrice - s.hours * s.hourlyCost - s.expenseEstimate)) },
        ]}
      />
    </Section>
  )
}

function Estimates({ ventureId, recordId }: Props) {
  const { data, estimates, clientName, projectName } = useScoped(ventureId)
  const openEditor = useEditor()
  const store = useStore()
  const navigate = useNavigate()
  const [view, setView] = useState<'table' | 'board'>('table')
  const base = `/v/${ventureId}/apps/commission`
  const status = (e: Estimate) => <Select label={`Status of ${e.name}`} value={e.status} options={ESTIMATE_STATUSES} onChange={(v) => void store.update('estimates', e.id, { status: v as Estimate['status'] })} />
  const lapsed = (e: Estimate) => e.validUntil && e.validUntil < today() && ['draft', 'prepared', 'sent', 'revised'].includes(e.status)

  if (recordId) {
    const estimate = estimates.find((e) => e.id === recordId)
    if (!estimate) return <Empty action={<Link className="underline" to={`${base}/estimates`}>All estimates</Link>}>That estimate no longer exists.</Empty>
    const totals = estimateTotals(data, estimate)
    const engagement = data.engagements.find((e) => e.estimateId === estimate.id)
    return (
      <>
        <div className="mb-4 flex flex-wrap items-center gap-2">
          <h2 className="mr-auto text-2xl break-words">{estimate.name}</h2>
          {status(estimate)}
          <Button onClick={() => openEditor({ collection: 'estimates', id: estimate.id })}><Pencil size={13} /> Edit estimate</Button>
          {engagement ? (
            <Link className="underline" to={`${base}/engagements/${engagement.id}`}>Open engagement</Link>
          ) : estimate.status === 'accepted' && (
            <Button variant="primary" onClick={() => openEditor({
              collection: 'engagements',
              defaults: { ventureId, estimateId: estimate.id, name: estimate.name, clientId: estimate.clientId, projectId: estimate.projectId, agreedFee: totals.total, estimatedHours: totals.hours, estimatedCosts: totals.expenses, scope: totals.lines.filter((l) => l.kind === 'service').map((l) => `${l.quantity} × ${l.description}`).join('\n') },
              onSaved: (r) => navigate(`${base}/engagements/${r.id}`),
            })}>Create engagement</Button>
          )}
        </div>
        {lapsed(estimate) && <p role="status" className="card mb-4 p-3">The validity date has passed. Update the status when you have decided what to do.</p>}
        <Facts items={[['Client', clientName(estimate.clientId)], ['Project', projectName(estimate.projectId)], ['Valid until', formatDay(estimate.validUntil)], ['Notes', estimate.notes]]} />
        <Section title="Line items" actions={<Add onClick={() => openEditor({ collection: 'estimateLines', defaults: { ventureId, estimateId: estimate.id } })}>Line</Add>}>
          <DataTable
            rows={totals.lines}
            text={(l) => l.description}
            onOpen={(l) => openEditor({ collection: 'estimateLines', id: l.id })}
            empty="Add services from your catalog or custom lines and expenses."
            columns={[
              { label: 'Description', cell: (l) => l.description },
              { label: 'Type', cell: (l) => labelOf(LINE_KINDS, l.kind) },
              { label: 'Quantity', right: true, cell: (l) => l.quantity },
              { label: 'Rate', right: true, cell: (l) => money(l.rate) },
              { label: 'Hours', right: true, cell: (l) => l.hours },
              { label: 'Amount', right: true, cell: (l) => money(round(l.quantity * l.rate)) },
            ]}
          />
        </Section>
        <Facts items={[
          ['Services and fees', money(totals.services)], ['Itemized expenses', money(totals.expenses)], [`Contingency (${estimate.contingency}%)`, money(totals.contingency)],
          ['Discount', `−${money(estimate.discount)}`], ['Proposed total fee', money(totals.total)], ['Estimated working hours', String(totals.hours)],
        ]} />
        <p className="text-xs text-muted">A quote is not revenue. Foundry never sends proposals; set the status yourself.</p>
      </>
    )
  }

  const create = () => openEditor({ collection: 'estimates', defaults: { ventureId }, onSaved: (r) => navigate(`${base}/estimates/${r.id}`) })
  return (
    <Section title="Estimates and proposals" actions={<><Segmented label="Estimate view" value={view} onChange={setView} options={[['table', 'Table'], ['board', 'Board']]} /><Add onClick={create}>Estimate</Add></>}>
      {view === 'table' || !estimates.length ? (
        <DataTable
          rows={estimates}
          text={(e) => `${e.name} ${clientName(e.clientId)} ${projectName(e.projectId)}`}
          onOpen={(e) => navigate(`${base}/estimates/${e.id}`)}
          empty="No estimates yet."
          filters={[{ label: 'Status', options: ESTIMATE_STATUSES, value: (e) => e.status }]}
          columns={[
            { label: 'Estimate', cell: (e) => e.name },
            { label: 'Client', cell: (e) => clientName(e.clientId) },
            { label: 'Valid until', cell: (e) => <span className={lapsed(e) ? 'text-red-800' : ''}>{formatDay(e.validUntil) || '—'}</span> },
            { label: 'Proposed fee', right: true, cell: (e) => money(estimateTotals(data, e).total) },
            { label: 'Status', cell: status },
          ]}
        />
      ) : (
        <div className="flex gap-3 overflow-x-auto pb-3">
          {ESTIMATE_STATUSES.map(([key, label]) => (
            <div key={key} className="w-52 shrink-0 border-t-2 border-forest/70 pt-2">
              <h3 className="eyebrow mb-2 !font-sans">{label}</h3>
              <ul className="space-y-2">
                {estimates.filter((e) => e.status === key).map((e) => (
                  <li key={e.id} className="card p-3">
                    <Link className="block break-words" to={`${base}/estimates/${e.id}`}>{e.name}</Link>
                    <p className="mb-2 text-xs text-muted">{money(estimateTotals(data, e).total)}</p>
                    {status(e)}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}
    </Section>
  )
}

function ChangeTable({ rows, showEngagement, ventureId }: { rows: ChangeOrder[]; showEngagement?: boolean; ventureId: string }) {
  const { engagementName } = useScoped(ventureId)
  const openEditor = useEditor()
  const store = useStore()
  return (
    <DataTable
      rows={rows}
      text={(c) => `${c.description} ${c.reason} ${engagementName(c.engagementId)}`}
      onOpen={(c) => openEditor({ collection: 'changeOrders', id: c.id })}
      empty="No change orders. Record work requested beyond the original scope."
      filters={[{ label: 'Approval', options: APPROVALS, value: (c) => c.status }]}
      columns={[
        { label: 'Change', cell: (c) => c.description },
        ...(showEngagement ? [{ label: 'Engagement', cell: (c: ChangeOrder) => engagementName(c.engagementId) }] : []),
        { label: 'Requested', cell: (c) => formatDay(c.requested) || '—' },
        { label: 'Hours', right: true, cell: (c) => c.hours },
        { label: 'Expenses', right: true, cell: (c) => money(c.expenses) },
        { label: 'Fee', right: true, cell: (c) => money(c.fee) },
        {
          label: 'Approval',
          cell: (c) => <Select label={`Approval of ${c.description}`} value={c.status} options={APPROVALS} onChange={(v) => void store.update('changeOrders', c.id, { status: v as ChangeOrder['status'], approved: v === 'approved' ? c.approved || today() : '' })} />,
        },
      ]}
    />
  )
}

function TimeTable({ ventureId, engagementId }: { ventureId: string; engagementId?: string }) {
  const { time, engagementName } = useScoped(ventureId)
  const openEditor = useEditor()
  const rows = time.filter((t) => !engagementId || t.engagementId === engagementId).sort((a, b) => b.date.localeCompare(a.date))
  return (
    <DataTable
      rows={rows}
      text={(t) => `${t.description} ${engagementName(t.engagementId)}`}
      onOpen={(t) => openEditor({ collection: 'timeEntries', id: t.id })}
      empty="No time recorded."
      filters={[{ label: 'Billing', options: [['yes', 'Billable'], ['no', 'Nonbillable']], value: (t) => (t.billable ? 'yes' : 'no') }]}
      columns={[
        { label: 'Work', cell: (t) => t.description },
        ...(engagementId ? [] : [{ label: 'Engagement', cell: (t: (typeof rows)[number]) => engagementName(t.engagementId) }]),
        { label: 'Date', cell: (t) => formatDay(t.date) },
        { label: 'Billing', cell: (t) => (t.billable ? 'Billable' : 'Nonbillable') },
        { label: 'Hours', right: true, cell: (t) => t.hours },
        { label: 'Labor cost', right: true, cell: (t) => money(round(t.hours * t.hourlyCost)) },
      ]}
    />
  )
}

function CostTable({ ventureId, engagementId }: { ventureId: string; engagementId?: string }) {
  const { data, costs, engagementName } = useScoped(ventureId)
  const openEditor = useEditor()
  const store = useStore()
  const rows = costs.filter((c) => !engagementId || c.engagementId === engagementId).sort((a, b) => b.date.localeCompare(a.date))
  return (
    <DataTable
      rows={rows}
      text={(c) => `${c.description} ${engagementName(c.engagementId)}`}
      onOpen={(c) => openEditor({ collection: 'costs', id: c.id })}
      empty="No direct costs recorded."
      filters={[{ label: 'Category', options: COST_CATEGORIES, value: (c) => c.category }]}
      columns={[
        { label: 'Cost', cell: (c) => c.description },
        ...(engagementId ? [] : [{ label: 'Engagement', cell: (c: (typeof rows)[number]) => engagementName(c.engagementId) }]),
        { label: 'Category', cell: (c) => labelOf(COST_CATEGORIES, c.category) },
        { label: 'Date', cell: (c) => formatDay(c.date) },
        { label: 'Amount', right: true, cell: (c) => money(costAmount(data, c)) },
        { label: 'Finance', cell: (c) => (c.financeId ? <span className="text-xs text-muted">Linked</span> : c.amount > 0 && <Button variant="quiet" onClick={() => void store.recordInFinance('costs', c.id)}>Record in Finance</Button>) },
      ]}
    />
  )
}

function Comparison({ figures }: { figures: Economics }) {
  const rows: [string, string, string][] = [
    ['Agreed engagement value', money(figures.agreed), money(figures.agreed)],
    ['Hours', String(figures.projectedHours), String(figures.actualHours)],
    ['Direct expenses', money(figures.projectedDirect), money(figures.actualDirect)],
    ['Internal labor cost', money(figures.projectedLabor), money(figures.actualLabor)],
    ['Contribution', money(figures.projected), money(figures.toDate)],
    ['Contribution margin', percent(figures.projectedMargin), percent(figures.toDateMargin)],
    ['Effective hourly earnings', perHour(figures.projectedHourly), perHour(figures.actualHourly)],
  ]
  return (
    <>
      <div className="card overflow-x-auto">
        <table className="w-full min-w-[420px] text-left">
          <thead className="eyebrow border-b border-mist"><tr><th className="px-3 py-2"><span className="sr-only">Measure</span></th><th className="px-3 py-2 text-right font-medium">Projected</th><th className="px-3 py-2 text-right font-medium">Recorded to date</th></tr></thead>
          <tbody className="divide-y divide-mist">{rows.map(([label, a, b]) => <tr key={label}><th className="px-3 py-2 font-normal">{label}</th><td className="px-3 py-2 text-right tabular-nums">{a}</td><td className="px-3 py-2 text-right tabular-nums">{b}</td></tr>)}</tbody>
        </table>
      </div>
      <p className="mt-2 text-xs text-muted">{!figures.hasActuals && 'No time or costs are recorded yet, so “to date” shows no costs. '}Recorded figures compare the whole agreed value with costs so far, so they are partial until the work is finished. {FORMULAS}</p>
    </>
  )
}

function EngagementDetail({ engagement }: { engagement: Engagement }) {
  const { data, changes, payments, clientName, projectName } = useScoped(engagement.ventureId)
  const openEditor = useEditor()
  const store = useStore()
  const { ventureId, id } = engagement
  const figures = engagementEconomics(data, engagement)
  const own = changes.filter((c) => c.engagementId === id)
  const add = (collection: 'changeOrders' | 'timeEntries' | 'costs' | 'payments') => () => openEditor({ collection, defaults: { ventureId, engagementId: id, ...(collection === 'timeEntries' ? { hourlyCost: engagement.hourlyCost } : {}) } })
  const project = data.projects.find((p) => p.id === engagement.projectId)
  const milestones = data.milestones.filter((m) => m.projectId && m.projectId === engagement.projectId)

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <h2 className="mr-auto text-2xl break-words">{engagement.name}</h2>
        <Select label="Engagement status" value={engagement.status} options={ENGAGEMENT_STATUSES} onChange={(v) => void store.update('engagements', id, { status: v as Engagement['status'] })} />
        <ReminderButton ventureId={ventureId} appId="commission" recordRef={`engagements:${id}`} title={`Follow up: ${engagement.name}`} />
        <Button onClick={() => openEditor({ collection: 'engagements', id })}><Pencil size={13} /> Edit engagement</Button>
      </div>
      <Figures items={[
        ['Original agreed fee', money(figures.original)], ['Approved changes', money(figures.changeFees)], ['Agreed value', money(figures.agreed)], ['Received', money(figures.received)],
      ]} />
      {figures.pendingFees > 0 && <p className="mb-4 text-muted">{money(figures.pendingFees)} in change orders is pending and not counted.</p>}
      <Section title="Economics"><Comparison figures={figures} /></Section>
      <Section title="Scope">
        <Facts items={[
          ['Client', clientName(engagement.clientId)],
          ['Project', project ? <Link className="underline" to={`/v/${ventureId}/projects/${project.id}`}>{project.name}</Link> : projectName(engagement.projectId)],
          ['Original scope', engagement.scope], ['Deliverables', engagement.deliverables], ['Included revisions', engagement.revisions],
          ['Added by approved changes', own.filter((c) => c.status === 'approved').map((c) => `${c.description}${c.deliverables && `: ${c.deliverables}`}`).join('\n')],
          ['Milestones', milestones.map((m) => `${m.name}${m.done ? ' (reached)' : m.dueDate && ` (${formatDay(m.dueDate)})`}`).join('\n')],
          ['Notes', engagement.notes],
        ]} />
      </Section>
      <Section title="Change orders" actions={<Button onClick={add('changeOrders')}>Add change order</Button>}><ChangeTable ventureId={ventureId} rows={own} /></Section>
      <Section title="Payment schedule" actions={<Button onClick={add('payments')}>Add payment</Button>}>
        <DataTable
          rows={payments.filter((p) => p.engagementId === id).sort((a, b) => a.dueDate.localeCompare(b.dueDate))}
          text={(p) => p.description}
          onOpen={(p) => openEditor({ collection: 'payments', id: p.id })}
          empty="No payments scheduled. Add each installment or invoice and mark the dates yourself."
          columns={[
            { label: 'Payment', cell: (p) => p.description },
            { label: 'Amount', right: true, cell: (p) => money(costAmount(data, p)) },
            { label: 'Due', cell: (p) => formatDay(p.dueDate) || '—' },
            { label: 'State', cell: (p) => (p.receivedDate ? `Received ${formatDay(p.receivedDate)}` : p.invoicedDate ? `Invoiced ${formatDay(p.invoicedDate)}` : 'Scheduled') },
            { label: 'Finance', cell: (p) => (p.financeId ? <span className="text-xs text-muted">Linked</span> : p.receivedDate && p.amount > 0 && <Button variant="quiet" onClick={() => void store.recordInFinance('payments', p.id)}>Record in Finance</Button>) },
          ]}
        />
      </Section>
      <Section title="Time" actions={<Button onClick={add('timeEntries')}>Record time</Button>}><TimeTable ventureId={ventureId} engagementId={id} /></Section>
      <Section title="Direct costs" actions={<Button onClick={add('costs')}>Add cost</Button>}><CostTable ventureId={ventureId} engagementId={id} /></Section>
      <Section title="Document references"><DocList docs={data.docs.filter((d) => engagement.docIds.includes(d.id))} empty="Choose documents from the knowledge base by editing the engagement." /></Section>
      <Section title="Reminders"><ReminderList ventureId={ventureId} appId="commission" recordRefs={[`engagements:${id}`]} /></Section>
    </>
  )
}

function Engagements({ ventureId, recordId }: Props) {
  const { data, engagements, clientName, projectName } = useScoped(ventureId)
  const openEditor = useEditor()
  const navigate = useNavigate()
  const base = `/v/${ventureId}/apps/commission/engagements`
  if (recordId) {
    const engagement = engagements.find((e) => e.id === recordId)
    return engagement ? <EngagementDetail engagement={engagement} /> : <Empty action={<Link className="underline" to={base}>All engagements</Link>}>That engagement no longer exists.</Empty>
  }
  return (
    <Section title="Engagements" actions={<Add onClick={() => openEditor({ collection: 'engagements', defaults: { ventureId }, onSaved: (r) => navigate(`${base}/${r.id}`) })}>Engagement</Add>}>
      <DataTable
        rows={engagements}
        text={(e) => `${e.name} ${clientName(e.clientId)} ${projectName(e.projectId)} ${e.scope}`}
        onOpen={(e) => navigate(`${base}/${e.id}`)}
        empty="No engagements yet. Create one directly, or from an accepted estimate."
        filters={[{ label: 'Status', options: ENGAGEMENT_STATUSES, value: (e) => e.status }]}
        columns={[
          { label: 'Engagement', cell: (e) => e.name },
          { label: 'Client', cell: (e) => clientName(e.clientId) },
          { label: 'Status', cell: (e) => labelOf(ENGAGEMENT_STATUSES, e.status) },
          { label: 'Agreed', right: true, cell: (e) => money(engagementEconomics(data, e).agreed) },
          { label: 'Received', right: true, cell: (e) => money(engagementEconomics(data, e).received) },
        ]}
      />
    </Section>
  )
}

function Changes({ ventureId }: Props) {
  const { changes, engagements } = useScoped(ventureId)
  const openEditor = useEditor()
  return (
    <Section title="Change orders" actions={engagements.length > 0 && <Add onClick={() => openEditor({ collection: 'changeOrders', defaults: { ventureId } })}>Change order</Add>}>
      {engagements.length ? <ChangeTable ventureId={ventureId} rows={changes} showEngagement /> : <Empty>Create an engagement first; change orders belong to one.</Empty>}
    </Section>
  )
}

function TimeAndCosts({ ventureId }: Props) {
  const { engagements } = useScoped(ventureId)
  const openEditor = useEditor()
  if (!engagements.length) return <Empty>Create an engagement first; time and costs are recorded against one.</Empty>
  return (
    <>
      <Section title="Time" actions={<Add onClick={() => openEditor({ collection: 'timeEntries', defaults: { ventureId } })}>Time</Add>}><TimeTable ventureId={ventureId} /></Section>
      <Section title="Direct costs" actions={<Add onClick={() => openEditor({ collection: 'costs', defaults: { ventureId } })}>Cost</Add>}><CostTable ventureId={ventureId} /></Section>
    </>
  )
}

function Calculator() {
  const [input, setInput] = useState({ fee: '', hours: '', rate: '', direct: '' })
  const n = (value: string) => Math.max(0, Number(value) || 0)
  const fee = n(input.fee)
  const contribution = round(fee - n(input.direct) - n(input.hours) * n(input.rate))
  return (
    <Section title="Project economics calculator">
      <div className="card p-5">
        <div className="grid gap-3 sm:grid-cols-4">
          {([['fee', 'Fee (USD)'], ['hours', 'Hours'], ['rate', 'Internal cost per hour'], ['direct', 'Direct expenses']] as const).map(([key, label]) => (
            <label key={key}><span className="eyebrow mb-1 block">{label}</span><input type="number" min="0" className="input" value={input[key]} onChange={(e) => setInput({ ...input, [key]: e.target.value })} /></label>
          ))}
        </div>
        <p className="mt-4" role="status">
          Contribution <strong className="font-medium">{money(contribution)}</strong> · Margin <strong className="font-medium">{percent(fee ? contribution / fee : null)}</strong> · Hourly earnings <strong className="font-medium">{perHour(n(input.hours) ? (fee - n(input.direct)) / n(input.hours) : null)}</strong>
        </p>
        <p className="mt-1 text-xs text-muted">A what-if only; nothing here is saved.</p>
      </div>
    </Section>
  )
}

function Profitability({ ventureId }: Props) {
  const { data, engagements } = useScoped(ventureId)
  const navigate = useNavigate()
  const clients = clientSummary(data, ventureId)
  const figures = (e: Engagement) => engagementEconomics(data, e)
  return (
    <>
      <Section title="Engagement comparison">
        <DataTable
          rows={engagements.filter((e) => e.status !== 'cancelled')}
          text={(e) => e.name}
          onOpen={(e) => navigate(`/v/${ventureId}/apps/commission/engagements/${e.id}`)}
          empty="Engagement economics appear here once engagements exist."
          columns={[
            { label: 'Engagement', cell: (e) => e.name },
            { label: 'Agreed', right: true, cell: (e) => money(figures(e).agreed) },
            { label: 'Projected contribution', right: true, cell: (e) => money(figures(e).projected) },
            { label: 'Recorded contribution', right: true, cell: (e) => (figures(e).hasActuals ? money(figures(e).toDate) : 'No costs yet') },
            { label: 'Recorded margin', right: true, cell: (e) => (figures(e).hasActuals ? percent(figures(e).toDateMargin) : '—') },
            { label: 'Hours, actual / projected', right: true, cell: (e) => `${figures(e).actualHours} / ${figures(e).projectedHours}` },
            { label: 'Costs, actual / projected', right: true, cell: (e) => `${money(figures(e).actualDirect)} / ${money(figures(e).projectedDirect)}` },
          ]}
        />
      </Section>
      <Section title="By client">
        <DataTable
          rows={clients}
          text={(c) => c.name}
          onOpen={() => navigate(`/v/${ventureId}/apps/commission/engagements`)}
          empty="No engagements to group by client."
          columns={[
            { label: 'Client', cell: (c) => c.name },
            { label: 'Engagements', right: true, cell: (c) => c.count },
            { label: 'Agreed', right: true, cell: (c) => money(c.agreed) },
            { label: 'Average', right: true, cell: (c) => money(c.average) },
            { label: 'Received', right: true, cell: (c) => money(c.received) },
            { label: 'Direct', right: true, cell: (c) => money(c.direct) },
            { label: 'Hours', right: true, cell: (c) => c.hours },
            { label: 'Contribution', right: true, cell: (c) => money(c.contribution) },
            { label: 'Scope changes', right: true, cell: (c) => c.changes },
          ]}
        />
        <p className="mt-2 text-xs text-muted">Contribution here uses recorded direct costs and recorded hours. {FORMULAS}</p>
      </Section>
      <Calculator />
    </>
  )
}

export function Commission(props: Props) {
  const Body = { services: Services, estimates: Estimates, engagements: Engagements, changes: Changes, costs: TimeAndCosts, profitability: Profitability }[props.tab] ?? Overview
  return <Body {...props} />
}
