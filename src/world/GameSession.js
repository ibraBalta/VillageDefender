import { cgSDK } from '../sdk/crazygames.js';
import { resolveUnitCollisions } from './physics.js';
import { KingController } from './KingController.js';
import { SoldierSystem } from './SoldierSystem.js';
import { EnemySystem } from './EnemySystem.js';
import { BuildingSystem, BUILDING_DEFS } from './BuildingSystem.js';
import { getLevelConfig } from './LevelConfig.js';

export { BUILDING_DEFS };

export class GameSession {
    constructor(meta, audio, renderer, isTouchDevice, onRunFinished) {
        this.meta = meta;
        this.audio = audio;
        this.renderer = renderer;
        this.isTouchDevice = isTouchDevice;
        this.onRunFinished = onRunFinished;

        this.timeScale = 1;
        this.godMode = false;

        this.reset();
    }

    reset(requestedLevel = null) {
        if (requestedLevel !== null) {
            this.meta.selectLevel(requestedLevel);
        }

        const stats = this.meta.getComputedStats();
        const level = this.meta.data.currentLevel;
        const levelConfig = getLevelConfig(level);
        const waveCfg = levelConfig.wave || {
            prepDuration: 8.0,
            levelDuration: 60.0,
            totalWaveEnemies: level * 200,
            spawnExponent: 2.0,
            minGroupSize: 2,
            maxGroupSize: 16
        };

        this.level = level;
        this.levelConfig = levelConfig;
        this.hasBoss = Boolean(levelConfig.boss);
        this.time = 0;
        this.prepDuration = waveCfg.prepDuration;
        this.levelDuration = waveCfg.levelDuration;
        this.isOver = false;
        this.endResult = null;
        this.hitStopTimer = 0;

        this.coins = stats.startingCoins;
        this.coinCombo = 0;
        this.kills = 0;
        this.mobsKilled = 0;
        this.crownScoreFromKills = 0;

        this.totalWaveEnemies = waveCfg.totalWaveEnemies;
        this.spawnExponent = waveCfg.spawnExponent ?? 2.0;
        this.minGroupSize = waveCfg.minGroupSize ?? 2;
        this.maxGroupSize = waveCfg.maxGroupSize ?? 16;
        this.enemiesSpawned = 0;
        this.nextGroupSize = 1;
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

        this.unitSpawnInterval = 8.0;
        this.unitSpawnTimer = 0;

        this.maxBuildingLevel = stats.maxBuildingLevel;
        this.plots = BuildingSystem.createPlots(stats.unlockedPlots);
        this.king = KingController.create(stats);

        this.soldiers = [];
        this.enemies = [];
        this.arrows = [];
        this.coinsOnGround = [];
        this.slashes = [];
        this.particles = [];
        this.floatingTexts = [];
        this.telegraphs = [];
        this.fireTrails = [];
        this.scars = [];
    }

    getRunCrowns() {
        return Math.max(0, Math.round(this.crownScoreFromKills));
    }

    getBuildingCost(typeId, nextLevel = 1) {
        return BuildingSystem.getBuildingCost(typeId, nextLevel);
    }

    getHologramButtons(plot) {
        return BuildingSystem.getHologramButtons(this, plot);
    }

    surrender() {
        if (this.isOver) return;
        this._finishRun('surrender');
    }

    handlePointerClick(logicalX, logicalY) {
        if (this.isOver) return false;

        if (this.renderer && this.renderer.isSurrenderClicked(logicalX, logicalY)) {
            this.surrender();
            return true;
        }

        return BuildingSystem.handlePointerClick(this, logicalX, logicalY);
    }

    _damageEnemy(enemy, amount, isKingAttack = false) {
        EnemySystem.damageEnemy(this, enemy, amount, isKingAttack);
    }

    _enforceGodMode() {
        if (!this.godMode) return;
        if (this.king) {
            this.king.hp = this.king.maxHp;
            this.king.hitFlash = 0;
        }
        if (this.wall) {
            this.wall.hp = this.wall.maxHp;
            this.wall.hitFlash = 0;
            this.wall.gateFlash = 0;
        }
    }

    update(rawDt, input) {
        if (this.isOver) return;

        const dt = Math.min(rawDt, 0.1);
        this.audio.syncMuteState();

        const steps = Math.max(1, Math.min(8, Math.round(this.timeScale || 1)));
        for (let step = 0; step < steps; step++) {
            if (this.isOver) break;
            this._stepSimulation(dt, input);
        }
    }

    _stepSimulation(dt, input) {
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

        this._enforceGodMode();

        KingController.update(this, dt, input);
        BuildingSystem.update(this, dt);
        EnemySystem.updateSpawner(this, dt);
        SoldierSystem.update(this, dt);
        EnemySystem.updateEnemies(this, dt);
        resolveUnitCollisions(this);
        EnemySystem.updateArrows(this, dt);

        this._enforceGodMode();
        this._updateCoinsAndEffects(dt);
        this._checkEndConditions();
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
                coin.vz = Math.abs(coin.vz) > 45 ? -coin.vz * 0.45 : 0;
            }

            const dx = this.king.x - coin.x;
            const dy = this.king.y - coin.y;
            const dist = Math.hypot(dx, dy);

            if (dist > 0.001 && dist < this.king.magnetRadius) {
                const pull = 510 * dt;
                coin.x += (dx / dist) * pull;
                coin.y += (dy / dist) * pull;
            }

            if (dist < 26) {
                this.coins += coin.value;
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
        if (this.godMode) {
            this._enforceGodMode();
            return;
        }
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
            bossBonus = this.hasBoss ? 28 * this.level : 14 * this.level;
            this.audio.playVictory();
            cgSDK.happytime();
        } else if (this.bossRef) {
            const dmgRatio = Math.max(0, 1 - this.bossRef.hp / this.bossRef.maxHp);
            bossBonus = Math.round(dmgRatio * 22 * this.level);
        }

        const baseCrowns = this.getRunCrowns() + bossBonus;
        const totalCrownsEarned = isVictory
            ? Math.round(baseCrowns * 1.4)
            : Math.max(0, baseCrowns);

        this.meta.addCrowns(totalCrownsEarned);
        if (isVictory) {
            this.meta.recordVictory(this.level);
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