import { moveWithWallCollision, hasLineOfSightAcrossWall } from './physics.js';
import { getLevelConfig } from './LevelConfig.js';

export class EnemySystem {
    static updateSpawner(session, dt) {
        const prepDuration = session.prepDuration || 0;
        const waveTime = session.time - prepDuration;
        if (waveTime < 0) return;

        const levelCfg = session.levelConfig || getLevelConfig(session.level);
        const escortReserved = session.hasBoss
            ? Math.min(session.totalWaveEnemies, levelCfg.boss?.escortCount ?? 15)
            : 0;
        const regularWaveTarget = Math.max(0, session.totalWaveEnemies - escortReserved);

        const progress = Math.min(1, waveTime / session.levelDuration);

        if (waveTime < session.levelDuration) {
            const exponent = session.spawnExponent || 2.0;
            const curvedProgress = 0.2 * progress + 0.8 * Math.pow(progress, exponent);
            const targetSpawned = Math.floor(curvedProgress * regularWaveTarget);

            if (!session.nextGroupSize || session.nextGroupSize < 1) {
                session.nextGroupSize = this._rollGroupSize(session, progress);
            }

            while (session.enemiesSpawned < targetSpawned) {
                const remaining = regularWaveTarget - session.enemiesSpawned;
                const due = targetSpawned - session.enemiesSpawned;

                if (due < session.nextGroupSize && progress < 0.96) {
                    break;
                }

                const count = Math.min(session.nextGroupSize, remaining);
                if (count <= 0) break;
                this.spawnEnemyGroup(session, progress, count);
                session.enemiesSpawned += count;
                session.nextGroupSize = this._rollGroupSize(session, progress);
            }
            return;
        }

        // Apparition du Boss + dernier groupe d'escorte en même temps
        if (session.hasBoss && !session.bossSpawned) {
            session.bossSpawned = true;
            session.bossBannerTimer = 2.6;
            session.audio.playBossHorn();
            session.renderer.triggerShake(10, 0.35);
            this.spawnBoss(session);

            const remainingMobs = session.totalWaveEnemies - session.enemiesSpawned;
            const finalGroupCount = Math.min(
                remainingMobs,
                Math.max(escortReserved, 10)
            );
            if (finalGroupCount > 0) {
                this.spawnEnemyGroup(session, 1, finalGroupCount);
                session.enemiesSpawned += finalGroupCount;
            }
        }

        // Termine le spawn de tous les mobs restants du quota total sans plafond actif
        while (session.enemiesSpawned < session.totalWaveEnemies) {
            const remaining = session.totalWaveEnemies - session.enemiesSpawned;
            const count = Math.min(session.nextGroupSize || 6, remaining);
            if (count <= 0) break;
            this.spawnEnemyGroup(session, 1, count);
            session.enemiesSpawned += count;
            session.nextGroupSize = this._rollGroupSize(session, 1);
        }

        // Victoire uniquement quand TOUS les mobs ET le Boss (si présent) sont éliminés
        const allMobsSpawned = session.enemiesSpawned >= session.totalWaveEnemies;
        const bossCleared = !session.hasBoss || (session.bossSpawned && (!session.bossRef || session.bossRef.hp <= 0));

        if (allMobsSpawned && bossCleared && session.enemies.length === 0) {
            session._finishRun('victory');
        }
    }

    static _rollGroupSize(session, progress) {
        const baseMin = session.minGroupSize ?? 2;
        const baseMax = session.maxGroupSize ?? 16;

        const minSize = Math.max(1, Math.round(baseMin + Math.pow(progress, 1.5) * 4));
        const maxSize = Math.max(
            minSize,
            Math.round(baseMin + 1 + Math.pow(progress, 1.35) * (baseMax - baseMin))
        );

        return minSize + Math.floor(Math.random() * (maxSize - minSize + 1));
    }

    static _pickEnemyTemplate(pool, progress, level = 1) {
        const eligible = pool.filter((c) => level >= (c.minLevel ?? 1));
        const activePool = eligible.length > 0 ? eligible : pool;
        const roll = Math.random();

        let template = activePool[activePool.length - 1];
        for (const candidate of activePool) {
            if (progress > candidate.minProgress && roll < candidate.maxRoll) {
                template = candidate;
                break;
            }
        }
        return template;
    }

    static spawnWaveEnemy(session, progress) {
        this.spawnEnemyGroup(session, progress, 1);
    }

    static spawnEnemyGroup(session, progress, count) {
        const levelCfg = session.levelConfig || getLevelConfig(session.level);
        const pool = levelCfg.enemyPool;
        if (!pool || pool.length === 0 || count <= 0) return;

        const anchorY = 135 + Math.random() * 500;
        const spreadY = Math.min(130, 32 + count * 10);
        const spreadX = Math.min(140, 18 + count * 11);

        // 45 % de meutes homogènes, 55 % d'escouades mixtes
        const homogeneous = count >= 3 && Math.random() < 0.45;
        const sharedTemplate = homogeneous
            ? this._pickEnemyTemplate(pool, progress, session.level)
            : null;

        for (let idx = 0; idx < count; idx++) {
            const template =
                sharedTemplate || this._pickEnemyTemplate(pool, progress, session.level);
            const isRanged = template.type === 'skeleton_archer';

            const roleOffsetX = isRanged ? 28 + Math.random() * 24 : Math.random() * spreadX;
            const offsetY = (Math.random() - 0.5) * 2 * spreadY;

            const spawnX = 1265 + roleOffsetX;
            const spawnY = Math.max(105, Math.min(665, anchorY + offsetY));

            this._spawnEnemyFromTemplate(session, levelCfg, template, spawnX, spawnY);
        }
    }

    static _spawnEnemyFromTemplate(session, levelCfg, template, spawnX, spawnY) {
        const scale = levelCfg.enemyScale;
        const speedBonus = Math.min(
            template.maxBonusSpeed ?? 30,
            session.level * (template.speedPerLevel ?? 2.2)
        );
        const maxHp = Math.round(template.baseHp * scale);

        const enemy = {
            type: template.type,
            archetype: template.archetype || undefined,
            x: spawnX,
            y: spawnY,
            radius: template.radius,
            height: template.height,
            speed: template.baseSpeed + speedBonus,
            hp: maxHp,
            maxHp,
            damage: Math.round(template.baseDamage * scale),
            attackCooldown: template.attackCooldown,
            attackTimer: template.initialAttackTimer ?? 0,
            swingTimer: 0,
            pendingAttack: null,
            facingX: -1,
            coinDrop: template.coinDrop,
            crownValue: template.crownValue,
            hitFlash: 0,
            glowType: template.glowType || null,
            glowScale: template.glowScale || 0.75
        };

        if (template.attackRange !== undefined) {
            enemy.attackRange = template.attackRange;
        }
        if (template.explosionRadius !== undefined) {
            enemy.explosionRadius = template.explosionRadius;
        }
        if (template.type === 'saboteur') {
            enemy.primingTimer = 0;
        }
        if (template.type === 'dark_lancer') {
            enemy.dashSpeed = Math.max(440, enemy.speed * 4.0);
            enemy.dashDuration = template.dashDuration ?? 0.22;
            enemy.dashTriggerRange = template.dashTriggerRange ?? 145;
            enemy.dashHitRadius = template.dashHitRadius ?? 28;
            enemy.dashTimer = 0;
            enemy.dashDirX = -1;
            enemy.dashDirY = 0;
            enemy.hitTargetsThisDash = new Set();
            enemy.dashGhosts = [];
        }
        if (template.type === 'necromancer') {
            enemy.summonCooldown = template.summonCooldown ?? 5.5;
            enemy.summonTimer = 2.2;
            enemy.summonCount = template.summonCount ?? 2;
        }

        session.enemies.push(enemy);
    }

