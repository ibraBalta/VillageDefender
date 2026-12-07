import { moveWithWallCollision, hasLineOfSightAcrossWall } from './physics.js';

export class EnemySystem {
    static updateSpawner(session, dt) {
        const progress = Math.min(1, session.time / session.levelDuration);

        if (session.time < session.levelDuration) {
            const targetSpawned = Math.floor(Math.pow(progress, 1.15) * session.totalWaveEnemies);
            while (session.enemiesSpawned < targetSpawned) {
                this.spawnWaveEnemy(session, progress);
                session.enemiesSpawned++;
            }
        } else if (!session.bossSpawned) {
            session.bossSpawned = true;
            session.bossBannerTimer = 2.6;
            session.audio.playBossHorn();
            session.renderer.triggerShake(10, 0.35);
            this.spawnBoss(session);
        } else if (session.bossRef && session.bossRef.hp > 0) {
            session.spawnAccumulator += dt;
            if (session.spawnAccumulator >= 4.2) {
                session.spawnAccumulator = 0;
                this.spawnWaveEnemy(session, 0.5);
            }
        }
    }

    static spawnWaveEnemy(session, progress) {
        const scale = 1 + (session.level - 1) * 0.35;
        const spawnX = 1265;
        const spawnY = 110 + Math.random() * 550;
        const roll = Math.random();

        if (progress > 0.45 && roll < 0.2) {
            session.enemies.push({
                type: 'saboteur',
                x: spawnX,
                y: spawnY,
                radius: 16,
                height: 36,
                speed: 145 + Math.min(40, session.level * 4),
                hp: Math.round(28 * scale),
                maxHp: Math.round(28 * scale),
                damage: Math.round(42 * scale),
                attackCooldown: 1.0,
                attackTimer: 0,
                coinDrop: 4,
                crownValue: 2,
                hitFlash: 0
            });
        } else if (progress > 0.2 && roll < 0.42) {
            session.enemies.push({
                type: 'brute',
                x: spawnX,
                y: spawnY,
                radius: 24,
                height: 54,
                speed: 54 + Math.min(20, session.level * 2),
                hp: Math.round(115 * scale),
                maxHp: Math.round(115 * scale),
                damage: Math.round(22 * scale),
                attackCooldown: 1.3,
                attackTimer: 0,
                coinDrop: 6,
                crownValue: 3,
                hitFlash: 0
            });
        } else {
            session.enemies.push({
                type: 'goblin',
                x: spawnX,
                y: spawnY,
                radius: 16,
                height: 36,
                speed: 92 + Math.min(35, session.level * 3),
                hp: Math.round(36 * scale),
                maxHp: Math.round(36 * scale),
                damage: Math.round(10 * scale),
                attackCooldown: 0.95,
                attackTimer: 0,
                coinDrop: 2,
                crownValue: 1,
                hitFlash: 0
            });
        }
    }

    static spawnBoss(session) {
        const scale = 1 + (session.level - 1) * 0.45;
        const boss = {
            type: 'boss',
            x: 1240,
            y: 380,
            radius: 42,
            height: 112,
            speed: 44,
            hp: Math.round(780 * scale),
            maxHp: Math.round(780 * scale),
            damage: Math.round(34 * scale),
            attackCooldown: 1.4,
            attackTimer: 0,
            slamTimer: 3.5,
            coinDrop: 25,
            crownValue: 20 * session.level,
            hitFlash: 0
        };
        session.bossRef = boss;
        session.enemies.push(boss);
    }

