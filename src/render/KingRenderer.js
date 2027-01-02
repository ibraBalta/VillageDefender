import { PERSPECTIVE_Y, drawGroundShadow } from './WorldRenderer.js';

export class KingRenderer {
    constructor(artBank) {
        this.artBank = artBank;
        this._ghostCanvasCache = new WeakMap();
    }

    _getTintedGhost(sprite) {
        if (!sprite) return null;
        if (this._ghostCanvasCache.has(sprite)) {
            return this._ghostCanvasCache.get(sprite);
        }
        const c = document.createElement('canvas');
        c.width = sprite.width;
        c.height = sprite.height;
        const gctx = c.getContext('2d');
        gctx.imageSmoothingEnabled = false;
        gctx.drawImage(sprite, 0, 0);
        gctx.globalCompositeOperation = 'source-atop';
        gctx.fillStyle = '#7dd3fc';
        gctx.fillRect(0, 0, c.width, c.height);
        this._ghostCanvasCache.set(sprite, c);
        return c;
    }

    drawKing(ctx, king, time) {
        // Traînée spectrale de dash (vrai sprite pixel art teinté azur)
        const dashSprite = this.artBank ? this.artBank.getSprite('king_dash', false) : null;
        const ghostSprite = this._getTintedGhost(dashSprite);
        if (ghostSprite) {
            for (const ghost of king.dashGhosts) {
                ctx.save();
                ctx.globalAlpha = ghost.alpha * 0.42;
                ctx.translate(Math.round(ghost.x), Math.round(ghost.y + 4));
                if (king.facingX < -0.15) ctx.scale(-1, 1);
                ctx.rotate(-0.07);
                ctx.drawImage(ghostSprite, Math.round(-ghostSprite.width * 0.5), -ghostSprite.height);
                ctx.restore();
            }
        }

        // Halo doré discret de portée au sol
        ctx.save();
        ctx.translate(king.x, king.y);
        ctx.scale(1, PERSPECTIVE_Y);
        ctx.beginPath();
        ctx.arc(0, 0, king.attackRange, 0, Math.PI * 2);
        ctx.strokeStyle = 'rgba(253, 224, 71, 0.16)';
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.restore();

        drawGroundShadow(ctx, king.x, king.y + 2, 28);

        this._renderMountedKing(ctx, king, time);
        this._drawKingHeadGauges(ctx, king);
    }

