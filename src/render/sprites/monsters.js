// Sprites pixel art HD modernes des 11 ennemis (Tier 1 + Tier 2 + 2 Boss, scale entier x2)
// Orientés vers la gauche, shading 5 tons hue-shifted, proportions organiques, contour 1px automatique

class SpriteCanvas {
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

    rect(x, y, w, h, ch) {
        for (let py = Math.round(y); py < Math.round(y + h); py++) {
            for (let px = Math.round(x); px < Math.round(x + w); px++) {
                this.set(px, py, ch);
            }
        }
    }

    hline(x1, x2, y, ch) {
        const a = Math.min(Math.round(x1), Math.round(x2));
        const b = Math.max(Math.round(x1), Math.round(x2));
        for (let x = a; x <= b; x++) this.set(x, y, ch);
    }

    vline(x, y1, y2, ch) {
        const a = Math.min(Math.round(y1), Math.round(y2));
        const b = Math.max(Math.round(y1), Math.round(y2));
        for (let y = a; y <= b; y++) this.set(x, y, ch);
    }

    line(x0, y0, x1, y1, ch, thick = 1) {
        x0 = Math.round(x0); y0 = Math.round(y0);
        x1 = Math.round(x1); y1 = Math.round(y1);
        const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
        for (let i = 0; i <= steps; i++) {
            const x = Math.round(x0 + ((x1 - x0) * i) / steps);
            const y = Math.round(y0 + ((y1 - y0) * i) / steps);
            this.set(x, y, ch);
            if (thick >= 2) {
                this.set(x + 1, y, ch);
                this.set(x, y + 1, ch);
            }
            if (thick >= 3) {
                this.set(x - 1, y, ch);
                this.set(x, y - 1, ch);
            }
        }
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

    limb(x0, y0, x1, y1, r, main, hi = null) {
        const steps = Math.max(Math.hypot(x1 - x0, y1 - y0) * 1.4, 2);
        for (let i = 0; i <= steps; i++) {
            const t = i / steps;
            const x = x0 + (x1 - x0) * t;
            const y = y0 + (y1 - y0) * t;
            this.ellipse(x, y, r, r, main);
            if (hi) this.set(x + Math.max(0, r - 0.8), y - Math.max(0, r - 0.8), hi);
        }
    }

    addOutline(color = 'k') {
        const pts = [];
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
                if (touches) pts.push([x, y]);
            }
        }
        for (const [x, y] of pts) this.data[y][x] = color;
    }

    toArray() {
        return this.data.map((r) => r.join(''));
    }
}

function drawLeftLegs(g, cx, hipY, footY, phase, pal) {
    const strides = [
        { lx: -3, ly: 0, rx: 3, ry: 0 },
        { lx: -1, ly: -1, rx: 2, ry: 0 },
        { lx: 3, ly: 0, rx: -3, ry: 0 },
        { lx: 2, ly: 0, rx: -1, ry: -1 },
        { lx: -4, ly: 0, rx: 4, ry: 0 }
    ];
    const s = strides[phase] || strides[0];
    // Jambe arrière
    g.limb(cx + 1, hipY, cx + s.rx, footY + s.ry - 2, 1.35, pal.backLeg, pal.midLeg);
    g.rect(cx + s.rx - 2, footY + s.ry - 2, 4, 2, pal.bootDark);
    // Jambe avant
    g.limb(cx - 1, hipY, cx + s.lx, footY + s.ly - 2, 1.45, pal.frontLeg, pal.hiLeg);
    g.rect(cx + s.lx - 2, footY + s.ly - 2, 4, 2, pal.boot);
    g.hline(cx + s.lx - 2, cx + s.lx + 1, footY + s.ly - 1, pal.bootDark);
}

function drawLeftCape(g, ax, ay, len, sway, dark, main, hi, trim = null) {
    for (let i = 0; i < len; i++) {
        const t = i / Math.max(1, len - 1);
        const cx = ax + Math.round(t * (4 + sway));
        const w = 3 + Math.round(t * 2);
        const y = ay + i;
        g.hline(cx - w + 1, cx, y, dark);
        g.hline(cx - w + 2, cx - 1, y, main);
        if (i < len - 2) g.set(cx - 1, y, hi);
    }
    if (trim) {
        const endX = ax + Math.round(4 + sway);
        g.hline(endX - 4, endX, ay + len - 1, trim);
    }
}

