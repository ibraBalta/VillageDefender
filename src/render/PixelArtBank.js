import { PALETTE, getSpriteScale } from './sprites/palette.js';
import { ALLY_SPRITES } from './sprites/allies.js';
import { MONSTER_SPRITES } from './sprites/monsters.js';
import { WORLD_SPRITES } from './sprites/world.js';

export class PixelArtBank {
    constructor() {
        this.sprites = {};
        this.terrainCanvas = null;
        this.vignetteCanvas = null;
        this._bakeAllSprites();
        this._bakeUtilitySprites();
    }

    _bakeAllSprites() {
        const allGrids = {
            ...ALLY_SPRITES,
            ...MONSTER_SPRITES,
            ...WORLD_SPRITES
        };

        for (const [name, grid] of Object.entries(allGrids)) {
            const scale = getSpriteScale(name);
            this.sprites[name] = {
                normal: this._bakeGrid(grid, scale, null),
                flash: this._bakeGrid(grid, scale, '#fff8eb')
            };
        }

        // Alias de compatibilité pour les anciens identifiants d'ennemis (marche + attaque)
        for (let i = 0; i < 4; i++) {
            this.sprites[`goblin_${i}`] = this.sprites[`goblin_warrior_${i}`];
            this.sprites[`brute_${i}`] = this.sprites[`orc_tank_${i}`];
            this.sprites[`saboteur_${i}`] = this.sprites[`goblin_bomber_${i}`];
        }
        for (let i = 0; i < 2; i++) {
            this.sprites[`goblin_attack_${i}`] = this.sprites[`goblin_warrior_attack_${i}`];
            this.sprites[`brute_attack_${i}`] = this.sprites[`orc_tank_attack_${i}`];
            this.sprites[`saboteur_attack_${i}`] = this.sprites[`goblin_bomber_attack_${i}`];
        }
    }

    _bakeGrid(grid, scale, overrideColor) {
        const h = grid.length;
        const w = grid[0].length;
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(w * scale);
        canvas.height = Math.round(h * scale);
        const ctx = canvas.getContext('2d');
        ctx.imageSmoothingEnabled = false;

        for (let y = 0; y < h; y++) {
            const row = grid[y];
            for (let x = 0; x < w; x++) {
                const color = PALETTE[row[x] || '.'];
                if (!color) continue;
                ctx.fillStyle = overrideColor || color;
                ctx.fillRect(
                    Math.round(x * scale),
                    Math.round(y * scale),
                    Math.ceil(scale),
                    Math.ceil(scale)
                );
            }
        }
        return canvas;
    }

    _bakeUtilitySprites() {
        this.sprites.glow_warm = { normal: this._createGlowCanvas(160, '255, 175, 64'), flash: null };
        this.sprites.glow_magic = { normal: this._createGlowCanvas(130, '180, 110, 255'), flash: null };
        this.sprites.glow_danger = { normal: this._createGlowCanvas(110, '244, 63, 94'), flash: null };
    }

