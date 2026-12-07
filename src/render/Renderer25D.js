import { i18n } from '../i18n/locales.js';

const PERSPECTIVE_Y = 0.65;

export class Renderer25D {
    constructor(width, height) {
        this.width = width;
        this.height = height;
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

        if (this.shakeTime > 0) {
            const dx = (Math.random() - 0.5) * 2 * this.shakeIntensity;
            const dy = (Math.random() - 0.5) * 2 * this.shakeIntensity;
            ctx.translate(dx, dy);
        }

        // 1. Terrain 2.5D
        this._drawTerrain(ctx, session);

        // 2. Télégraphes au sol (Attaques du Boss)
        for (const tel of session.telegraphs) {
            this._drawTelegraph(ctx, tel);
        }

        // 3. Emplacements au sol
        this._drawBuildingPads(ctx, session);

        // 4. Pièces au sol
        for (const coin of session.coinsOnGround) {
            this._drawCoin(ctx, coin);
        }

        // 5. Tri en profondeur (Y-Sorting)
        const renderables = [];

        renderables.push({
            y: session.wall.gateTopY - 10,
            draw: () => this._drawWallSegment(ctx, session.wall.x, 76, session.wall.gateTopY, session.wall, true)
        });
        renderables.push({
            y: session.wall.gateBottomY + 10,
            draw: () => this._drawWallSegment(ctx, session.wall.x, session.wall.gateBottomY, this.height - 28, session.wall, false)
        });
        renderables.push({
            y: (session.wall.gateTopY + session.wall.gateBottomY) * 0.5,
            draw: () => this._drawMagicGate(ctx, session.wall, session.time)
        });

        // Bâtiments construits sur les emplacements
        for (const plot of session.plots) {
            if (plot.building) {
                renderables.push({
                    y: plot.y,
                    draw: () => this._drawBuilding(ctx, plot, session)
                });
            }
        }

        // Le Roi
        renderables.push({
            y: session.king.y,
            draw: () => this._drawKing(ctx, session.king, session.time)
        });

        // Soldats alliés
        for (const soldier of session.soldiers) {
            renderables.push({
                y: soldier.y,
                draw: () => this._drawSoldier(ctx, soldier, session.time)
            });
        }

        // Ennemis & Boss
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

        // 6. Flèches, coups d'épée, particules & textes flottants
        this._drawArrows(ctx, session.arrows);
        this._drawSlashEffects(ctx, session.slashes);
        this._drawParticles(ctx, session.particles);
        this._drawFloatingTexts(ctx, session.floatingTexts);

        // 7. Roue holographique de construction au premier plan si le Roi est sur un pad vide
        for (const plot of session.plots) {
            const buttons = session.getHologramButtons(plot);
            if (buttons.length > 0) {
                this._drawHologramWheel(ctx, buttons, session.coins);
            }
        }

        // 8. Interface HUD
        this._drawHUD(ctx, session);

        ctx.restore();
    }

    _drawTerrain(ctx, session) {
        const wallX = session.wall.x;

        const villageGrad = ctx.createLinearGradient(0, 0, wallX, this.height);
        villageGrad.addColorStop(0, '#2c4c3b');
        villageGrad.addColorStop(1, '#1f382b');
        ctx.fillStyle = villageGrad;
        ctx.fillRect(0, 0, wallX, this.height);

        ctx.fillStyle = '#3c464f';
        ctx.fillRect(85, (session.wall.gateTopY + session.wall.gateBottomY) * 0.5 - 26, wallX - 85, 52);

        const wasteGrad = ctx.createLinearGradient(wallX, 0, this.width, this.height);
        wasteGrad.addColorStop(0, '#2a242b');
        wasteGrad.addColorStop(1, '#1b171d');
        ctx.fillStyle = wasteGrad;
        ctx.fillRect(wallX, 0, this.width - wallX, this.height);

        ctx.strokeStyle = 'rgba(255, 255, 255, 0.03)';
        ctx.lineWidth = 1;
        for (let y = 110; y < this.height; y += 75) {
            ctx.beginPath();
            ctx.moveTo(0, y);
            ctx.lineTo(this.width, y);
            ctx.stroke();
        }
    }

