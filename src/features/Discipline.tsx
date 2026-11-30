import { useEffect, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, patchDay, emptyDay, type DayLog, type Discipline as Disc } from '../db/db'
import { useApp, useT } from '../core/i18n'
import { today, addDays, mondayOf, shortDate, dayName, toMin, parseIso } from '../core/time'
import { go } from '../core/router'
import { Btn, Card, Label, Screen, Check, inputCls } from '../ui/kit'

type Txt = [string, string]
// Défis quotidiens de posture et de communication — un par jour, en rotation.
export const CHALLENGES: Txt[] = [
  ['Tiens-toi droit, épaules basses, à chaque entrée dans une salle.', 'Входя в аудиторию, держи спину прямо, плечи опущены.'],
  ['Regarde ton interlocuteur dans les yeux pendant toute une réponse.', 'Смотри собеседнику в глаза весь ответ.'],
  ['Réponds à un supérieur en une phrase claire, sans « euh ».', 'Отвечай старшему одной чёткой фразой, без «э-э».'],
  ['Parle 10 % plus lentement que d’habitude toute la journée.', 'Весь день говори на 10 % медленнее.'],
  ['Pose une question précise à un enseignant.', 'Задай преподавателю один точный вопрос.'],
  ['Pas de téléphone pendant les pauses du matin.', 'Без телефона на утренних перерывах.'],
  ['Salue le premier, nettement, chaque personne croisée.', 'Здоровайся первым и чётко с каждым.'],
  ['Reformule une consigne avant de l’exécuter.', 'Повтори своими словами задачу перед выполнением.'],
  ['Une fois aujourd’hui : dis « non » calmement et explique pourquoi.', 'Один раз сегодня: спокойно скажи «нет» и объясни почему.'],
  ['Écoute sans interrompre jusqu’au bout, trois fois.', 'Трижды выслушай до конца, не перебивая.'],
  ['Tenue impeccable : vérifie-la devant un miroir avant de sortir.', 'Безупречный внешний вид: проверь у зеркала перед выходом.'],
  ['Prends la parole en premier lors d’un travail de groupe.', 'Возьми слово первым в групповой работе.'],
  ['Félicite précisément un camarade pour un travail bien fait.', 'Конкретно похвали товарища за хорошую работу.'],
  ['Respire 4 s – bloque 4 s – expire 4 s avant chaque réponse orale.', 'Вдох 4 с – пауза 4 с – выдох 4 с перед устным ответом.'],
  ['Arrive 5 minutes en avance à chaque cours.', 'Приходи на каждое занятие за 5 минут.'],
  ['Aucune plainte à voix haute aujourd’hui.', 'Сегодня ни одной жалобы вслух.'],
  ['Explique une notion du cours à un camarade en 1 minute.', 'Объясни товарищу тему занятия за 1 минуту.'],
  ['Mains immobiles quand tu parles debout.', 'Стоя и говоря, держи руки спокойно.'],
  ['Note une décision difficile et tiens-la jusqu’au soir.', 'Запиши трудное решение и держи его до вечера.'],
  ['Demande un retour honnête sur ta façon de commander.', 'Попроси честный отзыв о том, как ты руководишь.'],
  ['Corrige une erreur avec calme, sans hausser le ton.', 'Исправь ошибку спокойно, не повышая голос.'],
  ['Parle uniquement russe toute la journée, même entre amis.', 'Весь день говори только по-русски, даже с друзьями.'],
  ['Termine une tâche commencée avant d’en commencer une autre.', 'Закончи начатое, прежде чем браться за новое.'],
  ['Prépare ta tenue et ton sac la veille, avant 21h.', 'Подготовь форму и сумку с вечера, до 21:00.'],
  ['Remercie un enseignant de façon précise.', 'Конкретно поблагодари преподавателя.'],
  ['Annonce une heure et tiens-la à la minute près.', 'Назови время и уложись в него минута в минуту.'],
  ['Garde le silence 10 s avant de répondre à une provocation.', 'Перед ответом на провокацию выдержи 10 секунд.'],
  ['Prends une initiative utile sans qu’on te la demande.', 'Прояви полезную инициативу без просьбы.'],
]
export function challengeOf(d: string) {
  const start = new Date(parseIso(d).getFullYear(), 0, 0).getTime()
  const n = Math.floor((parseIso(d).getTime() - start) / 86400000)
  return CHALLENGES[n % CHALLENGES.length]
}

const Q: { k: 'word' | 'calm'; q: Txt }[] = [
  { k: 'word', q: ['Ai-je tenu ma parole ?', 'Сдержал ли я слово?'] },
  { k: 'calm', q: ['Ai-je gardé mon sang-froid ?', 'Сохранил ли я хладнокровие?'] },
]
const ANS: Txt[] = [['Non', 'Нет'], ['En partie', 'Отчасти'], ['Oui', 'Да']]