    _createGlowCanvas(size, rgb) {
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        const half = size * 0.5;
        const grad = ctx.createRadialGradient(half, half, 2, half, half, half);
        grad.addColorStop(0, `rgba(${rgb}, 0.55)`);
        grad.addColorStop(0.45, `rgba(${rgb}, 0.18)`);
        grad.addColorStop(1, `rgba(${rgb}, 0)`);
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, size, size);
        return canvas;
    }

    getSprite(name, isFlash = false) {
        const entry = this.sprites[name];
        if (!entry) return null;
        return isFlash && entry.flash ? entry.flash : entry.normal;
    }

    bakeTerrain(logicalWidth, logicalHeight, wallX, gateTopY, gateBottomY) {
        const w = Math.floor(logicalWidth / 2);
        const h = Math.floor(logicalHeight / 2);
        const wx = Math.floor(wallX / 2);
        const gateMidY = Math.floor((gateTopY + gateBottomY) * 0.25);

        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        ctx.imageSmoothingEnabled = false;

        ctx.fillStyle = '#1f362c';
        ctx.fillRect(0, 0, wx, h);

        ctx.fillStyle = '#191722';
        ctx.fillRect(wx, 0, w - wx, h);

        let seed = 1337;
        const rand = () => {
            seed = (seed * 16807) % 2147483647;
            return (seed - 1) / 2147483646;
        };

        for (let i = 0; i < 95; i++) {
            const px = Math.floor(rand() * (wx - 10));
            const py = Math.floor(rand() * h);
            ctx.fillStyle = rand() < 0.5 ? '#264236' : '#192c24';
            ctx.fillRect(px, py, 8 + Math.floor(rand() * 16), 5 + Math.floor(rand() * 10));
        }

        for (let i = 0; i < 950; i++) {
            const px = Math.floor(rand() * (wx - 6));
            const py = Math.floor(rand() * h);
            const r = rand();
            if (r < 0.55) {
                ctx.fillStyle = '#2f5242';
                ctx.fillRect(px, py, 2, 1);
                ctx.fillStyle = '#406e58';
                ctx.fillRect(px, py - 1, 1, 1);
            } else if (r < 0.88) {
                ctx.fillStyle = '#16261f';
                ctx.fillRect(px, py, 3, 1);
            } else if (r < 0.96) {
                ctx.fillStyle = '#3b6651';
                ctx.fillRect(px, py, 2, 1);
                ctx.fillStyle = rand() < 0.6 ? '#fde047' : '#fff8eb';
                ctx.fillRect(px, py - 1, 1, 1);
            }
        }

        const roadTop = gateMidY - 15;
        const roadH = 30;
        ctx.fillStyle = '#1a1e26';
        ctx.fillRect(28, roadTop - 2, wx - 28, roadH + 4);
        ctx.fillStyle = '#2d3340';
        ctx.fillRect(28, roadTop, wx - 28, roadH);

        for (let rx = 28; rx < wx - 4; rx += 6) {
            ctx.fillStyle = '#4c566a';
            ctx.fillRect(rx, roadTop - 1, 5, 2);
            ctx.fillRect(rx + 2, roadTop + roadH - 1, 5, 2);
        }

        for (let ry = roadTop + 3; ry < roadTop + roadH - 4; ry += 5) {
            for (let rx = 32; rx < wx - 6; rx += 8) {
                const offset = ((ry >> 1) % 2) * 4;
                const stoneVar = rand();
                ctx.fillStyle = stoneVar < 0.45 ? '#3d4554' : stoneVar < 0.8 ? '#4b5566' : '#323845';
                ctx.fillRect(rx + offset, ry, 6, 3);
                ctx.fillStyle = '#626f85';
                ctx.fillRect(rx + offset, ry, 5, 1);
            }
        }

        for (let i = 0; i < 110; i++) {
            const px = wx + Math.floor(rand() * (w - wx));
            const py = Math.floor(rand() * h);
            ctx.fillStyle = rand() < 0.5 ? '#211e2c' : '#13111a';
            ctx.fillRect(px, py, 8 + Math.floor(rand() * 18), 5 + Math.floor(rand() * 10));
        }

        for (let i = 0; i < 1100; i++) {
            const px = wx + Math.floor(rand() * (w - wx));
            const py = Math.floor(rand() * h);
            const r = rand();
            ctx.fillStyle = r < 0.5 ? '#2c273b' : r < 0.88 ? '#121018' : '#3d354f';
            ctx.fillRect(px, py, r > 0.85 ? 3 : 2, 1);
        }

        for (let i = 0; i < 240; i++) {
            const px = wx + 4 + Math.floor(rand() * 160);
            const py = gateMidY - 46 + Math.floor(rand() * 92);
            ctx.fillStyle = '#2d283b';
            ctx.fillRect(px, py, 4, 2);
            ctx.fillStyle = '#403952';
            ctx.fillRect(px, py, 3, 1);
        }

        this.terrainCanvas = canvas;

        const vCanvas = document.createElement('canvas');
        vCanvas.width = logicalWidth;
        vCanvas.height = logicalHeight;
        const vCtx = vCanvas.getContext('2d');
        const vGrad = vCtx.createRadialGradient(
            logicalWidth * 0.5,
            logicalHeight * 0.5,
            logicalHeight * 0.36,
            logicalWidth * 0.5,
            logicalHeight * 0.5,
            logicalWidth * 0.65
        );
        vGrad.addColorStop(0, 'rgba(10, 11, 18, 0)');
        vGrad.addColorStop(1, 'rgba(10, 11, 18, 0.38)');
        vCtx.fillStyle = vGrad;
        vCtx.fillRect(0, 0, logicalWidth, logicalHeight);
        this.vignetteCanvas = vCanvas;
    }
}