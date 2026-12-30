# src/core/

Briques moteur bas niveau : boucle principale, entrées joueur et audio procédural.

## Fichiers
- `Engine.js` — Boucle `requestAnimationFrame` sur résolution logique 1280×720 (`update` / `render`).
- `Input.js` — Gestion clavier (ZQSD/WASD/flèches, dash), clics pointeur en coordonnées logiques et joystick tactile.
- `AudioSynth.js` — Synthétiseur Web Audio (sans fichiers sons) avec limitation de voix et respect du SDK CrazyGames.
