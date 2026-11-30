import { db, type Lesson } from '../db/db'
import { RULES } from './rules'
import { addDays } from './time'

/** Enregistre une leçon et programme J+1, J+3, J+7, J+21. */
export async function saveLesson(l: Lesson) {
  return db.transaction('rw', db.lessons, db.reviews, async () => {
    if (l.id) { await db.lessons.put(l); return l.id }
    const id = (await db.lessons.add(l)) as number
    await db.reviews.bulkAdd(RULES.reviewSteps.map((step) => ({ lessonId: id, due: addDays(l.date, step), step, done: 0 as const })))
    return id
  })
}
export async function deleteLesson(id: number) {
  await db.transaction('rw', db.lessons, db.reviews, async () => {
    await db.lessons.delete(id)
    await db.reviews.where('lessonId').equals(id).delete()
  })
}
/** Résultat d'une révision : « à revoir » ajoute une révision le lendemain. */
export async function gradeReview(id: number, ok: boolean, todayIso: string) {
  const r = await db.reviews.get(id)
  if (!r) return
  await db.reviews.update(id, { done: 1, result: ok ? 'ok' : 'again' })
  if (!ok) await db.reviews.add({ lessonId: r.lessonId, due: addDays(todayIso, 1), step: 0, done: 0 })
}
export const dueReviews = (todayIso: string) => db.reviews.where('due').belowOrEqual(todayIso).and((r) => r.done === 0).toArray()

/** Fiche de révision générée à partir du titre et des mots-clés. */
export function buildPrompts(l: Lesson) {
  const k = l.keywords.filter((x) => x.term.trim())
  const p: { fr: string; ru: string; answer?: string }[] = []
  k.forEach((x) => p.push({ fr: `Définis « ${x.term} ».`, ru: `Дай определение: «${x.term}».`, answer: x.def }))
  if (k.length >= 2) p.push({ fr: `Quel lien entre « ${k[0].term} » et « ${k[1].term} » ?`, ru: `Как связаны «${k[0].term}» и «${k[1].term}»?` })
  if (k.length >= 3) p.push({ fr: `Où intervient « ${k[2].term} » dans « ${l.title} » ?`, ru: `Какое место занимает «${k[2].term}» в теме «${l.title}»?` })
  p.push({ fr: `Résume « ${l.title} » en 3 phrases, sans notes.`, ru: `Перескажи тему «${l.title}» в 3 предложениях без конспекта.` })
  return p
}
