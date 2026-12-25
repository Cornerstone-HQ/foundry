import { RECURRENCES, FINANCE_KINDS } from '../data/types'
import { useData } from './context'
import { activeVentures, financeSummary, formatDay, isLive, labelOf, money, ventureName } from './format'
import { Records } from './Records'
import { Section } from './ui'

export function Finance({ ventureId }: { ventureId?: string }) {
  const data = useData()
  const entries = data.finance
    .filter((e) => (ventureId === undefined ? isLive(data)(e) : e.ventureId === ventureId))
    .sort((a, b) => b.date.localeCompare(a.date))
  const total = financeSummary(entries)
  const figures: [string, number][] = [
    ['Revenue', total.revenue], ['Expenses', total.expense], ['Net', total.net],
    ['Recurring revenue / month', total.monthlyRevenue], ['Recurring costs / month', total.monthlyExpense],
  ]
  return (
    <>
      <Section title="Summary">
        <dl className="card grid grid-cols-2 gap-4 p-5 lg:grid-cols-5">
          {figures.map(([label, value]) => (
            <div key={label}><dt className="eyebrow">{label}</dt><dd className="mt-1 font-serif text-2xl break-words">{money(value)}</dd></div>
          ))}
        </dl>
        <p className="mt-2 text-xs text-muted">Calculated only from entries you record. Revenue, expenses and net cover one-time entries. Recurring entries are shown as a monthly rate, with annual amounts divided by 12. This is not accounting or tax software.</p>
      </Section>
      {ventureId === undefined && entries.length > 0 && (
        <Section title="By venture">
          <div className="card overflow-x-auto">
            <table className="w-full min-w-[520px] text-left">
              <thead className="eyebrow border-b border-mist"><tr>{['Venture', 'Net (one-time)', 'Recurring revenue', 'Recurring costs'].map((h) => <th key={h} className="px-3 py-2 font-medium">{h}</th>)}</tr></thead>
              <tbody className="divide-y divide-mist">
                {[...activeVentures(data).map((v) => v.id), ''].map((id) => {
                  const own = entries.filter((e) => e.ventureId === id)
                  if (!own.length) return null
                  const s = financeSummary(own)
                  return <tr key={id}><td className="px-3 py-2">{ventureName(data, id)}</td><td className="px-3 py-2">{money(s.net)}</td><td className="px-3 py-2">{money(s.monthlyRevenue)}/mo</td><td className="px-3 py-2">{money(s.monthlyExpense)}/mo</td></tr>
                })}
              </tbody>
            </table>
          </div>
        </Section>
      )}
      <Records
        title="Entries"
        collection="finance"
        addLabel="Add entry"
        items={entries}
        defaults={{ ventureId: ventureId ?? '' }}
        empty="No entries yet. Record revenue, expenses and software subscriptions to build a summary."
        render={(e) => (
          <span className="flex justify-between gap-3">
            <span className="min-w-0">
              <span className="block">{e.description}</span>
              <span className="text-xs text-muted">{[ventureId === undefined && ventureName(data, e.ventureId), labelOf(FINANCE_KINDS, e.kind), labelOf(RECURRENCES, e.recurrence), e.category, formatDay(e.date)].filter(Boolean).join(' · ')}</span>
            </span>
            <span className="shrink-0 tabular-nums">{e.kind === 'expense' ? '−' : ''}{money(e.amount)}</span>
          </span>
        )}
      />
      <p className="text-xs text-muted">Budgets and financial goals are planned. Banking connections and payments are not part of Foundry.</p>
    </>
  )
}
