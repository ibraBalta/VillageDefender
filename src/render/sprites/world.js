// Sprites pixel art HD modernes des bâtiments (36x28 @ scale 2), décors et pièces

class PixelGrid {
    constructor(w, h) {
        this.w = w;
        this.h = h;
        this.data = Array.from({ length: h }, () => Array(w).fill('.'));
    }

    set(x, y, ch) {
        x = Math.round(x);
        y = Math.round(y);
        if (x >= 0 && x < this.w && y >= 0 && y < this.h) {
            this.data[y][x] = ch;
        }
    }

    get(x, y) {
        if (x < 0 || x >= this.w || y < 0 || y >= this.h) return '.';
        return this.data[y][x];
    }

    rect(x, y, w, h, ch) {
        for (let py = y; py < y + h; py++) {
            for (let px = x; px < x + w; px++) {
                this.set(px, py, ch);
            }
        }
    }

    hline(x1, x2, y, ch) {
        const a = Math.min(x1, x2);
        const b = Math.max(x1, x2);
        for (let x = a; x <= b; x++) this.set(x, y, ch);
    }

    vline(x, y1, y2, ch) {
        const a = Math.min(y1, y2);
        const b = Math.max(y1, y2);
        for (let y = a; y <= b; y++) this.set(x, y, ch);
    }

    ellipse(cx, cy, rx, ry, ch) {
        for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) {
            for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
                const nx = (x - cx) / rx;
                const ny = (y - cy) / ry;
                if (nx * nx + ny * ny <= 1.0) this.set(x, y, ch);
            }
        }
    }

    // Maçonnerie de pierre détaillée avec joints décalés et arêtes éclairées
    stoneWall(x, y, w, h, base = '2', light = '3', hi = '4', dark = '1') {
        this.rect(x, y, w, h, base);
        for (let py = y; py < y + h; py++) {
            const row = py - y;
            if (row % 3 === 0) {
                this.hline(x, x + w - 1, py, dark);
            } else if (row % 3 === 1) {
                for (let px = x; px < x + w; px++) {
                    const blockIdx = Math.floor((px - x + (Math.floor(row / 3) % 2) * 3) / 5);
                    this.set(px, py, blockIdx % 3 === 0 ? hi : light);
                }
            }
            if (row % 3 !== 0) {
                const offset = (Math.floor(row / 3) % 2) * 3;
                for (let px = x + offset; px < x + w; px += 5) {
                    this.set(px, py, dark);
                }
            }
        }
        // Socle ombré et coin supérieur éclairé
        this.hline(x, x + w - 1, y + h - 1, dark);
        this.vline(x, y, y + h - 1, light);
        this.vline(x + w - 1, y, y + h - 1, dark);
    }

    // Mur colombage / planches bois modernes
    timberWall(x, y, w, h, main = '7', light = '8', dark = '6', plaster = 'a', plasterShade = 'A') {
        this.rect(x, y, w, h, plaster);
        this.hline(x, x + w - 1, y, plasterShade);
        this.hline(x, x + w - 1, y + 1, plasterShade);
        this.vline(x + w - 1, y, y + h - 1, plasterShade);
        // Poutres d'encadrement
        this.hline(x, x + w - 1, y, dark);
        this.hline(x, x + w - 1, y + h - 1, dark);
        this.vline(x, y, y + h - 1, main);
        this.vline(x + 1, y, y + h - 1, light);
        this.vline(x + w - 2, y, y + h - 1, main);
        this.vline(x + w - 1, y, y + h - 1, dark);
    }

    // Toit en pente avec tuiles texturées et ombre portée sous l'avant-toit
    pitchedRoof(cx, topY, height, halfBaseW, palette) {
        const { hi, mid, dark, rim, shadow } = palette;
        for (let r = 0; r < height; r++) {
            const y = topY + r;
            const halfW = Math.round(1 + ((r + 1) / height) * (halfBaseW - 1));
            for (let x = cx - halfW; x <= cx + halfW; x++) {
                const isLeftSide = x < cx;
                const shingle = ((x + (r % 2) * 2) % 3 === 0) && r > 0;
                let col;
                if (r === 0 || (r === 1 && isLeftSide)) col = rim;
                else if (r === height - 1) col = dark;
                else if (isLeftSide) col = shingle ? mid : hi;
                else col = shingle ? dark : mid;
                this.set(x, y, col);
            }
            // Reflet de faîtage
            this.set(cx, y, r < 2 ? rim : hi);
        }
        // Avant-toit + ombre portée
        const baseL = cx - halfBaseW;
        const baseR = cx + halfBaseW;
        this.hline(baseL, baseR, topY + height - 1, shadow || '0');
    }

    // Porte cintrée en chêne/fer
    archedDoor(cx, bottomY, halfW, height, fill = '6', trim = '2', accent = 'H') {
        const topY = bottomY - height + 1;
        for (let y = topY; y <= bottomY; y++) {
            const isArch = y === topY;
            const hw = isArch ? Math.max(1, halfW - 1) : halfW;
            for (let x = cx - hw; x <= cx + hw; x++) {
                this.set(x, y, fill);
            }
            // Encadrement de pierre
            this.set(cx - hw - 1, y, trim);
            this.set(cx + hw + 1, y, '1');
        }
        this.hline(cx - halfW + 1, cx + halfW - 1, topY - 1, '4');
        // Planches verticales & ferrure
        for (let y = topY + 1; y <= bottomY; y++) {
            if (halfW >= 2) this.set(cx, y, '0');
        }
        this.set(cx + Math.max(1, halfW - 1), bottomY - Math.floor(height / 2), accent);
    }

    // Fenêtre lumineuse encadrée
    window(x, y, w, h, frame = '6', glow = 'g', hi = 'w') {
        this.rect(x - 1, y - 1, w + 2, h + 2, frame);
        this.rect(x, y, w, h, glow);
        this.set(x, y, hi);
        if (w >= 3) this.vline(x + Math.floor(w / 2), y, y + h - 1, frame);
    }

    // Ajoute automatiquement un contour extérieur propre de 1px
    addOutline(color = 'k') {
        const toOutline = [];
        for (let y = 0; y < this.h; y++) {
            for (let x = 0; x < this.w; x++) {
                if (this.data[y][x] !== '.') continue;
                let touches = false;
                for (let dy = -1; dy <= 1 && !touches; dy++) {
                    for (let dx = -1; dx <= 1 && !touches; dx++) {
                        if (Math.abs(dx) + Math.abs(dy) !== 1) continue;
                        const nx = x + dx;
                        const ny = y + dy;
                        if (nx >= 0 && nx < this.w && ny >= 0 && ny < this.h && this.data[ny][nx] !== '.') {
                            touches = true;
                        }
                    }
                }
                if (touches) toOutline.push([x, y]);
            }
        }
        for (const [x, y] of toOutline) this.data[y][x] = color;
    }

    toArray() {
        return this.data.map((row) => row.join(''));
    }
}

