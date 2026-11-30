import { RULES, isClassDay, isSportDay, isSunday } from './rules'
import { fromMin, toMin, dow } from './time'
import type { DayLog, ScheduleEntry, Settings } from '../db/db'

export type BlockType = 'wake' | 'class' | 'pause' | 'slot' | 'study' | 'sport' | 'reading' | 'bed' | 'blocked' | 'free'
export interface Block { start: string; end?: string; type: BlockType; fr: string; ru: string; subjectId?: string; room?: string }
export interface DayPlan {
  date: string
  classDay: boolean
  sunday: boolean
  wake: string
  bedtime: string
  end: 16 | 18 | null
  sport: boolean
  classes: ScheduleEntry[]
  blocks: Block[]
}

export function buildDay(date: string, s: Settings, entries: ScheduleEntry[], log?: DayLog): DayPlan {
  const classDay = isClassDay(date)
  const sunday = isSunday(date)
  const sport = isSportDay(date, s.sportAnchor)
  const end = classDay ? (log?.end ?? null) : null
  const wake = sunday ? s.wakeSunday : s.wakeWeekday
  const classes = [...entries].sort((a, b) => a.start.localeCompare(b.start))
  const B: Block[] = [{ start: wake, type: 'wake', fr: 'Réveil', ru: 'Подъём' }]

  if (classDay) {
    if (classes.length) classes.forEach((c) => B.push({ start: c.start, end: c.end, type: 'class', fr: '', ru: '', subjectId: c.subjectId, room: c.room }))
    else B.push({ start: RULES.classStart, end: RULES.classEnd, type: 'class', fr: 'Cours (planning non saisi)', ru: 'Занятия (расписание не заполнено)' })
    B.push({ start: RULES.classEnd, end: RULES.pauseEnd, type: 'pause', fr: 'Pause', ru: 'Перерыв' })
    if (end === 18) B.push({ start: '16:00', end: '18:00', type: 'slot', fr: s.slotLabelFr, ru: s.slotLabelRu })
    const studyFrom = end === 18 ? '18:00' : '16:00'
    B.push({ start: studyFrom, end: RULES.sportStart, type: 'study', fr: 'Journal de cours · révisions · quiz', ru: 'Журнал занятий · повторение · тест' })
  } else if (sunday) {
    B.push({ start: '09:00', end: RULES.sundayBlocked.start, type: 'free', fr: 'Bilan de la semaine · repos', ru: 'Итоги недели · отдых' })
    B.push({ start: RULES.sundayBlocked.start, end: RULES.sundayBlocked.end, type: 'blocked', fr: 'Église · Famille — bloqué', ru: 'Церковь · Семья — занято' })
  }

  if (sport) B.push({ start: RULES.sportStart, end: RULES.sportEnd, type: 'sport', fr: 'Sport', ru: 'Спорт' })
  else if (!sunday) B.push({ start: RULES.sportStart, end: RULES.sportEnd, type: 'study', fr: 'Objectifs du soir', ru: 'Вечерние задачи' })
  else B.push({ start: RULES.sundayBlocked.end, end: RULES.readingStart, type: 'free', fr: 'Préparer la semaine', ru: 'Подготовка к неделе' })

  B.push({ start: RULES.readingStart, end: fromMin(toMin(RULES.readingStart) + RULES.readingMinutes), type: 'reading', fr: 'Lecture 30 min', ru: 'Чтение 30 мин' })
  B.push({ start: s.bedtime, type: 'bed', fr: 'Coucher', ru: 'Отбой' })

  return { date, classDay, sunday, wake, bedtime: s.bedtime, end, sport, classes, blocks: B }
}

export const inSundayBlock = (date: string, m: number) =>
  dow(date) === 6 && m >= toMin(RULES.sundayBlocked.start) && m < toMin(RULES.sundayBlocked.end)
