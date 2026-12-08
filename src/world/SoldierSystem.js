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
                speed: 175,
                hp: stats.archerHp,
                maxHp: stats.archerHp,
                lastKnownHp: stats.archerHp,
                armor: 0,
                damage: stats.archerDamage,
                range: stats.archerRange,
                attackCooldown: stats.archerCooldown,
                attackTimer: 0.25,
                swingTimer: 0,
                pendingAttack: null,
                retargetTimer: 0,
                target: null,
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
                speed: stats.cavalrySpeed,
                hp: stats.cavalryHp,
                maxHp: stats.cavalryHp,
                lastKnownHp: stats.cavalryHp,
                armor: 0.1,
                damage: stats.cavalryDamage,
                chargeReady: true,
                chargeTimer: 0,
                attackCooldown: 0.78,
                attackTimer: 0,
                swingTimer: 0,
                pendingAttack: null,
                retargetTimer: 0,
                target: null,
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
                speed: 130,
                hp: stats.tankHp,
                maxHp: stats.tankHp,
                lastKnownHp: stats.tankHp,
                armor: 0,
                damage: stats.tankDamage,
                cleaveRadius: stats.tankCleaveRadius,
                attackCooldown: 1.05,
                attackTimer: 0,
                swingTimer: 0,
                pendingAttack: null,
                retargetTimer: 0,
                target: null,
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
            speed: 180,
            hp: stats.swordsmanHp,
            maxHp: stats.swordsmanHp,
            lastKnownHp: stats.swordsmanHp,
            armor: 0,
            damage: stats.swordsmanDamage,
            attackCooldown: 0.65,
            attackTimer: 0,
            swingTimer: 0,
            pendingAttack: null,
            retargetTimer: 0,
            target: null,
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

    static pickTarget(session, soldier, targetCounts) {
        const { wall, enemies } = session;
        const wallRightFace = wall.x + wall.halfThickness;
        let bestEnemy = null;
        let bestScore = -Infinity;

        for (const e of enemies) {
            if (e.hp <= 0 || e.x < wall.x - 8) continue;

            const dist = Math.hypot(e.x - soldier.x, e.y - soldier.y);
            let score = -dist;

            const distToWall = Math.max(0, e.x - (wallRightFace + e.radius));
            if (distToWall <= 12) {
                score += 220;
            } else if (distToWall <= 95) {
                score += 120;
            }

            if (soldier.unitType === 'cavalry' && (e.type === 'saboteur' || e.type === 'boss')) {
                score += 150;
            } else if (e.type === 'saboteur') {
                score += 95;
            }

            const assigned = targetCounts.get(e) || 0;
            const effectiveAssigned = soldier.target === e ? Math.max(0, assigned - 1) : assigned;
            score -= effectiveAssigned * (soldier.unitType === 'archer' ? 35 : 85);

            if (soldier.target === e) {
                score += 65;
            }

            if (score > bestScore) {
                bestScore = score;
                bestEnemy = e;
            }
        }

        return bestEnemy;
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

    static _updateCombatSoldiers(session, dt) {
        const { soldiers, enemies, wall, king } = session;
        const wallRightFace = wall.x + wall.halfThickness;
        const gateMidY = (wall.gateTopY + wall.gateBottomY) * 0.5;

        const targetCounts = new Map();
        for (const s of soldiers) {
            if (s.target && s.target.hp > 0) {
                targetCounts.set(s.target, (targetCounts.get(s.target) || 0) + 1);
            }
        }

        for (let i = soldiers.length - 1; i >= 0; i--) {
            const s = soldiers[i];

            if (s.armor > 0 && s.hp < s.lastKnownHp) {
                const rawDmg = s.lastKnownHp - s.hp;
                s.hp += rawDmg * s.armor;
            }

            if (s.hitFlash > 0) s.hitFlash -= dt;
            if (s.attackTimer > 0) s.attackTimer -= dt;
            if (s.swingTimer > 0) s.swingTimer -= dt;
            if (s.retargetTimer > 0) s.retargetTimer -= dt;

            if (s.pendingAttack && s.swingTimer <= s.pendingAttack.hitAt) {
                const pending = s.pendingAttack;
                s.pendingAttack = null;
                this._resolvePendingAttack(session, s, pending);
            }

            const isInsideVillage = s.x <= wallRightFace + 2;

            const currentTargetInvalid =
                !s.target ||
                s.target.hp <= 0 ||
                enemies.indexOf(s.target) === -1 ||
                s.target.x < wall.x - 8;

            if (currentTargetInvalid || s.retargetTimer <= 0) {
                if (s.target) {
                    const prevCount = targetCounts.get(s.target) || 0;
                    if (prevCount > 0) targetCounts.set(s.target, prevCount - 1);
                }
                s.target = this.pickTarget(session, s, targetCounts);
                if (s.target) {
                    targetCounts.set(s.target, (targetCounts.get(s.target) || 0) + 1);
                }
                s.retargetTimer = 0.25 + (i % 4) * 0.05;
            }

            let destX = s.guardX;
            let destY = s.guardY;

            if (isInsideVillage) {
                if (s.x < wall.x - 10 && Math.abs(s.y - gateMidY) > 22) {
                    destX = wall.x - 28;
                    destY = gateMidY;
                } else {
                    destX = wallRightFace + s.radius + 20;
                    destY = gateMidY;
                }
            } else if (s.target) {
                const t = s.target;
                const flankOffsetY = ((s.slotSeed % 3) - 1) * 14;

                if (s.unitType === 'archer') {
                    const preferredRange = Math.max(80, s.range - 50);
                    const desiredX = t.x - preferredRange + (s.slotSeed - 2) * 10;
                    destX = Math.max(wallRightFace + 28, Math.min(1190, desiredX));
                    destY = Math.max(100, Math.min(678, s.guardY * 0.35 + t.y * 0.65 + flankOffsetY));
                } else {
                    const isHuggingWall = t.x <= wallRightFace + t.radius + 24;
                    if (isHuggingWall) {
                        destX = Math.max(wallRightFace + s.radius + 6, t.x + t.radius + 10);
                        destY = Math.max(100, Math.min(678, t.y + flankOffsetY));
                    } else {
                        destX = Math.max(wallRightFace + s.radius + 6, t.x - t.radius - 14);
                        destY = Math.max(100, Math.min(678, t.y + flankOffsetY * 0.5));
                    }
                }
            } else if (king && king.x > wallRightFace + 40) {
                const formationOffset = s.unitType === 'archer' ? -95 : s.unitType === 'tank' ? -20 : 15;
                destX = Math.max(s.guardX, Math.min(1180, king.x + formationOffset + (s.slotSeed - 2) * 12));
                destY = s.guardY;
            }

            const dx = destX - s.x;
            const dy = destY - s.y;
            const dist = Math.hypot(dx, dy);

            if (dist > 6) {
                const vx = (dx / dist) * s.speed;
                const vy = (dy / dist) * s.speed;
                moveWithWallCollision(s, vx * dt, vy * dt, s.radius, wall, false);
                if (Math.abs(vx) > 14 && !s.pendingAttack) {
                    s.facingX = vx > 0 ? 1 : -1;
                }
                if (s.unitType === 'cavalry') {
                    s.chargeTimer += dt;
                    if (s.chargeTimer >= 1.2) {
                        s.chargeReady = true;
                    }
                }
            }

            if (s.unitType === 'archer') {
                this._updateArcherCombat(session, s);
            } else {
                this._updateMeleeCombat(session, s);
            }

            s.lastKnownHp = s.hp;

            if (s.hp <= 0) {
                session.spawnParticles(s.x, s.y, '#90e0ef', 10);
                soldiers.splice(i, 1);
            }
        }
    }

    static _updateArcherCombat(session, s) {
        const { enemies, wall } = session;
        if (s.attackTimer > 0 || s.pendingAttack) return;

        let bestTarget = null;
        let bestDist = Infinity;

        for (const e of enemies) {
            if (e.hp <= 0 || e.x < wall.x - 4) continue;
            const d = Math.hypot(e.x - s.x, e.y - s.y);
            if (d <= s.range + e.radius) {
                const scoreDist = e === s.target ? d - 40 : d;
                if (scoreDist < bestDist) {
                    bestDist = scoreDist;
                    bestTarget = e;
                }
            }
        }

        if (bestTarget) {
            const swingDuration = 0.36;
            s.attackTimer = s.attackCooldown;
            s.swingTimer = swingDuration;
            s.facingX = bestTarget.x >= s.x ? 1 : -1;
            s.pendingAttack = {
                type: 'archer',
                target: bestTarget,
                hitAt: swingDuration * 0.55
            };
        }
    }

    static _updateMeleeCombat(session, s) {
        const { enemies, wall } = session;
        if (s.attackTimer > 0 || s.pendingAttack) return;

        let strikeTarget = null;
        let bestMeleeDist = Infinity;
        const triggerReach = s.unitType === 'tank'
            ? Math.max(42, Math.round(s.cleaveRadius * 0.72))
            : 42;

        for (const e of enemies) {
            if (e.hp <= 0) continue;
            if (!hasLineOfSightAcrossWall(s.x, s.y, e.x, e.y, wall)) continue;
            const d = Math.hypot(e.x - s.x, e.y - s.y);
            if (d <= e.radius + triggerReach) {
                const effectiveDist = e === s.target ? d - 20 : d;
                if (effectiveDist < bestMeleeDist) {
                    bestMeleeDist = effectiveDist;
                    strikeTarget = e;
                }
            }
        }

        if (!strikeTarget) return;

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
            const arrowSpeed = 560;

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
            const dmg = isCharge ? Math.round(s.damage * 2.0) : s.damage;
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