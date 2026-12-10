import { i18n } from '../i18n/locales.js';

export class HudRenderer {
    constructor(width, height) {
        this.width = width;
        this.height = height;
        this.surrenderBtnRect = { x: 1068, y: 11, w: 142, h: 32 };
    }

    isSurrenderClicked(x, y) {
        const b = this.surrenderBtnRect;
        return x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h;
    }

    drawPrepOverlay(ctx, session) {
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

        ctx.fillStyle = 'rgba(10, 11, 18, 0.55)';
        ctx.fillRect(bx + 4, by + 5, boxW, boxH);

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

        ctx.font = '800 13px monospace';
        ctx.fillStyle = '#12111a';
        ctx.fillText(titleText, centerX + 1, by + 22);
        ctx.fillStyle = '#fde047';
        ctx.fillText(titleText, centerX, by + 21);

        const timerStr = `00:${secs < 10 ? '0' : ''}${secs}`;
        ctx.font = '900 34px monospace';
        ctx.fillStyle = '#12111a';
        ctx.fillText(timerStr, centerX + 2, by + 55);
        ctx.fillStyle = isUrgent
            ? (pulse > 0.5 ? '#f43f5e' : '#fb923c')
            : '#fff8eb';
        ctx.fillText(timerStr, centerX, by + 53);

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

    drawHologramWheel(ctx, buttons) {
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

    drawHUD(ctx, session) {
        // Bandeau supérieur royal forgé
        ctx.fillStyle = 'rgba(10, 11, 18, 0.55)';
        ctx.fillRect(0, 54, this.width, 4);

        ctx.fillStyle = '#12111a';
        ctx.fillRect(0, 0, this.width, 55);

        ctx.fillStyle = '#181b26';
        ctx.fillRect(0, 0, this.width, 51);

        ctx.fillStyle = '#222736';
        ctx.fillRect(0, 2, this.width, 22);

        // Liseré or & acier inférieur
        ctx.fillStyle = '#334155';
        ctx.fillRect(0, 50, this.width, 2);
        ctx.fillStyle = '#ca8a04';
        ctx.fillRect(0, 52, this.width, 2);
        ctx.fillStyle = '#fde047';
        ctx.fillRect(0, 52, this.width, 1);

        ctx.textBaseline = 'middle';

        // 1. Badge Niveau (avec blason couronne)
        this._drawRoyalBadge(ctx, 14, 10, 92, 33, '#1d2436', '#4a5366', '#64748b');
        this._drawMiniCrownIcon(ctx, 24, 22);
        ctx.font = '900 13px monospace';
        ctx.textAlign = 'left';
        ctx.fillStyle = '#12111a';
        ctx.fillText(`${i18n.t('level')} ${session.level}`, 43, 28);
        ctx.fillStyle = '#fff8eb';
        ctx.fillText(`${i18n.t('level')} ${session.level}`, 42, 27);

        // 2. Bourse d'or (Golds)
        this._drawRoyalBadge(ctx, 114, 10, 88, 33, '#262018', '#ca8a04', '#fde047');
        this._drawMiniCoinIcon(ctx, 128, 26);
        ctx.font = '900 14px monospace';
        ctx.textAlign = 'left';
        ctx.fillStyle = '#12111a';
        ctx.fillText(`${session.coins}`, 142, 28);
        ctx.fillStyle = '#fde047';
        ctx.fillText(`${session.coins}`, 141, 27);

        // 3. Couronnes gagnées durant la run
        const runCrowns = typeof session.getRunCrowns === 'function'
            ? session.getRunCrowns()
            : Math.max(0, Math.round(session.crownScoreFromKills || 0));
        this._drawRoyalBadge(ctx, 210, 10, 88, 33, '#262018', '#ca8a04', '#fde047');
        this._drawMiniCrownIcon(ctx, 222, 22);
        ctx.font = '900 14px monospace';
        ctx.textAlign = 'left';
        ctx.fillStyle = '#12111a';
        ctx.fillText(`${runCrowns}`, 242, 28);
        ctx.fillStyle = '#fde047';
        ctx.fillText(`${runCrowns}`, 241, 27);

        // 4. Jauge d'invocation des troupes (Spawn)
        const spawnRatio = session.unitSpawnTimer / session.unitSpawnInterval;
        const spawnSecs = Math.max(0, session.unitSpawnInterval - session.unitSpawnTimer).toFixed(1);
        this._drawIconProgressBar(ctx, {
            x: 306,
            y: 11,
            w: 154,
            h: 31,
            ratio: spawnRatio,
            darkColor: '#14532d',
            midColor: '#16a34a',
            brightColor: '#4ade80',
            borderColor: '#22c55e',
            iconType: 'sword',
            label: `${i18n.t('spawnBar')} ${spawnSecs}s`
        });

        // 5. Jauge de résistance de la Muraille
        const wallRatio = Math.max(0, Math.min(1, session.wall.hp / session.wall.maxHp));
        const wallColors = wallRatio > 0.5
            ? { dark: '#334155', mid: '#64748b', bright: '#cbd5e1', border: '#94a3b8' }
            : wallRatio > 0.25
                ? { dark: '#78350f', mid: '#d97706', bright: '#fbbf24', border: '#f59e0b' }
                : { dark: '#7f1d1d', mid: '#dc2626', bright: '#f87171', border: '#ef4444' };

        this._drawIconProgressBar(ctx, {
            x: 468,
            y: 11,
            w: 162,
            h: 31,
            ratio: wallRatio,
            darkColor: wallColors.dark,
            midColor: wallColors.mid,
            brightColor: wallColors.bright,
            borderColor: wallColors.border,
            iconType: 'shield',
            label: `${i18n.t('wall')} ${Math.ceil(session.wall.hp)}`
        });

        // 6. Barre centrale de Vague / Mobs / Boss
        const mobsKilled = session.mobsKilled ?? session.kills;
        const totalMobs = session.totalWaveEnemies;
        const mobCounterText = `MOBS ${mobsKilled}/${totalMobs}`;

        if (session.bossRef && session.bossRef.hp > 0) {
            this._drawIconProgressBar(ctx, {
                x: 640,
                y: 10,
                w: 416,
                h: 33,
                ratio: session.bossRef.hp / session.bossRef.maxHp,
                darkColor: '#4c1d95',
                midColor: '#9333ea',
                brightColor: '#e879f9',
                borderColor: '#c084fc',
                iconType: 'boss',
                label: `${i18n.t('boss')} ${Math.ceil(session.bossRef.hp)}/${Math.ceil(session.bossRef.maxHp)}  •  ${mobCounterText}`
            });
        } else {
            const prepDuration = session.prepDuration || 0;
            const waveTime = Math.max(0, session.time - prepDuration);
            const remaining = Math.max(0, session.levelDuration - waveTime);
            const secs = Math.ceil(remaining);
            const mins = Math.floor(secs / 60);
            const remSecs = secs % 60;
            const timeStr = `${mins < 10 ? '0' : ''}${mins}:${remSecs < 10 ? '0' : ''}${remSecs}`;

            const barRatio = remaining > 0
                ? 1 - remaining / session.levelDuration
                : Math.min(1, mobsKilled / Math.max(1, totalMobs));

            const barLabel = session.hasBoss
                ? remaining > 0
                    ? `${timeStr}  •  ${mobCounterText}  →  ${i18n.t('boss')}`
                    : `${mobCounterText}`
                : remaining > 0
                    ? `${timeStr}  •  ${mobCounterText}`
                    : `${mobCounterText}`;

            this._drawIconProgressBar(ctx, {
                x: 640,
                y: 11,
                w: 416,
                h: 31,
                ratio: barRatio,
                darkColor: '#881337',
                midColor: '#e11d48',
                brightColor: '#fb923c',
                borderColor: '#ca8a04',
                iconType: 'boss',
                label: barLabel
            });
        }

        // 7. Bouton Capituler (Surrender -> menu des améliorations)
        this._drawSurrenderButton(ctx);

        // Bannière d'arrivée du Boss
        if (session.bossBannerTimer > 0) {
            const bw = 420;
            const bx = Math.round(this.width * 0.5 - bw * 0.5);
            this._drawRoyalBadge(ctx, bx, 88, bw, 46, 'rgba(18, 17, 26, 0.94)', '#ca8a04', '#fde047');
            ctx.font = '900 26px monospace';
            ctx.textAlign = 'center';
            ctx.fillStyle = '#12111a';
            ctx.fillText(i18n.t('bossIncoming'), this.width * 0.5 + 2, 113);
            ctx.fillStyle = '#fde047';
            ctx.fillText(i18n.t('bossIncoming'), this.width * 0.5, 111);
        }

        // Aide contrôles en bas
        ctx.font = '600 11px monospace';
        ctx.textAlign = 'center';
        const hintKey = session.isTouchDevice ? 'controlsMobile' : 'controlsDesktop';
        const hintText = i18n.t(hintKey);
        ctx.fillStyle = '#12111a';
        ctx.fillText(hintText, this.width * 0.5 + 1, this.height - 12);
        ctx.fillStyle = 'rgba(255, 248, 235, 0.68)';
        ctx.fillText(hintText, this.width * 0.5, this.height - 13);
    }

    _drawSurrenderButton(ctx) {
        const b = this.surrenderBtnRect;

        // Ombre portée
        ctx.fillStyle = '#0a0b12';
        ctx.fillRect(b.x, b.y + 2, b.w, b.h);

        // Fond bordeaux forgé
        ctx.fillStyle = '#4c1122';
        ctx.fillRect(b.x, b.y, b.w, b.h);

        // Reflet supérieur
        ctx.fillStyle = '#7f1d3a';
        ctx.fillRect(b.x + 2, b.y + 2, b.w - 4, Math.round(b.h * 0.44));

        // Bordure double
        ctx.strokeStyle = '#12111a';
        ctx.lineWidth = 2;
        ctx.strokeRect(b.x - 1, b.y - 1, b.w + 2, b.h + 2);

        ctx.strokeStyle = '#fb7185';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(b.x, b.y, b.w, b.h);

        // Icône drapeau blanc de capitulation
        const fx = b.x + 14;
        const fy = b.y + 8;
        ctx.fillStyle = '#12111a';
        ctx.fillRect(fx, fy, 3, 17);
        ctx.fillStyle = '#fde047';
        ctx.fillRect(fx + 1, fy, 2, 16);

        ctx.fillStyle = '#12111a';
        ctx.fillRect(fx + 3, fy + 1, 11, 9);
        ctx.fillStyle = '#fff8eb';
        ctx.fillRect(fx + 3, fy + 2, 9, 7);
        ctx.fillStyle = '#cbd5e1';
        ctx.fillRect(fx + 8, fy + 3, 4, 6);

        // Texte SURRENDER
        ctx.font = '800 12px monospace';
        ctx.textAlign = 'left';
        ctx.fillStyle = '#12111a';
        ctx.fillText(i18n.t('surrender'), b.x + 32, b.y + b.h * 0.5 + 2);
        ctx.fillStyle = '#fff8eb';
        ctx.fillText(i18n.t('surrender'), b.x + 31, b.y + b.h * 0.5 + 1);
    }

    _drawRoyalBadge(ctx, x, y, w, h, fill, border, topAccent) {
        ctx.fillStyle = '#0a0b12';
        ctx.fillRect(x, y + 2, w, h);

        ctx.fillStyle = fill;
        ctx.fillRect(x, y, w, h);

        ctx.strokeStyle = '#12111a';
        ctx.lineWidth = 2;
        ctx.strokeRect(x - 1, y - 1, w + 2, h + 2);

        ctx.strokeStyle = border;
        ctx.lineWidth = 1.5;
        ctx.strokeRect(x, y, w, h);

        ctx.fillStyle = topAccent;
        ctx.fillRect(x + 2, y + 1, w - 4, 2);

        // Rivets d'angle
        ctx.fillStyle = topAccent;
        ctx.fillRect(x + 3, y + 3, 2, 2);
        ctx.fillRect(x + w - 5, y + 3, 2, 2);
    }

    _drawIconProgressBar(ctx, opts) {
        const {
            x, y, w, h, ratio,
            darkColor, midColor, brightColor, borderColor,
            iconType, label
        } = opts;

        const clamped = Math.max(0, Math.min(1, ratio));
        const iconBoxW = 28;
        const barX = x + iconBoxW;
        const barW = w - iconBoxW;
        const innerW = barW - 4;
        const fillW = Math.round(innerW * clamped);

        // Ombre portée
        ctx.fillStyle = '#0a0b12';
        ctx.fillRect(x, y + 2, w, h);

        // Fond de la barre
        ctx.fillStyle = '#12141f';
        ctx.fillRect(x, y, w, h);

        // Cartouche icône à gauche
        ctx.fillStyle = '#1e2232';
        ctx.fillRect(x + 1, y + 1, iconBoxW - 1, h - 2);
        ctx.fillStyle = '#334155';
        ctx.fillRect(barX - 1, y + 2, 1, h - 4);

        // Remplissage 3 tons
        if (fillW > 0) {
            ctx.fillStyle = darkColor;
            ctx.fillRect(barX + 2, y + 2, fillW, h - 4);

            ctx.fillStyle = midColor;
            ctx.fillRect(barX + 2, y + 2, fillW, Math.round((h - 4) * 0.65));

            ctx.fillStyle = brightColor;
            ctx.fillRect(barX + 2, y + 2, fillW, Math.max(3, Math.round((h - 4) * 0.28)));
        }

        // Bordure forgée
        ctx.strokeStyle = '#12111a';
        ctx.lineWidth = 2;
        ctx.strokeRect(x - 1, y - 1, w + 2, h + 2);

        ctx.strokeStyle = borderColor;
        ctx.lineWidth = 1.5;
        ctx.strokeRect(x, y, w, h);

        // Icône pixel-art
        const icx = x + Math.round(iconBoxW * 0.5);
        const icy = y + Math.round(h * 0.5);
        if (iconType === 'sword') {
            this._drawMiniSwordIcon(ctx, icx, icy);
        } else if (iconType === 'shield') {
            this._drawMiniShieldIcon(ctx, icx, icy);
        } else if (iconType === 'boss') {
            this._drawMiniBossSkullIcon(ctx, icx, icy);
        }

        // Libellé centré sur la jauge
        ctx.font = '800 11px monospace';
        ctx.textAlign = 'center';
        const textX = barX + barW * 0.5;
        const textY = y + h * 0.5 + 1;
        ctx.fillStyle = '#12111a';
        ctx.fillText(label, textX + 1, textY + 1);
        ctx.fillStyle = '#fff8eb';
        ctx.fillText(label, textX, textY);
    }

    _drawMiniCrownIcon(ctx, x, y) {
        ctx.fillStyle = '#12111a';
        ctx.fillRect(x - 1, y, 14, 10);
        ctx.fillStyle = '#fde047';
        ctx.fillRect(x, y + 3, 12, 6);
        ctx.fillRect(x, y + 1, 2, 2);
        ctx.fillRect(x + 5, y, 2, 3);
        ctx.fillRect(x + 10, y + 1, 2, 2);
        ctx.fillStyle = '#f43f5e';
        ctx.fillRect(x + 5, y + 5, 2, 2);
    }

    _drawMiniCoinIcon(ctx, x, y) {
        ctx.fillStyle = '#12111a';
        ctx.fillRect(x - 6, y - 7, 12, 14);
        ctx.fillStyle = '#ca8a04';
        ctx.fillRect(x - 5, y - 6, 10, 12);
        ctx.fillStyle = '#fde047';
        ctx.fillRect(x - 4, y - 5, 8, 10);
        ctx.fillStyle = '#fff8eb';
        ctx.fillRect(x - 3, y - 4, 3, 5);
    }

    _drawMiniSwordIcon(ctx, cx, cy) {
        ctx.fillStyle = '#cbd5e1';
        ctx.fillRect(cx + 2, cy - 6, 3, 3);
        ctx.fillRect(cx, cy - 4, 3, 3);
        ctx.fillRect(cx - 2, cy - 2, 3, 3);
        ctx.fillStyle = '#fff8eb';
        ctx.fillRect(cx + 3, cy - 6, 2, 2);
        ctx.fillStyle = '#fde047';
        ctx.fillRect(cx - 5, cy, 6, 2);
        ctx.fillRect(cx - 3, cy - 2, 2, 6);
        ctx.fillStyle = '#92400e';
        ctx.fillRect(cx - 6, cy + 3, 3, 3);
    }

    _drawMiniShieldIcon(ctx, cx, cy) {
        ctx.fillStyle = '#12111a';
        ctx.fillRect(cx - 6, cy - 7, 12, 11);
        ctx.fillRect(cx - 4, cy + 4, 8, 3);
        ctx.fillStyle = '#94a3b8';
        ctx.fillRect(cx - 5, cy - 6, 10, 9);
        ctx.fillRect(cx - 3, cy + 3, 6, 3);
        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(cx - 3, cy - 4, 6, 6);
        ctx.fillStyle = '#fde047';
        ctx.fillRect(cx - 1, cy - 5, 2, 9);
    }

    _drawMiniBossSkullIcon(ctx, cx, cy) {
        ctx.fillStyle = '#12111a';
        ctx.fillRect(cx - 6, cy - 6, 12, 9);
        ctx.fillRect(cx - 4, cy + 3, 8, 4);
        ctx.fillStyle = '#f3ead8';
        ctx.fillRect(cx - 5, cy - 5, 10, 7);
        ctx.fillRect(cx - 3, cy + 2, 6, 4);
        // Cornes
        ctx.fillStyle = '#fb923c';
        ctx.fillRect(cx - 7, cy - 7, 2, 3);
        ctx.fillRect(cx + 5, cy - 7, 2, 3);
        // Yeux
        ctx.fillStyle = '#f43f5e';
        ctx.fillRect(cx - 3, cy - 2, 2, 2);
        ctx.fillRect(cx + 1, cy - 2, 2, 2);
    }
}