export function DisciplineHome() {
  const tr = useT()
  const { lang } = useApp()
  const d = today()
  const log = useLiveQuery(() => db.days.get(d), [d])
  const week = useLiveQuery(() => db.days.where('date').between(addDays(d, -6), d, true, true).toArray(), [d]) ?? []
  const [draft, setDraft] = useState<Partial<Disc>>({})
  useEffect(() => { if (log?.discipline) setDraft(log.discipline) }, [log?.discipline])
  const L = (t: Txt) => (lang === 'ru' ? t[1] : t[0])
  const ch = challengeOf(d)
  const l = log ?? emptyDay(d)
  const complete = draft.word !== undefined && draft.calm !== undefined && (draft.firmer ?? '').trim().length > 0
  const save = async () => { await patchDay(d, { discipline: { word: draft.word!, calm: draft.calm!, firmer: draft.firmer!.trim(), note: draft.note, at: Date.now() } }); go('/today') }

  return (
    <Screen sub={tr('Module 8', 'Модуль 8')} title={tr('Discipline & leadership', 'Дисциплина и лидерство')}>
      <Card className="border-gold/40">
        <Label>{tr('Défi du jour', 'Вызов дня')}</Label>
        <p className="text-lg leading-snug">{L(ch)}</p>
        <p className="text-sm text-mute mt-1 mb-2">{lang === 'ru' ? ch[0] : ch[1]}</p>
        <Check on={!!l.challengeDone} onClick={() => patchDay(d, { challengeDone: !l.challengeDone })}>{tr('Défi relevé', 'Вызов выполнен')}</Check>
      </Card>

      <Card className="space-y-4">
        <Label>{tr('Journal du soir', 'Вечерний журнал')} {l.discipline && <span className="text-olive">· {tr('fait', 'заполнен')}</span>}</Label>
        {Q.map(({ k, q }) => (
          <div key={k}>
            <p className="mb-2">{L(q)}</p>
            <div className="grid grid-cols-3 gap-2">
              {ANS.map((a, v) => <Btn key={v} v={draft[k] === v ? 'primary' : 'secondary'} onClick={() => setDraft({ ...draft, [k]: v as 0 | 1 | 2 })}>{L(a)}</Btn>)}
            </div>
          </div>
        ))}
        <div>
          <p className="mb-2">{tr('Où dois-je être plus ferme ?', 'Где мне нужно быть твёрже?')}</p>
          <textarea className={`${inputCls} py-2`} rows={2} value={draft.firmer ?? ''} onChange={(e) => setDraft({ ...draft, firmer: e.target.value })}
            placeholder={tr('Une situation précise, une action pour demain', 'Конкретная ситуация и действие на завтра')} />
        </div>
        <Btn v="primary" big disabled={!complete} onClick={save}>{tr('Valider le journal', 'Сохранить журнал')}</Btn>
      </Card>

      <Card>
        <Label>{tr('7 derniers jours', 'Последние 7 дней')}</Label>
        <div className="grid grid-cols-7 gap-1 text-center text-xs">
          {Array.from({ length: 7 }, (_, i) => addDays(d, i - 6)).map((x) => {
            const w = week.find((y) => y.date === x)
            const sc = w?.discipline ? w.discipline.word + w.discipline.calm : null
            return (
              <div key={x}>
                <div className="text-mute">{dayName(x, lang).slice(0, 2)}</div>
                <div className={`mt-1 rounded-lg py-2 ${sc === null ? 'bg-line/50' : sc >= 4 ? 'bg-olive/60' : sc >= 2 ? 'bg-gold/40' : 'bg-alert/40'}`}>{sc ?? '·'}</div>
                <div className="mt-1">{w?.challengeDone ? '★' : ''}</div>
              </div>
            )
          })}
        </div>
        <p className="text-xs text-mute mt-2">{tr('Score parole + sang-froid sur 4 · ★ défi relevé', 'Баллы слово + хладнокровие из 4 · ★ вызов')}</p>
      </Card>
      <Btn onClick={() => go('/weekly')}>{tr('Bilan hebdomadaire', 'Итоги недели')}</Btn>
    </Screen>
  )
}

