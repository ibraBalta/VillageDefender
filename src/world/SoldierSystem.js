import { moveWithWallCollision, hasLineOfSightAcrossWall } from './physics.js';

export class SoldierSystem {
    static spawnSoldier(session, plotIndex, x, y, buildingLevel) {
        const laneIndex = (plotIndex * 2 + session.soldiers.length) % 5;
        const laneY = 125 + laneIndex * 128 + (Math.random() - 0.5) * 24;

        session.soldiers.push({
            plotIndex,
            slotSeed: (plotIndex * 3 + session.soldiers.length) % 5,
            x,
            y,
            radius: 12,
            guardX: session.wall.x + 175 + (plotIndex % 3) * 28 + (Math.random() - 0.5) * 20,
            guardY: Math.max(110, Math.min(660, laneY)),
            speed: 175,
            hp: 75 + (buildingLevel - 1) * 35,
            maxHp: 75 + (buildingLevel - 1) * 35,
            damage: 16 + (buildingLevel - 1) * 9,
            attackCooldown: 0.72,
            attackTimer: 0,
            swingTimer: 0,
            retargetTimer: 0,
            target: null,
            facingX: 1,
            hitFlash: 0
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

            if (e.type === 'saboteur') {
                score += 95;
            }

            const assigned = targetCounts.get(e) || 0;
            const effectiveAssigned = soldier.target === e ? Math.max(0, assigned - 1) : assigned;
            score -= effectiveAssigned * 85;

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
        const { soldiers, enemies, wall } = session;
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
            if (s.hitFlash > 0) s.hitFlash -= dt;
            if (s.attackTimer > 0) s.attackTimer -= dt;
            if (s.swingTimer > 0) s.swingTimer -= dt;
            if (s.retargetTimer > 0) s.retargetTimer -= dt;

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
                const isHuggingWall = t.x <= wallRightFace + t.radius + 24;

                if (isHuggingWall) {
                    destX = Math.max(wallRightFace + s.radius + 6, t.x + t.radius + 10);
                    destY = Math.max(100, Math.min(678, t.y + flankOffsetY));
                } else {
                    destX = Math.max(wallRightFace + s.radius + 6, t.x - t.radius - 14);
                    destY = Math.max(100, Math.min(678, t.y + flankOffsetY * 0.5));
                }
            }

            const dx = destX - s.x;
            const dy = destY - s.y;
            const dist = Math.hypot(dx, dy);

            if (dist > 6) {
                const vx = (dx / dist) * s.speed;
                const vy = (dy / dist) * s.speed;
                moveWithWallCollision(s, vx * dt, vy * dt, s.radius, wall, false);
                if (Math.abs(vx) > 14) {
                    s.facingX = vx > 0 ? 1 : -1;
                }
            }

            // Frappe la cible prioritaire ou tout ennemi au contact
            let strikeTarget = null;
            let bestMeleeDist = Infinity;

            for (const e of enemies) {
                if (e.hp <= 0) continue;
                if (!hasLineOfSightAcrossWall(s.x, s.y, e.x, e.y, wall)) continue;
                const d = Math.hypot(e.x - s.x, e.y - s.y);
                if (d <= e.radius + 42) {
                    const effectiveDist = e === s.target ? d - 20 : d;
                    if (effectiveDist < bestMeleeDist) {
                        bestMeleeDist = effectiveDist;
                        strikeTarget = e;
                    }
                }
            }

            if (strikeTarget && s.attackTimer <= 0) {
                s.attackTimer = s.attackCooldown;
                s.swingTimer = 0.2;
                const angle = Math.atan2(strikeTarget.y - s.y, strikeTarget.x - s.x);
                if (Math.abs(strikeTarget.x - s.x) > 3) {
                    s.facingX = strikeTarget.x >= s.x ? 1 : -1;
                }

                session.slashes.push({
                    x: s.x,
                    y: s.y,
                    angle,
                    radius: 44,
                    alpha: 0.75
                });

                session._damageEnemy(strikeTarget, s.damage, false);
            }

            if (s.hp <= 0) {
                session.spawnParticles(s.x, s.y, '#90e0ef', 10);
                soldiers.splice(i, 1);
            }
        }
    }
}