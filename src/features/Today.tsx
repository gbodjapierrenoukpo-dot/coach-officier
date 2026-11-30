import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, patchDay, emptyDay, type DayLog } from '../db/db'
import { useApp, useT, useSubject } from '../core/i18n'
import { buildDay, inSundayBlock, type DayPlan } from '../core/dayEngine'
import { RULES, flipSportAnchor } from '../core/rules'
import { today, addDays, nowMin, toMin, fromMin, dayName, shortDate, hLabel, mondayOf } from '../core/time'
import { challengeOf } from './Discipline'
import { dueReviews } from '../core/srs'
import { useNow } from '../core/useNow'
import { go } from '../core/router'
import { Btn, Card, Label, Screen, Check, Dot, inputCls } from '../ui/kit'
import { InstallCard } from '../ui/InstallCard'

type Action =
  | { k: 'sleep' } | { k: 'blocked' } | { k: 'chooseEnd' } | { k: 'inClass' } | { k: 'slot' } | { k: 'sport' }
  | { k: 'journal'; n: number } | { k: 'review'; n: number } | { k: 'quiz' } | { k: 'goals' } | { k: 'reading' }
  | { k: 'bed' } | { k: 'done' } | { k: 'ready' } | { k: 'discipline' } | { k: 'weekly' }

function nextAction(m: number, p: DayPlan, log: DayLog, missingJournal: number, due: number, quizDone: boolean, weeklyDone: boolean): Action {
  if (log.bedAt) return { k: 'done' }
  if (m < toMin(p.wake)) return { k: 'sleep' }
  if (p.sunday && !weeklyDone && m < toMin(RULES.sundayBlocked.start)) return { k: 'weekly' }
  if (inSundayBlock(p.date, m)) return { k: 'blocked' }
  if (m >= toMin(RULES.bedReminders[0])) return { k: 'bed' }
  if (p.classDay && !p.end) return { k: 'chooseEnd' }
  if (p.classDay && m >= toMin(RULES.classStart) && m < toMin(RULES.classEnd)) return { k: 'inClass' }
  if (p.end === 18 && m >= toMin('16:00') && m < toMin('18:00')) return { k: 'slot' }
  if (p.sport && !log.sportDone && m >= toMin(RULES.sportStart) && m < toMin(RULES.sportEnd)) return { k: 'sport' }
  if (missingJournal > 0 && m >= toMin(RULES.classEnd)) return { k: 'journal', n: missingJournal }
  if (due > 0) return { k: 'review', n: due }
  if (!quizDone) return { k: 'quiz' }
  if (log.goals.length === 0) return { k: 'goals' }
  if (!log.reading) return { k: 'reading' }
  if (!log.discipline && m >= toMin('20:00')) return { k: 'discipline' }
  return { k: 'ready' }
}

function streak(days: DayLog[], d: string) {
  const set = new Set(days.filter((x) => x.reading).map((x) => x.date))
  let cur = set.has(d) ? d : addDays(d, -1), n = 0
  while (set.has(cur)) { n++; cur = addDays(cur, -1) }
  return n
}