function drawLeftWarhorse(g, ox, oy, phase, pal) {
    const legPos = [
        { b1: [10, 9], b2: [5, 8], f1: [-9, 8], f2: [-5, 9] },
        { b1: [6, 8], b2: [3, 9], f1: [-4, 7], f2: [-7, 9] },
        { b1: [11, 8], b2: [7, 9], f1: [-11, 7], f2: [-8, 8] },
        { b1: [8, 9], b2: [5, 8], f1: [-6, 9], f2: [-9, 8] },
        { b1: [11, 8], b2: [6, 9], f1: [-12, 7], f2: [-7, 9] }
    ][phase] || { b1: [8, 9], b2: [6, 9], f1: [-7, 9], f2: [-9, 9] };

    // Queue à droite
    const tailWave = phase % 2 === 0 ? 1 : 0;
    g.limb(ox + 9, oy - 2, ox + 14, oy + 2 + tailWave, 1.5, pal.maneDark, pal.mane);
    g.limb(ox + 12, oy + 1, ox + 15, oy + 5 + tailWave, 1.1, pal.mane, pal.maneHi);

    // Jambes arrière-plan
    g.limb(ox + 6, oy + 2, ox + legPos.b2[0], oy + legPos.b2[1], 1.3, pal.coatDark);
    g.rect(ox + legPos.b2[0] - 1, oy + legPos.b2[1] - 1, 3, 2, pal.hoof);
    g.limb(ox - 6, oy + 2, ox + legPos.f2[0], oy + legPos.f2[1], 1.3, pal.coatDark);
    g.rect(ox + legPos.f2[0] - 1, oy + legPos.f2[1] - 1, 3, 2, pal.hoof);

    // Corps du destrier sombre
    g.ellipse(ox + 5, oy, 5.5, 4.4, pal.coatDark);
    g.ellipse(ox, oy, 8.2, 4.2, pal.coat);
    g.ellipse(ox - 5.5, oy - 0.5, 5.0, 4.4, pal.coat);
    g.ellipse(ox - 1, oy - 1.5, 7.0, 2.5, pal.coatHi);
    g.ellipse(ox - 6, oy - 1.5, 3.5, 2.5, pal.coatHi);

    // Encolure & tête vers la gauche
    g.limb(ox - 7, oy - 2, ox - 10, oy - 8, 2.8, pal.coat, pal.coatHi);
    g.limb(ox - 5, oy - 4, ox - 8, oy - 9, 1.5, pal.maneDark, pal.mane);
    g.ellipse(ox - 12, oy - 9, 3.5, 2.4, pal.coat);
    g.ellipse(ox - 14.5, oy - 8, 2.3, 1.6, pal.coatDark);
    g.hline(ox - 13, ox - 10, oy - 10, pal.coatHi);
    // Corne/oreille + œil rouge ardent
    g.vline(ox - 10, oy - 13, oy - 11, pal.coat);
    g.set(ox - 10, oy - 13, pal.trimHi);
    g.set(ox - 12, oy - 9, 'k');
    g.set(ox - 13, oy - 9, pal.eye || 'r');
    g.line(ox - 11, oy - 8, ox - 15, oy - 7, pal.trim, 1);

    // Barde écarlate & or
    g.ellipse(ox + 1, oy, 7.2, 4.0, pal.bardingDark);
    g.ellipse(ox + 0.5, oy - 0.4, 6.2, 3.2, pal.barding);
    g.hline(ox - 5, ox + 7, oy + 3, pal.trim);
    g.hline(ox - 4, ox + 6, oy + 2, pal.trimHi);
    g.rect(ox - 1, oy - 1, 3, 2, pal.trimHi);
    // Plastron poitrail gauche
    g.ellipse(ox - 8.5, oy - 1, 2.4, 2.8, pal.bardingDark);
    g.ellipse(ox - 8.5, oy - 1.5, 1.8, 2.0, pal.barding);
    g.set(ox - 9, oy - 1, pal.trimHi);

    // Jambes premier-plan
    g.limb(ox + 7, oy + 2, ox + legPos.b1[0], oy + legPos.b1[1], 1.4, pal.coat, pal.coatHi);
    g.rect(ox + legPos.b1[0] - 1, oy + legPos.b1[1] - 1, 3, 2, pal.hoof);
    g.limb(ox - 6, oy + 2, ox + legPos.f1[0], oy + legPos.f1[1], 1.4, pal.coat, pal.coatHi);
    g.rect(ox + legPos.f1[0] - 1, oy + legPos.f1[1] - 1, 3, 2, pal.hoof);
}

// =========================================================================
// 1. GOBELIN GUERRIER (28x29) — Oreilles pointues, casque à pointe, cimeterre
// =========================================================================
function makeGoblinWarrior(mode) {
    const g = new SpriteCanvas(28, 29);
    const isAtk0 = mode === 'a0';
    const isAtk1 = mode === 'a1';
    const bob = mode === 1 || mode === 3 ? 1 : 0;
    const legPhase = isAtk0 || isAtk1 ? 4 : mode;
    const cx = 15;
    const y0 = 7 + bob;

    drawLeftLegs(g, cx, y0 + 13, 27, legPhase, {
        backLeg: 'n', midLeg: 'E', frontLeg: 'E', hiLeg: 'e', boot: '6', bootDark: '0'
    });

    // Cimeterre levé derrière en wind-up
    if (isAtk0) {
        g.line(cx + 3, y0 + 8, cx + 8, y0, '3', 2);
        g.line(cx + 3, y0 + 7, cx + 8, y0, '5', 1);
        g.set(cx + 8, y0, 'w');
    }

    // Torse cuir/os voûté
    g.ellipse(cx, y0 + 10, 3.8, 3.8, '6');
    g.ellipse(cx, y0 + 9.5, 3.2, 3.2, '7');
    g.line(cx - 2, y0 + 7, cx + 2, y0 + 12, '8', 1);
    g.hline(cx - 3, cx + 3, y0 + 12, '0');
    g.set(cx, y0 + 12, 'H');
    // Petite épaulière rouillée
    g.ellipse(cx + 3, y0 + 8, 2.0, 1.8, '2');
    g.set(cx + 3, y0 + 7, '4');

    // Tête gobeline large + grandes oreilles pointues
    g.line(cx + 3, y0 + 5, cx + 8, y0 + 4, 'E', 2);
    g.set(cx + 8, y0 + 4, 'e');
    g.line(cx - 3, y0 + 5, cx - 7, y0 + 4, 'E', 2);
    g.ellipse(cx, y0 + 5, 3.8, 3.2, 'n');
    g.ellipse(cx - 0.3, y0 + 4.5, 3.2, 2.6, 'E');
    g.ellipse(cx - 1, y0 + 4, 2.0, 1.6, 'e');
    // Yeux rouges féroces + rictus
    g.set(cx - 2, y0 + 5, 'r'); g.set(cx - 1, y0 + 5, 'g');
    g.set(cx + 1, y0 + 5, 'r');
    g.hline(cx - 2, cx + 1, y0 + 7, 'a');
    // Casque fer pointu
    g.ellipse(cx, y0 + 2.5, 3.6, 2.0, '2');
    g.ellipse(cx - 0.5, y0 + 2, 2.6, 1.4, '4');
    g.vline(cx, y0 - 1, y0 + 1, '4');
    g.set(cx, y0 - 1, '5');

    // Bras gauche + cimeterre recourbé
    if (isAtk1) {
        g.limb(cx - 3, y0 + 9, cx - 6, y0 + 10, 1.2, 'E', 'e');
        g.rect(cx - 13, y0 + 9, 7, 2, '4');
        g.hline(cx - 13, cx - 7, y0 + 9, '5');
        g.set(cx - 13, y0 + 9, 'w');
        g.vline(cx - 6, y0 + 8, y0 + 12, 'H');
    } else if (!isAtk0) {
        g.limb(cx - 3, y0 + 9, cx - 6, y0 + 11, 1.2, 'E', 'e');
        g.line(cx - 6, y0 + 10, cx - 9, y0 + 4, '3', 2);
        g.line(cx - 7, y0 + 9, cx - 9, y0 + 4, '5', 1);
        g.set(cx - 9, y0 + 4, 'w');
        g.hline(cx - 7, cx - 5, y0 + 10, 'H');
    }

    g.addOutline('k');
    return g.toArray();
}

