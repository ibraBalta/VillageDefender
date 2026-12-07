import { i18n } from '../i18n/locales.js';
import { cgSDK } from '../sdk/crazygames.js';

export const BUILDING_DEFS = [
    { id: 'mine', baseCost: 20, color: '#ffd166', icon: '⛏' },
    { id: 'barracks', baseCost: 25, color: '#4ea8de', icon: '⚔' },
    { id: 'tower', baseCost: 25, color: '#90e0ef', icon: '🏹' },
    { id: 'mason', baseCost: 20, color: '#52b788', icon: '🧱' }
];

const PLOT_POSITIONS = [
    { x: 135, y: 195 },
    { x: 135, y: 565 },
    { x: 295, y: 195 },
    { x: 295, y: 565 },
    { x: 215, y: 290 },
    { x: 215, y: 470 }
];

export class GameSession {
    constructor(meta, audio, renderer, isTouchDevice, onRunFinished) {
        this.meta = meta;
        this.audio = audio;
        this.renderer = renderer;
        this.isTouchDevice = isTouchDevice;
        this.onRunFinished = onRunFinished;

        this.reset();
    }

    reset() {
        const stats = this.meta.getComputedStats();
        const level = this.meta.data.currentLevel;

        this.level = level;
        this.time = 0;
        this.levelDuration = 60.0;
        this.isOver = false;
        this.endResult = null;
        this.hitStopTimer = 0;

        this.coins = stats.startingCoins;
        this.coinCombo = 0;
        this.kills = 0;
        this.crownScoreFromKills = 0;

        this.totalWaveEnemies = 42 + level * 12;
        this.enemiesSpawned = 0;
        this.spawnAccumulator = 0;
        this.bossSpawned = false;
        this.bossBannerTimer = 0;
        this.bossRef = null;

        this.wall = {
            x: 460,
            halfThickness: 22,
            gateTopY: 330,
            gateBottomY: 430,
            hp: stats.wallMaxHp,
            maxHp: stats.wallMaxHp,
            thornsRatio: stats.wallThornsRatio,
            hitFlash: 0,
            gateFlash: 0
        };

        this.maxBuildingLevel = stats.maxBuildingLevel;

        this.plots = PLOT_POSITIONS.map((pos, index) => ({
            index,
            x: pos.x,
            y: pos.y,
            radius: 40,
            unlocked: index < stats.unlockedPlots,
            hovered: false,
            building: null
        }));

        this.king = {
            x: 340,
            y: 380,
            radius: 15,
            speed: stats.kingSpeed,
            hp: stats.kingMaxHp,
            maxHp: stats.kingMaxHp,
            villageRegen: stats.kingVillageRegen,
            damage: stats.kingDamage,
            attackRange: 88,
            attackCooldown: 0.44,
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

        this.soldiers = [];
        this.enemies = [];
        this.arrows = [];
        this.coinsOnGround = [];
        this.slashes = [];
        this.particles = [];
        this.floatingTexts = [];
        this.telegraphs = [];
        this.scars = [];
    }

    getBuildingCost(typeId, nextLevel = 1) {
        const def = BUILDING_DEFS.find((b) => b.id === typeId);
        if (!def) return 999;
        return Math.round(def.baseCost * Math.pow(1.65, nextLevel - 1));
    }

    getTotalInvestedCost(typeId, currentLevel) {
        let total = 0;
        for (let lvl = 1; lvl <= currentLevel; lvl++) {
            total += this.getBuildingCost(typeId, lvl);
        }
        return total;
    }

    getHologramButtons(plot) {
        if (!plot || !plot.unlocked || !plot.hovered) return [];

        if (!plot.building) {
            const offsets = [
                { dx: 0, dy: -68 },
                { dx: 76, dy: 0 },
                { dx: 0, dy: 68 },
                { dx: -76, dy: 0 }
            ];
            return BUILDING_DEFS.map((def, idx) => ({
                action: 'build',
                type: def.id,
                icon: def.icon,
                label: '',
                color: def.color,
                cost: def.baseCost,
                costText: `${def.baseCost}●`,
                affordable: this.coins >= def.baseCost,
                x: plot.x + offsets[idx].dx,
                y: plot.y + offsets[idx].dy,
                radius: 24
            }));
        }

        const b = plot.building;
        const isMax = b.level >= this.maxBuildingLevel;
        const upgradeCost = isMax ? 0 : this.getBuildingCost(b.type, b.level + 1);
        const refundAmount = this.getTotalInvestedCost(b.type, b.level);

        return [
            {
                action: 'destroy',
                type: b.type,
                icon: '✖',
                label: i18n.t('actionDestroy'),
                color: '#ff9f1c',
                cost: 0,
                costText: `+${refundAmount}●`,
                affordable: true,
                x: plot.x - 66,
                y: plot.y - 10,
                radius: 28
            },
            {
                action: 'upgrade',
                type: b.type,
                icon: '⬆',
                label: i18n.t('actionUpgrade'),
                color: isMax ? '#52b788' : '#90e0ef',
                cost: upgradeCost,
                costText: isMax ? i18n.t('maxLvl') : `${upgradeCost}●`,
                affordable: !isMax && this.coins >= upgradeCost,
                isMax,
                x: plot.x + 66,
                y: plot.y - 10,
                radius: 28
            }
        ];
    }

    handlePointerClick(logicalX, logicalY) {
        if (this.isOver) return false;

        for (const plot of this.plots) {
            const buttons = this.getHologramButtons(plot);
            for (const btn of buttons) {
                if (Math.hypot(logicalX - btn.x, logicalY - btn.y) <= btn.radius + 8) {
                    if (btn.action === 'build') {
                        this.tryConstructBuilding(plot, btn.type);
                    } else if (btn.action === 'upgrade') {
                        this.tryUpgradeBuilding(plot);
                    } else if (btn.action === 'destroy') {
                        this.destroyBuilding(plot);
                    }
                    return true;
                }
            }
        }
        return false;
    }

    tryConstructBuilding(plot, typeId) {
        if (!plot || !plot.unlocked || plot.building) return false;
        const cost = this.getBuildingCost(typeId, 1);
        if (this.coins < cost) return false;

        this.coins -= cost;
        plot.building = {
            type: typeId,
            level: 1,
            timer: 0,
            popAnim: 1.0
        };
        this.audio.playBuild();
        this.spawnParticles(plot.x, plot.y, '#ffd166', 14);
        this.addFloatingText(plot.x, plot.y - 52, `${i18n.t(`bld_${typeId}`)} Lv.1`, '#ffd166');
        return true;
    }

    tryUpgradeBuilding(plot) {
        if (!plot || !plot.unlocked || !plot.building) return false;
        const b = plot.building;
        if (b.level >= this.maxBuildingLevel) return false;

        const nextLvl = b.level + 1;
        const upgCost = this.getBuildingCost(b.type, nextLvl);
        if (this.coins < upgCost) return false;

        this.coins -= upgCost;
        b.level = nextLvl;
        b.popAnim = 1.0;
        this.audio.playBuild();
        this.spawnParticles(plot.x, plot.y, '#90e0ef', 16);
        this.addFloatingText(plot.x, plot.y - 54, `${i18n.t(`bld_${b.type}`)} Lv.${nextLvl}!`, '#90e0ef');
        return true;
    }

    destroyBuilding(plot) {
        if (!plot || !plot.unlocked || !plot.building) return false;
        const b = plot.building;
        const refund = this.getTotalInvestedCost(b.type, b.level);

        this.coins += refund;
        plot.building = null;

        this.audio.playCoin(this.coinCombo++);
        this.spawnParticles(plot.x, plot.y, '#ffd166', 16);
        this.addFloatingText(plot.x, plot.y - 46, `${i18n.t('demolishedText')} +${refund}●`, '#ffd166');
        return true;
    }

    update(dt, input) {
        if (this.isOver) return;

        this.audio.syncMuteState();
        this.renderer.update(dt);

        if (this.hitStopTimer > 0) {
            this.hitStopTimer -= dt;
            return;
        }

        this.time += dt;

        if (this.wall.hitFlash > 0) this.wall.hitFlash -= dt;
        if (this.wall.gateFlash > 0) this.wall.gateFlash -= dt;
        if (this.king.hitFlash > 0) this.king.hitFlash -= dt;
        if (this.bossBannerTimer > 0) this.bossBannerTimer -= dt;

        this._updateKing(dt, input);
        this._updatePlotsAndBuildings(dt);
        this._updateSpawner(dt);
        this._updateSoldiers(dt);
        this._updateEnemies(dt);
        this._resolveUnitCollisions();
        this._updateArrows(dt);
        this._updateCoinsAndEffects(dt);
        this._checkEndConditions();
    }

    _getEntityMass(entity) {
        if (entity.type === 'boss') return 12;
        if (entity.type === 'brute') return 2.5;
        return 1;
    }

    _resolveUnitCollisions() {
        const iterations = 2;

        for (let iter = 0; iter < iterations; iter++) {
            // 1. Collisions entre ennemis
            for (let i = 0; i < this.enemies.length; i++) {
                const a = this.enemies[i];
                const massA = this._getEntityMass(a);

                for (let j = i + 1; j < this.enemies.length; j++) {
                    const b = this.enemies[j];
                    const massB = this._getEntityMass(b);

                    let dx = b.x - a.x;
                    let dy = b.y - a.y;
                    let dist = Math.hypot(dx, dy);
                    const minDist = (a.radius + b.radius) * 0.94;

                    if (dist < minDist) {
                        if (dist < 0.001) {
                            dx = 0.2;
                            dy = ((i + j) % 2 === 0 ? 1 : -1) * 0.8;
                            dist = Math.hypot(dx, dy);
                        }

                        const overlap = (minDist - dist) * 0.75;
                        const nx = dx / dist;
                        const ny = dy / dist;
                        const totalMass = massA + massB;
                        const ratioA = massB / totalMass;
                        const ratioB = massA / totalMass;

                        this._moveWithWallCollision(a, -nx * overlap * ratioA, -ny * overlap * ratioA, a.radius, true);
                        this._moveWithWallCollision(b, nx * overlap * ratioB, ny * overlap * ratioB, b.radius, true);
                    }
                }
            }

            // 2. Collisions entre soldats alliés
            for (let i = 0; i < this.soldiers.length; i++) {
                const a = this.soldiers[i];
                for (let j = i + 1; j < this.soldiers.length; j++) {
                    const b = this.soldiers[j];
                    let dx = b.x - a.x;
                    let dy = b.y - a.y;
                    let dist = Math.hypot(dx, dy);
                    const minDist = (a.radius + b.radius) * 0.95;

                    if (dist < minDist) {
                        if (dist < 0.001) {
                            dx = 0.2;
                            dy = ((i + j) % 2 === 0 ? 1 : -1) * 0.8;
                            dist = Math.hypot(dx, dy);
                        }

                        const overlap = (minDist - dist) * 0.5;
                        const nx = dx / dist;
                        const ny = dy / dist;

                        this._moveWithWallCollision(a, -nx * overlap, -ny * overlap, a.radius, false);
                        this._moveWithWallCollision(b, nx * overlap, ny * overlap, b.radius, false);
                    }
                }
            }

            // 3. Collisions ennemis <-> soldats et Roi
            for (const e of this.enemies) {
                const massE = this._getEntityMass(e);

                for (const s of this.soldiers) {
                    const dx = s.x - e.x;
                    const dy = s.y - e.y;
                    const dist = Math.hypot(dx, dy);
                    const minDist = (e.radius + s.radius) * 0.88;

                    if (dist < minDist && dist > 0.001) {
                        const overlap = (minDist - dist) * 0.65;
                        const nx = dx / dist;
                        const ny = dy / dist;
                        const totalMass = massE + 1.2;

                        this._moveWithWallCollision(e, -nx * overlap * (1.2 / totalMass), -ny * overlap * (1.2 / totalMass), e.radius, true);
                        this._moveWithWallCollision(s, nx * overlap * (massE / totalMass), ny * overlap * (massE / totalMass), s.radius, false);
                    }
                }

                const kdx = e.x - this.king.x;
                const kdy = e.y - this.king.y;
                const kdist = Math.hypot(kdx, kdy);
                const kMinDist = (e.radius + this.king.radius) * 0.88;

                if (kdist < kMinDist && kdist > 0.001) {
                    const overlap = (kMinDist - kdist) * 0.75;
                    const nx = kdx / kdist;
                    const ny = kdy / kdist;
                    this._moveWithWallCollision(e, nx * overlap, ny * overlap, e.radius, true);
                }
            }
        }

        for (const e of this.enemies) {
            e.x = Math.min(1265, e.x);
            e.y = Math.max(96, Math.min(682, e.y));
        }
        for (const s of this.soldiers) {
            s.x = Math.max(40, Math.min(1240, s.x));
            s.y = Math.max(96, Math.min(682, s.y));
        }
    }

    _moveWithWallCollision(entity, dx, dy, radius, blockAtGate = false) {
        const left = this.wall.x - this.wall.halfThickness;
        const right = this.wall.x + this.wall.halfThickness;
        const gateTop = this.wall.gateTopY + 6;
        const gateBottom = this.wall.gateBottomY - 6;

        const boxes = blockAtGate
            ? [{ minX: left, maxX: right, minY: -50, maxY: 800 }]
            : [
                { minX: left, maxX: right, minY: -50, maxY: gateTop },
                { minX: left, maxX: right, minY: gateBottom, maxY: 800 }
            ];

        entity.x += dx;
        for (const box of boxes) {
            if (entity.y + radius > box.minY && entity.y - radius < box.maxY) {
                if (entity.x + radius > box.minX && entity.x - radius < box.maxX) {
                    if (dx > 0) {
                        entity.x = box.minX - radius;
                    } else if (dx < 0) {
                        entity.x = box.maxX + radius;
                    } else {
                        const distLeft = Math.abs(entity.x - box.minX);
                        const distRight = Math.abs(entity.x - box.maxX);
                        entity.x = distLeft < distRight ? box.minX - radius : box.maxX + radius;
                    }
                }
            }
        }

        entity.y += dy;
        for (const box of boxes) {
            if (entity.x + radius > box.minX && entity.x - radius < box.maxX) {
                if (entity.y + radius > box.minY && entity.y - radius < box.maxY) {
                    if (dy > 0) {
                        entity.y = box.minY - radius;
                    } else if (dy < 0) {
                        entity.y = box.maxY + radius;
                    } else {
                        const distTop = Math.abs(entity.y - box.minY);
                        const distBottom = Math.abs(entity.y - box.maxY);
                        entity.y = distTop < distBottom ? box.minY - radius : box.maxY + radius;
                    }
                }
            }
        }
    }

    _hasLineOfSightAcrossWall(x1, y1, x2, y2) {
        const wx = this.wall.x;
        if ((x1 <= wx && x2 <= wx) || (x1 >= wx && x2 >= wx)) {
            return true;
        }

        const t = (wx - x1) / (x2 - x1);
        const crossY = y1 + (y2 - y1) * t;
        return crossY > this.wall.gateTopY + 8 && crossY < this.wall.gateBottomY - 8;
    }

    _updateKing(dt, input) {
        const king = this.king;
        const move = input.getMoveVector();

        if (king.dashCooldownTimer > 0) {
            king.dashCooldownTimer = Math.max(0, king.dashCooldownTimer - dt);
        }

        if (input.consumeDash() && king.dashCooldownTimer <= 0 && king.dashTimer <= 0) {
            king.dashTimer = king.dashDuration;
            king.dashCooldownTimer = king.dashCooldown;
            king.dashDirX = move.x !== 0 || move.y !== 0 ? move.x : king.facingX;
            king.dashDirY = move.x !== 0 || move.y !== 0 ? move.y : king.facingY;
            this.audio.playDash();
            this.spawnParticles(king.x, king.y, '#e0e1dd', 10);

            for (const enemy of this.enemies) {
                if (
                    Math.hypot(enemy.x - king.x, enemy.y - king.y) < 115 &&
                    this._hasLineOfSightAcrossWall(king.x, king.y, enemy.x, enemy.y)
                ) {
                    this._damageEnemy(enemy, king.damage * 1.35, true);
                }
            }
        }

        let vx = 0;
        let vy = 0;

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

        this._moveWithWallCollision(king, vx * dt, vy * dt, king.radius, false);

        king.x = Math.max(36, Math.min(1244, king.x));
        king.y = Math.max(82, Math.min(694, king.y));

        if (king.isMoving || king.dashTimer > 0) {
            king.hoofDustTimer -= dt;
            if (king.hoofDustTimer <= 0) {
                king.hoofDustTimer = king.dashTimer > 0 ? 0.04 : 0.16;
                this.particles.push({
                    x: king.x - king.facingX * 14 + (Math.random() - 0.5) * 10,
                    y: king.y + (Math.random() - 0.5) * 6,
                    z: 2,
                    vx: -king.facingX * 28 + (Math.random() - 0.5) * 18,
                    vy: (Math.random() - 0.5) * 12,
                    vz: 18 + Math.random() * 18,
                    size: 4,
                    color: king.x > this.wall.x ? '#6c757d' : '#a3b18a',
                    life: 0.25,
                    maxLife: 0.25
                });
            }
        }

        if (king.x < this.wall.x - this.wall.halfThickness && king.hp < king.maxHp) {
            king.hp = Math.min(king.maxHp, king.hp + king.villageRegen * dt);
        }

        for (let i = king.dashGhosts.length - 1; i >= 0; i--) {
            king.dashGhosts[i].alpha -= dt * 4.5;
            if (king.dashGhosts[i].alpha <= 0) king.dashGhosts.splice(i, 1);
        }

        if (king.attackTimer > 0) king.attackTimer -= dt;
        king.swordSwingOffset *= Math.pow(0.001, dt);

        let nearestEnemy = null;
        let nearestDist = Infinity;
        for (const enemy of this.enemies) {
            if (!this._hasLineOfSightAcrossWall(king.x, king.y, enemy.x, enemy.y)) continue;
            const d = Math.hypot(enemy.x - king.x, enemy.y - king.y);
            if (d < nearestDist) {
                nearestDist = d;
                nearestEnemy = enemy;
            }
        }

        if (nearestEnemy && nearestDist <= king.attackRange + nearestEnemy.radius && king.attackTimer <= 0) {
            king.attackTimer = king.attackCooldown;
            const angle = Math.atan2(nearestEnemy.y - king.y, nearestEnemy.x - king.x);
            king.facingX = Math.cos(angle);
            king.facingY = Math.sin(angle);
            king.swordSwingOffset = 1.25;

            this.audio.playSwordSlash();
            this.slashes.push({ x: king.x, y: king.y, angle, radius: king.attackRange, alpha: 1 });

            for (let i = this.enemies.length - 1; i >= 0; i--) {
                const target = this.enemies[i];
                if (!this._hasLineOfSightAcrossWall(king.x, king.y, target.x, target.y)) continue;
                const dist = Math.hypot(target.x - king.x, target.y - king.y);
                if (dist <= king.attackRange + target.radius) {
                    this._damageEnemy(target, king.damage, true);
                }
            }
        }
    }

    _updatePlotsAndBuildings(dt) {
        for (const plot of this.plots) {
            if (!plot.unlocked) continue;
            plot.hovered = Math.hypot(this.king.x - plot.x, this.king.y - plot.y) <= plot.radius + 8;

            if (plot.building && plot.building.popAnim > 0) {
                plot.building.popAnim = Math.max(0, plot.building.popAnim - dt * 3.5);
            }

            const b = plot.building;
            if (!b) continue;
            b.timer += dt;

            if (b.type === 'mine') {
                const interval = 3.0;
                if (b.timer >= interval) {
                    b.timer -= interval;
                    const gain = 6 + (b.level - 1) * 5;
                    this.coins += gain;
                    this.audio.playCoin(this.coinCombo++);
                    this.addFloatingText(plot.x, plot.y - 50, `+${gain}`, '#ffd166');
                }
            } else if (b.type === 'barracks') {
                const interval = Math.max(2.6, 6.2 - (b.level - 1) * 0.4);
                const ownedSoldiers = this.soldiers.filter((s) => s.plotIndex === plot.index).length;
                if (b.timer >= interval && ownedSoldiers < 3) {
                    b.timer = 0;
                    this._spawnSoldier(plot.index, plot.x + 28, plot.y, b.level);
                }
            } else if (b.type === 'tower') {
                const interval = Math.max(0.38, 1.25 - (b.level - 1) * 0.09);
                if (b.timer >= interval) {
                    const target = this._findNearestEnemy(plot.x, plot.y, 720, false);
                    if (target) {
                        b.timer = 0;
                        this.audio.playArrowShoot();
                        this.arrows.push({
                            x: plot.x,
                            y: plot.y - 58,
                            target,
                            speed: 580,
                            damage: 18 + (b.level - 1) * 12,
                            isFire: b.level >= 3
                        });
                    }
                }
            } else if (b.type === 'mason') {
                const interval = 3.5;
                if (b.timer >= interval && this.wall.hp < this.wall.maxHp) {
                    b.timer -= interval;
                    const repair = 28 + (b.level - 1) * 20;
                    this.wall.hp = Math.min(this.wall.maxHp, this.wall.hp + repair);
                    this.spawnParticles(this.wall.x, 380, '#52b788', 8);
                    this.addFloatingText(this.wall.x - 20, 290, `+${repair}`, '#52b788');
                }
            }
        }
    }

    _updateSpawner(dt) {
        const progress = Math.min(1, this.time / this.levelDuration);

        if (this.time < this.levelDuration) {
            const targetSpawned = Math.floor(Math.pow(progress, 1.15) * this.totalWaveEnemies);
            while (this.enemiesSpawned < targetSpawned) {
                this._spawnWaveEnemy(progress);
                this.enemiesSpawned++;
            }
        } else if (!this.bossSpawned) {
            this.bossSpawned = true;
            this.bossBannerTimer = 2.6;
            this.audio.playBossHorn();
            this.renderer.triggerShake(10, 0.35);
            this._spawnBoss();
        } else if (this.bossRef && this.bossRef.hp > 0) {
            this.spawnAccumulator += dt;
            if (this.spawnAccumulator >= 4.2) {
                this.spawnAccumulator = 0;
                this._spawnWaveEnemy(0.5);
            }
        }
    }

    _spawnWaveEnemy(progress) {
        const scale = 1 + (this.level - 1) * 0.35;
        const spawnX = 1265;
        const spawnY = 110 + Math.random() * 550;
        const roll = Math.random();

        if (progress > 0.45 && roll < 0.2) {
            this.enemies.push({
                type: 'saboteur',
                x: spawnX,
                y: spawnY,
                radius: 16,
                height: 36,
                speed: 145 + Math.min(40, this.level * 4),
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
            this.enemies.push({
                type: 'brute',
                x: spawnX,
                y: spawnY,
                radius: 24,
                height: 54,
                speed: 54 + Math.min(20, this.level * 2),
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
            this.enemies.push({
                type: 'goblin',
                x: spawnX,
                y: spawnY,
                radius: 16,
                height: 36,
                speed: 92 + Math.min(35, this.level * 3),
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

    _spawnBoss() {
        const scale = 1 + (this.level - 1) * 0.45;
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
            crownValue: 20 * this.level,
            hitFlash: 0
        };
        this.bossRef = boss;
        this.enemies.push(boss);
    }

    _spawnSoldier(plotIndex, x, y, buildingLevel) {
        const laneIndex = (plotIndex * 2 + this.soldiers.length) % 5;
        const laneY = 125 + laneIndex * 128 + (Math.random() - 0.5) * 24;

        this.soldiers.push({
            plotIndex,
            slotSeed: (plotIndex * 3 + this.soldiers.length) % 5,
            x,
            y,
            radius: 12,
            guardX: this.wall.x + 175 + (plotIndex % 3) * 28 + (Math.random() - 0.5) * 20,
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

    _pickSoldierTarget(soldier, targetCounts) {
        const wallRightFace = this.wall.x + this.wall.halfThickness;
        let bestEnemy = null;
        let bestScore = -Infinity;

        for (const e of this.enemies) {
            if (e.hp <= 0 || e.x < this.wall.x - 8) continue;

            const dist = Math.hypot(e.x - soldier.x, e.y - soldier.y);
            let score = -dist;

            // Priorité forte aux ennemis qui frappent ou approchent la muraille (y compris aux extrémités)
            const distToWall = Math.max(0, e.x - (wallRightFace + e.radius));
            if (distToWall <= 12) {
                score += 220;
            } else if (distToWall <= 95) {
                score += 120;
            }

            // Priorité aux saboteurs dangereux pour le mur
            if (e.type === 'saboteur') {
                score += 95;
            }

            // Répartition entre soldats : évite que tout le monde se bloque sur le même mob
            const assigned = targetCounts.get(e) || 0;
            const effectiveAssigned = soldier.target === e ? Math.max(0, assigned - 1) : assigned;
            score -= effectiveAssigned * 85;

            // Hystérésis : garde la cible actuelle sauf si une autre est nettement plus pertinente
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

    _updateSoldiers(dt) {
        const wallRightFace = this.wall.x + this.wall.halfThickness;
        const gateMidY = (this.wall.gateTopY + this.wall.gateBottomY) * 0.5;

        // Compte combien de soldats ciblent déjà chaque ennemi pour répartir les escouades
        const targetCounts = new Map();
        for (const s of this.soldiers) {
            if (s.target && s.target.hp > 0) {
                targetCounts.set(s.target, (targetCounts.get(s.target) || 0) + 1);
            }
        }

        for (let i = this.soldiers.length - 1; i >= 0; i--) {
            const s = this.soldiers[i];
            if (s.hitFlash > 0) s.hitFlash -= dt;
            if (s.attackTimer > 0) s.attackTimer -= dt;
            if (s.swingTimer > 0) s.swingTimer -= dt;
            if (s.retargetTimer > 0) s.retargetTimer -= dt;

            const isInsideVillage = s.x <= wallRightFace + 2;

            // Validation / sélection intelligente de cible
            const currentTargetInvalid =
                !s.target ||
                s.target.hp <= 0 ||
                this.enemies.indexOf(s.target) === -1 ||
                s.target.x < this.wall.x - 8;

            if (currentTargetInvalid || s.retargetTimer <= 0) {
                if (s.target) {
                    const prevCount = targetCounts.get(s.target) || 0;
                    if (prevCount > 0) targetCounts.set(s.target, prevCount - 1);
                }
                s.target = this._pickSoldierTarget(s, targetCounts);
                if (s.target) {
                    targetCounts.set(s.target, (targetCounts.get(s.target) || 0) + 1);
                }
                s.retargetTimer = 0.25 + (i % 4) * 0.05;
            }

            let destX = s.guardX;
            let destY = s.guardY;

            if (isInsideVillage) {
                // Toujours à l'intérieur : rejoindre l'axe de la porte puis sortir franchement dehors
                if (s.x < this.wall.x - 10 && Math.abs(s.y - gateMidY) > 22) {
                    destX = this.wall.x - 28;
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
                    // L'ennemi frappe le mur : se placer sur son flanc extérieur (jamais dans le mur)
                    destX = Math.max(wallRightFace + s.radius + 6, t.x + t.radius + 10);
                    destY = Math.max(100, Math.min(678, t.y + flankOffsetY));
                } else {
                    // L'ennemi avance en terrain ouvert : intercepter devant lui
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
                this._moveWithWallCollision(s, vx * dt, vy * dt, s.radius, false);
                if (Math.abs(vx) > 14) {
                    s.facingX = vx > 0 ? 1 : -1;
                }
            }

            // Attaque au corps-à-corps : frappe la cible prioritaire ou tout ennemi au contact
            let strikeTarget = null;
            let bestMeleeDist = Infinity;

            for (const e of this.enemies) {
                if (e.hp <= 0) continue;
                if (!this._hasLineOfSightAcrossWall(s.x, s.y, e.x, e.y)) continue;
                const d = Math.hypot(e.x - s.x, e.y - s.y);
                const reach = e.radius + 42;
                if (d <= reach) {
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

                this.slashes.push({
                    x: s.x,
                    y: s.y,
                    angle,
                    radius: 44,
                    alpha: 0.75
                });

                this._damageEnemy(strikeTarget, s.damage, false);
            }

            if (s.hp <= 0) {
                this.spawnParticles(s.x, s.y, '#90e0ef', 10);
                this.soldiers.splice(i, 1);
            }
        }
    }

    _updateEnemies(dt) {
        const wallRightFace = this.wall.x + this.wall.halfThickness;

        for (let i = this.telegraphs.length - 1; i >= 0; i--) {
            const t = this.telegraphs[i];
            t.elapsed += dt;
            if (t.elapsed >= t.duration) {
                this.audio.playExplosion();
                this.renderer.triggerShake(9, 0.22);
                this.spawnParticles(t.x, t.y, '#ff9f1c', 20);
                this.scars.push({ x: t.x, y: t.y, radius: t.radius * 0.65, alpha: 0.6 });

                if (
                    Math.hypot(this.king.x - t.x, this.king.y - t.y) <= t.radius &&
                    this._hasLineOfSightAcrossWall(t.x, t.y, this.king.x, this.king.y)
                ) {
                    this.king.hp -= t.damage;
                    this.king.hitFlash = 0.15;
                    this.addFloatingText(this.king.x, this.king.y - 68, `-${t.damage}`, '#ffd166');
                }
                for (const s of this.soldiers) {
                    if (
                        Math.hypot(s.x - t.x, s.y - t.y) <= t.radius &&
                        this._hasLineOfSightAcrossWall(t.x, t.y, s.x, s.y)
                    ) {
                        s.hp -= t.damage;
                        s.hitFlash = 0.15;
                    }
                }
                this.telegraphs.splice(i, 1);
            }
        }

        for (let i = this.enemies.length - 1; i >= 0; i--) {
            const e = this.enemies[i];
            if (e.hitFlash > 0) e.hitFlash -= dt;
            if (e.attackTimer > 0) e.attackTimer -= dt;

            if (e.type === 'boss') {
                e.slamTimer -= dt;
                if (e.slamTimer <= 0) {
                    e.slamTimer = 4.6;
                    const aimX = Math.max(wallRightFace + 30, Math.min(e.x, this.king.x));
                    const aimY = this.king.x > wallRightFace ? this.king.y : e.y;
                    this.telegraphs.push({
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
            for (const s of this.soldiers) {
                if (!this._hasLineOfSightAcrossWall(e.x, e.y, s.x, s.y)) continue;
                const d = Math.hypot(s.x - e.x, s.y - e.y);
                if (d < minSoldierDist) {
                    minSoldierDist = d;
                    targetSoldier = s;
                }
            }

            const distToKing = Math.hypot(this.king.x - e.x, this.king.y - e.y);
            const canHitKing =
                this._hasLineOfSightAcrossWall(e.x, e.y, this.king.x, this.king.y) &&
                distToKing <= e.radius + 32;

            if (e.type === 'saboteur') {
                const wallContactX = wallRightFace + e.radius + 4;
                if (canHitKing || targetSoldier || e.x <= wallContactX) {
                    this._detonateSaboteur(e, i);
                    continue;
                }
            }

            if (canHitKing) {
                if (e.attackTimer <= 0) {
                    e.attackTimer = e.attackCooldown;
                    this.king.hp -= e.damage;
                    this.king.hitFlash = 0.12;
                    this.audio.playHit(0.7);
                    this.addFloatingText(this.king.x, this.king.y - 68, `-${e.damage}`, '#ffd166');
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
                    this.wall.hp -= e.damage;
                    this.wall.hitFlash = 0.1;
                    this.audio.playHit(0.65);

                    const hitGate = e.y > this.wall.gateTopY && e.y < this.wall.gateBottomY;
                    if (hitGate) {
                        this.wall.gateFlash = 0.12;
                        this.spawnParticles(this.wall.x + 8, e.y, '#cfd8e3', 6);
                    } else {
                        this.spawnParticles(wallRightFace, e.y, '#9aa5b1', 6);
                    }

                    if (this.wall.thornsRatio > 0) {
                        const thornsDmg = Math.max(1, Math.round(e.damage * this.wall.thornsRatio));
                        this._damageEnemy(e, thornsDmg, false);
                    }
                }
            } else {
                let moveTargetX = wallRightFace + e.radius;
                let moveTargetY = e.y;
                if (this.king.x > wallRightFace && distToKing < 230) {
                    moveTargetX = this.king.x;
                    moveTargetY = this.king.y;
                }
                const dx = moveTargetX - e.x;
                const dy = moveTargetY - e.y;
                const dist = Math.hypot(dx, dy);
                if (dist > 1) {
                    this._moveWithWallCollision(e, (dx / dist) * e.speed * dt, (dy / dist) * e.speed * dt, e.radius, true);
                }
            }
        }
    }

    _detonateSaboteur(saboteur, index) {
        this.audio.playExplosion();
        this.renderer.triggerShake(7, 0.18);
        this.spawnParticles(saboteur.x, saboteur.y, '#ff9f1c', 18);
        this.scars.push({ x: saboteur.x, y: saboteur.y, radius: 34, alpha: 0.55 });

        if (
            Math.hypot(this.king.x - saboteur.x, this.king.y - saboteur.y) < 75 &&
            this._hasLineOfSightAcrossWall(saboteur.x, saboteur.y, this.king.x, this.king.y)
        ) {
            this.king.hp -= saboteur.damage;
            this.king.hitFlash = 0.15;
        }
        for (const s of this.soldiers) {
            if (
                Math.hypot(s.x - saboteur.x, s.y - saboteur.y) < 75 &&
                this._hasLineOfSightAcrossWall(saboteur.x, saboteur.y, s.x, s.y)
            ) {
                s.hp -= saboteur.damage;
            }
        }
        if (saboteur.x <= this.wall.x + this.wall.halfThickness + 45) {
            this.wall.hp -= saboteur.damage;
            this.wall.hitFlash = 0.14;
        }
        this.enemies.splice(index, 1);
    }

    _updateArrows(dt) {
        for (let i = this.arrows.length - 1; i >= 0; i--) {
            const a = this.arrows[i];
            if (!a.target || a.target.hp <= 0) {
                this.arrows.splice(i, 1);
                continue;
            }
            const dx = a.target.x - a.x;
            const dy = (a.target.y - 18) - a.y;
            const dist = Math.hypot(dx, dy);

            if (dist <= 16) {
                this._damageEnemy(a.target, a.damage, false);
                this.arrows.splice(i, 1);
            } else {
                a.x += (dx / dist) * a.speed * dt;
                a.y += (dy / dist) * a.speed * dt;
            }
        }
    }

    _damageEnemy(enemy, amount, isKingAttack = false) {
        if (!enemy || enemy.hp <= 0) return;
        const dmg = Math.round(amount);
        enemy.hp -= dmg;
        enemy.hitFlash = 0.08;
        if (enemy.type !== 'boss') {
            enemy.x = Math.min(1255, enemy.x + (isKingAttack ? 7 : 3));
        }
        this.audio.playHit(1 + Math.random() * 0.25);
        this.spawnParticles(enemy.x, enemy.y, isKingAttack ? '#f1faee' : '#adb5bd', 5);
        this.addFloatingText(
            enemy.x + (Math.random() - 0.5) * 14,
            enemy.y - enemy.height,
            `${dmg}`,
            isKingAttack ? '#f1faee' : '#adb5bd'
        );

        if (enemy.hp <= 0) {
            const idx = this.enemies.indexOf(enemy);
            if (idx !== -1) this.enemies.splice(idx, 1);

            this.kills += 1;
            this.crownScoreFromKills += enemy.crownValue;
            this.spawnParticles(enemy.x, enemy.y, '#ffd166', enemy.type === 'boss' ? 35 : 12);

            if (isKingAttack || enemy.type === 'boss') {
                this.hitStopTimer = enemy.type === 'boss' ? 0.06 : 0.022;
                this.renderer.triggerShake(enemy.type === 'boss' ? 12 : 4, 0.1);
            }

            const drops = Math.min(12, enemy.coinDrop);
            for (let c = 0; c < drops; c++) {
                this.coinsOnGround.push({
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
                this._finishRun('victory');
            }
        }
    }

    _updateCoinsAndEffects(dt) {
        for (let i = this.coinsOnGround.length - 1; i >= 0; i--) {
            const coin = this.coinsOnGround[i];
            coin.x += coin.vx * dt;
            coin.y += coin.vy * dt;
            coin.vx *= Math.pow(0.06, dt);
            coin.vy *= Math.pow(0.06, dt);

            coin.z += coin.vz * dt;
            coin.vz -= 420 * dt;
            if (coin.z <= 0) {
                coin.z = 0;
                if (Math.abs(coin.vz) > 45) {
                    coin.vz = -coin.vz * 0.45;
                } else {
                    coin.vz = 0;
                }
            }

            const dx = this.king.x - coin.x;
            const dy = this.king.y - coin.y;
            const dist = Math.hypot(dx, dy);

            if (dist < this.king.magnetRadius) {
                const pull = 510 * dt;
                coin.x += (dx / dist) * pull;
                coin.y += (dy / dist) * pull;
            }

            if (dist < 26) {
                this.coins += coin.value;
                this.audio.playCoin(this.coinCombo++);
                this.coinsOnGround.splice(i, 1);
            }
        }

        for (let i = this.slashes.length - 1; i >= 0; i--) {
            this.slashes[i].alpha -= dt * 6.5;
            if (this.slashes[i].alpha <= 0) this.slashes.splice(i, 1);
        }

        for (let i = this.particles.length - 1; i >= 0; i--) {
            const p = this.particles[i];
            p.x += p.vx * dt;
            p.y += p.vy * dt;
            p.z = Math.max(0, p.z + p.vz * dt);
            p.vz -= 360 * dt;
            p.life -= dt;
            if (p.life <= 0) this.particles.splice(i, 1);
        }

        for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
            const ft = this.floatingTexts[i];
            ft.y -= 34 * dt;
            ft.life -= dt;
            if (ft.life <= 0) this.floatingTexts.splice(i, 1);
        }

        for (let i = this.scars.length - 1; i >= 0; i--) {
            this.scars[i].alpha -= dt * 0.04;
            if (this.scars[i].alpha <= 0) this.scars.splice(i, 1);
        }
    }

    _checkEndConditions() {
        if (this.isOver) return;
        if (this.wall.hp <= 0) {
            this.wall.hp = 0;
            this._finishRun('defeat_wall');
        } else if (this.king.hp <= 0) {
            this.king.hp = 0;
            this._finishRun('defeat_king');
        }
    }

    _finishRun(reason) {
        if (this.isOver) return;
        this.isOver = true;
        this.endResult = reason;

        const isVictory = reason === 'victory';
        let bossBonus = 0;

        if (isVictory) {
            bossBonus = 20 * this.level;
            this.audio.playVictory();
            cgSDK.happytime();
        } else if (this.bossRef) {
            const dmgRatio = Math.max(0, 1 - this.bossRef.hp / this.bossRef.maxHp);
            bossBonus = Math.round(dmgRatio * 15 * this.level);
        }

        const baseCrowns = this.crownScoreFromKills + bossBonus;
        const totalCrownsEarned = isVictory ? Math.round(baseCrowns * 1.35) : Math.max(4, baseCrowns);

        this.meta.addCrowns(totalCrownsEarned);
        if (isVictory) {
            this.meta.recordVictory();
        }

        cgSDK.gameplayStop();

        if (this.onRunFinished) {
            this.onRunFinished({
                reason,
                isVictory,
                levelPlayed: this.level,
                kills: this.kills,
                bossBonus,
                crownsEarned: totalCrownsEarned
            });
        }
    }

    _findNearestEnemy(x, y, maxRange, requireLineOfSight = false) {
        let best = null;
        let bestDist = maxRange;
        for (const e of this.enemies) {
            if (requireLineOfSight && !this._hasLineOfSightAcrossWall(x, y, e.x, e.y)) continue;
            const d = Math.hypot(e.x - x, e.y - y);
            if (d < bestDist) {
                bestDist = d;
                best = e;
            }
        }
        return best;
    }

    spawnParticles(x, y, color, count = 8) {
        for (let i = 0; i < count; i++) {
            const angle = Math.random() * Math.PI * 2;
            const speed = 45 + Math.random() * 130;
            this.particles.push({
                x,
                y,
                z: 14,
                vx: Math.cos(angle) * speed,
                vy: Math.sin(angle) * speed * 0.65,
                vz: 70 + Math.random() * 110,
                size: Math.random() < 0.5 ? 4 : 6,
                color,
                life: 0.28 + Math.random() * 0.22,
                maxLife: 0.5
            });
        }
    }

    addFloatingText(x, y, text, color) {
        this.floatingTexts.push({ x, y, text, color, life: 0.85, maxLife: 0.85 });
    }
}