    _renderMountedKing(ctx, king, time) {
        const isDashing = king.dashTimer > 0;
        const isMoving = king.isMoving;
        const isFlash = king.hitFlash > 0;

        let spriteName = 'king_idle';
        if (isDashing) {
            spriteName = 'king_dash';
        } else if (isMoving) {
            const gallopPhase = Math.floor(time * 9.5) % 4;
            spriteName = `king_${gallopPhase}`;
        }

        const sprite = this.artBank ? this.artBank.getSprite(spriteName, isFlash) : null;
        const idleBreath = !isMoving && !isDashing ? Math.round(Math.sin(time * 3.5) * 0.8) : 0;

        ctx.save();
        ctx.translate(Math.round(king.x), Math.round(king.y + 4 + idleBreath));
        if (king.facingX < -0.15) ctx.scale(-1, 1);
        if (isDashing) ctx.rotate(-0.07);

        if (sprite) {
            ctx.drawImage(sprite, Math.round(-sprite.width * 0.5), -sprite.height);
        }

        // Épée royale d'Excalibur rotative ancrée au gantelet du Roi
        const handX = 2;
        const handY = -42;
        const baseSwordAngle = isDashing ? 0.14 : -0.58;
        const swingAngle = baseSwordAngle + (king.facingX < -0.15 ? -king.swordSwingOffset : king.swordSwingOffset);

        ctx.save();
        ctx.translate(handX, handY);
        ctx.rotate(swingAngle);

        const tint = (hex) => (isFlash ? '#fff8eb' : hex);

        // Gantelet d'acier poli
        ctx.fillStyle = tint('#12111a');
        ctx.fillRect(-5, -4, 9, 8);
        ctx.fillStyle = tint('#9aa8c4');
        ctx.fillRect(-4, -3, 7, 6);
        ctx.fillStyle = tint('#e0f2fe');
        ctx.fillRect(-3, -3, 5, 2);

        // Pommeau d'or
        ctx.fillStyle = tint('#12111a');
        ctx.fillRect(-10, -4, 5, 8);
        ctx.fillStyle = tint('#f59e0b');
        ctx.fillRect(-9, -3, 4, 6);
        ctx.fillStyle = tint('#fef08a');
        ctx.fillRect(-8, -2, 2, 3);

        // Garde ailée royale
        ctx.fillStyle = tint('#12111a');
        ctx.fillRect(2, -10, 6, 20);
        ctx.fillStyle = tint('#f59e0b');
        ctx.fillRect(3, -9, 4, 18);
        ctx.fillStyle = tint('#fef08a');
        ctx.fillRect(4, -8, 2, 16);

        // Lame runique d'Excalibur
        ctx.fillStyle = tint('#12111a');
        ctx.fillRect(8, -4, 24, 8);
        ctx.fillStyle = tint('#9aa8c4');
        ctx.fillRect(8, -3, 22, 6);
        ctx.fillStyle = tint('#e0f2fe');
        ctx.fillRect(8, -3, 20, 3);
        ctx.fillStyle = tint('#fff8eb');
        ctx.fillRect(8, -3, 18, 1);
        ctx.fillStyle = tint('#38bdf8');
        ctx.fillRect(10, -1, 15, 2);
        ctx.fillStyle = tint('#fff8eb');
        ctx.fillRect(28, -2, 5, 4);

        ctx.restore();
        ctx.restore();
    }

    _drawKingHeadGauges(ctx, king) {
        const barW = 46;
        const hpH = 5;
        const dashH = 3;
        const hpRatio = Math.max(0, Math.min(1, king.hp / king.maxHp));
        const dashReady = king.dashCooldownTimer <= 0;
        const dashRatio = dashReady
            ? 1
            : Math.max(0, Math.min(1, 1 - king.dashCooldownTimer / king.dashCooldown));

        const bx = Math.round(king.x - barW * 0.5);
        const by = Math.round(king.y - 88);

        ctx.fillStyle = '#12111a';
        ctx.fillRect(bx - 1, by - 1, barW + 2, hpH + dashH + 3);

        // Barre HP
        ctx.fillStyle = '#1a1b2e';
        ctx.fillRect(bx, by, barW, hpH);
        const hpFillW = Math.round(barW * hpRatio);
        if (hpFillW > 0) {
            ctx.fillStyle = hpRatio > 0.35 ? '#38bdf8' : '#f43f5e';
            ctx.fillRect(bx, by, hpFillW, hpH);
            ctx.fillStyle = hpRatio > 0.35 ? '#e0f2fe' : '#fda4af';
            ctx.fillRect(bx, by, hpFillW, 1);
        }

        // Jauge Dash
        const dashY = by + hpH + 1;
        ctx.fillStyle = '#1b1914';
        ctx.fillRect(bx, dashY, barW, dashH);
        const dashFillW = Math.round(barW * dashRatio);
        if (dashFillW > 0) {
            ctx.fillStyle = dashReady ? '#f59e0b' : '#ca8a04';
            ctx.fillRect(bx, dashY, dashFillW, dashH);
            if (dashReady) {
                ctx.fillStyle = '#fef08a';
                ctx.fillRect(bx, dashY, dashFillW, 1);
            }
        }

        // Texte HP
        const hpLabel = `${Math.ceil(king.hp)}/${Math.ceil(king.maxHp)}`;
        ctx.font = '700 10px monospace';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#12111a';
        ctx.fillText(hpLabel, Math.round(king.x) + 1, by - 3);
        ctx.fillStyle = '#fff8eb';
        ctx.fillText(hpLabel, Math.round(king.x), by - 4);
    }
}
