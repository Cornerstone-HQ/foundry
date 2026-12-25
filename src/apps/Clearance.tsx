import { Pencil, Plus } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useData, useEditor, useStore } from '../components/context'
import { formatDay, labelOf, toDay, today } from '../components/format'
import { Button, Empty, Section, Segmented, Select } from '../components/ui'
import { assetGaps } from './calc'
import { DataTable, Facts } from './DataTable'
import { TARGETS, targetOptions } from './fields'
import { preference } from './registry'
import { ReminderButton, ReminderList } from './reminders'
import { ANSWERS, ASSET_CATEGORIES, CLASSIFICATIONS, DOC_STATUSES, PERMISSION_TYPES, TARGET_TYPES, type Asset } from './types'

interface Props { ventureId: string; tab: string; recordId?: string }

function useScoped(ventureId: string) {
  const data = useData()
  const own = <T extends { ventureId: string }>(list: T[]) => list.filter((r) => r.ventureId === ventureId)
  return { data, assets: own(data.assets), licenses: own(data.licenses), permissions: own(data.permissions), clearances: own(data.clearances) }
}

const Add = ({ onClick, children }: { onClick: () => void; children: ReactNode }) => (
  <Button variant="primary" onClick={onClick}><Plus size={14} /> {children}</Button>
)

function Expiry({ day }: { day: string }) {
  if (!day) return <span className="text-muted">—</span>
  return <span className={day < today() ? 'font-medium text-red-800' : ''}>{formatDay(day)}{day < today() && ' · expired'}</span>
}

function useExpirations(ventureId: string) {
  const { licenses, permissions } = useScoped(ventureId)
  return [
    ...licenses.flatMap((l) => [
      { key: `${l.id}e`, ref: `licenses:${l.id}`, id: l.id, collection: 'licenses' as const, what: 'License expires', title: l.title, day: l.expires },
      { key: `${l.id}r`, ref: `licenses:${l.id}`, id: l.id, collection: 'licenses' as const, what: 'Renewal date', title: l.title, day: l.renewal },
    ]),
    ...permissions.map((p) => ({ key: p.id, ref: `permissions:${p.id}`, id: p.id, collection: 'permissions' as const, what: 'Permission expires', title: p.title, day: p.expires })),
  ].filter((e) => e.day).sort((a, b) => a.day.localeCompare(b.day))
}

function ExpiryList({ ventureId, items, empty }: { ventureId: string; items: ReturnType<typeof useExpirations>; empty: string }) {
  const openEditor = useEditor()
  if (!items.length) return <Empty>{empty}</Empty>
  return (
    <ul className="rows">
      {items.map((e) => (
        <li key={e.key} className="flex flex-wrap items-center gap-2 py-2">
          <button type="button" className="min-w-40 flex-1 text-left" onClick={() => openEditor({ collection: e.collection, id: e.id })}>
            <span className="block break-words">{e.title}</span>
            <span className="text-xs text-muted">{e.what}</span>
          </button>
          <Expiry day={e.day} />
          <ReminderButton ventureId={ventureId} appId="clearance" recordRef={e.ref} title={`${e.what}: ${e.title}`} dueDate={e.day} label="Remind" />
        </li>
      ))}
    </ul>
  )
}

function outstanding(items: { status: string }[]) {
  return !items.length || items.some((i) => i.status !== 'recorded')
}

