import { useEffect, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db, type Lesson, type Subject } from '../db/db'
import { useApp, useT } from '../core/i18n'
import { today } from '../core/time'
import { go } from '../core/router'
import { BANK, CATS, LEVELS, type Question } from '../data/questions'
import { Btn, Card, Label, Screen } from '../ui/kit'

const shuffle = <T,>(a: T[]) => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]] } return b }

/** Questions tirées du journal de cours. */
function journalQuestions(lessons: Lesson[], subjects: Subject[]): Question[] {
  const out: Question[] = []
  const allTerms = [...new Set(lessons.flatMap((l) => l.keywords.map((k) => k.term)))]
  for (const l of lessons) {
    const own = new Set(l.keywords.map((k) => k.term))
    const others = allTerms.filter((t) => !own.has(t))
    const subj = subjects.find((s) => s.id === l.subjectId)
    l.keywords.forEach((k, i) => {
      if (others.length >= 3)
        out.push({ id: `j${l.id}a${i}`, cat: 'journal', level: 1, answer: 0,
          fr: `Leçon « ${l.title} » (${subj?.fr ?? ''}) : quel mot-clé en fait partie ?`, ru: `Тема «${l.title}» (${subj?.ru ?? ''}): какое ключевое слово к ней относится?`,
          options: [[k.term, k.term], ...shuffle(others).slice(0, 3).map((t): [string, string] => [t, t])] })
      const wrongSubj = shuffle(subjects.filter((s) => s.id !== l.subjectId)).slice(0, 3)
      if (subj && wrongSubj.length === 3)
        out.push({ id: `j${l.id}c${i}`, cat: 'journal', level: 1, answer: 0,
          fr: `Dans quelle matière as-tu vu « ${k.term} » ?`, ru: `На каком предмете было «${k.term}»?`,
          options: [[subj.fr, subj.ru], ...wrongSubj.map((s): [string, string] => [s.fr, s.ru])] })
      if (k.def && allTerms.length >= 4)
        out.push({ id: `j${l.id}b${i}`, cat: 'journal', level: 2, answer: 0,
          fr: `Quel terme correspond à : « ${k.def} » ?`, ru: `Какой термин соответствует: «${k.def}»?`,
          options: [[k.term, k.term], ...shuffle(allTerms.filter((t) => t !== k.term)).slice(0, 3).map((t): [string, string] => [t, t])] })
    })
  }
  return out
}

export function QuizHome() {
  const tr = useT()
  const { lang } = useApp()
  const [cat, setCat] = useState('mix')
  const [level, setLevel] = useState(0)
  const [n, setN] = useState(5)
  const mistakes = useLiveQuery(() => db.mistakes.count(), []) ?? 0
  const last = useLiveQuery(() => db.attempts.orderBy('at').reverse().limit(5).toArray(), []) ?? []
  const L = (x: { fr: string; ru: string }) => (lang === 'ru' ? x.ru : x.fr)
  return (
    <Screen sub={tr('Quiz flash', 'Экспресс-тест')} title={tr('Entraînement', 'Тренировка')}>
      <Card>
        <Label>{tr('Thème', 'Тема')}</Label>
        <div className="grid gap-2">
          {CATS.map((c) => (
            <button key={c.id} onClick={() => setCat(c.id)} className={`rounded-xl border px-3 min-h-12 text-left flex justify-between items-center ${cat === c.id ? 'border-gold bg-gold/10' : 'border-line'}`}>
              <span>{L(c)}</span>
              {c.id === 'mistakes' && <span className={`text-sm ${mistakes ? 'text-alert' : 'text-mute'}`}>{mistakes}</span>}
              {c.id !== 'mistakes' && c.id !== 'mix' && <span className="text-xs text-mute">{lang === 'ru' ? c.fr : c.ru}</span>}
            </button>
          ))}
        </div>
      </Card>
      <Card>
        <Label>{tr('Niveau', 'Уровень')}</Label>
        <div className="grid grid-cols-4 gap-2">
          {LEVELS.map((l) => <button key={l.id} onClick={() => setLevel(l.id)} className={`rounded-xl border min-h-12 text-sm ${level === l.id ? 'border-gold bg-gold/10' : 'border-line'}`}>{L(l)}</button>)}
        </div>
        <Label><span className="block mt-4">{tr('Questions', 'Вопросов')}</span></Label>
        <div className="grid grid-cols-2 gap-2">
          {[3, 5].map((x) => <button key={x} onClick={() => setN(x)} className={`rounded-xl border min-h-12 ${n === x ? 'border-gold bg-gold/10' : 'border-line'}`}>{x}</button>)}
        </div>
      </Card>
      <Btn v="primary" big onClick={() => go(`/quiz/run?cat=${cat}&level=${level}&n=${n}`)}>{tr('Lancer', 'Начать')}</Btn>
      {last.length > 0 && (
        <Card>
          <Label>{tr('Derniers scores', 'Последние результаты')}</Label>
          {last.map((a) => (
            <div key={a.id} className="flex justify-between text-sm min-h-9 items-center">
              <span className="text-mute">{a.date} · {L(CATS.find((c) => c.id === a.category) ?? CATS[0])}</span>
              <span className={a.correct === a.total ? 'text-olive' : ''}>{a.correct}/{a.total}</span>
            </div>
          ))}
        </Card>
      )}
    </Screen>
  )
}

type Item = { q: Question; order: number[] }

