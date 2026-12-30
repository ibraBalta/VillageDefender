# src/render/

Pipeline de rendu Canvas 2.5D (perspective Y = 0.65) et gestion des sprites pixel art.

## Fichiers
- `Renderer25D.js` — Orchestrateur de rendu (tremblement d'écran, délégation monde / roi / unités / HUD).
- `WorldRenderer.js` — Décor (`ENVIRONMENT_PROPS`), ombres au sol (`drawGroundShadow`), muraille et éléments du terrain.
- `KingRenderer.js` — Dessin du roi monté, animations d'épée et traînées de dash.
- `UnitRenderer.js` — Rendu et cycles d'animation marche/attaque des alliés et ennemis.
- `HudRenderer.js` — Overlay de préparation, barres HUD et bouton abandon.
- `PixelArtBank.js` — Pré-calcul (baking) de tous les sprites, du terrain et de la vignette à partir de `sprites/`.

## Sous-dossiers
- `sprites/` — Palette et matrices pixel art brutes ([README](sprites/README.md)).