function Overview({ ventureId }: Props) {
  const { data, assets, clearances } = useScoped(ventureId)
  const base = `/v/${ventureId}/apps/clearance`
  const days = Number(preference(data, ventureId, 'clearance', 'noticeDays')) || 0
  const horizon = toDay(new Date(Date.now() + days * 86_400_000))
  const upcoming = useExpirations(ventureId).filter((e) => e.day <= horizon)
  const flagged = assets.map((a) => [a, assetGaps(data, a, today())] as const).filter(([, gaps]) => gaps.length)
  const open = clearances.filter((c) => outstanding(data.clearanceItems.filter((i) => i.clearanceId === c.id)))
  const tally = (title: string, list: readonly (readonly [string, string])[], pick: (a: Asset) => string) => (
    <Section title={title}>
      {!assets.length ? (
        <Empty>Counts appear as you register assets.</Empty>
      ) : (
        <ul className="rows">
          {list.map(([key, label]) => {
            const count = assets.filter((a) => pick(a) === key).length
            return count ? <li key={key} className="flex justify-between py-1.5"><span>{label}</span><span className="tabular-nums">{count}</span></li> : null
          })}
        </ul>
      )}
    </Section>
  )
  const assetRows = (rows: (readonly [Asset, string])[]) => (
    <ul className="rows">
      {rows.map(([a, note]) => (
        <li key={a.id} className="py-2">
          <Link className="block break-words hover:underline" to={`${base}/assets/${a.id}`}>{a.name}</Link>
          <span className="text-xs text-muted">{note}</span>
        </li>
      ))}
    </ul>
  )

  return (
    <>
      <p className="mb-8 font-serif text-2xl">{assets.length} registered {assets.length === 1 ? 'asset' : 'assets'}</p>
      <div className="grid gap-x-10 lg:grid-cols-2">
        <div className="min-w-0">
          <Section title={`Expiring within ${days} days, or expired`}><ExpiryList ventureId={ventureId} items={upcoming} empty="Nothing is due in this window." /></Section>
          <Section title="Missing or incomplete records">
            {flagged.length ? assetRows(flagged.slice(0, 8).map(([a, gaps]) => [a, gaps.join(' · ')] as const)) : <Empty>No gaps are flagged. This reflects your records only and is not a legal clearance.</Empty>}
            {flagged.length > 8 && <Link className="text-xs underline" to={`${base}/assets`}>{flagged.length - 8} more in Assets</Link>}
          </Section>
          <Section title="Projects with outstanding documentation">
            {open.length ? (
              <ul className="rows">{open.map((c) => <li key={c.id} className="py-2"><Link className="hover:underline" to={`${base}/projects/${c.id}`}>{c.name}</Link></li>)}</ul>
            ) : <Empty>No checklist has outstanding items.</Empty>}
          </Section>
        </div>
        <div className="min-w-0">
          {tally('Assets by category', ASSET_CATEGORIES, (a) => a.category)}
          {tally('Assets by documentation status', DOC_STATUSES, (a) => a.docStatus)}
          <Section title="Recently added">
            {assets.length ? assetRows([...assets].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 5).map((a) => [a, labelOf(ASSET_CATEGORIES, a.category)] as const)) : <Empty>No assets yet.</Empty>}
          </Section>
        </div>
      </div>
    </>
  )
}

