import { useEffect, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, ensureSeed } from './db/db'
import { AppCtx } from './core/i18n'
import { useRoute, go } from './core/router'
import Today from './features/Today'
import { DEFAULT_SUBJECTS } from './data/subjects'
import { WeekView, EntryEdit, SubjectsEdit } from './features/Schedule'
import { JournalHome, JournalEntry, LessonView, ReviewSession } from './features/Journal'
import { QuizHome, QuizRun } from './features/Quiz'
import More from './features/More'
import { DecodingHome, DecodingLevel, DecodingRun } from './features/Decoding'
import { GisHome } from './features/Gis'
import { WebProject } from './features/WebProject'
import { DisciplineHome, WeeklyReview } from './features/Discipline'
import { Stats } from './features/Stats'
import { Notifications } from './features/Notifications'
import { useReminders } from './core/notify'
import type { Settings } from './db/db'

function Reminders({ s }: { s: Settings }) { useReminders(s); return null }

const TABS = [
  { to: '/today', fr: "Aujourd'hui", ru: 'Сегодня', icon: '◉' },
  { to: '/plan', fr: 'Planning', ru: 'Расписание', icon: '▦' },
  { to: '/journal', fr: 'Journal', ru: 'Журнал', icon: '✎' },
  { to: '/quiz', fr: 'Quiz', ru: 'Тест', icon: '◆' },
  { to: '/more', fr: 'Plus', ru: 'Ещё', icon: '☰' },
]

export default function App() {
  const [ready, setReady] = useState(false)
  useEffect(() => { ensureSeed().then(() => setReady(true)) }, [])
  const settings = useLiveQuery(() => db.settings.get('s'), [])
  const subjects = useLiveQuery(async () => {
    const rank = (id: string) => { const i = DEFAULT_SUBJECTS.findIndex((s) => s.id === id); return i < 0 ? 99 : i }
    return (await db.subjects.toArray()).sort((a, b) => rank(a.id) - rank(b.id))
  }, [])
  const { path, q } = useRoute()
  if (!ready || !settings || !subjects) return <div className="h-full grid place-items-center text-mute">…</div>
  const lang = settings.lang
  document.documentElement.lang = lang

  let view
  if (path.startsWith('/plan/entry')) view = <EntryEdit q={q} />
  else if (path.startsWith('/plan/subjects')) view = <SubjectsEdit />
  else if (path.startsWith('/plan')) view = <WeekView q={q} />
  else if (path.startsWith('/journal/new')) view = <JournalEntry q={q} />
  else if (path.startsWith('/journal/lesson')) view = <LessonView q={q} />
  else if (path.startsWith('/review')) view = <ReviewSession />
  else if (path.startsWith('/journal')) view = <JournalHome />
  else if (path.startsWith('/quiz/run')) view = <QuizRun q={q} />
  else if (path.startsWith('/quiz')) view = <QuizHome />
  else if (path.startsWith('/more')) view = <More />
  else if (path.startsWith('/decoding/level')) view = <DecodingLevel q={q} />
  else if (path.startsWith('/decoding/run')) view = <DecodingRun q={q} />
  else if (path.startsWith('/decoding')) view = <DecodingHome />
  else if (path.startsWith('/gis')) view = <GisHome />
  else if (path.startsWith('/web')) view = <WebProject />
  else if (path.startsWith('/discipline')) view = <DisciplineHome />
  else if (path.startsWith('/weekly')) view = <WeeklyReview />
  else if (path.startsWith('/stats')) view = <Stats />
  else if (path.startsWith('/notifications')) view = <Notifications />
  else view = <Today />

  const MORE = ['/decoding', '/gis', '/web', '/discipline', '/weekly', '/stats', '/notifications']
  const active = TABS.find((t) => path.startsWith(t.to) || (t.to === '/journal' && path.startsWith('/review')) || (t.to === '/more' && MORE.some((x) => path.startsWith(x))))?.to ?? '/today'
  return (
    <AppCtx.Provider value={{ lang, settings, subjects }}>
      <Reminders s={settings} />
      <main>{view}</main>
      <nav className="fixed bottom-0 inset-x-0 bg-bg/95 backdrop-blur border-t border-line safe-bottom z-20">
        <div className="max-w-lg mx-auto grid grid-cols-5">
          {TABS.map((t) => (
            <button key={t.to} onClick={() => go(t.to)} className={`py-2 flex flex-col items-center gap-0.5 ${active === t.to ? 'text-gold' : 'text-mute'}`}>
              <span className="text-lg leading-none">{t.icon}</span>
              <span className="text-[11px]">{lang === 'ru' ? t.ru : t.fr}</span>
            </button>
          ))}
        </div>
      </nav>
    </AppCtx.Provider>
  )
}