    static spawnBoss(session) {
        const levelCfg = session.levelConfig || getLevelConfig(session.level);
        const bossCfg = levelCfg.boss;
        if (!bossCfg) return;

        const scale = bossCfg.baseScale + (session.level - 1) * bossCfg.scalePerLevel;
        const maxHp = Math.round(bossCfg.baseHp * scale);

        const boss = {
            type: bossCfg.type,
            isBoss: true,
            x: 1240,
            y: 380,
            radius: bossCfg.radius,
            height: bossCfg.height,
            speed: bossCfg.speed,
            hp: maxHp,
            maxHp,
            damage: Math.round(bossCfg.baseDamage * scale),
            attackCooldown: bossCfg.attackCooldown,
            attackTimer: 0,
            swingTimer: 0,
            pendingAttack: null,
            pendingSlam: null,
            slamTimer: bossCfg.slamTimer ?? 2.8,
            slamCooldown: bossCfg.slamCooldown ?? 3.8,
            slamRadius: bossCfg.slamRadius ?? 105,
            slamDamageMult: bossCfg.slamDamageMult ?? 1.4,
            // Champs pour eclipse_general (double dash + traînée de flammes pourpres + invocation)
            dashCooldown: bossCfg.dashCooldown ?? 4.0,
            dashCycleTimer: 2.2,
            dashSpeed: bossCfg.dashSpeed ?? 540,
            dashDuration: bossCfg.dashDuration ?? 0.28,
            dashHitRadius: bossCfg.dashHitRadius ?? 42,
            dashTimer: 0,
            dashGapTimer: 0,
            dashesRemaining: 0,
            dashDirX: -1,
            dashDirY: 0,
            hitTargetsThisDash: new Set(),
            dashGhosts: [],
            trailSpawnTimer: 0,
            trailRadius: bossCfg.trailRadius ?? 34,
            trailDuration: bossCfg.trailDuration ?? 3.6,
            trailDps: Math.round(bossCfg.baseDamage * scale * (bossCfg.trailDpsMult ?? 0.45)),
            summonCount: bossCfg.summonCount ?? 2,
            summonedReinforcements: false,
            facingX: -1,
            coinDrop: bossCfg.coinDrop,
            crownValue: 0,
            hitFlash: 0
        };

        session.bossRef = boss;
        session.enemies.push(boss);
    }

    static _distPointToSegment(px, py, x1, y1, x2, y2) {
        const vx = x2 - x1;
        const vy = y2 - y1;
        const lenSq = vx * vx + vy * vy;
        if (lenSq < 0.0001) return Math.hypot(px - x1, py - y1);
        const t = Math.max(0, Math.min(1, ((px - x1) * vx + (py - y1) * vy) / lenSq));
        return Math.hypot(px - (x1 + t * vx), py - (y1 + t * vy));
    }

    static _spawnSummonedSkeleton(session, x, y, levelCfg) {
        const scale = levelCfg.enemyScale;
        session.enemies.push({
            type: 'minion_skeleton',
            isSummoned: true,
            x: Math.max(session.wall.x + session.wall.halfThickness + 16, Math.min(1255, x)),
            y: Math.max(98, Math.min(678, y)),
            radius: 12,
            height: 30,
            speed: 88,
            hp: Math.round(24 * scale),
            maxHp: Math.round(24 * scale),
            damage: Math.round(7 * scale),
            attackCooldown: 0.9,
            attackTimer: 0.2,
            swingTimer: 0,
            pendingAttack: null,
            facingX: -1,
            coinDrop: 0,
            crownValue: 0.1,
            hitFlash: 0
        });
    }

    static _spawnBossDarkLancer(session, x, y, levelCfg) {
        const lancerTpl = (levelCfg.enemyPool || []).find((p) => p.type === 'dark_lancer') || {
            type: 'dark_lancer',
            archetype: 'cavalry',
            radius: 18,
            height: 48,
            baseSpeed: 108,
            speedPerLevel: 2.0,
            maxBonusSpeed: 22,
            baseHp: 82,
            baseDamage: 20,
            attackCooldown: 1.45,
            dashTriggerRange: 145,
            dashDuration: 0.22,
            dashHitRadius: 28,
            coinDrop: 4,
            crownValue: 0.9
        };
        this._spawnEnemyFromTemplate(
            session,
            levelCfg,
            lancerTpl,
            Math.max(session.wall.x + session.wall.halfThickness + 24, Math.min(1250, x)),
            Math.max(105, Math.min(665, y))
        );
    }

    static _findNearestAggroTarget(session, e, wallRightFace, maxRange) {
        const { king, soldiers, wall } = session;
        let bestTarget = null;
        let bestDist = maxRange;

        if (king.hp > 0 && king.x > wallRightFace + 6 && hasLineOfSightAcrossWall(e.x, e.y, king.x, king.y, wall)) {
            const dKing = Math.hypot(king.x - e.x, king.y - e.y);
            if (dKing < bestDist) {
                bestDist = dKing;
                bestTarget = king;
            }
        }

        for (const s of soldiers) {
            if (s.hp <= 0 || s.x <= wallRightFace - 4) continue;
            if (!hasLineOfSightAcrossWall(e.x, e.y, s.x, s.y, wall)) continue;
            const d = Math.hypot(s.x - e.x, s.y - e.y);
            if (d < bestDist) {
                bestDist = d;
                bestTarget = s;
            }
        }

        return bestTarget;
    }