    _drawBuildingPads(ctx, session) {
        for (const plot of session.plots) {
            ctx.save();
            ctx.translate(plot.x, plot.y);
            ctx.scale(1, PERSPECTIVE_Y);

            ctx.beginPath();
            ctx.arc(0, 0, plot.radius, 0, Math.PI * 2);
            ctx.fillStyle = plot.unlocked ? 'rgba(20, 28, 24, 0.65)' : 'rgba(15, 18, 22, 0.35)';
            ctx.fill();

            ctx.lineWidth = 3;
            if (plot.unlocked) {
                ctx.strokeStyle = plot.hovered ? '#ffd166' : 'rgba(255, 209, 102, 0.45)';
                ctx.stroke();

                // Jauge circulaire d'amélioration
                if (plot.upgradeProgress > 0) {
                    ctx.beginPath();
                    ctx.arc(0, 0, plot.radius + 6, -Math.PI * 0.5, -Math.PI * 0.5 + Math.PI * 2 * plot.upgradeProgress);
                    ctx.strokeStyle = '#48cae4';
                    ctx.lineWidth = 5;
                    ctx.stroke();
                }
            } else {
                ctx.setLineDash([8, 8]);
                ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
                ctx.stroke();
                ctx.setLineDash([]);
            }
            ctx.restore();

            if (!plot.building) {
                ctx.font = '600 11px system-ui, sans-serif';
                ctx.textAlign = 'center';
                ctx.fillStyle = plot.unlocked ? 'rgba(255, 209, 102, 0.7)' : 'rgba(255, 255, 255, 0.25)';
                ctx.fillText(plot.unlocked ? i18n.t('plotEmpty') : i18n.t('plotLocked'), plot.x, plot.y + 4);
            }
        }
    }

    _drawBuilding(ctx, plot, session) {
        const b = plot.building;
        const styles = {
            mine: { radius: 26, heightZ: 34, top: '#ffd166', body: '#b07d1a', accent: '#fff3b0' },
            barracks: { radius: 28, heightZ: 42, top: '#4ea8de', body: '#1d4e89', accent: '#caf0f8' },
            tower: { radius: 22, heightZ: 64, top: '#90e0ef', body: '#4a5759', accent: '#ffd166' },
            mason: { radius: 26, heightZ: 36, top: '#74c69d', body: '#2d6a4f', accent: '#d8f3dc' }
        };
        const st = styles[b.type] || styles.mine;

        this._drawExtrudedCylinder(ctx, plot.x, plot.y, st.radius, st.heightZ, st);

        // Badge de niveau et coût du prochain upgrade au-dessus du bâtiment
        const isMax = b.level >= session.maxBuildingLevel;
        const badgeText = isMax
            ? `Lv.${b.level} (${i18n.t('maxLvl')})`
            : `Lv.${b.level} • ${session.getBuildingCost(b.type, b.level + 1)}●`;

        ctx.font = '700 11px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = 'rgba(11, 14, 20, 0.78)';
        ctx.fillRect(plot.x - 42, plot.y - st.heightZ - 26, 84, 16);
        ctx.fillStyle = isMax ? '#52b788' : '#ffd166';
        ctx.fillText(badgeText, plot.x, plot.y - st.heightZ - 14);
    }

    _drawHologramWheel(ctx, buttons, currentCoins) {
        for (const btn of buttons) {
            const affordable = currentCoins >= btn.cost;
            ctx.save();
            ctx.beginPath();
            ctx.arc(btn.x, btn.y, btn.radius, 0, Math.PI * 2);
            ctx.fillStyle = affordable ? 'rgba(22, 29, 42, 0.94)' : 'rgba(22, 24, 30, 0.85)';
            ctx.fill();
            ctx.lineWidth = 2.5;
            ctx.strokeStyle = affordable ? btn.color : '#495057';
            ctx.stroke();

            ctx.font = '700 13px system-ui, sans-serif';
            ctx.textAlign = 'center';
            ctx.fillStyle = affordable ? '#ffffff' : '#6c757d';
            ctx.fillText(btn.icon, btn.x, btn.y - 2);

            ctx.font = '700 10px system-ui, sans-serif';
            ctx.fillStyle = affordable ? '#ffd166' : '#ff4d6d';
            ctx.fillText(`${btn.cost}●`, btn.x, btn.y + 13);
            ctx.restore();
        }
    }

