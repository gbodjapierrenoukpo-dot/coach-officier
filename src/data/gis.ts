// Compétences SIG à maîtriser avant le stage. Chaque compétence a un exercice pratique.
export type Txt = [string, string]
export interface SkillDef { id: string; soft: 'qgis' | 'arcgis' | 'panorama'; title: Txt; ex: Txt }

export const SOFTS: { id: SkillDef['soft']; name: string }[] = [
  { id: 'qgis', name: 'QGIS' }, { id: 'arcgis', name: 'ArcGIS' }, { id: 'panorama', name: 'ГИС Панорама' },
]

const s = (soft: SkillDef['soft'], id: string, title: Txt, ex: Txt): SkillDef => ({ id: `${soft}-${id}`, soft, title, ex })

export const SKILLS: SkillDef[] = [
  // QGIS
  s('qgis', 'project', ['Créer un projet et choisir le SCR', 'Создать проект и выбрать СК'], ['Nouveau projet en ГСК-2011 / Gauss–Krüger de ta zone ; enregistre en .qgz.', 'Новый проект в ГСК-2011 / Гаусса–Крюгера своей зоны; сохрани .qgz.']),
  s('qgis', 'load', ['Charger vecteurs et rasters', 'Загрузка векторов и растров'], ['Ouvre un shapefile, un GeoTIFF et une couche OSM (XYZ).', 'Открой shapefile, GeoTIFF и слой OSM (XYZ).']),
  s('qgis', 'crs', ['Reprojeter une couche', 'Перепроецирование слоя'], ['Reprojette une couche WGS 84 en СК-42 zone 7 et compare les coordonnées.', 'Перепроецируй слой из WGS 84 в СК-42 зона 7 и сравни координаты.']),
  s('qgis', 'georef', ['Géoréférencer une carte scannée', 'Привязка отсканированной карты'], ['Cale une carte 1:50 000 avec 6 points sur les croisements du quadrillage ; note l’erreur RMS.', 'Привяжи карту 1:50 000 по 6 точкам на пересечениях сетки; запиши RMS.']),
  s('qgis', 'digit', ['Numériser (points, lignes, polygones)', 'Векторизация (точки, линии, полигоны)'], ['Numérise routes, rivières et forêts d’une feuille avec accrochage activé.', 'Оцифруй дороги, реки и леса листа с включённой привязкой.']),
  s('qgis', 'attr', ['Table attributaire et calculatrice de champs', 'Таблица атрибутов и калькулятор полей'], ['Ajoute un champ « longueur_km » calculé avec $length / 1000.', 'Добавь поле «длина_км» = $length / 1000.']),
  s('qgis', 'select', ['Sélection par expression et par localisation', 'Выборка по выражению и по расположению'], ['Sélectionne les bâtiments à moins de 200 m d’une rivière.', 'Выбери строения ближе 200 м к реке.']),
  s('qgis', 'buffer', ['Tampon, intersection, découpage', 'Буфер, пересечение, обрезка'], ['Zone de 500 m autour des routes ∩ forêts ; calcule la surface.', 'Зона 500 м вокруг дорог ∩ леса; посчитай площадь.']),
  s('qgis', 'style', ['Symbologie et étiquettes', 'Символика и подписи'], ['Reproduis 5 signes conventionnels russes (couleurs et épaisseurs).', 'Воспроизведи 5 условных знаков (цвета и толщины).']),
  s('qgis', 'dem', ['MNT : courbes, pentes, ombrage', 'ЦМР: горизонтали, уклоны, отмывка'], ['À partir d’un MNT SRTM, génère courbes à 10 m et ombrage.', 'Из ЦМР SRTM построй горизонтали через 10 м и отмывку.']),
  s('qgis', 'raster', ['Calculatrice raster (NDVI)', 'Калькулятор растров (NDVI)'], ['NDVI sur une scène Sentinel-2 : (B8 − B4) / (B8 + B4).', 'NDVI по сцене Sentinel-2: (B8 − B4) / (B8 + B4).']),
  s('qgis', 'classif', ['Classification d’image', 'Классификация снимка'], ['Classification supervisée (extension SCP) : eau, forêt, champ, bâti.', 'Классификация с обучением (модуль SCP): вода, лес, поле, застройка.']),
  s('qgis', 'layout', ['Mise en page d’une carte', 'Компоновка карты'], ['Carte avec cadre, échelle, légende, flèche nord, cartouche ; export PDF.', 'Карта с рамкой, масштабом, легендой, севером, штампом; экспорт PDF.']),
  s('qgis', 'model', ['Modeleur graphique / Python', 'Графический модельер / Python'], ['Automatise : tampon → intersection → statistiques en un modèle.', 'Автоматизируй: буфер → пересечение → статистика одной моделью.']),
  // ArcGIS
  s('arcgis', 'ui', ['Interface ArcGIS Pro, projet et cartes', 'Интерфейс ArcGIS Pro, проект и карты'], ['Crée un projet, ajoute une carte et deux couches, change le SCR de la carte.', 'Создай проект, добавь карту и два слоя, смени СК карты.']),
  s('arcgis', 'gdb', ['File Geodatabase et classes d’entités', 'Файловая база геоданных и классы'], ['Crée une .gdb avec routes, rivières et bâtiments, avec domaines d’attributs.', 'Создай .gdb с дорогами, реками, строениями и доменами атрибутов.']),
  s('arcgis', 'edit', ['Édition et topologie', 'Редактирование и топология'], ['Numérise une zone et valide une règle « pas de chevauchement ».', 'Оцифруй участок и проверь правило «без перекрытий».']),
  s('arcgis', 'georef', ['Géoréférencement', 'Привязка'], ['Cale la même carte scannée qu’en QGIS et compare les RMS.', 'Привяжи ту же карту, что в QGIS, и сравни RMS.']),
  s('arcgis', 'tools', ['Géotraitement (ArcToolbox)', 'Геообработка (ArcToolbox)'], ['Tampon, découpage, jointure spatiale sur tes données.', 'Буфер, обрезка, пространственное соединение на своих данных.']),
  s('arcgis', 'model', ['ModelBuilder', 'ModelBuilder'], ['Reproduis le modèle QGIS dans ModelBuilder.', 'Повтори модель QGIS в ModelBuilder.']),
  s('arcgis', 'spatial', ['Spatial Analyst : MNT et pentes', 'Spatial Analyst: ЦМР и уклоны'], ['Pente, exposition et visibilité depuis un point haut.', 'Уклон, экспозиция и видимость с высоты.']),
  s('arcgis', 'image', ['Imagerie et classification', 'Снимки и классификация'], ['Composition colorée PIR-R-V puis classification non supervisée.', 'Синтез БИК-К-З и классификация без обучения.']),
  s('arcgis', 'layout', ['Mise en page et export', 'Компоновка и экспорт'], ['Mise en page A4 avec carroyage en coordonnées rectangulaires.', 'Макет A4 с прямоугольной координатной сеткой.']),
  // ГИС Панорама
  s('panorama', 'ui', ['Interface et ouverture de cartes', 'Интерфейс и открытие карт'], ['Ouvre une carte .sit/.map, navigue, mesure distances et surfaces.', 'Открой карту .sit/.map, навигация, измерь расстояния и площади.']),
  s('panorama', 'rsc', ['Classificateur (.rsc)', 'Классификатор (.rsc)'], ['Explore le classificateur topographique : codes, couches, sémantique.', 'Изучи топографический классификатор: коды, слои, семантика.']),
  s('panorama', 'create', ['Créer une carte utilisateur', 'Создание пользовательской карты'], ['Nouvelle carte sur le classificateur 1:50 000, dans le bon système de coordonnées.', 'Новая карта на классификаторе 1:50 000 в нужной СК.']),
  s('panorama', 'digit', ['Saisie d’objets et sémantique', 'Создание объектов и семантика'], ['Numérise 20 objets (routes, ponts, forêts) avec leurs caractéristiques sémantiques.', 'Оцифруй 20 объектов (дороги, мосты, леса) с семантикой.']),
  s('panorama', 'raster', ['Rasters et géoréférencement', 'Растры и привязка'], ['Charge un raster, géoréférence-le et vectorise par-dessus.', 'Загрузи растр, привяжи и векторизуй поверх.']),
  s('panorama', 'sxf', ['Import / export SXF, Shape, MIF', 'Импорт/экспорт SXF, Shape, MIF'], ['Exporte ta carte en SXF puis en Shape et rouvre-la dans QGIS.', 'Экспортируй карту в SXF и Shape, открой в QGIS.']),
  s('panorama', 'dem', ['Matrice de hauteurs et profils', 'Матрица высот и профили'], ['Construis une matrice de hauteurs et un profil du terrain entre deux points.', 'Построй матрицу высот и профиль местности между двумя точками.']),
  s('panorama', 'check', ['Contrôle de qualité de la carte', 'Контроль качества карты'], ['Lance le contrôle de la carte et corrige les erreurs de topologie.', 'Запусти контроль карты и исправь топологию.']),
  s('panorama', 'print', ['Impression et mise en page', 'Печать и оформление'], ['Prépare une feuille avec cadre et légende selon les règles.', 'Подготовь лист с рамкой и легендой по правилам.']),
]