    static updateEnemies(session, dt) {
        const { enemies, soldiers, king, wall, telegraphs, audio, renderer } = session;
        const wallRightFace = wall.x + wall.halfThickness;

        for (let i = telegraphs.length - 1; i >= 0; i--) {
            const t = telegraphs[i];
            t.elapsed += dt;
            if (t.elapsed >= t.duration) {
                audio.playExplosion();
                renderer.triggerShake(t.isAlly ? 5 : 9, 0.18);
                session.spawnParticles(t.x, t.y, t.isAlly ? '#38bdf8' : '#ff9f1c', 18);
                session.scars.push({ x: t.x, y: t.y, radius: t.radius * 0.6, alpha: 0.55 });

                if (t.isAlly) {
                    for (let j = enemies.length - 1; j >= 0; j--) {
                        const e = enemies[j];
                        if (e.hp <= 0) continue;
                        if (
                            Math.hypot(e.x - t.x, e.y - t.y) <= t.radius &&
                            hasLineOfSightAcrossWall(t.x, t.y, e.x, e.y, wall)
                        ) {
                            this.damageEnemy(session, e, t.damage, false);
                        }
                    }
                } else {
                    if (
                        Math.hypot(king.x - t.x, king.y - t.y) <= t.radius &&
                        hasLineOfSightAcrossWall(t.x, t.y, king.x, king.y, wall)
                    ) {
                        king.hp -= t.damage;
                        king.hitFlash = 0.15;
                        session.addFloatingText(king.x, king.y - 68, `-${t.damage}`, '#ffd166');
                    }
                    for (const s of soldiers) {
                        if (
                            Math.hypot(s.x - t.x, s.y - t.y) <= t.radius &&
                            hasLineOfSightAcrossWall(t.x, t.y, s.x, s.y, wall)
                        ) {
                            s.hp -= t.damage;
                            s.hitFlash = 0.15;
                        }
                    }
                }
                telegraphs.splice(i, 1);
            }
        }

        // Traînées de flammes pourpres (Général Fantôme - Boss Niv. 10)
        if (session.fireTrails) {
            for (let i = session.fireTrails.length - 1; i >= 0; i--) {
                const tr = session.fireTrails[i];
                tr.life -= dt;
                tr.tickTimer -= dt;
                if (tr.tickTimer <= 0) {
                    tr.tickTimer = 0.25;
                    const tickDmg = Math.max(1, Math.round(tr.dps * 0.25));
                    if (
                        king.hp > 0 &&
                        Math.hypot(king.x - tr.x, king.y - tr.y) <= tr.radius &&
                        hasLineOfSightAcrossWall(tr.x, tr.y, king.x, king.y, wall)
                    ) {
                        king.hp -= tickDmg;
                        king.hitFlash = 0.08;
                        session.addFloatingText(king.x, king.y - 68, `-${tickDmg}`, '#c084fc');
                    }
                    for (const s of soldiers) {
                        if (
                            s.hp > 0 &&
                            Math.hypot(s.x - tr.x, s.y - tr.y) <= tr.radius &&
                            hasLineOfSightAcrossWall(tr.x, tr.y, s.x, s.y, wall)
                        ) {
                            s.hp -= tickDmg;
                            s.hitFlash = 0.08;
                        }
                    }
                }
                if (tr.life <= 0) {
                    session.fireTrails.splice(i, 1);
                }
            }
        }

        for (let i = enemies.length - 1; i >= 0; i--) {
            const e = enemies[i];
            if (e.dashGhosts && e.dashGhosts.length > 0) {
                for (let g = e.dashGhosts.length - 1; g >= 0; g--) {
                    e.dashGhosts[g].alpha -= dt * 4.2;
                    if (e.dashGhosts[g].alpha <= 0) e.dashGhosts.splice(g, 1);
                }
            }
            if (e.hitFlash > 0) e.hitFlash = Math.max(0, e.hitFlash - dt);
            if (e.attackTimer > 0) e.attackTimer = Math.max(0, e.attackTimer - dt);
            if (e.swingTimer > 0) e.swingTimer = Math.max(0, e.swingTimer - dt);

            if (e.pendingAttack && e.swingTimer <= e.pendingAttack.hitAt) {
                const pending = e.pendingAttack;
                e.pendingAttack = null;
                this._resolveEnemyPendingAttack(session, e, pending, wallRightFace);
            }

            if (e.type === 'boss') {
                e.slamTimer -= dt;
                if (e.slamTimer <= 0 && !e.pendingSlam) {
                    e.slamTimer = e.slamCooldown || 3.8;
                    const slamDuration = 0.55;
                    e.swingTimer = slamDuration;
                    e.pendingSlam = { hitAt: slamDuration * 0.55 };

                    const previewPos = this._pickBossSlamTarget(session, e, wallRightFace);
                    e.facingX = previewPos.x >= e.x ? 1 : -1;
                }

                if (e.pendingSlam && e.swingTimer <= e.pendingSlam.hitAt) {
                    e.pendingSlam = null;
                    const slamPos = this._pickBossSlamTarget(session, e, wallRightFace);
                    e.facingX = slamPos.x >= e.x ? 1 : -1;
                    renderer.triggerShake(4, 0.12);
                    telegraphs.push({
                        x: slamPos.x,
                        y: slamPos.y,
                        radius: e.slamRadius || 105,
                        elapsed: 0,
                        duration: 1.15,
                        damage: Math.round(e.damage * (e.slamDamageMult || 1.4))
                    });
                }
            }

            if (e.type === 'eclipse_general') {
                this._updateEclipseGeneral(session, e, wallRightFace, dt);
                continue;
            }

            if (e.type === 'skeleton_archer' || e.type === 'necromancer' || e.type === 'pyromancer') {
                if (e.type === 'necromancer') {
                    e.summonTimer -= dt;
                    if (e.summonTimer <= 0) {
                        e.summonTimer = e.summonCooldown || 5.5;
                        const activeMinions = enemies.filter((m) => m.isSummoned).length;
                        if (activeMinions < 45) {
                            const levelCfg = session.levelConfig || getLevelConfig(session.level);
                            const toSpawn = Math.min(e.summonCount || 2, 45 - activeMinions);
                            for (let k = 0; k < toSpawn; k++) {
                                this._spawnSummonedSkeleton(
                                    session,
                                    e.x - 16,
                                    e.y + (k === 0 ? -16 : 16),
                                    levelCfg
                                );
                            }
                            session.spawnParticles(e.x - 12, e.y, '#c084fc', 8);
                        }
                    }
                }
                this._updateSkeletonArcher(session, e, wallRightFace, dt);
                continue;
            }

            if (e.type === 'dark_lancer') {
                this._updateDarkLancer(session, e, wallRightFace, dt);
                continue;
            }

            let targetSoldier = null;
            let minSoldierDist = 42 + e.radius;
            for (const s of soldiers) {
                if (!hasLineOfSightAcrossWall(e.x, e.y, s.x, s.y, wall)) continue;
                const d = Math.hypot(s.x - e.x, s.y - e.y);
                if (d < minSoldierDist) {
                    minSoldierDist = d;
                    targetSoldier = s;
                }
            }

            const distToKing = Math.hypot(king.x - e.x, king.y - e.y);
            const canHitKing =
                king.hp > 0 &&
                hasLineOfSightAcrossWall(e.x, e.y, king.x, king.y, wall) &&
                distToKing <= e.radius + 32;

            if (e.type === 'saboteur') {
                const wallContactX = wallRightFace + e.radius + 4;
                if (e.primingTimer > 0) {
                    e.primingTimer -= dt;
                    if (e.primingTimer <= 0) {
                        this.detonateSaboteur(session, e, i);
                    }
                    continue;
                }
                if (canHitKing || targetSoldier || e.x <= wallContactX) {
                    e.primingTimer = 0.24;
                    e.swingTimer = 0.24;
                    continue;
                }
            }

            const strikeDuration = e.type === 'boss' ? 0.48 : e.type === 'brute' ? 0.44 : 0.34;

            if (canHitKing) {
                e.facingX = king.x >= e.x ? 1 : -1;
                if (e.attackTimer <= 0 && !e.pendingAttack) {
                    e.attackTimer = e.attackCooldown;
                    e.swingTimer = strikeDuration;
                    e.pendingAttack = {
                        mode: 'king',
                        hitAt: strikeDuration * 0.55
                    };
                }
            } else if (targetSoldier) {
                e.facingX = targetSoldier.x >= e.x ? 1 : -1;
                if (e.attackTimer <= 0 && !e.pendingAttack) {
                    e.attackTimer = e.attackCooldown;
                    e.swingTimer = strikeDuration;
                    e.pendingAttack = {
                        mode: 'soldier',
                        target: targetSoldier,
                        hitAt: strikeDuration * 0.55
                    };
                }
            } else if (e.x <= wallRightFace + e.radius + 3) {
                e.x = wallRightFace + e.radius;
                e.facingX = -1;
                if (e.attackTimer <= 0 && !e.pendingAttack) {
                    e.attackTimer = e.attackCooldown;
                    e.swingTimer = strikeDuration;
                    e.pendingAttack = {
                        mode: 'wall',
                        hitAt: strikeDuration * 0.55
                    };
                }
            } else if (!e.pendingAttack) {
                const aggroTarget = this._findNearestAggroTarget(session, e, wallRightFace, 280);
                const moveTargetX = aggroTarget ? aggroTarget.x : wallRightFace + e.radius;
                const moveTargetY = aggroTarget ? aggroTarget.y : e.y;

                const dx = moveTargetX - e.x;
                const dy = moveTargetY - e.y;
                const dist = Math.hypot(dx, dy);

                if (dist > 1) {
                    e.facingX = dx >= 0 ? 1 : -1;
                    moveWithWallCollision(
                        e,
                        (dx / dist) * e.speed * dt,
                        (dy / dist) * e.speed * dt,
                        e.radius,
                        wall,
                        true
                    );
                }
            }
        }
    }

