import { useState } from 'react'
import { db } from '../db/db'
import { useApp, useT } from '../core/i18n'
import { REMINDERS, buildIcs } from '../core/notify'
import { today } from '../core/time'
import { Btn, Card, Label, Screen } from '../ui/kit'

const DAYS_FR = ['L', 'M', 'M', 'J', 'V', 'S', 'D'], DAYS_RU = ['П', 'В', 'С', 'Ч', 'П', 'С', 'В']

export function Notifications() {
  const tr = useT()
  const { settings, lang } = useApp()
  const supported = typeof Notification !== 'undefined'
  const [perm, setPerm] = useState(supported ? Notification.permission : 'denied')

  const enable = async () => {
    if (!supported) return
    const p = await Notification.requestPermission()
    setPerm(p)
    await db.settings.update('s', { notif: p === 'granted' })
    if (p === 'granted') (await navigator.serviceWorker?.ready)?.showNotification(tr('Notifications activées', 'Уведомления включены'), { body: tr('Les rappels s’afficheront ici.', 'Напоминания будут приходить сюда.'), icon: './icon-192.png' })
  }
  const download = () => {
    const blob = new Blob([buildIcs(settings)], { type: 'text/calendar;charset=utf-8' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `coach-officier-rappels-${today()}.ics`
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 2000)
  }
  const D = lang === 'ru' ? DAYS_RU : DAYS_FR

  return (
    <Screen sub={tr('Module 10', 'Модуль 10')} title={tr('Notifications', 'Уведомления')}>
      <Card className="border-gold/40 space-y-2">
        <Label>{tr('1 · Alarmes fiables (recommandé)', '1 · Надёжные будильники (рекомендуется)')}</Label>
        <p className="text-sm">{tr('Ajoute les rappels au calendrier du téléphone : ils sonnent même app fermée, sans internet.', 'Добавь напоминания в календарь телефона: они сработают даже при закрытом приложении и без интернета.')}</p>
        <Btn v="primary" big onClick={download}>{tr('Télécharger le calendrier (.ics)', 'Скачать календарь (.ics)')}</Btn>
        <ul className="text-sm text-mute space-y-1 list-disc pl-5">
          <li>{tr('iPhone : ouvre le fichier › « Ajouter tout ».', 'iPhone: открой файл › «Добавить все».')}</li>
          <li>{tr('Android : ouvre le fichier avec ton app Calendrier (Samsung, Xiaomi…). Avec Google Agenda : sur ordinateur, calendar.google.com › Paramètres › Importer.', 'Android: открой файл приложением «Календарь» (Samsung, Xiaomi…). Для Google Календаря: на компьютере calendar.google.com › Настройки › Импорт.')}</li>
          <li>{tr('Si tu corriges le sport ou changes tes heures : supprime l’ancien calendrier et réimporte.', 'Если изменишь спорт или время — удали старые события и импортируй заново.')}</li>
        </ul>
      </Card>

      <Card className="space-y-2">
        <Label>{tr('2 · Notifications de l’app', '2 · Уведомления приложения')}</Label>
        <p className="text-sm text-mute">{tr('Elles s’affichent quand l’app est ouverte ou vient d’être utilisée. Sans serveur, le téléphone ne garantit pas leur envoi app fermée : garde le calendrier comme filet de sécurité.', 'Приходят, пока приложение открыто или недавно использовалось. Без сервера доставка при закрытом приложении не гарантирована — оставь календарь как страховку.')}</p>
        {!supported ? <p className="text-sm text-alert">{tr('Non disponible ici. Sur iPhone : installe d’abord l’app sur l’écran d’accueil.', 'Здесь недоступно. На iPhone сначала установи приложение на экран «Домой».')}</p>
          : perm === 'granted' ? (
            <Btn v={settings.notif ? 'secondary' : 'primary'} onClick={() => db.settings.update('s', { notif: !settings.notif })}>{settings.notif ? tr('✓ Activées — désactiver', '✓ Включены — выключить') : tr('Activer', 'Включить')}</Btn>
          ) : perm === 'denied' ? <p className="text-sm text-alert">{tr('Bloquées : autorise-les dans les réglages du navigateur pour ce site.', 'Заблокированы: разреши их в настройках браузера для этого сайта.')}</p>
          : <Btn v="primary" onClick={enable}>{tr('Autoriser les notifications', 'Разрешить уведомления')}</Btn>}
      </Card>

      <Card>
        <Label>{tr('Rappels programmés', 'Запланированные напоминания')}</Label>
        {REMINDERS.map((r) => (
          <div key={r.id} className="flex items-center gap-3 min-h-11 border-t border-line first:border-0">
            <span className="tnum w-12 text-gold">{r.time(settings)}</span>
            <span className="flex-1 min-w-0 truncate">{lang === 'ru' ? r.title[1] : r.title[0]}</span>
            <span className="text-xs text-mute tnum">{r.days.length === 7 ? tr('tous les jours', 'ежедневно') : r.days.map((x) => D[x]).join(' ')}</span>
          </div>
        ))}
        <p className="text-xs text-mute mt-2">{tr('Dans l’app, seul le check-in de l’heure de fin choisie est envoyé ; le calendrier contient les deux (16h et 18h), plus le sport (18h45) et le créneau du dimanche.', 'В приложении приходит только отметка выбранного конца дня; в календаре — обе (16:00 и 18:00), а также спорт (18:45) и воскресное время.')}</p>
      </Card>
    </Screen>
  )
}
