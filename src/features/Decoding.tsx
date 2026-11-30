import { useMemo, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../db/db'
import { useApp, useT } from '../core/i18n'
import { go } from '../core/router'
import { LEVELS, PASS, isVis, type DQ, type Txt, type Vis } from '../data/decoding'
import { Scene } from '../data/scenes'
import { Btn, Card, Label, Screen } from '../ui/kit'

const shuffle = <T,>(a: T[]) => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]] } return b }

export function DecodingHome() {
  const tr = useT()
  const { lang } = useApp()
  const prog = useLiveQuery(() => db.decoding.toArray(), []) ?? []
  const passed = (n: number) => prog.find((p) => p.level === n)?.passed ?? false
  const pct = Math.round((prog.filter((p) => p.passed).length / LEVELS.length) * 100)
  return (
    <Screen sub={tr('Module 5', 'Модуль 5')} title={tr('Déchiffrement', 'Дешифрирование')}>
      <Card>
        <div className="flex justify-between items-baseline"><Label>{tr('Progression', 'Прогресс')}</Label><span className="text-gold font-semibold">{pct} %</span></div>
        <div className="h-2 rounded bg-line overflow-hidden"><div className="h-full bg-gold" style={{ width: `${pct}%` }} /></div>
        <p className="text-sm text-mute mt-2">{tr('Validation à 80 % pour débloquer le niveau suivant.', 'Зачёт от 80 % открывает следующий уровень.')}</p>
      </Card>
      {LEVELS.map((l) => {
        const p = prog.find((x) => x.level === l.n)
        const locked = l.n > 1 && !passed(l.n - 1)
        return (
          <button key={l.n} disabled={locked} onClick={() => go(`/decoding/level?n=${l.n}`)}
            className={`w-full text-left rounded-2xl border p-4 flex items-center gap-4 ${p?.passed ? 'border-olive/60 bg-surface' : locked ? 'border-line bg-surface opacity-50' : 'border-gold/50 bg-surface2'}`}>
            <span className={`size-11 rounded-full grid place-items-center text-lg font-semibold shrink-0 ${p?.passed ? 'bg-olive text-bg' : 'bg-line'}`}>{p?.passed ? '✓' : locked ? '🔒' : l.n}</span>
            <span className="min-w-0">
              <span className="block font-semibold">{lang === 'ru' ? l.title[1] : l.title[0]}</span>
              <span className="block text-sm text-mute">{lang === 'ru' ? l.title[0] : l.title[1]}{p ? ` · ${tr('meilleur', 'лучший')} ${Math.round(p.best * 100)} %` : ''}</span>
            </span>
          </button>
        )
      })}
    </Screen>
  )
}

export function DecodingLevel({ q }: { q: URLSearchParams }) {
  const tr = useT()
  const { lang } = useApp()
  const l = LEVELS.find((x) => x.n === Number(q.get('n'))) ?? LEVELS[0]
  const L = (t: Txt) => (lang === 'ru' ? t[1] : t[0])
  return (
    <Screen sub={`${tr('Niveau', 'Уровень')} ${l.n}`} title={L(l.title)}>
      <Card>
        <Label>{tr('À retenir', 'Запомни')}</Label>
        <ul className="space-y-3">{l.theory.map((t, i) => <li key={i} className="flex gap-3"><span className="text-gold">▸</span><span>{L(t)}<span className="block text-sm text-mute">{lang === 'ru' ? t[0] : t[1]}</span></span></li>)}</ul>
      </Card>
      {l.n === 4 && (
        <Card>
          <Label>{tr('Exemple', 'Пример')}</Label>
          <div className="grid grid-cols-2 gap-2"><Scene id="s1" style="aerial" /><Scene id="s1" style="map" /></div>
          <p className="text-xs text-mute mt-2">{tr('Même scène : cliché (gauche) et carte (droite).', 'Одна сцена: снимок (слева) и карта (справа).')}</p>
        </Card>
      )}
      <Btn v="primary" big onClick={() => go(`/decoding/run?n=${l.n}`)}>{l.n === 5 ? tr('Passer l’examen', 'Сдать экзамен') : tr('S’entraîner', 'Тренировка')} · {l.size} {tr('questions', 'вопросов')}</Btn>
      <Btn v="ghost" onClick={() => go('/decoding')}>{tr('Retour', 'Назад')}</Btn>
    </Screen>
  )
}