    static _pickBossSlamTarget(session, boss, wallRightFace) {
        const { soldiers, king } = session;

        let nearestSoldier = null;
        let nearestSoldierDist = Infinity;
        for (const s of soldiers) {
            if (s.hp <= 0 || s.x <= wallRightFace - 4) continue;
            const d = Math.hypot(s.x - boss.x, s.y - boss.y);
            if (d < nearestSoldierDist) {
                nearestSoldierDist = d;
                nearestSoldier = s;
            }
        }

        const distToKing = Math.hypot(king.x - boss.x, king.y - boss.y);
        const kingIsOutsideAndClose = king.hp > 0 && king.x > wallRightFace + 12 && distToKing <= 230;

        let rawX;
        let rawY;

        if (kingIsOutsideAndClose && (!nearestSoldier || distToKing <= nearestSoldierDist)) {
            rawX = king.x;
            rawY = king.y;
        } else if (nearestSoldier) {
            rawX = nearestSoldier.x;
            rawY = nearestSoldier.y;
        } else {
            rawX = Math.max(wallRightFace + 36, boss.x - 90);
            rawY = boss.y;
        }

        return {
            x: Math.max(wallRightFace + 32, Math.min(1230, rawX)),
            y: Math.max(105, Math.min(665, rawY))
        };
    }

    static _updateDarkLancer(session, e, wallRightFace, dt) {
        const { king, soldiers, wall, audio } = session;

        if (e.dashTimer > 0) {
            e.dashTimer -= dt;
            const prevX = e.x;
            const prevY = e.y;
            e.dashGhosts.push({ x: e.x, y: e.y, facingX: e.facingX, alpha: 0.85 });

            moveWithWallCollision(
                e,
                e.dashDirX * e.dashSpeed * dt,
                e.dashDirY * e.dashSpeed * dt,
                e.radius,
                wall,
                true
            );
            e.x = Math.max(wallRightFace + e.radius, Math.min(1255, e.x));
            e.y = Math.max(96, Math.min(682, e.y));

            if (
                king.hp > 0 &&
                !e.hitTargetsThisDash.has(king) &&
                hasLineOfSightAcrossWall(e.x, e.y, king.x, king.y, wall) &&
                this._distPointToSegment(king.x, king.y, prevX, prevY, e.x, e.y) <= king.radius + e.dashHitRadius
            ) {
                e.hitTargetsThisDash.add(king);
                king.hp -= e.damage;
                king.hitFlash = 0.14;
                audio.playHit(0.75);
                session.addFloatingText(king.x, king.y - 68, `-${e.damage}`, '#ffd166');
            }

            for (const s of soldiers) {
                if (s.hp <= 0 || e.hitTargetsThisDash.has(s)) continue;
                if (!hasLineOfSightAcrossWall(e.x, e.y, s.x, s.y, wall)) continue;
                if (this._distPointToSegment(s.x, s.y, prevX, prevY, e.x, e.y) <= s.radius + e.dashHitRadius) {
                    e.hitTargetsThisDash.add(s);
                    s.hp -= e.damage;
                    s.hitFlash = 0.14;
                    session.spawnParticles(s.x, s.y, '#f43f5e', 5);
                }
            }

            if (e.x <= wallRightFace + e.radius + 6 && !e.hitTargetsThisDash.has(wall)) {
                e.hitTargetsThisDash.add(wall);
                wall.hp -= e.damage;
                wall.hitFlash = 0.12;
                audio.playHit(0.65);
                if (wall.thornsRatio > 0) {
                    this.damageEnemy(session, e, Math.max(1, Math.round(e.damage * wall.thornsRatio)), false);
                }
            }

            if (e.dashTimer <= 0) {
                e.hitTargetsThisDash.clear();
            }
            return;
        }

        const dashTarget = this._findNearestAggroTarget(session, e, wallRightFace, e.dashTriggerRange || 145);
        const nearWall = e.x <= wallRightFace + e.radius + 28;

        if ((dashTarget || nearWall) && e.attackTimer <= 0) {
            const tx = dashTarget ? dashTarget.x : wallRightFace;
            const ty = dashTarget ? dashTarget.y : e.y;
            const dx = tx - e.x;
            const dy = ty - e.y;
            const dist = Math.hypot(dx, dy);
            if (dist > 0.001) {
                e.dashDirX = dx / dist;
                e.dashDirY = dy / dist;
            } else {
                e.dashDirX = e.facingX >= 0 ? 1 : -1;
                e.dashDirY = 0;
            }
            e.facingX = e.dashDirX >= 0 ? 1 : -1;
            e.dashTimer = e.dashDuration || 0.22;
            e.attackTimer = e.attackCooldown;
            e.swingTimer = e.dashDuration || 0.22;
            e.hitTargetsThisDash.clear();
            session.spawnParticles(e.x, e.y, '#f43f5e', 6);
            return;
        }

        const moveTarget = dashTarget || this._findNearestAggroTarget(session, e, wallRightFace, 360);
        const destX = moveTarget ? moveTarget.x : wallRightFace + e.radius;
        const destY = moveTarget ? moveTarget.y : e.y;
        const dx = destX - e.x;
        const dy = destY - e.y;
        const dist = Math.hypot(dx, dy);
        if (dist > 14) {
            e.facingX = dx >= 0 ? 1 : -1;
            moveWithWallCollision(
                e,
                (dx / dist) * e.speed * dt,
                (dy / dist) * e.speed * dt,
                e.radius,
                wall,
                true
            );
        }
    }