function Assets({ ventureId, recordId }: Props) {
  const { assets } = useScoped(ventureId)
  const openEditor = useEditor()
  const navigate = useNavigate()
  const [view, setView] = useState<'table' | 'gallery'>('table')
  const base = `/v/${ventureId}/apps/clearance/assets`
  if (recordId) {
    const asset = assets.find((a) => a.id === recordId)
    return asset ? <AssetDetail asset={asset} /> : <Empty action={<Link className="underline" to={base}>All assets</Link>}>That asset no longer exists.</Empty>
  }
  return (
    <Section title="Asset library" actions={<><Segmented label="Asset view" value={view} onChange={setView} options={[['table', 'Table'], ['gallery', 'Gallery']]} /><Add onClick={() => openEditor({ collection: 'assets', defaults: { ventureId } })}>Asset</Add></>}>
      {view === 'table' || !assets.length ? (
        <DataTable
          rows={assets}
          text={(a) => `${a.name} ${a.creator} ${a.description} ${a.reference} ${a.notes}`}
          onOpen={(a) => navigate(`${base}/${a.id}`)}
          empty="No assets registered. Add the photography, type, writing, code and other material this business relies on."
          filters={[
            { label: 'Category', options: ASSET_CATEGORIES, value: (a) => a.category },
            { label: 'Ownership', options: CLASSIFICATIONS, value: (a) => a.classification },
            { label: 'Status', options: DOC_STATUSES, value: (a) => a.docStatus },
          ]}
          columns={[
            { label: 'Asset', cell: (a) => a.name },
            { label: 'Category', cell: (a) => labelOf(ASSET_CATEGORIES, a.category) },
            { label: 'Ownership', cell: (a) => labelOf(CLASSIFICATIONS, a.classification) },
            { label: 'Documentation', cell: (a) => labelOf(DOC_STATUSES, a.docStatus) },
          ]}
        />
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {assets.map((a) => (
            <li key={a.id}>
              <Link to={`${base}/${a.id}`} className="card block overflow-hidden hover:border-brass">
                {a.thumbnail ? <img src={a.thumbnail} alt="" className="h-32 w-full object-cover" /> : <span className="eyebrow flex h-32 items-center justify-center bg-mist/50">{labelOf(ASSET_CATEGORIES, a.category)}</span>}
                <span className="block p-3"><span className="block break-words">{a.name}</span><span className="text-xs text-muted">{labelOf(DOC_STATUSES, a.docStatus)}</span></span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Section>
  )
}

function AssetDetail({ asset }: { asset: Asset }) {
  const { data, licenses, permissions, clearances } = useScoped(asset.ventureId)
  const openEditor = useEditor()
  const { ventureId } = asset
  const base = `/v/${ventureId}/apps/clearance`
  const linkedLicenses = licenses.filter((l) => l.assetIds.includes(asset.id))
  const linkedPermissions = permissions.filter((p) => p.assetIds.includes(asset.id))
  const items = data.clearanceItems.filter((i) => i.assetId === asset.id)
  const names = (ids: string[], list: { id: string; name?: string; title?: string }[]) => ids.map((id) => list.find((r) => r.id === id)).map((r) => r?.name ?? r?.title).filter(Boolean).join(', ')
  const related = (collection: 'licenses' | 'permissions', records: { id: string; title: string; expires: string }[], empty: string) =>
    records.length ? (
      <ul className="rows">{records.map((r) => <li key={r.id} className="flex justify-between gap-3 py-2"><button type="button" className="text-left hover:underline" onClick={() => openEditor({ collection, id: r.id })}>{r.title}</button><Expiry day={r.expires} /></li>)}</ul>
    ) : <Empty>{empty}</Empty>

  return (
    <>
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <h2 className="mr-auto text-2xl break-words">{asset.name}</h2>
        <ReminderButton ventureId={ventureId} appId="clearance" recordRef={`assets:${asset.id}`} title={`Complete documentation: ${asset.name}`} />
        <Button onClick={() => openEditor({ collection: 'assets', id: asset.id })}><Pencil size={13} /> Edit asset</Button>
      </div>
      {asset.thumbnail && <img src={asset.thumbnail} alt={asset.name} className="mb-4 max-h-64 rounded-sm border border-mist" />}
      <Facts items={[
        ['Category', labelOf(ASSET_CATEGORIES, asset.category)], ['Ownership or licensing', labelOf(CLASSIFICATIONS, asset.classification)],
        ['Documentation', labelOf(DOC_STATUSES, asset.docStatus)], ['Flags', assetGaps(data, asset, today()).join('\n') || 'None from current records'],
        ['Creator or rights holder', asset.creator], ['Acquired', formatDay(asset.acquired)], ['Source', asset.sourceUrl && <a className="underline" href={asset.sourceUrl} target="_blank" rel="noreferrer">{asset.sourceUrl}</a>],
        ['Description', asset.description], ['Document reference', asset.reference],
        ['Projects', names(asset.projectIds, data.projects)], ['Products', names(asset.productIds, data.product)], ['Campaigns', names(asset.campaignIds, data.campaigns)],
        ['Supporting documents', names(asset.docIds, data.docs)], ['Notes', asset.notes],
      ]} />
      <Section title="Licenses and agreements" actions={<Button onClick={() => openEditor({ collection: 'licenses', defaults: { ventureId, assetIds: [asset.id] } })}>Add license</Button>}>{related('licenses', linkedLicenses, 'No agreement is linked to this asset.')}</Section>
      <Section title="Releases and permissions" actions={<Button onClick={() => openEditor({ collection: 'permissions', defaults: { ventureId, assetIds: [asset.id] } })}>Add permission</Button>}>{related('permissions', linkedPermissions, 'No release or permission is linked.')}</Section>
      <Section title="Used in checklists">
        {items.length ? <ul className="rows">{items.map((i) => <li key={i.id} className="py-2"><Link className="hover:underline" to={`${base}/projects/${i.clearanceId}`}>{clearances.find((c) => c.id === i.clearanceId)?.name ?? 'Checklist'}</Link><span className="ml-2 text-xs text-muted">{labelOf(DOC_STATUSES, i.status)}</span></li>)}</ul> : <Empty>Not on any project checklist.</Empty>}
      </Section>
      <Section title="Reminders"><ReminderList ventureId={ventureId} appId="clearance" recordRefs={[`assets:${asset.id}`, ...linkedLicenses.map((l) => `licenses:${l.id}`), ...linkedPermissions.map((p) => `permissions:${p.id}`)]} /></Section>
    </>
  )
}

function Licenses({ ventureId }: Props) {
  const { assets, licenses } = useScoped(ventureId)
  const openEditor = useEditor()
  const store = useStore()
  return (
    <Section title="Licenses and rights" actions={<Add onClick={() => openEditor({ collection: 'licenses', defaults: { ventureId } })}>License</Add>}>
      <DataTable
        rows={licenses}
        text={(l) => `${l.title} ${l.licensor} ${l.licensee} ${l.licenseType} ${l.permittedUses} ${l.restrictions} ${l.territory}`}
        onOpen={(l) => openEditor({ collection: 'licenses', id: l.id })}
        empty="No agreements recorded. Record what each license or agreement permits, restricts and when it ends."
        filters={[{ label: 'Review status', options: DOC_STATUSES, value: (l) => l.reviewStatus }]}
        columns={[
          { label: 'Agreement', cell: (l) => l.title },
          { label: 'Licensor', cell: (l) => l.licensor || '—' },
          { label: 'Commercial use', cell: (l) => labelOf(ANSWERS, l.commercial) },
          { label: 'Assets', cell: (l) => l.assetIds.map((id) => assets.find((a) => a.id === id)?.name).filter(Boolean).join(', ') || '—' },
          { label: 'Expires', cell: (l) => <Expiry day={l.expires} /> },
          { label: 'Review', cell: (l) => <Select label={`Review status of ${l.title}`} value={l.reviewStatus} options={DOC_STATUSES} onChange={(v) => void store.update('licenses', l.id, { reviewStatus: v as typeof l.reviewStatus })} /> },
          {
            label: 'Actions',
            cell: (l) => (
              <span className="flex flex-wrap gap-1">
                <ReminderButton ventureId={ventureId} appId="clearance" recordRef={`licenses:${l.id}`} title={`Review license: ${l.title}`} dueDate={l.renewal || l.expires} label="Remind" />
                {l.financeId ? <span className="text-xs text-muted">Cost in Finance</span> : l.cost > 0 && <Button variant="quiet" onClick={() => void store.recordInFinance('licenses', l.id)}>Record cost in Finance</Button>}
              </span>
            ),
          },
        ]}
      />
      <p className="mt-2 text-xs text-muted">These are your notes about each agreement. A recorded agreement does not mean every intended use is authorized.</p>
    </Section>
  )
}

function Permissions({ ventureId }: Props) {
  const { assets, permissions } = useScoped(ventureId)
  const openEditor = useEditor()
  const store = useStore()
  return (
    <Section title="Releases and permissions" actions={<Add onClick={() => openEditor({ collection: 'permissions', defaults: { ventureId } })}>Permission</Add>}>
      <p className="mb-3 text-xs text-muted">Record references and non-sensitive details only. Keep signed agreements and personal information somewhere secure.</p>
      <DataTable
        rows={permissions}
        text={(p) => `${p.title} ${p.party} ${p.reference} ${p.notes}`}
        onOpen={(p) => openEditor({ collection: 'permissions', id: p.id })}
        empty="No releases or permissions recorded."
        filters={[{ label: 'Type', options: PERMISSION_TYPES, value: (p) => p.type }, { label: 'Status', options: DOC_STATUSES, value: (p) => p.status }]}
        columns={[
          { label: 'Title', cell: (p) => p.title },
          { label: 'Type', cell: (p) => labelOf(PERMISSION_TYPES, p.type) },
          { label: 'Assets', cell: (p) => p.assetIds.map((id) => assets.find((a) => a.id === id)?.name).filter(Boolean).join(', ') || '—' },
          { label: 'Expires', cell: (p) => <Expiry day={p.expires} /> },
          { label: 'Status', cell: (p) => <Select label={`Status of ${p.title}`} value={p.status} options={DOC_STATUSES} onChange={(v) => void store.update('permissions', p.id, { status: v as typeof p.status })} /> },
          { label: 'Actions', cell: (p) => <ReminderButton ventureId={ventureId} appId="clearance" recordRef={`permissions:${p.id}`} title={`Follow up: ${p.title}`} dueDate={p.expires} label="Remind" /> },
        ]}
      />
    </Section>
  )
}

function ProjectClearance({ ventureId, recordId }: Props) {
  const { data, assets, permissions, clearances } = useScoped(ventureId)
  const openEditor = useEditor()
  const store = useStore()
  const navigate = useNavigate()
  const base = `/v/${ventureId}/apps/clearance/projects`
  const itemsOf = (id: string) => data.clearanceItems.filter((i) => i.clearanceId === id)
  const targetName = (type: keyof typeof TARGETS, id: string) => targetOptions(data, ventureId, type).find(([key]) => key === id)?.[1]
  const summary = (id: string) => {
    const items = itemsOf(id)
    return items.length ? `${items.filter((i) => i.status === 'recorded').length} of ${items.length} items have documentation recorded` : 'No items yet'
  }

  if (!recordId)
    return (
      <Section title="Project clearance" actions={<Add onClick={() => openEditor({ collection: 'clearances', defaults: { ventureId }, onSaved: (c) => navigate(`${base}/${c.id}`) })}>Checklist</Add>}>
        {!clearances.length ? (
          <Empty>Create a checklist for a project, product or campaign to track the documentation behind everything it uses. Products come from Product & Development (type “Product”); campaigns from Marketing & Growth.</Empty>
        ) : (
          <ul className="grid gap-3 md:grid-cols-2">
            {clearances.map((c) => (
              <li key={c.id}>
                <Link to={`${base}/${c.id}`} className="card block p-4 hover:border-brass">
                  <span className="eyebrow">{labelOf(TARGET_TYPES, c.targetType)}: {targetName(c.targetType, c.targetId) ?? 'not linked'}</span>
                  <span className="block font-serif text-lg break-words">{c.name}</span>
                  <span className="text-xs text-muted">{summary(c.id)}{c.reviewBy && ` · Review by ${formatDay(c.reviewBy)}`}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Section>
    )

  const list = clearances.find((c) => c.id === recordId)
  if (!list) return <Empty action={<Link className="underline" to={base}>All checklists</Link>}>That checklist no longer exists.</Empty>
  const items = itemsOf(list.id)
  const field = { project: 'projectIds', product: 'productIds', campaign: 'campaignIds' }[list.targetType] as 'projectIds' | 'productIds' | 'campaignIds'
  const releaseAssets = list.targetType === 'project' ? permissions.filter((p) => p.projectIds.includes(list.targetId)).flatMap((p) => p.assetIds) : []
  const missing = list.targetId ? assets.filter((a) => (a[field].includes(list.targetId) || releaseAssets.includes(a.id)) && !items.some((i) => i.assetId === a.id)) : []

  return (
    <Section
      title={list.name}
      actions={
        <>
          <ReminderButton ventureId={ventureId} appId="clearance" recordRef={`clearances:${list.id}`} title={`Review clearance: ${list.name}`} dueDate={list.reviewBy} />
          <Button onClick={() => openEditor({ collection: 'clearances', id: list.id })}><Pencil size={13} /> Edit checklist</Button>
          <Add onClick={() => openEditor({ collection: 'clearanceItems', defaults: { ventureId, clearanceId: list.id } })}>Item</Add>
        </>
      }
    >
      <p className="mb-3 text-muted">
        {labelOf(TARGET_TYPES, list.targetType)}: {targetName(list.targetType, list.targetId) ?? 'not linked'} · {summary(list.id)}. This tracks records; it does not mean the work is legally cleared.
      </p>
      {missing.length > 0 && (
        <p className="card mb-3 flex flex-wrap items-center justify-between gap-2 p-3">
          {missing.length} linked {missing.length === 1 ? 'asset is' : 'assets are'} not on this checklist.
          <Button onClick={() => missing.forEach((a) => void store.create('clearanceItems', { ventureId, clearanceId: list.id, assetId: a.id, name: a.name, status: a.docStatus }))}>Add linked assets</Button>
        </p>
      )}
      <DataTable
        rows={items}
        text={(i) => `${i.name} ${i.notes}`}
        onOpen={(i) => openEditor({ collection: 'clearanceItems', id: i.id })}
        empty="No items yet. Add each thing that needs documentation, such as cover photography or licensed type."
        columns={[
          { label: 'Item', cell: (i) => i.name },
          { label: 'Asset', cell: (i) => { const a = assets.find((x) => x.id === i.assetId); return a ? <Link className="underline" to={`/v/${ventureId}/apps/clearance/assets/${a.id}`}>{a.name}</Link> : 'None linked' } },
          { label: 'Asset record', cell: (i) => { const a = assets.find((x) => x.id === i.assetId); return a ? assetGaps(data, a, today()).join(' · ') || labelOf(DOC_STATUSES, a.docStatus) : '—' } },
          { label: 'Checklist status', cell: (i) => <Select label={`Status of ${i.name}`} value={i.status} options={DOC_STATUSES} onChange={(v) => void store.update('clearanceItems', i.id, { status: v as typeof i.status })} /> },
        ]}
      />
      <h3 className="mt-8 mb-2 text-lg">Reminders</h3>
      <ReminderList ventureId={ventureId} appId="clearance" recordRefs={[`clearances:${list.id}`]} />
    </Section>
  )
}

function Reminders({ ventureId }: Props) {
  return (
    <>
      <Section title="Expirations and renewals"><ExpiryList ventureId={ventureId} items={useExpirations(ventureId)} empty="Dates you record on licenses and permissions appear here and in the calendar." /></Section>
      <Section title="Reminder tasks" actions={<ReminderButton ventureId={ventureId} appId="clearance" recordRef="" title="" label="New reminder" />}>
        <ReminderList ventureId={ventureId} appId="clearance" />
      </Section>
    </>
  )
}

export function Clearance(props: Props) {
  const Body = { assets: Assets, licenses: Licenses, permissions: Permissions, projects: ProjectClearance, reminders: Reminders }[props.tab] ?? Overview
  return <Body {...props} />
}
