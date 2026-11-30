import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../db/db'
import { useApp, useT } from '../core/i18n'
import { dow, today } from '../core/time'
import { Card, Label, Screen, Check } from '../ui/kit'

type Txt = [string, string]
interface Phase { id: string; title: Txt; goal: Txt; tip?: Txt; tasks: [string, Txt][] }

// Feuille de route : ton propre site d'apprentissage du déchiffrement. ~1 à 2 tâches par week-end.
export const PHASES: Phase[] = [
  { id: 'p0', title: ['Cadrage', 'Постановка задачи'], goal: ['Savoir pour qui et pourquoi.', 'Понять, для кого и зачем.'], tasks: [
    ['p0a', ['Écrire en 5 lignes : public, problème, promesse du site', 'Записать в 5 строках: аудитория, проблема, обещание сайта']],
    ['p0b', ['Lister 10 notions de déchiffrement à couvrir (niveaux 1→5)', 'Составить список 10 тем дешифрирования (уровни 1→5)']],
    ['p0c', ['Dessiner sur papier 4 écrans : accueil, leçon, exercice, progression', 'Нарисовать на бумаге 4 экрана: главная, урок, упражнение, прогресс']],
  ] },
  { id: 'p1', title: ['Bases du web', 'Основы веба'], goal: ['Comprendre HTML, CSS, JavaScript.', 'Понять HTML, CSS, JavaScript.'], tip: ['Ressource gratuite : MDN Web Docs (existe en russe).', 'Бесплатно: MDN Web Docs (есть на русском).'], tasks: [
    ['p1a', ['Installer VS Code, Node.js et Git', 'Установить VS Code, Node.js и Git']],
    ['p1b', ['Page HTML statique : titre, image, liste de signes', 'Статическая HTML-страница: заголовок, картинка, список знаков']],
    ['p1c', ['Styler la page en CSS (couleurs, grille, mobile)', 'Оформить страницу CSS (цвета, сетка, мобильная версия)']],
    ['p1d', ['Ajouter un quiz de 3 questions en JavaScript pur', 'Добавить тест из 3 вопросов на чистом JavaScript']],
    ['p1e', ['Publier sur GitHub Pages (comme cette app)', 'Опубликовать на GitHub Pages (как это приложение)']],
  ] },
  { id: 'p2', title: ['Contenu', 'Содержание'], goal: ['Le contenu fait la valeur du site.', 'Ценность сайта — в содержании.'], tip: ['Images libres : Sentinel-2 / Landsat (Copernicus, USGS), OpenStreetMap. Cite toujours la source.', 'Свободные снимки: Sentinel-2 / Landsat (Copernicus, USGS), OpenStreetMap. Всегда указывай источник.'], tasks: [
    ['p2a', ['Rédiger 5 fiches de leçons FR + RU à partir de ton journal', 'Написать 5 уроков FR + RU по своему журналу']],
    ['p2b', ['Préparer 20 extraits d’images libres de droits, recadrés', 'Подготовить 20 фрагментов свободных снимков']],
    ['p2c', ['Pour chaque extrait : réponse + critères directs et indirects', 'Для каждого: ответ + прямые и косвенные признаки']],
    ['p2d', ['Structurer le contenu en JSON (leçons, questions, images)', 'Структурировать содержание в JSON (уроки, вопросы, снимки)']],
  ] },
  { id: 'p3', title: ['Architecture et prototype', 'Архитектура и прототип'], goal: ['Une app React qui lit ton JSON.', 'React-приложение, которое читает твой JSON.'], tip: ['Architecture : Vite + React → pages (Accueil, Leçon, Exercice, Progrès) → données JSON → stockage local. Pas de serveur au début.', 'Архитектура: Vite + React → страницы (Главная, Урок, Упражнение, Прогресс) → данные JSON → localStorage. Без сервера на старте.'], tasks: [
    ['p3a', ['Créer le projet : npm create vite@latest (React)', 'Создать проект: npm create vite@latest (React)']],
    ['p3b', ['Composants : LeçonCard, Question, BarreProgrès', 'Компоненты: LessonCard, Question, ProgressBar']],
    ['p3c', ['Navigation entre les 4 écrans', 'Навигация между 4 экранами']],
    ['p3d', ['Sauvegarder la progression dans localStorage', 'Сохранять прогресс в localStorage']],
    ['p3e', ['Faire tester par 2 camarades, noter 5 remarques', 'Дать протестировать 2 однокурсникам, записать 5 замечаний']],
  ] },
  { id: 'p4', title: ['Carte interactive', 'Интерактивная карта'], goal: ['Déchiffrer sur une vraie carte.', 'Дешифрировать на настоящей карте.'], tasks: [
    ['p4a', ['Intégrer Leaflet avec un fond OSM', 'Подключить Leaflet с подложкой OSM']],
    ['p4b', ['Superposer une image satellite géoréférencée', 'Наложить привязанный космоснимок']],
    ['p4c', ['Exercice : cliquer sur l’objet demandé (pont, lisière, ЛЭП)', 'Упражнение: нажать на нужный объект (мост, опушка, ЛЭП)']],
    ['p4d', ['Afficher une couche GeoJSON préparée dans QGIS', 'Показать слой GeoJSON, подготовленный в QGIS']],
  ] },
  { id: 'p5', title: ['Intelligence artificielle', 'Искусственный интеллект'], goal: ['Ajouter de l’IA là où elle aide vraiment.', 'Добавить ИИ там, где он реально помогает.'], tip: ['Commence simple : explications générées puis relues par toi. Une clé d’API ne doit jamais être dans le code public.', 'Начни просто: объяснения от ИИ, которые ты проверяешь. Ключ API никогда не кладут в публичный код.'], tasks: [
    ['p5a', ['Comprendre ce qu’est une API d’IA et ses coûts', 'Понять, что такое API ИИ и сколько стоит']],
    ['p5b', ['Générer des explications de réponses, relues par toi', 'Генерировать объяснения ответов с твоей проверкой']],
    ['p5c', ['Petit serveur (fonction serverless) qui garde la clé secrète', 'Небольшой сервер (serverless-функция), хранящий ключ']],
    ['p5d', ['Expérience : classification NDVI simple dans QGIS, résultats affichés sur le site', 'Эксперимент: простая классификация по NDVI в QGIS, вывод на сайт']],
  ] },
  { id: 'p6', title: ['Lancement', 'Запуск'], goal: ['Un site utile, utilisé, amélioré.', 'Полезный сайт, которым пользуются.'], tasks: [
    ['p6a', ['Mettre en ligne la version 1', 'Опубликовать версию 1']],
    ['p6b', ['Partager avec ta section, recueillir 10 retours', 'Показать своему отделению, собрать 10 отзывов']],
    ['p6c', ['Corriger les 3 problèmes les plus cités', 'Исправить 3 самые частые проблемы']],
    ['p6d', ['Écrire la page « À propos » et les sources', 'Написать страницу «О проекте» и источники']],
  ] },
]
export const ALL_TASKS = PHASES.flatMap((p) => p.tasks.map(([id]) => id))