    static _updateEclipseGeneral(session, e, wallRightFace, dt) {
        const { king, soldiers, wall, audio, renderer } = session;

        // Invocation de 2 Dark Lancers à mi-vie (une seule fois)
        if (!e.summonedReinforcements && e.hp <= e.maxHp * 0.5) {
            e.summonedReinforcements = true;
            const levelCfg = session.levelConfig || getLevelConfig(session.level);
            audio.playBossHorn();
            renderer.triggerShake(9, 0.28);
            session.spawnParticles(e.x, e.y, '#c084fc', 24);
            const count = e.summonCount || 2;
            for (let k = 0; k < count; k++) {
                this._spawnBossDarkLancer(session, e.x + 28, e.y + (k === 0 ? -52 : 52), levelCfg);
            }
        }

        // Dash actif laissant des traînées de flammes pourpres
        if (e.dashTimer > 0) {
            e.dashTimer -= dt;
            e.trailSpawnTimer -= dt;
            const prevX = e.x;
            const prevY = e.y;
            e.dashGhosts.push({ x: e.x, y: e.y, facingX: e.facingX, alpha: 0.9 });

            moveWithWallCollision(
                e,
                e.dashDirX * e.dashSpeed * dt,
                e.dashDirY * e.dashSpeed * dt,
                e.radius,
                wall,
                true
            );
            e.x = Math.max(wallRightFace + e.radius, Math.min(1250, e.x));
            e.y = Math.max(102, Math.min(672, e.y));

            if (e.trailSpawnTimer <= 0) {
                e.trailSpawnTimer = 0.06;
                session.fireTrails.push({
                    x: e.x,
                    y: e.y,
                    radius: e.trailRadius || 34,
                    life: e.trailDuration || 3.6,
                    maxLife: e.trailDuration || 3.6,
                    dps: e.trailDps || 24,
                    tickTimer: 0.08
                });
            }

            if (
                king.hp > 0 &&
                !e.hitTargetsThisDash.has(king) &&
                hasLineOfSightAcrossWall(e.x, e.y, king.x, king.y, wall) &&
                this._distPointToSegment(king.x, king.y, prevX, prevY, e.x, e.y) <= king.radius + e.dashHitRadius
            ) {
                e.hitTargetsThisDash.add(king);
                king.hp -= Math.round(e.damage * 1.25);
                king.hitFlash = 0.16;
                audio.playHit(0.6);
                session.addFloatingText(king.x, king.y - 68, `-${Math.round(e.damage * 1.25)}`, '#c084fc');
            }

            for (const s of soldiers) {
                if (s.hp <= 0 || e.hitTargetsThisDash.has(s)) continue;
                if (!hasLineOfSightAcrossWall(e.x, e.y, s.x, s.y, wall)) continue;
                if (this._distPointToSegment(s.x, s.y, prevX, prevY, e.x, e.y) <= s.radius + e.dashHitRadius) {
                    e.hitTargetsThisDash.add(s);
                    s.hp -= Math.round(e.damage * 1.25);
                    s.hitFlash = 0.15;
                }
            }

            if (e.x <= wallRightFace + e.radius + 6 && !e.hitTargetsThisDash.has(wall)) {
                e.hitTargetsThisDash.add(wall);
                wall.hp -= Math.round(e.damage * 1.2);
                wall.hitFlash = 0.16;
                renderer.triggerShake(7, 0.16);
                audio.playHit(0.55);
            }

            if (e.dashTimer <= 0) {
                e.hitTargetsThisDash.clear();
                if (e.dashesRemaining > 0) {
                    e.dashGapTimer = 0.28;
                }
            }
            return;
        }

        // Pause brève entre le 1er et le 2e dash du double dash
        if (e.dashesRemaining > 0) {
            e.dashGapTimer -= dt;
            if (e.dashGapTimer <= 0) {
                this._launchBossDash(session, e, wallRightFace);
            }
            return;
        }

        // Déclenchement périodique du double dash
        e.dashCycleTimer -= dt;
        if (e.dashCycleTimer <= 0) {
            e.dashCycleTimer = e.dashCooldown || 4.0;
            e.dashesRemaining = 2;
            renderer.triggerShake(5, 0.14);
            this._launchBossDash(session, e, wallRightFace);
            return;
        }

        // Mêlée / déplacement entre les double dashs
        let targetSoldier = null;
        let minSoldierDist = 48 + e.radius;
        for (const s of soldiers) {
            if (!hasLineOfSightAcrossWall(e.x, e.y, s.x, s.y, wall)) continue;
            const d = Math.hypot(s.x - e.x, s.y - e.y);
            if (d < minSoldierDist) {
                minSoldierDist = d;
                targetSoldier = s;
            }
        }
        const canHitKing =
            king.hp > 0 &&
            hasLineOfSightAcrossWall(e.x, e.y, king.x, king.y, wall) &&
            Math.hypot(king.x - e.x, king.y - e.y) <= e.radius + 36;

        const strikeDuration = 0.48;
        if (canHitKing) {
            e.facingX = king.x >= e.x ? 1 : -1;
            if (e.attackTimer <= 0 && !e.pendingAttack) {
                e.attackTimer = e.attackCooldown;
                e.swingTimer = strikeDuration;
                e.pendingAttack = { mode: 'king', hitAt: strikeDuration * 0.55 };
            }
        } else if (targetSoldier) {
            e.facingX = targetSoldier.x >= e.x ? 1 : -1;
            if (e.attackTimer <= 0 && !e.pendingAttack) {
                e.attackTimer = e.attackCooldown;
                e.swingTimer = strikeDuration;
                e.pendingAttack = { mode: 'soldier', target: targetSoldier, hitAt: strikeDuration * 0.55 };
            }
        } else if (e.x <= wallRightFace + e.radius + 3) {
            e.x = wallRightFace + e.radius;
            e.facingX = -1;
            if (e.attackTimer <= 0 && !e.pendingAttack) {
                e.attackTimer = e.attackCooldown;
                e.swingTimer = strikeDuration;
                e.pendingAttack = { mode: 'wall', hitAt: strikeDuration * 0.55 };
            }
        } else if (!e.pendingAttack) {
            const aggroTarget = this._findNearestAggroTarget(session, e, wallRightFace, 360);
            const destX = aggroTarget ? aggroTarget.x : wallRightFace + e.radius;
            const destY = aggroTarget ? aggroTarget.y : e.y;
            const dx = destX - e.x;
            const dy = destY - e.y;
            const dist = Math.hypot(dx, dy);
            if (dist > 1) {
                e.facingX = dx >= 0 ? 1 : -1;
                moveWithWallCollision(e, (dx / dist) * e.speed * dt, (dy / dist) * e.speed * dt, e.radius, wall, true);
            }
        }
    }

