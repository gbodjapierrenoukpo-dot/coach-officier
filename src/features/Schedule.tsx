import { useEffect, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, type ScheduleEntry, type Subject } from '../db/db'
import { useApp, useT, useSubject } from '../core/i18n'
import { addDays, mondayOf, today, dayName, shortDate, toMin } from '../core/time'
import { isSportDay } from '../core/rules'
import { go, back } from '../core/router'
import { Btn, Card, Label, Screen, Field, Dot, inputCls } from '../ui/kit'

// Créneaux types (« пары ») — un clic pour remplir l'heure.
const SLOTS = [['09:00', '10:30'], ['10:40', '12:10'], ['12:30', '14:00']]

export function WeekView({ q }: { q: URLSearchParams }) {
  const tr = useT()
  const sub = useSubject()
  const { lang, settings } = useApp()
  const mon = q.get('w') ?? mondayOf(today())
  const days = Array.from({ length: 7 }, (_, i) => addDays(mon, i))
  const entries = useLiveQuery(() => db.schedule.where('date').between(mon, addDays(mon, 6), true, true).toArray(), [mon]) ?? []

  const copyPrev = async () => {
    const prev = await db.schedule.where('date').between(addDays(mon, -7), addDays(mon, -1), true, true).toArray()
    if (!prev.length) return alert(tr('La semaine précédente est vide.', 'Прошлая неделя пуста.'))
    if (entries.length && !confirm(tr('Remplacer les cours de cette semaine ?', 'Заменить занятия этой недели?'))) return
    await db.transaction('rw', db.schedule, async () => {
      await db.schedule.bulkDelete(entries.map((e) => e.id!))
      await db.schedule.bulkAdd(prev.map(({ id: _id, ...e }) => ({ ...e, date: addDays(e.date, 7) })))
    })
  }

  return (
    <Screen sub={tr('Emploi du temps', 'Расписание')} title={`${shortDate(mon, lang)} – ${shortDate(addDays(mon, 6), lang)}`}>
      <div className="grid grid-cols-3 gap-2">
        <Btn onClick={() => go(`/plan?w=${addDays(mon, -7)}`)}>‹ {tr('Préc.', 'Пред.')}</Btn>
        <Btn onClick={() => go(`/plan?w=${mondayOf(today())}`)}>{tr('Cette sem.', 'Текущая')}</Btn>
        <Btn onClick={() => go(`/plan?w=${addDays(mon, 7)}`)}>{tr('Suiv.', 'След.')} ›</Btn>
      </div>
      {days.map((d, i) => {
        const list = entries.filter((e) => e.date === d).sort((a, b) => a.start.localeCompare(b.start))
        const isToday = d === today()
        return (
          <Card key={d} className={isToday ? 'border-gold/50' : ''}>
            <div className="flex justify-between items-baseline mb-2">
              <div className="font-semibold">{dayName(d, lang)} <span className="text-mute font-normal">{shortDate(d, lang)}</span></div>
              <div className="text-xs text-mute">{i < 6 && isSportDay(d, settings.sportAnchor) ? tr('Sport 19h', 'Спорт 19:00') : ''}</div>
            </div>
            {i === 6 ? (
              <p className="text-sm text-mute">{tr('14h–20h : Église · Famille — bloqué', '14:00–20:00: Церковь · Семья — занято')}</p>
            ) : (
              <>
                {list.map((e) => {
                  const s = sub(e.subjectId)
                  return (
                    <button key={e.id} onClick={() => go(`/plan/entry?id=${e.id}`)} className="flex items-center gap-3 w-full min-h-11 text-left">
                      <span className="tnum text-sm text-mute w-24">{e.start}–{e.end}</span>
                      <Dot color={s.color} />
                      <span className="truncate">{s.name}{e.room && <span className="text-mute text-sm"> · {e.room}</span>}</span>
                    </button>
                  )
                })}
                <button onClick={() => go(`/plan/entry?date=${d}`)} className="text-gold text-sm min-h-10">+ {tr('Ajouter un cours', 'Добавить занятие')}</button>
              </>
            )}
          </Card>
        )
      })}
      <Btn onClick={copyPrev}>{tr('Copier la semaine précédente', 'Скопировать прошлую неделю')}</Btn>
      <Btn v="ghost" onClick={() => go('/plan/subjects')}>{tr('Gérer les matières', 'Предметы')}</Btn>
    </Screen>
  )
}