export function WebProject() {
  const tr = useT()
  const { lang } = useApp()
  const done = new Set((useLiveQuery(() => db.tasks.toArray(), []) ?? []).filter((t) => t.done).map((t) => t.id))
  const [open, setOpen] = useState<string | null>(null)
  const L = (t: Txt) => (lang === 'ru' ? t[1] : t[0])
  const next = PHASES.flatMap((p) => p.tasks.map((t) => ({ p, t }))).find(({ t }) => !done.has(t[0]))
  const pct = Math.round((done.size / ALL_TASKS.length) * 100)
  const weekend = dow(today()) >= 5
  const toggle = (id: string) => db.tasks.put({ id, done: !done.has(id), at: Date.now() })
  const curPhase = open ?? next?.p.id ?? null

  return (
    <Screen sub={tr('Module 7 · week-end', 'Модуль 7 · выходные')} title={tr('Projet Web / IA', 'Проект Web / ИИ')}>
      <Card className="border-gold/40">
        <Label>{weekend ? tr('Ce week-end', 'В эти выходные') : tr('Prochain week-end', 'В ближайшие выходные')}</Label>
        {next ? (
          <>
            <p className="text-sm text-mute">{L(next.p.title)}</p>
            <Check on={false} onClick={() => toggle(next.t[0])}>{L(next.t[1])}</Check>
          </>
        ) : <p className="text-olive">{tr('Feuille de route terminée.', 'Дорожная карта выполнена.')}</p>}
        <div className="h-2 rounded bg-line overflow-hidden mt-3"><div className="h-full bg-gold" style={{ width: `${pct}%` }} /></div>
        <p className="text-xs text-mute mt-1">{done.size}/{ALL_TASKS.length} · {pct} %{!weekend && ' · ' + tr('En semaine : priorité aux cours.', 'В будни приоритет — учёба.')}</p>
      </Card>
      {PHASES.map((p, i) => {
        const n = p.tasks.filter(([id]) => done.has(id)).length
        const isOpen = curPhase === p.id
        return (
          <Card key={p.id}>
            <button className="w-full flex justify-between items-center text-left" onClick={() => setOpen(isOpen ? '' : p.id)}>
              <span><span className="text-gold text-sm">{tr('Phase', 'Этап')} {i}</span><span className="block font-semibold">{L(p.title)}</span></span>
              <span className={`text-sm ${n === p.tasks.length ? 'text-olive' : 'text-mute'}`}>{n}/{p.tasks.length}</span>
            </button>
            {isOpen && (
              <div className="mt-3">
                <p className="text-sm text-mute mb-2">{L(p.goal)}</p>
                {p.tip && <p className="text-sm rounded-xl bg-surface2 border border-line p-3 mb-2">{L(p.tip)}</p>}
                {p.tasks.map(([id, t]) => <Check key={id} on={done.has(id)} onClick={() => toggle(id)}>{L(t)}</Check>)}
              </div>
            )}
          </Card>
        )
      })}
    </Screen>
  )
}