    static _launchBossDash(session, e, wallRightFace) {
        const targetPos = this._pickBossSlamTarget(session, e, wallRightFace);
        const dx = targetPos.x - e.x;
        const dy = targetPos.y - e.y;
        const dist = Math.hypot(dx, dy);
        if (dist > 1) {
            e.dashDirX = dx / dist;
            e.dashDirY = dy / dist;
        } else {
            e.dashDirX = e.facingX >= 0 ? 1 : -1;
            e.dashDirY = 0;
        }
        e.facingX = e.dashDirX >= 0 ? 1 : -1;
        e.dashTimer = e.dashDuration || 0.28;
        e.swingTimer = e.dashDuration || 0.28;
        e.trailSpawnTimer = 0;
        e.dashesRemaining = Math.max(0, e.dashesRemaining - 1);
        e.hitTargetsThisDash.clear();
        session.audio.playDash();
        session.spawnParticles(e.x, e.y, '#c084fc', 12);
    }

    static _resolveEnemyPendingAttack(session, e, pending, wallRightFace) {
        const { king, soldiers, wall, arrows, audio } = session;

        if (pending.mode === 'pyro') {
            let tx = pending.targetX;
            let ty = pending.targetY;
            if (!pending.targetWall && pending.target && pending.target.hp > 0) {
                tx = pending.target.x;
                ty = pending.target.y;
            }
            e.facingX = tx >= e.x ? 1 : -1;
            session.telegraphs.push({
                x: Math.max(wallRightFace + 18, Math.min(1235, tx)),
                y: Math.max(102, Math.min(672, ty)),
                radius: e.explosionRadius || 56,
                elapsed: 0,
                duration: 0.95,
                damage: e.damage
            });
            audio.playHit(0.9);
            return;
        }

        if (pending.mode === 'ranged') {
            let target = pending.target;
            let targetWall = pending.targetWall;
            let aimX = pending.targetX;
            let aimY = pending.targetY;

            if (!targetWall) {
                if (!target || target.hp <= 0) {
                    const range = e.attackRange || 245;
                    let bestDist = range;
                    target = null;

                    const dKing = Math.hypot(king.x - e.x, king.y - e.y);
                    if (dKing <= bestDist && hasLineOfSightAcrossWall(e.x, e.y, king.x, king.y, wall)) {
                        bestDist = dKing;
                        target = king;
                    }
                    for (const s of soldiers) {
                        if (s.hp <= 0 || !hasLineOfSightAcrossWall(e.x, e.y, s.x, s.y, wall)) continue;
                        const d = Math.hypot(s.x - e.x, s.y - e.y);
                        if (d < bestDist) {
                            bestDist = d;
                            target = s;
                        }
                    }
                    if (!target) {
                        if (e.x - wallRightFace <= range) {
                            targetWall = true;
                            aimX = wallRightFace;
                            aimY = e.y - 14;
                        } else {
                            return;
                        }
                    }
                }
                if (target) {
                    aimX = target.x;
                    aimY = target.y - 18;
                }
            }

            e.facingX = aimX >= e.x ? 1 : -1;
            const startX = e.x + e.facingX * 14;
            const startY = e.y - 22;
            const dx = aimX - startX;
            const dy = aimY - startY;
            const len = Math.max(1, Math.hypot(dx, dy));
            const arrowSpeed = 330;

            arrows.push({
                isEnemy: true,
                target: targetWall ? null : target,
                targetWall,
                targetX: aimX,
                targetY: aimY,
                x: startX,
                y: startY,
                vx: (dx / len) * arrowSpeed,
                vy: (dy / len) * arrowSpeed,
                speed: arrowSpeed,
                damage: e.damage
            });
            audio.playHit(1.35);
            return;
        }

        if (pending.mode === 'king') {
            const distToKing = Math.hypot(king.x - e.x, king.y - e.y);
            if (
                king.hp > 0 &&
                hasLineOfSightAcrossWall(e.x, e.y, king.x, king.y, wall) &&
                distToKing <= e.radius + 46
            ) {
                king.hp -= e.damage;
                king.hitFlash = 0.12;
                audio.playHit(0.7);
                session.addFloatingText(king.x, king.y - 68, `-${e.damage}`, '#ffd166');
            }
            return;
        }

        if (pending.mode === 'soldier') {
            let s = pending.target;
            const validTarget =
                s &&
                s.hp > 0 &&
                soldiers.indexOf(s) !== -1 &&
                hasLineOfSightAcrossWall(e.x, e.y, s.x, s.y, wall) &&
                Math.hypot(s.x - e.x, s.y - e.y) <= e.radius + s.radius + 44;

            if (!validTarget) {
                s = null;
                let bestDist = e.radius + 44;
                for (const cand of soldiers) {
                    if (cand.hp <= 0 || !hasLineOfSightAcrossWall(e.x, e.y, cand.x, cand.y, wall)) continue;
                    const d = Math.hypot(cand.x - e.x, cand.y - e.y);
                    if (d <= bestDist) {
                        bestDist = d;
                        s = cand;
                    }
                }
            }

            if (s) {
                s.hp -= e.damage;
                s.hitFlash = 0.12;
                audio.playHit(0.65);
            }
            return;
        }

        if (pending.mode === 'wall') {
            if (e.x <= wallRightFace + e.radius + 14) {
                wall.hp -= e.damage;
                wall.hitFlash = 0.1;
                audio.playHit(0.65);

                const hitGate = e.y > wall.gateTopY && e.y < wall.gateBottomY;
                if (hitGate) {
                    wall.gateFlash = 0.12;
                    session.spawnParticles(wall.x + 8, e.y, '#cfd8e3', 6);
                } else {
                    session.spawnParticles(wallRightFace, e.y, '#9aa5b1', 6);
                }

                if (wall.thornsRatio > 0) {
                    const thornsDmg = Math.max(1, Math.round(e.damage * wall.thornsRatio));
                    this.damageEnemy(session, e, thornsDmg, false);
                }
            }
        }
    }

