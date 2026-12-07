const PALETTE = {
    '.': null,
    'k': '#11131a', // Contour sombre
    'w': '#f1faee', // Blanc cassé / reflet acier
    's': '#adb5bd', // Acier moyen
    'd': '#5c677d', // Acier sombre / ardoise
    'D': '#333a48', // Pierre très sombre
    'g': '#ffd166', // Or clair
    'G': '#d49a2a', // Or vieilli / bronze
    'b': '#3a86ff', // Bleu royal clair
    'B': '#1d4e89', // Bleu royal sombre
    'r': '#e63946', // Rouge cape / rubis
    'R': '#9b1d26', // Rouge sombre
    'f': '#f4a261', // Peau claire
    'F': '#c97b4b', // Peau ombrée
    't': '#8d5b4c', // Bois clair
    'T': '#58372e', // Bois sombre
    'm': '#52b788', // Vert mousse clair
    'M': '#2d6a4f', // Vert mousse sombre
    'e': '#80ed99', // Peau gobelin claire
    'E': '#38b000', // Peau gobelin sombre
    'o': '#ff9f1c', // Flamme / orange vif
    'O': '#e36414', // Braise sombre
    'p': '#c77dff', // Rune / magie violette
    'P': '#5a189a', // Armure abyssale
    'c': '#90e0ef', // Cyan magique
    'C': '#0096c7'  // Cyan profond
};