// =========================================================================
// 1. CASERNE ROYALE (bld_barracks, 36x28) — Toit tuiles saphir, créneaux, blason épées
// =========================================================================
function buildBarracks() {
    const g = new PixelGrid(36, 28);
    // Base pierre fortifiée
    g.stoneWall(5, 19, 26, 8);
    // Étage colombage clair
    g.timberWall(6, 12, 24, 7, '7', '8', '6', 'a', 'A');
    // Ombre sous avant-toit
    g.hline(6, 29, 12, '0');
    g.hline(6, 29, 13, '1');
    // Toit bleu royal en tuiles
    g.pitchedRoof(17, 3, 10, 14, { rim: 'i', hi: 'b', mid: 'Y', dark: 'q', shadow: 'y' });
    // Faîtage doré
    g.vline(17, 1, 3, 'H');
    g.set(17, 1, 'j');
    g.set(18, 2, 'b');
    g.set(19, 2, 'Y');
    // Tourelle gauche miniature
    g.stoneWall(3, 15, 5, 12);
    g.hline(3, 7, 14, '4');
    g.set(3, 13, '4'); g.set(5, 13, '4'); g.set(7, 13, '3');
    // Grande porte royale
    g.archedDoor(17, 26, 3, 7, '6', '4', 'g');
    // Fenêtres lumineuses
    g.window(10, 15, 2, 2, '6', 'g', 'w');
    g.window(23, 15, 2, 2, '6', 'g', 'w');
    // Blason bleu & or au-dessus de la porte
    g.rect(15, 14, 5, 4, 'q');
    g.rect(16, 15, 3, 2, 'Y');
    g.set(17, 15, 'j');
    g.set(17, 16, 'H');
    g.addOutline('k');
    return g.toArray();
}

