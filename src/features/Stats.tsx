import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../db/db'
import { useApp, useT } from '../core/i18n'
import { today, addDays, toMin, fromMin, shortDate, dow } from '../core/time'
import { isClassDay } from '../core/rules'
import { onTime } from './Discipline'
import { skillScore } from './Gis'
import { SKILLS } from '../data/gis'
import { ALL_TASKS } from './WebProject'
import { LEVELS } from '../data/decoding'
import { Card, Label, Screen } from '../ui/kit'

const INK = '#e7e9e3', MUTE = '#8d978e', GRID = '#273028', GOLD = '#c9a54a', GOOD = '#6f8c55', BAD = '#c0533f'

interface Bar { key: string; label: string; v: number | null; tip: string; color?: string }

/** Barres verticales simples ; touche une barre pour lire sa valeur. */
function Bars({ data, max, min = 0, unit, refLine, refLabel, fmt }: { data: Bar[]; max: number; min?: number; unit?: string; refLine?: number; refLabel?: string; fmt?: (v: number) => string }) {
  const [sel, setSel] = useState<string | null>(null)
  const w = 320, h = 140, pl = 34, pb = 18, pt = 8
  const bw = (w - pl) / data.length
  const y = (v: number) => pt + (h - pt - pb) * (1 - (v - min) / (max - min))
  const ticks = [min, (min + max) / 2, max]
  const s = data.find((d) => d.key === sel)
  const f = fmt ?? ((v: number) => `${Math.round(v)}${unit ?? ''}`)
  return (
    <div>
      <div className="text-sm min-h-5 text-ink">{s ? s.tip : <span className="text-mute">{' '}</span>}</div>
      <svg viewBox={`0 0 ${w} ${h}`} className="w-full" role="img">
        {ticks.map((t) => <g key={t}><line x1={pl} x2={w} y1={y(t)} y2={y(t)} stroke={GRID} strokeWidth={1} /><text x={pl - 4} y={y(t) + 3} textAnchor="end" fontSize={9} fill={MUTE}>{f(t)}</text></g>)}
        {refLine !== undefined && <g><line x1={pl} x2={w} y1={y(refLine)} y2={y(refLine)} stroke={INK} strokeDasharray="3 3" strokeWidth={1} /><text x={w - 2} y={y(refLine) - 3} textAnchor="end" fontSize={9} fill={INK}>{refLabel}</text></g>}
        {data.map((d, i) => {
          const x = pl + i * bw
          const active = sel === d.key
          return (
            <g key={d.key} onClick={() => setSel(active ? null : d.key)}>
              <rect x={x} y={pt} width={bw} height={h - pt - pb} fill="transparent" />
              {d.v !== null && <rect x={x + bw * 0.18} y={y(Math.max(min, d.v))} width={bw * 0.64} height={Math.max(1, y(min) - y(Math.max(min, d.v)))} rx={Math.min(4, bw * 0.2)} fill={d.color ?? GOLD} opacity={sel && !active ? 0.45 : 1}><title>{d.tip}</title></rect>}
              {(i % Math.ceil(data.length / 7) === 0) && <text x={x + bw / 2} y={h - 5} textAnchor="middle" fontSize={9} fill={MUTE}>{d.label}</text>}
            </g>
          )
        })}
      </svg>
    </div>
  )
}

const Tile = ({ label, value, sub }: { label: string; value: string; sub?: string }) => (
  <div className="rounded-xl bg-surface border border-line p-3">
    <div className="text-[11px] uppercase tracking-[0.15em] text-mute">{label}</div>
    <div className="text-2xl font-semibold tnum mt-0.5">{value}</div>
    {sub && <div className="text-xs text-mute">{sub}</div>}
  </div>
)