    static updateEnemies(session, dt) {
        const { enemies, soldiers, king, wall, telegraphs, audio, renderer } = session;
        const wallRightFace = wall.x + wall.halfThickness;

        // Télégraphes d'attaques de zone du Boss
        for (let i = telegraphs.length - 1; i >= 0; i--) {
            const t = telegraphs[i];
            t.elapsed += dt;
            if (t.elapsed >= t.duration) {
                audio.playExplosion();
                renderer.triggerShake(9, 0.22);
                session.spawnParticles(t.x, t.y, '#ff9f1c', 20);
                session.scars.push({ x: t.x, y: t.y, radius: t.radius * 0.65, alpha: 0.6 });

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
                telegraphs.splice(i, 1);
            }
        }

        // Mise à jour de chaque ennemi
        for (let i = enemies.length - 1; i >= 0; i--) {
            const e = enemies[i];
            if (e.hitFlash > 0) e.hitFlash -= dt;
            if (e.attackTimer > 0) e.attackTimer -= dt;

            if (e.type === 'boss') {
                e.slamTimer -= dt;
                if (e.slamTimer <= 0) {
                    e.slamTimer = 4.6;
                    const aimX = Math.max(wallRightFace + 30, Math.min(e.x, king.x));
                    const aimY = king.x > wallRightFace ? king.y : e.y;
                    telegraphs.push({
                        x: aimX,
                        y: aimY,
                        radius: 105,
                        elapsed: 0,
                        duration: 1.15,
                        damage: Math.round(e.damage * 1.4)
                    });
                }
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
                hasLineOfSightAcrossWall(e.x, e.y, king.x, king.y, wall) &&
                distToKing <= e.radius + 32;

            if (e.type === 'saboteur') {
                const wallContactX = wallRightFace + e.radius + 4;
                if (canHitKing || targetSoldier || e.x <= wallContactX) {
                    this.detonateSaboteur(session, e, i);
                    continue;
                }
            }

            if (canHitKing) {
                if (e.attackTimer <= 0) {
                    e.attackTimer = e.attackCooldown;
                    king.hp -= e.damage;
                    king.hitFlash = 0.12;
                    audio.playHit(0.7);
                    session.addFloatingText(king.x, king.y - 68, `-${e.damage}`, '#ffd166');
                }
            } else if (targetSoldier) {
                if (e.attackTimer <= 0) {
                    e.attackTimer = e.attackCooldown;
                    targetSoldier.hp -= e.damage;
                    targetSoldier.hitFlash = 0.12;
                }
            } else if (e.x <= wallRightFace + e.radius + 3) {
                e.x = wallRightFace + e.radius;
                if (e.attackTimer <= 0) {
                    e.attackTimer = e.attackCooldown;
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
            } else {
                let moveTargetX = wallRightFace + e.radius;
                let moveTargetY = e.y;
                if (king.x > wallRightFace && distToKing < 230) {
                    moveTargetX = king.x;
                    moveTargetY = king.y;
                }
                const dx = moveTargetX - e.x;
                const dy = moveTargetY - e.y;
                const dist = Math.hypot(dx, dy);
                if (dist > 1) {
                    moveWithWallCollision(e, (dx / dist) * e.speed * dt, (dy / dist) * e.speed * dt, e.radius, wall, true);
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
        }
        for (const s of soldiers) {
            if (
                Math.hypot(s.x - saboteur.x, s.y - saboteur.y) < 75 &&
                hasLineOfSightAcrossWall(saboteur.x, saboteur.y, s.x, s.y, wall)
            ) {
                s.hp -= saboteur.damage;
            }
        }
        if (saboteur.x <= wall.x + wall.halfThickness + 45) {
            wall.hp -= saboteur.damage;
            wall.hitFlash = 0.14;
        }
        enemies.splice(index, 1);
    }

    static updateArrows(session, dt) {
        const { arrows } = session;
        for (let i = arrows.length - 1; i >= 0; i--) {
            const a = arrows[i];
            if (!a.target || a.target.hp <= 0) {
                arrows.splice(i, 1);
                continue;
            }
            const dx = a.target.x - a.x;
            const dy = (a.target.y - 18) - a.y;
            const dist = Math.hypot(dx, dy);

            if (dist <= 16) {
                this.damageEnemy(session, a.target, a.damage, false);
                arrows.splice(i, 1);
            } else {
                a.x += (dx / dist) * a.speed * dt;
                a.y += (dy / dist) * a.speed * dt;
            }
        }
    }

    static damageEnemy(session, enemy, amount, isKingAttack = false) {
        if (!enemy || enemy.hp <= 0) return;
        const dmg = Math.round(amount);
        enemy.hp -= dmg;
        enemy.hitFlash = 0.08;

        if (enemy.type !== 'boss') {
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
            session.crownScoreFromKills += enemy.crownValue;
            session.spawnParticles(enemy.x, enemy.y, '#ffd166', enemy.type === 'boss' ? 35 : 12);

            if (isKingAttack || enemy.type === 'boss') {
                session.hitStopTimer = enemy.type === 'boss' ? 0.06 : 0.022;
                session.renderer.triggerShake(enemy.type === 'boss' ? 12 : 4, 0.1);
            }

            const drops = Math.min(12, enemy.coinDrop);
            for (let c = 0; c < drops; c++) {
                session.coinsOnGround.push({
                    x: enemy.x + (Math.random() - 0.5) * 24,
                    y: enemy.y + (Math.random() - 0.5) * 16,
                    z: 10,
                    vx: (Math.random() - 0.5) * 110,
                    vy: (Math.random() - 0.5) * 70,
                    vz: 110 + Math.random() * 70,
                    value: Math.ceil(enemy.coinDrop / drops)
                });
            }

            if (enemy.type === 'boss') {
                session._finishRun('victory');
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