// =========================================================================
// 2. SQUELETTE ARCHER (28x29) — Crâne, capuche sombre, cage thoracique, arc d'os
// =========================================================================
function makeSkeletonArcher(mode) {
    const g = new SpriteCanvas(28, 29);
    const isAtk0 = mode === 'a0';
    const isAtk1 = mode === 'a1';
    const bob = mode === 1 || mode === 3 ? 1 : 0;
    const legPhase = isAtk0 || isAtk1 ? 4 : mode;
    const cx = 16;
    const y0 = 5 + bob;

    // Carquois d'os dans le dos
    g.line(cx + 5, y0 + 5, cx + 2, y0 + 11, '7', 2);
    g.set(cx + 5, y0 + 4, 'p');

    // Cape violette déchirée
    drawLeftCape(g, cx + 2, y0 + 7, 10, mode % 2 === 0 ? 1.5 : 0.5, 'V', 'P', 'x');

    // Jambes osseuses
    drawLeftLegs(g, cx, y0 + 15, 27, legPhase, {
        backLeg: 'A', midLeg: 'a', frontLeg: 'a', hiLeg: 'w', boot: '1', bootDark: '0'
    });

    // Cage thoracique + tunique déchirée
    g.ellipse(cx, y0 + 11, 3.6, 4.2, 'V');
    g.ellipse(cx, y0 + 10.5, 2.8, 3.4, 'A');
    g.hline(cx - 2, cx + 2, y0 + 9, 'a');
    g.hline(cx - 2, cx + 2, y0 + 11, 'a');
    g.vline(cx, y0 + 8, y0 + 13, '0');
    g.hline(cx - 3, cx + 3, y0 + 14, 'P');

    // Crâne expressif sous capuche sombre
    g.ellipse(cx, y0 + 4, 3.6, 3.6, 'V');
    g.ellipse(cx + 0.5, y0 + 3.2, 3.0, 2.8, 'P');
    g.ellipse(cx - 0.5, y0 + 4.5, 2.8, 2.6, 'a');
    g.ellipse(cx - 1, y0 + 4, 1.8, 1.6, 'w');
    // Orbites sombres + yeux cyan spectraux
    g.set(cx - 2, y0 + 4, '0'); g.set(cx - 2, y0 + 4, 'c');
    g.set(cx, y0 + 4, 'I');
    g.hline(cx - 2, cx, y0 + 6, 'A');

    // Bras squelettique + arc d'os
    g.limb(cx - 2, y0 + 9, cx - 6, y0 + 10, 1.0, 'a', 'w');
    const bx = cx - 8;
    g.line(bx + 1, y0 + 4, bx - 1, y0 + 7, 'a', 1);
    g.vline(bx - 1, y0 + 7, y0 + 13, 'A');
    g.line(bx - 1, y0 + 13, bx + 1, y0 + 16, 'a', 1);
    g.set(bx + 1, y0 + 4, 'p');
    g.set(bx + 1, y0 + 16, 'p');

    if (isAtk0) {
        g.line(bx + 1, y0 + 5, bx + 4, y0 + 10, '4', 1);
        g.line(bx + 4, y0 + 10, bx + 1, y0 + 15, '4', 1);
        g.hline(bx - 4, bx + 4, y0 + 10, 'c');
        g.set(bx - 4, y0 + 10, 'w');
    } else if (isAtk1) {
        g.vline(bx + 1, y0 + 5, y0 + 15, '4');
        g.hline(bx - 6, bx - 2, y0 + 10, 'c');
        g.set(bx - 6, y0 + 10, 'w');
        g.set(bx - 5, y0 + 9, 'p');
        g.set(bx - 5, y0 + 11, 'p');
    } else {
        g.vline(bx + 1, y0 + 5, y0 + 15, '4');
    }

    g.addOutline('k');
    return g.toArray();
}

// =========================================================================
// 3. ORC TANK (34x33) — Colosse vert musclé, défenses, bouclier pointes, hache
// =========================================================================
function makeOrcTank(mode) {
    const g = new SpriteCanvas(34, 33);
    const isAtk0 = mode === 'a0';
    const isAtk1 = mode === 'a1';
    const bob = mode === 1 || mode === 3 ? 1 : 0;
    const legPhase = isAtk0 || isAtk1 ? 4 : mode;
    const cx = 18;
    const y0 = 6 + bob;

    drawLeftLegs(g, cx, y0 + 17, 31, legPhase, {
        backLeg: 'n', midLeg: 'E', frontLeg: '1', hiLeg: '2', boot: '6', bootDark: '0'
    });

    // Hache de guerre lourde derrière (idle / wind-up)
    if (isAtk0) {
        g.line(cx + 5, y0 + 10, cx + 10, y0 - 2, '7', 2);
        g.ellipse(cx + 10, y0 - 2, 4.0, 3.2, '3');
        g.ellipse(cx + 9, y0 - 2.5, 2.5, 2.0, '5');
        g.set(cx + 7, y0 - 3, 'r');
    } else if (!isAtk1) {
        g.line(cx + 6, y0 + 13, cx + 10, y0 + 4, '7', 2);
        g.ellipse(cx + 10, y0 + 4, 3.5, 2.8, '3');
        g.set(cx + 9, y0 + 3, '5');
    }

    // Torse musclé cuirassé
    g.ellipse(cx, y0 + 12, 6.2, 5.8, '1');
    g.ellipse(cx, y0 + 11.5, 5.2, 4.8, '2');
    g.ellipse(cx + 0.5, y0 + 10, 3.6, 3.0, '3');
    g.hline(cx - 5, cx + 5, y0 + 15, '6');
    g.set(cx, y0 + 15, 'H');
    // Épaulières à pointes
    g.ellipse(cx - 5.5, y0 + 8.5, 3.2, 2.8, '2');
    g.set(cx - 7, y0 + 6, '5');
    g.ellipse(cx + 5.5, y0 + 8.5, 3.2, 2.8, '2');
    g.set(cx + 7, y0 + 6, '5');

    // Tête d'orc massive + défenses d'ivoire + casque cornu
    g.ellipse(cx, y0 + 4.5, 4.4, 3.8, 'n');
    g.ellipse(cx - 0.5, y0 + 4, 3.6, 3.0, 'E');
    g.ellipse(cx - 1, y0 + 3.5, 2.2, 1.8, 'e');
    // Yeux rouges + défenses
    g.set(cx - 2, y0 + 4, 'r'); g.set(cx + 1, y0 + 4, 'r');
    g.vline(cx - 3, y0 + 5, y0 + 7, 'a'); g.set(cx - 3, y0 + 5, 'w');
    g.vline(cx + 2, y0 + 5, y0 + 7, 'a');
    // Casque fer à cornes
    g.ellipse(cx, y0 + 2, 4.2, 1.8, '2');
    g.hline(cx - 3, cx + 3, y0 + 2, '4');
    g.line(cx - 4, y0 + 2, cx - 6, y0 - 1, 'a', 1);
    g.line(cx + 4, y0 + 2, cx + 6, y0 - 1, 'a', 1);

    // Grand bouclier cramoisi/acier à gauche
    const sx = cx - 12;
    const sy = y0 + 9;
    g.rect(sx, sy, 6, 10, '2');
    g.rect(sx + 1, sy + 1, 4, 8, 'S');
    g.rect(sx + 2, sy + 2, 2, 6, 'R');
    g.set(sx + 2, sy + 4, 'H');
    g.set(sx - 1, sy + 5, '5');

    // Frappe hache devant
    if (isAtk1) {
        g.line(cx - 2, y0 + 13, cx - 11, y0 + 13, '7', 2);
        g.ellipse(cx - 12, y0 + 13, 3.8, 4.2, '4');
        g.ellipse(cx - 13, y0 + 13, 2.0, 3.0, '5');
        g.set(cx - 15, y0 + 13, 'w');
    }

    g.addOutline('k');
    return g.toArray();
}

