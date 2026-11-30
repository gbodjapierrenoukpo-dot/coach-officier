import { useState } from 'react'
import { useInstall } from '../core/install'
import { useT } from '../core/i18n'
import { Btn, Card, Label } from './kit'

/** Carte d'installation : bouton natif si possible, sinon instructions adaptées au téléphone. */
export function InstallCard({ always }: { always?: boolean }) {
  const tr = useT()
  const { env, install } = useInstall()
  const [hidden, setHidden] = useState(() => !always && sessionStorage.getItem('coach.hideInstall') === '1')
  if (env === 'standalone') return always ? <Card><Label>{tr('Application', 'Приложение')}</Label><p className="text-olive">{tr('✓ Installée sur ce téléphone.', '✓ Установлено на этом телефоне.')}</p></Card> : null
  if (hidden || (!always && env === 'desktop')) return null

  const steps: Record<string, [string, string]> = {
    prompt: ['', ''],
    'ios-safari': ['Touche le bouton Partager (carré avec une flèche ↑) en bas, puis « Sur l’écran d’accueil », puis « Ajouter ».', 'Нажми «Поделиться» (квадрат со стрелкой ↑) внизу, затем «На экран "Домой"» и «Добавить».'],
    'ios-other': ['Sur iPhone, l’installation se fait avec Safari. Copie l’adresse, ouvre-la dans Safari, puis Partager › « Sur l’écran d’accueil ».', 'На iPhone установка возможна через Safari. Скопируй адрес, открой в Safari, затем «Поделиться» › «На экран "Домой"».'],
    inapp: ['Tu es dans le navigateur d’une messagerie (Telegram, VK…). Touche ⋮ ou ··· puis « Ouvrir dans le navigateur » (Chrome), et installe depuis là.', 'Ты во встроенном браузере мессенджера (Telegram, VK…). Нажми ⋮ или ··· → «Открыть в браузере» (Chrome) и установи оттуда.'],
    yandex: ['Yandex Browser crée souvent un simple raccourci. Ouvre l’adresse dans Google Chrome : le bouton « Installer » apparaîtra ici.', 'Яндекс Браузер часто создаёт простой ярлык. Открой адрес в Google Chrome — здесь появится кнопка «Установить».'],
    'android-other': ['Ouvre l’adresse dans Google Chrome. Puis menu ⋮ › « Installer l’application » (pas « Ajouter à l’écran d’accueil »). Si le bouton n’apparaît pas, recharge la page une fois.', 'Открой адрес в Google Chrome. Затем меню ⋮ › «Установить приложение» (не «Добавить на главный экран»). Если кнопки нет — обнови страницу.'],
    desktop: ['Ouvre cette adresse sur ton téléphone pour installer l’app.', 'Открой этот адрес на телефоне, чтобы установить приложение.'],
  }
  const [fr, ru] = steps[env]
  return (
    <Card className="border-gold/40">
      <Label>{tr('Installer l’application', 'Установить приложение')}</Label>
      {env === 'prompt' ? (
        <Btn v="primary" big onClick={install}>{tr('Installer sur ce téléphone', 'Установить на телефон')}</Btn>
      ) : (
        <p className="text-sm leading-relaxed">{tr(fr, ru)}</p>
      )}
      {(env === 'ios-other' || env === 'inapp' || env === 'yandex' || env === 'android-other') && (
        <Btn className="mt-3" onClick={() => navigator.clipboard?.writeText(location.href.split('#')[0]).then(() => alert(tr('Adresse copiée.', 'Адрес скопирован.')))}>{tr('Copier l’adresse', 'Скопировать адрес')}</Btn>
      )}
      {!always && <button className="text-xs text-mute mt-3" onClick={() => { sessionStorage.setItem('coach.hideInstall', '1'); setHidden(true) }}>{tr('Plus tard', 'Позже')}</button>}
    </Card>
  )
}
