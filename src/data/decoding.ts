// Parcours « Déchiffrement topographique / Топографическое дешифрирование ».
export type Txt = [string, string] // [fr, ru]
export type Vis = { scene: string; style: 'aerial' | 'map' }
export interface DQ { id: string; q: Txt; visual?: Vis; options: (Txt | Vis)[]; ex?: Txt } // bonne réponse = options[0]

export const isVis = (o: Txt | Vis): o is Vis => !Array.isArray(o)

const OBJ: Record<string, Txt> = {
  forest: ['Forêt', 'Лес'], field: ['Terres arables (champ labouré)', 'Пашня'], lake: ['Lac', 'Озеро'], river: ['Rivière', 'Река'],
  road: ['Route revêtue (шоссе)', 'Шоссе'], rail: ['Voie ferrée', 'Железная дорога'], village: ['Habitations le long d’une route', 'Населённый пункт вдоль дороги'],
  marsh: ['Marais', 'Болото'], orchard: ['Verger', 'Сад'], power: ['Ligne électrique (ЛЭП)', 'Линия электропередачи (ЛЭП)'],
  geod: ['Point géodésique avec cote', 'Пункт ГГС с отметкой высоты'], hill: ['Colline (courbes de niveau)', 'Холм (горизонтали)'], tree: ['Arbre isolé', 'Отдельно стоящее дерево'],
}
const shuffle = <T,>(a: T[]) => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]] } return b }
// Paires ambiguës : une scène en contient une autre (ЛЭП dans une forêt, village le long d'une route).
const CLASH: Record<string, string[]> = { forest: ['power'], power: ['forest'], road: ['village'], village: ['road'] }
const others = (keys: string[], k: string, n = 3) => shuffle(keys.filter((x) => x !== k && !(CLASH[k] ?? []).includes(x))).slice(0, n)

// — Niveau 1 : signes conventionnels —
const SIGN_KEYS = ['forest', 'lake', 'river', 'marsh', 'road', 'rail', 'power', 'village', 'orchard', 'geod', 'hill', 'tree', 'field']
const SIGN_EX: Record<string, Txt> = {
  forest: ['Teinte verte + petits signes d’arbres indiquant l’essence.', 'Зелёная заливка и значки, указывающие породу.'],
  lake: ['Plan d’eau : teinte bleu clair, rive en bleu.', 'Водоём: голубая заливка, береговая линия синим.'],
  river: ['Hydrographie toujours en bleu ; largeur selon l’échelle.', 'Гидрография всегда синим; ширина по масштабу.'],
  marsh: ['Hachures horizontales bleues interrompues.', 'Синяя горизонтальная прерывистая штриховка.'],
  road: ['Double trait noir avec remplissage orange.', 'Двойная чёрная линия с оранжевой заливкой.'],
  rail: ['Trait noir et blanc alterné.', 'Чередующаяся чёрно-белая линия.'],
  power: ['Trait fin avec points (pylônes).', 'Тонкая линия с точками (опоры).'],
  village: ['Bâtiments en noir le long de la route.', 'Строения чёрным вдоль дороги.'],
  orchard: ['Petits cercles en lignes régulières.', 'Маленькие кружки рядами.'],
  geod: ['Triangle avec point central + cote d’altitude.', 'Треугольник с точкой и отметкой высоты.'],
  hill: ['Courbes brunes fermées ; trait de pente (бергштрих) vers le bas.', 'Замкнутые коричневые горизонтали; бергштрих вниз по скату.'],
  tree: ['Signe hors échelle : un repère d’orientation.', 'Внемасштабный знак — ориентир.'],
  field: ['Terres arables : pas de teinte, contour en pointillé.', 'Пашня: без заливки, контур пунктиром.'],
}
function level1(): DQ[] {
  return shuffle(SIGN_KEYS).flatMap((k, i): DQ[] => i % 2
    ? [{ id: `l1a-${k}`, q: ['Que représente ce signe conventionnel ?', 'Что обозначает этот условный знак?'], visual: { scene: k, style: 'map' }, options: [OBJ[k], ...others(SIGN_KEYS, k).map((o) => OBJ[o])], ex: SIGN_EX[k] }]
    : [{ id: `l1b-${k}`, q: [`Quel signe représente : ${OBJ[k][0]} ?`, `Какой знак обозначает: ${OBJ[k][1]}?`], options: [{ scene: k, style: 'map' }, ...others(SIGN_KEYS, k).map((o): Vis => ({ scene: o, style: 'map' }))], ex: SIGN_EX[k] }])
}