// =========================================================================
// 4. GOBELIN EXPLOSIF / SABOTEUR (28x29) — Bandana rouge, gros baril ardent
// =========================================================================
function makeGoblinBomber(mode) {
    const g = new SpriteCanvas(28, 29);
    const isAtk0 = mode === 'a0';
    const isAtk1 = mode === 'a1';
    const bob = mode === 1 || mode === 3 ? 1 : 0;
    const legPhase = isAtk0 || isAtk1 ? 4 : mode;
    const cx = 16;
    const y0 = 7 + bob;

    // Bandana/écharpe rouge flottant à droite
    const sw = mode % 2 === 0 ? 1 : 0;
    g.limb(cx + 2, y0 + 6, cx + 8, y0 + 8 + sw, 1.4, 'S', 'r');

    drawLeftLegs(g, cx, y0 + 13, 27, legPhase, {
        backLeg: 'n', midLeg: 'E', frontLeg: 'E', hiLeg: 'e', boot: '6', bootDark: '0'
    });

    // Corps gobelin en harnais rouge/cuir
    g.ellipse(cx, y0 + 10, 3.5, 3.6, 'S');
    g.ellipse(cx, y0 + 9.5, 2.9, 3.0, 'O');
    g.hline(cx - 3, cx + 3, y0 + 12, '6');
    g.set(cx, y0 + 12, 'g');

    // Tête gobeline folle + lunettes feu
    g.line(cx + 3, y0 + 5, cx + 7, y0 + 4, 'E', 2);
    g.ellipse(cx, y0 + 5, 3.6, 3.0, 'n');
    g.ellipse(cx - 0.3, y0 + 4.5, 3.0, 2.5, 'E');
    g.hline(cx - 3, cx + 3, y0 + 3, 'R');
    g.set(cx - 2, y0 + 5, 'o'); g.set(cx - 1, y0 + 5, 'g');
    g.set(cx + 1, y0 + 5, 'o');

    // Gros tonneau/bombe tenu devant à gauche
    const bx = isAtk0 ? cx - 3 : cx - 8;
    const by = isAtk0 ? y0 - 1 : y0 + 9;
    g.limb(cx - 2, y0 + 9, bx + 2, by + 1, 1.2, 'E', 'e');
    g.ellipse(bx, by, 4.0, 4.0, isAtk1 ? 'W' : '0');
    g.ellipse(bx + 0.5, by - 0.5, 3.0, 3.0, isAtk1 ? 'o' : '1');
    g.ellipse(bx + 1.2, by - 1.2, 1.5, 1.5, isAtk1 ? 'g' : '3');
    g.hline(bx - 3, bx + 3, by, 'H');
    // Mèche crépitante
    g.line(bx, by - 4, bx - 1, by - 6, '7', 1);
    g.ellipse(bx - 1, by - 6, isAtk1 ? 2.4 : 1.6, isAtk1 ? 2.4 : 1.6, 'o');
    g.set(bx - 1, by - 6, 'g');
    g.set(bx - 1, by - 7, 'w');

    g.addOutline('k');
    return g.toArray();
}

