// Utilitaires de dates en heure locale (format YYYY-MM-DD et HH:MM).
export const pad = (n: number) => String(n).padStart(2, '0')
export const iso = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
export const parseIso = (s: string) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d) }
export const addDays = (s: string, n: number) => { const d = parseIso(s); d.setDate(d.getDate() + n); return iso(d) }
export const today = () => iso(new Date())
/** 0 = lundi … 6 = dimanche */
export const dow = (s: string) => (parseIso(s).getDay() + 6) % 7
export const toMin = (hhmm: string) => { const [h, m] = hhmm.split(':').map(Number); return h * 60 + m }
export const fromMin = (m: number) => `${pad(Math.floor(m / 60) % 24)}:${pad(m % 60)}`
export const nowMin = (d = new Date()) => d.getHours() * 60 + d.getMinutes()
export const mondayOf = (s: string) => addDays(s, -dow(s))
export const daysBetween = (a: string, b: string) => Math.round((parseIso(b).getTime() - parseIso(a).getTime()) / 86400000)

const DOW_FR = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi', 'Dimanche']
const DOW_RU = ['Понедельник', 'Вторник', 'Среда', 'Четверг', 'Пятница', 'Суббота', 'Воскресенье']
const MON_FR = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.']
const MON_RU = ['янв.', 'февр.', 'марта', 'апр.', 'мая', 'июня', 'июля', 'авг.', 'сент.', 'окт.', 'нояб.', 'дек.']
export const dayName = (s: string, lang: 'fr' | 'ru') => (lang === 'ru' ? DOW_RU : DOW_FR)[dow(s)]
export const shortDate = (s: string, lang: 'fr' | 'ru') => { const d = parseIso(s); return `${d.getDate()} ${(lang === 'ru' ? MON_RU : MON_FR)[d.getMonth()]}` }
export const hLabel = (hhmm: string) => hhmm.replace(':', 'h')
