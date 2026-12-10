import { moveWithWallCollision, hasLineOfSightAcrossWall } from './physics.js';

export class SoldierSystem {
    static spawnUnit(session, unitType, plotIndex, x, y) {
        const stats = session.meta.getComputedStats();
        const laneIndex = (plotIndex * 2 + session.soldiers.length) % 6;
        const laneY = 115 + laneIndex * 105 + (Math.random() - 0.5) * 20;
        const clampedLaneY = Math.max(105, Math.min(665, laneY));

        if (unitType === 'archer') {
            session.soldiers.push({
                unitType: 'archer',
                plotIndex,
                slotSeed: (plotIndex * 3 + session.soldiers.length) % 5,
                x,
                y,
                radius: 11,
                scale: 1,
                guardX: session.wall.x + 84 + (plotIndex % 3) * 16,
                guardY: clampedLaneY,
                speed: 24, // Équivalent skeleton_archer
                hp: stats.archerHp,
                maxHp: stats.archerHp,
                lastKnownHp: stats.archerHp,
                armor: 0,
                damage: stats.archerDamage,
                range: stats.archerRange,
                attackCooldown: stats.archerCooldown ?? 1.80,
                attackTimer: 0.35,
                swingTimer: 0,
                pendingAttack: null,
                facingX: 1,
                hitFlash: 0
            });
            return;
        }

        if (unitType === 'cavalry') {
            session.soldiers.push({
                unitType: 'cavalry',
                plotIndex,
                slotSeed: (plotIndex * 3 + session.soldiers.length) % 5,
                x,
                y,
                radius: 14,
                scale: 1,
                guardX: session.wall.x + 225 + (plotIndex % 3) * 24,
                guardY: clampedLaneY,
                speed: 110, // Équivalent saboteur
                hp: stats.cavalryHp,
                maxHp: stats.cavalryHp,
                lastKnownHp: stats.cavalryHp,
                armor: 0.12,
                damage: stats.cavalryDamage,
                chargeReady: true,
                chargeTimer: 0,
                attackCooldown: stats.cavalryCooldown ?? 0.82,
                attackTimer: 0,
                swingTimer: 0,
                pendingAttack: null,
                facingX: 1,
                hitFlash: 0
            });
            return;
        }

        if (unitType === 'tank') {
            session.soldiers.push({
                unitType: 'tank',
                plotIndex,
                slotSeed: (plotIndex * 3 + session.soldiers.length) % 5,
                x,
                y,
                radius: stats.tankRadius,
                scale: stats.tankScale,
                guardX: session.wall.x + 125 + (plotIndex % 2) * 22,
                guardY: clampedLaneY,
                speed: 44, // Équivalent brute
                hp: stats.tankHp,
                maxHp: stats.tankHp,
                lastKnownHp: stats.tankHp,
                armor: 0.15,
                damage: stats.tankDamage,
                cleaveRadius: stats.tankCleaveRadius,
                attackCooldown: stats.tankCooldown ?? 1.1,
                attackTimer: 0,
                swingTimer: 0,
                pendingAttack: null,
                facingX: 1,
                hitFlash: 0
            });
            return;
        }

        // Default: 'swordsman'
        session.soldiers.push({
            unitType: 'swordsman',
            plotIndex,
            slotSeed: (plotIndex * 3 + session.soldiers.length) % 5,
            x,
            y,
            radius: 12,
            scale: 1,
            guardX: session.wall.x + 170 + (plotIndex % 3) * 24,
            guardY: clampedLaneY,
            speed: 72, // Équivalent goblin
            hp: stats.swordsmanHp,
            maxHp: stats.swordsmanHp,
            lastKnownHp: stats.swordsmanHp,
            armor: 0,
            damage: stats.swordsmanDamage,
            attackCooldown: stats.swordsmanCooldown ?? 0.72,
            attackTimer: 0,
            swingTimer: 0,
            pendingAttack: null,
            facingX: 1,
            hitFlash: 0
        });
    }

    static spawnBuilder(session, plotIndex, x, y) {
        const stats = session.meta.getComputedStats();
        const wallLeftFace = session.wall.x - session.wall.halfThickness;
        const slot = (plotIndex * 3 + session.builders.length) % 8;

        const isNorth = slot % 2 === 0;
        const bandIndex = Math.floor(slot / 2);
        const targetY = isNorth
            ? Math.max(95, session.wall.gateTopY - 26 - bandIndex * 54)
            : Math.min(675, session.wall.gateBottomY + 26 + bandIndex * 54);

        session.builders.push({
            plotIndex,
            x,
            y,
            radius: 11,
            targetX: wallLeftFace - 16,
            targetY,
            speed: stats.builderSpeed,
            repairAmount: stats.builderRepair,
            repairCooldown: stats.builderCooldown,
            repairTimer: 0.5,
            swingTimer: 0,
            facingX: 1
        });
    }

