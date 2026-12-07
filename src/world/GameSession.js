import { i18n } from '../i18n/locales.js';
import { cgSDK } from '../sdk/crazygames.js';

export const BUILDING_DEFS = [
    { id: 'mine', baseCost: 20, color: '#ffd166', icon: '⛏' },
    { id: 'barracks', baseCost: 25, color: '#3a86ff', icon: '⚔' },
    { id: 'tower', baseCost: 25, color: '#48cae4', icon: '🏹' },
    { id: 'mason', baseCost: 20, color: '#52b788', icon: '🧱' }
];

const PLOT_POSITIONS = [
    { x: 135, y: 190 },
    { x: 135, y: 570 },
    { x: 295, y: 190 },
    { x: 295, y: 570 },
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

        // Économie de run & bilan
        this.coins = stats.startingCoins;
        this.coinCombo = 0;
        this.kills = 0;
        this.crownScoreFromKills = 0;

        // Paramètres de spawn continu sur 60s
        this.totalWaveEnemies = 42 + level * 12;
        this.enemiesSpawned = 0;
        this.spawnAccumulator = 0;
        this.bossSpawned = false;
        this.bossBannerTimer = 0;
        this.bossRef = null;

        this.wall = {
            x: 460,
            gateTopY: 332,
            gateBottomY: 428,
            hp: stats.wallMaxHp,
            maxHp: stats.wallMaxHp,
            thornsRatio: stats.wallThornsRatio,
            hitFlash: 0
        };

        this.maxBuildingLevel = stats.maxBuildingLevel;

        this.plots = PLOT_POSITIONS.map((pos, index) => ({
            index,
            x: pos.x,
            y: pos.y,
            radius: 40,
            unlocked: index < stats.unlockedPlots,
            hovered: false,
            building: null, // { type, level, timer }
            upgradeProgress: 0
        }));

        this.king = {
            x: 340,
            y: 380,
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
    }

    getBuildingCost(typeId, nextLevel = 1) {
        const def = BUILDING_DEFS.find((b) => b.id === typeId);
        if (!def) return 999;
        return Math.round(def.baseCost * Math.pow(1.65, nextLevel - 1));
    }

    getHologramButtons(plot) {
        if (!plot || !plot.unlocked || plot.building || !plot.hovered) return [];
        const offsets = [
            { dx: 0, dy: -66 },
            { dx: 74, dy: 0 },
            { dx: 0, dy: 66 },
            { dx: -74, dy: 0 }
        ];
        return BUILDING_DEFS.map((def, idx) => ({
            index: idx,
            type: def.id,
            icon: def.icon,
            color: def.color,
            cost: def.baseCost,
            x: plot.x + offsets[idx].dx,
            y: plot.y + offsets[idx].dy,
            radius: 24
        }));
    }

    handlePointerClick(logicalX, logicalY) {
        if (this.isOver) return false;

        for (const plot of this.plots) {
            const buttons = this.getHologramButtons(plot);
            for (const btn of buttons) {
                if (Math.hypot(logicalX - btn.x, logicalY - btn.y) <= btn.radius + 6) {
                    this.tryConstructBuilding(plot, btn.type);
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
            timer: 0
        };
        this.audio.playBuild();
        this.spawnParticles(plot.x, plot.y, '#ffd166', 14);
        this.addFloatingText(plot.x, plot.y - 45, `${i18n.t(`bld_${typeId}`)} Lv.1`, '#ffd166');
        return true;
    }

    update(dt, input) {
        if (this.isOver) return;

        this.time += dt;
        this.audio.syncMuteState();
        this.renderer.update(dt);

        if (this.wall.hitFlash > 0) this.wall.hitFlash -= dt;
        if (this.king.hitFlash > 0) this.king.hitFlash -= dt;
        if (this.bossBannerTimer > 0) this.bossBannerTimer -= dt;

        this._updateKing(dt, input);
        this._updatePlotsAndBuildings(dt, input);
        this._updateSpawner(dt);
        this._updateSoldiers(dt);
        this._updateEnemies(dt);
        this._updateArrows(dt);
        this._updateCoinsAndEffects(dt);
        this._checkEndConditions();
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

            // Dégâts de Dash aux ennemis traversés
            for (const enemy of this.enemies) {
                if (Math.hypot(enemy.x - king.x, enemy.y - king.y) < 110) {
                    this._damageEnemy(enemy, king.damage * 1.35);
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

        let nextX = king.x + vx * dt;
        let nextY = king.y + vy * dt;

        // Passage uniquement via la porte magique
        const wallLeft = this.wall.x - 26;
        const wallRight = this.wall.x + 26;
        const inGateY = nextY > this.wall.gateTopY + 12 && nextY < this.wall.gateBottomY - 12;

        if (!inGateY && nextX > wallLeft && nextX < wallRight) {
            if (king.x <= wallLeft) nextX = wallLeft;
            else if (king.x >= wallRight) nextX = wallRight;
        }

        king.x = Math.max(36, Math.min(1244, nextX));
        king.y = Math.max(95, Math.min(685, nextY));

        // Régénération du Roi lorsqu'il est à l'abri derrière la muraille
        if (king.x < this.wall.x - 20 && king.hp < king.maxHp) {
            king.hp = Math.min(king.maxHp, king.hp + king.villageRegen * dt);
        }

        for (let i = king.dashGhosts.length - 1; i >= 0; i--) {
            king.dashGhosts[i].alpha -= dt * 4.5;
            if (king.dashGhosts[i].alpha <= 0) king.dashGhosts.splice(i, 1);
        }

        // Attaque automatique à l'épée
        if (king.attackTimer > 0) king.attackTimer -= dt;
        king.swordSwingOffset *= Math.pow(0.001, dt);

        let nearestEnemy = null;
        let nearestDist = Infinity;
        for (const enemy of this.enemies) {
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
            king.swordSwingOffset = 1.1;

            this.audio.playSwordSlash();
            this.slashes.push({ x: king.x, y: king.y, angle, radius: king.attackRange, alpha: 1 });

            for (let i = this.enemies.length - 1; i >= 0; i--) {
                const target = this.enemies[i];
                const dist = Math.hypot(target.x - king.x, target.y - king.y);
                if (dist <= king.attackRange + target.radius) {
                    this._damageEnemy(target, king.damage);
                }
            }
        }
    }

    _updatePlotsAndBuildings(dt, input) {
        const hotkey = input.consumeBuildHotkey();

        for (const plot of this.plots) {
            if (!plot.unlocked) continue;
            plot.hovered = Math.hypot(this.king.x - plot.x, this.king.y - plot.y) <= plot.radius + 8;

            // Construction rapide via touches 1-4 si le Roi est sur un pad vide
            if (plot.hovered && !plot.building && hotkey !== null && BUILDING_DEFS[hotkey]) {
                this.tryConstructBuilding(plot, BUILDING_DEFS[hotkey].id);
            }

            // Amélioration automatique en restant 0.45s sur un bâtiment existant
            if (plot.hovered && plot.building && plot.building.level < this.maxBuildingLevel) {
                const nextLvl = plot.building.level + 1;
                const upgCost = this.getBuildingCost(plot.building.type, nextLvl);
                if (this.coins >= upgCost) {
                    plot.upgradeProgress += dt / 0.45;
                    if (plot.upgradeProgress >= 1) {
                        this.coins -= upgCost;
                        plot.building.level = nextLvl;
                        plot.upgradeProgress = 0;
                        this.audio.playBuild();
                        this.spawnParticles(plot.x, plot.y, '#48cae4', 16);
                        this.addFloatingText(plot.x, plot.y - 50, `Lv.${nextLvl}!`, '#48cae4');
                    }
                } else {
                    plot.upgradeProgress = 0;
                }
            } else {
                plot.upgradeProgress = 0;
            }

            // Production passive de chaque bâtiment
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
                    this.addFloatingText(plot.x, plot.y - 46, `+${gain}`, '#ffd166');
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
                    const target = this._findNearestEnemy(plot.x, plot.y, 640);
                    if (target) {
                        b.timer = 0;
                        this.audio.playArrowShoot();
                        this.arrows.push({
                            x: plot.x,
                            y: plot.y - 52,
                            target,
                            speed: 560,
                            damage: 18 + (b.level - 1) * 12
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

        // Phase 1 : Flux continu sur 60 secondes
        if (this.time < this.levelDuration) {
            const targetSpawned = Math.floor(Math.pow(progress, 1.15) * this.totalWaveEnemies);
            while (this.enemiesSpawned < targetSpawned) {
                this._spawnWaveEnemy(progress);
                this.enemiesSpawned++;
            }
        } else if (!this.bossSpawned) {
            // Phase 2 : Arrivée du Boss à 01:00
            this.bossSpawned = true;
            this.bossBannerTimer = 2.6;
            this.audio.playBossHorn();
            this.renderer.triggerShake(10, 0.35);
            this._spawnBoss();
        } else if (this.bossRef && this.bossRef.hp > 0) {
            // Renforts légers pendant le combat contre le Boss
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
        const spawnY = 120 + Math.random() * 520;
        const roll = Math.random();

        if (progress > 0.45 && roll < 0.2) {
            // Saboteur rapide explosif
            this.enemies.push({
                type: 'saboteur',
                x: spawnX,
                y: spawnY,
                radius: 15,
                height: 28,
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
            // Brute blindée
            this.enemies.push({
                type: 'brute',
                x: spawnX,
                y: spawnY,
                radius: 23,
                height: 46,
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
            // Gobelin standard
            this.enemies.push({
                type: 'goblin',
                x: spawnX,
                y: spawnY,
                radius: 15,
                height: 32,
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
            radius: 38,
            height: 76,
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
        const laneOffset = ((plotIndex % 3) - 1) * 85 + (Math.random() - 0.5) * 35;
        this.soldiers.push({
            plotIndex,
            x,
            y,
            guardX: this.wall.x + 58 + (plotIndex % 2) * 24,
            guardY: Math.max(130, Math.min(630, 380 + laneOffset)),
            speed: 145,
            hp: 65 + (buildingLevel - 1) * 32,
            maxHp: 65 + (buildingLevel - 1) * 32,
            damage: 14 + (buildingLevel - 1) * 8,
            attackCooldown: 0.75,
            attackTimer: 0,
            hitFlash: 0
        });
    }

    _updateSoldiers(dt) {
        for (let i = this.soldiers.length - 1; i >= 0; i--) {
            const s = this.soldiers[i];
            if (s.hitFlash > 0) s.hitFlash -= dt;
            if (s.attackTimer > 0) s.attackTimer -= dt;

            // Cherche un ennemi proche de la ligne de front
            const target = this._findNearestEnemy(s.x, s.y, 175);
            let destX = s.guardX;
            let destY = s.guardY;

            if (target && target.x > this.wall.x) {
                destX = target.x - target.radius - 14;
                destY = target.y;
            } else if (s.x < this.wall.x - 10) {
                // Passe par la porte magique pour sortir du village
                destX = this.wall.x + 25;
                destY = (this.wall.gateTopY + this.wall.gateBottomY) * 0.5;
            }

            const dx = destX - s.x;
            const dy = destY - s.y;
            const dist = Math.hypot(dx, dy);

            if (dist > 6) {
                s.x += (dx / dist) * s.speed * dt;
                s.y += (dy / dist) * s.speed * dt;
            }

            if (target && Math.hypot(target.x - s.x, target.y - s.y) <= target.radius + 32 && s.attackTimer <= 0) {
                s.attackTimer = s.attackCooldown;
                this._damageEnemy(target, s.damage);
            }

            if (s.hp <= 0) {
                this.spawnParticles(s.x, s.y, '#3a86ff', 10);
                this.soldiers.splice(i, 1);
            }
        }
    }

    _updateEnemies(dt) {
        // Mise à jour des télégraphes d'onde de choc du Boss
        for (let i = this.telegraphs.length - 1; i >= 0; i--) {
            const t = this.telegraphs[i];
            t.elapsed += dt;
            if (t.elapsed >= t.duration) {
                this.audio.playExplosion();
                this.renderer.triggerShake(9, 0.22);
                this.spawnParticles(t.x, t.y, '#ff4d6d', 20);

                if (Math.hypot(this.king.x - t.x, this.king.y - t.y) <= t.radius) {
                    this.king.hp -= t.damage;
                    this.king.hitFlash = 0.15;
                    this.addFloatingText(this.king.x, this.king.y - 45, `-${t.damage}`, '#ff4d6d');
                }
                for (const s of this.soldiers) {
                    if (Math.hypot(s.x - t.x, s.y - t.y) <= t.radius) {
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

            // Compétence spéciale du Boss : Onde de choc télégraphiée
            if (e.type === 'boss') {
                e.slamTimer -= dt;
                if (e.slamTimer <= 0) {
                    e.slamTimer = 4.6;
                    const aimX = Math.max(this.wall.x + 35, Math.min(e.x, this.king.x));
                    const aimY = this.king.x > this.wall.x ? this.king.y : e.y;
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

            // Priorité de cible : le Roi (s'il est hors du mur), sinon un Soldat proche, sinon la Muraille
            let targetSoldier = null;
            let minSoldierDist = 42 + e.radius;
            for (const s of this.soldiers) {
                const d = Math.hypot(s.x - e.x, s.y - e.y);
                if (d < minSoldierDist) {
                    minSoldierDist = d;
                    targetSoldier = s;
                }
            }

            const distToKing = Math.hypot(this.king.x - e.x, this.king.y - e.y);
            const kingOutside = this.king.x > this.wall.x + 10;

            if (e.type === 'saboteur') {
                // Le saboteur fonce et explose au contact
                const wallContactX = this.wall.x + 22 + e.radius;
                if (kingOutside && distToKing <= e.radius + 26) {
                    this._detonateSaboteur(e, i);
                    continue;
                } else if (targetSoldier) {
                    this._detonateSaboteur(e, i);
                    continue;
                } else if (e.x <= wallContactX) {
                    this._detonateSaboteur(e, i);
                    continue;
                }
            }

            if (kingOutside && distToKing <= e.radius + 32) {
                if (e.attackTimer <= 0) {
                    e.attackTimer = e.attackCooldown;
                    this.king.hp -= e.damage;
                    this.king.hitFlash = 0.12;
                    this.audio.playHit(0.7);
                    this.addFloatingText(this.king.x, this.king.y - 45, `-${e.damage}`, '#ff4d6d');
                }
            } else if (targetSoldier) {
                if (e.attackTimer <= 0) {
                    e.attackTimer = e.attackCooldown;
                    targetSoldier.hp -= e.damage;
                    targetSoldier.hitFlash = 0.12;
                }
            } else if (e.x <= this.wall.x + 22 + e.radius) {
                // Frappe la muraille
                if (e.attackTimer <= 0) {
                    e.attackTimer = e.attackCooldown;
                    this.wall.hp -= e.damage;
                    this.wall.hitFlash = 0.1;
                    this.audio.playHit(0.65);
                    this.spawnParticles(this.wall.x + 18, e.y, '#8b96a3', 5);

                    // Épines de pierre (renvoi de dégâts)
                    if (this.wall.thornsRatio > 0) {
                        const thornsDmg = Math.max(1, Math.round(e.damage * this.wall.thornsRatio));
                        this._damageEnemy(e, thornsDmg);
                    }
                }
            } else {
                // Avance vers la muraille (ou vers le Roi s'il est proche à droite)
                let moveTargetX = this.wall.x + 20;
                let moveTargetY = e.y;
                if (kingOutside && distToKing < 230) {
                    moveTargetX = this.king.x;
                    moveTargetY = this.king.y;
                }
                const dx = moveTargetX - e.x;
                const dy = moveTargetY - e.y;
                const dist = Math.hypot(dx, dy);
                if (dist > 1) {
                    e.x += (dx / dist) * e.speed * dt;
                    e.y += (dy / dist) * e.speed * dt;
                }
            }
        }
    }

    _detonateSaboteur(saboteur, index) {
        this.audio.playExplosion();
        this.renderer.triggerShake(7, 0.18);
        this.spawnParticles(saboteur.x, saboteur.y, '#ff9f1c', 18);

        if (Math.hypot(this.king.x - saboteur.x, this.king.y - saboteur.y) < 75) {
            this.king.hp -= saboteur.damage;
            this.king.hitFlash = 0.15;
        }
        for (const s of this.soldiers) {
            if (Math.hypot(s.x - saboteur.x, s.y - saboteur.y) < 75) {
                s.hp -= saboteur.damage;
            }
        }
        if (saboteur.x <= this.wall.x + 65) {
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
                this._damageEnemy(a.target, a.damage);
                this.arrows.splice(i, 1);
            } else {
                a.x += (dx / dist) * a.speed * dt;
                a.y += (dy / dist) * a.speed * dt;
            }
        }
    }

    _damageEnemy(enemy, amount) {
        if (!enemy || enemy.hp <= 0) return;
        const dmg = Math.round(amount);
        enemy.hp -= dmg;
        enemy.hitFlash = 0.08;
        this.audio.playHit(1 + Math.random() * 0.25);
        this.spawnParticles(enemy.x, enemy.y, '#ff758f', 5);

        if (enemy.hp <= 0) {
            const idx = this.enemies.indexOf(enemy);
            if (idx !== -1) this.enemies.splice(idx, 1);

            this.kills += 1;
            this.crownScoreFromKills += enemy.crownValue;
            this.spawnParticles(enemy.x, enemy.y, '#ffd166', enemy.type === 'boss' ? 35 : 12);

            const drops = Math.min(12, enemy.coinDrop);
            for (let c = 0; c < drops; c++) {
                this.coinsOnGround.push({
                    x: enemy.x + (Math.random() - 0.5) * 34,
                    y: enemy.y + (Math.random() - 0.5) * 24,
                    vx: (Math.random() - 0.5) * 90,
                    vy: (Math.random() - 0.5) * 90,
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
            coin.vx *= Math.pow(0.05, dt);
            coin.vy *= Math.pow(0.05, dt);

            const dx = this.king.x - coin.x;
            const dy = this.king.y - coin.y;
            const dist = Math.hypot(dx, dy);

            if (dist < this.king.magnetRadius) {
                const pull = 490 * dt;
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
            this.slashes[i].alpha -= dt * 6;
            if (this.slashes[i].alpha <= 0) this.slashes.splice(i, 1);
        }

        for (let i = this.particles.length - 1; i >= 0; i--) {
            const p = this.particles[i];
            p.x += p.vx * dt;
            p.y += p.vy * dt;
            p.life -= dt;
            if (p.life <= 0) this.particles.splice(i, 1);
        }

        for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
            const ft = this.floatingTexts[i];
            ft.y -= 32 * dt;
            ft.life -= dt;
            if (ft.life <= 0) this.floatingTexts.splice(i, 1);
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
            // Récompense partielle selon les dégâts infligés au Boss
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

    _findNearestEnemy(x, y, maxRange) {
        let best = null;
        let bestDist = maxRange;
        for (const e of this.enemies) {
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
            const speed = 50 + Math.random() * 140;
            this.particles.push({
                x,
                y: y - 16,
                vx: Math.cos(angle) * speed,
                vy: Math.sin(angle) * speed,
                size: 4 + Math.random() * 4,
                color,
                life: 0.25 + Math.random() * 0.2,
                maxLife: 0.45
            });
        }
    }

    addFloatingText(x, y, text, color) {
        this.floatingTexts.push({ x, y, text, color, life: 0.85, maxLife: 0.85 });
    }
}