// — Niveau 2 : critères directs —
const AIR_KEYS = ['forest', 'field', 'lake', 'river', 'road', 'rail', 'village', 'orchard', 'marsh', 'tree']
const AIR_EX: Record<string, Txt> = {
  forest: ['Structure granuleuse (couronnes), ton sombre.', 'Зернистая структура (кроны), тёмный тон.'],
  field: ['Structure en lignes parallèles (sillons), ton clair.', 'Структура параллельных линий (борозды), светлый тон.'],
  lake: ['Ton très sombre et homogène, contour fermé.', 'Очень тёмный однородный тон, замкнутый контур.'],
  river: ['Forme linéaire sinueuse, ton sombre.', 'Извилистая линейная форма, тёмный тон.'],
  road: ['Forme linéaire rectiligne, ton clair.', 'Прямолинейная форма, светлый тон.'],
  rail: ['Rectiligne, ton moyen, structure de traverses.', 'Прямолинейная, средний тон, шпалы.'],
  village: ['Formes rectangulaires claires + ombres portées.', 'Светлые прямоугольники и падающие тени.'],
  orchard: ['Structure régulière en grille.', 'Правильная сетчатая структура.'],
  marsh: ['Ton sombre tacheté, forme irrégulière, pas de structure.', 'Тёмный пятнистый тон, неправильная форма.'],
  tree: ['L’ombre portée révèle la silhouette et la hauteur.', 'Падающая тень показывает силуэт и высоту.'],
}
const CRIT: Txt[] = [['La structure (рисунок)', 'Структура (рисунок)'], ['Le ton', 'Тон'], ['La forme', 'Форма'], ['L’ombre', 'Тень']]
const KEY_CRIT: Record<string, number> = { orchard: 0, field: 0, lake: 1, river: 2, tree: 3 }
function level2(): DQ[] {
  const a = AIR_KEYS.map((k): DQ => ({ id: `l2a-${k}`, q: ['Identifie l’objet sur ce cliché aérien.', 'Определи объект на аэроснимке.'], visual: { scene: k, style: 'aerial' }, options: [OBJ[k], ...others(AIR_KEYS, k).map((o) => OBJ[o])], ex: AIR_EX[k] }))
  const b = Object.entries(KEY_CRIT).map(([k, c]): DQ => ({ id: `l2b-${k}`, q: [`${OBJ[k][0]} : quel critère direct le révèle surtout ?`, `${OBJ[k][1]}: какой прямой признак главный?`], visual: { scene: k, style: 'aerial' }, options: [CRIT[c], ...CRIT.filter((_, j) => j !== c)], ex: AIR_EX[k] }))
  return shuffle([...a, ...b])
}