export default function Today() {
  const { settings, lang } = useApp()
  const tr = useT()
  const sub = useSubject()
  const now = useNow()
  const d = today()
  const m = nowMin(now)

  const data = useLiveQuery(async () => {
    const [entries, log, lessons, due, attempts, days, week] = await Promise.all([
      db.schedule.where('date').equals(d).toArray(),
      db.days.get(d),
      db.lessons.where('date').equals(d).toArray(),
      dueReviews(d),
      db.attempts.where('date').equals(d).count(),
      db.days.toArray(),
      db.weeks.get(mondayOf(d)),
    ])
    return { entries, log: log ?? emptyDay(d), lessons, due: due.length, quizDone: attempts > 0, days, weeklyDone: !!week }
  }, [d])
  if (!data) return null

  const { entries, log, lessons, due, quizDone, days, weeklyDone } = data
  const plan = buildDay(d, settings, entries, log)
  const loggedSubjects = new Set(lessons.map((l) => l.subjectId))
  const todaySubjects = [...new Set(plan.classes.map((c) => c.subjectId))]
  const missing = todaySubjects.filter((s) => !loggedSubjects.has(s)).length
  const action = nextAction(m, plan, log, missing, due, quizDone, weeklyDone)
  const left = toMin(plan.bedtime) - m
  const nextClass = plan.classes.find((c) => toMin(c.end) > m)

  return (
    <Screen sub={`${dayName(d, lang)} · ${shortDate(d, lang)}`} title={tr("Aujourd'hui", 'Сегодня')}
      right={<BedCountdown left={left} bedAt={log.bedAt} />}>
      {m >= toMin(RULES.bedReminders[0]) && !log.bedAt && (
        <div className="rounded-xl border border-alert/50 bg-alert/10 px-4 py-3 text-sm">
          {m >= toMin(RULES.bedReminders[1])
            ? tr(`Rappel 22h00 : extinction à ${hLabel(plan.bedtime)}. Pose le téléphone.`, `Напоминание 22:00: отбой в ${plan.bedtime}. Отложи телефон.`)
            : tr(`Rappel 21h45 : prépare-toi au coucher.`, `Напоминание 21:45: готовься ко сну.`)}
        </div>
      )}

      <InstallCard />

      <PrimaryAction a={action} plan={plan} log={log} nextClassName={nextClass ? `${sub(nextClass.subjectId).name} · ${nextClass.start}` : ''} />

      <div className="grid grid-cols-3 gap-2">
        <Stat label={tr('Fin', 'Конец')} value={plan.classDay ? (plan.end ? `${plan.end}h` : '—') : tr('Libre', 'Нет')} />
        <SportStat plan={plan} />
        <Stat label={tr('Lecture', 'Чтение')} value={`${log.reading ? '✓' : '○'} ${streak(days, d)}j`} />
      </div>

      <Card>
        <Label>{tr('Défi du jour', 'Вызов дня')}</Label>
        <Check on={!!log.challengeDone} onClick={() => patchDay(d, { challengeDone: !log.challengeDone })}>{tr(...challengeOf(d))}</Check>
      </Card>

      <Goals log={log} />

      <Card>
        <Label>{tr('Lecture 30 min', 'Чтение 30 мин')}</Label>
        <Check on={log.reading} onClick={() => patchDay(d, { reading: !log.reading })}>
          {tr('Lecture du soir faite', 'Вечернее чтение выполнено')}
        </Check>
        <p className="text-sm text-mute mt-1">{tr('Série', 'Серия')} : {streak(days, d)} {tr('jours consécutifs', 'дней подряд')}</p>
      </Card>

      <Timeline plan={plan} m={m} />
    </Screen>
  )
}

function BedCountdown({ left, bedAt }: { left: number; bedAt?: string }) {
  const tr = useT()
  if (bedAt) return <div className="text-right text-sm text-olive">{tr('Couché', 'Лёг')} {bedAt}</div>
  const late = left < 0, a = Math.abs(left)
  return (
    <div className="text-right">
      <div className="text-[11px] uppercase tracking-[0.18em] text-mute">{late ? tr('Retard', 'Опоздание') : tr('Coucher dans', 'До отбоя')}</div>
      <div className={`text-2xl font-semibold tnum ${late ? 'text-alert' : left <= 30 ? 'text-gold' : ''}`}>{Math.floor(a / 60)}:{String(a % 60).padStart(2, '0')}</div>
    </div>
  )
}

const Stat = ({ label, value, onClick }: { label: string; value: string; onClick?: () => void }) => (
  <button onClick={onClick} disabled={!onClick} className="rounded-xl bg-surface border border-line p-3 text-left disabled:opacity-100">
    <div className="text-[11px] uppercase tracking-[0.15em] text-mute">{label}</div>
    <div className="text-lg font-semibold mt-0.5">{value}</div>
  </button>
)

function SportStat({ plan }: { plan: DayPlan }) {
  const tr = useT()
  const { settings } = useApp()
  const fix = () => {
    if (plan.sunday) return
    if (confirm(tr("Inverser le sport d'aujourd'hui ? L'alternance suivante sera décalée.", 'Изменить спорт на сегодня? Чередование сдвинется.')))
      db.settings.update('s', { sportAnchor: flipSportAnchor(plan.date, settings.sportAnchor) })
  }
  return <Stat label={tr('Sport · corriger', 'Спорт · испр.')} value={plan.sunday ? '—' : plan.sport ? tr('Oui', 'Да') : tr('Non', 'Нет')} onClick={plan.sunday ? undefined : fix} />
}

