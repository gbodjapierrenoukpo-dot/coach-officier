import Dexie, { type Table } from 'dexie'
import { DEFAULT_SUBJECTS } from '../data/subjects'
import { today, addDays } from '../core/time'

export type Lang = 'fr' | 'ru'
export interface Settings {
  id: 's'
  lang: Lang
  wakeWeekday: string // lun–sam
  wakeSunday: string
  bedtime: string
  sportAnchor: string // une date où le sport a lieu ; l'alternance part de là
  slotLabelFr: string
  slotLabelRu: string
  internshipDate?: string // début du stage
  notif?: boolean // notifications dans l'app activées
}
export interface Subject { id: string; ru: string; fr: string; color: string }
export interface ScheduleEntry { id?: number; date: string; start: string; end: string; subjectId: string; room?: string }
export interface Goal { id: string; text: string; done: boolean }
export interface DayLog {
  date: string
  end?: 16 | 18
  goals: Goal[]
  reading: boolean
  sportDone?: boolean
  bedAt?: string
  discipline?: Discipline
  challengeDone?: boolean
}
/** Journal du soir : 2 = oui, 1 = en partie, 0 = non */
export interface Discipline { word: 0 | 1 | 2; calm: 0 | 1 | 2; firmer: string; note?: string; at: number }
export interface Keyword { term: string; def?: string }
export interface Lesson { id?: number; date: string; subjectId: string; title: string; keywords: Keyword[]; createdAt: number }
export interface Review { id?: number; lessonId: number; due: string; step: number; done: 0 | 1; result?: 'ok' | 'again' }
export interface QuizAttempt { id?: number; date: string; at: number; category: string; level: number; total: number; correct: number }
export interface Skill { id: string; state: 0 | 1 | 2; note?: string; at: number } // 0 non vu, 1 en cours, 2 maîtrisé
export interface Task { id: string; done: boolean; at: number }
export interface DecodingProgress { level: number; best: number; passed: boolean; at: number }
export interface WeekReview { monday: string; win: string; lesson: string; priority: string; at: number }
export interface Mistake { qid: string; q: import('../data/questions').Question; count: number; at: number }

class AppDB extends Dexie {
  settings!: Table<Settings, string>
  subjects!: Table<Subject, string>
  schedule!: Table<ScheduleEntry, number>
  days!: Table<DayLog, string>
  lessons!: Table<Lesson, number>
  reviews!: Table<Review, number>
  attempts!: Table<QuizAttempt, number>
  mistakes!: Table<Mistake, string>
  skills!: Table<Skill, string>
  tasks!: Table<Task, string>
  decoding!: Table<DecodingProgress, number>
  weeks!: Table<WeekReview, string>
  constructor() {
    super('coach-officier')
    this.version(1).stores({
      settings: 'id',
      subjects: 'id',
      schedule: '++id, date',
      days: 'date',
      lessons: '++id, date, subjectId',
      reviews: '++id, lessonId, due, done',
      attempts: '++id, date',
      mistakes: 'qid',
    })
    this.version(2).stores({ skills: 'id', tasks: 'id', decoding: 'level', weeks: 'monday' })
  }
}
export const db = new AppDB()

export const DEFAULT_SETTINGS: Settings = {
  id: 's', lang: 'fr', wakeWeekday: '06:00', wakeSunday: '07:00', bedtime: '22:15',
  sportAnchor: today(), internshipDate: addDays(today(), 365), notif: false, slotLabelFr: 'Créneau 16h–18h', slotLabelRu: 'Занятия 16:00–18:00',
}

export async function ensureSeed() {
  if (!(await db.settings.get('s'))) await db.settings.put(DEFAULT_SETTINGS)
  if ((await db.subjects.count()) === 0) await db.subjects.bulkPut(DEFAULT_SUBJECTS)
}

export const emptyDay = (date: string): DayLog => ({ date, goals: [], reading: false })
export async function patchDay(date: string, patch: Partial<DayLog>) {
  await db.transaction('rw', db.days, async () => {
    const cur = (await db.days.get(date)) ?? emptyDay(date)
    await db.days.put({ ...cur, ...patch })
  })
}

// Export / import de toutes les données
const TABLES = ['settings', 'subjects', 'schedule', 'days', 'lessons', 'reviews', 'attempts', 'mistakes', 'skills', 'tasks', 'decoding', 'weeks'] as const
export async function exportAll() {
  const out: Record<string, unknown> = { app: 'coach-officier', version: 1, exportedAt: new Date().toISOString() }
  for (const t of TABLES) out[t] = await db.table(t).toArray()
  return out
}
export async function importAll(data: Record<string, unknown>) {
  if (data.app !== 'coach-officier') throw new Error('Fichier non reconnu')
  await db.transaction('rw', TABLES.map((t) => db.table(t)), async () => {
    for (const t of TABLES) {
      const rows = data[t]
      if (Array.isArray(rows)) { await db.table(t).clear(); await db.table(t).bulkPut(rows) }
    }
  })
}
