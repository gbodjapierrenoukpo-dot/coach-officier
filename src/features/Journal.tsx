import { useEffect, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, type Lesson, type Keyword } from '../db/db'
import { useApp, useT, useSubject } from '../core/i18n'
import { today, shortDate, dayName, daysBetween } from '../core/time'
import { saveLesson, deleteLesson, dueReviews, gradeReview, buildPrompts } from '../core/srs'
import { go, back } from '../core/router'
import { Btn, Card, Label, Screen, Dot, inputCls } from '../ui/kit'

export function JournalHome() {
  const tr = useT()
  const sub = useSubject()
  const { subjects, lang } = useApp()
  const [filter, setFilter] = useState<string | null>(null)
  const d = today()
  const lessons = useLiveQuery(() => db.lessons.orderBy('date').reverse().toArray(), []) ?? []
  const due = useLiveQuery(() => dueReviews(d), [d]) ?? []
  const shown = filter ? lessons.filter((l) => l.subjectId === filter) : lessons
  return (
    <Screen sub={tr('Journal de cours', 'Журнал занятий')} title={tr('Fiches', 'Карточки')}>
      <Btn v={due.length ? 'primary' : 'secondary'} big disabled={!due.length} onClick={() => go('/review')}>
        {due.length ? tr(`Réviser maintenant · ${due.length}`, `Повторить сейчас · ${due.length}`) : tr('Aucune révision due', 'Повторений нет')}
      </Btn>
      <Btn onClick={() => go(`/journal/new?date=${d}`)}>+ {tr("Saisir le journal d'aujourd'hui", 'Заполнить журнал за сегодня')}</Btn>
      <div className="flex gap-2 overflow-x-auto pb-1 -mx-4 px-4">
        <Chip on={!filter} onClick={() => setFilter(null)}>{tr('Toutes', 'Все')}</Chip>
        {subjects.map((s) => <Chip key={s.id} on={filter === s.id} onClick={() => setFilter(s.id)}><Dot color={s.color} /> {lang === 'ru' ? s.ru : s.fr}</Chip>)}
      </div>
      {!shown.length && <p className="text-mute text-center py-8">{tr('Aucune fiche. Chaque soir : titre + 1 à 3 mots-clés.', 'Карточек нет. Каждый вечер: тема + 1–3 ключевых слова.')}</p>}
      {shown.map((l) => {
        const s = sub(l.subjectId)
        return (
          <button key={l.id} onClick={() => go(`/journal/lesson?id=${l.id}`)} className="w-full text-left rounded-2xl bg-surface border border-line p-4">
            <div className="flex items-center gap-2 text-sm text-mute"><Dot color={s.color} /> {s.name} · {shortDate(l.date, lang)}</div>
            <div className="font-semibold mt-1">{l.title}</div>
            <div className="text-sm text-mute mt-1">{l.keywords.map((k) => k.term).join(' · ')}</div>
          </button>
        )
      })}
    </Screen>
  )
}

