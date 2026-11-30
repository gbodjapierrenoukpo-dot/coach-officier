import type { ButtonHTMLAttributes, ReactNode } from 'react'
import { useApp } from '../core/i18n'

type V = 'primary' | 'secondary' | 'ghost' | 'danger'
const VAR: Record<V, string> = {
  primary: 'bg-gold text-bg font-semibold active:bg-gold-dim',
  secondary: 'bg-surface2 text-ink border border-line active:bg-line',
  ghost: 'text-mute active:text-ink',
  danger: 'bg-alert/15 text-alert border border-alert/40',
}
export function Btn({ v = 'secondary', big, className = '', ...p }: ButtonHTMLAttributes<HTMLButtonElement> & { v?: V; big?: boolean }) {
  return <button {...p} className={`rounded-xl px-4 ${big ? 'min-h-16 text-lg' : 'min-h-12'} w-full transition-colors disabled:opacity-40 ${VAR[v]} ${className}`} />
}
export const Card = ({ children, className = '' }: { children: ReactNode; className?: string }) => (
  <section className={`rounded-2xl bg-surface border border-line p-4 ${className}`}>{children}</section>
)
export const Label = ({ children }: { children: ReactNode }) => (
  <div className="text-[11px] uppercase tracking-[0.18em] text-mute mb-2">{children}</div>
)
/** Terme technique toujours bilingue : langue courante en premier. */
export function Term({ fr, ru, block }: { fr: string; ru: string; block?: boolean }) {
  const { lang } = useApp()
  const [a, b] = lang === 'ru' ? [ru, fr] : [fr, ru]
  return block
    ? <span><span>{a}</span><span className="block text-sm text-mute">{b}</span></span>
    : <span>{a} <span className="text-mute">/ {b}</span></span>
}
export function Screen({ title, sub, children, right }: { title: string; sub?: string; children: ReactNode; right?: ReactNode }) {
  return (
    <div className="px-4 pb-28 safe-top max-w-lg mx-auto">
      <header className="flex items-end justify-between py-3">
        <div>
          {sub && <div className="text-[11px] uppercase tracking-[0.2em] text-gold">{sub}</div>}
          <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
        </div>
        {right}
      </header>
      <div className="space-y-3">{children}</div>
    </div>
  )
}
export const Field = ({ label, children }: { label: string; children: ReactNode }) => (
  <label className="block"><span className="block text-sm text-mute mb-1">{label}</span>{children}</label>
)
export const inputCls = 'w-full rounded-xl bg-surface2 border border-line px-3 min-h-12 text-ink placeholder:text-mute/60 focus:outline-none focus:border-gold'
export const Dot = ({ color }: { color: string }) => <span className="inline-block size-2.5 rounded-full shrink-0" style={{ background: color }} />
export function Check({ on, onClick, children }: { on: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button onClick={onClick} className="flex items-center gap-3 w-full min-h-12 text-left">
      <span className={`size-7 rounded-lg border-2 grid place-items-center shrink-0 ${on ? 'bg-gold border-gold text-bg' : 'border-line'}`}>{on && '✓'}</span>
      <span className={on ? 'text-mute line-through' : ''}>{children}</span>
    </button>
  )
}
