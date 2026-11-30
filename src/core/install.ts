import { useEffect, useState } from 'react'

// Capture l'invite d'installation (Chrome / Edge / Samsung Internet sur Android) dès le chargement.
interface BIPEvent extends Event { prompt: () => Promise<void>; userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }> }
let deferred: BIPEvent | null = null
const listeners = new Set<() => void>()
addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); deferred = e as BIPEvent; listeners.forEach((f) => f()) })
addEventListener('appinstalled', () => { deferred = null; localStorage.setItem('coach.installed', '1'); listeners.forEach((f) => f()) })

export type Env = 'standalone' | 'prompt' | 'ios-safari' | 'ios-other' | 'inapp' | 'yandex' | 'android-other' | 'desktop'

function detect(): Env {
  const ua = navigator.userAgent
  const standalone = matchMedia('(display-mode: standalone)').matches || (navigator as unknown as { standalone?: boolean }).standalone === true
  if (standalone) return 'standalone'
  if (deferred) return 'prompt'
  const ios = /iPhone|iPad|iPod/.test(ua) || (ua.includes('Mac') && navigator.maxTouchPoints > 1)
  const inapp = /Telegram|FBAN|FBAV|Instagram|VKClient|WhatsApp|Line\/|; wv\)/i.test(ua)
  if (inapp) return 'inapp'
  if (ios) return /CriOS|FxiOS|YaBrowser|EdgiOS/.test(ua) ? 'ios-other' : 'ios-safari'
  if (/YaBrowser/.test(ua)) return 'yandex'
  if (/Android/.test(ua)) return 'android-other'
  return 'desktop'
}

export function useInstall() {
  const [env, setEnv] = useState<Env>(detect)
  useEffect(() => { const f = () => setEnv(detect()); listeners.add(f); return () => { listeners.delete(f) } }, [])
  const install = async () => {
    if (!deferred) return
    await deferred.prompt()
    await deferred.userChoice
    deferred = null
    setEnv(detect())
  }
  return { env, install }
}