const Chip = ({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) => (
  <button onClick={onClick} className={`shrink-0 flex items-center gap-2 rounded-full border px-3 min-h-10 text-sm ${on ? 'border-gold text-gold' : 'border-line text-mute'}`}>{children}</button>
)

type Draft = { id?: number; subjectId: string; title: string; keywords: Keyword[] }
const blankKw = (): Keyword[] => [{ term: '' }, { term: '' }, { term: '' }]

export function JournalEntry({ q }: { q: URLSearchParams }) {
  const tr = useT()
  const { subjects, lang } = useApp()
  const date = q.get('date') ?? today()
  const [drafts, setDrafts] = useState<Draft[] | null>(null)
  const [adding, setAdding] = useState(false)

  useEffect(() => {
    (async () => {
      const [entries, existing] = await Promise.all([db.schedule.where('date').equals(date).toArray(), db.lessons.where('date').equals(date).toArray()])
      const ids = [...new Set([...entries.sort((a, b) => a.start.localeCompare(b.start)).map((e) => e.subjectId), ...existing.map((l) => l.subjectId)])]
      setDrafts(ids.map((sid) => {
        const l = existing.find((x) => x.subjectId === sid)
        return l ? { id: l.id, subjectId: sid, title: l.title, keywords: [...l.keywords, ...blankKw()].slice(0, 3) } : { subjectId: sid, title: '', keywords: blankKw() }
      }))
    })()
  }, [date])
  if (!drafts) return null

  const upd = (i: number, p: Partial<Draft>) => setDrafts(drafts.map((x, j) => (j === i ? { ...x, ...p } : x)))
  const ready = drafts.filter((x) => x.title.trim() && x.keywords.some((k) => k.term.trim()))
  const save = async () => {
    for (const x of ready) {
      const prev = x.id ? await db.lessons.get(x.id) : undefined
      await saveLesson({ id: x.id, date, subjectId: x.subjectId, title: x.title.trim(), keywords: x.keywords.filter((k) => k.term.trim()).map((k) => ({ term: k.term.trim(), def: k.def?.trim() || undefined })), createdAt: prev?.createdAt ?? Date.now() })
    }
    go('/today')
  }

  return (
    <Screen sub={`${dayName(date, lang)} ${shortDate(date, lang)}`} title={tr('Journal du soir', 'Вечерний журнал')}>
      <p className="text-sm text-mute">{tr('Par matière : le titre de la leçon et 1 à 3 mots-clés. La définition est facultative mais rend les quiz meilleurs.', 'По каждому предмету: тема занятия и 1–3 ключевых слова. Определение необязательно, но улучшает тесты.')}</p>
      {drafts.map((x, i) => <LessonCard key={x.subjectId} d={x} onChange={(p) => upd(i, p)} />)}
      {adding ? (
        <Card>
          <Label>{tr('Ajouter une matière', 'Добавить предмет')}</Label>
          <div className="grid gap-2">
            {subjects.filter((s) => !drafts.some((x) => x.subjectId === s.id)).map((s) => (
              <Btn key={s.id} onClick={() => { setDrafts([...drafts, { subjectId: s.id, title: '', keywords: blankKw() }]); setAdding(false) }}>
                <span className="flex items-center gap-2"><Dot color={s.color} /> {lang === 'ru' ? s.ru : s.fr}</span>
              </Btn>
            ))}
          </div>
        </Card>
      ) : (
        <Btn v="ghost" onClick={() => setAdding(true)}>+ {tr('Autre matière', 'Другой предмет')}</Btn>
      )}
      <Btn v="primary" big disabled={!ready.length} onClick={save}>{tr(`Enregistrer ${ready.length} fiche(s)`, `Сохранить карточки: ${ready.length}`)}</Btn>
      <p className="text-xs text-mute text-center">{tr('Révisions programmées automatiquement : J+1, J+3, J+7, J+21.', 'Повторения назначаются автоматически: +1, +3, +7, +21 день.')}</p>
    </Screen>
  )
}

function LessonCard({ d, onChange }: { d: Draft; onChange: (p: Partial<Draft>) => void }) {
  const tr = useT()
  const sub = useSubject()
  const s = sub(d.subjectId)
  const [openDef, setOpenDef] = useState<number | null>(null)
  const setKw = (i: number, p: Partial<Keyword>) => onChange({ keywords: d.keywords.map((k, j) => (j === i ? { ...k, ...p } : k)) })
  return (
    <Card className="space-y-2">
      <div className="flex items-center gap-2"><Dot color={s.color} /><span className="font-semibold">{s.name}</span><span className="text-sm text-mute truncate">{s.other}</span></div>
      <input className={inputCls} placeholder={tr('Titre de la leçon', 'Тема занятия')} value={d.title} onChange={(e) => onChange({ title: e.target.value })} />
      {d.keywords.map((k, i) => (
        <div key={i}>
          <div className="flex gap-2">
            <input className={inputCls} placeholder={`${tr('Mot-clé', 'Ключевое слово')} ${i + 1}`} value={k.term} onChange={(e) => setKw(i, { term: e.target.value })} />
            <button className={`shrink-0 rounded-xl border px-3 text-sm ${k.def ? 'border-gold text-gold' : 'border-line text-mute'}`} onClick={() => setOpenDef(openDef === i ? null : i)}>{tr('déf.', 'опр.')}</button>
          </div>
          {openDef === i && <textarea className={`${inputCls} mt-2 py-2`} rows={2} placeholder={tr('Définition courte', 'Краткое определение')} value={k.def ?? ''} onChange={(e) => setKw(i, { def: e.target.value })} />}
        </div>
      ))}
    </Card>
  )
}

export function LessonView({ q }: { q: URLSearchParams }) {
  const tr = useT()
  const sub = useSubject()
  const { lang } = useApp()
  const id = Number(q.get('id'))
  const data = useLiveQuery(async () => ({ l: await db.lessons.get(id), r: await db.reviews.where('lessonId').equals(id).sortBy('due') }), [id])
  if (!data) return null
  if (!data.l) return <Screen title="—"><Btn onClick={back}>{tr('Retour', 'Назад')}</Btn></Screen>
  const { l, r } = data
  const s = sub(l.subjectId)
  return (
    <Screen sub={`${s.name} · ${shortDate(l.date, lang)}`} title={l.title}>
      <Fiche l={l} reveal />
      <Card>
        <Label>{tr('Révisions espacées', 'Интервальные повторения')}</Label>
        {r.map((x) => (
          <div key={x.id} className="flex justify-between min-h-10 items-center text-sm">
            <span>{x.step ? `J+${x.step}` : tr('Rattrapage', 'Повтор')} · {shortDate(x.due, lang)}</span>
            <span className={x.done ? (x.result === 'ok' ? 'text-olive' : 'text-alert') : 'text-mute'}>
              {x.done ? (x.result === 'ok' ? tr('su', 'знал') : tr('à revoir', 'повторить')) : tr('prévue', 'запланировано')}
            </span>
          </div>
        ))}
      </Card>
      <Btn onClick={() => go(`/journal/new?date=${l.date}`)}>{tr('Modifier', 'Изменить')}</Btn>
      <Btn v="danger" onClick={async () => { if (confirm(tr('Supprimer cette fiche et ses révisions ?', 'Удалить карточку и её повторения?'))) { await deleteLesson(id); back() } }}>{tr('Supprimer', 'Удалить')}</Btn>
    </Screen>
  )
}

function Fiche({ l, reveal }: { l: Lesson; reveal: boolean }) {
  const tr = useT()
  const { lang } = useApp()
  return (
    <Card className="space-y-3">
      <div>
        <Label>{tr('Mots-clés', 'Ключевые слова')}</Label>
        <div className="flex flex-wrap gap-2">{l.keywords.map((k) => <span key={k.term} className="rounded-full bg-gold/10 text-gold border border-gold/30 px-3 py-1 text-sm">{k.term}</span>)}</div>
      </div>
      <div>
        <Label>{tr('Questions de rappel', 'Вопросы для повторения')}</Label>
        <ol className="space-y-3 list-decimal pl-5">
          {buildPrompts(l).map((p, i) => (
            <li key={i}>
              <div>{lang === 'ru' ? p.ru : p.fr}</div>
              {reveal && p.answer && <div className="text-sm text-mute border-l-2 border-gold/40 pl-2 mt-1">{p.answer}</div>}
            </li>
          ))}
        </ol>
      </div>
    </Card>
  )
}

export function ReviewSession() {
  const tr = useT()
  const sub = useSubject()
  const { lang } = useApp()
  const d = today()
  const [queue, setQueue] = useState<{ rid: number; l: Lesson; late: number }[] | null>(null)
  const [i, setI] = useState(0)
  const [show, setShow] = useState(false)
  const [score, setScore] = useState(0)

  useEffect(() => {
    (async () => {
      const due = await dueReviews(d)
      const seen = new Set<number>(), out: { rid: number; l: Lesson; late: number }[] = []
      for (const r of due.sort((a, b) => a.due.localeCompare(b.due))) {
        if (seen.has(r.lessonId)) { await db.reviews.update(r.id!, { done: 1, result: 'ok' }); continue } // une seule révision par fiche et par jour
        seen.add(r.lessonId)
        const l = await db.lessons.get(r.lessonId)
        if (l) out.push({ rid: r.id!, l, late: daysBetween(r.due, d) })
      }
      setQueue(out)
    })()
  }, [d])
  if (!queue) return null

  if (i >= queue.length) return (
    <Screen sub={tr('Révisions', 'Повторение')} title={tr('Terminé', 'Готово')}>
      <Card><p className="text-lg">{queue.length ? tr(`${score} / ${queue.length} fiches sues.`, `Знал: ${score} из ${queue.length}.`) : tr('Rien à réviser aujourd’hui.', 'Сегодня повторять нечего.')}</p>
        {queue.length - score > 0 && <p className="text-mute mt-1">{tr('Les fiches « à revoir » reviennent demain.', 'Карточки «повторить» вернутся завтра.')}</p>}</Card>
      <Btn v="primary" big onClick={() => go('/today')}>{tr("Retour à Aujourd'hui", 'На главную')}</Btn>
    </Screen>
  )

  const cur = queue[i]
  const s = sub(cur.l.subjectId)
  const grade = async (ok: boolean) => { await gradeReview(cur.rid, ok, d); if (ok) setScore(score + 1); setShow(false); setI(i + 1) }
  return (
    <Screen sub={`${tr('Révision', 'Повторение')} ${i + 1}/${queue.length}`} title={cur.l.title}>
      <div className="flex items-center gap-2 text-sm text-mute"><Dot color={s.color} /> {s.name} · {shortDate(cur.l.date, lang)}{cur.late > 0 && <span className="text-alert"> · {tr(`en retard de ${cur.late} j`, `просрочено на ${cur.late} дн.`)}</span>}</div>
      <Fiche l={cur.l} reveal={show} />
      {!show ? (
        <Btn v="primary" big onClick={() => setShow(true)}>{tr('Réponds de tête, puis affiche', 'Ответь по памяти, затем открой')}</Btn>
      ) : (
        <div className="grid grid-cols-2 gap-2">
          <Btn v="danger" big onClick={() => grade(false)}>{tr('À revoir', 'Повторить')}</Btn>
          <Btn v="primary" big onClick={() => grade(true)}>{tr('Je savais', 'Знал')}</Btn>
        </div>
      )}
    </Screen>
  )
}
