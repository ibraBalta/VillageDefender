import { i18n } from '../i18n/locales.js';

export const PERSPECTIVE_Y = 0.65;

export const ENVIRONMENT_PROPS = [
    { sprite: 'tree_pine', x: 46, y: 120 },
    { sprite: 'tree_pine', x: 74, y: 660 },
    { sprite: 'tree_pine', x: 42, y: 425 },
    { sprite: 'tree_pine', x: 388, y: 112 },
    { sprite: 'tree_pine', x: 392, y: 668 },
    { sprite: 'lantern', x: 105, y: 342, hasLight: true, lightType: 'glow_warm' },
    { sprite: 'lantern', x: 365, y: 342, hasLight: true, lightType: 'glow_warm' },
    { sprite: 'ruin_pillar', x: 760, y: 112, hasLight: true, lightType: 'glow_magic' },
    { sprite: 'ruin_pillar', x: 1080, y: 118, hasLight: true, lightType: 'glow_magic' },
    { sprite: 'ruin_pillar', x: 920, y: 672, hasLight: true, lightType: 'glow_magic' }
];

export function drawGroundShadow(ctx, x, y, radius) {
    ctx.save();
    ctx.translate(Math.round(x), Math.round(y + 2));
    ctx.scale(1, PERSPECTIVE_Y);
    ctx.fillStyle = 'rgba(12, 11, 18, 0.24)';
    ctx.beginPath();
    ctx.arc(0, 0, radius * 1.15, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = 'rgba(12, 11, 18, 0.42)';
    ctx.beginPath();
    ctx.arc(0, 0, radius * 0.82, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
}

export class WorldRenderer {
    constructor(height, artBank) {
        this.height = height;
        this.artBank = artBank;
    }

    drawProp(ctx, prop) {
        const sprite = this.artBank.getSprite(prop.sprite, false);
        if (!sprite) return;
        drawGroundShadow(ctx, prop.x, prop.y, sprite.width * 0.34);
        ctx.drawImage(sprite, Math.round(prop.x - sprite.width * 0.5), Math.round(prop.y - sprite.height + 4));
    }

    drawBuildingPads(ctx, session) {
        const pulse = 0.5 + 0.5 * Math.sin(session.time * 3.5);

        for (const plot of session.plots) {
            ctx.save();
            ctx.translate(plot.x, plot.y);
            ctx.scale(1, PERSPECTIVE_Y);

            ctx.beginPath();
            ctx.arc(0, 2, plot.radius + 2, 0, Math.PI * 2);
            ctx.fillStyle = 'rgba(14, 15, 22, 0.72)';
            ctx.fill();

            ctx.beginPath();
            ctx.arc(0, 0, plot.radius, 0, Math.PI * 2);
            ctx.fillStyle = plot.unlocked ? 'rgba(34, 39, 54, 0.78)' : 'rgba(20, 22, 30, 0.45)';
            ctx.fill();

            ctx.lineWidth = plot.hovered ? 3.5 : 2.5;
            if (plot.unlocked) {
                const alpha = plot.hovered ? 0.95 : 0.45 + pulse * 0.25;
                ctx.strokeStyle = plot.hovered
                    ? (plot.building ? '#90e0ef' : '#fde047')
                    : `rgba(229, 184, 92, ${alpha})`;
                ctx.stroke();

                ctx.beginPath();
                ctx.arc(0, 0, plot.radius - 7, 0, Math.PI * 2);
                ctx.lineWidth = 1.2;
                ctx.strokeStyle = 'rgba(255, 248, 235, 0.12)';
                ctx.stroke();
            } else {
                ctx.setLineDash([5, 5]);
                ctx.strokeStyle = 'rgba(168, 153, 132, 0.22)';
                ctx.stroke();
                ctx.setLineDash([]);
            }
            ctx.restore();

            if (!plot.building) {
                ctx.font = '700 10px monospace';
                ctx.textAlign = 'center';
                ctx.fillStyle = '#12111a';
                const label = plot.unlocked ? i18n.t('plotEmpty') : i18n.t('plotLocked');
                ctx.fillText(label, plot.x + 1, plot.y + 5);
                ctx.fillStyle = plot.unlocked ? '#fde047' : 'rgba(255, 248, 235, 0.28)';
                ctx.fillText(label, plot.x, plot.y + 4);
            }
        }
    }

    drawBuilding(ctx, plot, session) {
        const b = plot.building;
        const sprite = this.artBank.getSprite(`bld_${b.type}`, false);
        if (!sprite) return;

        const pop = b.popAnim || 0;
        const scaleX = 1 + Math.sin(pop * Math.PI) * 0.16;
        const scaleY = 1 - Math.sin(pop * Math.PI) * 0.12;

        const drawW = Math.round(sprite.width * scaleX);
        const drawH = Math.round(sprite.height * scaleY);
        const drawX = Math.round(plot.x - drawW * 0.5);
        const drawY = Math.round(plot.y - drawH + 8);

        drawGroundShadow(ctx, plot.x, plot.y, drawW * 0.42);
        ctx.drawImage(sprite, drawX, drawY, drawW, drawH);

        if (b.level >= 2) {
            const pips = Math.min(5, b.level);
            const startX = Math.round(plot.x - (pips * 8) * 0.5);
            for (let i = 0; i < pips; i++) {
                ctx.fillStyle = '#12111a';
                ctx.fillRect(startX + i * 8, plot.y + 3, 6, 5);
                ctx.fillStyle = b.level >= 4 ? '#fde047' : '#cbd5e1';
                ctx.fillRect(startX + i * 8 + 1, plot.y + 4, 4, 3);
            }
        }

        if (b.type === 'citadel') {
            const flicker = Math.round(Math.sin(session.time * 16 + plot.index) * 1.5);
            ctx.fillStyle = '#fb923c';
            ctx.fillRect(plot.x - 5, drawY - 5 + flicker, 10, 6);
            ctx.fillStyle = '#fff8eb';
            ctx.fillRect(plot.x - 2, drawY - 3 + flicker, 4, 4);
        }

        if (b.type === 'barracks' || b.type === 'archery') {
            const wave = Math.round(Math.sin(session.time * 8 + plot.index) * 1.5);
            const mainCol = b.type === 'archery' ? '#166534' : '#1d4ed8';
            const hiCol = b.type === 'archery' ? '#4ade80' : '#38bdf8';
            ctx.fillStyle = '#12111a';
            ctx.fillRect(plot.x - 2, drawY - 14, 3, 16);
            ctx.fillStyle = mainCol;
            ctx.fillRect(plot.x + 1, drawY - 13 + wave, 11, 7);
            ctx.fillStyle = hiCol;
            ctx.fillRect(plot.x + 1, drawY - 13 + wave, 11, 2);
            ctx.fillStyle = '#fde047';
            ctx.fillRect(plot.x + 1, drawY - 7 + wave, 11, 1);
        }

        const isMax = b.level >= session.maxBuildingLevel;
        const badgeText = isMax
            ? `LV.${b.level} (${i18n.t('maxLvl')})`
            : `LV.${b.level} • ${session.getBuildingCost(b.type, b.level + 1)}●`;

        ctx.font = '700 10px monospace';
        ctx.textAlign = 'center';
        const badgeY = drawY - 20;
        const boxW = Math.max(76, badgeText.length * 6 + 12);
        const bx = Math.round(plot.x - boxW * 0.5);
        const by = badgeY - 11;

        ctx.fillStyle = 'rgba(18, 17, 26, 0.9)';
        ctx.fillRect(bx, by, boxW, 15);
        ctx.strokeStyle = isMax ? '#4ade80' : '#ca8a04';
        ctx.lineWidth = 1.2;
        ctx.strokeRect(bx, by, boxW, 15);
        ctx.fillStyle = isMax ? '#4ade80' : '#fde047';
        ctx.fillText(badgeText, plot.x, badgeY);
    }

    pushWallRenderables(ctx, session, renderables) {
        const wall = session.wall;
        const sliceH = 12;

        const topStart = 48;
        const topEnd = wall.gateTopY + 4;
        for (let sy = topStart; sy < topEnd; sy += sliceH) {
            const ey = Math.min(topEnd, sy + sliceH);
            const isFirst = sy === topStart;
            const isLast = ey === topEnd;
            renderables.push({
                y: ey,
                draw: () => this._drawWallSlice(ctx, wall.x, sy, ey, wall, isFirst, isLast)
            });
        }

        const botStart = wall.gateBottomY - 4;
        const botEnd = this.height + 16;
        for (let sy = botStart; sy < botEnd; sy += sliceH) {
            const ey = Math.min(botEnd, sy + sliceH);
            const isFirst = sy === botStart;
            const isLast = ey === botEnd;
            renderables.push({
                y: ey,
                draw: () => this._drawWallSlice(ctx, wall.x, sy, ey, wall, isFirst, isLast)
            });
        }

        renderables.push({
            y: wall.gateTopY - 6,
            draw: () => this._drawGateTower(ctx, wall.x, wall.gateTopY - 14, session.time, true)
        });
        renderables.push({
            y: wall.gateBottomY + 22,
            draw: () => this._drawGateTower(ctx, wall.x, wall.gateBottomY + 14, session.time, false)
        });

        renderables.push({
            y: wall.gateBottomY + 18,
            draw: () => this._drawGateArch(ctx, wall)
        });
    }

    _drawWallSlice(ctx, x, sy, ey, wall, isFirst, isLast) {
        const heightZ = 64;
        const thickness = wall.halfThickness * 2;
        const segH = ey - sy;
        if (segH <= 0) return;

        const flash = wall.hitFlash > 0;
        const hpRatio = wall.hp / wall.maxHp;
        const leftX = x - wall.halfThickness;
        const rightX = x + wall.halfThickness;

        ctx.fillStyle = 'rgba(12, 11, 18, 0.48)';
        ctx.fillRect(rightX, sy + 6, 30, segH);

        ctx.fillStyle = '#12111a';
        ctx.fillRect(leftX - 3, sy, thickness + 6, segH + (isLast ? 2 : 0));
        ctx.fillStyle = '#2c3147';
        ctx.fillRect(leftX - 1, sy, thickness + 2, segH);
        ctx.fillStyle = '#166534';
        ctx.fillRect(leftX - 1, sy, 3, segH);
        ctx.fillStyle = '#22c55e';
        if (Math.floor(sy / 24) % 2 === 0) {
            ctx.fillRect(leftX, sy + 2, 2, Math.min(4, segH));
        }

        ctx.fillStyle = '#12111a';
        ctx.fillRect(leftX - 2, sy - heightZ, 2, segH + heightZ);
        ctx.fillRect(rightX, sy - heightZ, 2, segH + heightZ);
        if (isFirst) ctx.fillRect(leftX - 2, sy - heightZ - 2, thickness + 4, 2);
        if (isLast) ctx.fillRect(leftX - 2, ey, thickness + 4, 2);

        ctx.fillStyle = flash ? '#fff8eb' : '#46506b';
        ctx.fillRect(leftX, sy - heightZ, thickness, segH + heightZ);

        const rowH = 12;
        const firstRow = Math.floor((sy - heightZ) / rowH) * rowH;
        for (let py = firstRow; py < ey; py += rowH) {
            if (py >= sy - heightZ) {
                ctx.fillStyle = '#1a1b2e';
                ctx.fillRect(leftX, py, thickness, 2);

                if (!flash && py + 4 <= ey) {
                    ctx.fillStyle = '#6b7a99';
                    ctx.fillRect(leftX + 2, py + 2, thickness - 4, 2);
                    ctx.fillStyle = '#9aa8c4';
                    ctx.fillRect(leftX + 4, py + 2, Math.max(4, thickness - 12), 1);
                }

                const rowIdx = Math.floor(py / rowH);
                const jointOffset = (Math.abs(rowIdx) % 2) * 18 + 10;
                const jh = Math.min(rowH, ey - py);
                ctx.fillStyle = '#1a1b2e';
                ctx.fillRect(leftX + jointOffset, py, 2, jh);
            }
        }

        const buttressStep = 86;
        const firstB = Math.floor(sy / buttressStep) * buttressStep + 26;
        for (let by = firstB; by < ey; by += buttressStep) {
            if (by >= sy) {
                ctx.fillStyle = '#12111a';
                ctx.fillRect(rightX - 4, by - heightZ + 8, 12, heightZ - 4);
                ctx.fillStyle = flash ? '#fff8eb' : '#64748b';
                ctx.fillRect(rightX - 2, by - heightZ + 10, 8, heightZ - 8);
                ctx.fillStyle = '#a8b5c7';
                ctx.fillRect(rightX - 2, by - heightZ + 10, 8, 5);
            }
        }

        if (wall.thornsRatio > 0) {
            const spikeStep = 22;
            const firstS = Math.floor(sy / spikeStep) * spikeStep + 12;
            for (let syPos = firstS; syPos < ey; syPos += spikeStep) {
                if (syPos >= sy && syPos + 4 <= ey) {
                    ctx.fillStyle = '#12111a';
                    ctx.fillRect(rightX, syPos - 4, 13, 8);
                    ctx.fillStyle = '#cbd5e1';
                    ctx.fillRect(rightX + 2, syPos - 2, 8, 4);
                    ctx.fillStyle = '#fff8eb';
                    ctx.fillRect(rightX + 7, syPos - 1, 5, 2);
                }
            }
        }

        if (hpRatio < 0.75) {
            const crackStep = 48;
            const firstC = Math.floor(sy / crackStep) * crackStep + 18;
            ctx.fillStyle = '#12111a';
            for (let cy = firstC; cy < ey; cy += crackStep) {
                if (cy >= sy) {
                    ctx.fillRect(x + 2, cy - 32, 4, 14);
                    ctx.fillRect(x + 6, cy - 22, 4, 8);
                    if (hpRatio < 0.42) {
                        ctx.fillRect(x - 4, cy - 18, 6, 12);
                        ctx.fillRect(x + 4, cy - 10, 8, 6);
                    }
                }
            }
        }

        ctx.fillStyle = '#12111a';
        ctx.fillRect(leftX - 2, sy - heightZ, 2, segH);
        ctx.fillStyle = '#64748b';
        ctx.fillRect(leftX, sy - heightZ, 6, segH);
        ctx.fillStyle = '#8b98ad';
        ctx.fillRect(leftX + 6, sy - heightZ, thickness - 14, segH);
        ctx.fillStyle = '#12111a';
        ctx.fillRect(rightX - 8, sy - heightZ, 2, segH);

        const merlonStep = 30;
        const firstM = Math.floor(sy / merlonStep) * merlonStep + 6;
        for (let cy = firstM; cy < ey; cy += merlonStep) {
            if (cy >= sy) {
                ctx.fillStyle = '#12111a';
                ctx.fillRect(rightX - 12, cy - heightZ - 8, 14, 20);
                ctx.fillStyle = '#a8b5c7';
                ctx.fillRect(rightX - 10, cy - heightZ - 6, 10, 16);
                ctx.fillStyle = '#e5ecf5';
                ctx.fillRect(rightX - 10, cy - heightZ - 6, 10, 3);
                ctx.fillStyle = '#1b1f29';
                ctx.fillRect(rightX - 6, cy - heightZ - 1, 2, 7);
            }
        }
    }

    _drawGateTower(ctx, x, pillarY, time, isTop) {
        const heightZ = 64;
        const towerW = 54;
        const towerH = heightZ + 26;
        const tx = x - towerW * 0.5;
        const ty = pillarY - towerH + 8;

        ctx.fillStyle = '#12111a';
        ctx.fillRect(tx - 2, ty - 2, towerW + 4, towerH + 4);
        ctx.fillStyle = '#46506b';
        ctx.fillRect(tx, ty, towerW, towerH);
        ctx.fillStyle = '#2c3147';
        ctx.fillRect(tx + towerW - 10, ty, 10, towerH);

        ctx.fillStyle = '#9aa8c4';
        for (let qy = ty + 14; qy < ty + towerH - 8; qy += 14) {
            ctx.fillRect(tx, qy, 6, 7);
            ctx.fillStyle = '#d8e0ef';
            ctx.fillRect(tx, qy, 5, 2);
            ctx.fillStyle = '#6b7a99';
            ctx.fillRect(tx + towerW - 6, qy, 6, 7);
            ctx.fillStyle = '#9aa8c4';
        }

        ctx.fillStyle = '#9aa8c4';
        ctx.fillRect(tx - 3, ty - 6, towerW + 6, 14);
        ctx.fillStyle = '#d8e0ef';
        ctx.fillRect(tx - 3, ty - 6, towerW + 6, 3);
        ctx.fillStyle = '#1a1b2e';
        ctx.fillRect(tx - 3, ty + 6, towerW + 6, 2);
        ctx.fillStyle = '#12111a';
        ctx.fillRect(tx - 3, ty - 8, 10, 6);
        ctx.fillRect(tx + towerW * 0.5 - 5, ty - 8, 10, 6);
        ctx.fillRect(tx + towerW - 7, ty - 8, 10, 6);

        ctx.fillStyle = '#12111a';
        ctx.fillRect(x - 8, ty + 18, 16, 28);
        ctx.fillStyle = '#1e3a8a';
        ctx.fillRect(x - 6, ty + 20, 12, 23);
        ctx.fillStyle = '#2563eb';
        ctx.fillRect(x - 5, ty + 20, 8, 21);
        ctx.fillStyle = '#f59e0b';
        ctx.fillRect(x - 6, ty + 41, 12, 2);
        ctx.fillStyle = '#fef08a';
        ctx.fillRect(x - 2, ty + 24, 4, 12);
        ctx.fillRect(x - 4, ty + 28, 8, 3);

        const flicker = Math.round(Math.sin(time * 15 + (isTop ? 0 : 2)) * 2);
        ctx.fillStyle = '#12111a';
        ctx.fillRect(x - 7, ty - 14, 14, 6);
        ctx.fillStyle = '#fb923c';
        ctx.fillRect(x - 5, ty - 20 + flicker, 10, 7);
        ctx.fillStyle = '#fff8eb';
        ctx.fillRect(x - 3, ty - 18 + flicker, 6, 4);
    }

    drawGateThreshold(ctx, wall) {
        const gateH = wall.gateBottomY - wall.gateTopY;
        const leftX = wall.x - wall.halfThickness;
        const fullW = wall.halfThickness * 2;

        ctx.fillStyle = '#12111a';
        ctx.fillRect(leftX, wall.gateTopY - 2, fullW, gateH + 4);
        ctx.fillStyle = '#383f4e';
        ctx.fillRect(leftX + 2, wall.gateTopY, fullW - 4, gateH);

        ctx.fillStyle = '#262b38';
        for (let py = wall.gateTopY + 12; py < wall.gateBottomY; py += 14) {
            ctx.fillRect(leftX + 2, py, fullW - 4, 2);
            ctx.fillStyle = '#535d73';
            ctx.fillRect(leftX + 4, py + 2, fullW - 8, 2);
            ctx.fillStyle = '#262b38';
        }
    }

    _drawGateArch(ctx, wall) {
        const archHeightZ = 64;
        const lintelW = 48;
        const lintelX = wall.x - lintelW * 0.5;
        const lintelTopY = wall.gateTopY - archHeightZ - 4;
        const lintelBotY = wall.gateBottomY - archHeightZ + 4;
        const lintelH = lintelBotY - lintelTopY;

        ctx.fillStyle = 'rgba(12, 11, 18, 0.45)';
        ctx.fillRect(lintelX + 4, lintelTopY + 14, lintelW - 4, lintelH);

        ctx.fillStyle = '#12111a';
        ctx.fillRect(lintelX - 2, lintelTopY - 2, lintelW + 4, lintelH + 4);
        ctx.fillStyle = '#64748b';
        ctx.fillRect(lintelX, lintelTopY, lintelW, lintelH);

        ctx.fillStyle = '#8b98ad';
        ctx.fillRect(lintelX + 6, lintelTopY + 2, lintelW - 14, lintelH - 4);

        for (let cy = lintelTopY + 8; cy < lintelBotY - 12; cy += 28) {
            ctx.fillStyle = '#12111a';
            ctx.fillRect(lintelX + lintelW - 12, cy - 6, 14, 18);
            ctx.fillStyle = '#a8b5c7';
            ctx.fillRect(lintelX + lintelW - 10, cy - 4, 10, 14);
            ctx.fillStyle = '#e5ecf5';
            ctx.fillRect(lintelX + lintelW - 10, cy - 4, 10, 3);
        }

        const midArchY = (lintelTopY + lintelBotY) * 0.5;
        ctx.fillStyle = '#12111a';
        ctx.fillRect(lintelX + lintelW - 10, midArchY - 9, 12, 18);
        ctx.fillStyle = '#1d4ed8';
        ctx.fillRect(lintelX + lintelW - 8, midArchY - 7, 8, 14);
        ctx.fillStyle = '#fde047';
        ctx.fillRect(lintelX + lintelW - 5, midArchY - 4, 3, 8);
    }
}