    static update(session, dt) {
        this._updateBuilders(session, dt);
        this._updateCombatSoldiers(session, dt);
    }

    static _updateBuilders(session, dt) {
        const { builders, wall } = session;
        const wallLeftFace = wall.x - wall.halfThickness;

        for (const b of builders) {
            if (b.repairTimer > 0) b.repairTimer -= dt;
            if (b.swingTimer > 0) b.swingTimer -= dt;

            const dx = b.targetX - b.x;
            const dy = b.targetY - b.y;
            const dist = Math.hypot(dx, dy);

            if (dist > 6) {
                const vx = (dx / dist) * b.speed;
                const vy = (dy / dist) * b.speed;
                moveWithWallCollision(b, vx * dt, vy * dt, b.radius, wall, false);
                if (Math.abs(vx) > 8) {
                    b.facingX = vx > 0 ? 1 : -1;
                }
            } else {
                b.facingX = 1;
            }

            if (b.x > wallLeftFace - b.radius) {
                b.x = wallLeftFace - b.radius;
            }

            if (dist <= 26 && b.repairTimer <= 0 && wall.hp < wall.maxHp) {
                b.repairTimer = b.repairCooldown;
                b.swingTimer = 0.28;
                wall.hp = Math.min(wall.maxHp, wall.hp + b.repairAmount);
                session.spawnParticles(wallLeftFace, b.y - 12, '#52b788', 6);
                session.addFloatingText(wallLeftFace - 14, b.y - 34, `+${Math.round(b.repairAmount)}`, '#52b788');
            }
        }
    }

    static _findEnemyInRange(session, s) {
        const { enemies, wall } = session;
        let bestTarget = null;
        let bestDist = Infinity;

        if (s.unitType === 'archer') {
            for (const e of enemies) {
                if (e.hp <= 0 || e.x < wall.x - 4) continue;
                const d = Math.hypot(e.x - s.x, e.y - s.y);
                if (d <= s.range + e.radius && d < bestDist) {
                    bestDist = d;
                    bestTarget = e;
                }
            }
            return bestTarget;
        }

        const triggerReach = s.unitType === 'tank'
            ? Math.max(42, Math.round(s.cleaveRadius * 0.72))
            : 42;

        for (const e of enemies) {
            if (e.hp <= 0) continue;
            if (!hasLineOfSightAcrossWall(s.x, s.y, e.x, e.y, wall)) continue;
            const d = Math.hypot(e.x - s.x, e.y - s.y);
            if (d <= e.radius + triggerReach && d < bestDist) {
                bestDist = d;
                bestTarget = e;
            }
        }

        return bestTarget;
    }

    static _findNearestAggroEnemy(session, s, maxAggroRange) {
        const { enemies, wall } = session;
        let bestTarget = null;
        let bestDist = maxAggroRange;

        for (const e of enemies) {
            if (e.hp <= 0 || e.x < wall.x - 4) continue;
            if (!hasLineOfSightAcrossWall(s.x, s.y, e.x, e.y, wall)) continue;
            const d = Math.hypot(e.x - s.x, e.y - s.y);
            if (d < bestDist) {
                bestDist = d;
                bestTarget = e;
            }
        }

        return bestTarget;
    }