// =========================================================================
// 5. BOSS ABYSSAL (42x36 @ scale 2 = 84x72px) — Seigneur démon cornu + poings plasma
// =========================================================================
function makeAbyssalBoss(mode) {
    const g = new SpriteCanvas(42, 36);
    const isAtk0 = mode === 'a0';
    const isAtk1 = mode === 'a1';
    const bob = mode === 1 || mode === 3 ? 1 : 0;
    const legPhase = isAtk0 || isAtk1 ? 4 : mode;
    const cx = 21;
    const y0 = 6 + bob;

    // Grande cape abyssale déchirée derrière
    drawLeftCape(g, cx + 6, y0 + 8, 16, mode % 2 === 0 ? 2 : 0.8, 'V', 'P', 'x', 'N');

    // Jambes titanesques en obsidienne
    drawLeftLegs(g, cx, y0 + 19, 34, legPhase, {
        backLeg: '0', midLeg: '1', frontLeg: '1', hiLeg: 'P', boot: 'V', bootDark: '0'
    });

    // Torse colossal en V d'armure abyssale
    g.ellipse(cx, y0 + 13, 8.6, 7.2, 'V');
    g.ellipse(cx, y0 + 12.2, 7.5, 6.2, 'P');
    g.ellipse(cx - 1, y0 + 10.5, 5.4, 4.2, 'x');
    // Armure dorée gravée + cœur spectral palpitant
    g.hline(cx - 6, cx + 6, y0 + 17, 'H');
    g.set(cx, y0 + 17, 'j');
    g.ellipse(cx, y0 + 12, 3.2, 3.2, 'H');
    g.ellipse(cx, y0 + 12, 2.2, 2.2, 'N');
    g.ellipse(cx, y0 + 12, 1.3, 1.3, 'c');
    g.set(cx, y0 + 11, 'w');
    // Épaulières colossales à pointes dorées
    g.ellipse(cx - 7.5, y0 + 9, 4.0, 3.5, 'P');
    g.ellipse(cx - 8, y0 + 8, 2.8, 2.2, 'x');
    g.line(cx - 9, y0 + 7, cx - 12, y0 + 4, 'H', 1);
    g.ellipse(cx + 7.5, y0 + 9, 4.0, 3.5, 'P');
    g.ellipse(cx + 7, y0 + 8, 2.8, 2.2, 'x');
    g.line(cx + 9, y0 + 7, cx + 12, y0 + 4, 'H', 1);

    // Heaume démoniaque + grandes cornes d'or recourbées
    g.ellipse(cx, y0 + 4.5, 5.4, 4.6, 'V');
    g.ellipse(cx - 0.5, y0 + 3.8, 4.5, 3.6, 'P');
    g.hline(cx - 3, cx + 3, y0 + 2, 'H');
    // Yeux cyan perçants
    g.rect(cx - 4, y0 + 4, 3, 2, '0');
    g.set(cx - 3, y0 + 4, 'c'); g.set(cx - 2, y0 + 4, 'w');
    g.rect(cx + 1, y0 + 4, 3, 2, '0');
    g.set(cx + 2, y0 + 4, 'c');
    // Cornes dorées majestueuses
    g.limb(cx - 4, y0 + 2, cx - 9, y0 - 3, 1.5, 'H', 'j');
    g.set(cx - 9, y0 - 3, 'w');
    g.limb(cx + 4, y0 + 2, cx + 9, y0 - 3, 1.5, 'H', 'j');
    g.set(cx + 9, y0 - 3, 'w');

    // Bras & poings chargés de plasma cyan
    if (isAtk0) {
        g.limb(cx - 8, y0 + 10, cx - 13, y0 + 1, 2.8, 'P', 'x');
        g.ellipse(cx - 13, y0 + 1, 3.2, 3.0, 'c');
        g.set(cx - 13, y0, 'w');
        g.limb(cx + 8, y0 + 10, cx + 13, y0 + 1, 2.8, 'P', 'x');
        g.ellipse(cx + 13, y0 + 1, 3.2, 3.0, 'c');
        g.set(cx + 13, y0, 'w');
    } else if (isAtk1) {
        g.limb(cx + 8, y0 + 10, cx + 11, y0 + 16, 2.5, 'V', 'P');
        g.limb(cx - 8, y0 + 11, cx - 17, y0 + 14, 3.2, 'P', 'N');
        g.ellipse(cx - 17, y0 + 14, 3.8, 3.4, 'c');
        g.ellipse(cx - 18, y0 + 14, 2.0, 2.0, 'I');
        g.set(cx - 19, y0 + 14, 'w');
    } else {
        const sw = mode % 2 === 0 ? 1 : -1;
        g.limb(cx - 8, y0 + 10, cx - 12, y0 + 18 + sw, 2.6, 'P', 'x');
        g.ellipse(cx - 12, y0 + 19 + sw, 3.0, 2.8, 'C');
        g.ellipse(cx - 12, y0 + 19 + sw, 1.8, 1.8, 'c');
        g.set(cx - 13, y0 + 18 + sw, 'w');
        g.limb(cx + 8, y0 + 10, cx + 12, y0 + 18 - sw, 2.6, 'V', 'P');
        g.ellipse(cx + 12, y0 + 19 - sw, 3.0, 2.8, 'C');
        g.set(cx + 12, y0 + 18 - sw, 'c');
    }

    g.addOutline('k');
    return g.toArray();
}

// =========================================================================
// 6. DARK LANCER (42x32) — Destrier d'obsidienne, chevalier cramoisi, lance de feu
// =========================================================================
function makeDarkLancer(mode) {
    const g = new SpriteCanvas(42, 32);
    const isAtk0 = mode === 'a0';
    const isAtk1 = mode === 'a1';
    const bob = mode === 1 || mode === 3 ? 1 : 0;
    const hPhase = isAtk0 || isAtk1 ? 4 : mode;
    const ox = 23;
    const oy = 20 + bob;

    drawLeftWarhorse(g, ox, oy, hPhase, {
        coatDark: '0', coat: '1', coatHi: '2',
        maneDark: 'S', mane: 'R', maneHi: 'r',
        bardingDark: 'S', barding: 'R',
        trim: 'H', trimHi: 'j', hoof: '0', eye: 'r'
    });

    const rx = ox + 1;
    const ry = oy - 10;
    g.hline(rx - 3, rx + 3, oy - 4, '6');
    g.limb(rx, oy - 4, rx - 1, oy + 2, 1.3, '1', '3');
    g.set(rx - 1, oy + 2, 'H');

    drawLeftCape(g, rx + 3, ry + 3, 7, isAtk1 ? 3 : 1.5, 'S', 'R', 'r', 'H');

    // Torse chevalier noir & cramoisi
    g.ellipse(rx, ry + 4, 3.6, 4.0, '0');
    g.ellipse(rx, ry + 3.5, 2.9, 3.3, 'R');
    g.vline(rx, ry + 2, ry + 6, 'H');
    g.ellipse(rx - 2, ry + 2.5, 1.8, 1.6, '2');
    g.set(rx - 2, ry + 2, '4');

    // Heaume sombre cornu + plumet ardent
    g.ellipse(rx, ry - 2, 3.2, 3.0, '1');
    g.ellipse(rx + 0.3, ry - 2.6, 2.5, 2.2, '3');
    g.hline(rx - 2, rx + 1, ry - 2, '0');
    g.set(rx - 1, ry - 2, 'r');
    g.hline(rx - 2, rx + 2, ry - 4, 'H');
    g.limb(rx + 2, ry - 5, rx + 7, ry - 4, 1.3, 'S', 'r');
    g.set(rx + 2, ry - 5, 'g');

    // Lance noire & cramoisie
    if (isAtk0 || isAtk1) {
        const tipX = isAtk1 ? 1 : 3;
        const ly = ry + 4;
        g.line(rx - 1, ly, tipX, ly, '3', 2);
        g.hline(tipX, rx - 6, ly, 'r');
        g.set(tipX, ly, 'w');
        g.rect(rx - 5, ly - 1, 3, 3, 'H');
        g.rect(tipX + 4, ly + 1, 5, 2, 'R');
        g.hline(tipX + 4, tipX + 8, ly + 2, 'g');
    } else {
        g.line(rx - 2, ry + 5, rx - 13, ry - 6, '3', 1);
        g.line(rx - 3, ry + 4, rx - 13, ry - 6, 'r', 1);
        g.set(rx - 13, ry - 6, 'w');
        g.ellipse(rx - 4, ry + 3, 1.6, 1.4, 'H');
        g.rect(rx - 11, ry - 2, 4, 2, 'r');
    }

    g.addOutline('k');
    return g.toArray();
}

