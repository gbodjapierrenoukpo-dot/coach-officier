// RÈGLES DURES — modifier ici, nulle part ailleurs.
import { dow, parseIso, addDays } from './time'

export const RULES = {
  classStart: '09:00',
  classEnd: '14:00',
  pauseEnd: '16:00',
  sportStart: '19:00',
  sportEnd: '21:00',
  readingStart: '21:15',
  readingMinutes: 30,
  bedReminders: ['21:45', '22:00'],
  sundayBlocked: { start: '14:00', end: '20:00' },
  classDays: [0, 1, 2, 3, 4, 5], // lundi → samedi
  reviewSteps: [1, 3, 7, 21],
  maxGoals: 2,
}

export const isSunday = (d: string) => dow(d) === 6
export const isClassDay = (d: string) => RULES.classDays.includes(dow(d))

// Index des jours hors dimanche : le sport alterne sur lun–sam, jamais le dimanche (créneau bloqué jusqu'à 20h).
const REF = new Date(2024, 0, 1).getTime() // un lundi
function nonSundayIndex(d: string) {
  const n = Math.round((parseIso(d).getTime() - REF) / 86400000)
  const week = Math.floor(n / 7), day = ((n % 7) + 7) % 7
  return week * 6 + Math.min(day, 5)
}
export function isSportDay(d: string, anchor: string) {
  if (isSunday(d)) return false
  return (((nonSundayIndex(d) - nonSundayIndex(anchor)) % 2) + 2) % 2 === 0
}
/** Nouvelle ancre qui inverse le jour `d` et décale toute la suite. */
export function flipSportAnchor(d: string, anchor: string) {
  if (!isSportDay(d, anchor)) return d
  let next = addDays(d, 1)
  if (isSunday(next)) next = addDays(next, 1)
  return next
}