    static _updateCombatSoldiers(session, dt) {
        const { soldiers, wall } = session;
        const wallRightFace = wall.x + wall.halfThickness;
        const gateMidY = (wall.gateTopY + wall.gateBottomY) * 0.5;

        for (let i = soldiers.length - 1; i >= 0; i--) {
            const s = soldiers[i];

            if (s.armor > 0 && s.hp < s.lastKnownHp) {
                const rawDmg = s.lastKnownHp - s.hp;
                s.hp += rawDmg * s.armor;
            }

            if (s.hitFlash > 0) s.hitFlash -= dt;
            if (s.attackTimer > 0) s.attackTimer = Math.max(0, s.attackTimer - dt);
            if (s.swingTimer > 0) s.swingTimer = Math.max(0, s.swingTimer - dt);

            if (s.pendingAttack && s.swingTimer <= s.pendingAttack.hitAt) {
                const pending = s.pendingAttack;
                s.pendingAttack = null;
                this._resolvePendingAttack(session, s, pending);
            }

            const isInsideVillage = s.x <= wallRightFace + 2;

            if (isInsideVillage) {
                const destX = s.x < wall.x - 10 && Math.abs(s.y - gateMidY) > 22
                    ? wall.x - 28
                    : wallRightFace + s.radius + 20;
                const destY = gateMidY;
                const dx = destX - s.x;
                const dy = destY - s.y;
                const dist = Math.hypot(dx, dy);

                if (dist > 4) {
                    const vx = (dx / dist) * s.speed;
                    const vy = (dy / dist) * s.speed;
                    moveWithWallCollision(s, vx * dt, vy * dt, s.radius, wall, false);
                    s.facingX = 1;
                }
            } else if (s.unitType === 'archer') {
                const targetInRange = this._findEnemyInRange(session, s);

                if (targetInRange) {
                    this._triggerArcherAttack(s, targetInRange);
                }

                if (!s.pendingAttack) {
                    const moveTarget = targetInRange || this._findNearestAggroEnemy(session, s, s.range + 450);

                    if (moveTarget) {
                        const dx = moveTarget.x - s.x;
                        const dy = moveTarget.y - s.y;
                        const dist = Math.hypot(dx, dy);
                        const stopDist = moveTarget.radius + s.radius + 26;
                        const currentSpeed = targetInRange ? s.speed * 0.45 : s.speed;

                        if (dist > stopDist) {
                            const vx = (dx / dist) * currentSpeed;
                            const vy = (dy / dist) * currentSpeed;
                            moveWithWallCollision(s, vx * dt, vy * dt, s.radius, wall, false);
                            if (Math.abs(dx) > 2) {
                                s.facingX = dx >= 0 ? 1 : -1;
                            }
                        } else if (Math.abs(dx) > 2) {
                            s.facingX = dx >= 0 ? 1 : -1;
                        }
                    } else {
                        const destX = 1220;
                        const destY = s.guardY;
                        const dx = Math.max(0, destX - s.x);
                        const dy = destY - s.y;
                        const dist = Math.hypot(dx, dy);

                        if (dist > 4) {
                            const vx = (dx / dist) * s.speed;
                            const vy = (dy / dist) * s.speed;
                            moveWithWallCollision(s, vx * dt, vy * dt, s.radius, wall, false);
                            s.facingX = 1;
                        }
                    }
                }
            } else {
                const targetInRange = this._findEnemyInRange(session, s);

                if (targetInRange) {
                    this._triggerMeleeAttack(s, targetInRange);
                } else if (!s.pendingAttack) {
                    const aggroEnemy = this._findNearestAggroEnemy(session, s, 380);

                    if (aggroEnemy) {
                        const dx = aggroEnemy.x - s.x;
                        const dy = aggroEnemy.y - s.y;
                        const dist = Math.hypot(dx, dy);

                        if (dist > 4) {
                            const vx = (dx / dist) * s.speed;
                            const vy = (dy / dist) * s.speed;
                            moveWithWallCollision(s, vx * dt, vy * dt, s.radius, wall, false);
                            s.facingX = dx >= 0 ? 1 : -1;

                            if (s.unitType === 'cavalry') {
                                s.chargeTimer += dt;
                                if (s.chargeTimer >= 1.4) {
                                    s.chargeReady = true;
                                }
                            }
                        }
                    } else {
                        const destX = 1220;
                        const destY = s.guardY;
                        const dx = Math.max(0, destX - s.x);
                        const dy = destY - s.y;
                        const dist = Math.hypot(dx, dy);

                        if (dist > 4) {
                            const vx = Math.max(0, (dx / dist) * s.speed);
                            const vy = (dy / dist) * s.speed;
                            moveWithWallCollision(s, vx * dt, vy * dt, s.radius, wall, false);
                            s.facingX = 1;

                            if (s.unitType === 'cavalry') {
                                s.chargeTimer += dt;
                                if (s.chargeTimer >= 1.4) {
                                    s.chargeReady = true;
                                }
                            }
                        }
                    }
                }
            }

            s.lastKnownHp = s.hp;

            if (s.hp <= 0) {
                session.spawnParticles(s.x, s.y, '#90e0ef', 10);
                soldiers.splice(i, 1);
            }
        }
    }

    static _triggerArcherAttack(s, target) {
        if (s.attackTimer > 0 || s.pendingAttack || !target) return;

        const swingDuration = 0.34;
        s.attackTimer = s.attackCooldown;
        s.swingTimer = swingDuration;
        s.facingX = target.x >= s.x ? 1 : -1;
        s.pendingAttack = {
            type: 'archer',
            target,
            hitAt: swingDuration * 0.55
        };
    }