// =========================================================================
// 7. NÉCROMANCIEN (28x29) — Robe sombre violette, crâne, bâton d'âmes
// =========================================================================
function makeNecromancer(mode) {
    const g = new SpriteCanvas(28, 29);
    const isAtk0 = mode === 'a0';
    const isAtk1 = mode === 'a1';
    const bob = mode === 1 || mode === 3 ? 1 : 0;
    const cx = 16;
    const y0 = 5 + bob;

    const footOff = mode % 2 === 0 ? 1 : 0;
    g.rect(cx - 3 + footOff, 25, 3, 2, '0');
    g.rect(cx + 1 - footOff, 25, 3, 2, '1');

    // Robe noire/violette déchirée
    for (let r = 0; r < 14; r++) {
        const y = y0 + 8 + r;
        const hw = 3 + Math.round((r / 13) * 2.5);
        g.hline(cx - hw, cx + hw, y, '0');
        g.hline(cx - hw + 1, cx + hw - 1, y, r < 6 ? 'V' : 'P');
    }
    g.vline(cx, y0 + 9, y0 + 21, 'x');
    g.vline(cx - 1, y0 + 9, y0 + 21, 'N');
    g.set(cx, y0 + 13, 'c');
    g.hline(cx - 5, cx + 5, y0 + 21, 'P');

    // Épaules osseuses
    g.ellipse(cx, y0 + 8.5, 4.6, 2.2, 'P');
    g.set(cx - 4, y0 + 8, 'a'); g.set(cx + 4, y0 + 8, 'a');

    // Capuche sombre + crâne lumineux
    g.ellipse(cx, y0 + 3.8, 3.8, 3.8, '0');
    g.ellipse(cx + 0.5, y0 + 3.2, 3.1, 3.0, 'V');
    g.ellipse(cx + 1.2, y0 + 2.2, 2.0, 2.0, 'P');
    g.line(cx + 2, y0 + 1, cx + 5, y0 + 3, 'V', 2);
    g.ellipse(cx - 1, y0 + 4.5, 2.2, 2.0, 'a');
    g.set(cx - 2, y0 + 4, 'c'); g.set(cx, y0 + 4, 'I');

    // Sceptre nécromantique à cristal/crâne
    const sx = isAtk1 ? cx - 9 : cx - 7;
    const syTop = isAtk0 ? y0 - 1 : y0 + 2;
    g.limb(cx - 3, y0 + 10, sx + 1, y0 + 12, 1.2, 'P', 'a');
    g.line(sx, syTop + 3, sx, y0 + 20, '6', 1);
    g.line(sx + 1, syTop + 3, sx + 1, y0 + 19, '7', 1);
    g.ellipse(sx, syTop, isAtk1 ? 2.8 : 2.2, isAtk1 ? 2.8 : 2.4, 'N');
    g.ellipse(sx, syTop, 1.3, 1.5, 'c');
    g.set(sx, syTop - 1, 'w');
    if (isAtk1) {
        g.set(sx - 3, syTop, 'X');
        g.set(sx - 2, syTop - 2, 'c');
        g.set(sx - 2, syTop + 2, 'c');
    }

    g.addOutline('k');
    return g.toArray();
}

// =========================================================================
// 8. PYROMANCIEN (28x29) — Robe cramoisie, capuche ardente, bâton boule de feu
// =========================================================================
function makePyromancer(mode) {
    const g = new SpriteCanvas(28, 29);
    const isAtk0 = mode === 'a0';
    const isAtk1 = mode === 'a1';
    const bob = mode === 1 || mode === 3 ? 1 : 0;
    const cx = 16;
    const y0 = 5 + bob;

    const footOff = mode % 2 === 0 ? 1 : 0;
    g.rect(cx - 3 + footOff, 25, 3, 2, '6');
    g.rect(cx + 1 - footOff, 25, 3, 2, '1');

    // Robe cramoisie bordée de braise
    for (let r = 0; r < 14; r++) {
        const y = y0 + 8 + r;
        const hw = 3 + Math.round((r / 13) * 2.5);
        g.hline(cx - hw, cx + hw, y, 'S');
        g.hline(cx - hw + 1, cx + hw - 1, y, r < 6 ? 'R' : 'W');
    }
    g.vline(cx, y0 + 9, y0 + 21, 'O');
    g.vline(cx - 1, y0 + 9, y0 + 21, 'H');
    g.hline(cx - 5, cx + 5, y0 + 21, 'o');

    g.ellipse(cx, y0 + 8.5, 4.6, 2.2, 'R');
    g.hline(cx - 3, cx + 3, y0 + 8, 'H');

    // Capuche ardente + yeux jaunes incandescents
    g.ellipse(cx, y0 + 3.8, 3.8, 3.8, 'S');
    g.ellipse(cx + 0.5, y0 + 3.2, 3.1, 3.0, 'R');
    g.ellipse(cx + 1.2, y0 + 2.2, 2.0, 2.0, 'r');
    g.line(cx + 2, y0 + 1, cx + 5, y0 + 3, 'R', 2);
    g.ellipse(cx - 1, y0 + 4.5, 2.0, 1.8, '0');
    g.set(cx - 2, y0 + 4, 'g'); g.set(cx, y0 + 4, 'o');

    // Bâton de flamme vivante
    const sx = isAtk1 ? cx - 9 : cx - 7;
    const syTop = isAtk0 ? y0 - 1 : y0 + 2;
    g.limb(cx - 3, y0 + 10, sx + 1, y0 + 12, 1.2, 'R', 'o');
    g.line(sx, syTop + 3, sx, y0 + 20, '6', 1);
    g.line(sx + 1, syTop + 3, sx + 1, y0 + 19, '8', 1);
    g.ellipse(sx, syTop, isAtk1 ? 3.2 : 2.4, isAtk1 ? 3.2 : 2.6, 'O');
    g.ellipse(sx, syTop, isAtk1 ? 2.2 : 1.6, isAtk1 ? 2.2 : 1.8, 'o');
    g.set(sx, syTop, 'g');
    g.set(sx, syTop - 1, 'w');

    g.addOutline('k');
    return g.toArray();
}

