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

        if (unitType === 'summoner') {
            session.soldiers.push({
                unitType: 'summoner',
                plotIndex,
                slotSeed: (plotIndex * 3 + session.soldiers.length) % 5,
                x,
                y,
                radius: 12,
                scale: 1,
                guardX: session.wall.x + 100 + (plotIndex % 3) * 18,
                guardY: clampedLaneY,
                speed: stats.summonerSpeed ?? 26,
                hp: stats.summonerHp,
                maxHp: stats.summonerHp,
                lastKnownHp: stats.summonerHp,
                armor: 0,
                damage: stats.summonerDamage,
                range: stats.summonerRange ?? 270,
                attackCooldown: stats.summonerCooldown ?? 1.85,
                attackTimer: 0.45,
                summonCooldown: stats.summonerSummonCooldown ?? 5.2,
                summonTimer: 2.0,
                swingTimer: 0,
                pendingAttack: null,
                facingX: 1,
                hitFlash: 0
            });
            return;
        }

        if (unitType === 'mortar') {
            session.soldiers.push({
                unitType: 'mortar',
                plotIndex,
                slotSeed: (plotIndex * 3 + session.soldiers.length) % 5,
                x,
                y,
                radius: 12,
                scale: 1,
                guardX: session.wall.x + 92 + (plotIndex % 3) * 18,
                guardY: clampedLaneY,
                speed: stats.mortarSpeed ?? 24,
                hp: stats.mortarHp,
                maxHp: stats.mortarHp,
                lastKnownHp: stats.mortarHp,
                armor: 0,
                damage: stats.mortarDamage,
                range: stats.mortarRange ?? 290,
                explosionRadius: stats.mortarRadius ?? 58,
                attackCooldown: stats.mortarCooldown ?? 2.5,
                attackTimer: 0.6,
                swingTimer: 0,
                pendingAttack: null,
                facingX: 1,
                hitFlash: 0
            });
            return;
        }

        if (unitType === 'golem') {
            session.soldiers.push({
                unitType: 'golem',
                plotIndex,
                slotSeed: (plotIndex * 3 + session.soldiers.length) % 5,
                x,
                y,
                radius: 17,
                scale: 1.05,
                guardX: session.wall.x + 135 + (plotIndex % 2) * 22,
                guardY: clampedLaneY,
                speed: stats.golemSpeed ?? 40,
                hp: stats.golemHp,
                maxHp: stats.golemHp,
                lastKnownHp: stats.golemHp,
                armor: 0.18,
                damage: stats.golemDamage,
                miniMult: stats.golemMiniMult ?? 0.45,
                isMini: false,
                attackCooldown: stats.golemCooldown ?? 1.25,
                attackTimer: 0,
                swingTimer: 0,
                pendingAttack: null,
                facingX: 1,
                hitFlash: 0
            });
            return;
        }

        if (unitType === 'ally_minion') {
            session.soldiers.push({
                unitType: 'ally_minion',
                plotIndex,
                slotSeed: (plotIndex * 3 + session.soldiers.length) % 5,
                x,
                y,
                radius: 9,
                scale: 0.82,
                guardX: session.wall.x + 185,
                guardY: clampedLaneY,
                speed: 86,
                hp: stats.minionHp ?? 48,
                maxHp: stats.minionHp ?? 48,
                lastKnownHp: stats.minionHp ?? 48,
                armor: 0,
                damage: stats.minionDamage ?? 12,
                attackCooldown: 0.78,
                attackTimer: 0,
                swingTimer: 0,
                pendingAttack: null,
                facingX: 1,
                hitFlash: 0,
                isSummoned: true
            });
            return;
        }

        if (unitType === 'kamikaze') {
            session.soldiers.push({
                unitType: 'kamikaze',
                plotIndex,
                slotSeed: (plotIndex * 3 + session.soldiers.length) % 5,
                x,
                y,
                radius: 12,
                scale: 1,
                guardX: session.wall.x + 205 + (plotIndex % 3) * 20,
                guardY: clampedLaneY,
                speed: stats.kamikazeSpeed ?? 110, // Équivalent saboteur
                hp: stats.kamikazeHp,
                maxHp: stats.kamikazeHp,
                lastKnownHp: stats.kamikazeHp,
                armor: 0,
                damage: stats.kamikazeDamage,
                explosionRadius: stats.kamikazeRadius ?? 75,
                primingTimer: 0,
                attackCooldown: 1.0,
                attackTimer: 0,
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
                speed: stats.cavalrySpeed ?? 115,
                hp: stats.cavalryHp,
                maxHp: stats.cavalryHp,
                lastKnownHp: stats.cavalryHp,
                armor: 0.12,
                damage: stats.cavalryDamage,
                dashSpeed: Math.max(460, (stats.cavalrySpeed ?? 115) * 4.2),
                dashDuration: 0.22,
                dashTriggerRange: 135,
                dashHitRadius: 34,
                dashTimer: 0,
                dashDirX: 1,
                dashDirY: 0,
                hitEnemiesThisDash: new Set(),
                dashGhosts: [],
                attackCooldown: stats.cavalryCooldown ?? 1.35,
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

    static update(session, dt) {
        this._updateCombatSoldiers(session, dt);
    }

    static _distPointToSegment(px, py, x1, y1, x2, y2) {
        const vx = x2 - x1;
        const vy = y2 - y1;
        const lenSq = vx * vx + vy * vy;
        if (lenSq < 0.0001) return Math.hypot(px - x1, py - y1);
        const t = Math.max(0, Math.min(1, ((px - x1) * vx + (py - y1) * vy) / lenSq));
        return Math.hypot(px - (x1 + t * vx), py - (y1 + t * vy));
    }

    static _detonateKamikaze(session, kamikaze, index) {
        const { enemies, wall, soldiers, audio, renderer } = session;
        const radius = kamikaze.explosionRadius || 75;

        audio.playExplosion();
        renderer.triggerShake(7, 0.18);
        session.spawnParticles(kamikaze.x, kamikaze.y, '#ff9f1c', 18);
        session.scars.push({ x: kamikaze.x, y: kamikaze.y, radius: Math.round(radius * 0.45), alpha: 0.55 });

        for (let i = enemies.length - 1; i >= 0; i--) {
            const e = enemies[i];
            if (e.hp <= 0) continue;
            if (!hasLineOfSightAcrossWall(kamikaze.x, kamikaze.y, e.x, e.y, wall)) continue;
            if (Math.hypot(e.x - kamikaze.x, e.y - kamikaze.y) < radius) {
                session._damageEnemy(e, kamikaze.damage, false);
            }
        }

        soldiers.splice(index, 1);
    }

    static _findEnemyInRange(session, s) {
        const { enemies, wall } = session;
        let bestTarget = null;
        let bestDist = Infinity;

        if (s.unitType === 'archer' || s.unitType === 'summoner' || s.unitType === 'mortar') {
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

            if (s.dashGhosts && s.dashGhosts.length > 0) {
                for (let g = s.dashGhosts.length - 1; g >= 0; g--) {
                    s.dashGhosts[g].alpha -= dt * 4.5;
                    if (s.dashGhosts[g].alpha <= 0) s.dashGhosts.splice(g, 1);
                }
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
            } else if (s.unitType === 'kamikaze') {
                if (s.primingTimer > 0) {
                    s.primingTimer -= dt;
                    if (s.primingTimer <= 0) {
                        this._detonateKamikaze(session, s, i);
                        continue;
                    }
                } else {
                    const contactEnemy = this._findEnemyInRange(session, s);
                    if (contactEnemy) {
                        s.facingX = contactEnemy.x >= s.x ? 1 : -1;
                        s.primingTimer = 0.24;
                        s.swingTimer = 0.24;
                    } else {
                        const aggroEnemy = this._findNearestAggroEnemy(session, s, 550);
                        const destX = aggroEnemy ? aggroEnemy.x : 1220;
                        const destY = aggroEnemy ? aggroEnemy.y : s.guardY;
                        const dx = aggroEnemy ? destX - s.x : Math.max(0, destX - s.x);
                        const dy = destY - s.y;
                        const dist = Math.hypot(dx, dy);

                        if (dist > 4) {
                            const vx = (dx / dist) * s.speed;
                            const vy = (dy / dist) * s.speed;
                            moveWithWallCollision(s, vx * dt, vy * dt, s.radius, wall, false);
                            if (Math.abs(dx) > 2) s.facingX = dx >= 0 ? 1 : -1;
                        }
                    }
                }
            } else if (s.unitType === 'cavalry') {
                if (s.dashTimer > 0) {
                    s.dashTimer -= dt;
                    const prevX = s.x;
                    const prevY = s.y;
                    s.dashGhosts.push({ x: s.x, y: s.y, facingX: s.facingX, alpha: 0.85 });

                    moveWithWallCollision(
                        s,
                        s.dashDirX * s.dashSpeed * dt,
                        s.dashDirY * s.dashSpeed * dt,
                        s.radius,
                        wall,
                        false
                    );
                    s.x = Math.max(wallRightFace + s.radius, Math.min(1240, s.x));
                    s.y = Math.max(96, Math.min(682, s.y));

                    for (let ei = session.enemies.length - 1; ei >= 0; ei--) {
                        const e = session.enemies[ei];
                        if (e.hp <= 0 || s.hitEnemiesThisDash.has(e)) continue;
                        if (!hasLineOfSightAcrossWall(s.x, s.y, e.x, e.y, wall)) continue;
                        const distSeg = this._distPointToSegment(e.x, e.y, prevX, prevY, s.x, s.y);
                        if (distSeg <= e.radius + s.dashHitRadius) {
                            s.hitEnemiesThisDash.add(e);
                            session.spawnParticles(e.x, e.y, '#fde047', 6);
                            session._damageEnemy(e, s.damage, false);
                        }
                    }

                    if (Math.random() < 0.65) {
                        session.particles.push({
                            x: s.x - s.dashDirX * 14 + (Math.random() - 0.5) * 8,
                            y: s.y + (Math.random() - 0.5) * 8,
                            z: 6,
                            vx: -s.dashDirX * 40,
                            vy: -s.dashDirY * 25,
                            vz: 20 + Math.random() * 25,
                            size: 4,
                            color: '#fde047',
                            life: 0.22,
                            maxLife: 0.22
                        });
                    }

                    if (s.dashTimer <= 0) {
                        s.hitEnemiesThisDash.clear();
                    }
                } else {
                    const dashTarget = this._findNearestAggroEnemy(session, s, s.dashTriggerRange);
                    if (dashTarget && s.attackTimer <= 0) {
                        const dx = dashTarget.x - s.x;
                        const dy = dashTarget.y - s.y;
                        const dist = Math.hypot(dx, dy);
                        if (dist > 0.001) {
                            s.dashDirX = dx / dist;
                            s.dashDirY = dy / dist;
                        } else {
                            s.dashDirX = s.facingX >= 0 ? 1 : -1;
                            s.dashDirY = 0;
                        }
                        if (Math.abs(s.dashDirX) > 0.05) {
                            s.facingX = s.dashDirX >= 0 ? 1 : -1;
                        }
                        s.dashTimer = s.dashDuration;
                        s.attackTimer = s.attackCooldown;
                        s.swingTimer = s.dashDuration;
                        s.hitEnemiesThisDash.clear();
                        session.spawnParticles(s.x, s.y, '#fde047', 8);
                    } else {
                        const aggroEnemy = dashTarget || this._findNearestAggroEnemy(session, s, 380);
                        if (aggroEnemy) {
                            const dx = aggroEnemy.x - s.x;
                            const dy = aggroEnemy.y - s.y;
                            const dist = Math.hypot(dx, dy);
                            if (Math.abs(dx) > 2) s.facingX = dx >= 0 ? 1 : -1;

                            if (dist > 26) {
                                moveWithWallCollision(
                                    s,
                                    (dx / dist) * s.speed * dt,
                                    (dy / dist) * s.speed * dt,
                                    s.radius,
                                    wall,
                                    false
                                );
                            }
                        } else {
                            const destX = 1220;
                            const destY = s.guardY;
                            const dx = Math.max(0, destX - s.x);
                            const dy = destY - s.y;
                            const dist = Math.hypot(dx, dy);

                            if (dist > 4) {
                                moveWithWallCollision(
                                    s,
                                    Math.max(0, (dx / dist) * s.speed) * dt,
                                    (dy / dist) * s.speed * dt,
                                    s.radius,
                                    wall,
                                    false
                                );
                                s.facingX = 1;
                            }
                        }
                    }
                }
            } else if (s.unitType === 'archer' || s.unitType === 'summoner' || s.unitType === 'mortar') {
                // Invocation périodique pour le Summoner allié (plafond de 40 serviteurs actifs)
                if (s.unitType === 'summoner') {
                    s.summonTimer -= dt;
                    if (s.summonTimer <= 0) {
                        s.summonTimer = s.summonCooldown || 5.2;
                        const activeMinions = soldiers.filter((u) => u.isSummoned).length;
                        if (activeMinions < 40) {
                            const toSpawn = Math.min(2, 40 - activeMinions);
                            for (let m = 0; m < toSpawn; m++) {
                                const my = Math.max(98, Math.min(678, s.y + (m === 0 ? -16 : 16)));
                                SoldierSystem.spawnUnit(session, 'ally_minion', s.plotIndex, s.x + 18, my);
                            }
                            session.spawnParticles(s.x + 14, s.y, '#c084fc', 8);
                        }
                    }
                }

                const targetInRange = this._findEnemyInRange(session, s);

                if (targetInRange) {
                    if (s.unitType === 'mortar') {
                        this._triggerMortarAttack(s, targetInRange);
                    } else {
                        this._triggerArcherAttack(s, targetInRange);
                    }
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
                        }
                    }
                }
            }

            s.lastKnownHp = s.hp;

            if (s.hp <= 0) {
                session.spawnParticles(s.x, s.y, s.unitType === 'golem' ? '#94a3b8' : '#90e0ef', 10);
                // Division du Golem allié en 2 mini-golems rapides à sa mort
                if (s.unitType === 'golem' && !s.isMini) {
                    const miniMult = s.miniMult ?? 0.45;
                    const miniHp = Math.max(25, Math.round(s.maxHp * miniMult));
                    const miniDmg = Math.max(8, Math.round(s.damage * (0.55 + (miniMult - 0.45) * 0.5)));
                    for (let k = 0; k < 2; k++) {
                        soldiers.push({
                            unitType: 'golem',
                            plotIndex: s.plotIndex,
                            slotSeed: s.slotSeed,
                            x: Math.max(wallRightFace + 12, Math.min(1235, s.x + (k === 0 ? -12 : 12))),
                            y: Math.max(98, Math.min(678, s.y + (k === 0 ? -14 : 14))),
                            radius: 11,
                            scale: 0.66,
                            guardX: s.guardX,
                            guardY: s.guardY,
                            speed: 78,
                            hp: miniHp,
                            maxHp: miniHp,
                            lastKnownHp: miniHp,
                            armor: 0.1,
                            damage: miniDmg,
                            isMini: true,
                            attackCooldown: 0.9,
                            attackTimer: 0.1,
                            swingTimer: 0,
                            pendingAttack: null,
                            facingX: s.facingX,
                            hitFlash: 0.12
                        });
                    }
                }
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
            type: s.unitType === 'summoner' ? 'summoner' : 'archer',
            target,
            hitAt: swingDuration * 0.55
        };
    }

    static _triggerMortarAttack(s, target) {
        if (s.attackTimer > 0 || s.pendingAttack || !target) return;

        const swingDuration = 0.42;
        s.attackTimer = s.attackCooldown;
        s.swingTimer = swingDuration;
        s.facingX = target.x >= s.x ? 1 : -1;
        s.pendingAttack = {
            type: 'mortar',
            target,
            targetX: target.x,
            targetY: target.y,
            hitAt: swingDuration * 0.55
        };
    }

    static _triggerMeleeAttack(s, strikeTarget) {
        if (s.attackTimer > 0 || s.pendingAttack || !strikeTarget) return;

        const swingDuration = s.unitType === 'tank' ? 0.44 : 0.34;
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

        if (pending.type === 'mortar') {
            let tx = pending.targetX;
            let ty = pending.targetY;
            if (pending.target && pending.target.hp > 0 && enemies.indexOf(pending.target) !== -1) {
                tx = pending.target.x;
                ty = pending.target.y;
            }
            s.facingX = tx >= s.x ? 1 : -1;
            session.audio.playHit(0.95);
            session.telegraphs.push({
                isAlly: true,
                x: Math.max(wall.x + wall.halfThickness + 24, Math.min(1235, tx)),
                y: Math.max(102, Math.min(672, ty)),
                radius: s.explosionRadius || 58,
                elapsed: 0,
                duration: 0.85,
                damage: s.damage
            });
            return;
        }

        if (pending.type === 'archer' || pending.type === 'summoner') {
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
            if (pending.type === 'archer') session.audio.playArrowShoot();
            else session.audio.playHit(1.25);

            const startX = s.x + s.facingX * 12;
            const startY = s.y - 22;
            const dx = target.x - startX;
            const dy = (target.y - 18) - startY;
            const len = Math.max(1, Math.hypot(dx, dy));
            const arrowSpeed = pending.type === 'summoner' ? 400 : 520;

            session.arrows.push({
                x: startX,
                y: startY,
                vx: (dx / len) * arrowSpeed,
                vy: (dy / len) * arrowSpeed,
                target,
                speed: arrowSpeed,
                damage: s.damage,
                isFire: pending.type === 'summoner'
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

        if (pending.type === 'tank') {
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