import { X } from 'lucide-react'
import { useEffect, useRef, useState, type ButtonHTMLAttributes, type ReactNode } from 'react'
import { Link } from 'react-router-dom'

const VARIANTS = {
  primary: 'bg-forest text-ivory border-forest hover:bg-ink',
  secondary: 'bg-paper text-ink border-mist hover:border-brass',
  quiet: 'border-transparent text-muted hover:text-ink hover:bg-mist/60',
  danger: 'bg-paper text-red-800 border-red-800/30 hover:bg-red-50',
}

export function Button({ variant = 'secondary', className = '', ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: keyof typeof VARIANTS }) {
  return (
    <button
      type="button"
      {...props}
      className={`inline-flex items-center justify-center gap-1.5 rounded-sm border px-3 py-1.5 text-[13px] font-medium whitespace-nowrap transition-colors disabled:opacity-50 ${VARIANTS[variant]} ${className}`}
    />
  )
}

/** A destructive action that asks once, in place. */
export function ConfirmButton({ label, confirmLabel, onConfirm }: { label: string; confirmLabel: string; onConfirm: () => void }) {
  const [armed, setArmed] = useState(false)
  return (
    <Button variant="danger" onClick={() => (armed ? onConfirm() : setArmed(true))} onBlur={() => setArmed(false)}>
      {armed ? confirmLabel : label}
    </Button>
  )
}

export function Modal({ title, onClose, children, wide }: { title: string; onClose: () => void; children: ReactNode; wide?: boolean }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const dialog = ref.current
    if (dialog && !dialog.open) dialog.showModal()
  }, [])
  return (
    <dialog
      ref={ref}
      onClose={onClose}
      aria-label={title}
      className={`w-[calc(100%-1.5rem)] max-h-[90dvh] overflow-y-auto rounded-sm border border-mist bg-ivory p-0 text-ink shadow-xl ${wide ? 'max-w-3xl' : 'max-w-xl'}`}
    >
      <div className="sticky top-0 z-10 flex items-center justify-between border-b border-mist bg-ivory px-5 py-3">
        <h2 className="text-xl">{title}</h2>
        <Button variant="quiet" aria-label="Close" onClick={onClose}><X size={16} /></Button>
      </div>
      <div className="p-5">{children}</div>
    </dialog>
  )
}

export function PageHeader({ title, lead, crumbs, actions }: { title: string; lead?: string; crumbs?: [string, string?][]; actions?: ReactNode }) {
  return (
    <header className="mb-8">
      {crumbs && (
        <nav aria-label="Breadcrumb" className="eyebrow mb-3 flex flex-wrap gap-x-2">
          {crumbs.map(([label, to], i) => (
            <span key={label} className="flex gap-x-2">
              {i > 0 && <span aria-hidden>/</span>}
              {to ? <Link className="hover:text-ink" to={to}>{label}</Link> : <span>{label}</span>}
            </span>
          ))}
        </nav>
      )}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-3xl sm:text-4xl break-words">{title}</h1>
          {lead && <p className="mt-2 max-w-2xl text-muted">{lead}</p>}
        </div>
        {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
      </div>
    </header>
  )
}

export function Section({ title, actions, children, className = '' }: { title: string; actions?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={`mb-10 min-w-0 ${className}`}>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-xl">{title}</h2>
        {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
      </div>
      {children}
    </section>
  )
}

export const Empty = ({ children, action }: { children: ReactNode; action?: ReactNode }) => (
  <div className="border-y border-mist py-6 text-muted">
    <p className="max-w-xl">{children}</p>
    {action && <div className="mt-3 flex flex-wrap gap-2">{action}</div>}
  </div>
)

export function Segmented<T extends string>({ label, value, options, onChange }: { label: string; value: T; options: [T, string][]; onChange: (value: T) => void }) {
  return (
    <div role="group" aria-label={label} className="inline-flex rounded-sm border border-mist bg-paper p-0.5">
      {options.map(([key, text]) => (
        <button
          key={key}
          type="button"
          aria-pressed={value === key}
          onClick={() => onChange(key)}
          className={`rounded-sm px-3 py-1 text-[13px] ${value === key ? 'bg-forest text-ivory' : 'text-muted hover:text-ink'}`}
        >
          {text}
        </button>
      ))}
    </div>
  )
}

export function Select({ label, value, options, onChange, className = '' }: { label: string; value: string; options: readonly (readonly [string, string])[]; onChange: (value: string) => void; className?: string }) {
  return (
    <select aria-label={label} className={`input !w-auto max-w-full !py-1 ${className}`} value={value} onChange={(e) => onChange(e.target.value)}>
      {options.map(([key, text]) => <option key={key} value={key}>{text}</option>)}
    </select>
  )
}
