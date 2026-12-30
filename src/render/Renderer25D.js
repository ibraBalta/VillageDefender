import { PERSPECTIVE_Y, ENVIRONMENT_PROPS, drawGroundShadow, WorldRenderer } from './WorldRenderer.js';
import { KingRenderer } from './KingRenderer.js';
import { UnitRenderer } from './UnitRenderer.js';
import { HudRenderer } from './HudRenderer.js';

export class Renderer25D {
    constructor(width, height, artBank) {
        this.width = width;
        this.height = height;
        this.artBank = artBank;
        this.shakeTime = 0;
        this.shakeIntensity = 0;

        this.worldRenderer = new WorldRenderer(height, artBank);
        this.kingRenderer = new KingRenderer();
        this.unitRenderer = new UnitRenderer(artBank);
        this.hudRenderer = new HudRenderer(width, height);
    }

    isSurrenderClicked(logicalX, logicalY) {
        return this.hudRenderer.isSurrenderClicked(logicalX, logicalY);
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
        this.worldRenderer.drawGateThreshold(ctx, session.wall);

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

        // 4. Télégraphes & traînées de flammes pourpres au sol
        if (session.fireTrails) {
            for (const tr of session.fireTrails) {
                this._drawFireTrail(ctx, tr, session.time);
            }
        }
        for (const tel of session.telegraphs) {
            this._drawTelegraph(ctx, tel);
        }

        // 5. Emplacements de construction
        this.worldRenderer.drawBuildingPads(ctx, session);

        // 6. Pièces d'or animées au sol
        for (const coin of session.coinsOnGround) {
            this._drawCoin(ctx, coin, session.time);
        }

        // 7. Tri en profondeur (Y-Sorting)
        const renderables = [];

        this.worldRenderer.pushWallRenderables(ctx, session, renderables);

        for (const prop of ENVIRONMENT_PROPS) {
            renderables.push({
                y: prop.y,
                draw: () => this.worldRenderer.drawProp(ctx, prop)
            });
        }

        for (const plot of session.plots) {
            if (plot.building) {
                renderables.push({
                    y: plot.y,
                    draw: () => this.worldRenderer.drawBuilding(ctx, plot, session)
                });
            }
        }

        renderables.push({
            y: session.king.y,
            draw: () => this.kingRenderer.drawKing(ctx, session.king, session.time)
        });

        for (const soldier of session.soldiers) {
            renderables.push({
                y: soldier.y,
                draw: () => this.unitRenderer.drawSoldier(ctx, soldier, session.time)
            });
        }

        for (const enemy of session.enemies) {
            renderables.push({
                y: enemy.y,
                draw: () => this.unitRenderer.drawEnemy(ctx, enemy, session.time)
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
        this.hudRenderer.drawPrepOverlay(ctx, session);

        // 11. Textes flottants & Roue holographique
        this._drawFloatingTexts(ctx, session.floatingTexts);

        for (const plot of session.plots) {
            const buttons = session.getHologramButtons(plot);
            if (buttons.length > 0) {
                this.hudRenderer.drawHologramWheel(ctx, buttons);
            }
        }

        // 12. HUD Moderne Forgé
        this.hudRenderer.drawHUD(ctx, session);

        ctx.restore();
    }

    _drawFireTrail(ctx, tr, time) {
        const lifeRatio = Math.max(0, Math.min(1, tr.life / tr.maxLife));
        const pulse = 0.85 + 0.15 * Math.sin(time * 18 + tr.x * 0.1);
        ctx.save();
        ctx.translate(Math.round(tr.x), Math.round(tr.y));
        ctx.scale(1, PERSPECTIVE_Y);

        ctx.beginPath();
        ctx.arc(0, 0, tr.radius * pulse, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(147, 51, 234, ${lifeRatio * 0.34})`;
        ctx.fill();

        ctx.beginPath();
        ctx.arc(0, 0, tr.radius * 0.6 * pulse, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(244, 63, 94, ${lifeRatio * 0.42})`;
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
        ctx.fillStyle = tel.isAlly ? 'rgba(56, 189, 248, 0.14)' : 'rgba(244, 63, 94, 0.14)';
        ctx.fill();
        ctx.lineWidth = 2.5;
        ctx.strokeStyle = tel.isAlly ? 'rgba(103, 232, 249, 0.85)' : 'rgba(251, 146, 60, 0.85)';
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(0, 0, tel.radius * ratio, 0, Math.PI * 2);
        ctx.fillStyle = tel.isAlly ? 'rgba(56, 189, 248, 0.34)' : 'rgba(251, 146, 60, 0.34)';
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
                if (a.projectileStyle === 'fireball') {
                    ctx.fillStyle = 'rgba(251, 146, 60, 0.35)';
                    ctx.fillRect(-16, -3, 12, 6);
                    ctx.fillStyle = '#f43f5e';
                    ctx.fillRect(-6, -4, 12, 8);
                    ctx.fillStyle = '#fde047';
                    ctx.fillRect(-3, -2, 8, 4);
                } else if (a.projectileStyle === 'poison') {
                    ctx.fillStyle = 'rgba(74, 222, 128, 0.35)';
                    ctx.fillRect(-16, -2, 12, 4);
                    ctx.fillStyle = '#166534';
                    ctx.fillRect(-6, -3, 11, 6);
                    ctx.fillStyle = '#a3e635';
                    ctx.fillRect(-2, -2, 7, 4);
                } else {
                    ctx.fillStyle = 'rgba(192, 132, 252, 0.35)';
                    ctx.fillRect(-16, -1, 10, 2);
                    ctx.fillStyle = '#f3ead8';
                    ctx.fillRect(-6, -1, 12, 2);
                    ctx.fillStyle = '#67e8f9';
                    ctx.fillRect(5, -2, 4, 4);
                    ctx.fillStyle = '#c084fc';
                    ctx.fillRect(-8, -2, 3, 4);
                }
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
        drawGroundShadow(ctx, coin.x, coin.y, 6);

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

        for (const soldier of session.soldiers) {
            if (soldier.unitType === 'kamikaze') {
                this._drawGlowSprite(ctx, 'glow_danger', soldier.x, soldier.y - 28, 0.6);
            } else if (soldier.unitType === 'summoner') {
                this._drawGlowSprite(ctx, 'glow_magic', soldier.x, soldier.y - 30, 0.5);
            } else if (soldier.unitType === 'mortar') {
                this._drawGlowSprite(ctx, 'glow_warm', soldier.x, soldier.y - 30, 0.5);
            }
        }

        for (const enemy of session.enemies) {
            const arch = enemy.archetype || enemy.type;
            if (arch === 'bomber' || enemy.type === 'goblin_bomber' || enemy.type === 'saboteur') {
                this._drawGlowSprite(ctx, 'glow_danger', enemy.x, enemy.y - 34, 0.65);
            } else if (enemy.glowType) {
                this._drawGlowSprite(ctx, enemy.glowType, enemy.x, enemy.y - 34, enemy.glowScale || 0.75);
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
}