// =========================================================================
// 9. OBSIDIAN GOLEM (34x33) — Monolithe obsidienne & cristaux d'améthyste
// =========================================================================
function makeObsidianGolem(mode) {
    const g = new SpriteCanvas(34, 33);
    const isAtk0 = mode === 'a0';
    const isAtk1 = mode === 'a1';
    const bob = mode === 1 || mode === 3 ? 1 : 0;
    const legPhase = isAtk0 || isAtk1 ? 4 : mode;
    const cx = 17;
    const y0 = 6 + bob;

    drawLeftLegs(g, cx, y0 + 17, 31, legPhase, {
        backLeg: '0', midLeg: '1', frontLeg: '1', hiLeg: '2', boot: '0', bootDark: '0'
    });

    // Torse taillé en V en obsidienne fissurée
    g.ellipse(cx, y0 + 11, 6.8, 5.5, '0');
    g.ellipse(cx, y0 + 10.5, 5.8, 4.6, '1');
    g.ellipse(cx + 0.8, y0 + 9, 4.4, 3.0, '2');
    g.ellipse(cx, y0 + 15, 4.2, 2.5, '0');
    // Cœur d'améthyste/or ardent
    g.ellipse(cx, y0 + 11, 2.6, 2.6, 'P');
    g.ellipse(cx, y0 + 11, 1.8, 1.8, 'N');
    g.set(cx, y0 + 11, 'X');
    g.line(cx - 5, y0 + 8, cx - 2, y0 + 11, 'N', 1);
    g.line(cx + 5, y0 + 8, cx + 2, y0 + 11, 'N', 1);

    // Tête monolithique + cristaux violets sur les épaules
    g.ellipse(cx, y0 + 4.5, 4.2, 3.4, '1');
    g.ellipse(cx + 0.5, y0 + 3.8, 3.4, 2.6, '2');
    g.hline(cx - 2, cx + 2, y0 + 5, '0');
    g.set(cx - 1, y0 + 5, 'g');
    g.set(cx + 1, y0 + 5, 'p');
    g.line(cx - 6, y0 + 7, cx - 8, y0 + 3, 'P', 2);
    g.set(cx - 8, y0 + 3, 'X');
    g.line(cx + 6, y0 + 7, cx + 8, y0 + 3, 'P', 2);
    g.set(cx + 8, y0 + 3, 'X');

    // Bras d'obsidienne massifs
    if (isAtk0) {
        g.limb(cx - 6, y0 + 9, cx - 10, y0 + 1, 2.4, '1', '3');
        g.ellipse(cx - 10, y0 + 1, 2.6, 2.4, '2');
        g.set(cx - 10, y0, 'p');
        g.limb(cx + 6, y0 + 9, cx + 10, y0 + 1, 2.4, '1', '3');
        g.ellipse(cx + 10, y0 + 1, 2.6, 2.4, '2');
        g.set(cx + 10, y0, 'X');
    } else if (isAtk1) {
        g.limb(cx + 6, y0 + 9, cx + 9, y0 + 15, 2.3, '0', '2');
        g.limb(cx - 6, y0 + 10, cx - 13, y0 + 14, 2.6, '1', '3');
        g.ellipse(cx - 13, y0 + 14, 3.0, 2.6, '3');
        g.set(cx - 14, y0 + 13, 'X');
        g.set(cx - 13, y0 + 14, 'N');
    } else {
        const sw = mode % 2 === 0 ? 1 : -1;
        g.limb(cx - 6, y0 + 9, cx - 9, y0 + 16 + sw, 2.3, '1', '3');
        g.ellipse(cx - 9, y0 + 17 + sw, 2.4, 2.2, '2');
        g.set(cx - 9, y0 + 16 + sw, 'N');
        g.limb(cx + 6, y0 + 9, cx + 9, y0 + 16 - sw, 2.3, '0', '2');
        g.ellipse(cx + 9, y0 + 17 - sw, 2.4, 2.2, '1');
        g.set(cx + 9, y0 + 16 - sw, 'p');
    }

    g.addOutline('k');
    return g.toArray();
}

// =========================================================================
// 10. MINION SQUELETTE (22x23) — Petit squelette rapide avec dague
// =========================================================================
function makeMinionSkeleton(mode) {
    const g = new SpriteCanvas(22, 23);
    const isAtk0 = mode === 'a0';
    const isAtk1 = mode === 'a1';
    const bob = mode === 1 || mode === 3 ? 1 : 0;
    const legPhase = isAtk0 || isAtk1 ? 4 : mode;
    const cx = 12;
    const y0 = 5 + bob;

    drawLeftLegs(g, cx, y0 + 11, 21, legPhase, {
        backLeg: 'A', midLeg: 'a', frontLeg: 'a', hiLeg: 'w', boot: '1', bootDark: '0'
    });

    g.ellipse(cx, y0 + 8, 2.8, 3.2, 'A');
    g.ellipse(cx, y0 + 7.5, 2.1, 2.4, 'a');
    g.set(cx, y0 + 7, '0');
    g.ellipse(cx, y0 + 3, 2.8, 2.8, 'a');
    g.ellipse(cx - 0.4, y0 + 2.5, 2.0, 2.0, 'w');
    g.set(cx - 1, y0 + 3, 'c'); g.set(cx + 1, y0 + 3, '0');

    if (isAtk0) {
        g.line(cx + 2, y0 + 7, cx + 6, y0 + 2, '4', 1);
        g.set(cx + 6, y0 + 2, 'w');
    } else if (isAtk1) {
        g.limb(cx - 2, y0 + 8, cx - 5, y0 + 8, 1.0, 'a');
        g.hline(cx - 10, cx - 5, y0 + 8, '5');
        g.set(cx - 10, y0 + 8, 'w');
    } else {
        g.limb(cx - 2, y0 + 8, cx - 5, y0 + 8, 1.0, 'a');
        g.vline(cx - 5, y0 + 3, y0 + 8, '5');
        g.set(cx - 5, y0 + 3, 'w');
    }

    g.addOutline('k');
    return g.toArray();
}