    _drawWallSegment(ctx, x, yStart, yEnd, wall, isTop) {
        const heightZ = 56;
        const thickness = 34;
        const segH = yEnd - yStart;
        if (segH <= 0) return;

        const flash = wall.hitFlash > 0;

        ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
        ctx.fillRect(x + thickness * 0.5, yStart + 6, 26, segH);

        ctx.fillStyle = flash ? '#ffccd5' : '#5c6672';
        ctx.fillRect(x - thickness * 0.5, yStart - heightZ, thickness, segH + heightZ);

        ctx.fillStyle = flash ? '#ffb3c1' : '#434b54';
        ctx.fillRect(x + thickness * 0.5 - 8, yStart - heightZ, 8, segH + heightZ);

        ctx.fillStyle = '#8b96a3';
        ctx.fillRect(x - thickness * 0.5, yStart - heightZ, thickness, segH);

        ctx.fillStyle = '#a4afb9';
        for (let cy = yStart + 10; cy < yEnd - 18; cy += 36) {
            ctx.fillRect(x + thickness * 0.5 - 10, cy - heightZ - 8, 10, 18);
        }

        const pillarY = isTop ? yEnd - 12 : yStart + 12;
        this._drawExtrudedCylinder(ctx, x, pillarY, 24, heightZ + 14, {
            top: '#9aa5b1',
            body: '#525b66',
            accent: '#ffd166'
        });
    }

    _drawMagicGate(ctx, wall, time) {
        const pulse = 0.75 + Math.sin(time * 5) * 0.2;
        const gateH = wall.gateBottomY - wall.gateTopY;

        ctx.fillStyle = 'rgba(72, 202, 228, 0.18)';
        ctx.fillRect(wall.x - 16, wall.gateTopY, 32, gateH);

        const grad = ctx.createLinearGradient(wall.x - 10, wall.gateTopY, wall.x + 10, wall.gateTopY);
        grad.addColorStop(0, `rgba(72, 202, 228, ${0.15 * pulse})`);
        grad.addColorStop(0.5, `rgba(144, 224, 239, ${0.55 * pulse})`);
        grad.addColorStop(1, `rgba(72, 202, 228, ${0.15 * pulse})`);

        ctx.fillStyle = grad;
        ctx.fillRect(wall.x - 6, wall.gateTopY - 42, 12, gateH + 42);
    }