// =========================================================================
// 2. CAMP D'ARCHERIE (bld_archery, 36x28) — Pavillon forestier, toit émeraude, cibles
// =========================================================================
function buildArchery() {
    const g = new PixelGrid(36, 28);
    // Soubassement bois & pierre moussue
    g.stoneWall(6, 21, 24, 6, '2', '3', '4', '1');
    // Touches de mousse
    g.set(7, 25, 'M'); g.set(8, 26, 'z'); g.set(27, 25, 'M'); g.set(28, 26, 'v');
    // Murs bois chauds
    g.rect(7, 12, 22, 9, '7');
    for (let y = 13; y < 21; y += 2) g.hline(7, 28, y, '6');
    for (let x = 8; x < 28; x += 6) g.vline(x, 12, 20, '8');
    // Ombre sous avant-toit
    g.hline(7, 28, 12, '0');
    // Toit émeraude forestier
    g.pitchedRoof(17, 3, 10, 14, { rim: 'Z', hi: 'z', mid: 'M', dark: 'Q', shadow: 'v' });
    // Fanion vert/or au sommet
    g.vline(17, 1, 3, '8');
    g.set(18, 1, 'z'); g.set(19, 1, 'Z'); g.set(18, 2, 'M');
    // Porte en bois
    g.archedDoor(17, 26, 3, 7, '6', '8', 'j');
    // Deux cibles d'archerie sur trépieds (gauche et droite)
    const drawTarget = (cx, cy) => {
        g.vline(cx, cy + 2, 26, '6');
        g.ellipse(cx, cy, 2.6, 2.6, 'w');
        g.ellipse(cx, cy, 1.7, 1.7, 'r');
        g.set(cx, cy, 'g');
    };
    drawTarget(10, 18);
    drawTarget(25, 18);
    // Petite lucarne dorée
    g.window(16, 14, 3, 2, '6', 'g', 'w');
    g.addOutline('k');
    return g.toArray();
}

// =========================================================================
// 3. ÉCURIE ROYALE (bld_stable, 36x28) — Toit mansardé or/bois, arche ouverte, foin
// =========================================================================
function buildStable() {
    const g = new PixelGrid(36, 28);
    // Murs bois robuste + pierre en bas
    g.stoneWall(4, 21, 28, 6);
    g.timberWall(5, 12, 26, 9, '7', '8', '6', '9', '8');
    // Toit mansardé (grange royale ambre/or/bois)
    for (let r = 0; r < 9; r++) {
        const y = 4 + r;
        const hw = r < 4 ? 7 + r * 2 : 14 + Math.floor((r - 3) * 0.6);
        for (let x = 17 - hw; x <= 17 + hw; x++) {
            const left = x < 17;
            const tile = (x + r) % 3 === 0;
            const col = r === 0 ? 'j' : r === 8 ? '6' : left ? (tile ? 'H' : 'J') : (tile ? 'h' : 'G');
            g.set(x, y, col);
        }
    }
    g.hline(3, 31, 12, '0');
    // Large arche d'écurie centrale avec foin doré
    g.rect(11, 17, 13, 10, '0');
    g.hline(12, 22, 16, '8');
    g.vline(11, 17, 26, '8');
    g.vline(23, 17, 26, '6');
    // Bottes de foin dorées dedans
    g.rect(12, 23, 5, 4, 'G');
    g.hline(12, 16, 23, 'g');
    g.set(13, 24, 'j'); g.set(15, 25, 'H');
    // Fer à cheval doré au fronton
    g.rect(15, 13, 5, 3, '6');
    g.set(16, 13, 'g'); g.set(18, 13, 'g');
    g.set(16, 14, 'H'); g.set(18, 14, 'H');
    g.hline(16, 18, 15, 'j');
    // Enclos / barrière bois à droite
    g.vline(27, 20, 26, '8');
    g.vline(30, 20, 26, '7');
    g.hline(25, 31, 22, '9');
    g.hline(25, 31, 24, '8');
    // Lanterne chaude à gauche
    g.set(8, 16, 'g'); g.set(9, 16, 'w'); g.set(8, 17, 'o');
    g.addOutline('k');
    return g.toArray();
}

