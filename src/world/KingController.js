import { moveWithWallCollision, hasLineOfSightAcrossWall } from './physics.js';

const PERSPECTIVE_Y = 0.65;

export class KingController {
    static create(stats) {
        return {
            x: 340,
            y: 380,
            radius: 15,
            speed: stats.kingSpeed,
            hp: stats.kingMaxHp,
            maxHp: stats.kingMaxHp,
            villageRegen: stats.kingVillageRegen,
            damage: stats.kingDamage,
            attackRange: stats.kingAttackRange ?? 86,
            attackCooldown: stats.kingAttackCooldown ?? 0.46,
            attackTimer: 0,
            swordSwingOffset: 0,
            dashSpeed: 760,
            dashDuration: 0.16,
            dashTimer: 0,
            dashCooldown: 2.5,
            dashCooldownTimer: 0,
            dashDirX: 1,
            dashDirY: 0,
            dashGhosts: [],
            hoofDustTimer: 0,
            facingX: 1,
            facingY: 0,
            isMoving: false,
            magnetRadius: stats.kingMagnetRadius,
            hitFlash: 0
        };
    }

    static _getPerspectiveDist(x1, y1, x2, y2) {
        const dx = x2 - x1;
        const dy = (y2 - y1) / PERSPECTIVE_Y;
        return Math.hypot(dx, dy);
    }

    static update(session, dt, input) {
        const { king, wall, enemies, audio } = session;
        const move = input.getMoveVector();

        if (king.dashCooldownTimer > 0) {
            king.dashCooldownTimer = Math.max(0, king.dashCooldownTimer - dt);
        }

        // Déclenchement du Dash
        if (input.consumeDash() && king.dashCooldownTimer <= 0 && king.dashTimer <= 0) {
            king.dashTimer = king.dashDuration;
            king.dashCooldownTimer = king.dashCooldown;
            king.dashDirX = move.x !== 0 || move.y !== 0 ? move.x : king.facingX;
            king.dashDirY = move.x !== 0 || move.y !== 0 ? move.y : king.facingY;
            audio.playDash();
            session.spawnParticles(king.x, king.y, '#e0e1dd', 10);

            for (const enemy of enemies) {
                if (
                    this._getPerspectiveDist(king.x, king.y, enemy.x, enemy.y) <= 115 &&
                    hasLineOfSightAcrossWall(king.x, king.y, enemy.x, enemy.y, wall)
                ) {
                    session._damageEnemy(enemy, king.damage * 1.35, true);
                }
            }
        }

        // Mouvement
        let vx;
        let vy;

        if (king.dashTimer > 0) {
            king.dashTimer -= dt;
            vx = king.dashDirX * king.dashSpeed;
            vy = king.dashDirY * king.dashSpeed;
            king.dashGhosts.push({ x: king.x, y: king.y, alpha: 0.9 });
        } else {
            vx = move.x * king.speed;
            vy = move.y * king.speed;
            king.isMoving = Math.hypot(vx, vy) > 5;
            if (king.isMoving) {
                const len = Math.hypot(move.x, move.y);
                king.facingX = move.x / len;
                king.facingY = move.y / len;
            }
        }

        moveWithWallCollision(king, vx * dt, vy * dt, king.radius, wall, false);
        king.x = Math.max(36, Math.min(1244, king.x));
        king.y = Math.max(82, Math.min(694, king.y));

        // Poussière des sabots
        if (king.isMoving || king.dashTimer > 0) {
            king.hoofDustTimer -= dt;
            if (king.hoofDustTimer <= 0) {
                king.hoofDustTimer = king.dashTimer > 0 ? 0.04 : 0.16;
                session.particles.push({
                    x: king.x - king.facingX * 14 + (Math.random() - 0.5) * 10,
                    y: king.y + (Math.random() - 0.5) * 6,
                    z: 2,
                    vx: -king.facingX * 28 + (Math.random() - 0.5) * 18,
                    vy: (Math.random() - 0.5) * 12,
                    vz: 18 + Math.random() * 18,
                    size: 4,
                    color: king.x > wall.x ? '#6c757d' : '#a3b18a',
                    life: 0.25,
                    maxLife: 0.25
                });
            }
        }

        // Régénération dans le village
        if (king.x < wall.x - wall.halfThickness && king.hp < king.maxHp) {
            king.hp = Math.min(king.maxHp, king.hp + king.villageRegen * dt);
        }

        for (let i = king.dashGhosts.length - 1; i >= 0; i--) {
            king.dashGhosts[i].alpha -= dt * 4.5;
            if (king.dashGhosts[i].alpha <= 0) king.dashGhosts.splice(i, 1);
        }

        // Attaque automatique à l'épée (strictement dans l'ellipse de portée)
        if (king.attackTimer > 0) king.attackTimer -= dt;
        king.swordSwingOffset *= Math.pow(0.001, dt);

        let nearestEnemy = null;
        let nearestDist = Infinity;
        for (const enemy of enemies) {
            if (!hasLineOfSightAcrossWall(king.x, king.y, enemy.x, enemy.y, wall)) continue;
            const d = this._getPerspectiveDist(king.x, king.y, enemy.x, enemy.y);
            if (d < nearestDist) {
                nearestDist = d;
                nearestEnemy = enemy;
            }
        }

        if (nearestEnemy && nearestDist <= king.attackRange && king.attackTimer <= 0) {
            king.attackTimer = king.attackCooldown;
            const angle = Math.atan2((nearestEnemy.y - king.y) / PERSPECTIVE_Y, nearestEnemy.x - king.x);
            king.facingX = Math.cos(angle);
            king.facingY = Math.sin(angle);
            king.swordSwingOffset = 1.25;

            audio.playSwordSlash();
            session.slashes.push({ x: king.x, y: king.y, angle, radius: king.attackRange, alpha: 1 });

            for (let i = enemies.length - 1; i >= 0; i--) {
                const target = enemies[i];
                if (!hasLineOfSightAcrossWall(king.x, king.y, target.x, target.y, wall)) continue;
                const dist = this._getPerspectiveDist(king.x, king.y, target.x, target.y);
                if (dist <= king.attackRange) {
                    session._damageEnemy(target, king.damage, true);
                }
            }
        }
    }
}