export function EntryEdit({ q }: { q: URLSearchParams }) {
  const tr = useT()
  const { subjects, lang } = useApp()
  const id = q.get('id') ? Number(q.get('id')) : undefined
  const [e, setE] = useState<ScheduleEntry>({ date: q.get('date') ?? today(), start: SLOTS[0][0], end: SLOTS[0][1], subjectId: subjects[0]?.id ?? '' })
  useEffect(() => { if (id) db.schedule.get(id).then((x) => x && setE(x)) }, [id])
  const set = (p: Partial<ScheduleEntry>) => setE({ ...e, ...p })
  const valid = e.subjectId && toMin(e.end) > toMin(e.start)

  const save = async (again: boolean) => {
    await db.schedule.put(e)
    if (again) {
      const nextSlot = SLOTS.find(([s]) => toMin(s) >= toMin(e.end))
      setE({ date: e.date, subjectId: e.subjectId, start: nextSlot?.[0] ?? e.end, end: nextSlot?.[1] ?? e.end })
    } else back()
  }

  return (
    <Screen sub={`${dayName(e.date, lang)} ${shortDate(e.date, lang)}`} title={id ? tr('Modifier le cours', 'Изменить занятие') : tr('Nouveau cours', 'Новое занятие')}>
      <Card className="space-y-4">
        <div>
          <Label>{tr('Matière', 'Предмет')}</Label>
          <div className="grid gap-2">
            {subjects.map((s) => (
              <button key={s.id} onClick={() => set({ subjectId: s.id })}
                className={`flex items-center gap-3 rounded-xl border px-3 py-2 min-h-12 text-left min-w-0 ${e.subjectId === s.id ? 'border-gold bg-gold/10' : 'border-line'}`}>
                <Dot color={s.color} />
                <span className="min-w-0"><span className="block">{lang === 'ru' ? s.ru : s.fr}</span><span className="block text-mute text-xs truncate">{lang === 'ru' ? s.fr : s.ru}</span></span>
              </button>
            ))}
          </div>
        </div>
        <div>
          <Label>{tr('Créneau', 'Пара')}</Label>
          <div className="grid grid-cols-3 gap-2 mb-3">
            {SLOTS.map(([s, en], i) => (
              <button key={s} onClick={() => set({ start: s, end: en })} className={`rounded-xl border min-h-12 text-sm tnum ${e.start === s && e.end === en ? 'border-gold bg-gold/10' : 'border-line'}`}>
                {i + 1}<br />{s}–{en}
              </button>
            ))}
          </div>
          <div className="grid grid-cols-2 gap-2">
            <Field label={tr('Début', 'Начало')}><input type="time" className={inputCls} value={e.start} onChange={(x) => set({ start: x.target.value })} /></Field>
            <Field label={tr('Fin', 'Конец')}><input type="time" className={inputCls} value={e.end} onChange={(x) => set({ end: x.target.value })} /></Field>
          </div>
        </div>
        <Field label={tr('Date', 'Дата')}><input type="date" className={inputCls} value={e.date} onChange={(x) => set({ date: x.target.value })} /></Field>
        <Field label={tr('Salle (facultatif)', 'Аудитория (необязательно)')}><input className={inputCls} value={e.room ?? ''} onChange={(x) => set({ room: x.target.value })} /></Field>
      </Card>
      <Btn v="primary" big disabled={!valid} onClick={() => save(false)}>{tr('Enregistrer', 'Сохранить')}</Btn>
      {!id && <Btn disabled={!valid} onClick={() => save(true)}>{tr('Enregistrer et ajouter le suivant', 'Сохранить и добавить ещё')}</Btn>}
      {id && <Btn v="danger" onClick={async () => { await db.schedule.delete(id); back() }}>{tr('Supprimer', 'Удалить')}</Btn>}
      <Btn v="ghost" onClick={back}>{tr('Annuler', 'Отмена')}</Btn>
    </Screen>
  )
}

export function SubjectsEdit() {
  const tr = useT()
  const { subjects } = useApp()
  const upd = (s: Subject, p: Partial<Subject>) => db.subjects.put({ ...s, ...p })
  return (
    <Screen sub={tr('Planning', 'Расписание')} title={tr('Matières', 'Предметы')}>
      {subjects.map((s) => (
        <Card key={s.id} className="space-y-2">
          <div className="flex gap-2 items-center">
            <input type="color" value={s.color} onChange={(e) => upd(s, { color: e.target.value })} className="size-12 rounded-lg bg-transparent shrink-0" />
            <input className={inputCls} value={s.ru} onChange={(e) => upd(s, { ru: e.target.value })} aria-label="RU" />
          </div>
          <input className={inputCls} value={s.fr} onChange={(e) => upd(s, { fr: e.target.value })} aria-label="FR" />
        </Card>
      ))}
      <Btn onClick={() => db.subjects.put({ id: crypto.randomUUID().slice(0, 8), ru: 'Новый предмет', fr: 'Nouvelle matière', color: '#888888' })}>+ {tr('Ajouter une matière', 'Добавить предмет')}</Btn>
      <Btn v="ghost" onClick={back}>{tr('Retour', 'Назад')}</Btn>
    </Screen>
  )
}