const SPRITE_GRIDS = {
    king_0: [
        '....kkkk....',
        '...kgGgGk...',
        '...kggggk...',
        '...kffffk...',
        '..rkfkfkfr..',
        '.rrkffffkrr.',
        'rr.kBBBBk.rr',
        'rrkBggggBkrr',
        'rrkBBBBBBkrr',
        'rrkBggggBkrr',
        '.rkBBBBBBkr.',
        '..kDDDDDDk..',
        '..kDD..DDk..',
        '..kdk..kdk..'
    ],
    king_1: [
        '............',
        '....kkkk....',
        '...kgGgGk...',
        '...kggggk...',
        '...kffffk...',
        '.rrkfkfkfrr.',
        'rr.kBBBBk.rr',
        'rrkBggggBkrr',
        'rrkBBBBBBkrr',
        '.rkBggggBkr.',
        '..kBBBBBBk..',
        '..kDDDDDDk..',
        '.kdk....kdk.',
        '.kk......kk.'
    ],
    soldier_0: [
        '....kkkk....',
        '...kssssk...',
        '...kswwsk...',
        '...kffffk...',
        '...kfkkfk...',
        '..kBBBBBBk..',
        '.kssBBBBk...',
        '.ksgsBBBk...',
        '.ksgsBBBk...',
        '.kssBBBBk...',
        '..kDDDDDk...',
        '..kDD.DDk...',
        '..kdk.kdk...'
    ],
    soldier_1: [
        '............',
        '....kkkk....',
        '...kssssk...',
        '...kswwsk...',
        '...kffffk...',
        '...kfkkfk...',
        '..kBBBBBBk..',
        '.kssBBBBk...',
        '.ksgsBBBk...',
        '.kssBBBBk...',
        '..kDDDDDk...',
        '.kdk...kdk..',
        '.kk.....kk..'
    ],
    goblin_0: [
        '............',
        '...kkkkkk...',
        '..kTTTTTTk..',
        '.kkTeEeETkk.',
        'kEeEkeEkEeEk',
        '.kkEEEEEEkk.',
        '..kTTTTTTk..',
        '..kTggggTk..',
        '..kTTTTTTk..',
        '..kEE..EEk..',
        '..kk....kk..'
    ],
    goblin_1: [
        '............',
        '............',
        '...kkkkkk...',
        '..kTTTTTTk..',
        '.kkTeEeETkk.',
        'kEeEkeEkEeEk',
        '.kkEEEEEEkk.',
        '..kTTTTTTk..',
        '..kTTTTTTk..',
        '.kEE....EEk.',
        '.kk......kk.'
    ],
    brute_0: [
        '...kk....kk...',
        '..kwwk..kwwk..',
        '..kDDkkkkDDk..',
        '..kDDDDDDDDk..',
        '.kDDrrDDrrDDk.',
        '.kDDDDDDDDDDk.',
        'kRRRRRRRRRRRRk',
        'kRRgRRRRRRgRRk',
        'kRRRRRRRRRRRRk',
        'kRRRRRRRRRRRRk',
        '.kRRRRRRRRRRk.',
        '.kDDDDDDDDDDk.',
        '..kDDD..DDDk..',
        '..kDDk..kDDk..',
        '..kkk....kkk..'
    ],
    brute_1: [
        '..............',
        '...kk....kk...',
        '..kwwk..kwwk..',
        '..kDDkkkkDDk..',
        '..kDDDDDDDDk..',
        '.kDDrrDDrrDDk.',
        '.kDDDDDDDDDDk.',
        'kRRRRRRRRRRRRk',
        'kRRgRRRRRRgRRk',
        'kRRRRRRRRRRRRk',
        '.kRRRRRRRRRRk.',
        '.kDDDDDDDDDDk.',
        '.kDDk....kDDk.',
        '.kkk......kkk.',
        '..............'
    ],
    saboteur_0: [
        '....kkkk....',
        '...kPPPPk...',
        '..kPPPPPPk..',
        '..kPooooPk..',
        '..kPPPPPPk..',
        '.kttttttttk.',
        'kttOOOOOOttk',
        'ktOggggggOtk',
        'kttOOOOOOttk',
        '.kttttttttk.',
        '..kPP..PPk..',
        '..kk....kk..'
    ],
    saboteur_1: [
        '............',
        '....kkkk....',
        '...kPPPPk...',
        '..kPPPPPPk..',
        '..kPooooPk..',
        '.kttttttttk.',
        'kttOOOOOOttk',
        'ktOwwwwwwOtk',
        'kttOOOOOOttk',
        '.kttttttttk.',
        '.kPP....PPk.',
        '.kk......kk.'
    ],
    boss_0: [
        '....kk....kk....',
        '...kggk..kggk...',
        '...kgGkkkkGgk...',
        '..kPPPPPPPPPPk..',
        '.kPPppPPPPppPPk.',
        '.kPPPPPPPPPPPPk.',
        'kPPPPggggggPPPPk',
        'kPPgPPPPPPPPgPPk',
        'kPPPPPPPPPPPPPPk',
        'kPPPPPPPPPPPPPPk',
        'kPPgPPPPPPPPgPPk',
        '.kPPPPPPPPPPPPk.',
        '.kDDDDDDDDDDDDk.',
        '..kDDDD..DDDDk..',
        '..kDDDk..kDDDk..',
        '..kkkk....kkkk..'
    ],
    boss_1: [
        '................',
        '....kk....kk....',
        '...kggk..kggk...',
        '...kgGkkkkGgk...',
        '..kPPPPPPPPPPk..',
        '.kPPppPPPPppPPk.',
        '.kPPPPPPPPPPPPk.',
        'kPPPPggggggPPPPk',
        'kPPgPPPPPPPPgPPk',
        'kPPPPPPPPPPPPPPk',
        'kPPgPPPPPPPPgPPk',
        '.kPPPPPPPPPPPPk.',
        '.kDDDDDDDDDDDDk.',
        '.kDDDk....kDDDk.',
        '.kkkk......kkkk.',
        '................'
    ],
    // Bâtiments (20x20)
    bld_mine: [
        '.....kkkkkkkkkk.....',
        '...kkTTTTTTTTTTkk...',
        '..kTTttttttttttTTk..',
        '.kTTtDDDDDDDDDDtTTk.',
        '.kTtDDkkkkkkkkDDtTk.',
        'kTTDkk........kkDTTk',
        'kTtDk...gggg...kDtTk',
        'kTtDk..gGGGGg..kDtTk',
        'kTtDk..gggggg..kDtTk',
        'kTtDk..gGGGGg..kDtTk',
        'kTTDkkkkkkkkkkkkDTTk',
        'kTTTTTTTTTTTTTTTTTTk',
        '.kkkkkkkkkkkkkkkkkk.'
    ],
    bld_barracks: [
        '.........kk.........',
        '.......kkRRkk.......',
        '.....kkRRRRRRkk.....',
        '...kkRRRRRRRRRRkk...',
        '.kkRRRRRRRRRRRRRRkk.',
        'kTTTTTTTTTTTTTTTTTTk',
        'kTttTssTTTTTTssTttTk',
        'kTttTsgsTTTTsgsTttTk',
        'kTttTssTTTTTTssTttTk',
        'kTTTTTTkkkkkkTTTTTTk',
        'kTTTTTkkDDDDkkTTTTTk',
        'kTTTTTkDDDDDDkTTTTTk',
        'kTTTTTkDDDDDDkTTTTTk',
        '.kkkkkkkkkkkkkkkkkk.'
    ],
    bld_tower: [
        '....kk...kk...kk....',
        '....ksk.kssk.ksk....',
        '....kssssssssssk....',
        '....kddddddddddk....',
        '.....kddddddddk.....',
        '.....kddkkkkddk.....',
        '.....kddk..kddk.....',
        '.....kddk..kddk.....',
        '.....kddkkkkddk.....',
        '.....kddddddddk.....',
        '....kddddddddddk....',
        '....kddddddddddk....',
        '...kddddddddddddk...',
        '...kddddddddddddk...',
        '..kDDDDDDDDDDDDDDk..',
        '..kkkkkkkkkkkkkkkk..'
    ],
    bld_mason: [
        '....kkkkkkkkkkkk....',
        '..kkddddddddddddkk..',
        '.kddssssssssssssddk.',
        'kddssssssssssssssddk',
        'kTTTTTTTTTTTTTTTTTTk',
        'kTttTkkkkkkTTTTttTTk',
        'kTttTkDDDDkTTTTttTTk',
        'kTttTkDDDDkTTssssTTk',
        'kTTTTkkkkkkTTswwsTTk',
        'kTTTTTTTTTTTTssssTTk',
        'kTTTTTTTTTTTTTTTTTTk',
        '.kkkkkkkkkkkkkkkkkk.'
    ],
    // Décors atmosphériques
    tree_pine: [
        '.......kk.......',
        '......kmmk......',
        '.....kmmmmk.....',
        '....kmmMMmmk....',
        '.....kmmmmk.....',
        '....kmmmmmmk....',
        '...kmmMMMMmmk...',
        '..kmmmmmmmmmmk..',
        '....kmmmmmmk....',
        '...kmmmmmmmmk...',
        '..kmmMMMMMMmmk..',
        '.kmmmmmmmmmmmmk.',
        '......kTTk......',
        '......kTTk......',
        '.....kTTTTk.....'
    ],
    lantern: [
        '...kkkk...',
        '..kddddk..',
        '..koggok..',
        '..koggok..',
        '..kddddk..',
        '...kddk...',
        '...kddk...',
        '...kddk...',
        '..kDDDDk..'
    ],
    ruin_pillar: [
        '...kkkkk...',
        '..kDDDDDk..',
        '..kDpppDk..',
        '..kDDDDDk..',
        '...kDDDk...',
        '...kDpDk...',
        '...kDDDk...',
        '..kDDDDDk..',
        '.kDDDDDDDk.'
    ]
};

