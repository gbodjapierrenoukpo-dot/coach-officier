import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, type Skill } from '../db/db'
import { useApp, useT } from '../core/i18n'
import { today, daysBetween, addDays, shortDate } from '../core/time'
import { SKILLS, SOFTS, type SkillDef } from '../data/gis'
import { Btn, Card, Label, Screen, inputCls } from '../ui/kit'

export const skillScore = (st: Skill[], defs: SkillDef[]) => {
  if (!defs.length) return 0
  const m = new Map(st.map((x) => [x.id, x.state]))
  return Math.round((defs.reduce((a, d) => a + (m.get(d.id) ?? 0), 0) / (defs.length * 2)) * 100)
}

export function GisHome() {
  const tr = useT()
  const { lang, settings } = useApp()
  const [soft, setSoft] = useState<SkillDef['soft']>('qgis')
  const [open, setOpen] = useState<string | null>(null)
  const st = useLiveQuery(() => db.skills.toArray(), []) ?? []
  const map = new Map(st.map((x) => [x.id, x]))
  const total = skillScore(st, SKILLS)
  const target = settings.internshipDate ?? addDays(today(), 365)
  const daysLeft = Math.max(0, daysBetween(today(), target))
  const remaining = SKILLS.filter((d) => (map.get(d.id)?.state ?? 0) < 2).length
  const perMonth = daysLeft ? Math.ceil(remaining / Math.max(1, daysLeft / 30)) : remaining
  const L = (t: [string, string]) => (lang === 'ru' ? t[1] : t[0])
  const set = (id: string, state: 0 | 1 | 2) => db.skills.put({ ...(map.get(id) ?? { id }), id, state, at: Date.now() })

  return (
    <Screen sub={tr('Module 6', 'Модуль 6')} title={tr('SIG · maîtrise', 'ГИС · навыки')}>
      <Card>
        <div className="flex justify-between items-end">
          <div><Label>{tr('Prêt pour le stage', 'Готовность к практике')}</Label><div className="text-4xl font-semibold text-gold tnum">{total} %</div></div>
          <div className="text-right text-sm text-mute">{tr('Stage', 'Практика')} : {shortDate(target, lang)}<br />J−{daysLeft}</div>
        </div>
        <div className="h-2 rounded bg-line overflow-hidden mt-3"><div className="h-full bg-gold" style={{ width: `${total}%` }} /></div>
        <p className="text-sm text-mute mt-2">{remaining ? tr(`Rythme nécessaire : ${perMonth} compétence(s) maîtrisée(s) par mois.`, `Нужный темп: ${perMonth} навык(а) в месяц.`) : tr('Toutes les compétences sont maîtrisées.', 'Все навыки освоены.')}</p>
        <label className="flex items-center gap-2 mt-3 text-sm text-mute">{tr('Date du stage', 'Дата практики')}
          <input type="date" className={`${inputCls} !min-h-10`} value={target} onChange={(e) => e.target.value && db.settings.update('s', { internshipDate: e.target.value })} /></label>
      </Card>
      <div className="grid grid-cols-3 gap-2">
        {SOFTS.map((x) => {
          const p = skillScore(st, SKILLS.filter((d) => d.soft === x.id))
          return <button key={x.id} onClick={() => setSoft(x.id)} className={`rounded-xl border p-3 text-left ${soft === x.id ? 'border-gold bg-gold/10' : 'border-line bg-surface'}`}><div className="text-sm">{x.name}</div><div className="text-lg font-semibold tnum">{p} %</div></button>
        })}
      </div>
      {SKILLS.filter((d) => d.soft === soft).map((d) => {
        const cur = map.get(d.id)?.state ?? 0
        return (
          <Card key={d.id}>
            <button className="w-full text-left flex gap-3 items-start" onClick={() => setOpen(open === d.id ? null : d.id)}>
              <span className={`size-6 rounded-full shrink-0 mt-0.5 border-2 ${cur === 2 ? 'bg-olive border-olive' : cur === 1 ? 'border-gold bg-gold/30' : 'border-line'}`} />
              <span className="min-w-0"><span className="block">{L(d.title)}</span><span className="block text-sm text-mute">{lang === 'ru' ? d.title[0] : d.title[1]}</span></span>
            </button>
            {open === d.id && (
              <div className="mt-3 space-y-3">
                <div className="rounded-xl bg-surface2 border border-line p-3 text-sm"><span className="text-gold">{tr('Exercice', 'Упражнение')} : </span>{L(d.ex)}</div>
                <div className="grid grid-cols-3 gap-2">
                  {([[0, 'Non vu', 'Не изучено'], [1, 'En cours', 'В процессе'], [2, 'Maîtrisé', 'Освоено']] as const).map(([v, fr, ru]) => (
                    <Btn key={v} v={cur === v ? 'primary' : 'secondary'} onClick={() => set(d.id, v)} className="!px-1 text-sm">{tr(fr, ru)}</Btn>
                  ))}
                </div>
              </div>
            )}
          </Card>
        )
      })}
      <p className="text-xs text-mute text-center">{tr('« Maîtrisé » = tu refais l’exercice seul, sans tutoriel, en moins de 20 min.', '«Освоено» — делаешь упражнение сам, без инструкции, менее чем за 20 минут.')}</p>
    </Screen>
  )
}