    static _updateSkeletonArcher(session, e, wallRightFace, dt) {
        const { soldiers, king, wall } = session;
        const range = e.attackRange || 245;

        let target = null;
        let targetWall = false;
        let bestDist = range;

        const distToKing = Math.hypot(king.x - e.x, king.y - e.y);
        if (king.hp > 0 && distToKing <= bestDist && hasLineOfSightAcrossWall(e.x, e.y, king.x, king.y, wall)) {
            bestDist = distToKing;
            target = king;
        }

        for (const s of soldiers) {
            if (s.hp <= 0 || !hasLineOfSightAcrossWall(e.x, e.y, s.x, s.y, wall)) continue;
            const d = Math.hypot(s.x - e.x, s.y - e.y);
            if (d < bestDist) {
                bestDist = d;
                target = s;
            }
        }

        const distToWall = e.x - wallRightFace;
        if (!target && distToWall <= range) {
            targetWall = true;
        }

        if (target || targetWall) {
            const aimX = target ? target.x : wallRightFace;
            const aimY = target ? target.y - 18 : e.y - 14;
            e.facingX = aimX >= e.x ? 1 : -1;

            if (e.attackTimer <= 0 && !e.pendingAttack) {
                const swingDuration = e.type === 'pyromancer' ? 0.42 : 0.34;
                e.attackTimer = e.attackCooldown;
                e.swingTimer = swingDuration;
                e.pendingAttack = {
                    mode: e.type === 'pyromancer' ? 'pyro' : 'ranged',
                    target: targetWall ? null : target,
                    targetWall,
                    targetX: aimX,
                    targetY: aimY,
                    hitAt: swingDuration * 0.55
                };
            }
        }

        if (!e.pendingAttack) {
            const moveUnit = target || this._findNearestAggroTarget(session, e, wallRightFace, range + 350);
            const currentSpeed = (target || targetWall) ? e.speed * 0.45 : e.speed;

            if (moveUnit) {
                const dx = moveUnit.x - e.x;
                const dy = moveUnit.y - e.y;
                const dist = Math.hypot(dx, dy);
                const stopDist = e.radius + (moveUnit.radius || 14) + 26;

                if (dist > stopDist) {
                    e.facingX = dx >= 0 ? 1 : -1;
                    moveWithWallCollision(
                        e,
                        (dx / dist) * currentSpeed * dt,
                        (dy / dist) * currentSpeed * dt,
                        e.radius,
                        wall,
                        true
                    );
                }
            } else {
                const stopWallX = wallRightFace + e.radius + 4;
                const dx = stopWallX - e.x;

                if (dx < -1) {
                    e.facingX = -1;
                    moveWithWallCollision(
                        e,
                        -currentSpeed * dt,
                        0,
                        e.radius,
                        wall,
                        true
                    );
                }
            }
        }
    }

    static detonateSaboteur(session, saboteur, index) {
        const { king, soldiers, wall, enemies, audio, renderer } = session;
        audio.playExplosion();
        renderer.triggerShake(7, 0.18);
        session.spawnParticles(saboteur.x, saboteur.y, '#ff9f1c', 18);
        session.scars.push({ x: saboteur.x, y: saboteur.y, radius: 34, alpha: 0.55 });

        if (
            Math.hypot(king.x - saboteur.x, king.y - saboteur.y) < 75 &&
            hasLineOfSightAcrossWall(saboteur.x, saboteur.y, king.x, king.y, wall)
        ) {
            king.hp -= saboteur.damage;
            king.hitFlash = 0.15;
            session.addFloatingText(king.x, king.y - 68, `-${saboteur.damage}`, '#ffd166');
        }
        for (const s of soldiers) {
            if (
                Math.hypot(s.x - saboteur.x, s.y - saboteur.y) < 75 &&
                hasLineOfSightAcrossWall(saboteur.x, saboteur.y, s.x, s.y, wall)
            ) {
                s.hp -= saboteur.damage;
                s.hitFlash = 0.15;
            }
        }
        if (saboteur.x <= wall.x + wall.halfThickness + 45) {
            wall.hp -= saboteur.damage;
            wall.hitFlash = 0.14;
            if (saboteur.y > wall.gateTopY && saboteur.y < wall.gateBottomY) {
                wall.gateFlash = 0.14;
            }
        }

        enemies.splice(index, 1);
        session.mobsKilled += 1;
        session.kills += 1;
    }