// — Niveau 3 : critères indirects —
const L3: DQ[] = [
  { id: 'l3-power', q: ['La bande claire rectiligne qui traverse la forêt, ponctuée de points réguliers, est…', 'Светлая прямая полоса через лес с регулярными точками — это…'], visual: { scene: 's2', style: 'aerial' },
    options: [['une ligne électrique (trouée + pylônes)', 'ЛЭП (просека и опоры)'], ['une route', 'дорога'], ['un ruisseau asséché', 'пересохший ручей'], ['une limite de parcelle', 'граница участка']],
    ex: ['Indirect : la trouée suit une droite sans tenir compte du relief, avec des supports réguliers.', 'Косвенно: просека идёт по прямой независимо от рельефа, опоры через равные интервалы.'] },
  { id: 'l3-bridge', q: ['Là où la route franchit la rivière sans interruption, on déduit…', 'Там, где дорога непрерывно пересекает реку, следует вывод…'], visual: { scene: 's1', style: 'aerial' },
    options: [['un pont', 'мост'], ['un gué', 'брод'], ['un barrage', 'плотина'], ['un bac', 'паром']], ex: ['Lien entre objets : la route continue des deux côtés.', 'Связь объектов: дорога продолжается по обе стороны.'] },
  { id: 'l3-marsh', q: ['La zone sombre et tachetée au sud du lac est probablement…', 'Тёмная пятнистая зона к югу от озера — вероятно…'], visual: { scene: 's4', style: 'aerial' },
    options: [['un marais', 'болото'], ['une forêt de conifères', 'хвойный лес'], ['un champ labouré', 'пашня'], ['une zone bâtie', 'застройка']], ex: ['Proximité de l’eau, point bas, absence de structure : indices d’humidité.', 'Близость воды, низкое место, отсутствие структуры — признаки переувлажнения.'] },
  { id: 'l3-orchard', q: ['Les petits points en grille à côté des maisons indiquent…', 'Точки в сетке рядом с домами указывают на…'], visual: { scene: 's3', style: 'aerial' },
    options: [['un verger', 'сад'], ['un cimetière', 'кладбище'], ['un parking', 'стоянку'], ['un marais', 'болото']], ex: ['Position relative : le verger jouxte l’habitat ; structure en grille.', 'Взаимное расположение: сад рядом с жильём; сетчатая структура.'] },
  { id: 'l3-rail', q: ['Quel indice indirect confirme que la ligne horizontale est une voie ferrée ?', 'Какой косвенный признак подтверждает, что горизонтальная линия — железная дорога?'], visual: { scene: 's5', style: 'aerial' },
    options: [['Une trouée rectiligne et continue sur une longue distance', 'Длинная непрерывная прямолинейная просека'], ['L’ombre des arbres', 'Тени деревьев'], ['Le ton de l’eau', 'Тон воды'], ['Une structure en grille', 'Сетчатая структура']] },
  { id: 'l3-hamlet', q: ['Des bâtiments groupés au bord d’une route entre des champs révèlent…', 'Группа строений у дороги среди полей указывает на…'], visual: { scene: 's1', style: 'aerial' },
    options: [['un hameau agricole', 'сельский населённый пункт'], ['une base industrielle', 'промзону'], ['un aérodrome', 'аэродром'], ['une carrière', 'карьер']] },
  { id: 'l3-well', q: ['Plusieurs sentiers qui convergent vers un point isolé dans la steppe indiquent souvent…', 'Несколько троп, сходящихся к одиночной точке в степи, часто указывают на…'],
    options: [['un puits ou point d’eau', 'колодец или водопой'], ['un sommet', 'вершину'], ['un point géodésique', 'геодезический пункт'], ['un marais', 'болото']] },
  { id: 'l3-veg', q: ['Une bande étroite de végétation plus dense dans une zone sèche signale…', 'Узкая полоса более густой растительности в сухой местности указывает на…'],
    options: [['un cours d’eau ou une nappe proche', 'водоток или близкие грунтовые воды'], ['une route', 'дорогу'], ['une ligne électrique', 'ЛЭП'], ['une ombre de nuage', 'тень облака']], ex: ['Indicateur naturel : la végétation révèle l’eau.', 'Природный индикатор: растительность указывает на воду.'] },
]

// — Niveau 4 : association photo ↔ carte —
const COMPOSITES = ['s1', 's2', 's3', 's4', 's5']
function level4(): DQ[] {
  return shuffle(COMPOSITES).flatMap((s): DQ[] => [
    { id: `l4a-${s}`, q: ['Quelle carte correspond à ce cliché ?', 'Какая карта соответствует снимку?'], visual: { scene: s, style: 'aerial' }, options: [{ scene: s, style: 'map' }, ...others(COMPOSITES, s).map((o): Vis => ({ scene: o, style: 'map' }))] },
    { id: `l4b-${s}`, q: ['Quel cliché correspond à cette carte ?', 'Какой снимок соответствует карте?'], visual: { scene: s, style: 'map' }, options: [{ scene: s, style: 'aerial' }, ...others(COMPOSITES, s).map((o): Vis => ({ scene: o, style: 'aerial' }))] },
  ])
}