export interface WeekStats { days: number; bedOk: number; bedLogged: number; reading: number; quizzes: number; quizAvg: number | null; lessons: number; reviewsOk: number; reviewsTotal: number; disc: number | null; challenges: number }
export async function weekStats(monday: string, bedtime: string): Promise<WeekStats> {
  const end = addDays(monday, 6)
  const [days, attempts, lessons, reviews] = await Promise.all([
    db.days.where('date').between(monday, end, true, true).toArray(),
    db.attempts.where('date').between(monday, end, true, true).toArray(),
    db.lessons.where('date').between(monday, end, true, true).toArray(),
    db.reviews.where('due').between(monday, end, true, true).toArray(),
  ])
  const bedLogged = days.filter((x) => x.bedAt)
  const discs = days.filter((x) => x.discipline).map((x) => x.discipline!.word + x.discipline!.calm)
  const sumQ = attempts.reduce((a, x) => a + x.total, 0)
  return {
    days: days.length,
    bedLogged: bedLogged.length,
    bedOk: bedLogged.filter((x) => onTime(x, bedtime)).length,
    reading: days.filter((x) => x.reading).length,
    quizzes: attempts.length,
    quizAvg: sumQ ? Math.round((attempts.reduce((a, x) => a + x.correct, 0) / sumQ) * 100) : null,
    lessons: lessons.length,
    reviewsOk: reviews.filter((r) => r.done && r.result === 'ok').length,
    reviewsTotal: reviews.filter((r) => r.done).length,
    disc: discs.length ? Math.round((discs.reduce((a, b) => a + b, 0) / (discs.length * 4)) * 100) : null,
    challenges: days.filter((x) => x.challengeDone).length,
  }
}
/** Couché à l'heure : entre 18h et l'heure limite (après minuit = en retard). */
export const onTime = (x: DayLog, bedtime: string) => !!x.bedAt && toMin(x.bedAt) >= toMin('18:00') && toMin(x.bedAt) <= toMin(bedtime)

export function WeeklyReview() {
  const tr = useT()
  const { lang, settings } = useApp()
  const d = today()
  // Le dimanche : bilan de la semaine qui se termine. Sinon : semaine précédente.
  const monday = dayName(d, 'fr') === 'Dimanche' ? mondayOf(d) : addDays(mondayOf(d), -7)
  const stats = useLiveQuery(() => weekStats(monday, settings.bedtime), [monday, settings.bedtime])
  const saved = useLiveQuery(() => db.weeks.get(monday), [monday])
  const [f, setF] = useState({ win: '', lesson: '', priority: '' })
  useEffect(() => { if (saved) setF({ win: saved.win, lesson: saved.lesson, priority: saved.priority }) }, [saved])
  if (!stats) return null
  const row = (label: string, v: string, good?: boolean) => (
    <div className="flex justify-between min-h-9 items-center"><span className="text-mute">{label}</span><span className={good === undefined ? '' : good ? 'text-olive' : 'text-alert'}>{v}</span></div>
  )
  const ok = f.win.trim() && f.lesson.trim() && f.priority.trim()
  return (
    <Screen sub={`${shortDate(monday, lang)} – ${shortDate(addDays(monday, 6), lang)}`} title={tr('Bilan de la semaine', 'Итоги недели')}>
      <Card>
        <Label>{tr('Les faits', 'Факты')}</Label>
        {row(tr('Coucher à l’heure', 'Отбой вовремя'), `${stats.bedOk}/${stats.bedLogged || 0}`, stats.bedLogged > 0 && stats.bedOk === stats.bedLogged)}
        {row(tr('Lecture', 'Чтение'), `${stats.reading}/7`, stats.reading >= 6)}
        {row(tr('Quiz faits', 'Тестов'), `${stats.quizzes}${stats.quizAvg !== null ? ` · ${stats.quizAvg} %` : ''}`)}
        {row(tr('Fiches de cours', 'Карточек'), String(stats.lessons))}
        {row(tr('Révisions réussies', 'Успешных повторений'), `${stats.reviewsOk}/${stats.reviewsTotal}`)}
        {row(tr('Discipline (parole + sang-froid)', 'Дисциплина (слово + хладнокровие)'), stats.disc !== null ? `${stats.disc} %` : '—', stats.disc !== null ? stats.disc >= 75 : undefined)}
        {row(tr('Défis relevés', 'Вызовов'), `${stats.challenges}/7`)}
      </Card>
      <Card className="space-y-3">
        <Label>{tr('Trois réponses', 'Три ответа')}</Label>
        {([['win', 'Ma victoire de la semaine', 'Моя победа недели'], ['lesson', 'La leçon que je retiens', 'Главный урок'], ['priority', 'Ma priorité n°1 la semaine prochaine', 'Приоритет №1 на следующую неделю']] as const).map(([k, fr, ru]) => (
          <label key={k} className="block"><span className="block text-sm text-mute mb-1">{tr(fr, ru)}</span>
            <textarea rows={2} className={`${inputCls} py-2`} value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} /></label>
        ))}
        <Btn v="primary" big disabled={!ok} onClick={async () => { await db.weeks.put({ monday, ...f, at: Date.now() }); go('/today') }}>{saved ? tr('Mettre à jour', 'Обновить') : tr('Clore la semaine', 'Закрыть неделю')}</Btn>
      </Card>
    </Screen>
  )
}