// =========================================================================
// 4. BASTION LOURD (bld_citadel, 36x28) — Donjon crénelé à 3 tours & herse
// =========================================================================
function buildCitadel() {
    const g = new PixelGrid(36, 28);
    // Tour centrale haute
    g.stoneWall(11, 6, 14, 21, '2', '3', '4', '1');
    // Tourelles latérales
    g.stoneWall(4, 11, 8, 16, '2', '3', '4', '1');
    g.stoneWall(24, 11, 8, 16, '2', '3', '4', '1');
    // Créneaux sculptés (tour centrale)
    g.hline(10, 25, 5, '4');
    g.hline(10, 25, 6, '1');
    for (let x = 10; x <= 24; x += 4) {
        g.rect(x, 3, 2, 2, '4');
        g.set(x, 3, '5');
    }
    // Créneaux latéraux
    for (const bx of [3, 23]) {
        g.hline(bx, bx + 9, 10, '4');
        g.hline(bx, bx + 9, 11, '1');
        g.rect(bx, 8, 2, 2, '4');
        g.rect(bx + 4, 8, 2, 2, '4');
        g.rect(bx + 8, 8, 2, 2, '3');
    }
    // Brasero enflammé au sommet
    g.rect(15, 3, 6, 2, '1');
    g.rect(16, 2, 4, 1, 'o');
    g.set(17, 1, 'g'); g.set(18, 1, 'w');
    // Bannière royale centrale
    g.rect(15, 9, 6, 6, 'q');
    g.rect(16, 10, 4, 4, 'Y');
    g.vline(17, 10, 13, 'g');
    g.hline(16, 19, 11, 'j');
    // Grande herse de fer
    g.archedDoor(17, 26, 4, 8, '0', '4', 's');
    for (let x = 15; x <= 19; x += 2) g.vline(x, 20, 26, 'L');
    g.hline(14, 20, 22, 'l');
    g.hline(14, 20, 24, 'l');
    // Meurtrières illuminées latérales
    g.vline(7, 15, 18, 'o'); g.set(7, 15, 'g');
    g.vline(28, 15, 18, 'o'); g.set(28, 15, 'g');
    g.addOutline('k');
    return g.toArray();
}

// =========================================================================
// 5. POUDRIÈRE ROYALE (bld_powder, 36x28) — Coupole cuivre/rouge, cheminée, tonneaux
// =========================================================================
function buildPowder() {
    const g = new PixelGrid(36, 28);
    // Cheminée de brique à droite avec fumée/braise
    g.stoneWall(24, 5, 5, 14, 'K', '7', '8', '0');
    g.hline(23, 29, 5, '4');
    g.set(26, 3, 'o'); g.set(27, 2, 'g'); g.set(25, 2, 'L');
    // Corps principal pierre sombre + bande bronze
    g.stoneWall(5, 14, 24, 13, '1', '2', '3', '0');
    g.hline(5, 28, 14, 'H');
    g.hline(5, 28, 15, '6');
    // Coupole bombée cuivre/cramoisi
    g.ellipse(16, 12, 11, 7, 'S');
    g.ellipse(15, 11, 9, 5.5, 'R');
    g.ellipse(14, 10, 6, 3.5, 'r');
    g.ellipse(13, 9, 3, 1.8, 'o');
    g.set(16, 4, 'H'); g.set(16, 3, 'g'); g.set(16, 2, 'w');
    // Porte renforcée
    g.archedDoor(16, 26, 3, 7, '6', 'H', 'j');
    // Fenêtre de fourneau ardent
    g.window(9, 17, 3, 3, '1', 'o', 'g');
    g.set(10, 18, 'w');
    // Tonneaux de poudre empilés dehors à droite
    g.rect(25, 21, 5, 6, '7');
    g.vline(26, 21, 26, '8');
    g.hline(25, 29, 22, 'H');
    g.hline(25, 29, 25, 'H');
    g.set(27, 20, 'o'); g.set(28, 19, 'g');
    g.addOutline('k');
    return g.toArray();
}

// =========================================================================
// 6. CRYPTE ASTRALE (bld_grave, 36x28) — Flèche gothique violette, cristal flottant
// =========================================================================
function buildGrave() {
    const g = new PixelGrid(36, 28);
    // Corps gothique pierre froide
    g.stoneWall(7, 13, 22, 14, '1', '2', '3', '0');
    // Contreforts latéraux pointus
    g.stoneWall(4, 16, 4, 11, '1', '2', '3', '0');
    g.stoneWall(28, 16, 4, 11, '1', '2', '3', '0');
    g.set(5, 15, 'p'); g.set(29, 15, 'p');
    // Toit gothique aigu pourpre/améthyste
    g.pitchedRoof(17, 5, 9, 12, { rim: 'X', hi: 'p', mid: 'x', dark: 'P', shadow: 'V' });
    // Cristal astral flottant relié par l'arête de flèche
    g.vline(17, 1, 5, 'p');
    g.rect(16, 2, 3, 3, 'N');
    g.set(17, 2, 'w'); g.set(17, 3, 'c'); g.set(16, 3, 'X');
    // Portail ogival lumineux violet/cyan
    g.archedDoor(17, 26, 3, 8, 'V', 'p', 'c');
    g.vline(17, 20, 25, 'c');
    g.set(17, 21, 'I');
    // Vitraux ogivaux latéraux
    g.window(10, 16, 2, 4, '0', 'p', 'X');
    g.window(23, 16, 2, 4, '0', 'p', 'X');
    g.addOutline('k');
    return g.toArray();
}