export const LEVELS: { n: number; title: Txt; theory: Txt[]; build: () => DQ[]; size: number }[] = [
  { n: 1, title: ['Signes conventionnels', 'Условные знаки'], size: 8, build: level1, theory: [
    ['4 types : à l’échelle (contours), hors échelle (points), linéaires, explicatifs.', '4 вида: масштабные (контурные), внемасштабные, линейные, пояснительные.'],
    ['Couleurs : relief brun, eau bleu, végétation vert, objets noirs, routes principales orange.', 'Цвета: рельеф — коричневый, вода — синий, растительность — зелёный, объекты — чёрный, шоссе — оранжевый.'],
    ['Hors échelle : la position réelle est au centre ou à la base du signe.', 'Внемасштабные: положение объекта — центр или основание знака.'],
    ['Signes simplifiés ici : vérifie toujours avec le recueil officiel.', 'Здесь знаки упрощены — сверяйся с официальным сборником.'],
  ] },
  { n: 2, title: ['Critères directs', 'Прямые признаки'], size: 8, build: level2, theory: [
    ['Forme, taille, ton (ou couleur), ombre, structure (рисунок).', 'Форма, размер, тон (цвет), тень, структура (рисунок).'],
    ['Le ton dépend du matériau, de l’humidité et de l’éclairage : eau sombre, routes claires.', 'Тон зависит от материала, влажности и освещения: вода тёмная, дороги светлые.'],
    ['L’ombre donne silhouette et hauteur : h = L · tg(hauteur du Soleil).', 'Тень даёт силуэт и высоту: h = L · tg(высоты Солнца).'],
    ['La structure : motif répété (couronnes, sillons, rangs d’arbres).', 'Структура — повторяющийся узор (кроны, борозды, ряды деревьев).'],
  ] },
  { n: 3, title: ['Critères indirects', 'Косвенные признаки'], size: 7, build: () => shuffle(L3), theory: [
    ['Position relative et liens entre objets (route ↔ pont ↔ rivière).', 'Взаимное расположение и связи объектов (дорога ↔ мост ↔ река).'],
    ['Liens avec le milieu : relief, humidité, végétation indicatrice.', 'Связь с природной средой: рельеф, влажность, растения-индикаторы.'],
    ['Traces d’activité humaine : sentiers, trouées, déblais.', 'Следы деятельности человека: тропы, просеки, выемки.'],
    ['Un indirect se confirme toujours par un second indice.', 'Косвенный признак всегда подтверждай вторым.'],
  ] },
  { n: 4, title: ['Association photo ↔ carte', 'Сопоставление снимка и карты'], size: 8, build: level4, theory: [
    ['Repère d’abord les objets linéaires (routes, rivières, voies ferrées) : ils structurent la scène.', 'Сначала найди линейные объекты (дороги, реки, ж/д) — они задают каркас.'],
    ['Puis les grandes surfaces (forêts, eau, champs), enfin les détails ponctuels.', 'Затем площадные объекты (лес, вода, поля), потом точечные детали.'],
    ['Oriente la photo comme la carte avant de comparer.', 'Перед сравнением ориентируй снимок так же, как карту.'],
  ] },
  { n: 5, title: ['Examen final', 'Итоговый экзамен'], size: 10, build: () => shuffle([...level1().slice(0, 3), ...level2().slice(0, 3), ...shuffle(L3).slice(0, 2), ...level4().slice(0, 2)]), theory: [
    ['10 questions mêlant les 4 niveaux. Réussite à 80 %.', '10 вопросов по всем уровням. Зачёт от 80 %.'],
  ] },
]
export const PASS = 0.8