export function QuizRun({ q: params }: { q: URLSearchParams }) {
  const tr = useT()
  const { lang, subjects } = useApp()
  const cat = params.get('cat') ?? 'mix', level = Number(params.get('level') ?? 0), n = Number(params.get('n') ?? 5)
  const [items, setItems] = useState<Item[] | null>(null)
  const [i, setI] = useState(0)
  const [picked, setPicked] = useState<number | null>(null)
  const [wrong, setWrong] = useState<Question[]>([])
  const [right, setRight] = useState<string[]>([])

  useEffect(() => {
    (async () => {
      let pool: Question[]
      if (cat === 'mistakes') pool = (await db.mistakes.toArray()).map((m) => m.q)
      else {
        const journal = journalQuestions(await db.lessons.toArray(), subjects)
        pool = cat === 'mix' ? [...BANK, ...journal] : cat === 'journal' ? journal : BANK.filter((x) => x.cat === cat)
        if (level) pool = pool.filter((x) => x.level === level)
      }
      setItems(shuffle(pool).slice(0, n).map((q) => ({ q, order: shuffle(q.options.map((_, k) => k)) })))
    })()
  }, [cat, level, n, subjects])
  if (!items) return null

  if (!items.length) return (
    <Screen sub={tr('Quiz', 'Тест')} title={tr('Pas de questions', 'Нет вопросов')}>
      <Card><p className="text-mute">{cat === 'journal' ? tr('Remplis le journal de cours quelques soirs : les questions viendront de tes mots-clés.', 'Заполни журнал несколько вечеров — вопросы появятся из твоих ключевых слов.') : cat === 'mistakes' ? tr('Aucune erreur à revoir. Bien.', 'Ошибок нет. Хорошо.') : tr('Aucune question pour ce filtre.', 'Нет вопросов по этому фильтру.')}</p></Card>
      <Btn onClick={() => go('/quiz')}>{tr('Retour', 'Назад')}</Btn>
    </Screen>
  )

  if (i >= items.length) {
    const total = items.length, correct = total - wrong.length
    return (
      <Screen sub={tr('Résultat', 'Результат')} title={`${correct} / ${total}`}>
        <Card className={correct === total ? 'border-olive/60' : ''}>
          <p className="text-lg">{correct === total ? tr('Sans faute.', 'Без ошибок.') : tr(`${wrong.length} erreur(s) ajoutée(s) à « Erreurs à revoir ».`, `Ошибок: ${wrong.length} — добавлены в «Работа над ошибками».`)}</p>
        </Card>
        {wrong.map((w) => (
          <Card key={w.id}>
            <div className="text-sm">{lang === 'ru' ? w.ru : w.fr}</div>
            <div className="text-olive mt-1">✓ {opt(w.options[w.answer], lang)}</div>
          </Card>
        ))}
        <Btn v="primary" big onClick={() => go('/today')}>{tr("Retour à Aujourd'hui", 'На главную')}</Btn>
        <Btn onClick={() => go('/quiz')}>{tr('Autre quiz', 'Ещё тест')}</Btn>
      </Screen>
    )
  }

  const { q, order } = items[i]
  const answer = async (k: number) => {
    if (picked !== null) return
    setPicked(k)
    if (k === q.answer) {
      setRight([...right, q.id])
      await db.mistakes.delete(q.id)
    } else {
      setWrong([...wrong, q])
      const m = await db.mistakes.get(q.id)
      await db.mistakes.put({ qid: q.id, q, count: (m?.count ?? 0) + 1, at: Date.now() })
    }
  }
  const next = async () => {
    if (i + 1 >= items.length) {
      const correct = items.length - wrong.length
      await db.attempts.add({ date: today(), at: Date.now(), category: cat, level, total: items.length, correct })
    }
    setPicked(null); setI(i + 1)
  }
  return (
    <Screen sub={`${tr('Question', 'Вопрос')} ${i + 1}/${items.length}`} title="">
      <div className="h-1 rounded bg-line overflow-hidden"><div className="h-full bg-gold" style={{ width: `${(i / items.length) * 100}%` }} /></div>
      <Card>
        <p className="text-lg leading-snug">{lang === 'ru' ? q.ru : q.fr}</p>
        <p className="text-sm text-mute mt-2">{lang === 'ru' ? q.fr : q.ru}</p>
      </Card>
      <div className="grid gap-2">
        {order.map((k) => {
          const state = picked === null ? 'border-line bg-surface' : k === q.answer ? 'border-olive bg-olive/25' : k === picked ? 'border-alert bg-alert/25' : 'border-line bg-surface opacity-40'
          const [fr, ru] = q.options[k]
          return (
            <button key={k} onClick={() => answer(k)} className={`rounded-xl border-2 px-4 py-3 min-h-14 text-left ${state}`}>
              <div>{picked !== null && k === q.answer ? '✓ ' : picked === k ? '✗ ' : ''}{lang === 'ru' ? ru : fr}</div>
              {fr !== ru && <div className="text-sm text-mute">{lang === 'ru' ? fr : ru}</div>}
            </button>
          )
        })}
      </div>
      {picked !== null && (
        <>
          {(q.exFr || q.exRu) && <Card><p className="text-sm">{lang === 'ru' ? q.exRu : q.exFr}</p></Card>}
          <Btn v="primary" big onClick={next}>{i + 1 >= items.length ? tr('Voir le résultat', 'Результат') : tr('Suivante', 'Далее')}</Btn>
        </>
      )}
    </Screen>
  )
}
const opt = (o: [string, string], lang: string) => (lang === 'ru' ? o[1] : o[0])
