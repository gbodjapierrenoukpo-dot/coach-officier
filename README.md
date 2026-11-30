# Coach Officier — PWA

Coach personnel quotidien (FR/RU), hors ligne, sans compte. React + Tailwind + IndexedDB (Dexie).

## Modules

1. Aujourd'hui · 2. Planning · 3. Journal de cours (révisions J+1/3/7/21) · 4. Quiz flash · 5. Déchiffrement (5 niveaux, scènes SVG originales) · 6. SIG (QGIS, ArcGIS, ГИС Панорама) · 7. Projet Web/IA · 8. Discipline & leadership · 9. Statistiques · 10. Notifications + calendrier .ics

Déploiement automatique : chaque push sur `main` publie sur GitHub Pages (.github/workflows/deploy.yml).

## Commandes

```
npm install        # une fois
npm run dev        # développement (http://localhost:5173)
npm run build      # produit le dossier dist/ à mettre en ligne
npm run preview    # teste la version compilée
```

## Installer sur le téléphone

Une PWA doit être ouverte **une première fois en HTTPS**. Ensuite elle fonctionne hors ligne.

### Option A — Netlify Drop (le plus simple, sans compte Git)
1. Sur l'ordinateur : `npm run build`.
2. Ouvrir https://app.netlify.com/drop et glisser le dossier `dist/`.
3. Netlify donne une adresse `https://xxxx.netlify.app`. L'ouvrir sur le téléphone.

### Option B — GitHub Pages
1. Créer un dépôt GitHub, y envoyer le contenu de `dist/` (ou utiliser une action de déploiement).
2. Settings › Pages › branche `main` / dossier racine.
3. Ouvrir `https://<utilisateur>.github.io/<depot>/` sur le téléphone.

### Ajouter à l'écran d'accueil
- **Android (Chrome / Yandex Browser)** : menu ⋮ › « Installer l'application » ou « Ajouter à l'écran d'accueil ».
- **iPhone (Safari obligatoirement)** : bouton Partager › « Sur l'écran d'accueil ».

Ouvrir l'app une fois avec internet, puis la tester en mode avion.

### Mises à jour
Refaire `npm run build` et redéposer `dist/`. L'app se met à jour seule à la prochaine ouverture avec réseau. **Les données restent** sur le téléphone.

## Sauvegardes
Plus › Exporter (JSON), chaque dimanche. Vider les données du navigateur efface l'app.

## Où modifier quoi
- Règles horaires : `src/core/rules.ts`
- Construction de la journée : `src/core/dayEngine.ts`
- Révisions espacées et fiches : `src/core/srs.ts`
- Banque de questions FR/RU : `src/data/questions.ts`
- Matières par défaut : `src/data/subjects.ts`

Test d'une autre heure : dans la console du navigateur, `localStorage.setItem('coach.fakeTime','16:30')` puis recharger (supprimer la clé pour revenir à l'heure réelle).