export class PixelArtBank {
    constructor() {
        this.sprites = {};
        this.terrainCanvas = null;
        this._bakeAllSprites();
    }

    _bakeAllSprites() {
        const scales = {
            king_0: 3,
            king_1: 3,
            soldier_0: 3,
            soldier_1: 3,
            goblin_0: 3,
            goblin_1: 3,
            brute_0: 3,
            brute_1: 3,
            saboteur_0: 3,
            saboteur_1: 3,
            boss_0: 4,
            boss_1: 4,
            bld_mine: 4,
            bld_barracks: 4,
            bld_tower: 4,
            bld_mason: 4,
            tree_pine: 3,
            lantern: 3,
            ruin_pillar: 3
        };

        for (const [name, grid] of Object.entries(SPRITE_GRIDS)) {
            const scale = scales[name] || 3;
            this.sprites[name] = {
                normal: this._bakeGrid(grid, scale, null),
                flash: this._bakeGrid(grid, scale, '#ffffff')
            };
        }
    }

    _bakeGrid(grid, scale, overrideColor) {
        const h = grid.length;
        const w = grid[0].length;
        const canvas = document.createElement('canvas');
        canvas.width = w * scale;
        canvas.height = h * scale;
        const ctx = canvas.getContext('2d');
        ctx.imageSmoothingEnabled = false;

        for (let y = 0; y < h; y++) {
            const row = grid[y];
            for (let x = 0; x < w; x++) {
                const ch = row[x];
                const color = PALETTE[ch];
                if (!color) continue;
                ctx.fillStyle = overrideColor || color;
                ctx.fillRect(x * scale, y * scale, scale, scale);
            }
        }
        return canvas;
    }

