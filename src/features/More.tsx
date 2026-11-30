import { useRef } from 'react'
import { db, exportAll, importAll, type Settings } from '../db/db'
import { useApp, useT } from '../core/i18n'
import { today } from '../core/time'
import { Btn, Card, Label, Screen, Field, inputCls } from '../ui/kit'
import { InstallCard } from '../ui/InstallCard'
import { go } from '../core/router'

const MODULES: [string, string, string, string][] = [
  ['/decoding', '◈', 'Déchiffrement topographique', 'Топографическое дешифрирование'],
  ['/gis', '⌖', 'SIG — QGIS · ArcGIS · Панорама', 'ГИС — QGIS · ArcGIS · Панорама'],
  ['/web', '⌘', 'Projet Web / IA (week-end)', 'Проект Web / ИИ (выходные)'],
  ['/discipline', '▲', 'Discipline & leadership', 'Дисциплина и лидерство'],
  ['/weekly', '☷', 'Bilan hebdomadaire', 'Итоги недели'],
  ['/stats', '▮', 'Statistiques', 'Статистика'],
  ['/notifications', '◔', 'Notifications & alarmes', 'Уведомления и будильники'],
]

export default function More() {
  const tr = useT()
  const { settings, lang } = useApp()
  const file = useRef<HTMLInputElement>(null)
  const set = (p: Partial<Settings>) => db.settings.update('s', p)

  const doExport = async () => {
    const blob = new Blob([JSON.stringify(await exportAll(), null, 2)], { type: 'application/json' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `coach-officier-${today()}.json`
    a.click()
    URL.revokeObjectURL(a.href)
  }
  const doImport = async (f: File) => {
    if (!confirm(tr('Remplacer toutes les données actuelles par ce fichier ?', 'Заменить все текущие данные данными из файла?'))) return
    try { await importAll(JSON.parse(await f.text())); alert(tr('Import réussi.', 'Импорт выполнен.')) }
    catch (e) { alert(tr('Fichier invalide : ', 'Неверный файл: ') + (e as Error).message) }
  }

  return (
    <Screen sub={tr('Modules et réglages', 'Модули и настройки')} title={tr('Plus', 'Ещё')}>
      <div className="grid gap-2">
        {MODULES.map(([to, icon, fr, ru]) => (
          <button key={to} onClick={() => go(to)} className="flex items-center gap-4 rounded-2xl bg-surface border border-line px-4 min-h-14 text-left active:bg-surface2">
            <span className="text-gold text-xl w-6 text-center">{icon}</span>
            <span className="min-w-0"><span className="block">{lang === 'ru' ? ru : fr}</span></span>
            <span className="ml-auto text-mute">›</span>
          </button>
        ))}
      </div>

      <InstallCard always />

      <Card>
        <Label>{tr('Langue', 'Язык')}</Label>
        <div className="grid grid-cols-2 gap-2">
          <Btn v={lang === 'fr' ? 'primary' : 'secondary'} onClick={() => set({ lang: 'fr' })}>Français</Btn>
          <Btn v={lang === 'ru' ? 'primary' : 'secondary'} onClick={() => set({ lang: 'ru' })}>Русский</Btn>
        </div>
      </Card>

      <Card className="space-y-3">
        <Label>{tr('Rythme', 'Режим')}</Label>
        <div className="grid grid-cols-2 gap-2">
          <Field label={tr('Réveil lun–sam', 'Подъём пн–сб')}><input type="time" className={inputCls} value={settings.wakeWeekday} onChange={(e) => set({ wakeWeekday: e.target.value })} /></Field>
          <Field label={tr('Réveil dimanche', 'Подъём вс')}><input type="time" className={inputCls} value={settings.wakeSunday} onChange={(e) => set({ wakeSunday: e.target.value })} /></Field>
        </div>
        <Field label={tr('Coucher (max 22h15)', 'Отбой (не позже 22:15)')}>
          <input type="time" max="22:15" className={inputCls} value={settings.bedtime} onChange={(e) => set({ bedtime: e.target.value > '22:15' ? '22:15' : e.target.value })} />
        </Field>
        <Field label={tr('Un jour de sport de référence (l’alternance part de là)', 'Опорный день спорта (от него идёт чередование)')}>
          <input type="date" className={inputCls} value={settings.sportAnchor} onChange={(e) => e.target.value && set({ sportAnchor: e.target.value })} />
        </Field>
        <Field label={tr('Nom du créneau 16h–18h (FR)', 'Название занятий 16–18 (FR)')}><input className={inputCls} value={settings.slotLabelFr} onChange={(e) => set({ slotLabelFr: e.target.value })} /></Field>
        <Field label={tr('Nom du créneau 16h–18h (RU)', 'Название занятий 16–18 (RU)')}><input className={inputCls} value={settings.slotLabelRu} onChange={(e) => set({ slotLabelRu: e.target.value })} /></Field>
        <p className="text-xs text-mute">{tr('Fixe : cours 9h–14h, pause 14h–16h, sport 19h–21h (jamais le dimanche), dimanche 14h–20h bloqué, lecture 21h15, rappels 21h45 et 22h00.', 'Неизменно: занятия 9–14, перерыв 14–16, спорт 19–21 (не в воскресенье), вс 14–20 занято, чтение 21:15, напоминания 21:45 и 22:00.')}</p>
      </Card>

      <Card className="space-y-2">
        <Label>{tr('Mes données', 'Мои данные')}</Label>
        <p className="text-sm text-mute">{tr('Tout reste sur ce téléphone. Exporte une sauvegarde chaque dimanche.', 'Все данные хранятся на телефоне. Делай резервную копию каждое воскресенье.')}</p>
        <Btn onClick={doExport}>{tr('Exporter (JSON)', 'Экспорт (JSON)')}</Btn>
        <Btn onClick={() => file.current?.click()}>{tr('Importer (JSON)', 'Импорт (JSON)')}</Btn>
        <input ref={file} type="file" accept="application/json,.json" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) doImport(f); e.target.value = '' }} />
      </Card>

      <Card>
        <Label>{tr('À propos', 'О приложении')}</Label>
        <p className="text-sm text-mute">{tr('Signes et images du module Déchiffrement : dessins originaux simplifiés, à vérifier avec le recueil officiel des signes conventionnels.', 'Знаки и снимки модуля «Дешифрирование» — упрощённые авторские рисунки; сверяй с официальным сборником условных знаков.')}</p>
      </Card>
      <p className="text-center text-xs text-mute py-2">Coach Officier · v1.0</p>
    </Screen>
  )
}
