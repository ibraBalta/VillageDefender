import {i18n} from '../i18n/locales.js';

const PERSPECTIVE_Y = 0.65;

const ENVIRONMENT_PROPS = [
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

export class Renderer25D {
    constructor(width, height, artBank) {
        this.width = width;
        this.height = height;
        this.artBank = artBank;
        this.shakeTime = 0;
        this.shakeIntensity = 0;
        this._motionCache = new WeakMap();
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

    _getWalkFrame(entity, time, speed = 10, phaseOffset = 0) {
        let state = this._motionCache.get(entity);
        if (!state) {
            state = { x: entity.x, y: entity.y, dist: phaseOffset, maxSwing: 0, prevSwing: 0, isMoving: false };
            this._motionCache.set(entity, state);
            return 0;
        }
        const dx = entity.x - state.x;
        const dy = entity.y - state.y;
        const moved = Math.hypot(dx, dy);
        state.x = entity.x;
        state.y = entity.y;

        if (moved > 0.08) {
            state.isMoving = true;
            state.dist += moved * 0.08 * (speed / 10);
            return Math.floor(state.dist) % 4;
        }
        state.isMoving = false;
        return 0;
    }

    _getAttackProgress(entity) {
        let state = this._motionCache.get(entity);
        if (!state) {
            state = { x: entity.x, y: entity.y, dist: 0, maxSwing: 0, prevSwing: 0, isMoving: false };
            this._motionCache.set(entity, state);
        }
        if (!entity.swingTimer || entity.swingTimer <= 0) {
            state.maxSwing = 0;
            state.prevSwing = 0;
            return 0;
        }
        if (entity.swingTimer > state.prevSwing + 0.02 || state.maxSwing <= 0) {
            state.maxSwing = entity.swingTimer;
        }
        state.prevSwing = entity.swingTimer;
        return Math.max(0, Math.min(1, 1 - entity.swingTimer / state.maxSwing));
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
            ctx.fillStyle = `rgba(45, 40, 58, ${scar.alpha * 0.6})`;
            ctx.beginPath();
            ctx.arc(0, 0, scar.radius + 3, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = `rgba(14, 13, 20, ${scar.alpha})`;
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

        // 6. Pièces d'or animées au sol
        for (const coin of session.coinsOnGround) {
            this._drawCoin(ctx, coin, session.time);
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

        // 9. Éclairage HD-2D Atmosphérique & Particules ambiantes
        this._drawAmbientMotes(ctx, session);
        this._drawAtmosphericLighting(ctx, session);

        if (this.artBank.vignetteCanvas) {
            ctx.drawImage(this.artBank.vignetteCanvas, 0, 0);
        }

        // 10. Compteur de préparation sur le terrain (à droite du mur)
        this._drawPrepOverlay(ctx, session);

        // 11. Textes flottants & Roue holographique
        this._drawFloatingTexts(ctx, session.floatingTexts);

        for (const plot of session.plots) {
            const buttons = session.getHologramButtons(plot);
            if (buttons.length > 0) {
                this._drawHologramWheel(ctx, buttons);
            }
        }

        // 12. HUD Moderne Forgé
        this._drawHUD(ctx, session);

        ctx.restore();
    }

    _drawPrepOverlay(ctx, session) {
        const prepDuration = session.prepDuration || 0;
        if (prepDuration <= 0 || session.time >= prepDuration) return;

        const fieldLeft = session.wall.x + session.wall.halfThickness;
        const centerX = Math.round((fieldLeft + this.width) * 0.5);
        const centerY = Math.round(this.height * 0.5 + 12);

        const remaining = Math.max(0, prepDuration - session.time);
        const secs = Math.ceil(remaining);
        const isUrgent = secs <= 3;
        const pulse = 0.5 + 0.5 * Math.sin(session.time * (isUrgent ? 14 : 5));
        const ratio = Math.max(0, Math.min(1, remaining / prepDuration));

        const rawTitle = i18n.t('prepCountdownTitle');
        const titleText = rawTitle && rawTitle !== 'prepCountdownTitle'
            ? rawTitle
            : 'PREPARE YOUR DEFENSES';

        const boxW = 340;
        const boxH = 96;
        const bx = Math.round(centerX - boxW * 0.5);
        const by = Math.round(centerY - boxH * 0.5);

        ctx.save();

        // Ombre portée
        ctx.fillStyle = 'rgba(10, 11, 18, 0.55)';
        ctx.fillRect(bx + 4, by + 5, boxW, boxH);

        // Panneau forgé semi-transparent
        ctx.fillStyle = 'rgba(18, 17, 26, 0.84)';
        ctx.fillRect(bx, by, boxW, boxH);

        ctx.strokeStyle = isUrgent ? '#fb923c' : '#ca8a04';
        ctx.lineWidth = 2;
        ctx.strokeRect(bx, by, boxW, boxH);

        ctx.strokeStyle = 'rgba(255, 248, 235, 0.14)';
        ctx.lineWidth = 1;
        ctx.strokeRect(bx + 3, by + 3, boxW - 6, boxH - 6);

        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';

        // Titre supérieur
        ctx.font = '800 13px monospace';
        ctx.fillStyle = '#12111a';
        ctx.fillText(titleText, centerX + 1, by + 22);
        ctx.fillStyle = '#fde047';
        ctx.fillText(titleText, centerX, by + 21);

        // Grand chronomètre central
        const timerStr = `00:${secs < 10 ? '0' : ''}${secs}`;
        ctx.font = '900 34px monospace';
        ctx.fillStyle = '#12111a';
        ctx.fillText(timerStr, centerX + 2, by + 55);
        ctx.fillStyle = isUrgent
            ? (pulse > 0.5 ? '#f43f5e' : '#fb923c')
            : '#fff8eb';
        ctx.fillText(timerStr, centerX, by + 53);

        // Barre de décompte
        const barW = boxW - 44;
        const barH = 6;
        const barX = Math.round(centerX - barW * 0.5);
        const barY = by + 77;
        ctx.fillStyle = '#12111a';
        ctx.fillRect(barX, barY, barW, barH);
        ctx.fillStyle = isUrgent ? '#f43f5e' : '#ca8a04';
        ctx.fillRect(barX + 1, barY + 1, Math.round((barW - 2) * ratio), barH - 2);
        ctx.fillStyle = isUrgent ? '#fb923c' : '#fde047';
        ctx.fillRect(barX + 1, barY + 1, Math.round((barW - 2) * ratio), 2);

        ctx.restore();
    }

    _drawProp(ctx, prop) {
        const sprite = this.artBank.getSprite(prop.sprite, false);
        if (!sprite) return;
        this._drawGroundShadow(ctx, prop.x, prop.y, sprite.width * 0.34);
        ctx.drawImage(sprite, Math.round(prop.x - sprite.width * 0.5), Math.round(prop.y - sprite.height + 4));
    }

    _drawBuildingPads(ctx, session) {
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

    _drawBuilding(ctx, plot, session) {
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

        this._drawGroundShadow(ctx, plot.x, plot.y, drawW * 0.42);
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

    _drawHologramWheel(ctx, buttons) {
        for (const btn of buttons) {
            const isManageBtn = btn.action === 'upgrade' || btn.action === 'destroy';
            const active = btn.affordable || btn.isMax;

            ctx.save();
            ctx.beginPath();
            ctx.arc(btn.x, btn.y + 3, btn.radius + 1, 0, Math.PI * 2);
            ctx.fillStyle = 'rgba(10, 11, 18, 0.65)';
            ctx.fill();

            ctx.beginPath();
            ctx.arc(btn.x, btn.y, btn.radius, 0, Math.PI * 2);
            ctx.fillStyle = active ? '#1b1e2b' : '#141620';
            ctx.fill();

            ctx.lineWidth = 2.5;
            ctx.strokeStyle = active ? btn.color : '#334155';
            ctx.stroke();

            ctx.beginPath();
            ctx.arc(btn.x, btn.y, btn.radius - 3.5, 0, Math.PI * 2);
            ctx.lineWidth = 1;
            ctx.strokeStyle = active ? 'rgba(255, 248, 235, 0.25)' : 'rgba(255, 248, 235, 0.06)';
            ctx.stroke();

            if (isManageBtn) {
                ctx.font = '800 13px system-ui, sans-serif';
                ctx.textAlign = 'center';
                ctx.fillStyle = active ? btn.color : '#64748b';
                ctx.fillText(btn.icon, btn.x, btn.y - 6);

                ctx.font = '800 10px monospace';
                ctx.fillStyle = btn.action === 'destroy'
                    ? '#fde047'
                    : btn.isMax
                        ? '#4ade80'
                        : active
                            ? '#fff8eb'
                            : '#64748b';
                ctx.fillText(btn.costText, btn.x, btn.y + 11);

                if (btn.label) {
                    ctx.font = '700 9px monospace';
                    const tagW = btn.label.length * 6 + 10;
                    ctx.fillStyle = 'rgba(18, 17, 26, 0.92)';
                    ctx.fillRect(btn.x - tagW * 0.5, btn.y + btn.radius + 3, tagW, 13);
                    ctx.strokeStyle = active ? btn.color : '#334155';
                    ctx.lineWidth = 1;
                    ctx.strokeRect(btn.x - tagW * 0.5, btn.y + btn.radius + 3, tagW, 13);
                    ctx.fillStyle = active ? '#fff8eb' : '#8d99ae';
                    ctx.fillText(btn.label, btn.x, btn.y + btn.radius + 12);
                }
            } else {
                ctx.font = '700 13px system-ui, sans-serif';
                ctx.textAlign = 'center';
                ctx.fillStyle = active ? '#fff8eb' : '#64748b';
                ctx.fillText(btn.icon, btn.x, btn.y - 2);

                ctx.font = '700 10px monospace';
                ctx.fillStyle = active ? '#fde047' : '#64748b';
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
        ctx.fillStyle = '#2b303d';
        ctx.fillRect(leftX - 1, sy, thickness + 2, segH);
        ctx.fillStyle = '#166534';
        ctx.fillRect(leftX - 1, sy, 3, segH);

        ctx.fillStyle = '#12111a';
        ctx.fillRect(leftX - 2, sy - heightZ, 2, segH + heightZ);
        ctx.fillRect(rightX, sy - heightZ, 2, segH + heightZ);
        if (isFirst) ctx.fillRect(leftX - 2, sy - heightZ - 2, thickness + 4, 2);
        if (isLast) ctx.fillRect(leftX - 2, ey, thickness + 4, 2);

        ctx.fillStyle = flash ? '#fff8eb' : '#4a5366';
        ctx.fillRect(leftX, sy - heightZ, thickness, segH + heightZ);

        const rowH = 12;
        const firstRow = Math.floor((sy - heightZ) / rowH) * rowH;
        for (let py = firstRow; py < ey; py += rowH) {
            if (py >= sy - heightZ) {
                ctx.fillStyle = '#262b38';
                ctx.fillRect(leftX, py, thickness, 2);

                if (!flash && py + 4 <= ey) {
                    ctx.fillStyle = '#64748b';
                    ctx.fillRect(leftX + 2, py + 2, thickness - 4, 2);
                }

                const rowIdx = Math.floor(py / rowH);
                const jointOffset = (Math.abs(rowIdx) % 2) * 18 + 10;
                const jh = Math.min(rowH, ey - py);
                ctx.fillStyle = '#262b38';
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
        ctx.fillStyle = '#4a5366';
        ctx.fillRect(tx, ty, towerW, towerH);

        ctx.fillStyle = '#8b98ad';
        for (let qy = ty + 14; qy < ty + towerH - 8; qy += 14) {
            ctx.fillRect(tx, qy, 6, 7);
            ctx.fillRect(tx + towerW - 6, qy, 6, 7);
        }

        ctx.fillStyle = '#a8b5c7';
        ctx.fillRect(tx - 3, ty - 6, towerW + 6, 14);
        ctx.fillStyle = '#e5ecf5';
        ctx.fillRect(tx - 3, ty - 6, towerW + 6, 3);
        ctx.fillStyle = '#12111a';
        ctx.fillRect(tx - 3, ty - 8, 10, 6);
        ctx.fillRect(tx + towerW * 0.5 - 5, ty - 8, 10, 6);
        ctx.fillRect(tx + towerW - 7, ty - 8, 10, 6);

        ctx.fillStyle = '#12111a';
        ctx.fillRect(x - 8, ty + 18, 16, 28);
        ctx.fillStyle = '#1d4ed8';
        ctx.fillRect(x - 6, ty + 20, 12, 23);
        ctx.fillStyle = '#fde047';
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

    _drawGateThreshold(ctx, wall) {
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

    _drawKing(ctx, king, time) {
        for (const ghost of king.dashGhosts) {
            ctx.save();
            ctx.globalAlpha = ghost.alpha * 0.35;
            this._renderMountedKingModel(ctx, ghost.x, ghost.y, king.facingX, time, {
                isMoving: true,
                isDashing: true,
                isFlash: false,
                ghostTint: '#67e8f9',
                swordSwingOffset: 0
            });
            ctx.restore();
        }

        ctx.save();
        ctx.translate(king.x, king.y);
        ctx.scale(1, PERSPECTIVE_Y);
        ctx.beginPath();
        ctx.arc(0, 0, king.attackRange, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(253, 224, 71, 0.12)';
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.restore();

        this._drawGroundShadow(ctx, king.x, king.y + 2, 26);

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
        const barW = 42;
        const barH = 5;
        const ratio = Math.max(0, Math.min(1, king.hp / king.maxHp));
        const bx = Math.round(king.x - barW * 0.5);
        const by = Math.round(king.y - 88);

        ctx.fillStyle = '#12111a';
        ctx.fillRect(bx - 1, by - 1, barW + 2, barH + 2);
        ctx.fillStyle = '#252838';
        ctx.fillRect(bx, by, barW, barH);

        ctx.fillStyle = ratio > 0.35 ? '#38bdf8' : '#f43f5e';
        ctx.fillRect(bx, by, Math.round(barW * ratio), barH);
        ctx.fillStyle = 'rgba(255, 248, 235, 0.35)';
        ctx.fillRect(bx, by, Math.round(barW * ratio), 2);

        const hpLabel = `${Math.ceil(king.hp)}/${Math.ceil(king.maxHp)}`;
        ctx.font = '700 10px monospace';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#12111a';
        ctx.fillText(hpLabel, Math.round(king.x) + 1, by - 3);
        ctx.fillStyle = '#fff8eb';
        ctx.fillText(hpLabel, Math.round(king.x), by - 4);
    }

    _renderMountedKingModel(ctx, x, y, facingX, time, state) {
        const P = 2;
        const { isMoving, isDashing, isFlash, ghostTint, swordSwingOffset } = state;

        const tint = (hex) => {
            if (isFlash) return '#fff8eb';
            if (ghostTint) return ghostTint;
            return hex;
        };

        const px = (ox, oy, w, h, color) => {
            ctx.fillStyle = tint(color);
            ctx.fillRect(Math.round(ox) * P, Math.round(oy) * P, Math.round(w) * P, Math.round(h) * P);
        };

        const gallopPhase = isDashing
            ? 2
            : isMoving
                ? Math.floor(time * 9.5) % 4
                : -1;

        const bodyBob =
            gallopPhase === 1 || gallopPhase === 3
                ? -1
                : gallopPhase === -1
                    ? Math.round(Math.sin(time * 3.5) * 0.5)
                    : 0;

        const riderBob = bodyBob + (gallopPhase === 2 ? -1 : 0);
        const windWave = Math.round(Math.sin(time * (isMoving || isDashing ? 14 : 5)) * 1.2);

        ctx.save();
        ctx.translate(Math.round(x), Math.round(y + 3));
        if (facingX < -0.15) ctx.scale(-1, 1);
        if (isDashing) ctx.rotate(-0.07);

        const capeReach = isDashing ? -23 : isMoving ? -20 : -15;
        const capeFlutter = windWave;
        px(capeReach - 1, -26 + riderBob + capeFlutter, Math.abs(capeReach) - 3, 13, '#12111a');
        px(capeReach + 2, -29 + riderBob, Math.abs(capeReach) - 6, 12, '#12111a');
        px(capeReach, -25 + riderBob + capeFlutter, Math.abs(capeReach) - 4, 11, '#9f1239');
        px(capeReach + 3, -28 + riderBob, Math.abs(capeReach) - 7, 10, '#f43f5e');
        px(capeReach + 4, -27 + riderBob, Math.abs(capeReach) - 9, 4, '#fda4af');
        px(capeReach, -15 + riderBob + capeFlutter, Math.abs(capeReach) - 5, 2, '#fde047');

        const tailReach = isDashing ? -22 : isMoving ? -19 : -16;
        px(tailReach - 1, -18 + bodyBob, 5, 11 + windWave, '#12111a');
        px(tailReach, -17 + bodyBob, 4, 9 + windWave, '#a8b5c7');
        px(tailReach + 1, -17 + bodyBob, 3, 7 + windWave, '#fff8eb');

        // Paires de jambes regroupées naturellement en profondeur (avant/arrière)
        let backNearX = -11;
        let backNearY = -1;
        let backFarX = -9;
        let backFarY = -1;
        let frontNearX = 7;
        let frontNearY = -1;
        let frontFarX = 9;
        let frontFarY = -1;

        if (gallopPhase === 0) {
            backNearX = -12;
            backNearY = -3;
            backFarX = -10;
            backFarY = -4;
            frontNearX = 9;
            frontNearY = -1;
            frontFarX = 7;
            frontFarY = -2;
        } else if (gallopPhase === 1) {
            backNearX = -7;
            backNearY = -3;
            backFarX = -6;
            backFarY = -4;
            frontNearX = 5;
            frontNearY = -4;
            frontFarX = 6;
            frontFarY = -3;
        } else if (gallopPhase === 2) {
            backNearX = -14;
            backNearY = -4;
            backFarX = -12;
            backFarY = -5;
            frontNearX = 12;
            frontNearY = -5;
            frontFarX = 10;
            frontFarY = -4;
        } else if (gallopPhase === 3) {
            backNearX = -9;
            backNearY = -1;
            backFarX = -8;
            backFarY = -2;
            frontNearX = 8;
            frontNearY = -3;
            frontFarX = 9;
            frontFarY = -2;
        }

        // Jambes côté opposé
        px(backFarX - 1, -10 + bodyBob, 4, backFarY + 10 - bodyBob, '#12111a');
        px(backFarX, -9 + bodyBob, 3, backFarY + 9 - bodyBob, '#64748b');
        px(backFarX, backFarY, 4, 2, '#252838');

        px(frontFarX - 1, -10 + bodyBob, 4, frontFarY + 10 - bodyBob, '#12111a');
        px(frontFarX, -9 + bodyBob, 3, frontFarY + 9 - bodyBob, '#64748b');
        px(frontFarX, frontFarY, 4, 2, '#252838');

        // Corps du destrier
        px(-14, -20 + bodyBob, 27, 11, '#12111a');
        px(-13, -19 + bodyBob, 25, 9, '#e5ecf5');
        px(-12, -19 + bodyBob, 23, 4, '#fff8eb');
        px(-12, -12 + bodyBob, 23, 2, '#a8b5c7');

        px(7, -21 + bodyBob, 8, 12, '#12111a');
        px(8, -20 + bodyBob, 6, 10, '#f4f7fb');
        px(11, -19 + bodyBob, 3, 8, '#fff8eb');

        px(8, -30 + bodyBob, 8, 12, '#12111a');
        px(9, -29 + bodyBob, 6, 11, '#e5ecf5');
        px(11, -29 + bodyBob, 4, 10, '#fff8eb');

        px(6, -31 + bodyBob, 4, 11, '#12111a');
        px(7, -30 + bodyBob, 3, 10, '#cbd5e1');
        px(8, -30 + bodyBob, 2, 9, '#fff8eb');

        px(10, -32 + bodyBob, 10, 8, '#12111a');
        px(11, -31 + bodyBob, 8, 6, '#f4f7fb');
        px(13, -31 + bodyBob, 6, 3, '#fff8eb');
        px(17, -27 + bodyBob, 3, 3, '#a8b5c7');
        px(18, -26 + bodyBob, 2, 2, '#252838');
        px(11, -35 + bodyBob, 3, 4, '#12111a');
        px(12, -34 + bodyBob, 2, 3, '#fff8eb');
        px(14, -30 + bodyBob, 2, 2, '#12111a');
        px(15, -30 + bodyBob, 1, 1, '#fff8eb');
        px(12, -26 + bodyBob, 6, 2, '#fde047');
        px(15, -31 + bodyBob, 2, 5, '#fde047');

        px(10, -20 + bodyBob, 6, 8, '#12111a');
        px(11, -19 + bodyBob, 4, 6, '#64748b');
        px(12, -19 + bodyBob, 3, 3, '#cbd5e1');
        px(11, -20 + bodyBob, 4, 2, '#fde047');
        px(13, -17 + bodyBob, 2, 2, '#38bdf8');

        px(-12, -18 + bodyBob, 18, 9, '#12111a');
        px(-11, -17 + bodyBob, 16, 7, '#1d4ed8');
        px(-10, -17 + bodyBob, 14, 3, '#38bdf8');
        px(-11, -11 + bodyBob, 16, 2, '#fde047');
        px(-11, -17 + bodyBob, 2, 7, '#fde047');
        px(4, -17 + bodyBob, 2, 7, '#fde047');
        px(-5, -15 + bodyBob, 4, 3, '#fde047');

        px(-6, -21 + bodyBob, 9, 4, '#12111a');
        px(-5, -20 + bodyBob, 7, 3, '#ca8a04');
        px(-5, -21 + bodyBob, 3, 2, '#fde047');
        px(1, -21 + bodyBob, 2, 2, '#fde047');

        // Jambes premier plan
        px(backNearX - 1, -10 + bodyBob, 5, backNearY + 10 - bodyBob, '#12111a');
        px(backNearX, -9 + bodyBob, 4, backNearY + 9 - bodyBob, '#f4f7fb');
        px(backNearX + 2, -9 + bodyBob, 2, backNearY + 9 - bodyBob, '#fff8eb');
        px(backNearX, backNearY, 4, 2, '#252838');

        px(frontNearX - 1, -10 + bodyBob, 5, frontNearY + 10 - bodyBob, '#12111a');
        px(frontNearX, -9 + bodyBob, 4, frontNearY + 9 - bodyBob, '#f4f7fb');
        px(frontNearX + 2, -9 + bodyBob, 2, frontNearY + 9 - bodyBob, '#fff8eb');
        px(frontNearX, frontNearY, 4, 2, '#252838');

        // Cavalier (Le Roi)
        px(-2, -19 + riderBob, 5, 9, '#12111a');
        px(-1, -18 + riderBob, 4, 7, '#8b98ad');
        px(0, -18 + riderBob, 2, 6, '#cbd5e1');
        px(-1, -12 + riderBob, 4, 2, '#fde047');

        px(-6, -29 + riderBob, 10, 11, '#12111a');
        px(-5, -28 + riderBob, 8, 9, '#64748b');
        px(-3, -28 + riderBob, 6, 8, '#cbd5e1');
        px(-1, -27 + riderBob, 3, 6, '#fff8eb');
        px(-5, -21 + riderBob, 8, 2, '#fde047');
        px(-2, -26 + riderBob, 3, 3, '#fde047');
        px(-1, -25 + riderBob, 2, 2, '#1d4ed8');

        px(-5, -29 + riderBob, 6, 5, '#12111a');
        px(-4, -28 + riderBob, 5, 4, '#e5ecf5');
        px(-4, -28 + riderBob, 5, 2, '#fde047');

        px(-5, -35 + riderBob, 8, 7, '#12111a');
        px(-5, -34 + riderBob, 3, 5, '#5c341d');
        px(-2, -34 + riderBob, 5, 5, '#fdba74');
        px(-1, -34 + riderBob, 3, 3, '#fed7aa');
        px(1, -33 + riderBob, 2, 2, '#12111a');
        px(-2, -31 + riderBob, 5, 2, '#5c341d');

        px(-5, -38 + riderBob, 8, 4, '#12111a');
        px(-4, -37 + riderBob, 6, 2, '#fde047');
        px(-4, -38 + riderBob, 2, 2, '#fde047');
        px(-2, -39 + riderBob, 2, 3, '#fff8eb');
        px(1, -38 + riderBob, 2, 2, '#fde047');
        px(-2, -36 + riderBob, 1, 1, '#f43f5e');
        px(-4, -36 + riderBob, 1, 1, '#38bdf8');
        px(1, -36 + riderBob, 1, 1, '#38bdf8');

        const handX = P;
        const handY = (-23 + riderBob) * P;
        const baseSwordAngle = isDashing ? 0.15 : -0.58;
        const swingAngle = baseSwordAngle + (facingX < -0.15 ? -swordSwingOffset : swordSwingOffset);

        ctx.save();
        ctx.translate(handX, handY);
        ctx.rotate(swingAngle);

        ctx.fillStyle = tint('#12111a');
        ctx.fillRect(-5, -4, 9, 8);
        ctx.fillStyle = tint('#cbd5e1');
        ctx.fillRect(-4, -3, 7, 6);

        ctx.fillStyle = tint('#fde047');
        ctx.fillRect(-9, -3, 4, 6);

        ctx.fillStyle = tint('#12111a');
        ctx.fillRect(2, -10, 6, 20);
        ctx.fillStyle = tint('#fde047');
        ctx.fillRect(3, -9, 4, 18);
        ctx.fillStyle = tint('#fff8eb');
        ctx.fillRect(4, -8, 2, 16);

        ctx.fillStyle = tint('#12111a');
        ctx.fillRect(8, -4, 34, 8);
        ctx.fillStyle = tint('#cbd5e1');
        ctx.fillRect(8, -3, 32, 6);
        ctx.fillStyle = tint('#fff8eb');
        ctx.fillRect(8, -3, 30, 3);
        ctx.fillStyle = tint('#67e8f9');
        ctx.fillRect(10, -1, 22, 2);
        ctx.fillStyle = tint('#fff8eb');
        ctx.fillRect(40, -2, 3, 4);

        ctx.restore();
        ctx.restore();
    }

    _drawSoldier(ctx, soldier, time) {
        const type = soldier.unitType || 'swordsman';
        const isCavalry = type === 'cavalry';
        const isTank = type === 'tank';
        const isArcher = type === 'archer';
        const unitScale = soldier.scale || 1;

        const walkFrame = this._getWalkFrame(soldier, time, isCavalry ? 12 : isTank ? 8 : 10, soldier.x * 0.1);
        const motionState = this._motionCache.get(soldier);
        const isMoving = motionState ? motionState.isMoving : false;
        const isAttacking = soldier.swingTimer > 0;
        const atkProgress = isAttacking ? this._getAttackProgress(soldier) : 0;

        let spriteName = `${type}_${walkFrame}`;
        if (isAttacking) {
            const atkStage = atkProgress < 0.42 ? 0 : 1;
            const candidate = `${type}_attack_${atkStage}`;
            if (this.artBank.getSprite(candidate, false)) {
                spriteName = candidate;
            }
        }

        const sprite = this.artBank.getSprite(spriteName, soldier.hitFlash > 0);
        const shadowR = (isCavalry ? 21 : isTank ? 18 : 13) * unitScale;
        this._drawGroundShadow(ctx, soldier.x, soldier.y, shadowR);

        if (sprite) {
            ctx.save();
            ctx.translate(Math.round(soldier.x), Math.round(soldier.y + 4));
            const dirX = soldier.facingX < 0 ? -1 : 1;
            ctx.scale(dirX * unitScale, unitScale);

            if (isAttacking) {
                let offsetX;
                let offsetY = 0;
                let rot = 0;
                let scaleX = 1;
                let scaleY = 1;

                if (isArcher) {
                    if (atkProgress < 0.45) {
                        offsetX = -2;
                    } else {
                        const recoil = 1 - (atkProgress - 0.45) / 0.55;
                        offsetX = -3 * recoil;
                    }
                } else if (atkProgress < 0.42) {
                    const t = atkProgress / 0.42;
                    offsetX = -(isCavalry ? 4 : isTank ? 3 : 2) * t;
                    offsetY = isCavalry ? -2 * t : 0;
                    rot = -0.1 * t;
                    scaleX = 1 - 0.04 * t;
                    scaleY = 1 + 0.05 * t;
                } else {
                    const t = (atkProgress - 0.42) / 0.58;
                    const lunge = Math.sin(Math.min(1, t * 1.45) * Math.PI * 0.5) * (1 - t * 0.35);
                    offsetX = (isCavalry ? 11 : isTank ? 8 : 7) * lunge;
                    rot = (isTank ? 0.14 : isCavalry ? 0.06 : 0.13) * lunge;
                    scaleX = 1 + 0.07 * lunge;
                    scaleY = 1 - 0.06 * lunge;
                }

                ctx.translate(Math.round(offsetX), Math.round(offsetY));
                if (rot !== 0) ctx.rotate(rot);
                if (scaleX !== 1 || scaleY !== 1) ctx.scale(scaleX, scaleY);
            } else if (!isMoving) {
                const idleBreath = Math.round(Math.sin(time * 3.8 + soldier.x * 0.05) * 0.6);
                ctx.translate(0, idleBreath);
            }

            ctx.drawImage(sprite, Math.round(-sprite.width * 0.5), -sprite.height);

            if (isAttacking && atkProgress >= 0.38 && atkProgress <= 0.86) {
                const strikeAlpha = Math.sin(((atkProgress - 0.38) / 0.48) * Math.PI);

                if (isArcher) {
                    ctx.fillStyle = `rgba(253, 224, 71, ${strikeAlpha * 0.85})`;
                    ctx.fillRect(14, -24, 6, 4);
                } else if (isCavalry) {
                    ctx.fillStyle = `rgba(253, 224, 71, ${strikeAlpha * 0.7})`;
                    ctx.fillRect(18, -35, 22, 4);
                    ctx.fillStyle = `rgba(255, 248, 235, ${strikeAlpha * 0.95})`;
                    ctx.fillRect(26, -34, 18, 2);
                } else if (isTank) {
                    ctx.strokeStyle = `rgba(253, 224, 71, ${strikeAlpha * 0.75})`;
                    ctx.lineWidth = 5 * strikeAlpha;
                    ctx.beginPath();
                    ctx.arc(16, -24, 19, -Math.PI * 0.45, Math.PI * 0.25);
                    ctx.stroke();

                    ctx.strokeStyle = `rgba(255, 248, 235, ${strikeAlpha * 0.95})`;
                    ctx.lineWidth = 2.5 * strikeAlpha;
                    ctx.beginPath();
                    ctx.arc(18, -22, 20, -Math.PI * 0.38, Math.PI * 0.18);
                    ctx.stroke();
                } else {
                    ctx.strokeStyle = `rgba(103, 232, 249, ${strikeAlpha * 0.6})`;
                    ctx.lineWidth = 5 * strikeAlpha;
                    ctx.beginPath();
                    ctx.arc(12, -20, 16, -Math.PI * 0.38, Math.PI * 0.35);
                    ctx.stroke();

                    ctx.strokeStyle = `rgba(255, 248, 235, ${strikeAlpha * 0.95})`;
                    ctx.lineWidth = 2.5 * strikeAlpha;
                    ctx.beginPath();
                    ctx.arc(14, -20, 17, -Math.PI * 0.32, Math.PI * 0.28);
                    ctx.stroke();
                }
            }

            ctx.restore();
        }

        if (soldier.hp < soldier.maxHp) {
            const barW = Math.round((isTank ? 34 : isCavalry ? 32 : 26) * unitScale);
            const ratio = Math.max(0, soldier.hp / soldier.maxHp);
            const bx = Math.round(soldier.x - barW * 0.5);
            const spriteH = sprite ? sprite.height * unitScale : 46;
            const by = Math.round(soldier.y - spriteH - 6);
            ctx.fillStyle = '#12111a';
            ctx.fillRect(bx - 1, by - 1, barW + 2, 5);
            ctx.fillStyle = isTank ? '#fb923c' : isCavalry ? '#fde047' : '#38bdf8';
            ctx.fillRect(bx, by, Math.round(barW * ratio), 3);
        }
    }

    _drawBuilder(ctx, builder, time) {
        let spriteName;
        if (builder.swingTimer > 0) {
            const strikePhase = Math.floor(time * 12) % 2;
            spriteName = `builder_work_${strikePhase}`;
        } else {
            const walkFrame = this._getWalkFrame(builder, time, 10, builder.x * 0.1);
            spriteName = `builder_${walkFrame}`;
        }

        const sprite = this.artBank.getSprite(spriteName, false);
        this._drawGroundShadow(ctx, builder.x, builder.y, 12);

        if (sprite) {
            ctx.save();
            ctx.translate(Math.round(builder.x), Math.round(builder.y + 4));
            if (builder.facingX < 0) ctx.scale(-1, 1);
            ctx.drawImage(sprite, Math.round(-sprite.width * 0.5), -sprite.height);
            ctx.restore();
        }
    }

    _drawEnemy(ctx, enemy, time) {
        const type = enemy.type || 'goblin_warrior';
        const isBomber = type === 'goblin_bomber' || type === 'saboteur';
        const isTank = type === 'orc_tank' || type === 'brute';
        const isArcher = type === 'skeleton_archer';
        const isBoss = type === 'boss';

        const animSpeed = isBoss ? 8 : isBomber ? 13 : isTank ? 8 : 10;
        const walkFrame = this._getWalkFrame(enemy, time, animSpeed, enemy.x * 0.08);
        const isAttacking = enemy.swingTimer > 0;
        const atkProgress = isAttacking ? this._getAttackProgress(enemy) : 0;

        let spriteName = `${type}_${walkFrame}`;
        if (isAttacking) {
            const atkStage = atkProgress < 0.42 ? 0 : 1;
            const candidate = `${type}_attack_${atkStage}`;
            if (this.artBank.getSprite(candidate, false)) {
                spriteName = candidate;
            }
        }

        const sprite = this.artBank.getSprite(spriteName, enemy.hitFlash > 0);
        const facing = enemy.facingX !== undefined ? enemy.facingX : -1;

        if (isBomber) {
            const pulse = 0.5 + 0.5 * Math.sin(time * 16);
            ctx.save();
            ctx.translate(Math.round(enemy.x), Math.round(enemy.y));
            ctx.scale(1, PERSPECTIVE_Y);
            ctx.beginPath();
            ctx.arc(0, 0, (enemy.explosionRadius || 54) * (0.45 + pulse * 0.14), 0, Math.PI * 2);
            ctx.fillStyle = `rgba(244, 63, 94, ${0.12 + pulse * 0.12})`;
            ctx.fill();
            ctx.lineWidth = 1.5;
            ctx.strokeStyle = `rgba(251, 146, 60, ${0.4 + pulse * 0.45})`;
            ctx.stroke();
            ctx.restore();
        }

        const shadowRadius = isTank ? 22 : isBoss ? 28 : 14;
        this._drawGroundShadow(ctx, enemy.x, enemy.y, shadowRadius);

        if (sprite) {
            ctx.save();
            ctx.translate(Math.round(enemy.x), Math.round(enemy.y + 4));
            if (facing > 0) ctx.scale(-1, 1);

            if (isAttacking) {
                let offsetX = 0;
                let rot = 0;
                let scaleX = 1;
                let scaleY = 1;

                if (isArcher) {
                    if (atkProgress < 0.45) {
                        offsetX = 2;
                    } else {
                        const recoil = 1 - (atkProgress - 0.45) / 0.55;
                        offsetX = 4 * recoil;
                    }
                } else if (isBomber) {
                    if (atkProgress < 0.45) {
                        scaleX = 1.06;
                        scaleY = 0.92;
                    } else {
                        offsetX = -6;
                        scaleX = 1.12;
                        scaleY = 1.12;
                    }
                } else if (atkProgress < 0.42) {
                    const t = atkProgress / 0.42;
                    offsetX = (isTank || isBoss ? 5 : 3) * t;
                    rot = 0.13 * t;
                    scaleX = 1 - 0.05 * t;
                    scaleY = 1 + 0.06 * t;
                } else {
                    const t = (atkProgress - 0.42) / 0.58;
                    const lunge = Math.sin(Math.min(1, t * 1.45) * Math.PI * 0.5) * (1 - t * 0.35);
                    offsetX = -(isTank || isBoss ? 11 : 8) * lunge;
                    rot = -(isTank ? 0.2 : 0.16) * lunge;
                    scaleX = 1 + 0.08 * lunge;
                    scaleY = 1 - 0.07 * lunge;
                }

                ctx.translate(Math.round(offsetX), 0);
                if (rot !== 0) ctx.rotate(rot);
                if (scaleX !== 1 || scaleY !== 1) ctx.scale(scaleX, scaleY);
            }

            ctx.drawImage(sprite, Math.round(-sprite.width * 0.5), -sprite.height);

            if (isAttacking && atkProgress >= 0.38 && atkProgress <= 0.85) {
                const strikeAlpha = Math.sin(((atkProgress - 0.38) / 0.47) * Math.PI);
                if (isArcher) {
                    ctx.fillStyle = `rgba(103, 232, 249, ${strikeAlpha * 0.85})`;
                    ctx.fillRect(-16, -24, 6, 4);
                } else if (isBoss) {
                    ctx.strokeStyle = `rgba(192, 132, 252, ${strikeAlpha * 0.65})`;
                    ctx.lineWidth = 6 * strikeAlpha;
                    ctx.beginPath();
                    ctx.arc(-22, -28, 22, Math.PI * 0.62, Math.PI * 1.38);
                    ctx.stroke();

                    ctx.strokeStyle = `rgba(103, 232, 249, ${strikeAlpha * 0.9})`;
                    ctx.lineWidth = 3 * strikeAlpha;
                    ctx.beginPath();
                    ctx.arc(-26, -28, 24, Math.PI * 0.68, Math.PI * 1.32);
                    ctx.stroke();
                } else if (isTank) {
                    ctx.strokeStyle = `rgba(251, 146, 60, ${strikeAlpha * 0.7})`;
                    ctx.lineWidth = 6 * strikeAlpha;
                    ctx.beginPath();
                    ctx.arc(-18, -22, 22, Math.PI * 0.75, Math.PI * 1.45);
                    ctx.stroke();

                    ctx.strokeStyle = `rgba(255, 248, 235, ${strikeAlpha * 0.92})`;
                    ctx.lineWidth = 3 * strikeAlpha;
                    ctx.beginPath();
                    ctx.arc(-20, -20, 23, Math.PI * 0.82, Math.PI * 1.38);
                    ctx.stroke();
                } else if (!isBomber) {
                    ctx.strokeStyle = `rgba(163, 230, 53, ${strikeAlpha * 0.55})`;
                    ctx.lineWidth = 5 * strikeAlpha;
                    ctx.beginPath();
                    ctx.arc(-12, -20, 15, Math.PI * 0.65, Math.PI * 1.35);
                    ctx.stroke();

                    ctx.strokeStyle = `rgba(255, 248, 235, ${strikeAlpha * 0.95})`;
                    ctx.lineWidth = 2.5 * strikeAlpha;
                    ctx.beginPath();
                    ctx.arc(-14, -20, 16, Math.PI * 0.72, Math.PI * 1.28);
                    ctx.stroke();
                }
            }

            if (isBomber) {
                const sparkOffset = Math.round(Math.sin(time * 28) * 2);
                ctx.fillStyle = '#fb923c';
                ctx.fillRect(-3 + sparkOffset, -sprite.height - 2, 4, 4);
                ctx.fillStyle = '#fff8eb';
                ctx.fillRect(-2 + sparkOffset, -sprite.height - 1, 2, 2);
            }

            ctx.restore();
        }

        if (enemy.hp < enemy.maxHp && !isBoss) {
            const barW = isTank ? 40 : 28;
            const ratio = Math.max(0, enemy.hp / enemy.maxHp);
            const bx = Math.round(enemy.x - barW * 0.5);
            const by = Math.round(enemy.y - (sprite ? sprite.height : enemy.height) - 8);
            ctx.fillStyle = '#12111a';
            ctx.fillRect(bx - 1, by - 1, barW + 2, 6);
            ctx.fillStyle = isTank ? '#fb923c' : isBomber ? '#fde047' : '#f43f5e';
            ctx.fillRect(bx, by, Math.round(barW * ratio), 4);
        }
    }

    _drawGroundShadow(ctx, x, y, radius) {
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

    _drawTelegraph(ctx, tel) {
        const ratio = Math.min(1, tel.elapsed / tel.duration);
        ctx.save();
        ctx.translate(tel.x, tel.y);
        ctx.scale(1, PERSPECTIVE_Y);

        ctx.beginPath();
        ctx.arc(0, 0, tel.radius, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(244, 63, 94, 0.14)';
        ctx.fill();
        ctx.lineWidth = 2.5;
        ctx.strokeStyle = 'rgba(251, 146, 60, 0.85)';
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(0, 0, tel.radius * ratio, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(251, 146, 60, 0.34)';
        ctx.fill();
        ctx.restore();
    }

    _drawArrows(ctx, arrows) {
        for (const a of arrows) {
            const angle = (a.vx !== undefined && a.vy !== undefined)
                ? Math.atan2(a.vy, a.vx)
                : (a.isEnemy ? Math.PI : 0);

            ctx.save();
            ctx.translate(Math.round(a.x), Math.round(a.y));
            ctx.rotate(angle);

            if (a.isEnemy) {
                ctx.fillStyle = 'rgba(192, 132, 252, 0.35)';
                ctx.fillRect(-16, -1, 10, 2);
                ctx.fillStyle = '#f3ead8';
                ctx.fillRect(-6, -1, 12, 2);
                ctx.fillStyle = '#67e8f9';
                ctx.fillRect(5, -2, 4, 4);
                ctx.fillStyle = '#c084fc';
                ctx.fillRect(-8, -2, 3, 4);
            } else {
                ctx.fillStyle = a.isFire ? 'rgba(251, 146, 60, 0.35)' : 'rgba(255, 248, 235, 0.22)';
                ctx.fillRect(-18, -1, 12, 2);
                ctx.fillStyle = a.isFire ? '#fde047' : '#a1623b';
                ctx.fillRect(-6, -1, 12, 2);
                ctx.fillStyle = a.isFire ? '#fb923c' : '#fff8eb';
                ctx.fillRect(5, -2, 4, 4);
                ctx.fillStyle = a.isFire ? '#c2410c' : '#fff8eb';
                ctx.fillRect(-8, -2, 3, 4);
            }

            ctx.restore();
        }
    }

    _drawCoin(ctx, coin, time) {
        this._drawGroundShadow(ctx, coin.x, coin.y, 6);

        const spinFrame = Math.floor(time * 9 + coin.x * 0.1) % 4;
        const sprite = this.artBank.getSprite(`coin_${spinFrame}`, false);
        const cy = Math.round(coin.y - (coin.z || 0) - 6);
        const cx = Math.round(coin.x);

        if (sprite) {
            ctx.drawImage(sprite, Math.round(cx - sprite.width * 0.5), Math.round(cy - sprite.height * 0.5));
        }
    }

    _drawSlashEffects(ctx, slashes) {
        for (const s of slashes) {
            ctx.save();
            ctx.translate(s.x, s.y - 24);
            ctx.scale(1, PERSPECTIVE_Y);
            ctx.rotate(s.angle);

            ctx.beginPath();
            ctx.arc(0, 0, s.radius, -0.9, 0.9);
            ctx.strokeStyle = `rgba(103, 232, 249, ${s.alpha * 0.45})`;
            ctx.lineWidth = 14 * s.alpha;
            ctx.stroke();

            ctx.beginPath();
            ctx.arc(0, 0, s.radius - 2, -0.75, 0.75);
            ctx.strokeStyle = `rgba(255, 248, 235, ${s.alpha})`;
            ctx.lineWidth = 6 * s.alpha;
            ctx.stroke();

            ctx.restore();
        }
    }

    _drawParticles(ctx, particles) {
        for (const p of particles) {
            const ratio = Math.max(0, p.life / p.maxLife);
            const sz = Math.max(2, Math.round(p.size * (0.5 + ratio * 0.5)));
            ctx.globalAlpha = ratio;
            ctx.fillStyle = p.color;
            ctx.fillRect(Math.round(p.x - sz * 0.5), Math.round(p.y - (p.z || 0)), sz, sz);
        }
        ctx.globalAlpha = 1;
    }

    _drawAmbientMotes(ctx, session) {
        const t = session.time;
        ctx.save();
        for (let i = 0; i < 18; i++) {
            const isLeft = i < 10;
            const seedX = (i * 197 + 43) % 100 / 100;
            const seedY = (i * 311 + 89) % 100 / 100;
            const baseX = isLeft
                ? 40 + seedX * (session.wall.x - 80)
                : session.wall.x + 50 + seedX * (this.width - session.wall.x - 90);
            const mx = Math.round(baseX + Math.sin(t * 1.1 + i * 2.1) * 18);
            const my = Math.round(80 + seedY * (this.height - 140) + Math.cos(t * 0.9 + i * 1.7) * 14);
            ctx.globalAlpha = 0.25 + 0.55 * (0.5 + 0.5 * Math.sin(t * 3 + i));
            ctx.fillStyle = isLeft ? '#fde047' : (i % 2 === 0 ? '#c084fc' : '#fb923c');
            ctx.fillRect(mx, my, 2, 2);
        }
        ctx.restore();
    }

    _drawAtmosphericLighting(ctx, session) {
        const prepDuration = session.prepDuration || 0;
        const waveTime = Math.max(0, session.time - prepDuration);
        const progress = Math.min(1, waveTime / session.levelDuration);
        const isBossPhase = session.bossSpawned;

        if (isBossPhase) {
            ctx.fillStyle = 'rgba(15, 14, 34, 0.34)';
            ctx.fillRect(0, 0, this.width, this.height);
        } else if (progress > 0.55) {
            const duskFactor = (progress - 0.55) / 0.45;
            ctx.fillStyle = `rgba(54, 22, 48, ${duskFactor * 0.24})`;
            ctx.fillRect(0, 0, this.width, this.height);
        } else {
            ctx.fillStyle = 'rgba(253, 224, 71, 0.03)';
            ctx.fillRect(0, 0, this.width, this.height);
        }

        const glowAlpha = isBossPhase ? 0.85 : 0.45 + progress * 0.35;
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = Math.min(1, glowAlpha);

        this._drawGlowSprite(ctx, 'glow_warm', session.wall.x, session.wall.gateTopY - 82, 1.15);
        this._drawGlowSprite(ctx, 'glow_warm', session.wall.x, session.wall.gateBottomY - 58, 1.15);

        for (const prop of ENVIRONMENT_PROPS) {
            if (prop.hasLight) {
                this._drawGlowSprite(ctx, prop.lightType || 'glow_warm', prop.x, prop.y - 24, 0.9);
            }
        }

        for (const plot of session.plots) {
            if (plot.building && plot.building.type === 'citadel') {
                this._drawGlowSprite(ctx, 'glow_warm', plot.x, plot.y - 48, 1.0);
            }
        }

        for (const enemy of session.enemies) {
            if (enemy.type === 'goblin_bomber' || enemy.type === 'saboteur') {
                this._drawGlowSprite(ctx, 'glow_danger', enemy.x, enemy.y - 34, 0.65);
            }
        }

        ctx.restore();
    }

    _drawGlowSprite(ctx, spriteName, x, y, scale = 1) {
        const sprite = this.artBank.getSprite(spriteName, false);
        if (!sprite) return;
        const w = Math.round(sprite.width * scale);
        const h = Math.round(sprite.height * scale);
        ctx.drawImage(sprite, Math.round(x - w * 0.5), Math.round(y - h * 0.5), w, h);
    }

    _drawFloatingTexts(ctx, texts) {
        ctx.font = '800 13px monospace';
        ctx.textAlign = 'center';
        for (const ft of texts) {
            ctx.globalAlpha = Math.max(0, ft.life / ft.maxLife);
            ctx.fillStyle = '#12111a';
            ctx.fillText(ft.text, Math.round(ft.x) + 1, Math.round(ft.y) + 1);
            ctx.fillStyle = ft.color;
            ctx.fillText(ft.text, Math.round(ft.x), Math.round(ft.y));
        }
        ctx.globalAlpha = 1;
    }

    _drawHUD(ctx, session) {
        ctx.fillStyle = '#12111a';
        ctx.fillRect(0, 0, this.width, 54);
        ctx.fillStyle = '#1f2330';
        ctx.fillRect(0, 0, this.width, 50);
        ctx.fillStyle = '#334155';
        ctx.fillRect(0, 50, this.width, 2);
        ctx.fillStyle = '#ca8a04';
        ctx.fillRect(0, 52, this.width, 1);

        ctx.font = '700 14px monospace';
        ctx.textBaseline = 'middle';

        this._drawPanel(ctx, 14, 11, 96, 30, '#252838', '#4a5366');
        ctx.textAlign = 'center';
        ctx.fillStyle = '#fff8eb';
        ctx.fillText(`${i18n.t('level')} ${session.level}`, 62, 26);

        this._drawPanel(ctx, 118, 11, 84, 30, '#252838', '#ca8a04');
        ctx.fillStyle = '#fde047';
        ctx.fillText(`● ${session.coins}`, 160, 26);

        const spawnRatio = session.unitSpawnTimer / session.unitSpawnInterval;
        const spawnSecs = Math.max(0, session.unitSpawnInterval - session.unitSpawnTimer).toFixed(1);
        this._drawForgedBar(
            ctx,
            212,
            13,
            155,
            26,
            spawnRatio,
            '#166534',
            '#4ade80',
            `${i18n.t('spawnBar')} ${spawnSecs}s`
        );

        this._drawForgedBar(
            ctx,
            378,
            13,
            155,
            26,
            session.wall.hp / session.wall.maxHp,
            '#4a5366',
            '#a8b5c7',
            i18n.t('wall')
        );

        if (session.bossRef && session.bossRef.hp > 0) {
            this._drawForgedBar(
                ctx,
                552,
                12,
                365,
                28,
                session.bossRef.hp / session.bossRef.maxHp,
                '#581c87',
                '#c084fc',
                `${i18n.t('boss')} (${Math.ceil(session.bossRef.hp)})`
            );
        } else {
            const prepDuration = session.prepDuration || 0;
            const waveTime = Math.max(0, session.time - prepDuration);
            const remaining = Math.max(0, session.levelDuration - waveTime);
            const timeRatio = 1 - remaining / session.levelDuration;
            const secs = Math.ceil(remaining);
            const mins = Math.floor(secs / 60);
            const remSecs = secs % 60;
            const timeLabel = `${mins < 10 ? '0' : ''}${mins}:${remSecs < 10 ? '0' : ''}${remSecs}  →  ${i18n.t('boss')}`;
            this._drawForgedBar(
                ctx,
                552,
                13,
                365,
                26,
                timeRatio,
                '#9f1239',
                '#fb923c',
                timeLabel
            );
        }

        const dashReady = session.king.dashCooldownTimer <= 0;
        const dashRatio = dashReady ? 1 : 1 - session.king.dashCooldownTimer / session.king.dashCooldown;
        this._drawForgedBar(
            ctx,
            this.width - 224,
            13,
            210,
            26,
            dashRatio,
            dashReady ? '#0284c7' : '#252838',
            dashReady ? '#67e8f9' : '#4a5366',
            dashReady ? i18n.t('dashReady') : i18n.t('dashCooldown')
        );

        if (session.bossBannerTimer > 0) {
            const bw = 420;
            const bx = Math.round(this.width * 0.5 - bw * 0.5);
            this._drawPanel(ctx, bx, 88, bw, 46, 'rgba(18, 17, 26, 0.92)', '#ca8a04');
            ctx.font = '900 26px monospace';
            ctx.textAlign = 'center';
            ctx.fillStyle = '#12111a';
            ctx.fillText(i18n.t('bossIncoming'), this.width * 0.5 + 2, 113);
            ctx.fillStyle = '#fde047';
            ctx.fillText(i18n.t('bossIncoming'), this.width * 0.5, 111);
        }

        ctx.font = '600 11px monospace';
        ctx.textAlign = 'center';
        const hintKey = session.isTouchDevice ? 'controlsMobile' : 'controlsDesktop';
        const hintText = i18n.t(hintKey);
        ctx.fillStyle = '#12111a';
        ctx.fillText(hintText, this.width * 0.5 + 1, this.height - 12);
        ctx.fillStyle = 'rgba(255, 248, 235, 0.68)';
        ctx.fillText(hintText, this.width * 0.5, this.height - 13);
    }

    _drawPanel(ctx, x, y, w, h, fill, border) {
        ctx.fillStyle = fill;
        ctx.fillRect(x, y, w, h);
        ctx.strokeStyle = border;
        ctx.lineWidth = 1.5;
        ctx.strokeRect(x, y, w, h);
        ctx.fillStyle = 'rgba(255, 248, 235, 0.08)';
        ctx.fillRect(x + 1, y + 1, w - 2, 2);
    }

    _drawForgedBar(ctx, x, y, w, h, ratio, darkColor, brightColor, label) {
        const clamped = Math.max(0, Math.min(1, ratio));
        const fillW = Math.round((w - 4) * clamped);

        ctx.fillStyle = '#12111a';
        ctx.fillRect(x, y, w, h);

        if (fillW > 0) {
            ctx.fillStyle = darkColor;
            ctx.fillRect(x + 2, y + 2, fillW, h - 4);
            ctx.fillStyle = brightColor;
            ctx.fillRect(x + 2, y + 2, fillW, Math.max(3, Math.round((h - 4) * 0.45)));
        }

        ctx.strokeStyle = '#535d73';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(x, y, w, h);

        ctx.font = '700 11px monospace';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#12111a';
        ctx.fillText(label, x + w * 0.5 + 1, y + h * 0.5 + 2);
        ctx.fillStyle = '#fff8eb';
        ctx.fillText(label, x + w * 0.5, y + h * 0.5 + 1);
    }
}