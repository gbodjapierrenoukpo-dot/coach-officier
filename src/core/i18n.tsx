import { createContext, useContext } from 'react'
import type { Lang, Settings, Subject } from '../db/db'

export interface Ctx { lang: Lang; settings: Settings; subjects: Subject[] }
export const AppCtx = createContext<Ctx>(null as unknown as Ctx)
export const useApp = () => useContext(AppCtx)

/** tr('texte FR', 'текст RU') — l'interface suit la langue choisie. */
export function useT() {
  const { lang } = useApp()
  return (fr: string, ru: string) => (lang === 'ru' ? ru : fr)
}
export function useSubject() {
  const { subjects, lang } = useApp()
  return (id: string) => {
    const s = subjects.find((x) => x.id === id)
    return { name: s ? (lang === 'ru' ? s.ru : s.fr) : id, other: s ? (lang === 'ru' ? s.fr : s.ru) : '', color: s?.color ?? '#888' }
  }
}