    static updateArrows(session, dt) {
        const { arrows, wall, king, soldiers, enemies, audio } = session;
        const wallRightFace = wall.x + wall.halfThickness;

        for (let i = arrows.length - 1; i >= 0; i--) {
            const a = arrows[i];

            if (a.vx === undefined || a.vy === undefined) {
                const initX = a.target ? a.target.x : (a.targetX ?? a.x + (a.isEnemy ? -100 : 100));
                const initY = a.target ? a.target.y - 18 : (a.targetY ?? a.y);
                const idx = initX - a.x;
                const idy = initY - a.y;
                const ilen = Math.hypot(idx, idy);
                if (ilen > 0.001) {
                    a.vx = (idx / ilen) * a.speed;
                    a.vy = (idy / ilen) * a.speed;
                } else {
                    a.vx = a.isEnemy ? -a.speed : a.speed;
                    a.vy = 0;
                }
            }

            if (a.isEnemy) {
                const hasLiveTarget =
                    !a.targetWall &&
                    a.target &&
                    a.target.hp > 0 &&
                    (a.target === king || soldiers.indexOf(a.target) !== -1);

                if (a.targetWall || hasLiveTarget) {
                    const tx = a.targetWall ? a.targetX : a.target.x;
                    const ty = a.targetWall ? a.targetY : a.target.y - 18;
                    const dx = tx - a.x;
                    const dy = ty - a.y;
                    const dist = Math.hypot(dx, dy);

                    if (dist > 0.001) {
                        a.vx = (dx / dist) * a.speed;
                        a.vy = (dy / dist) * a.speed;
                    }

                    if (!a.targetWall && a.x <= wallRightFace && (a.y <= wall.gateTopY || a.y >= wall.gateBottomY)) {
                        session.spawnParticles(wallRightFace, a.y, '#9aa5b1', 4);
                        arrows.splice(i, 1);
                        continue;
                    }

                    if (dist <= 18) {
                        if (a.targetWall) {
                            wall.hp -= a.damage;
                            wall.hitFlash = 0.08;
                            audio.playHit(0.6);
                            if (ty > wall.gateTopY && ty < wall.gateBottomY) {
                                wall.gateFlash = 0.1;
                                session.spawnParticles(wall.x + 8, ty, '#cfd8e3', 5);
                            } else {
                                session.spawnParticles(wallRightFace, ty, '#9aa5b1', 5);
                            }
                        } else if (a.target === king) {
                            king.hp -= a.damage;
                            king.hitFlash = 0.12;
                            audio.playHit(0.7);
                            session.addFloatingText(king.x, king.y - 68, `-${a.damage}`, '#ffd166');
                        } else {
                            a.target.hp -= a.damage;
                            a.target.hitFlash = 0.12;
                            audio.playHit(0.65);
                        }
                        arrows.splice(i, 1);
                        continue;
                    }
                } else {
                    a.target = null;
                }

                a.x += a.vx * dt;
                a.y += a.vy * dt;

                if (!a.target) {
                    if (a.x <= wallRightFace && (a.y <= wall.gateTopY || a.y >= wall.gateBottomY)) {
                        session.spawnParticles(wallRightFace, a.y, '#9aa5b1', 4);
                        arrows.splice(i, 1);
                        continue;
                    }
                    if (king.hp > 0 && Math.hypot(king.x - a.x, (king.y - 18) - a.y) <= 22) {
                        king.hp -= a.damage;
                        king.hitFlash = 0.12;
                        audio.playHit(0.7);
                        session.addFloatingText(king.x, king.y - 68, `-${a.damage}`, '#ffd166');
                        arrows.splice(i, 1);
                        continue;
                    }
                    let hitSoldier = false;
                    for (const s of soldiers) {
                        if (s.hp > 0 && Math.hypot(s.x - a.x, (s.y - 18) - a.y) <= s.radius + 10) {
                            s.hp -= a.damage;
                            s.hitFlash = 0.12;
                            audio.playHit(0.65);
                            hitSoldier = true;
                            break;
                        }
                    }
                    if (hitSoldier) {
                        arrows.splice(i, 1);
                        continue;
                    }
                }

                if (a.x < -30 || a.x > 1320 || a.y < 30 || a.y > 820) {
                    arrows.splice(i, 1);
                }
                continue;
            }

            // Flèche alliée
            const hasLiveEnemyTarget =
                a.target &&
                a.target.hp > 0 &&
                enemies.indexOf(a.target) !== -1;

            if (hasLiveEnemyTarget) {
                const dx = a.target.x - a.x;
                const dy = (a.target.y - 18) - a.y;
                const dist = Math.hypot(dx, dy);

                if (dist > 0.001) {
                    a.vx = (dx / dist) * a.speed;
                    a.vy = (dy / dist) * a.speed;
                }

                if (dist <= 16) {
                    this.damageEnemy(session, a.target, a.damage, false);
                    arrows.splice(i, 1);
                    continue;
                }

                a.x += a.vx * dt;
                a.y += a.vy * dt;
            } else {
                a.target = null;
                a.x += a.vx * dt;
                a.y += a.vy * dt;

                let hitAnyEnemy = false;
                for (let j = enemies.length - 1; j >= 0; j--) {
                    const e = enemies[j];
                    if (e.hp > 0 && Math.hypot(e.x - a.x, (e.y - 18) - a.y) <= e.radius + 10) {
                        this.damageEnemy(session, e, a.damage, false);
                        hitAnyEnemy = true;
                        break;
                    }
                }
                if (hitAnyEnemy) {
                    arrows.splice(i, 1);
                    continue;
                }
            }

            if (a.x < -30 || a.x > 1320 || a.y < 30 || a.y > 820) {
                arrows.splice(i, 1);
            }
        }
    }

    static damageEnemy(session, enemy, amount, isKingAttack = false) {
        if (!enemy || enemy.hp <= 0) return;
        const isBoss = Boolean(enemy.isBoss) || enemy.type === 'boss' || enemy.type === 'eclipse_general';
        const dmg = Math.round(amount);
        enemy.hp -= dmg;
        enemy.hitFlash = 0.08;

        if (!isBoss) {
            enemy.x = Math.min(1255, enemy.x + (isKingAttack ? 7 : 3));
        }

        session.audio.playHit(1 + Math.random() * 0.25);
        session.spawnParticles(enemy.x, enemy.y, isKingAttack ? '#f1faee' : '#adb5bd', 5);
        session.addFloatingText(
            enemy.x + (Math.random() - 0.5) * 14,
            enemy.y - enemy.height,
            `${dmg}`,
            isKingAttack ? '#f1faee' : '#adb5bd'
        );

        if (enemy.hp <= 0) {
            const idx = session.enemies.indexOf(enemy);
            if (idx !== -1) session.enemies.splice(idx, 1);

            session.kills += 1;
            if (!isBoss && !enemy.isSummoned && !enemy.isMini) {
                session.mobsKilled += 1;
            }
            session.crownScoreFromKills += enemy.crownValue;
            session.spawnParticles(enemy.x, enemy.y, '#ffd166', isBoss ? 35 : 12);

            // Division de l'Obsidian Golem en 2 mini-golems rapides
            if (enemy.type === 'obsidian_golem' && !enemy.isMini) {
                const miniHp = Math.max(25, Math.round(enemy.maxHp * 0.45));
                const miniDmg = Math.max(8, Math.round(enemy.damage * 0.55));
                const wallRightFace = session.wall.x + session.wall.halfThickness;
                session.spawnParticles(enemy.x, enemy.y, '#c084fc', 16);
                for (let k = 0; k < 2; k++) {
                    session.enemies.push({
                        type: 'obsidian_golem',
                        archetype: 'tank',
                        isMini: true,
                        scale: 0.66,
                        x: Math.max(wallRightFace + 18, Math.min(1255, enemy.x + (k === 0 ? -14 : 14))),
                        y: Math.max(98, Math.min(678, enemy.y + (k === 0 ? -16 : 16))),
                        radius: 15,
                        height: 36,
                        speed: 78,
                        hp: miniHp,
                        maxHp: miniHp,
                        damage: miniDmg,
                        attackCooldown: 0.95,
                        attackTimer: 0.1,
                        swingTimer: 0,
                        pendingAttack: null,
                        facingX: -1,
                        coinDrop: 2,
                        crownValue: 0.4,
                        hitFlash: 0.14
                    });
                }
            }

            if (isKingAttack || isBoss) {
                session.hitStopTimer = isBoss ? 0.06 : 0.022;
                session.renderer.triggerShake(isBoss ? 12 : 4, 0.1);
            }

            const goldGained = Math.max(0, Math.round(enemy.coinDrop || 0));
            if (goldGained > 0) {
                session.coins += goldGained;
                session.addFloatingText(
                    enemy.x,
                    enemy.y - enemy.height - 16,
                    `+${goldGained}●`,
                    '#ffd166'
                );
            }
        }
    }

    static findNearestEnemy(session, x, y, maxRange, requireLineOfSight = false) {
        let best = null;
        let bestDist = maxRange;
        for (const e of session.enemies) {
            if (requireLineOfSight && !hasLineOfSightAcrossWall(x, y, e.x, e.y, session.wall)) continue;
            const d = Math.hypot(e.x - x, e.y - y);
            if (d < bestDist) {
                bestDist = d;
                best = e;
            }
        }
        return best;
    }
}