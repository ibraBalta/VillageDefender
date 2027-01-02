export const PALETTE = {
    '.': null,
    'k': '#12111a', // Contour extérieur indigo profond
    'u': '#252838', // Contour intérieur froid (acier/bleu)
    'U': '#361f19', // Contour intérieur chaud (cuir/bois/peau)
    'w': '#fff8eb', // Reflet spéculaire chaud
    's': '#cbd5e1', // Acier poli clair
    'd': '#64748b', // Acier moyen / fer
    'D': '#334155', // Acier sombre / ardoise
    'g': '#fde047', // Or lumineux / cœur de flamme
    'G': '#ca8a04', // Bronze / or ombré
    'b': '#38bdf8', // Bleu royal clair
    'B': '#1d4ed8', // Bleu royal profond
    'r': '#f43f5e', // Cramoisi vif
    'R': '#9f1239', // Bordeaux ombré
    'f': '#fdba74', // Peau humaine claire
    'F': '#c26d38', // Peau humaine ombrée
    't': '#a1623b', // Cuir / bois chaud
    'T': '#5c341d', // Cuir / bois sombre
    'm': '#4ade80', // Feuillage clair
    'M': '#166534', // Feuillage moyen
    'v': '#0f3d22', // Ombre végétale profonde
    'e': '#a3e635', // Peau gobelin/orc lumière
    'E': '#4d7c0f', // Peau gobelin/orc ton moyen
    'n': '#2c4a12', // Peau gobelin/orc ombre
    'o': '#fb923c', // Flamme orange
    'O': '#c2410c', // Braise sombre
    'p': '#c084fc', // Cristal / magie claire
    'P': '#581c87', // Armure abyssale
    'c': '#67e8f9', // Cyan spectral
    'C': '#0284c7', // Cyan profond
    'a': '#f3ead8', // Os / ivoire clair
    'A': '#a89b84', // Os / ivoire ombré
    // Nuances modernes hue-shifted (armures, capes, magie, pierre, bois)
    'y': '#0f2557', // Bleu nuit royal
    'q': '#1e3a8a', // Sel-out bleu indigo
    'Y': '#2563eb', // Bleu saphir vibrant
    'i': '#7dd3fc', // Azur clair (rim-light froid)
    'I': '#e0f2fe', // Éclat glace spéculaire
    'h': '#78350f', // Acajou / cuir profond
    'H': '#f59e0b', // Or ambré riche
    'j': '#fef08a', // Reflet or crème
    'l': '#475569', // Acier bleuté sombre
    'L': '#94a3b8', // Acier bleuté clair
    'Q': '#14532d', // Sel-out émeraude
    'z': '#22c55e', // Émeraude moderne
    'Z': '#86efac', // Reflet émeraude
    'x': '#7e22ce', // Violet royal riche
    'X': '#e9d5ff', // Éclat lilas spéculaire
    // Nuances architecturales (pierre taillée, chêne, tuiles, braises)
    '0': '#1a1b2e', // Ombre d'avant-toit / niche profonde
    '1': '#2c3147', // Pierre froide sombre
    '2': '#46506b', // Pierre moyenne ardoise
    '3': '#6b7a99', // Pierre claire bleutée
    '4': '#9aa8c4', // Arête pierre lumineuse
    '5': '#d8e0ef', // Reflet pierre spéculaire
    '6': '#451a03', // Chêne très sombre
    '7': '#7c3a1d', // Chêne moyen
    '8': '#b46535', // Bois miel éclairé
    '9': '#dfa066', // Reflet bois chaud
    'S': '#7f1d1d', // Tuile / bannière cramoisie sombre
    'W': '#dc2626', // Tuile / bannière rouge vif
    'V': '#3b0764', // Violet nuit abyssal
    'N': '#a855f7', // Améthyste vive
    'J': '#fbbf24', // Or solaire intermédiaire
    'K': '#382328'  // Contour chaud ombré
};

export function getSpriteScale(name) {
    if (name.startsWith('coin_')) return 1.5;
    return 2;
}