export function DecodingRun({ q }: { q: URLSearchParams }) {
  const tr = useT()
  const { lang } = useApp()
  const l = LEVELS.find((x) => x.n === Number(q.get('n'))) ?? LEVELS[0]
  const items = useMemo(() => l.build().slice(0, l.size).map((d) => ({ d, order: shuffle(d.options.map((_, k) => k)) })), [l])
  const [i, setI] = useState(0)
  const [picked, setPicked] = useState<number | null>(null)
  const [score, setScore] = useState(0)
  const [saved, setSaved] = useState<{ ratio: number; passed: boolean } | null>(null)
  const L = (t: Txt) => (lang === 'ru' ? t[1] : t[0])

  if (saved) return (
    <Screen sub={L(l.title)} title={`${score} / ${items.length}`}>
      <Card className={saved.passed ? 'border-olive/60' : 'border-alert/50'}>
        <p className="text-lg">{saved.passed ? tr('Niveau validé.', 'Уровень сдан.') : tr(`Pas encore : il faut ${Math.ceil(PASS * items.length)} bonnes réponses.`, `Пока нет: нужно ${Math.ceil(PASS * items.length)} верных ответов.`)}</p>
        {saved.passed && l.n < 5 && <p className="text-mute mt-1">{tr('Le niveau suivant est débloqué.', 'Следующий уровень открыт.')}</p>}
        {saved.passed && l.n === 5 && <p className="text-gold mt-1">{tr('Parcours de déchiffrement terminé.', 'Курс дешифрирования пройден.')}</p>}
      </Card>
      {!saved.passed && <Btn v="primary" big onClick={() => location.reload()}>{tr('Recommencer', 'Ещё раз')}</Btn>}
      <Btn v={saved.passed ? 'primary' : 'secondary'} big={saved.passed} onClick={() => go('/decoding')}>{tr('Parcours', 'К уровням')}</Btn>
    </Screen>
  )

  const { d, order } = items[i]
  const pick = (k: number) => { if (picked !== null) return; setPicked(k); if (k === 0) setScore(score + 1) }
  const next = async () => {
    if (i + 1 < items.length) { setPicked(null); setI(i + 1); return }
    const ratio = score / items.length, passed = ratio >= PASS
    const prev = await db.decoding.get(l.n)
    await db.decoding.put({ level: l.n, best: Math.max(prev?.best ?? 0, ratio), passed: passed || !!prev?.passed, at: Date.now() })
    setSaved({ ratio, passed })
  }
  const visualOpts = isVis(d.options[0])
  return (
    <Screen sub={`${L(l.title)} · ${i + 1}/${items.length}`} title="">
      <div className="h-1 rounded bg-line overflow-hidden"><div className="h-full bg-gold" style={{ width: `${(i / items.length) * 100}%` }} /></div>
      {d.visual && <Scene id={d.visual.scene} style={d.visual.style} />}
      <Card><p className="text-lg leading-snug">{L(d.q)}</p><p className="text-sm text-mute mt-1">{lang === 'ru' ? d.q[0] : d.q[1]}</p></Card>
      <div className={visualOpts ? 'grid grid-cols-2 gap-2' : 'grid gap-2'}>
        {order.map((k) => <Option key={k} o={d.options[k]} state={picked === null ? 'idle' : k === 0 ? 'right' : k === picked ? 'wrong' : 'dim'} onClick={() => pick(k)} />)}
      </div>
      {picked !== null && (
        <>
          {d.ex && <Card><p className="text-sm">{L(d.ex)}</p></Card>}
          <Btn v="primary" big onClick={next}>{i + 1 >= items.length ? tr('Résultat', 'Результат') : tr('Suivante', 'Далее')}</Btn>
        </>
      )}
    </Screen>
  )
}

function Option({ o, state, onClick }: { o: Txt | Vis; state: 'idle' | 'right' | 'wrong' | 'dim'; onClick: () => void }) {
  const { lang } = useApp()
  const cls = { idle: 'border-line bg-surface', right: 'border-olive bg-olive/25', wrong: 'border-alert bg-alert/25', dim: 'border-line bg-surface opacity-40' }[state]
  const mark = state === 'right' ? '✓ ' : state === 'wrong' ? '✗ ' : ''
  if (isVis(o)) return <button onClick={onClick} className={`rounded-xl border-2 p-1 relative ${cls}`}><Scene id={o.scene} style={o.style} className="border-0" />{mark && <span className="absolute top-2 left-2 rounded bg-bg/80 px-1.5 text-sm">{mark}</span>}</button>
  return (
    <button onClick={onClick} className={`rounded-xl border-2 px-4 py-3 min-h-14 text-left ${cls}`}>
      <div>{mark}{lang === 'ru' ? o[1] : o[0]}</div>
      {o[0] !== o[1] && <div className="text-sm text-mute">{lang === 'ru' ? o[0] : o[1]}</div>}
    </button>
  )
}

export type { DQ }
