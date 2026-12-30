# src/

Point d'entrée et ensemble du code source du jeu.

## Fichiers
- `main.js` — Bootstrap : initialise CrazyGames SDK, i18n, audio, méta-progression, rendu, boucle moteur, UI et DevTools.
- `style.css` — Feuille de style résiduelle du template Vite (non importée ; les styles actifs sont dans `index.html`).

## Sous-dossiers
- `core/` — Boucle de jeu, entrées et synthèse audio ([README](core/README.md)).
- `world/` — Simulation, physique, entités, niveaux et méta-progression ([README](world/README.md)).
- `render/` — Rendu Canvas 2.5D, HUD, sprites et pixel art ([README](render/README.md)).
- `ui/` — Menus HTML, sélection de niveau et bouton mute ([README](ui/README.md)).
- `i18n/` — Textes et traductions ([README](i18n/README.md)).
- `sdk/` — Intégration CrazyGames v3 ([README](sdk/README.md)).
- `debug/` — Panneau de debug en jeu ([README](debug/README.md)).
