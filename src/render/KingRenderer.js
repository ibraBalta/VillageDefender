import { PERSPECTIVE_Y, drawGroundShadow } from './WorldRenderer.js';

export class KingRenderer {
    drawKing(ctx, king, time) {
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
        ctx.strokeStyle = 'rgba(253, 224, 71, 0.14)';
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.restore();

        drawGroundShadow(ctx, king.x, king.y + 2, 26);

        this._renderMountedKingModel(ctx, king.x, king.y, king.facingX, time, {
            isMoving: king.isMoving,
            isDashing: king.dashTimer > 0,
            isFlash: king.hitFlash > 0,
            ghostTint: null,
            swordSwingOffset: king.swordSwingOffset
        });

        this._drawKingHeadGauges(ctx, king);
    }

    _drawKingHeadGauges(ctx, king) {
        const barW = 44;
        const hpH = 5;
        const dashH = 3;
        const hpRatio = Math.max(0, Math.min(1, king.hp / king.maxHp));
        const dashReady = king.dashCooldownTimer <= 0;
        const dashRatio = dashReady
            ? 1
            : Math.max(0, Math.min(1, 1 - king.dashCooldownTimer / king.dashCooldown));

        const bx = Math.round(king.x - barW * 0.5);
        const by = Math.round(king.y - 91);

        // Cadre global (HP + jauge Dash)
        ctx.fillStyle = '#12111a';
        ctx.fillRect(bx - 1, by - 1, barW + 2, hpH + dashH + 3);

        // 1. Barre de vie (HP)
        ctx.fillStyle = '#252838';
        ctx.fillRect(bx, by, barW, hpH);
        const hpFillW = Math.round(barW * hpRatio);
        if (hpFillW > 0) {
            ctx.fillStyle = hpRatio > 0.35 ? '#38bdf8' : '#f43f5e';
            ctx.fillRect(bx, by, hpFillW, hpH);
            ctx.fillStyle = 'rgba(255, 248, 235, 0.35)';
            ctx.fillRect(bx, by, hpFillW, 2);
        }

        // 2. Petite jauge jaune de Dash juste sous les HP
        const dashY = by + hpH + 1;
        ctx.fillStyle = '#1b1914';
        ctx.fillRect(bx, dashY, barW, dashH);
        const dashFillW = Math.round(barW * dashRatio);
        if (dashFillW > 0) {
            ctx.fillStyle = dashReady ? '#fde047' : '#ca8a04';
            ctx.fillRect(bx, dashY, dashFillW, dashH);
            if (dashReady) {
                ctx.fillStyle = '#fff8eb';
                ctx.fillRect(bx, dashY, dashFillW, 1);
            }
        }

        // Texte HP au-dessus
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

        px(backFarX - 1, -10 + bodyBob, 4, backFarY + 10 - bodyBob, '#12111a');
        px(backFarX, -9 + bodyBob, 3, backFarY + 9 - bodyBob, '#64748b');
        px(backFarX, backFarY, 4, 2, '#252838');

        px(frontFarX - 1, -10 + bodyBob, 4, frontFarY + 10 - bodyBob, '#12111a');
        px(frontFarX, -9 + bodyBob, 3, frontFarY + 9 - bodyBob, '#64748b');
        px(frontFarX, frontFarY, 4, 2, '#252838');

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

        px(backNearX - 1, -10 + bodyBob, 5, backNearY + 10 - bodyBob, '#12111a');
        px(backNearX, -9 + bodyBob, 4, backNearY + 9 - bodyBob, '#f4f7fb');
        px(backNearX + 2, -9 + bodyBob, 2, backNearY + 9 - bodyBob, '#fff8eb');
        px(backNearX, backNearY, 4, 2, '#252838');

        px(frontNearX - 1, -10 + bodyBob, 5, frontNearY + 10 - bodyBob, '#12111a');
        px(frontNearX, -9 + bodyBob, 4, frontNearY + 9 - bodyBob, '#f4f7fb');
        px(frontNearX + 2, -9 + bodyBob, 2, frontNearY + 9 - bodyBob, '#fff8eb');
        px(frontNearX, frontNearY, 4, 2, '#252838');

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

        // Lame raccourcie pour correspondre à la portée de mêlée serrée (50px)
        ctx.fillStyle = tint('#12111a');
        ctx.fillRect(8, -4, 24, 8);
        ctx.fillStyle = tint('#cbd5e1');
        ctx.fillRect(8, -3, 22, 6);
        ctx.fillStyle = tint('#fff8eb');
        ctx.fillRect(8, -3, 20, 3);
        ctx.fillStyle = tint('#67e8f9');
        ctx.fillRect(10, -1, 14, 2);
        ctx.fillStyle = tint('#fff8eb');
        ctx.fillRect(30, -2, 3, 4);

        ctx.restore();
        ctx.restore();
    }
}