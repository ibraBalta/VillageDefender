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
    'A': '#a89b84'  // Os / ivoire ombré
};

export function getSpriteScale(name) {
    if (name.startsWith('boss_') || name.startsWith('eclipse_general_')) return 2.5;
    if (
        name.startsWith('bld_') ||
        name === 'tree_pine' ||
        name === 'lantern' ||
        name === 'ruin_pillar'
    ) {
        return 3;
    }
    return 2;
}