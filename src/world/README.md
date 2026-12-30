# src/world/

Logique métier et simulation d'une partie : physique, unités, vagues, bâtiments et progression.

## Fichiers
- `GameSession.js` — État central d'une run, coordination des systèmes et cycle de vie (start/reset/fin).
- `KingController.js` — Création, déplacement, dash et combat du roi contrôlé par le joueur.
- `BuildingSystem.js` — Définition des bâtiments (`BUILDING_DEFS`), 16 emplacements (grille 4×4) et achats/améliorations.
- `SoldierSystem.js` — Spawn et comportement des unités alliées (épéiste, archer, tank, kamikaze, cavalerie dash, invocateur, mortier, golem diviseur, serviteur).
- `EnemySystem.js` — Spawner de vagues, escorte de boss et comportement des ennemis.
- `physics.js` — Collisions avec la muraille/porte, ligne de vue et séparation des unités.
- `LevelConfig.js` — Agrégation des tiers (`TOTAL_DISPLAYED_LEVELS = 20`) et lookup `getLevelConfig()`.
- `MetaProgression.js` — Sauvegarde persistante, déblocage des branches (`BRANCH_UNLOCK_LEVELS`) et arbre d'améliorations (`UPGRADE_DEFS`).

## Sous-dossiers
- `levels/` — Données des paliers de niveaux ([README](levels/README.md)).
