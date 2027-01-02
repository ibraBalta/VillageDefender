// Sprites pixel art HD modernes des 9 unités alliées + Roi monté (scale entier x2)
// Shading 5 tons hue-shifted, proportions héroïques non cubiques, contour extérieur automatique 1px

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

    // Capsule / membre organique entre deux points (épaisseur lisse sans cassures)
    limb(x0, y0, x1, y1, r, main, hi = null) {
        const steps = Math.max(Math.hypot(x1 - x0, y1 - y0) * 1.4, 2);
        for (let i = 0; i <= steps; i++) {
            const t = i / steps;
            const x = x0 + (x1 - x0) * t;
            const y = y0 + (y1 - y0) * t;
            this.ellipse(x, y, r, r, main);
            if (hi) this.set(x - Math.max(0, r - 0.8), y - Math.max(0, r - 0.8), hi);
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

// =========================================================================
// Helpers d'anatomie héroïque (jambes, capes, chevaux)
// =========================================================================
function drawHumanoidLegs(g, cx, hipY, footY, phase, pal) {
    // phase: 0=foulée A, 1=passage, 2=foulée B, 3=passage B, 4=appui attaque
    const strides = [
        { lx: -3, ly: 0, rx: 3, ry: 0 },
        { lx: -1, ly: -1, rx: 2, ry: 0 },
        { lx: 3, ly: 0, rx: -3, ry: 0 },
        { lx: 2, ly: 0, rx: -1, ry: -1 },
        { lx: -4, ly: 0, rx: 4, ry: 0 }
    ];
    const s = strides[phase] || strides[0];
    // Jambe arrière-plan (ombrée)
    g.limb(cx - 1, hipY, cx + s.rx, footY + s.ry - 2, 1.35, pal.backLeg, pal.midLeg);
    g.rect(cx + s.rx - 1, footY + s.ry - 2, 4, 2, pal.bootDark);
    g.set(cx + s.rx, footY + s.ry - 2, pal.boot);
    // Jambe premier-plan (éclairée)
    g.limb(cx + 1, hipY, cx + s.lx, footY + s.ly - 2, 1.45, pal.frontLeg, pal.hiLeg);
    g.rect(cx + s.lx - 1, footY + s.ly - 2, 4, 2, pal.boot);
    g.hline(cx + s.lx - 1, cx + s.lx + 2, footY + s.ly - 1, pal.bootDark);
    if (pal.knee) g.set(cx + s.lx, Math.round((hipY + footY) * 0.5), pal.knee);
}

function drawFlowingCape(g, ax, ay, len, sway, dark, main, hi, trim = null) {
    for (let i = 0; i < len; i++) {
        const t = i / Math.max(1, len - 1);
        const cx = ax - 1 - Math.round(t * (4 + sway));
        const w = 3 + Math.round(t * 2);
        const y = ay + i;
        g.hline(cx, cx + w, y, dark);
        g.hline(cx + 1, cx + w - 1, y, main);
        if (i < len - 2) g.set(cx + 1, y, hi);
    }
    if (trim) {
        const endX = ax - 1 - Math.round(4 + sway);
        g.hline(endX, endX + 4, ay + len - 1, trim);
    }
}

// =========================================================================
// 1. ÉPÉISTE ROYAL (28x29) — Chevalier élancé, plumet cramoisi, écu, épée large
// =========================================================================
function makeSwordsman(mode) {
    const g = new SpriteCanvas(28, 29);
    const isAtk0 = mode === 'a0';
    const isAtk1 = mode === 'a1';
    const bob = mode === 1 || mode === 3 ? 1 : 0;
    const legPhase = isAtk0 || isAtk1 ? 4 : mode;
    const cx = isAtk1 ? 13 : 12;
    const y0 = 5 + bob;

    // Cape royale bleue bordée d'or
    drawFlowingCape(g, cx - 2, y0 + 7, 10, mode % 2 === 0 ? 1.5 : 0.4, 'y', 'B', 'Y', 'H');

    // Jambes en grèves d'acier
    drawHumanoidLegs(g, cx, y0 + 15, 27, legPhase, {
        backLeg: '1', midLeg: '2', frontLeg: '3', hiLeg: '4', boot: '7', bootDark: '6', knee: '5'
    });

    // Épée arrière si wind-up
    if (isAtk0) {
        g.line(cx - 3, y0 + 9, cx - 8, y0 + 1, 'L', 2);
        g.line(cx - 3, y0 + 8, cx - 8, y0 + 1, 'I', 1);
        g.set(cx - 8, y0 + 1, 'w');
        g.hline(cx - 5, cx - 1, y0 + 8, 'H');
        g.set(cx - 3, y0 + 8, 'j');
    }

    // Torse armuré effilé + tabard saphir & or
    g.ellipse(cx, y0 + 11, 4.3, 4.6, 'q');
    g.ellipse(cx, y0 + 10.5, 3.6, 4.0, 'Y');
    g.ellipse(cx - 0.5, y0 + 9.5, 2.5, 2.5, 'b');
    // Croix / blason or sur le plastron
    g.vline(cx, y0 + 8, y0 + 13, 'H');
    g.hline(cx - 2, cx + 2, y0 + 10, 'g');
    g.set(cx, y0 + 10, 'j');
    // Ceinturon cuir/or + jupe de tabard
    g.hline(cx - 3, cx + 3, y0 + 14, '6');
    g.set(cx, y0 + 14, 'g');
    g.rect(cx - 3, y0 + 15, 7, 2, 'B');
    g.vline(cx, y0 + 15, y0 + 16, 'H');

    // Épaulières acier poli
    g.ellipse(cx - 3.5, y0 + 8.5, 2.2, 2.0, '3');
    g.set(cx - 4, y0 + 7.5, '5');
    g.ellipse(cx + 3.5, y0 + 8.5, 2.2, 2.0, '3');
    g.set(cx + 3, y0 + 7.5, '5');

    // Heaume de chevalier sculpté + visière + plumet flottant
    g.ellipse(cx, y0 + 3.5, 3.8, 3.6, '2');
    g.ellipse(cx - 0.4, y0 + 2.8, 3.2, 2.8, '4');
    g.ellipse(cx - 1, y0 + 2, 2.0, 1.5, '5');
    // Visière sombre + reflet cyan + couronne or
    g.hline(cx - 1, cx + 3, y0 + 4, '0');
    g.set(cx + 1, y0 + 4, 'c');
    g.hline(cx - 2, cx + 3, y0 + 2, 'H');
    g.set(cx, y0 + 2, 'j');
    // Plumet cramoisi fluide
    g.ellipse(cx - 2, y0 - 1, 2.6, 1.6, 'R');
    g.ellipse(cx - 1, y0 - 1.5, 1.8, 1.2, 'r');
    g.set(cx, y0 - 2, 'j');
    g.set(cx - 4, y0, 'S');

    // Bras droit + épée (idle ou coup horizontal)
    if (isAtk1) {
        g.limb(cx + 3, y0 + 9, cx + 6, y0 + 11, 1.2, '3', '5');
        g.vline(cx + 6, y0 + 9, y0 + 13, 'H');
        g.set(cx + 6, y0 + 11, 'j');
        g.rect(cx + 7, y0 + 10, 7, 2, '4');
        g.hline(cx + 7, cx + 13, y0 + 10, 'I');
        g.set(cx + 13, y0 + 10, 'w');
    } else if (!isAtk0) {
        g.limb(cx + 3, y0 + 9, cx + 6, y0 + 11, 1.2, '3', '5');
        g.hline(cx + 5, cx + 9, y0 + 11, 'H');
        g.set(cx + 7, y0 + 11, 'j');
        g.vline(cx + 7, y0 + 2, y0 + 10, 'L');
        g.vline(cx + 8, y0 + 3, y0 + 10, '4');
        g.vline(cx + 7, y0 + 2, y0 + 8, 'I');
        g.set(cx + 7, y0 + 2, 'w');
        g.set(cx + 7, y0 + 12, '7');
    }

    // Bouclier écu héraldique devant l'épaule gauche
    const sx = cx - 4;
    const sy = y0 + 10;
    g.rect(sx - 2, sy, 5, 5, 'H');
    g.rect(sx - 1, sy + 1, 3, 3, 'Y');
    g.set(sx, sy + 2, 'j');
    g.hline(sx - 1, sx + 1, sy + 5, 'H');
    g.set(sx, sy + 6, 'G');

    g.addOutline('k');
    return g.toArray();
}

// =========================================================================
// 2. ARCHER / RÔDEUR ÉMERAUDE (28x29) — Capuche pointue, cape, carquois, grand arc
// =========================================================================
function makeArcher(mode) {
    const g = new SpriteCanvas(28, 29);
    const isAtk0 = mode === 'a0';
    const isAtk1 = mode === 'a1';
    const bob = mode === 1 || mode === 3 ? 1 : 0;
    const legPhase = isAtk0 || isAtk1 ? 4 : mode;
    const cx = 11;
    const y0 = 5 + bob;

    // Carquois dans le dos
    g.line(cx - 5, y0 + 5, cx - 2, y0 + 11, '7', 2);
    g.set(cx - 5, y0 + 4, 'w');
    g.set(cx - 4, y0 + 4, 'j');

    // Cape forestière ondulante
    drawFlowingCape(g, cx - 2, y0 + 7, 10, mode % 2 === 0 ? 1.8 : 0.6, 'v', 'M', 'z', 'Q');

    // Jambes souples en bottes cuir
    drawHumanoidLegs(g, cx, y0 + 15, 27, legPhase, {
        backLeg: 'Q', midLeg: 'M', frontLeg: 'M', hiLeg: 'z', boot: '7', bootDark: '6'
    });

    // Tunique forestière + baudrier cuir
    g.ellipse(cx, y0 + 11, 3.8, 4.4, 'Q');
    g.ellipse(cx, y0 + 10.5, 3.1, 3.8, 'M');
    g.ellipse(cx - 0.5, y0 + 9.5, 2.0, 2.2, 'z');
    g.line(cx - 2, y0 + 8, cx + 2, y0 + 13, '8', 1);
    g.hline(cx - 3, cx + 3, y0 + 14, '6');
    g.set(cx, y0 + 14, 'g');

    // Capuche pointue profilée + visage ombré
    g.ellipse(cx, y0 + 4, 3.5, 3.6, 'Q');
    g.ellipse(cx - 0.4, y0 + 3.4, 2.9, 3.0, 'M');
    g.ellipse(cx - 1.2, y0 + 2.4, 2.0, 1.8, 'z');
    // Pointe arrière de la capuche
    g.line(cx - 2, y0 + 1, cx - 5, y0 + 3, 'M', 2);
    g.set(cx - 3, y0 + 1, 'Z');
    // Visage sous la capuche
    g.rect(cx, y0 + 3, 3, 3, 'f');
    g.set(cx + 2, y0 + 4, '0');
    g.set(cx + 1, y0 + 5, 'F');

    // Bras + grand arc d'if courbé
    g.limb(cx + 2, y0 + 9, cx + 6, y0 + 10, 1.1, 'M', 'z');
    g.set(cx + 6, y0 + 10, 'f');
    const bx = cx + 8;
    // Bois d'arc recourbé
    g.line(bx - 1, y0 + 4, bx + 1, y0 + 7, '8', 1);
    g.vline(bx + 1, y0 + 7, y0 + 13, '7');
    g.line(bx + 1, y0 + 13, bx - 1, y0 + 16, '8', 1);
    g.set(bx - 1, y0 + 4, 'H');
    g.set(bx - 1, y0 + 16, 'H');

    // Corde & flèche selon l'état
    if (isAtk0) {
        g.line(bx - 1, y0 + 5, bx - 4, y0 + 10, 'a', 1);
        g.line(bx - 4, y0 + 10, bx - 1, y0 + 15, 'a', 1);
        g.hline(bx - 4, bx + 4, y0 + 10, '8');
        g.set(bx + 4, y0 + 10, 'I');
        g.set(bx + 5, y0 + 10, 'w');
        g.set(bx - 4, y0 + 10, 'g');
    } else if (isAtk1) {
        g.vline(bx - 1, y0 + 5, y0 + 15, 'a');
        g.hline(bx + 2, bx + 6, y0 + 10, 'g');
        g.set(bx + 5, y0 + 9, 'j');
        g.set(bx + 5, y0 + 11, 'j');
        g.set(bx + 6, y0 + 10, 'w');
    } else {
        g.vline(bx - 1, y0 + 5, y0 + 15, 'a');
    }

    g.addOutline('k');
    return g.toArray();
}

// =========================================================================
// 3. CAVALIER LANCIER CÉLESTE (42x32) — Vrai destrier blanc élancé + lance de joute
// =========================================================================
function drawWarhorse(g, ox, oy, phase, pal) {
    // phase: 0..3 galop, 4=charge, 5=idle noble
    const legPos = [
        { b1: [-10, 9], b2: [-5, 8], f1: [9, 8], f2: [5, 9] },
        { b1: [-6, 8], b2: [-3, 9], f1: [4, 7], f2: [7, 9] },
        { b1: [-11, 8], b2: [-7, 9], f1: [11, 7], f2: [8, 8] },
        { b1: [-8, 9], b2: [-5, 8], f1: [6, 9], f2: [9, 8] },
        { b1: [-11, 8], b2: [-6, 9], f1: [12, 7], f2: [7, 9] },
        { b1: [-8, 9], b2: [-6, 9], f1: [7, 9], f2: [9, 9] }
    ][phase] || { b1: [-8, 9], b2: [-6, 9], f1: [7, 9], f2: [9, 9] };

    // Queue fluide rattachée à la croupe
    const tailWave = phase % 2 === 0 ? 1 : 0;
    g.limb(ox - 9, oy - 2, ox - 14, oy + 2 + tailWave, 1.5, pal.maneDark, pal.mane);
    g.limb(ox - 12, oy + 1, ox - 15, oy + 5 + tailWave, 1.1, pal.mane, pal.maneHi);

    // Jambes arrière-plan (ombrées)
    g.limb(ox - 6, oy + 2, ox + legPos.b2[0], oy + legPos.b2[1], 1.3, pal.coatDark);
    g.rect(ox + legPos.b2[0] - 1, oy + legPos.b2[1] - 1, 3, 2, pal.hoof);
    g.limb(ox + 6, oy + 2, ox + legPos.f2[0], oy + legPos.f2[1], 1.3, pal.coatDark);
    g.rect(ox + legPos.f2[0] - 1, oy + legPos.f2[1] - 1, 3, 2, pal.hoof);

    // Tronc athlétique du cheval (croupe + ventre + poitrail)
    g.ellipse(ox - 5, oy, 5.5, 4.4, pal.coatDark);
    g.ellipse(ox, oy, 8.2, 4.2, pal.coat);
    g.ellipse(ox + 5.5, oy - 0.5, 5.0, 4.4, pal.coat);
    g.ellipse(ox + 1, oy - 1.5, 7.0, 2.5, pal.coatHi);
    g.ellipse(ox + 6, oy - 1.5, 3.5, 2.5, pal.coatHi);

    // Encolure courbée majestueuse + tête fine de cheval
    g.limb(ox + 7, oy - 2, ox + 10, oy - 8, 2.8, pal.coat, pal.coatHi);
    // Crinière
    g.limb(ox + 5, oy - 4, ox + 8, oy - 9, 1.5, pal.maneDark, pal.mane);
    // Tête et museau effilé
    g.ellipse(ox + 12, oy - 9, 3.5, 2.4, pal.coat);
    g.ellipse(ox + 14.5, oy - 8, 2.3, 1.6, pal.coatDark);
    g.hline(ox + 10, ox + 13, oy - 10, pal.coatHi);
    // Oreille dressée
    g.vline(ox + 10, oy - 13, oy - 11, pal.coat);
    g.set(ox + 10, oy - 13, pal.coatHi);
    // Œil et chanfrein d'or
    g.set(ox + 12, oy - 9, 'k');
    g.set(ox + 13, oy - 9, pal.eye || 'w');
    g.line(ox + 11, oy - 8, ox + 15, oy - 7, pal.trim, 1);
    g.set(ox + 13, oy - 10, pal.trimHi);

    // Caparaçon / Barde royale
    g.ellipse(ox - 1, oy, 7.2, 4.0, pal.bardingDark);
    g.ellipse(ox - 0.5, oy - 0.4, 6.2, 3.2, pal.barding);
    g.hline(ox - 7, ox + 5, oy + 3, pal.trim);
    g.hline(ox - 6, ox + 4, oy + 2, pal.trimHi);
    g.rect(ox - 2, oy - 1, 3, 2, pal.trimHi);
    // Plastron de poitrail
    g.ellipse(ox + 8.5, oy - 1, 2.4, 2.8, pal.bardingDark);
    g.ellipse(ox + 8.5, oy - 1.5, 1.8, 2.0, pal.barding);
    g.set(ox + 9, oy - 1, pal.trimHi);

    // Jambes premier-plan (éclairées)
    g.limb(ox - 7, oy + 2, ox + legPos.b1[0], oy + legPos.b1[1], 1.4, pal.coat, pal.coatHi);
    g.rect(ox + legPos.b1[0] - 1, oy + legPos.b1[1] - 1, 3, 2, pal.hoof);
    g.limb(ox + 6, oy + 2, ox + legPos.f1[0], oy + legPos.f1[1], 1.4, pal.coat, pal.coatHi);
    g.rect(ox + legPos.f1[0] - 1, oy + legPos.f1[1] - 1, 3, 2, pal.hoof);
}

function makeCavalry(mode) {
    const g = new SpriteCanvas(42, 32);
    const isAtk0 = mode === 'a0';
    const isAtk1 = mode === 'a1';
    const bob = mode === 1 || mode === 3 ? 1 : 0;
    const hPhase = isAtk0 || isAtk1 ? 4 : mode;
    const ox = 18;
    const oy = 20 + bob;

    drawWarhorse(g, ox, oy, hPhase, {
        coatDark: '3', coat: '4', coatHi: '5',
        maneDark: '2', mane: '4', maneHi: 'w',
        bardingDark: 'y', barding: 'Y',
        trim: 'H', trimHi: 'j', hoof: '1', eye: 'c'
    });

    // Cavalier en selle
    const rx = ox - 1;
    const ry = oy - 10;
    // Selle + jambe en armure
    g.hline(rx - 3, rx + 3, oy - 4, '7');
    g.limb(rx, oy - 4, rx + 1, oy + 2, 1.3, '3', '5');
    g.set(rx + 1, oy + 2, 'H');

    // Cape flottante
    drawFlowingCape(g, rx - 3, ry + 3, 7, isAtk1 ? 3 : 1.5, 'y', 'B', 'b', 'H');

    // Torse chevalier
    g.ellipse(rx, ry + 4, 3.6, 4.0, 'q');
    g.ellipse(rx, ry + 3.5, 2.9, 3.3, 'Y');
    g.vline(rx, ry + 2, ry + 6, 'H');
    g.set(rx, ry + 3, 'j');
    g.ellipse(rx + 2, ry + 2.5, 1.8, 1.6, '4');
    g.set(rx + 2, ry + 2, '5');

    // Heaume + plumet rouge/or
    g.ellipse(rx, ry - 2, 3.2, 3.0, '3');
    g.ellipse(rx - 0.3, ry - 2.6, 2.5, 2.2, '5');
    g.hline(rx - 1, rx + 2, ry - 2, '0');
    g.set(rx + 1, ry - 2, 'c');
    g.hline(rx - 2, rx + 2, ry - 4, 'H');
    // Plumet
    g.limb(rx - 2, ry - 5, rx - 7, ry - 4, 1.3, 'R', 'r');
    g.set(rx - 2, ry - 5, 'j');

    // Lance de joute + fanion
    if (isAtk0 || isAtk1) {
        const tipX = isAtk1 ? 40 : 38;
        const ly = ry + 4;
        g.line(rx + 1, ly, tipX, ly, '4', 2);
        g.hline(rx + 6, tipX, ly, 'I');
        g.set(tipX, ly, 'w');
        // Garde conique dorée + fanion bleu/or
        g.rect(rx + 3, ly - 1, 3, 3, 'H');
        g.set(rx + 4, ly, 'j');
        g.rect(tipX - 8, ly + 1, 5, 2, 'Y');
        g.hline(tipX - 8, tipX - 4, ly + 2, 'g');
    } else {
        g.line(rx + 2, ry + 5, rx + 13, ry - 6, '4', 1);
        g.line(rx + 3, ry + 4, rx + 13, ry - 6, 'I', 1);
        g.set(rx + 13, ry - 6, 'w');
        g.ellipse(rx + 4, ry + 3, 1.6, 1.4, 'H');
        g.rect(rx + 8, ry - 2, 4, 2, 'b');
        g.set(rx + 10, ry - 1, 'j');
    }

    g.addOutline('k');
    return g.toArray();
}

// =========================================================================
// 4. GARDIEN BASTION / TANK (34x33) — Colosse paladin, grand pavois, marteau
// =========================================================================
function makeTank(mode) {
    const g = new SpriteCanvas(34, 33);
    const isAtk0 = mode === 'a0';
    const isAtk1 = mode === 'a1';
    const bob = mode === 1 || mode === 3 ? 1 : 0;
    const legPhase = isAtk0 || isAtk1 ? 4 : mode;
    const cx = 16;
    const y0 = 6 + bob;

    // Cape courte de commandant
    drawFlowingCape(g, cx - 5, y0 + 8, 10, mode % 2 === 0 ? 1 : 0, 'y', 'q', 'B', 'H');

    // Jambes blindées massives
    drawHumanoidLegs(g, cx, y0 + 17, 31, legPhase, {
        backLeg: '1', midLeg: '2', frontLeg: '3', hiLeg: '4', boot: '2', bootDark: '1', knee: 'H'
    });

    // Marteau de guerre (levé ou écrasement)
    if (isAtk0) {
        g.line(cx - 5, y0 + 10, cx - 10, y0 - 2, '7', 2);
        g.rect(cx - 14, y0 - 4, 7, 5, '3');
        g.hline(cx - 14, cx - 8, y0 - 4, '5');
        g.hline(cx - 14, cx - 8, y0 - 2, 'H');
        g.set(cx - 11, y0 - 2, 'j');
    } else if (!isAtk1) {
        g.line(cx - 6, y0 + 13, cx - 10, y0 + 4, '7', 2);
        g.rect(cx - 13, y0 + 2, 6, 5, '3');
        g.hline(cx - 13, cx - 8, y0 + 2, '5');
        g.hline(cx - 13, cx - 8, y0 + 4, 'H');
    }

    // Torse cuirassé large & biseauté (pas carré!)
    g.ellipse(cx, y0 + 12, 6.2, 5.8, '2');
    g.ellipse(cx, y0 + 11.5, 5.2, 4.8, 'Y');
    g.ellipse(cx - 0.5, y0 + 10, 3.8, 3.2, 'b');
    // Plastron or & gemme cyan
    g.hline(cx - 5, cx + 5, y0 + 15, 'H');
    g.set(cx, y0 + 15, 'j');
    g.ellipse(cx, y0 + 11, 2.0, 2.0, 'H');
    g.set(cx, y0 + 11, 'I');
    // Épaulières monumentales dorées
    g.ellipse(cx - 5.5, y0 + 8.5, 3.2, 2.8, '3');
    g.ellipse(cx - 6, y0 + 7.5, 2.2, 1.8, '5');
    g.hline(cx - 8, cx - 4, y0 + 9, 'H');
    g.ellipse(cx + 5.5, y0 + 8.5, 3.2, 2.8, '3');
    g.ellipse(cx + 5, y0 + 7.5, 2.2, 1.8, '5');
    g.hline(cx + 4, cx + 8, y0 + 9, 'H');

    // Grand heaume ailé + cimier azur
    g.ellipse(cx, y0 + 3.8, 4.4, 4.0, '3');
    g.ellipse(cx - 0.5, y0 + 3.0, 3.6, 3.2, '4');
    g.ellipse(cx - 1, y0 + 2, 2.2, 1.6, '5');
    g.hline(cx - 2, cx + 3, y0 + 4, '0');
    g.hline(cx - 1, cx + 2, y0 + 4, 'c');
    g.hline(cx - 3, cx + 3, y0 + 2, 'H');
    // Ailerons dorés du heaume
    g.line(cx - 4, y0 + 2, cx - 6, y0 - 1, 'H', 1);
    g.set(cx - 6, y0 - 1, 'j');
    g.line(cx + 4, y0 + 2, cx + 6, y0 - 1, 'H', 1);
    g.set(cx + 6, y0 - 1, 'j');
    g.ellipse(cx, y0 - 1, 2.2, 1.5, 'b');
    g.set(cx, y0 - 2, 'I');

    // Grand pavois runique (devant à droite)
    const sx = cx + 6;
    const sy = y0 + 9;
    g.rect(sx, sy, 6, 11, 'H');
    g.rect(sx + 1, sy + 1, 4, 9, '4');
    g.rect(sx + 2, sy + 2, 2, 7, 'Y');
    g.rect(sx + 2, sy + 4, 2, 3, 'c');
    g.set(sx + 2, sy + 4, 'I');
    g.hline(sx + 1, sx + 4, sy + 11, 'G');

    // Frappe du marteau devant le bouclier
    if (isAtk1) {
        g.line(cx + 2, y0 + 13, cx + 10, y0 + 13, '7', 2);
        g.rect(cx + 9, y0 + 10, 6, 7, '4');
        g.hline(cx + 9, cx + 14, y0 + 10, '5');
        g.vline(cx + 12, y0 + 10, y0 + 16, 'H');
        g.set(cx + 12, y0 + 13, 'j');
    }

    g.addOutline('k');
    return g.toArray();
}

// =========================================================================
// 5. KAMIKAZE / SAPEUR ROYAL (28x29) — Lunettes cyan, écharpe rouge, grosse bombe
// =========================================================================
function makeKamikaze(mode) {
    const g = new SpriteCanvas(28, 29);
    const isAtk0 = mode === 'a0';
    const isAtk1 = mode === 'a1';
    const bob = mode === 1 || mode === 3 ? 1 : 0;
    const legPhase = isAtk0 || isAtk1 ? 4 : mode;
    const cx = 11;
    const y0 = 6 + bob;

    // Écharpe rouge vive qui flotte derrière
    const sw = mode % 2 === 0 ? 1 : 0;
    g.limb(cx - 2, y0 + 7, cx - 8, y0 + 9 + sw, 1.5, 'R', 'r');
    g.set(cx - 8, y0 + 9 + sw, 'j');

    drawHumanoidLegs(g, cx, y0 + 14, 27, legPhase, {
        backLeg: '1', midLeg: '2', frontLeg: '2', hiLeg: '3', boot: '7', bootDark: '6'
    });

    // Torse agile bleu/cuir
    g.ellipse(cx, y0 + 10.5, 3.6, 4.0, 'q');
    g.ellipse(cx, y0 + 10, 3.0, 3.4, 'Y');
    g.line(cx - 2, y0 + 8, cx + 2, y0 + 13, '8', 1);
    g.hline(cx - 3, cx + 3, y0 + 13, '6');
    g.set(cx, y0 + 13, 'H');

    // Casque cuir/bleu + grosses lunettes de sapeur cyan
    g.ellipse(cx, y0 + 4.5, 3.6, 3.4, 'q');
    g.ellipse(cx - 0.5, y0 + 3.5, 3.0, 2.5, 'Y');
    g.hline(cx - 2, cx + 2, y0 + 2, 'b');
    // Visage + lunettes laiton & verres cyan brillants
    g.rect(cx - 1, y0 + 5, 4, 2, 'f');
    g.rect(cx - 1, y0 + 4, 5, 2, 'H');
    g.set(cx, y0 + 4, 'c'); g.set(cx + 1, y0 + 4, 'I');
    g.set(cx + 3, y0 + 4, 'c');

    // Bras + grosse bombe / tonneau cerclé d'or
    const bx = isAtk0 ? cx + 3 : cx + 8;
    const by = isAtk0 ? y0 - 1 : y0 + 9;
    g.limb(cx + 2, y0 + 9, bx - 2, by + 1, 1.2, 'Y', 'f');
    const bombBase = isAtk1 ? 'O' : '1';
    const bombMid = isAtk1 ? 'o' : '2';
    const bombHi = isAtk1 ? 'g' : '4';
    g.ellipse(bx, by, 4.0, 4.0, bombBase);
    g.ellipse(bx - 0.6, by - 0.6, 3.0, 3.0, bombMid);
    g.ellipse(bx - 1.4, by - 1.4, 1.5, 1.5, bombHi);
    // Cerclage or
    g.hline(bx - 3, bx + 3, by, 'H');
    g.set(bx - 1, by, 'j');
    // Mèche crépitante
    g.line(bx, by - 4, bx + 1, by - 6, '7', 1);
    g.ellipse(bx + 1, by - 6, isAtk1 ? 2.2 : 1.5, isAtk1 ? 2.2 : 1.5, 'o');
    g.set(bx + 1, by - 6, 'g');
    g.set(bx + 1, by - 7, 'w');

    g.addOutline('k');
    return g.toArray();
}

// =========================================================================
// 6. INVOCATEUR ASTRAL (28x29) — Robe violette fluide, capuche mystique, sceptre cristal
// =========================================================================
function makeSummoner(mode) {
    const g = new SpriteCanvas(28, 29);
    const isAtk0 = mode === 'a0';
    const isAtk1 = mode === 'a1';
    const bob = mode === 1 || mode === 3 ? 1 : 0;
    const cx = 11;
    const y0 = 5 + bob;

    // Bottes qui dépassent sous la robe
    const footOff = mode % 2 === 0 ? 1 : 0;
    g.rect(cx - 3 + footOff, 25, 3, 2, '1');
    g.rect(cx + 1 - footOff, 25, 3, 2, '2');

    // Robe longue évasée violet royal / bleu nuit brodée d'or
    for (let r = 0; r < 14; r++) {
        const y = y0 + 8 + r;
        const hw = 3 + Math.round((r / 13) * 2.5);
        g.hline(cx - hw, cx + hw, y, 'V');
        g.hline(cx - hw + 1, cx + hw - 1, y, r < 6 ? 'P' : 'x');
        g.hline(cx - hw + 1, cx - 1, y, 'x');
    }
    // Étole centrale saphir & or
    g.vline(cx, y0 + 9, y0 + 21, 'Y');
    g.vline(cx + 1, y0 + 9, y0 + 21, 'H');
    g.set(cx, y0 + 13, 'j');
    g.set(cx, y0 + 17, 'c');
    g.hline(cx - 5, cx + 5, y0 + 21, 'H');

    // Épaulières drapées + col doré
    g.ellipse(cx, y0 + 8.5, 4.6, 2.2, 'x');
    g.hline(cx - 3, cx + 3, y0 + 8, 'H');
    g.set(cx, y0 + 8, 'j');

    // Capuche mystique pointue + yeux cyan brillants
    g.ellipse(cx, y0 + 3.8, 3.8, 3.8, 'V');
    g.ellipse(cx - 0.5, y0 + 3.2, 3.1, 3.0, 'P');
    g.ellipse(cx - 1.2, y0 + 2.2, 2.0, 2.0, 'x');
    g.line(cx - 2, y0 + 1, cx - 5, y0 + 3, 'P', 2);
    g.set(cx - 3, y0 + 1, 'p');
    // Ombre du visage & yeux luminescents
    g.ellipse(cx + 1, y0 + 4.5, 2.0, 1.8, '0');
    g.set(cx + 1, y0 + 4, 'c');
    g.set(cx + 3, y0 + 4, 'I');

    // Bras + grand sceptre astral à cristal flottant
    const sx = isAtk1 ? cx + 9 : cx + 7;
    const syTop = isAtk0 ? y0 - 1 : y0 + 2;
    g.limb(cx + 3, y0 + 10, sx - 1, y0 + 12, 1.2, 'x', 'p');
    g.set(sx - 1, y0 + 12, 'f');
    g.line(sx, syTop + 3, sx, y0 + 20, '7', 1);
    g.line(sx - 1, syTop + 3, sx - 1, y0 + 19, '8', 1);
    // Monture or + cristal astral lumineux
    g.hline(sx - 2, sx + 1, syTop + 3, 'H');
    g.ellipse(sx, syTop, isAtk1 ? 2.8 : 2.2, isAtk1 ? 2.8 : 2.4, 'N');
    g.ellipse(sx, syTop, 1.4, 1.6, 'c');
    g.set(sx, syTop - 1, 'w');
    if (isAtk1) {
        g.set(sx + 3, syTop, 'X');
        g.set(sx + 2, syTop - 2, 'I');
        g.set(sx + 2, syTop + 2, 'I');
    }

    g.addOutline('k');
    return g.toArray();
}

// =========================================================================
// 7. ARTILLEUR / PYROMANCIEN ROYAL (28x29) — Casque de forge, tablier, canon-mortier
// =========================================================================
function makeMortar(mode) {
    const g = new SpriteCanvas(28, 29);
    const isAtk0 = mode === 'a0';
    const isAtk1 = mode === 'a1';
    const bob = mode === 1 || mode === 3 ? 1 : 0;
    const legPhase = isAtk0 || isAtk1 ? 4 : mode;
    const cx = 11;
    const y0 = 6 + bob;

    drawHumanoidLegs(g, cx, y0 + 14, 27, legPhase, {
        backLeg: '1', midLeg: '2', frontLeg: '2', hiLeg: '3', boot: '6', bootDark: '0'
    });

    // Torse robuste + tablier de forge cuir & bronze
    g.ellipse(cx, y0 + 10.5, 4.4, 4.4, 'q');
    g.ellipse(cx, y0 + 10, 3.8, 3.8, 'Y');
    g.rect(cx - 2, y0 + 9, 5, 6, '7');
    g.vline(cx - 2, y0 + 9, y0 + 14, '8');
    g.hline(cx - 3, cx + 3, y0 + 12, 'H');
    g.set(cx, y0 + 12, 'j');

    // Casque de forge blindé avec visière or/rouge
    g.ellipse(cx, y0 + 4, 3.8, 3.4, '2');
    g.ellipse(cx - 0.5, y0 + 3.2, 3.0, 2.5, '4');
    g.hline(cx - 3, cx + 3, y0 + 4, 'H');
    g.set(cx, y0 + 4, 'j');
    g.rect(cx - 1, y0 + 5, 4, 2, 'f');
    g.set(cx + 2, y0 + 5, '0');
    g.set(cx - 2, y0 + 2, 'r');

    // Gros canon-mortier en fonte & laiton tenu à deux mains
    const cy = isAtk0 ? y0 + 8 : y0 + 10;
    g.limb(cx + 2, y0 + 10, cx + 6, cy + 1, 1.3, '7', '8');
    g.rect(cx + 4, cy - 2, 8, 5, '1');
    g.hline(cx + 4, cx + 11, cy - 2, '4');
    g.hline(cx + 4, cx + 11, cy - 1, '3');
    // Anneaux de bronze
    g.vline(cx + 6, cy - 2, cy + 2, 'H');
    g.vline(cx + 10, cy - 2, cy + 2, 'H');
    g.set(cx + 10, cy - 2, 'j');
    // Gueule enflammée
    if (isAtk1) {
        g.ellipse(cx + 13, cy, 3.0, 3.0, 'O');
        g.ellipse(cx + 13, cy, 2.0, 2.0, 'o');
        g.ellipse(cx + 13, cy, 1.1, 1.1, 'g');
        g.set(cx + 14, cy, 'w');
    } else {
        g.vline(cx + 12, cy - 1, cy + 1, 'O');
        g.set(cx + 12, cy, isAtk0 ? 'g' : 'o');
    }

    g.addOutline('k');
    return g.toArray();
}

// =========================================================================
// 8. GOLEM RUNIQUE D'AZUR (34x33) — Monolithe héroïque à cristaux cyan
// =========================================================================
function makeGolem(mode) {
    const g = new SpriteCanvas(34, 33);
    const isAtk0 = mode === 'a0';
    const isAtk1 = mode === 'a1';
    const bob = mode === 1 || mode === 3 ? 1 : 0;
    const legPhase = isAtk0 || isAtk1 ? 4 : mode;
    const cx = 17;
    const y0 = 6 + bob;

    // Piliers de jambes en pierre runique
    drawHumanoidLegs(g, cx, y0 + 17, 31, legPhase, {
        backLeg: '1', midLeg: '2', frontLeg: '2', hiLeg: '4', boot: '1', bootDark: '0', knee: 'b'
    });

    // Torse taillé en V (épaules énormes, taille fuselée — pas carré!)
    g.ellipse(cx, y0 + 11, 6.8, 5.5, '1');
    g.ellipse(cx, y0 + 10.5, 5.8, 4.6, '2');
    g.ellipse(cx - 0.8, y0 + 9, 4.4, 3.0, '3');
    g.ellipse(cx, y0 + 15, 4.2, 2.5, '1');
    // Cœur runique cyan incandescent
    g.ellipse(cx, y0 + 11, 2.6, 2.6, 'Y');
    g.ellipse(cx, y0 + 11, 1.8, 1.8, 'c');
    g.set(cx, y0 + 11, 'w');
    // Veines lumineuses
    g.line(cx - 5, y0 + 8, cx - 2, y0 + 11, 'b', 1);
    g.line(cx + 5, y0 + 8, cx + 2, y0 + 11, 'b', 1);

    // Tête monolithique enchâssée + couronne de cristaux azur
    g.ellipse(cx, y0 + 4.5, 4.2, 3.4, '2');
    g.ellipse(cx - 0.5, y0 + 3.8, 3.4, 2.6, '4');
    g.hline(cx - 2, cx + 2, y0 + 5, '0');
    g.set(cx - 1, y0 + 5, 'c');
    g.set(cx + 1, y0 + 5, 'I');
    // Cristaux jaillissant des épaules
    g.line(cx - 6, y0 + 7, cx - 8, y0 + 3, 'Y', 2);
    g.set(cx - 8, y0 + 3, 'I');
    g.line(cx + 6, y0 + 7, cx + 8, y0 + 3, 'Y', 2);
    g.set(cx + 8, y0 + 3, 'I');

    // Gros bras de pierre connectés solidement aux épaules
    if (isAtk0) {
        g.limb(cx - 6, y0 + 9, cx - 10, y0 + 1, 2.4, '2', '4');
        g.ellipse(cx - 10, y0 + 1, 2.6, 2.4, '3');
        g.set(cx - 10, y0, 'c');
        g.limb(cx + 6, y0 + 9, cx + 10, y0 + 1, 2.4, '2', '4');
        g.ellipse(cx + 10, y0 + 1, 2.6, 2.4, '3');
        g.set(cx + 10, y0, 'I');
    } else if (isAtk1) {
        g.limb(cx - 6, y0 + 9, cx - 9, y0 + 15, 2.3, '1', '3');
        g.limb(cx + 6, y0 + 10, cx + 13, y0 + 14, 2.6, '2', '4');
        g.ellipse(cx + 13, y0 + 14, 3.0, 2.6, '4');
        g.set(cx + 14, y0 + 13, 'I');
        g.set(cx + 13, y0 + 14, 'c');
    } else {
        const swing = mode % 2 === 0 ? 1 : -1;
        g.limb(cx - 6, y0 + 9, cx - 9, y0 + 16 + swing, 2.3, '1', '3');
        g.ellipse(cx - 9, y0 + 17 + swing, 2.4, 2.2, '2');
        g.set(cx - 9, y0 + 16 + swing, 'b');
        g.limb(cx + 6, y0 + 9, cx + 9, y0 + 16 - swing, 2.3, '2', '4');
        g.ellipse(cx + 9, y0 + 17 - swing, 2.4, 2.2, '3');
        g.set(cx + 9, y0 + 16 - swing, 'c');
    }

    g.addOutline('k');
    return g.toArray();
}

// =========================================================================
// 9. ÉCUYER SPECTRAL / ALLY_MINION (22x23) — Petit chevalier d'azur lumineux
// =========================================================================
function makeMinion(mode) {
    const g = new SpriteCanvas(22, 23);
    const isAtk0 = mode === 'a0';
    const isAtk1 = mode === 'a1';
    const bob = mode === 1 || mode === 3 ? 1 : 0;
    const legPhase = isAtk0 || isAtk1 ? 4 : mode;
    const cx = 10;
    const y0 = 5 + bob;

    drawHumanoidLegs(g, cx, y0 + 11, 21, legPhase, {
        backLeg: 'q', midLeg: 'B', frontLeg: 'C', hiLeg: 'c', boot: 'y', bootDark: '0'
    });

    // Corps spectral bleu/cyan
    g.ellipse(cx, y0 + 8, 3.0, 3.4, 'B');
    g.ellipse(cx, y0 + 7.5, 2.3, 2.6, 'b');
    g.set(cx, y0 + 7, 'I');
    // Heaume pointu brillant
    g.ellipse(cx, y0 + 3, 2.8, 2.8, 'C');
    g.ellipse(cx - 0.3, y0 + 2.5, 2.2, 2.1, 'c');
    g.set(cx, y0 + 1, 'I');
    g.hline(cx - 1, cx + 2, y0 + 3, '0');
    g.set(cx + 1, y0 + 3, 'w');

    // Lame spectrale connectée
    if (isAtk0) {
        g.line(cx - 2, y0 + 7, cx - 6, y0 + 2, 'c', 1);
        g.set(cx - 6, y0 + 2, 'w');
    } else if (isAtk1) {
        g.limb(cx + 2, y0 + 8, cx + 5, y0 + 8, 1.0, 'c');
        g.hline(cx + 5, cx + 10, y0 + 8, 'I');
        g.set(cx + 10, y0 + 8, 'w');
    } else {
        g.limb(cx + 2, y0 + 8, cx + 5, y0 + 8, 1.0, 'c');
        g.vline(cx + 5, y0 + 3, y0 + 8, 'I');
        g.set(cx + 5, y0 + 3, 'w');
    }

    g.addOutline('k');
    return g.toArray();
}

// =========================================================================
// 10. LE ROI MONTÉ (44x38 @ scale 2) — Destrier blanc caparaçonné + cape cramoisie + couronne
// =========================================================================
function makeKing(mode) {
    const g = new SpriteCanvas(44, 38);
    const isDash = mode === 'dash';
    const isIdle = mode === 'idle';
    const bob = mode === 1 || mode === 3 ? 1 : 0;
    const hPhase = isDash ? 4 : isIdle ? 5 : mode;
    const ox = 20;
    const oy = 25 + bob;

    // Grande cape royale cramoisie brodée d'or
    const sway = isDash ? 4 : isIdle ? 0.5 : (mode % 2 === 0 ? 2.5 : 1.5);
    drawFlowingCape(g, ox - 4, oy - 13, 12, sway, 'S', 'r', 'W', 'g');

    // Destrier blanc royal pur-sang
    drawWarhorse(g, ox, oy, hPhase, {
        coatDark: '4', coat: '5', coatHi: 'w',
        maneDark: '3', mane: '5', maneHi: 'w',
        bardingDark: 'y', barding: 'Y',
        trim: 'H', trimHi: 'j', hoof: '1', eye: 'b'
    });

    // Le Roi en selle (sans épée — l'épée runique rotative est dessinée en temps réel par KingRenderer)
    const rx = ox - 1;
    const ry = oy - 11;
    // Selle or + jambe blindée
    g.hline(rx - 3, rx + 3, oy - 4, 'H');
    g.limb(rx, oy - 4, rx + 1, oy + 2, 1.4, '4', '5');
    g.set(rx + 1, oy + 2, 'g');

    // Cuirasse royale argent/or + médaillon saphir
    g.ellipse(rx, ry + 4, 4.0, 4.4, '3');
    g.ellipse(rx, ry + 3.5, 3.3, 3.8, '5');
    g.hline(rx - 3, rx + 3, ry + 6, 'H');
    g.set(rx, ry + 6, 'j');
    g.rect(rx - 1, ry + 2, 3, 3, 'H');
    g.set(rx, ry + 3, 'Y');
    g.set(rx, ry + 2, 'j');
    // Épaulière dorée royale
    g.ellipse(rx - 2, ry + 2, 2.4, 2.0, 'H');
    g.ellipse(rx - 2.3, ry + 1.5, 1.6, 1.2, 'j');

    // Visage royal noble & barbe sculptée
    g.ellipse(rx, ry - 2.5, 3.2, 3.2, 'f');
    g.ellipse(rx - 1.5, ry - 2.5, 1.6, 2.4, '7');
    g.hline(rx - 1, rx + 2, ry - 0.5, '7');
    g.set(rx + 1, ry - 3, '0');
    g.set(rx + 2, ry - 3, '0');
    g.set(rx, ry - 3.5, 'w');

    // Couronne royale ciselée à joyaux
    g.rect(rx - 3, ry - 6, 7, 2, 'H');
    g.hline(rx - 3, rx + 3, ry - 6, 'g');
    g.set(rx - 3, ry - 7, 'g');
    g.set(rx, ry - 8, 'j');
    g.set(rx, ry - 7, 'g');
    g.set(rx + 3, ry - 7, 'g');
    g.set(rx, ry - 5, 'r');
    g.set(rx - 2, ry - 5, 'b');
    g.set(rx + 2, ry - 5, 'b');

    g.addOutline('k');
    return g.toArray();
}

// =========================================================================
// Export final : 9 alliés x 6 frames (54) + 6 frames Roi monté = 60 sprites
// =========================================================================
export const ALLY_SPRITES = {};

const builders = {
    swordsman: makeSwordsman,
    archer: makeArcher,
    cavalry: makeCavalry,
    tank: makeTank,
    kamikaze: makeKamikaze,
    summoner: makeSummoner,
    mortar: makeMortar,
    golem: makeGolem,
    ally_minion: makeMinion
};

for (const [name, fn] of Object.entries(builders)) {
    for (let i = 0; i < 4; i++) ALLY_SPRITES[`${name}_${i}`] = fn(i);
    ALLY_SPRITES[`${name}_attack_0`] = fn('a0');
    ALLY_SPRITES[`${name}_attack_1`] = fn('a1');
}

ALLY_SPRITES.king_idle = makeKing('idle');
for (let i = 0; i < 4; i++) ALLY_SPRITES[`king_${i}`] = makeKing(i);
ALLY_SPRITES.king_dash = makeKing('dash');