// =========================================================================
// 7. FONDERIE PYRO (bld_foundry, 36x28) — Double cheminée de lave, creuset incandescent
// =========================================================================
function buildFoundry() {
    const g = new PixelGrid(36, 28);
    // Double cheminée industrielle massive
    g.stoneWall(6, 4, 6, 12, '1', '2', '3', '0');
    g.stoneWall(24, 4, 6, 12, '1', '2', '3', '0');
    g.hline(5, 12, 4, '4');
    g.hline(23, 30, 4, '4');
    // Flammes aux cheminées
    g.rect(7, 2, 4, 2, 'O'); g.rect(8, 1, 2, 2, 'o'); g.set(9, 1, 'g');
    g.rect(25, 2, 4, 2, 'O'); g.rect(26, 1, 2, 2, 'o'); g.set(27, 1, 'g');
    // Bâtiment principal fonte & brique rouge
    g.stoneWall(4, 13, 28, 14, '1', '2', '3', '0');
    // Toit plat cramoisi/bronze
    g.rect(5, 10, 26, 4, 'S');
    g.hline(6, 29, 10, 'r');
    g.hline(6, 29, 11, 'W');
    g.hline(5, 30, 13, '0');
    // Creuset central de lave incandescente
    g.archedDoor(17, 26, 4, 8, 'O', '4', 'g');
    g.rect(15, 21, 5, 5, 'o');
    g.rect(16, 22, 3, 3, 'g');
    g.set(17, 23, 'w');
    // Fenêtres braises latérales
    g.window(8, 17, 3, 3, '0', 'o', 'j');
    g.window(24, 17, 3, 3, '0', 'o', 'j');
    g.addOutline('k');
    return g.toArray();
}

// =========================================================================
// 8. FORGE RUNIQUE (bld_forge, 36x28) — Temple monolithique pierre & cristaux d'azur
// =========================================================================
function buildForge() {
    const g = new PixelGrid(36, 28);
    // Piliers monolithiques en gradins
    g.stoneWall(5, 11, 26, 16, '1', '2', '3', '0');
    g.stoneWall(9, 6, 18, 6, '2', '3', '4', '1');
    // Fronton taillé biseauté
    g.hline(11, 24, 5, '4');
    g.hline(13, 22, 4, '5');
    // Grand cristal d'azur jaillissant du faîte
    g.rect(15, 2, 5, 5, 'Y');
    g.rect(16, 1, 3, 5, 'b');
    g.vline(17, 1, 5, 'I');
    g.set(17, 1, 'w');
    // Cristaux latéraux sur les coins
    g.rect(6, 8, 3, 4, 'Y'); g.vline(7, 7, 10, 'c'); g.set(7, 7, 'I');
    g.rect(27, 8, 3, 4, 'Y'); g.vline(28, 7, 10, 'c'); g.set(28, 7, 'I');
    // Portail runique brillant
    g.archedDoor(17, 26, 4, 9, 'y', '4', 'c');
    g.rect(15, 20, 5, 6, 'q');
    g.vline(17, 19, 25, 'c');
    g.hline(15, 19, 22, 'b');
    g.set(17, 22, 'w');
    // Veines runiques lumineuses sur la pierre
    g.vline(10, 14, 22, 'b'); g.set(10, 16, 'I');
    g.vline(25, 14, 22, 'b'); g.set(25, 16, 'I');
    g.addOutline('k');
    return g.toArray();
}