    static _triggerMeleeAttack(s, strikeTarget) {
        if (s.attackTimer > 0 || s.pendingAttack || !strikeTarget) return;

        const swingDuration = s.unitType === 'tank' ? 0.44 : s.unitType === 'cavalry' ? 0.38 : 0.34;
        s.attackTimer = s.attackCooldown;
        s.swingTimer = swingDuration;
        if (Math.abs(strikeTarget.x - s.x) > 3) {
            s.facingX = strikeTarget.x >= s.x ? 1 : -1;
        }

        s.pendingAttack = {
            type: s.unitType,
            target: strikeTarget,
            hitAt: swingDuration * 0.55
        };
    }

    static _resolvePendingAttack(session, s, pending) {
        const { enemies, wall } = session;

        if (pending.type === 'archer') {
            let target = pending.target;
            if (!target || target.hp <= 0 || enemies.indexOf(target) === -1) {
                let bestDist = Infinity;
                target = null;
                for (const e of enemies) {
                    if (e.hp <= 0 || e.x < wall.x - 4) continue;
                    const d = Math.hypot(e.x - s.x, e.y - s.y);
                    if (d <= s.range + e.radius && d < bestDist) {
                        bestDist = d;
                        target = e;
                    }
                }
            }
            if (!target) return;

            s.facingX = target.x >= s.x ? 1 : -1;
            session.audio.playArrowShoot();

            const startX = s.x + s.facingX * 12;
            const startY = s.y - 22;
            const dx = target.x - startX;
            const dy = (target.y - 18) - startY;
            const len = Math.max(1, Math.hypot(dx, dy));
            const arrowSpeed = 520;

            session.arrows.push({
                x: startX,
                y: startY,
                vx: (dx / len) * arrowSpeed,
                vy: (dy / len) * arrowSpeed,
                target,
                speed: arrowSpeed,
                damage: s.damage,
                isFire: false
            });
            return;
        }

        let target = pending.target;
        const maxReach = pending.type === 'tank' ? s.cleaveRadius : 56;
        const targetValid =
            target &&
            target.hp > 0 &&
            enemies.indexOf(target) !== -1 &&
            hasLineOfSightAcrossWall(s.x, s.y, target.x, target.y, wall) &&
            Math.hypot(target.x - s.x, target.y - s.y) <= target.radius + maxReach;

        if (!targetValid) {
            target = null;
            let bestDist = Infinity;
            for (const e of enemies) {
                if (e.hp <= 0) continue;
                if (!hasLineOfSightAcrossWall(s.x, s.y, e.x, e.y, wall)) continue;
                const d = Math.hypot(e.x - s.x, e.y - s.y);
                if (d <= e.radius + maxReach && d < bestDist) {
                    bestDist = d;
                    target = e;
                }
            }
        }

        const angle = target
            ? Math.atan2(target.y - s.y, target.x - s.x)
            : (s.facingX >= 0 ? 0 : Math.PI);

        if (target && Math.abs(target.x - s.x) > 3) {
            s.facingX = target.x >= s.x ? 1 : -1;
        }

        if (pending.type === 'cavalry') {
            const isCharge = s.chargeReady;
            const dmg = isCharge ? Math.round(s.damage * 2.1) : s.damage;
            s.chargeReady = false;
            s.chargeTimer = 0;

            session.slashes.push({
                x: s.x,
                y: s.y,
                angle,
                radius: isCharge ? 54 : 44,
                alpha: isCharge ? 0.95 : 0.75
            });
            if (target) {
                if (isCharge) {
                    session.spawnParticles(target.x, target.y, '#ffd166', 8);
                }
                session._damageEnemy(target, dmg, false);
            }
        } else if (pending.type === 'tank') {
            session.slashes.push({
                x: s.x,
                y: s.y,
                angle,
                radius: s.cleaveRadius,
                alpha: 0.85
            });
            for (let i = enemies.length - 1; i >= 0; i--) {
                const e = enemies[i];
                if (e.hp <= 0) continue;
                if (!hasLineOfSightAcrossWall(s.x, s.y, e.x, e.y, wall)) continue;
                if (Math.hypot(e.x - s.x, e.y - s.y) <= e.radius + s.cleaveRadius) {
                    session._damageEnemy(e, s.damage, false);
                }
            }
        } else {
            session.slashes.push({
                x: s.x,
                y: s.y,
                angle,
                radius: 44,
                alpha: 0.75
            });
            if (target) {
                session._damageEnemy(target, s.damage, false);
            }
        }
    }
}