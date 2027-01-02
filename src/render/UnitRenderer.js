import { PERSPECTIVE_Y, drawGroundShadow } from './WorldRenderer.js';

export class UnitRenderer {
    constructor(artBank) {
        this.artBank = artBank;
        this._motionCache = new WeakMap();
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

    drawSoldier(ctx, soldier, time) {
        const type = soldier.unitType || 'swordsman';
        const isCavalry = type === 'cavalry';
        const isTank = type === 'tank' || type === 'golem';
        const isArcher = type === 'archer' || type === 'summoner' || type === 'mortar';
        const isKamikaze = type === 'kamikaze';
        const unitScale = soldier.scale || 1;

        const walkFrame = this._getWalkFrame(
            soldier,
            time,
            isCavalry || isKamikaze ? 12 : isTank ? 8 : 10,
            soldier.x * 0.1
        );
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

        // Halo pulsant sous le kamikaze allié
        if (isKamikaze) {
            const pulse = 0.5 + 0.5 * Math.sin(time * 16);
            ctx.save();
            ctx.translate(Math.round(soldier.x), Math.round(soldier.y));
            ctx.scale(1, PERSPECTIVE_Y);
            ctx.beginPath();
            ctx.arc(0, 0, (soldier.explosionRadius || 75) * (0.45 + pulse * 0.14), 0, Math.PI * 2);
            ctx.fillStyle = `rgba(251, 146, 60, ${0.12 + pulse * 0.12})`;
            ctx.fill();
            ctx.lineWidth = 1.5;
            ctx.strokeStyle = `rgba(253, 224, 71, ${0.4 + pulse * 0.45})`;
            ctx.stroke();
            ctx.restore();
        }

        // Fantômes de traînée pendant le dash de la cavalerie
        if (isCavalry && soldier.dashGhosts && soldier.dashGhosts.length > 0 && sprite) {
            for (const ghost of soldier.dashGhosts) {
                ctx.save();
                ctx.globalAlpha = ghost.alpha * 0.42;
                ctx.translate(Math.round(ghost.x), Math.round(ghost.y + 4));
                const gDir = ghost.facingX < 0 ? -1 : 1;
                ctx.scale(gDir * unitScale, unitScale);
                ctx.drawImage(sprite, Math.round(-sprite.width * 0.5), -sprite.height);
                ctx.restore();
            }
        }

        drawGroundShadow(ctx, soldier.x, soldier.y, shadowR);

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
                } else if (isKamikaze) {
                    if (atkProgress < 0.45) {
                        scaleX = 1.08;
                        scaleY = 0.90;
                    } else {
                        offsetX = 4;
                        scaleX = 1.15;
                        scaleY = 1.15;
                    }
                } else if (isCavalry && soldier.dashTimer > 0) {
                    offsetX = 6;
                    rot = 0.08;
                    scaleX = 1.1;
                    scaleY = 0.94;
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
                } else if (isKamikaze) {
                    // Pas d'arc d'épée pour le kamikaze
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

            if (isKamikaze) {
                const sparkOffset = Math.round(Math.sin(time * 28) * 2);
                ctx.fillStyle = '#fb923c';
                ctx.fillRect(6 + sparkOffset, -sprite.height - 2, 4, 4);
                ctx.fillStyle = '#fff8eb';
                ctx.fillRect(7 + sparkOffset, -sprite.height - 1, 2, 2);
            } else if (type === 'summoner') {
                const pulse = 0.55 + 0.45 * Math.sin(time * 8 + soldier.x * 0.1);
                ctx.fillStyle = `rgba(233, 213, 255, ${pulse * 0.85})`;
                ctx.fillRect(15, -36, 4, 4);
                ctx.fillStyle = `rgba(103, 232, 249, ${pulse})`;
                ctx.fillRect(16, -35, 2, 2);
            } else if (type === 'mortar') {
                const ember = Math.round(Math.sin(time * 20 + soldier.x * 0.08));
                ctx.fillStyle = `rgba(251, 146, 60, 0.85)`;
                ctx.fillRect(16 + ember, -25, 4, 4);
                ctx.fillStyle = '#fef08a';
                ctx.fillRect(17 + ember, -24, 2, 2);
            } else if (type === 'golem') {
                const rune = 0.45 + 0.55 * Math.sin(time * 5 + soldier.x * 0.05);
                ctx.fillStyle = `rgba(103, 232, 249, ${rune * 0.8})`;
                ctx.fillRect(-3, -27, 6, 3);
                ctx.fillStyle = `rgba(224, 242, 254, ${rune})`;
                ctx.fillRect(-1, -26, 2, 1);
            }

            ctx.restore();
        }

        if (soldier.hp < soldier.maxHp) {
            const barW = Math.round((isTank ? 36 : isCavalry ? 38 : 28) * unitScale);
            const ratio = Math.max(0, soldier.hp / soldier.maxHp);
            const bx = Math.round(soldier.x - barW * 0.5);
            const spriteH = sprite ? sprite.height * unitScale : 50;
            const by = Math.round(soldier.y - spriteH - 6);
            ctx.fillStyle = '#12111a';
            ctx.fillRect(bx - 1, by - 1, barW + 2, 5);
            ctx.fillStyle = isTank ? '#38bdf8' : isCavalry || isKamikaze ? '#fde047' : type === 'summoner' ? '#c084fc' : '#38bdf8';
            ctx.fillRect(bx, by, Math.round(barW * ratio), 3);
        }
    }