// =========================================================================
// DÉCORS HD (scale 2) : Sapin (26x28), Lampadaire (14x22), Obélisque (18x24)
// =========================================================================
function buildTreePine() {
    const g = new PixelGrid(26, 28);
    // Tronc noueux + racines
    g.rect(11, 20, 4, 7, '7');
    g.vline(11, 20, 26, '8');
    g.vline(14, 20, 26, '6');
    g.hline(9, 16, 26, '6');
    g.set(10, 25, '7'); g.set(15, 25, '6');
    // 4 strates de feuillage touffu avec dégradé émeraude -> forêt profonde
    const tiers = [
        { y: 15, h: 7, maxW: 11 },
        { y: 10, h: 6, maxW: 9 },
        { y: 5, h: 6, maxW: 7 },
        { y: 1, h: 5, maxW: 4 }
    ];
    for (const t of tiers) {
        for (let r = 0; r < t.h; r++) {
            const hw = Math.max(1, Math.round(((r + 1) / t.h) * t.maxW));
            const y = t.y + r;
            for (let x = 12 - hw; x <= 12 + hw; x++) {
                const left = x < 12;
                const dapple = (x * 3 + y * 5) % 4 === 0;
                let col;
                if (r === t.h - 1) col = 'v';
                else if (r === 0 && left) col = 'Z';
                else if (left) col = dapple ? 'm' : 'z';
                else col = dapple ? 'Q' : 'M';
                g.set(x, y, col);
            }
        }
    }
    g.set(12, 1, 'Z');
    g.addOutline('k');
    return g.toArray();
}

function buildLantern() {
    const g = new PixelGrid(14, 22);
    // Socle & mât fer forgé
    g.rect(4, 19, 6, 2, '1');
    g.hline(5, 8, 18, '3');
    g.vline(6, 7, 18, '2');
    g.vline(7, 7, 18, '1');
    // Potence courbée
    g.hline(6, 10, 4, '3');
    g.set(7, 5, '2');
    g.set(10, 5, '2');
    // Cage de verre dorée lumineuse
    g.hline(8, 12, 6, '4');
    g.rect(9, 7, 3, 4, 'o');
    g.rect(9, 7, 2, 3, 'g');
    g.set(10, 8, 'w');
    g.hline(8, 12, 11, '2');
    g.set(10, 12, '1');
    g.addOutline('k');
    return g.toArray();
}

function buildRuinPillar() {
    const g = new PixelGrid(18, 24);
    // Socle fissuré
    g.stoneWall(3, 19, 12, 4, '1', '2', '3', '0');
    // Colonne obélisque biseautée
    g.stoneWall(5, 6, 8, 13, '1', '2', '3', '0');
    g.rect(6, 4, 6, 2, '2');
    g.hline(7, 10, 3, '4');
    g.hline(8, 9, 2, '5');
    // Runes violettes gravées lumineuses
    g.rect(8, 7, 2, 3, 'N');
    g.set(8, 8, 'X');
    g.set(9, 12, 'p');
    g.set(8, 14, 'N');
    g.set(8, 15, 'p');
    // Touffe de mousse à la base
    g.set(4, 21, 'Q'); g.set(13, 21, 'M');
    g.addOutline('k');
    return g.toArray();
}

// =========================================================================
// PIÈCES D'OR ANIMÉES (10x10 @ scale 1.5 -> 15x15px net et brillant)
// =========================================================================
function buildCoin(rx) {
    const g = new PixelGrid(10, 10);
    g.ellipse(4.5, 4.5, rx, 3.6, 'H');
    if (rx >= 2.5) {
        g.ellipse(4.2, 4.2, rx - 0.8, 2.6, 'g');
        g.set(4, 3, 'w');
        g.set(3, 4, 'j');
        g.set(5, 5, 'G');
    } else if (rx >= 1.5) {
        g.vline(4, 2, 7, 'g');
        g.set(4, 3, 'w');
    } else {
        g.vline(4, 2, 7, 'j');
        g.set(4, 3, 'w');
    }
    g.addOutline('k');
    return g.toArray();
}

export const WORLD_SPRITES = {
    bld_barracks: buildBarracks(),
    bld_archery: buildArchery(),
    bld_stable: buildStable(),
    bld_citadel: buildCitadel(),
    bld_powder: buildPowder(),
    bld_grave: buildGrave(),
    bld_foundry: buildFoundry(),
    bld_forge: buildForge(),

    tree_pine: buildTreePine(),
    lantern: buildLantern(),
    ruin_pillar: buildRuinPillar(),

    coin_0: buildCoin(3.6),
    coin_1: buildCoin(2.4),
    coin_2: buildCoin(1.1),
    coin_3: buildCoin(2.4)
};