function PrimaryAction({ a, plan, log, nextClassName }: { a: Action; plan: DayPlan; log: DayLog; nextClassName: string }) {
  const tr = useT()
  const d = plan.date
  const hero = (title: string, text: string, btn?: React.ReactNode) => (
    <Card className="border-gold/40 bg-gradient-to-b from-surface2 to-surface">
      <Label>{tr('Maintenant', 'Сейчас')}</Label>
      <h2 className="text-xl font-semibold leading-snug">{title}</h2>
      <p className="text-mute mt-1 mb-4">{text}</p>
      {btn}
    </Card>
  )
  switch (a.k) {
    case 'sleep': return hero(tr('Repos.', 'Отдых.'), tr(`Réveil à ${hLabel(plan.wake)}.`, `Подъём в ${plan.wake}.`))
    case 'blocked': return hero(tr('Église · Famille', 'Церковь · Семья'), tr('Créneau protégé jusqu’à 20h. Aucune tâche.', 'Защищённое время до 20:00. Никаких задач.'))
    case 'chooseEnd':
      return hero(tr('Fin de journée ?', 'Окончание дня?'), tr('Choisis en un clic. Le programme du soir s’adapte.', 'Выбери одним нажатием. Вечер подстроится.'),
        <div className="grid grid-cols-2 gap-2">
          <Btn v="primary" big onClick={() => patchDay(d, { end: 16 })}>16h00</Btn>
          <Btn v="primary" big onClick={() => patchDay(d, { end: 18 })}>18h00</Btn>
        </div>)
    case 'inClass': return hero(tr('En cours.', 'Занятия.'), nextClassName ? `${tr('Maintenant / ensuite', 'Сейчас / далее')} : ${nextClassName}` : tr('Concentration. Rien d’autre.', 'Сосредоточься. Больше ничего.'))
    case 'slot': return hero(tr('Créneau 16h–18h', 'Занятия 16:00–18:00'), tr('Journal de cours à 18h.', 'Журнал занятий — в 18:00.'))
    case 'sport': return hero(tr('Sport 19h–21h', 'Спорт 19:00–21:00'), tr('Une séance complète.', 'Полноценная тренировка.'),
      <Btn v="primary" big onClick={() => patchDay(d, { sportDone: true })}>{tr('Séance faite', 'Тренировка выполнена')}</Btn>)
    case 'journal': return hero(tr('Saisir le journal de cours', 'Заполнить журнал занятий'), tr(`${a.n} matière(s) du jour à noter : titre + 3 mots-clés.`, `Предметов к записи: ${a.n}. Тема + 3 ключевых слова.`),
      <Btn v="primary" big onClick={() => go(`/journal/new?date=${d}`)}>{tr('Ouvrir le journal', 'Открыть журнал')}</Btn>)
    case 'review': return hero(tr(`Réviser ${a.n} fiche(s)`, `Повторить карточек: ${a.n}`), tr('Révisions espacées dues aujourd’hui.', 'Интервальные повторения на сегодня.'),
      <Btn v="primary" big onClick={() => go('/review')}>{tr('Commencer', 'Начать')}</Btn>)
    case 'quiz': return hero(tr('Quiz flash', 'Экспресс-тест'), tr('5 questions, 3 minutes.', '5 вопросов, 3 минуты.'),
      <Btn v="primary" big onClick={() => go('/quiz/run?cat=mix&level=0&n=5')}>{tr('Lancer', 'Начать')}</Btn>)
    case 'goals': return hero(tr('Fixe 1 à 2 objectifs du soir', 'Поставь 1–2 задачи на вечер'), tr('À valider avant le coucher. Voir ci-dessous.', 'Выполнить до отбоя. См. ниже.'))
    case 'reading': return hero(tr('Lecture 30 min', 'Чтение 30 мин'), tr(`Créneau ${hLabel(RULES.readingStart)}. Coche quand c’est fait.`, `В ${RULES.readingStart}. Отметь после чтения.`),
      <Btn v="primary" big onClick={() => patchDay(d, { reading: true })}>{tr('Lecture faite', 'Чтение выполнено')}</Btn>)
    case 'bed': {
      const open = log.goals.filter((g) => !g.done).length
      if (!log.discipline) return hero(tr('Au lit — après le journal du soir.', 'Отбой — после вечернего журнала.'), tr('3 questions, 1 minute.', '3 вопроса, 1 минута.'),
        <div className="grid gap-2"><Btn v="primary" big onClick={() => go('/discipline')}>{tr('Journal du soir', 'Вечерний журнал')}</Btn><Btn onClick={() => patchDay(d, { bedAt: fromMin(nowMin()) })}>{tr('Me coucher sans le faire', 'Лечь без журнала')}</Btn></div>)
      return hero(tr('Au lit.', 'Отбой.'), open ? tr(`${open} objectif(s) non validé(s). Sois honnête, puis dors.`, `Невыполненных задач: ${open}. Будь честен — и спать.`) : tr(`Coucher au plus tard ${hLabel(plan.bedtime)}.`, `Отбой не позже ${plan.bedtime}.`),
        <Btn v="primary" big onClick={() => patchDay(d, { bedAt: fromMin(nowMin()) })}>{tr('Je me couche maintenant', 'Ложусь сейчас')}</Btn>)
    }
    case 'discipline': return hero(tr('Journal du soir · 3 questions', 'Вечерний журнал · 3 вопроса'), tr('Parole tenue ? Sang-froid ? Où être plus ferme ?', 'Сдержал слово? Хладнокровие? Где быть твёрже?'),
      <Btn v="primary" big onClick={() => go('/discipline')}>{tr('Répondre', 'Ответить')}</Btn>)
    case 'weekly': return hero(tr('Bilan hebdomadaire', 'Итоги недели'), tr('Dimanche matin : 5 minutes pour clore la semaine.', 'Воскресное утро: 5 минут, чтобы закрыть неделю.'),
      <Btn v="primary" big onClick={() => go('/weekly')}>{tr('Faire le bilan', 'Подвести итоги')}</Btn>)
    case 'done': return hero(tr('Journée close.', 'День завершён.'), tr(`Couché à ${log.bedAt}. Réveil ${hLabel(plan.wake)}.`, `Отбой в ${log.bedAt}. Подъём ${plan.wake}.`))
    case 'ready': return hero(tr('Tout est fait.', 'Всё выполнено.'), tr(`Prépare demain. Coucher ${hLabel(plan.bedtime)}.`, `Подготовься к завтра. Отбой ${plan.bedtime}.`))
  }
}