    drawEnemy(ctx, enemy, time) {
        const type = enemy.type || 'goblin_warrior';
        const arch = enemy.archetype || type;
        const isBomber = arch === 'bomber' || type === 'goblin_bomber' || type === 'saboteur';
        const isTank = arch === 'tank' || type === 'orc_tank' || type === 'brute' || type === 'obsidian_golem';
        const isArcher = arch === 'archer' || arch === 'mage' || type === 'skeleton_archer' || type === 'necromancer' || type === 'pyromancer';
        const isBoss = Boolean(enemy.isBoss) || arch === 'boss' || type === 'boss' || type === 'eclipse_general';
        const isCavalryEnemy = arch === 'cavalry' || type === 'dark_lancer' || type === 'eclipse_general';
        const enemyScale = enemy.scale || 1;

        const animSpeed = isBoss ? 8 : isBomber || isCavalryEnemy ? 13 : isTank ? 8 : 10;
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

        // Fantômes de traînée pour les dashs de dark_lancer / eclipse_general
        if (isCavalryEnemy && enemy.dashGhosts && enemy.dashGhosts.length > 0 && sprite) {
            for (const ghost of enemy.dashGhosts) {
                ctx.save();
                ctx.globalAlpha = ghost.alpha * (isBoss ? 0.48 : 0.42);
                ctx.translate(Math.round(ghost.x), Math.round(ghost.y + 4));
                if (ghost.facingX > 0) ctx.scale(-enemyScale, enemyScale);
                else ctx.scale(enemyScale, enemyScale);
                ctx.drawImage(sprite, Math.round(-sprite.width * 0.5), -sprite.height);
                ctx.restore();
            }
        }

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

        const shadowRadius = (enemy.shadowRadius ?? (isTank ? 22 : isBoss ? 28 : isCavalryEnemy ? 20 : 14)) * enemyScale;
        drawGroundShadow(ctx, enemy.x, enemy.y, shadowRadius);

        if (sprite) {
            ctx.save();
            ctx.translate(Math.round(enemy.x), Math.round(enemy.y + 4));
            if (facing > 0) ctx.scale(-enemyScale, enemyScale);
            else if (enemyScale !== 1) ctx.scale(enemyScale, enemyScale);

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
                    ctx.fillStyle = enemy.castColor || `rgba(103, 232, 249, ${strikeAlpha * 0.85})`;
                    ctx.fillRect(-16, -24, 6, 4);
                } else if (isBoss) {
                    ctx.strokeStyle = enemy.slashColor || `rgba(192, 132, 252, ${strikeAlpha * 0.65})`;
                    ctx.lineWidth = 6 * strikeAlpha;
                    ctx.beginPath();
                    ctx.arc(-22, -28, 22, Math.PI * 0.62, Math.PI * 1.38);
                    ctx.stroke();

                    ctx.strokeStyle = enemy.slashHighlight || `rgba(103, 232, 249, ${strikeAlpha * 0.9})`;
                    ctx.lineWidth = 3 * strikeAlpha;
                    ctx.beginPath();
                    ctx.arc(-26, -28, 24, Math.PI * 0.68, Math.PI * 1.32);
                    ctx.stroke();
                } else if (isTank) {
                    ctx.strokeStyle = enemy.slashColor || `rgba(251, 146, 60, ${strikeAlpha * 0.7})`;
                    ctx.lineWidth = 6 * strikeAlpha;
                    ctx.beginPath();
                    ctx.arc(-18, -22, 22, Math.PI * 0.75, Math.PI * 1.45);
                    ctx.stroke();

                    ctx.strokeStyle = enemy.slashHighlight || `rgba(255, 248, 235, ${strikeAlpha * 0.92})`;
                    ctx.lineWidth = 3 * strikeAlpha;
                    ctx.beginPath();
                    ctx.arc(-20, -20, 23, Math.PI * 0.82, Math.PI * 1.38);
                    ctx.stroke();
                } else if (!isBomber) {
                    ctx.strokeStyle = enemy.slashColor || `rgba(163, 230, 53, ${strikeAlpha * 0.55})`;
                    ctx.lineWidth = 5 * strikeAlpha;
                    ctx.beginPath();
                    ctx.arc(-12, -20, 15, Math.PI * 0.65, Math.PI * 1.35);
                    ctx.stroke();

                    ctx.strokeStyle = enemy.slashHighlight || `rgba(255, 248, 235, ${strikeAlpha * 0.95})`;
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
            ctx.fillStyle = enemy.hpBarColor || (isTank ? '#fb923c' : isBomber ? '#fde047' : '#f43f5e');
            ctx.fillRect(bx, by, Math.round(barW * ratio), 4);
        }
    }
}