export function Stats() {
  const tr = useT()
  const { lang, settings, subjects } = useApp()
  const [span, setSpan] = useState(14)
  const [table, setTable] = useState(false)
  const d = today()
  const from = addDays(d, -(span - 1))
  const data = useLiveQuery(async () => {
    const [days, attempts, lessons, reviews, schedule, skills, tasks, decoding] = await Promise.all([
      db.days.where('date').between(from, d, true, true).toArray(),
      db.attempts.where('date').between(from, d, true, true).toArray(),
      db.lessons.toArray(),
      db.reviews.toArray(),
      db.schedule.where('date').between(from, d, true, true).toArray(),
      db.skills.toArray(), db.tasks.toArray(), db.decoding.toArray(),
    ])
    const allDays = await db.days.toArray()
    return { days, attempts, lessons, reviews, schedule, skills, tasks, decoding, allDays }
  }, [from, d])
  if (!data) return null
  const { days, attempts, lessons, reviews, schedule, skills, tasks, decoding, allDays } = data
  const dates = Array.from({ length: span }, (_, i) => addDays(from, i))
  const byDate = new Map(days.map((x) => [x.date, x]))
  const lbl = (x: string) => shortDate(x, lang).split(' ')[0]

  // Coucher
  const bedDays = days.filter((x) => x.bedAt)
  const bedOk = bedDays.filter((x) => onTime(x, settings.bedtime)).length
  const limit = toMin(settings.bedtime)
  const bedMin = (s: string) => { const m = toMin(s); return m < toMin('12:00') ? m + 1440 : m } // après minuit
  const bedBars: Bar[] = dates.map((x) => {
    const b = byDate.get(x)?.bedAt
    const ok = b ? onTime(byDate.get(x)!, settings.bedtime) : false
    return { key: x, label: lbl(x), v: b ? bedMin(b) : null, color: ok ? GOOD : BAD, tip: b ? `${shortDate(x, lang)} · ${b} ${ok ? '✓ ' + tr('à l’heure', 'вовремя') : '✗ ' + tr('en retard', 'поздно')}` : `${shortDate(x, lang)} · ${tr('non noté', 'нет данных')}` }
  })
  // Lecture
  const readDays = dates.filter((x) => byDate.get(x)?.reading).length
  const readSet = new Set(allDays.filter((x) => x.reading).map((x) => x.date))
  let best = 0, cur = 0
  ;[...readSet].sort().forEach((x, i, arr) => { cur = i && addDays(arr[i - 1], 1) === x ? cur + 1 : 1; best = Math.max(best, cur) })
  // Quiz
  const qByDay = dates.map((x) => { const a = attempts.filter((t) => t.date === x); const tot = a.reduce((s, t) => s + t.total, 0); return { x, pct: tot ? (a.reduce((s, t) => s + t.correct, 0) / tot) * 100 : null, n: a.length } })
  const qTot = attempts.reduce((s, t) => s + t.total, 0)
  const qAvg = qTot ? Math.round((attempts.reduce((s, t) => s + t.correct, 0) / qTot) * 100) : null
  // Régularité : jours de cours avec journal saisi
  const classDates = dates.filter((x) => isClassDay(x) && schedule.some((e) => e.date === x))
  const journalDates = new Set(lessons.map((l) => l.date))
  const regular = classDates.length ? Math.round((classDates.filter((x) => journalDates.has(x)).length / classDates.length) * 100) : null
  // Matières
  const subjStats = subjects.map((s) => {
    const ls = lessons.filter((l) => l.subjectId === s.id)
    const ids = new Set(ls.map((l) => l.id))
    const rv = reviews.filter((r) => ids.has(r.lessonId) && r.done)
    return { s, n: ls.length, ok: rv.length ? Math.round((rv.filter((r) => r.result === 'ok').length / rv.length) * 100) : null }
  }).filter((x) => x.n > 0).sort((a, b) => b.n - a.n)
  const maxN = Math.max(1, ...subjStats.map((x) => x.n))
  // Modules
  const decPct = Math.round((decoding.filter((x) => x.passed).length / LEVELS.length) * 100)
  const gisPct = skillScore(skills, SKILLS)
  const webPct = Math.round((tasks.filter((t) => t.done).length / ALL_TASKS.length) * 100)

  return (
    <Screen sub={tr('Module 9', 'Модуль 9')} title={tr('Statistiques', 'Статистика')}>
      <div className="grid grid-cols-2 gap-2">
        {[14, 30].map((n) => <button key={n} onClick={() => setSpan(n)} className={`rounded-xl border min-h-11 ${span === n ? 'border-gold bg-gold/10 text-gold' : 'border-line text-mute'}`}>{n} {tr('jours', 'дней')}</button>)}
      </div>
      <div className="grid grid-cols-2 gap-2">
        <Tile label={tr('Coucher à l’heure', 'Отбой вовремя')} value={bedDays.length ? `${Math.round((bedOk / bedDays.length) * 100)} %` : '—'} sub={`${bedOk}/${bedDays.length} ${tr('soirs notés', 'вечеров')}`} />
        <Tile label={tr('Lecture', 'Чтение')} value={`${Math.round((readDays / span) * 100)} %`} sub={`${tr('record', 'рекорд')} ${best} ${tr('j', 'дн.')}`} />
        <Tile label={tr('Quiz', 'Тесты')} value={qAvg !== null ? `${qAvg} %` : '—'} sub={`${attempts.length} ${tr('séries', 'серий')}`} />
        <Tile label={tr('Régularité journal', 'Регулярность журнала')} value={regular !== null ? `${regular} %` : '—'} sub={tr('jours de cours notés', 'учебных дней с записью')} />
      </div>

      <Card>
        <Label>{tr('Heure de coucher', 'Время отбоя')}</Label>
        <Bars data={bedBars} min={limit - 90} max={limit + 60} refLine={limit} refLabel={settings.bedtime} fmt={(v) => fromMin(Math.round(v) % 1440)} />
        <p className="text-xs text-mute">{tr('Vert : à l’heure · rouge : après la limite. Touche une barre.', 'Зелёный — вовремя, красный — позже. Нажми на столбец.')}</p>
      </Card>

      <Card>
        <Label>{tr('Score aux quiz', 'Результаты тестов')}</Label>
        <Bars data={qByDay.map(({ x, pct, n }) => ({ key: x, label: lbl(x), v: pct, tip: pct !== null ? `${shortDate(x, lang)} · ${Math.round(pct)} % (${n})` : `${shortDate(x, lang)} · —` }))} max={100} unit="%" />
      </Card>

      <Card>
        <Label>{tr('Progression par matière', 'Прогресс по предметам')}</Label>
        {!subjStats.length && <p className="text-sm text-mute">{tr('Aucune fiche pour l’instant.', 'Пока нет карточек.')}</p>}
        {subjStats.map(({ s, n, ok }) => (
          <div key={s.id} className="py-1.5">
            <div className="flex justify-between text-sm"><span className="truncate">{lang === 'ru' ? s.ru : s.fr}</span><span className="text-mute tnum shrink-0 ml-2">{n} {tr('fiches', 'карт.')}{ok !== null ? ` · ${ok} % ${tr('sues', 'знал')}` : ''}</span></div>
            <div className="h-2 rounded bg-line mt-1 overflow-hidden"><div className="h-full rounded" style={{ width: `${(n / maxN) * 100}%`, background: GOLD }} /></div>
          </div>
        ))}
      </Card>

      <Card>
        <Label>{tr('Modules', 'Модули')}</Label>
        {([[tr('Déchiffrement', 'Дешифрирование'), decPct], [tr('SIG · stage', 'ГИС · практика'), gisPct], [tr('Projet Web / IA', 'Проект Web / ИИ'), webPct]] as const).map(([name, p]) => (
          <div key={name} className="py-1.5">
            <div className="flex justify-between text-sm"><span>{name}</span><span className="tnum">{p} %</span></div>
            <div className="h-2 rounded bg-line mt-1 overflow-hidden"><div className="h-full rounded" style={{ width: `${p}%`, background: GOLD }} /></div>
          </div>
        ))}
      </Card>

      <button className="text-sm text-gold" onClick={() => setTable(!table)}>{table ? tr('Masquer le tableau', 'Скрыть таблицу') : tr('Voir le tableau des jours', 'Показать таблицу по дням')}</button>
      {table && (
        <Card className="overflow-x-auto">
          <table className="w-full text-sm tnum">
            <thead className="text-mute text-left"><tr><th className="py-1">{tr('Jour', 'День')}</th><th>{tr('Coucher', 'Отбой')}</th><th>{tr('Lect.', 'Чт.')}</th><th>Quiz</th><th>{tr('Disc.', 'Дисц.')}</th></tr></thead>
            <tbody>
              {[...dates].reverse().map((x) => { const l = byDate.get(x); const q = qByDay.find((y) => y.x === x)
                return <tr key={x} className={`border-t border-line ${dow(x) === 6 ? 'text-mute' : ''}`}><td className="py-1.5">{shortDate(x, lang)}</td><td>{l?.bedAt ?? '—'}</td><td>{l?.reading ? '✓' : '—'}</td><td>{q?.pct != null ? `${Math.round(q.pct)} %` : '—'}</td><td>{l?.discipline ? `${l.discipline.word + l.discipline.calm}/4` : '—'}</td></tr> })}
            </tbody>
          </table>
        </Card>
      )}
    </Screen>
  )
}
