import { i18n } from '../i18n/locales.js';

const PERSPECTIVE_Y = 0.65;

const ENVIRONMENT_PROPS = [
    { sprite: 'tree_pine', x: 46, y: 120 },
    { sprite: 'tree_pine', x: 74, y: 660 },
    { sprite: 'tree_pine', x: 42, y: 425 },
    { sprite: 'tree_pine', x: 388, y: 112 },
    { sprite: 'tree_pine', x: 392, y: 668 },
    { sprite: 'lantern', x: 105, y: 342, hasLight: true },
    { sprite: 'lantern', x: 365, y: 342, hasLight: true },
    { sprite: 'ruin_pillar', x: 760, y: 112 },
    { sprite: 'ruin_pillar', x: 1080, y: 118 },
    { sprite: 'ruin_pillar', x: 920, y: 672 }
];

export class Renderer25D {
    constructor(width, height, artBank) {
        this.width = width;
        this.height = height;
        this.artBank = artBank;
        this.shakeTime = 0;
        this.shakeIntensity = 0;
    }

    triggerShake(intensity = 6, duration = 0.14) {
        this.shakeIntensity = intensity;
        this.shakeTime = duration;
    }

    update(dt) {
        if (this.shakeTime > 0) {
            this.shakeTime = Math.max(0, this.shakeTime - dt);
        }
    }