// =========================================================================
// 11. GÉNÉRAL FANTÔME / ECLIPSE GENERAL (46x36 @ scale 2 = 92x72px, Boss Niv. 10)
// =========================================================================
function makeEclipseGeneral(mode) {
    const g = new SpriteCanvas(46, 36);
    const isAtk0 = mode === 'a0';
    const isAtk1 = mode === 'a1';
    const bob = mode === 1 || mode === 3 ? 1 : 0;
    const hPhase = isAtk0 || isAtk1 ? 4 : mode;
    const ox = 25;
    const oy = 24 + bob;

    // Grande cape écarlate déchirée flottant derrière le boss
    drawLeftCape(g, ox + 5, oy - 13, 13, isAtk1 ? 4 : 2, 'S', 'R', 'r', 'H');

    // Destrier cauchemar blindé d'acier sombre & flammes pourpres
    drawLeftWarhorse(g, ox, oy, hPhase, {
        coatDark: '0', coat: '1', coatHi: '3',
        maneDark: 'V', mane: 'N', maneHi: 'X',
        bardingDark: 'S', barding: 'R',
        trim: 'H', trimHi: 'j', hoof: 'P', eye: 'c'
    });

    // Le Général Fantôme en selle (armure colossale pourpre/or à cornes)
    const rx = ox + 1;
    const ry = oy - 11;
    g.hline(rx - 3, rx + 3, oy - 4, 'H');
    g.limb(rx, oy - 4, rx - 1, oy + 2, 1.5, 'P', 'x');
    g.set(rx - 1, oy + 2, 'g');

    // Cuirasse colossale
    g.ellipse(rx, ry + 4, 4.4, 4.6, 'V');
    g.ellipse(rx, ry + 3.5, 3.6, 3.8, 'P');
    g.hline(rx - 4, rx + 4, ry + 6, 'H');
    g.ellipse(rx, ry + 3, 1.8, 1.8, 'N');
    g.set(rx, ry + 3, 'X');
    // Épaulières blindées à pointes
    g.ellipse(rx + 3, ry + 2, 2.6, 2.2, 'x');
    g.set(rx + 4, ry + 1, 'j');
    g.ellipse(rx - 3, ry + 2, 2.6, 2.2, 'x');
    g.set(rx - 4, ry + 1, 'j');

    // Heaume à couronne de cornes dorées + yeux spectraux
    g.ellipse(rx, ry - 2.5, 3.8, 3.4, 'V');
    g.ellipse(rx + 0.3, ry - 3, 3.0, 2.6, 'P');
    g.hline(rx - 2, rx + 2, ry - 2, '0');
    g.set(rx - 2, ry - 2, 'c'); g.set(rx, ry - 2, 'w');
    g.hline(rx - 3, rx + 3, ry - 4, 'H');
    // Cornes dorées recourbées
    g.limb(rx - 3, ry - 4, rx - 6, ry - 8, 1.2, 'H', 'j');
    g.limb(rx + 3, ry - 4, rx + 6, ry - 8, 1.2, 'H', 'j');

    // Immense lance de l'Éclipse (flamme violet-or)
    if (isAtk0 || isAtk1) {
        const tipX = isAtk1 ? 1 : 3;
        const ly = ry + 4;
        g.line(rx - 1, ly, tipX, ly, 'P', 2);
        g.hline(tipX, rx - 6, ly, 'N');
        g.hline(tipX, tipX + 8, ly, 'X');
        g.set(tipX, ly, 'w');
        g.rect(rx - 6, ly - 1, 3, 3, 'H');
        g.set(rx - 5, ly, 'j');
        g.rect(tipX + 5, ly + 1, 6, 2, 'r');
        g.hline(tipX + 5, tipX + 10, ly + 2, 'g');
    } else {
        g.line(rx - 2, ry + 5, rx - 15, ry - 7, 'P', 2);
        g.line(rx - 3, ry + 4, rx - 15, ry - 7, 'N', 1);
        g.set(rx - 15, ry - 7, 'w');
        g.ellipse(rx - 5, ry + 3, 1.8, 1.6, 'H');
        g.rect(rx - 13, ry - 3, 5, 2, 'r');
        g.set(rx - 11, ry - 2, 'j');
    }

    g.addOutline('k');
    return g.toArray();
}

// =========================================================================
// Export final : 11 unités ennemies x 6 frames = 66 sprites HD
// =========================================================================
export const MONSTER_SPRITES = {};

const builders = {
    goblin_warrior: makeGoblinWarrior,
    skeleton_archer: makeSkeletonArcher,
    orc_tank: makeOrcTank,
    goblin_bomber: makeGoblinBomber,
    boss: makeAbyssalBoss,
    dark_lancer: makeDarkLancer,
    necromancer: makeNecromancer,
    pyromancer: makePyromancer,
    obsidian_golem: makeObsidianGolem,
    minion_skeleton: makeMinionSkeleton,
    eclipse_general: makeEclipseGeneral
};

for (const [name, fn] of Object.entries(builders)) {
    for (let i = 0; i < 4; i++) MONSTER_SPRITES[`${name}_${i}`] = fn(i);
    MONSTER_SPRITES[`${name}_attack_0`] = fn('a0');
    MONSTER_SPRITES[`${name}_attack_1`] = fn('a1');
}