function Goals({ log }: { log: DayLog }) {
  const tr = useT()
  const [text, setText] = useState('')
  const add = () => {
    const t = text.trim()
    if (!t || log.goals.length >= RULES.maxGoals) return
    patchDay(log.date, { goals: [...log.goals, { id: crypto.randomUUID(), text: t, done: false }] })
    setText('')
  }
  return (
    <Card>
      <Label>{tr('Objectifs du soir', 'Задачи на вечер')} · {log.goals.filter((g) => g.done).length}/{log.goals.length || '—'}</Label>
      {log.goals.map((g) => (
        <div key={g.id} className="flex items-center gap-2">
          <Check on={g.done} onClick={() => patchDay(log.date, { goals: log.goals.map((x) => (x.id === g.id ? { ...x, done: !x.done } : x)) })}>{g.text}</Check>
          <button className="text-mute px-2 min-h-12" aria-label="supprimer" onClick={() => patchDay(log.date, { goals: log.goals.filter((x) => x.id !== g.id) })}>×</button>
        </div>
      ))}
      {log.goals.length < RULES.maxGoals && (
        <div className="flex gap-2 mt-2">
          <input className={inputCls} value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && add()}
            placeholder={tr('Ex. : revoir les signes hydrographiques', 'Напр.: повторить знаки гидрографии')} />
          <Btn className="!w-auto" onClick={add}>+</Btn>
        </div>
      )}
    </Card>
  )
}

function Timeline({ plan, m }: { plan: DayPlan; m: number }) {
  const tr = useT()
  const sub = useSubject()
  const { lang } = useApp()
  const [open, setOpen] = useState(false)
  const cur = plan.blocks.findIndex((b) => b.end && toMin(b.start) <= m && m < toMin(b.end))
  const shown = open ? plan.blocks : plan.blocks.filter((_, i) => cur < 0 || i >= cur).slice(0, 4)
  return (
    <Card>
      <div className="flex justify-between items-center">
        <Label>{tr('Programme du jour', 'План дня')}</Label>
        {plan.classDay && plan.end && (
          <button className="text-xs text-gold mb-2" onClick={() => patchDay(plan.date, { end: plan.end === 16 ? 18 : 16 })}>
            {tr('Fin', 'Конец')} {plan.end}h · {tr('changer', 'изменить')}
          </button>
        )}
      </div>
      <ol className="space-y-1">
        {shown.map((b, i) => {
          const isCur = plan.blocks.indexOf(b) === cur
          const s = b.subjectId ? sub(b.subjectId) : null
          return (
            <li key={i} className={`flex gap-3 items-center rounded-lg px-2 py-2 ${isCur ? 'bg-gold/10 border border-gold/40' : ''} ${b.type === 'blocked' ? 'text-mute' : ''}`}>
              <span className="tnum text-sm text-mute w-24 shrink-0">{b.start}{b.end ? `–${b.end}` : ''}</span>
              {s && <Dot color={s.color} />}
              <span className={`${b.type === 'blocked' ? 'line-through decoration-line' : ''}`}>
                {s ? s.name : lang === 'ru' ? b.ru : b.fr}
                {s && <span className="text-mute text-sm"> · {s.other}</span>}
                {b.room && <span className="text-mute text-sm"> · {b.room}</span>}
              </span>
            </li>
          )
        })}
      </ol>
      <button className="text-sm text-mute mt-2" onClick={() => setOpen(!open)}>{open ? tr('Réduire', 'Свернуть') : tr('Toute la journée', 'Весь день')}</button>
    </Card>
  )
}