    render(ctx, session) {
        ctx.save();
        ctx.imageSmoothingEnabled = false;

        if (this.shakeTime > 0) {
            const dx = Math.round((Math.random() - 0.5) * 2 * this.shakeIntensity);
            const dy = Math.round((Math.random() - 0.5) * 2 * this.shakeIntensity);
            ctx.translate(dx, dy);
        }

        // 1. Sol pré-calculé en Pixel Art 2x2
        if (!this.artBank.terrainCanvas) {
            this.artBank.bakeTerrain(
                this.width,
                this.height,
                session.wall.x,
                session.wall.gateTopY,
                session.wall.gateBottomY
            );
        }
        ctx.drawImage(this.artBank.terrainCanvas, 0, 0, this.width, this.height);

        // 2. Seuil pavé du passage de porte
        this._drawGateThreshold(ctx, session.wall);

        // 3. Marques de cratères au sol
        for (const scar of session.scars) {
            ctx.save();
            ctx.translate(scar.x, scar.y);
            ctx.scale(1, PERSPECTIVE_Y);
            ctx.fillStyle = `rgba(12, 11, 16, ${scar.alpha})`;
            ctx.beginPath();
            ctx.arc(0, 0, scar.radius, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        }

        // 4. Télégraphes au sol
        for (const tel of session.telegraphs) {
            this._drawTelegraph(ctx, tel);
        }

        // 5. Emplacements de construction
        this._drawBuildingPads(ctx, session);

        // 6. Pièces d'or au sol
        for (const coin of session.coinsOnGround) {
            this._drawCoin(ctx, coin);
        }

        // 7. Tri en profondeur (Y-Sorting)
        const renderables = [];

        this._pushWallRenderables(ctx, session, renderables);

        for (const prop of ENVIRONMENT_PROPS) {
            renderables.push({
                y: prop.y,
                draw: () => this._drawProp(ctx, prop)
            });
        }

        for (const plot of session.plots) {
            if (plot.building) {
                renderables.push({
                    y: plot.y,
                    draw: () => this._drawBuilding(ctx, plot, session)
                });
            }
        }

        renderables.push({
            y: session.king.y,
            draw: () => this._drawKing(ctx, session.king, session.time)
        });

        for (const soldier of session.soldiers) {
            renderables.push({
                y: soldier.y,
                draw: () => this._drawSoldier(ctx, soldier, session.time)
            });
        }

        for (const builder of session.builders) {
            renderables.push({
                y: builder.y,
                draw: () => this._drawBuilder(ctx, builder, session.time)
            });
        }

        for (const enemy of session.enemies) {
            renderables.push({
                y: enemy.y,
                draw: () => this._drawEnemy(ctx, enemy, session.time)
            });
        }

        renderables.sort((a, b) => a.y - b.y);
        for (const item of renderables) {
            item.draw();
        }

        // 8. Flèches, coups d'épée & particules
        this._drawArrows(ctx, session.arrows);
        this._drawSlashEffects(ctx, session.slashes);
        this._drawParticles(ctx, session.particles);

        // 9. Éclairage HD-2D Atmosphérique
        this._drawAtmosphericLighting(ctx, session);

        // 10. Textes flottants & Roue holographique
        this._drawFloatingTexts(ctx, session.floatingTexts);

        for (const plot of session.plots) {
            const buttons = session.getHologramButtons(plot);
            if (buttons.length > 0) {
                this._drawHologramWheel(ctx, buttons);
            }
        }

        // 11. HUD Pixel Forgé
        this._drawHUD(ctx, session);

        ctx.restore();
    }

    _drawProp(ctx, prop) {
        const sprite = this.artBank.getSprite(prop.sprite, false);
        if (!sprite) return;
        this._drawGroundShadow(ctx, prop.x, prop.y, sprite.width * 0.36);
        ctx.drawImage(sprite, Math.round(prop.x - sprite.width * 0.5), Math.round(prop.y - sprite.height + 4));
    }

    _drawBuildingPads(ctx, session) {
        for (const plot of session.plots) {
            ctx.save();
            ctx.translate(plot.x, plot.y);
            ctx.scale(1, PERSPECTIVE_Y);

            ctx.beginPath();
            ctx.arc(0, 0, plot.radius, 0, Math.PI * 2);
            ctx.fillStyle = plot.unlocked ? 'rgba(17, 19, 26, 0.58)' : 'rgba(17, 19, 26, 0.28)';
            ctx.fill();

            ctx.lineWidth = plot.hovered ? 3.5 : 3;
            if (plot.unlocked) {
                ctx.strokeStyle = plot.hovered
                    ? (plot.building ? '#90e0ef' : '#ffd166')
                    : 'rgba(212, 154, 42, 0.55)';
                ctx.stroke();
            } else {
                ctx.setLineDash([6, 6]);
                ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
                ctx.stroke();
                ctx.setLineDash([]);
            }
            ctx.restore();

            if (!plot.building) {
                ctx.font = '700 11px monospace';
                ctx.textAlign = 'center';
                ctx.fillStyle = plot.unlocked ? 'rgba(255, 209, 102, 0.8)' : 'rgba(255, 255, 255, 0.24)';
                ctx.fillText(plot.unlocked ? i18n.t('plotEmpty') : i18n.t('plotLocked'), plot.x, plot.y + 4);
            }
        }
    }

    _drawBuilding(ctx, plot, session) {
        const b = plot.building;
        const sprite = this.artBank.getSprite(`bld_${b.type}`, false);
        if (!sprite) return;

        const pop = b.popAnim || 0;
        const scaleX = 1 + Math.sin(pop * Math.PI) * 0.18;
        const scaleY = 1 - Math.sin(pop * Math.PI) * 0.14;

        const drawW = Math.round(sprite.width * scaleX);
        const drawH = Math.round(sprite.height * scaleY);
        const drawX = Math.round(plot.x - drawW * 0.5);
        const drawY = Math.round(plot.y - drawH + 8);

        this._drawGroundShadow(ctx, plot.x, plot.y, drawW * 0.42);
        ctx.drawImage(sprite, drawX, drawY, drawW, drawH);

        if (b.level >= 2) {
            ctx.fillStyle = b.level >= 4 ? '#ffd166' : '#adb5bd';
            ctx.fillRect(drawX + 8, plot.y + 4, drawW - 16, 4);
        }

        if (b.type === 'citadel') {
            const flicker = Math.sin(session.time * 16 + plot.index) * 2;
            ctx.fillStyle = '#ff9f1c';
            ctx.fillRect(plot.x - 6, drawY - 6 + flicker, 12, 8);
            ctx.fillStyle = '#ffd166';
            ctx.fillRect(plot.x - 3, drawY - 4 + flicker, 6, 5);
        }

        if (b.type === 'barracks' || b.type === 'archery') {
            const wave = Math.round(Math.sin(session.time * 8 + plot.index) * 2);
            ctx.fillStyle = '#11131a';
            ctx.fillRect(plot.x - 2, drawY - 14, 3, 16);
            ctx.fillStyle = b.type === 'archery' ? '#52b788' : '#3a86ff';
            ctx.fillRect(plot.x + 1, drawY - 13 + wave, 12, 7);
        }

        const isMax = b.level >= session.maxBuildingLevel;
        const badgeText = isMax
            ? `x${b.level} (${i18n.t('maxLvl')})`
            : `x${b.level} • ${session.getBuildingCost(b.type, b.level + 1)}●`;

        ctx.font = '700 11px monospace';
        ctx.textAlign = 'center';
        const badgeY = drawY - 22;
        ctx.fillStyle = 'rgba(17, 19, 26, 0.85)';
        ctx.fillRect(plot.x - 42, badgeY - 11, 84, 15);
        ctx.strokeStyle = isMax ? '#52b788' : '#5c677d';
        ctx.lineWidth = 1;
        ctx.strokeRect(plot.x - 42, badgeY - 11, 84, 15);
        ctx.fillStyle = isMax ? '#80ed99' : '#ffd166';
        ctx.fillText(badgeText, plot.x, badgeY);
    }

    _drawHologramWheel(ctx, buttons) {
        for (const btn of buttons) {
            const isManageBtn = btn.action === 'upgrade' || btn.action === 'destroy';
            const active = btn.affordable || btn.isMax;

            ctx.save();
            ctx.beginPath();
            ctx.arc(btn.x, btn.y, btn.radius, 0, Math.PI * 2);
            ctx.fillStyle = active ? 'rgba(17, 19, 26, 0.95)' : 'rgba(17, 19, 26, 0.86)';
            ctx.fill();
            ctx.lineWidth = 2.5;
            ctx.strokeStyle = active ? btn.color : '#495057';
            ctx.stroke();

            if (isManageBtn) {
                ctx.font = '800 13px system-ui, sans-serif';
                ctx.textAlign = 'center';
                ctx.fillStyle = active ? btn.color : '#6c757d';
                ctx.fillText(btn.icon, btn.x, btn.y - 6);

                ctx.font = '800 11px monospace';
                ctx.fillStyle = btn.action === 'destroy'
                    ? '#ffd166'
                    : btn.isMax
                        ? '#80ed99'
                        : active
                            ? '#f1faee'
                            : '#6c757d';
                ctx.fillText(btn.costText, btn.x, btn.y + 11);

                if (btn.label) {
                    ctx.font = '800 9px monospace';
                    const tagW = btn.label.length * 6 + 8;
                    ctx.fillStyle = 'rgba(17, 19, 26, 0.9)';
                    ctx.fillRect(btn.x - tagW * 0.5, btn.y + btn.radius + 3, tagW, 13);
                    ctx.fillStyle = active ? btn.color : '#8d99ae';
                    ctx.fillText(btn.label, btn.x, btn.y + btn.radius + 12);
                }
            } else {
                ctx.font = '700 13px system-ui, sans-serif';
                ctx.textAlign = 'center';
                ctx.fillStyle = active ? '#f1faee' : '#6c757d';
                ctx.fillText(btn.icon, btn.x, btn.y - 2);

                ctx.font = '700 10px monospace';
                ctx.fillStyle = active ? '#ffd166' : '#adb5bd';
                ctx.fillText(btn.costText, btn.x, btn.y + 13);
            }

            ctx.restore();
        }
    }

    _pushWallRenderables(ctx, session, renderables) {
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
        const heightZ = 62;
        const thickness = wall.halfThickness * 2;
        const segH = ey - sy;
        if (segH <= 0) return;

        const flash = wall.hitFlash > 0;
        const hpRatio = wall.hp / wall.maxHp;
        const leftX = x - wall.halfThickness;
        const rightX = x + wall.halfThickness;

        ctx.fillStyle = 'rgba(10, 12, 18, 0.52)';
        ctx.fillRect(rightX, sy + 6, 26, segH);

        ctx.fillStyle = '#1b1f29';
        ctx.fillRect(leftX - 3, sy, thickness + 6, segH + (isLast ? 2 : 0));
        ctx.fillStyle = '#333a48';
        ctx.fillRect(leftX - 1, sy, thickness + 2, segH);

        ctx.fillStyle = '#11131a';
        ctx.fillRect(leftX - 2, sy - heightZ, 2, segH + heightZ);
        ctx.fillRect(rightX, sy - heightZ, 2, segH + heightZ);
        if (isFirst) {
            ctx.fillRect(leftX - 2, sy - heightZ - 2, thickness + 4, 2);
        }
        if (isLast) {
            ctx.fillRect(leftX - 2, ey, thickness + 4, 2);
        }

        ctx.fillStyle = flash ? '#e0e1dd' : '#4a5360';
        ctx.fillRect(leftX, sy - heightZ, thickness, segH + heightZ);

        const rowH = 12;
        const firstRow = Math.floor((sy - heightZ) / rowH) * rowH;
        for (let py = firstRow; py < ey; py += rowH) {
            if (py >= sy - heightZ) {
                ctx.fillStyle = '#252a34';
                ctx.fillRect(leftX, py, thickness, 2);

                if (!flash && py + 4 <= ey) {
                    ctx.fillStyle = '#5c677d';
                    ctx.fillRect(leftX + 2, py + 2, thickness - 4, 2);
                }

                const rowIdx = Math.floor(py / rowH);
                const jointOffset = (Math.abs(rowIdx) % 2) * 18 + 10;
                const jh = Math.min(rowH, ey - py);
                ctx.fillStyle = '#252a34';
                ctx.fillRect(leftX + jointOffset, py, 2, jh);
            }
        }

        const buttressStep = 86;
        const firstB = Math.floor(sy / buttressStep) * buttressStep + 26;
        for (let by = firstB; by < ey; by += buttressStep) {
            if (by >= sy) {
                ctx.fillStyle = '#11131a';
                ctx.fillRect(rightX - 4, by - heightZ + 8, 12, heightZ - 4);
                ctx.fillStyle = flash ? '#f1faee' : '#5c677d';
                ctx.fillRect(rightX - 2, by - heightZ + 10, 8, heightZ - 8);
                ctx.fillStyle = '#8d99ae';
                ctx.fillRect(rightX - 2, by - heightZ + 10, 8, 6);
            }
        }

        if (wall.thornsRatio > 0) {
            const spikeStep = 22;
            const firstS = Math.floor(sy / spikeStep) * spikeStep + 12;
            for (let syPos = firstS; syPos < ey; syPos += spikeStep) {
                if (syPos >= sy && syPos + 4 <= ey) {
                    ctx.fillStyle = '#11131a';
                    ctx.fillRect(rightX, syPos - 4, 12, 8);
                    ctx.fillStyle = '#adb5bd';
                    ctx.fillRect(rightX + 2, syPos - 2, 8, 4);
                    ctx.fillStyle = '#f1faee';
                    ctx.fillRect(rightX + 7, syPos - 1, 4, 2);
                }
            }
        }

        if (hpRatio < 0.75) {
            const crackStep = 48;
            const firstC = Math.floor(sy / crackStep) * crackStep + 18;
            ctx.fillStyle = '#181b22';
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

        ctx.fillStyle = '#11131a';
        ctx.fillRect(leftX - 2, sy - heightZ, 2, segH);
        ctx.fillStyle = '#5c677d';
        ctx.fillRect(leftX, sy - heightZ, 6, segH);
        ctx.fillStyle = '#788594';
        ctx.fillRect(leftX + 6, sy - heightZ, thickness - 14, segH);
        ctx.fillStyle = '#11131a';
        ctx.fillRect(rightX - 8, sy - heightZ, 2, segH);

        const merlonStep = 30;
        const firstM = Math.floor(sy / merlonStep) * merlonStep + 6;
        for (let cy = firstM; cy < ey; cy += merlonStep) {
            if (cy >= sy) {
                ctx.fillStyle = '#11131a';
                ctx.fillRect(rightX - 12, cy - heightZ - 8, 14, 20);
                ctx.fillStyle = '#9aa5b1';
                ctx.fillRect(rightX - 10, cy - heightZ - 6, 10, 16);
                ctx.fillStyle = '#cfd8e3';
                ctx.fillRect(rightX - 10, cy - heightZ - 6, 10, 3);
                ctx.fillStyle = '#1b1f29';
                ctx.fillRect(rightX - 6, cy - heightZ - 1, 2, 7);
            }
        }
    }

    _drawGateTower(ctx, x, pillarY, time, isTop) {
        const heightZ = 62;
        const towerW = 52;
        const towerH = heightZ + 24;
        const tx = x - towerW * 0.5;
        const ty = pillarY - towerH + 8;

        ctx.fillStyle = '#11131a';
        ctx.fillRect(tx - 2, ty - 2, towerW + 4, towerH + 4);
        ctx.fillStyle = '#4a5360';
        ctx.fillRect(tx, ty, towerW, towerH);

        ctx.fillStyle = '#788594';
        for (let qy = ty + 14; qy < ty + towerH - 8; qy += 14) {
            ctx.fillRect(tx, qy, 6, 7);
            ctx.fillRect(tx + towerW - 6, qy, 6, 7);
        }

        ctx.fillStyle = '#8d99ae';
        ctx.fillRect(tx - 3, ty - 6, towerW + 6, 14);
        ctx.fillStyle = '#11131a';
        ctx.fillRect(tx - 3, ty - 8, 10, 6);
        ctx.fillRect(tx + towerW * 0.5 - 5, ty - 8, 10, 6);
        ctx.fillRect(tx + towerW - 7, ty - 8, 10, 6);

        ctx.fillStyle = '#11131a';
        ctx.fillRect(x - 8, ty + 18, 16, 28);
        ctx.fillStyle = '#1d4e89';
        ctx.fillRect(x - 6, ty + 20, 12, 23);
        ctx.fillStyle = '#ffd166';
        ctx.fillRect(x - 2, ty + 24, 4, 12);
        ctx.fillRect(x - 4, ty + 28, 8, 3);

        const flicker = Math.round(Math.sin(time * 15 + (isTop ? 0 : 2)) * 2);
        ctx.fillStyle = '#11131a';
        ctx.fillRect(x - 7, ty - 14, 14, 6);
        ctx.fillStyle = '#ff9f1c';
        ctx.fillRect(x - 5, ty - 20 + flicker, 10, 7);
        ctx.fillStyle = '#ffd166';
        ctx.fillRect(x - 3, ty - 18 + flicker, 6, 5);
    }

    _drawGateThreshold(ctx, wall) {
        const gateH = wall.gateBottomY - wall.gateTopY;
        const leftX = wall.x - wall.halfThickness;
        const fullW = wall.halfThickness * 2;

        ctx.fillStyle = '#1b1f29';
        ctx.fillRect(leftX, wall.gateTopY - 2, fullW, gateH + 4);
        ctx.fillStyle = '#383f4e';
        ctx.fillRect(leftX + 2, wall.gateTopY, fullW - 4, gateH);

        ctx.fillStyle = '#252a34';
        for (let py = wall.gateTopY + 12; py < wall.gateBottomY; py += 14) {
            ctx.fillRect(leftX + 2, py, fullW - 4, 2);
        }
    }

    _drawGateArch(ctx, wall) {
        const archHeightZ = 62;
        const lintelW = 46;
        const lintelX = wall.x - lintelW * 0.5;
        const lintelTopY = wall.gateTopY - archHeightZ - 4;
        const lintelBotY = wall.gateBottomY - archHeightZ + 4;
        const lintelH = lintelBotY - lintelTopY;

        ctx.fillStyle = 'rgba(10, 12, 18, 0.42)';
        ctx.fillRect(lintelX + 4, lintelTopY + 14, lintelW - 4, lintelH);

        ctx.fillStyle = '#11131a';
        ctx.fillRect(lintelX - 2, lintelTopY - 2, lintelW + 4, lintelH + 4);
        ctx.fillStyle = '#5c677d';
        ctx.fillRect(lintelX, lintelTopY, lintelW, lintelH);

        ctx.fillStyle = '#788594';
        ctx.fillRect(lintelX + 6, lintelTopY + 2, lintelW - 14, lintelH - 4);

        for (let cy = lintelTopY + 8; cy < lintelBotY - 12; cy += 28) {
            ctx.fillStyle = '#11131a';
            ctx.fillRect(lintelX + lintelW - 12, cy - 6, 14, 18);
            ctx.fillStyle = '#9aa5b1';
            ctx.fillRect(lintelX + lintelW - 10, cy - 4, 10, 14);
            ctx.fillStyle = '#cfd8e3';
            ctx.fillRect(lintelX + lintelW - 10, cy - 4, 10, 3);
        }

        const midArchY = (lintelTopY + lintelBotY) * 0.5;
        ctx.fillStyle = '#11131a';
        ctx.fillRect(lintelX + lintelW - 10, midArchY - 9, 12, 18);
        ctx.fillStyle = '#1d4e89';
        ctx.fillRect(lintelX + lintelW - 8, midArchY - 7, 8, 14);
        ctx.fillStyle = '#ffd166';
        ctx.fillRect(lintelX + lintelW - 5, midArchY - 4, 3, 8);
    }

    _drawKing(ctx, king, time) {
        for (const ghost of king.dashGhosts) {
            ctx.save();
            ctx.globalAlpha = ghost.alpha * 0.38;
            this._renderMountedKingModel(ctx, ghost.x, ghost.y, king.facingX, time, {
                isMoving: true,
                isDashing: true,
                isFlash: false,
                ghostTint: '#90e0ef',
                swordSwingOffset: 0
            });
            ctx.restore();
        }

        ctx.save();
        ctx.translate(king.x, king.y);
        ctx.scale(1, PERSPECTIVE_Y);
        ctx.beginPath();
        ctx.arc(0, 0, king.attackRange, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(241, 250, 238, 0.08)';
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.restore();

        ctx.save();
        ctx.translate(king.x, king.y + 3);
        ctx.scale(1, PERSPECTIVE_Y);
        ctx.fillStyle = 'rgba(10, 12, 18, 0.48)';
        ctx.beginPath();
        ctx.ellipse(0, 0, 28, 16, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        this._renderMountedKingModel(ctx, king.x, king.y, king.facingX, time, {
            isMoving: king.isMoving,
            isDashing: king.dashTimer > 0,
            isFlash: king.hitFlash > 0,
            ghostTint: null,
            swordSwingOffset: king.swordSwingOffset
        });

        this._drawKingHeadHealth(ctx, king);
    }

    _drawKingHeadHealth(ctx, king) {
        const barW = 40;
        const barH = 5;
        const ratio = Math.max(0, Math.min(1, king.hp / king.maxHp));
        const bx = Math.round(king.x - barW * 0.5);
        const by = Math.round(king.y - 88);

        ctx.fillStyle = '#11131a';
        ctx.fillRect(bx - 1, by - 1, barW + 2, barH + 2);
        ctx.fillStyle = '#1b1f29';
        ctx.fillRect(bx, by, barW, barH);

        ctx.fillStyle = ratio > 0.35 ? '#3a86ff' : '#e63946';
        ctx.fillRect(bx, by, Math.round(barW * ratio), barH);

        const hpLabel = `${Math.ceil(king.hp)}/${Math.ceil(king.maxHp)}`;
        ctx.font = '700 10px monospace';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#11131a';
        ctx.fillText(hpLabel, Math.round(king.x) + 1, by - 3);
        ctx.fillStyle = '#f1faee';
        ctx.fillText(hpLabel, Math.round(king.x), by - 4);
    }

    _renderMountedKingModel(ctx, x, y, facingX, time, state) {
        const P = 2;
        const { isMoving, isDashing, isFlash, ghostTint, swordSwingOffset } = state;

        const tint = (hex) => {
            if (isFlash) return '#ffffff';
            if (ghostTint) return ghostTint;
            return hex;
        };

        const px = (ox, oy, w, h, color) => {
            ctx.fillStyle = tint(color);
            ctx.fillRect(Math.round(ox * P), Math.round(oy * P), Math.round(w * P), Math.round(h * P));
        };

        const gallopPhase = isDashing
            ? 2
            : isMoving
                ? Math.floor(time * 13) % 4
                : -1;

        const bodyBob =
            gallopPhase === 1 || gallopPhase === 3
                ? -1
                : gallopPhase === -1
                    ? Math.round(Math.sin(time * 3.5) * 0.5)
                    : 0;

        const riderBob = bodyBob + (gallopPhase === 2 ? -1 : 0);
        const windWave = Math.round(Math.sin(time * (isMoving || isDashing ? 16 : 5)) * 1.3);

        ctx.save();
        ctx.translate(Math.round(x), Math.round(y + 3));
        if (facingX < -0.15) ctx.scale(-1, 1);
        if (isDashing) ctx.rotate(-0.07);

        // A. Cape royale
        const capeReach = isDashing ? -23 : isMoving ? -20 : -15;
        const capeFlutter = windWave;
        px(capeReach - 1, -26 + riderBob + capeFlutter, Math.abs(capeReach) - 3, 13, '#11131a');
        px(capeReach + 2, -29 + riderBob, Math.abs(capeReach) - 6, 12, '#11131a');
        px(capeReach, -25 + riderBob + capeFlutter, Math.abs(capeReach) - 4, 11, '#9b2226');
        px(capeReach + 3, -28 + riderBob, Math.abs(capeReach) - 7, 10, '#c1121f');
        px(capeReach + 4, -27 + riderBob, Math.abs(capeReach) - 9, 4, '#e63946');
        px(capeReach, -15 + riderBob + capeFlutter, Math.abs(capeReach) - 5, 1.5, '#ffd166');

        // B. Queue argentée
        const tailReach = isDashing ? -22 : isMoving ? -19 : -16;
        px(tailReach - 1, -18 + bodyBob, 5, 11 + windWave, '#11131a');
        px(tailReach, -17 + bodyBob, 4, 9 + windWave, '#adb5bd');
        px(tailReach + 1, -17 + bodyBob, 3, 7 + windWave, '#f1faee');

        // C. Jambes arrière-plan du destrier
        let backFarX = -10;
        let backFarY = -2;
        let frontFarX = 8;
        let frontFarY = -2;

        if (gallopPhase === 0) {
            backFarX = -6;
            backFarY = -3;
            frontFarX = 11;
            frontFarY = -4;
        } else if (gallopPhase === 1) {
            backFarX = -12;
            backFarY = -4;
            frontFarX = 6;
            frontFarY = -2;
        } else if (gallopPhase === 2) {
            backFarX = -15;
            backFarY = -5;
            frontFarX = 13;
            frontFarY = -5;
        } else if (gallopPhase === 3) {
            backFarX = -8;
            backFarY = -2;
            frontFarX = 4;
            frontFarY = -3;
        }

        px(backFarX - 1, -10 + bodyBob, 4, 8, '#11131a');
        px(backFarX, -9 + bodyBob, 3, 7, '#8d99ae');
        px(backFarX - 0.5, backFarY, 3.5, 2, '#1b1f29');

        px(frontFarX - 1, -10 + bodyBob, 4, 8, '#11131a');
        px(frontFarX, -9 + bodyBob, 3, 7, '#8d99ae');
        px(frontFarX - 0.5, frontFarY, 3.5, 2, '#1b1f29');

        // D. Corps, poitrail, encolure et tête du destrier
        px(-14, -20 + bodyBob, 27, 11, '#11131a');
        px(-13, -19 + bodyBob, 25, 9, '#e0e1dd');
        px(-12, -19 + bodyBob, 23, 4, '#ffffff');
        px(-12, -12 + bodyBob, 23, 2, '#adb5bd');

        px(7, -21 + bodyBob, 8, 12, '#11131a');
        px(8, -20 + bodyBob, 6, 10, '#f1faee');
        px(11, -19 + bodyBob, 3, 8, '#ffffff');

        px(8, -30 + bodyBob, 8, 12, '#11131a');
        px(9, -29 + bodyBob, 6, 11, '#e0e1dd');
        px(11, -29 + bodyBob, 4, 10, '#ffffff');

        px(6, -31 + bodyBob, 4, 11, '#11131a');
        px(6.5, -30 + bodyBob, 3, 10, '#caf0f8');
        px(7.5, -30 + bodyBob, 2, 9, '#ffffff');

        px(10, -32 + bodyBob, 10, 8, '#11131a');
        px(11, -31 + bodyBob, 8, 6, '#f1faee');
        px(13, -31 + bodyBob, 6, 3, '#ffffff');
        px(17, -27 + bodyBob, 3, 3, '#adb5bd');
        px(18, -26 + bodyBob, 1.5, 1.5, '#1b1f29');
        px(11, -35 + bodyBob, 2.5, 4, '#11131a');
        px(11.5, -34 + bodyBob, 1.5, 3, '#f1faee');
        px(14, -29.5 + bodyBob, 2, 2, '#11131a');
        px(14.5, -29.5 + bodyBob, 1, 1, '#f1faee');
        px(12, -26 + bodyBob, 6, 1.5, '#ffd166');
        px(15, -31 + bodyBob, 1.5, 5, '#ffd166');

        // E. Barde & caparaçon
        px(10, -20 + bodyBob, 6, 8, '#11131a');
        px(11, -19 + bodyBob, 4, 6, '#788594');
        px(12, -19 + bodyBob, 3, 3, '#cfd8e3');
        px(11, -20 + bodyBob, 4, 1.5, '#ffd166');
        px(12.5, -17 + bodyBob, 2, 2, '#00b4d8');

        px(-12, -18 + bodyBob, 18, 9, '#11131a');
        px(-11, -17 + bodyBob, 16, 7, '#1d4e89');
        px(-10, -17 + bodyBob, 14, 3, '#277da1');
        px(-11, -11 + bodyBob, 16, 1.5, '#ffd166');
        px(-11, -17 + bodyBob, 1.5, 7, '#ffd166');
        px(3.5, -17 + bodyBob, 1.5, 7, '#ffd166');
        px(-5, -15 + bodyBob, 4, 2.5, '#ffd166');
        px(-5, -16 + bodyBob, 1, 1, '#ffd166');
        px(-3.5, -16 + bodyBob, 1, 1, '#ffd166');
        px(-2, -16 + bodyBob, 1, 1, '#ffd166');

        px(-6, -21 + bodyBob, 9, 4, '#11131a');
        px(-5, -20 + bodyBob, 7, 2.5, '#d49a2a');
        px(-5, -21 + bodyBob, 2.5, 2, '#ffd166');
        px(1, -20.5 + bodyBob, 2, 1.5, '#ffd166');

        // F. Jambes premier plan du destrier
        let backNearX = -12;
        let backNearY = -2;
        let frontNearX = 6;
        let frontNearY = -2;

        if (gallopPhase === 0) {
            backNearX = -14;
            backNearY = -4;
            frontNearX = 5;
            frontNearY = -2;
        } else if (gallopPhase === 1) {
            backNearX = -8;
            backNearY = -2;
            frontNearX = 11;
            frontNearY = -4;
        } else if (gallopPhase === 2) {
            backNearX = -16;
            backNearY = -5;
            frontNearX = 14;
            frontNearY = -6;
        } else if (gallopPhase === 3) {
            backNearX = -6;
            backNearY = -3;
            frontNearX = 9;
            frontNearY = -3;
        }

        px(backNearX - 1, -10 + bodyBob, 4.5, 9, '#11131a');
        px(backNearX, -9 + bodyBob, 3.5, 7, '#f1faee');
        px(backNearX + 1.5, -9 + bodyBob, 2, 7, '#ffffff');
        px(backNearX, -5 + bodyBob, 3.5, 2, '#8d99ae');
        px(backNearX - 0.5, backNearY, 4, 2, '#1b1f29');

        px(frontNearX - 1, -10 + bodyBob, 4.5, 9, '#11131a');
        px(frontNearX, -9 + bodyBob, 3.5, 7, '#f1faee');
        px(frontNearX + 1.5, -9 + bodyBob, 2, 7, '#ffffff');
        px(frontNearX, -5 + bodyBob, 3.5, 2, '#8d99ae');
        px(frontNearX - 0.5, frontNearY, 4, 2, '#1b1f29');

        // G. Le Roi en armure royale
        px(-2, -19 + riderBob, 5, 9, '#11131a');
        px(-1, -18 + riderBob, 3.5, 7, '#8d99ae');
        px(0, -18 + riderBob, 2, 6, '#cfd8e3');
        px(-1.5, -12 + riderBob, 4.5, 2, '#ffd166');

        px(-6, -29 + riderBob, 10, 11, '#11131a');
        px(-5, -28 + riderBob, 8, 9, '#788594');
        px(-3, -28 + riderBob, 6, 8, '#cfd8e3');
        px(-1, -27 + riderBob, 3, 6, '#f1faee');
        px(-5, -21 + riderBob, 8, 2, '#ffd166');
        px(-2, -26 + riderBob, 3, 3, '#ffd166');
        px(-1.5, -25.5 + riderBob, 2, 2, '#1d4e89');

        px(-5, -29 + riderBob, 6, 5, '#11131a');
        px(-4, -28 + riderBob, 4.5, 3.5, '#e0e1dd');
        px(-4, -28 + riderBob, 4.5, 1.5, '#ffd166');

        px(-5, -35 + riderBob, 8, 7, '#11131a');
        px(-5, -34 + riderBob, 2.5, 5, '#7f4f24');
        px(-2.5, -34 + riderBob, 4.5, 5, '#f4a261');
        px(-1, -34 + riderBob, 3, 3, '#f8ad7a');
        px(0.5, -32.5 + riderBob, 1.5, 1.5, '#11131a');
        px(-2, -30.5 + riderBob, 4.5, 2, '#5c4033');

        px(-5, -38 + riderBob, 8, 4, '#11131a');
        px(-4, -36.5 + riderBob, 6, 2, '#ffd166');
        px(-4, -38 + riderBob, 1.5, 2, '#ffd166');
        px(-1.75, -38.5 + riderBob, 1.5, 2.5, '#fff3b0');
        px(0.5, -38 + riderBob, 1.5, 2, '#ffd166');
        px(-1.5, -36 + riderBob, 1.2, 1.2, '#e63946');
        px(-3.5, -36 + riderBob, 1, 1, '#00b4d8');
        px(0.8, -36 + riderBob, 1, 1, '#00b4d8');

        // H. Épée royale
        const handX = 1 * P;
        const handY = (-23 + riderBob) * P;
        const baseSwordAngle = isDashing ? 0.15 : -0.58;
        const swingAngle = baseSwordAngle + (facingX < -0.15 ? -swordSwingOffset : swordSwingOffset);

        ctx.save();
        ctx.translate(handX, handY);
        ctx.rotate(swingAngle);

        ctx.fillStyle = tint('#11131a');
        ctx.fillRect(-5, -4, 9, 8);
        ctx.fillStyle = tint('#cfd8e3');
        ctx.fillRect(-4, -3, 7, 6);

        ctx.fillStyle = tint('#ffd166');
        ctx.fillRect(-9, -3, 4, 6);

        ctx.fillStyle = tint('#11131a');
        ctx.fillRect(2, -10, 6, 20);
        ctx.fillStyle = tint('#ffd166');
        ctx.fillRect(3, -9, 4, 18);
        ctx.fillStyle = tint('#fff3b0');
        ctx.fillRect(4, -8, 2, 16);

        ctx.fillStyle = tint('#11131a');
        ctx.fillRect(8, -4, 34, 8);
        ctx.fillStyle = tint('#e0fbfc');
        ctx.fillRect(8, -3, 32, 6);
        ctx.fillStyle = tint('#ffffff');
        ctx.fillRect(8, -3, 30, 3);
        ctx.fillStyle = tint('#90e0ef');
        ctx.fillRect(10, -1, 22, 2);
        ctx.fillStyle = tint('#ffffff');
        ctx.fillRect(40, -2, 3, 4);

        ctx.restore();
        ctx.restore();
    }

    _drawSoldier(ctx, soldier, time) {
        const type = soldier.unitType || 'swordsman';
        const frameNum = Math.floor(time * 8 + soldier.x * 0.05) % 2 === 1 ? '1' : '0';
        const sprite = this.artBank.getSprite(`${type}_${frameNum}`, soldier.hitFlash > 0);

        const shadowR = type === 'cavalry' ? 18 : type === 'tank' ? 16 : 13;
        this._drawGroundShadow(ctx, soldier.x, soldier.y, shadowR);

        if (sprite) {
            ctx.save();
            ctx.translate(Math.round(soldier.x), Math.round(soldier.y + 4));
            if (soldier.facingX < 0) ctx.scale(-1, 1);
            ctx.drawImage(sprite, Math.round(-sprite.width * 0.5), -sprite.height);
            ctx.restore();
        }

        // Arme distinctive selon la spécialité
        const handX = Math.round(soldier.x + soldier.facingX * 12);
        const handY = Math.round(soldier.y - 16);

        ctx.save();
        ctx.translate(handX, handY);
        if (soldier.facingX < 0) ctx.scale(-1, 1);

        if (type === 'archer') {
            // Arc en bois courbé
            ctx.strokeStyle = '#d49a2a';
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.arc(2, -2, 10, -1.1, 1.1);
            ctx.stroke();
            ctx.strokeStyle = '#f1faee';
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(6, -10);
            ctx.lineTo(6, 6);
            ctx.stroke();
        } else if (type === 'cavalry') {
            // Lance de charge
            const thrust = soldier.swingTimer > 0 ? 8 : 0;
            ctx.fillStyle = '#11131a';
            ctx.fillRect(-6 + thrust, -5, 32, 5);
            ctx.fillStyle = '#ffd166';
            ctx.fillRect(-5 + thrust, -4, 24, 3);
            ctx.fillStyle = '#e0fbfc';
            ctx.fillRect(19 + thrust, -5, 7, 5);
        } else if (type === 'tank') {
            // Marteau de guerre lourd
            const swingAngle = soldier.swingTimer > 0 ? 1.1 : -0.45;
            ctx.rotate(swingAngle);
            ctx.fillStyle = '#58372e';
            ctx.fillRect(0, -2, 18, 4);
            ctx.fillStyle = '#11131a';
            ctx.fillRect(14, -7, 8, 14);
            ctx.fillStyle = '#adb5bd';
            ctx.fillRect(15, -6, 6, 12);
        } else {
            // Épée du fantassin
            const swingAngle = soldier.swingTimer > 0 ? 0.95 : -0.35;
            ctx.rotate(swingAngle);
            ctx.fillStyle = '#11131a';
            ctx.fillRect(0, -3, 20, 6);
            ctx.fillStyle = '#e0fbfc';
            ctx.fillRect(1, -2, 18, 3);
        }
        ctx.restore();

        if (soldier.hp < soldier.maxHp) {
            const barW = type === 'tank' ? 30 : 24;
            const ratio = Math.max(0, soldier.hp / soldier.maxHp);
            const bx = Math.round(soldier.x - barW * 0.5);
            const by = Math.round(soldier.y - 44);
            ctx.fillStyle = '#11131a';
            ctx.fillRect(bx - 1, by - 1, barW + 2, 5);
            ctx.fillStyle = type === 'tank' ? '#e07a5f' : type === 'cavalry' ? '#ffd166' : '#4ea8de';
            ctx.fillRect(bx, by, Math.round(barW * ratio), 3);
        }
    }

    _drawBuilder(ctx, builder, time) {
        const frameNum = Math.floor(time * 8 + builder.x * 0.05) % 2 === 1 ? '1' : '0';
        const sprite = this.artBank.getSprite(`builder_${frameNum}`, false);

        this._drawGroundShadow(ctx, builder.x, builder.y, 11);
        if (sprite) {
            ctx.save();
            ctx.translate(Math.round(builder.x), Math.round(builder.y + 4));
            if (builder.facingX < 0) ctx.scale(-1, 1);
            ctx.drawImage(sprite, Math.round(-sprite.width * 0.5), -sprite.height);
            ctx.restore();
        }

        // Marteau de réparation
        const swingAngle = builder.swingTimer > 0 ? 1.05 : -0.4;
        const handX = Math.round(builder.x + builder.facingX * 10);
        const handY = Math.round(builder.y - 14);

        ctx.save();
        ctx.translate(handX, handY);
        if (builder.facingX < 0) ctx.scale(-1, 1);
        ctx.rotate(swingAngle);
        ctx.fillStyle = '#58372e';
        ctx.fillRect(0, -1.5, 13, 3);
        ctx.fillStyle = '#adb5bd';
        ctx.fillRect(10, -4.5, 5, 9);
        ctx.restore();
    }

    _drawEnemy(ctx, enemy, time) {
        const animSpeed = enemy.type === 'boss' ? 4 : 9;
        const suffix = Math.floor(time * animSpeed + enemy.x * 0.03) % 2 === 1 ? '1' : '0';
        const sprite = this.artBank.getSprite(`${enemy.type}_${suffix}`, enemy.hitFlash > 0);

        this._drawGroundShadow(ctx, enemy.x, enemy.y, enemy.radius * 0.85);

        if (sprite) {
            ctx.drawImage(sprite, Math.round(enemy.x - sprite.width * 0.5), Math.round(enemy.y - sprite.height + 4));
        }

        if (enemy.hp < enemy.maxHp && enemy.type !== 'boss') {
            const barW = 30;
            const ratio = Math.max(0, enemy.hp / enemy.maxHp);
            const bx = Math.round(enemy.x - barW * 0.5);
            const by = Math.round(enemy.y - (sprite ? sprite.height : enemy.height) - 8);
            ctx.fillStyle = '#11131a';
            ctx.fillRect(bx - 1, by - 1, barW + 2, 6);
            ctx.fillStyle = '#ff9f1c';
            ctx.fillRect(bx, by, Math.round(barW * ratio), 4);
        }
    }

    _drawGroundShadow(ctx, x, y, radius) {
        ctx.save();
        ctx.translate(x, y + 2);
        ctx.scale(1, PERSPECTIVE_Y);
        ctx.fillStyle = 'rgba(10, 12, 18, 0.45)';
        ctx.beginPath();
        ctx.arc(0, 0, radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }

    _drawTelegraph(ctx, tel) {
        const ratio = Math.min(1, tel.elapsed / tel.duration);
        ctx.save();
        ctx.translate(tel.x, tel.y);
        ctx.scale(1, PERSPECTIVE_Y);

        ctx.beginPath();
        ctx.arc(0, 0, tel.radius, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255, 159, 28, 0.16)';
        ctx.fill();
        ctx.lineWidth = 2.5;
        ctx.strokeStyle = 'rgba(255, 159, 28, 0.85)';
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(0, 0, tel.radius * ratio, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255, 159, 28, 0.34)';
        ctx.fill();
        ctx.restore();
    }

    _drawArrows(ctx, arrows) {
        for (const a of arrows) {
            ctx.fillStyle = a.isFire ? '#ffd166' : '#f1faee';
            ctx.fillRect(Math.round(a.x - 8), Math.round(a.y - 2), 12, 3);
            if (a.isFire) {
                ctx.fillStyle = '#ff9f1c';
                ctx.fillRect(Math.round(a.x - 12), Math.round(a.y - 3), 5, 5);
            }
        }
    }

    _drawCoin(ctx, coin) {
        this._drawGroundShadow(ctx, coin.x, coin.y, 6);

        const cy = Math.round(coin.y - (coin.z || 0) - 4);
        const cx = Math.round(coin.x);
        ctx.fillStyle = '#11131a';
        ctx.fillRect(cx - 5, cy - 5, 10, 10);
        ctx.fillStyle = '#ffd166';
        ctx.fillRect(cx - 4, cy - 4, 8, 8);
        ctx.fillStyle = '#fff3b0';
        ctx.fillRect(cx - 3, cy - 3, 3, 3);
    }

    _drawSlashEffects(ctx, slashes) {
        for (const s of slashes) {
            ctx.save();
            ctx.translate(s.x, s.y - 24);
            ctx.scale(1, PERSPECTIVE_Y);
            ctx.rotate(s.angle);
            ctx.beginPath();
            ctx.arc(0, 0, s.radius, -0.85, 0.85);
            ctx.strokeStyle = `rgba(202, 240, 248, ${s.alpha})`;
            ctx.lineWidth = 10 * s.alpha;
            ctx.stroke();
            ctx.restore();
        }
    }

    _drawParticles(ctx, particles) {
        for (const p of particles) {
            ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
            ctx.fillStyle = p.color;
            ctx.fillRect(Math.round(p.x - p.size * 0.5), Math.round(p.y - (p.z || 0)), p.size, p.size);
        }
        ctx.globalAlpha = 1;
    }

    _drawAtmosphericLighting(ctx, session) {
        const progress = Math.min(1, session.time / session.levelDuration);
        const isBossPhase = session.bossSpawned;

        if (isBossPhase) {
            ctx.fillStyle = 'rgba(13, 18, 42, 0.34)';
            ctx.fillRect(0, 0, this.width, this.height);
        } else if (progress > 0.55) {
            const duskFactor = (progress - 0.55) / 0.45;
            ctx.fillStyle = `rgba(65, 24, 48, ${duskFactor * 0.24})`;
            ctx.fillRect(0, 0, this.width, this.height);
        } else {
            ctx.fillStyle = 'rgba(255, 209, 102, 0.04)';
            ctx.fillRect(0, 0, this.width, this.height);
        }

        const glowStrength = isBossPhase ? 0.34 : 0.14 + progress * 0.14;
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';

        this._drawLightHalo(ctx, session.wall.x, session.wall.gateTopY - 82, 82, `rgba(255, 159, 28, ${glowStrength * 1.25})`);
        this._drawLightHalo(ctx, session.wall.x, session.wall.gateBottomY - 58, 82, `rgba(255, 159, 28, ${glowStrength * 1.25})`);

        for (const prop of ENVIRONMENT_PROPS) {
            if (prop.hasLight) {
                this._drawLightHalo(ctx, prop.x, prop.y - 24, 65, `rgba(255, 159, 28, ${glowStrength})`);
            }
        }

        for (const plot of session.plots) {
            if (plot.building && plot.building.type === 'citadel') {
                this._drawLightHalo(ctx, plot.x, plot.y - 54, 70, `rgba(255, 159, 28, ${glowStrength * 1.15})`);
            }
        }

        ctx.restore();
    }

    _drawLightHalo(ctx, x, y, radius, color) {
        const grad = ctx.createRadialGradient(x, y, 4, x, y, radius);
        grad.addColorStop(0, color);
        grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(x, y, radius, 0, Math.PI * 2);
        ctx.fill();
    }

    _drawFloatingTexts(ctx, texts) {
        ctx.font = '800 13px monospace';
        ctx.textAlign = 'center';
        for (const ft of texts) {
            ctx.globalAlpha = Math.max(0, ft.life / ft.maxLife);
            ctx.fillStyle = '#11131a';
            ctx.fillText(ft.text, Math.round(ft.x) + 1, Math.round(ft.y) + 1);
            ctx.fillStyle = ft.color;
            ctx.fillText(ft.text, Math.round(ft.x), Math.round(ft.y));
        }
        ctx.globalAlpha = 1;
    }

    _drawHUD(ctx, session) {
        ctx.fillStyle = '#11131a';
        ctx.fillRect(0, 0, this.width, 54);
        ctx.fillStyle = '#2b313e';
        ctx.fillRect(0, 52, this.width, 2);

        ctx.font = '700 15px monospace';
        ctx.textBaseline = 'middle';

        ctx.textAlign = 'left';
        ctx.fillStyle = '#f1faee';
        ctx.fillText(`${i18n.t('level')} ${session.level}`, 20, 27);

        ctx.fillStyle = '#ffd166';
        ctx.fillText(`● ${session.coins}`, 125, 27);

        // Barre générale de spawn des unités (à la place de la barre King)
        const spawnRatio = session.unitSpawnTimer / session.unitSpawnInterval;
        const spawnSecs = Math.max(0, session.unitSpawnInterval - session.unitSpawnTimer).toFixed(1);
        this._drawForgedBar(
            ctx,
            210,
            15,
            155,
            24,
            spawnRatio,
            '#52b788',
            `${i18n.t('spawnBar')} ${spawnSecs}s`
        );

        this._drawForgedBar(ctx, 380, 15, 155, 24, session.wall.hp / session.wall.maxHp, '#788594', i18n.t('wall'));

        if (session.bossRef && session.bossRef.hp > 0) {
            this._drawForgedBar(
                ctx,
                560,
                14,
                360,
                26,
                session.bossRef.hp / session.bossRef.maxHp,
                '#9d4edd',
                `${i18n.t('boss')} (${Math.ceil(session.bossRef.hp)})`
            );
        } else {
            const remaining = Math.max(0, session.levelDuration - session.time);
            const timeRatio = 1 - remaining / session.levelDuration;
            const secs = Math.ceil(remaining);
            const timeLabel = `00:${secs < 10 ? '0' : ''}${secs}  →  ${i18n.t('boss')}`;
            this._drawForgedBar(ctx, 560, 15, 360, 24, timeRatio, '#e36414', timeLabel);
        }

        const dashReady = session.king.dashCooldownTimer <= 0;
        const dashRatio = dashReady ? 1 : 1 - session.king.dashCooldownTimer / session.king.dashCooldown;
        this._drawForgedBar(
            ctx,
            this.width - 230,
            15,
            210,
            24,
            dashRatio,
            dashReady ? '#0096c7' : '#333a48',
            dashReady ? i18n.t('dashReady') : i18n.t('dashCooldown')
        );

        if (session.bossBannerTimer > 0) {
            ctx.font = '900 32px monospace';
            ctx.textAlign = 'center';
            ctx.fillStyle = '#11131a';
            ctx.fillText(i18n.t('bossIncoming'), this.width * 0.5 + 2, 117);
            ctx.fillStyle = '#ffd166';
            ctx.fillText(i18n.t('bossIncoming'), this.width * 0.5, 115);
        }

        ctx.font = '600 12px monospace';
        ctx.textAlign = 'center';
        ctx.fillStyle = 'rgba(241, 250, 238, 0.6)';
        const hintKey = session.isTouchDevice ? 'controlsMobile' : 'controlsDesktop';
        ctx.fillText(i18n.t(hintKey), this.width * 0.5, this.height - 14);
    }

    _drawForgedBar(ctx, x, y, w, h, ratio, color, label) {
        const clamped = Math.max(0, Math.min(1, ratio));
        ctx.fillStyle = '#1b1f29';
        ctx.fillRect(x, y, w, h);

        ctx.fillStyle = color;
        ctx.fillRect(x + 2, y + 2, Math.round((w - 4) * clamped), h - 4);

        ctx.strokeStyle = '#5c677d';
        ctx.lineWidth = 2;
        ctx.strokeRect(x, y, w, h);

        ctx.font = '700 11px monospace';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#11131a';
        ctx.fillText(label, x + w * 0.5 + 1, y + h * 0.5 + 2);
        ctx.fillStyle = '#f1faee';
        ctx.fillText(label, x + w * 0.5, y + h * 0.5 + 1);
    }
}