    getSprite(name, isFlash = false) {
        const entry = this.sprites[name];
        if (!entry) return null;
        return isFlash ? entry.flash : entry.normal;
    }

    bakeTerrain(logicalWidth, logicalHeight, wallX, gateTopY, gateBottomY) {
        // Résolution divisée par 2 pour obtenir un grain Pixel Art 2x2 net et ultra-rapide
        const w = Math.floor(logicalWidth / 2);
        const h = Math.floor(logicalHeight / 2);
        const wx = Math.floor(wallX / 2);
        const gateMidY = Math.floor((gateTopY + gateBottomY) * 0.25);

        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        ctx.imageSmoothingEnabled = false;

        // 1. Base du Village (Gauche) : Herbe mousse riche et organique
        ctx.fillStyle = '#22382e';
        ctx.fillRect(0, 0, wx, h);

        // 2. Base des Terres Désolées (Droite) : Cendre & ardoise sombre
        ctx.fillStyle = '#1c1821';
        ctx.fillRect(wx, 0, w - wx, h);

        // Générateur pseudo-aléatoire déterministe pour une texture homogène
        let seed = 1337;
        const rand = () => {
            seed = (seed * 16807) % 2147483647;
            return (seed - 1) / 2147483646;
        };

        // 3. Grain pixel art sur l'herbe du village
        for (let i = 0; i < 2400; i++) {
            const px = Math.floor(rand() * (wx - 4));
            const py = Math.floor(rand() * h);
            const r = rand();
            ctx.fillStyle = r < 0.45 ? '#2b473a' : r < 0.8 ? '#1a2c24' : '#3a5e4c';
            ctx.fillRect(px, py, 2, 1);
            if (r > 0.88) {
                // Petite touffe d'herbe verticale
                ctx.fillStyle = '#48755e';
                ctx.fillRect(px, py - 1, 1, 2);
            }
        }

        // 4. Chemin de pavés médiévaux reliant les emplacements à la porte
        const roadTop = gateMidY - 14;
        const roadH = 28;
        ctx.fillStyle = '#2e343d';
        ctx.fillRect(36, roadTop, wx - 36, roadH);

        // Pavés individuels irréguliers
        for (let ry = roadTop + 2; ry < roadTop + roadH - 3; ry += 5) {
            for (let rx = 38; rx < wx - 6; rx += 7) {
                const offset = (ry % 2) * 3;
                const stoneColor = rand() < 0.5 ? '#434c59' : rand() < 0.8 ? '#556070' : '#353c47';
                ctx.fillStyle = stoneColor;
                ctx.fillRect(rx + offset, ry, 5, 3);
            }
        }

        // 5. Grain pixel art sur les Terres Désolées (Cratères, cailloux, terre craquelée)
        for (let i = 0; i < 3200; i++) {
            const px = wx + Math.floor(rand() * (w - wx));
            const py = Math.floor(rand() * h);
            const r = rand();
            ctx.fillStyle = r < 0.5 ? '#25202c' : r < 0.85 ? '#151219' : '#342d3d';
            ctx.fillRect(px, py, r > 0.9 ? 3 : 2, 1);
        }

        // 6. Chemin de terre battue devant la porte (zone de combat principal)
        for (let i = 0; i < 450; i++) {
            const px = wx + 4 + Math.floor(rand() * 140);
            const py = gateMidY - 45 + Math.floor(rand() * 90);
            ctx.fillStyle = rand() < 0.5 ? '#2d2633' : '#3d3445';
            ctx.fillRect(px, py, 3, 2);
        }

        this.terrainCanvas = canvas;
    }
}