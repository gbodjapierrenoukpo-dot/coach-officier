import { useEffect } from 'react'
import { db, type Settings } from '../db/db'
import { RULES, isSportDay } from './rules'
import { today, nowMin, toMin, dow, addDays, mondayOf, fromMin } from './time'

type Txt = [string, string]
export interface Reminder { id: string; time: (s: Settings) => string; days: number[]; title: Txt; body: Txt }
const WEEK = [0, 1, 2, 3, 4, 5], ALL = [0, 1, 2, 3, 4, 5, 6]

export const REMINDERS: Reminder[] = [
  { id: 'morning', time: (s) => s.wakeWeekday, days: WEEK, title: ['Programme du jour', 'План дня'], body: ['Ouvre l’app : cours, fin de journée, sport.', 'Открой приложение: занятия, конец дня, спорт.'] },
  { id: 'morning-sun', time: (s) => s.wakeSunday, days: [6], title: ['Dimanche', 'Воскресенье'], body: ['Bilan de la semaine avant 14h. Après : église, famille.', 'Итоги недели до 14:00. Потом — церковь, семья.'] },
  { id: 'check16', time: () => '16:00', days: WEEK, title: ['Check-in 16h', 'Отметка 16:00'], body: ['Fin des cours : journal de cours, puis révisions.', 'Конец занятий: журнал, затем повторение.'] },
  { id: 'check18', time: () => '18:00', days: WEEK, title: ['Check-in 18h', 'Отметка 18:00'], body: ['Journal de cours + quiz flash.', 'Журнал занятий + экспресс-тест.'] },
  { id: 'reading', time: () => RULES.readingStart, days: ALL, title: ['Lecture 30 min', 'Чтение 30 мин'], body: ['Livre ouvert, téléphone posé.', 'Книгу открыть, телефон отложить.'] },
  { id: 'bed1', time: () => RULES.bedReminders[0], days: ALL, title: ['Coucher dans 30 min', 'Отбой через 30 мин'], body: ['Journal du soir (3 questions), puis préparation.', 'Вечерний журнал (3 вопроса), затем подготовка.'] },
  { id: 'bed2', time: () => RULES.bedReminders[1], days: ALL, title: ['Extinction à 22h15', 'Отбой в 22:15'], body: ['Pose le téléphone.', 'Отложи телефон.'] },
  { id: 'weekly', time: () => '08:00', days: [6], title: ['Bilan hebdomadaire', 'Итоги недели'], body: ['5 minutes pour clore la semaine.', '5 минут, чтобы закрыть неделю.'] },
]

/** Le check-in du soir n'est envoyé que pour l'heure de fin choisie (16h par défaut). */
async function relevant(r: Reminder, d: string) {
  if (r.id !== 'check16' && r.id !== 'check18') return true
  const end = (await db.days.get(d))?.end ?? 16
  return r.id === (end === 18 ? 'check18' : 'check16')
}

/** Tant que l'app est ouverte (ou en arrière-plan récent), affiche les rappels à l'heure. */
export function useReminders(s: Settings) {
  useEffect(() => {
    if (!s.notif) return
    const tick = async () => {
      if (typeof Notification === 'undefined' || Notification.permission !== 'granted') return
      const d = today(), m = nowMin(), lang = s.lang === 'ru' ? 1 : 0
      for (const r of REMINDERS) {
        const t = toMin(r.time(s))
        if (!r.days.includes(dow(d)) || m < t || m > t + 10) continue
        const key = `coach.notif.${d}.${r.id}`
        if (localStorage.getItem(key) || !(await relevant(r, d))) continue
        localStorage.setItem(key, '1')
        const reg = await navigator.serviceWorker?.ready
        const opts = { body: r.body[lang], icon: './icon-192.png', badge: './icon-192.png', tag: r.id }
        if (reg) reg.showNotification(r.title[lang], opts)
        else new Notification(r.title[lang], opts)
      }
    }
    tick()
    const id = setInterval(tick, 30000)
    return () => clearInterval(id)
  }, [s])
}

// ——— Fichier calendrier (.ics) : de vraies alarmes, même app fermée et sans internet ———
const BYDAY = ['MO', 'TU', 'WE', 'TH', 'FR', 'SA', 'SU']
const esc = (t: string) => t.replace(/([,;\\])/g, '\\$1')
function firstDate(days: number[]) { let d = today(); for (let i = 0; i < 7; i++) { if (days.includes(dow(d))) return d; d = addDays(d, 1) } return d }
function vevent(uid: string, date: string, time: string, days: number[], title: string, body: string, minutes = 5) {
  const dt = `${date.replace(/-/g, '')}T${time.replace(':', '')}00`
  const endT = fromMin(toMin(time) + minutes).replace(':', '')
  return [
    'BEGIN:VEVENT', `UID:${uid}@coach-officier`, `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, '').slice(0, 15)}Z`,
    `DTSTART:${dt}`, `DTEND:${date.replace(/-/g, '')}T${endT}00`, `RRULE:FREQ=WEEKLY;BYDAY=${days.map((d) => BYDAY[d]).join(',')}`,
    `SUMMARY:${esc(title)}`, `DESCRIPTION:${esc(body)}`, 'TRANSP:TRANSPARENT',
    'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${esc(title)}`, 'TRIGGER:PT0M', 'END:VALARM', 'END:VEVENT',
  ].join('\r\n')
}

export function buildIcs(s: Settings) {
  const L = s.lang === 'ru' ? 1 : 0
  const ev: string[] = REMINDERS.map((r) => vevent(r.id, firstDate(r.days), r.time(s), r.days, `Coach · ${r.title[L]}`, r.body[L]))
  // Le sport alterne sur lun–sam (cycle de 6 jours) : le motif hebdomadaire est donc fixe.
  const mon = mondayOf(today())
  const sport = WEEK.filter((i) => isSportDay(addDays(mon, i), s.sportAnchor))
  if (sport.length) ev.push(vevent('sport', firstDate(sport), '18:45', sport, L ? 'Coach · Спорт в 19:00' : 'Coach · Sport à 19h', L ? 'Тренировка 19:00–21:00.' : 'Séance 19h–21h.'))
  ev.push(vevent('sunday-block', firstDate([6]), RULES.sundayBlocked.start, [6], L ? 'Церковь · Семья' : 'Église · Famille', L ? 'Защищённое время.' : 'Créneau protégé.', 360).replace(/BEGIN:VALARM[\s\S]*?END:VALARM\r\n/, ''))
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Coach Officier//FR', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'X-WR-CALNAME:Coach Officier', ...ev, 'END:VCALENDAR'].join('\r\n') + '\r\n'
}