    _drawKing(ctx, king, time) {
        for (const ghost of king.dashGhosts) {
            ctx.save();
            ctx.globalAlpha = ghost.alpha * 0.45;
            this._drawExtrudedCylinder(ctx, ghost.x, ghost.y, 18, 38, {
                top: '#48cae4',
                body: '#0096c7',
                accent: '#ffd166'
            });
            ctx.restore();
        }

        ctx.save();
        ctx.translate(king.x, king.y);
        ctx.scale(1, PERSPECTIVE_Y);
        ctx.beginPath();
        ctx.arc(0, 0, king.attackRange, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.restore();

        const bob = Math.sin(time * 10) * (king.isMoving ? 2.5 : 0.6);
        const flash = king.hitFlash > 0;

        ctx.fillStyle = '#d62828';
        ctx.beginPath();
        ctx.ellipse(king.x - king.facingX * 8, king.y - 16 + bob, 14, 18, 0, 0, Math.PI * 2);
        ctx.fill();

        this._drawExtrudedCylinder(ctx, king.x, king.y, 18, 38 + bob, {
            top: flash ? '#ff4d6d' : '#f8f9fa',
            body: flash ? '#c9184a' : '#3a86ff',
            accent: '#ffd166'
        });

        ctx.fillStyle = '#ffd166';
        ctx.beginPath();
        ctx.arc(king.x, king.y - 42 - bob, 7, 0, Math.PI * 2);
        ctx.fill();

        const swordAngle = Math.atan2(king.facingY, king.facingX);
        const handX = king.x + Math.cos(swordAngle) * 18;
        const handY = king.y - 20 + Math.sin(swordAngle) * 12;

        ctx.save();
        ctx.translate(handX, handY);
        ctx.rotate(swordAngle + king.swordSwingOffset);
        ctx.fillStyle = '#e0fbfc';
        ctx.fillRect(0, -3, 28, 6);
        ctx.fillStyle = '#ffd166';
        ctx.fillRect(-2, -7, 5, 14);
        ctx.restore();
    }

    _drawSoldier(ctx, soldier, time) {
        const bob = Math.sin(time * 9 + soldier.x) * 1.5;
        const flash = soldier.hitFlash > 0;

        this._drawExtrudedCylinder(ctx, soldier.x, soldier.y, 13, 30 + bob, {
            top: flash ? '#ffffff' : '#90e0ef',
            body: flash ? '#ffffff' : '#0077b6',
            accent: '#caf0f8'
        });

        // Bouclier frontal
        ctx.fillStyle = '#adb5bd';
        ctx.fillRect(soldier.x + 8, soldier.y - 22, 6, 14);
    }

    _drawEnemy(ctx, enemy, time) {
        const wobble = Math.sin(time * 8 + enemy.x) * 1.5;
        const flash = enemy.hitFlash > 0;

        const paletteByType = {
            goblin: { top: '#80ed99', body: '#38b000', accent: '#004b23' },
            brute: { top: '#ff758f', body: '#a4133c', accent: '#590d22' },
            saboteur: { top: '#ffbe0b', body: '#fb5607', accent: '#370617' },
            boss: { top: '#c77dff', body: '#5a189a', accent: '#ffd166' }
        };
        const pal = paletteByType[enemy.type] || paletteByType.goblin;

        this._drawExtrudedCylinder(ctx, enemy.x, enemy.y, enemy.radius, enemy.height + wobble, {
            top: flash ? '#ffffff' : pal.top,
            body: flash ? '#ffffff' : pal.body,
            accent: pal.accent
        });

        // Couronne sombre du Boss
        if (enemy.type === 'boss') {
            ctx.fillStyle = '#ffd166';
            ctx.beginPath();
            ctx.arc(enemy.x, enemy.y - enemy.height - 10, 12, 0, Math.PI * 2);
            ctx.fill();
        }

        if (enemy.hp < enemy.maxHp && enemy.type !== 'boss') {
            const barW = 32;
            const ratio = Math.max(0, enemy.hp / enemy.maxHp);
            ctx.fillStyle = 'rgba(0,0,0,0.6)';
            ctx.fillRect(enemy.x - barW * 0.5, enemy.y - enemy.height - 18, barW, 4);
            ctx.fillStyle = '#ff4d6d';
            ctx.fillRect(enemy.x - barW * 0.5, enemy.y - enemy.height - 18, barW * ratio, 4);
        }
    }

    _drawTelegraph(ctx, tel) {
        const ratio = Math.min(1, tel.elapsed / tel.duration);
        ctx.save();
        ctx.translate(tel.x, tel.y);
        ctx.scale(1, PERSPECTIVE_Y);

        ctx.beginPath();
        ctx.arc(0, 0, tel.radius, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255, 77, 109, 0.16)';
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = 'rgba(255, 77, 109, 0.7)';
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(0, 0, tel.radius * ratio, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(255, 77, 109, 0.35)';
        ctx.fill();
        ctx.restore();
    }

    _drawArrows(ctx, arrows) {
        ctx.strokeStyle = '#e0fbfc';
        ctx.lineWidth = 2.5;
        for (const a of arrows) {
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(a.x - 12, a.y - 3);
            ctx.stroke();
        }
    }

    _drawCoin(ctx, coin) {
        ctx.save();
        ctx.translate(coin.x, coin.y);
        ctx.scale(1, PERSPECTIVE_Y);
        ctx.fillStyle = 'rgba(0,0,0,0.35)';
        ctx.beginPath();
        ctx.arc(2, 4, 7, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#ffd166';
        ctx.beginPath();
        ctx.arc(0, 0, 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#f77f00';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.restore();
    }

    _drawExtrudedCylinder(ctx, x, y, radius, heightZ, colors) {
        ctx.save();
        ctx.translate(x + 4, y + 3);
        ctx.scale(1, PERSPECTIVE_Y);
        ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
        ctx.beginPath();
        ctx.arc(0, 0, radius * 1.05, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        ctx.fillStyle = colors.body;
        ctx.fillRect(x - radius, y - heightZ, radius * 2, heightZ);

        ctx.save();
        ctx.translate(x, y);
        ctx.scale(1, PERSPECTIVE_Y);
        ctx.beginPath();
        ctx.arc(0, 0, radius, 0, Math.PI);
        ctx.fill();
        ctx.restore();

        ctx.save();
        ctx.translate(x, y - heightZ);
        ctx.scale(1, PERSPECTIVE_Y);
        ctx.fillStyle = colors.top;
        ctx.beginPath();
        ctx.arc(0, 0, radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.lineWidth = 2;
        ctx.strokeStyle = colors.accent;
        ctx.stroke();
        ctx.restore();
    }

    _drawSlashEffects(ctx, slashes) {
        for (const s of slashes) {
            ctx.save();
            ctx.translate(s.x, s.y - 16);
            ctx.scale(1, PERSPECTIVE_Y);
            ctx.rotate(s.angle);
            ctx.beginPath();
            ctx.arc(0, 0, s.radius, -0.85, 0.85);
            ctx.strokeStyle = `rgba(224, 251, 252, ${s.alpha})`;
            ctx.lineWidth = 10 * s.alpha;
            ctx.lineCap = 'round';
            ctx.stroke();
            ctx.restore();
        }
    }

    _drawParticles(ctx, particles) {
        for (const p of particles) {
            ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
            ctx.fillStyle = p.color;
            ctx.fillRect(p.x - p.size * 0.5, p.y - p.size * 0.5, p.size, p.size);
        }
        ctx.globalAlpha = 1;
    }

    _drawFloatingTexts(ctx, texts) {
        ctx.font = '800 13px system-ui, sans-serif';
        ctx.textAlign = 'center';
        for (const ft of texts) {
            ctx.globalAlpha = Math.max(0, ft.life / ft.maxLife);
            ctx.fillStyle = ft.color;
            ctx.fillText(ft.text, ft.x, ft.y);
        }
        ctx.globalAlpha = 1;
    }

    _drawHUD(ctx, session) {
        ctx.fillStyle = 'rgba(11, 14, 20, 0.78)';
        ctx.fillRect(0, 0, this.width, 54);

        ctx.font = '700 15px system-ui, sans-serif';
        ctx.textBaseline = 'middle';

        // Niveau & Couronnes permanentes
        ctx.textAlign = 'left';
        ctx.fillStyle = '#f8f9fa';
        ctx.fillText(`${i18n.t('level')} ${session.level}`, 20, 27);

        ctx.fillStyle = '#ffd166';
        ctx.fillText(`● ${session.coins}`, 125, 27);

        // Barre de vie du Roi
        this._drawBar(ctx, 210, 16, 155, 22, session.king.hp / session.king.maxHp, '#3a86ff', i18n.t('king'));

        // Barre de vie de la Muraille
        this._drawBar(ctx, 380, 16, 155, 22, session.wall.hp / session.wall.maxHp, '#8b96a3', i18n.t('wall'));

        // Chronomètre 60s OU Barre de vie du Boss
        if (session.bossRef && session.bossRef.hp > 0) {
            this._drawBar(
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
            this._drawBar(ctx, 560, 16, 360, 22, timeRatio, '#ff9f1c', timeLabel);
        }

        // Jauge de Dash
        const dashReady = session.king.dashCooldownTimer <= 0;
        const dashRatio = dashReady ? 1 : 1 - session.king.dashCooldownTimer / session.king.dashCooldown;
        this._drawBar(
            ctx,
            this.width - 230,
            16,
            210,
            22,
            dashRatio,
            dashReady ? '#48cae4' : '#495057',
            dashReady ? i18n.t('dashReady') : i18n.t('dashCooldown')
        );

        // Alerte visuelle d'arrivée du Boss
        if (session.bossBannerTimer > 0) {
            ctx.font = '900 32px system-ui, sans-serif';
            ctx.textAlign = 'center';
            ctx.fillStyle = '#ff4d6d';
            ctx.fillText(i18n.t('bossIncoming'), this.width * 0.5, 115);
        }

        // Contrôles en bas d'écran
        ctx.font = '500 12px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
        const hintKey = session.isTouchDevice ? 'controlsMobile' : 'controlsDesktop';
        ctx.fillText(i18n.t(hintKey), this.width * 0.5, this.height - 14);
    }

    _drawBar(ctx, x, y, w, h, ratio, color, label) {
        const clamped = Math.max(0, Math.min(1, ratio));
        ctx.fillStyle = 'rgba(255, 255, 255, 0.1)';
        ctx.fillRect(x, y, w, h);

        ctx.fillStyle = color;
        ctx.fillRect(x, y, w * clamped, h);

        ctx.font = '700 11px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#ffffff';
        ctx.fillText(label, x + w * 0.5, y + h * 0.5 + 1);
    }
}