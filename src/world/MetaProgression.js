import { cgSDK } from '../sdk/crazygames.js';
import { TOTAL_DISPLAYED_LEVELS, getLevelConfig } from './LevelConfig.js';

const SAVE_KEY = 'bastion25d_meta_v2';

// Niveau à terminer pour débloquer chaque branche (0 = disponible dès le départ)
export const BRANCH_UNLOCK_LEVELS = {
    barracks: 0,
    archery: 1,
    citadel: 2,
    powder: 3,
    stable: 5,   // Tier 2 niv. 6 (miroir dark_lancer)
    grave: 6,    // Tier 2 niv. 7 (miroir necromancer)
    foundry: 7,  // Tier 2 niv. 8 (miroir pyromancer)
    forge: 8,    // Tier 2 niv. 9 (miroir obsidian_golem)
    king: 0,
    wall: 0,
    kingdom: 0
};

export const UPGRADE_DEFS = [
    // Onglet Soldats : Épéiste
    { id: 'barracksPower', branch: 'barracks', maxLevel: 25, baseCost: 11, costMult: 1.21 },

    // Onglet Soldats : Archer (débloqué après level 1)
    { id: 'archeryPower', branch: 'archery', maxLevel: 25, baseCost: 12, costMult: 1.21 },
    { id: 'archeryRange', branch: 'archery', maxLevel: 15, baseCost: 14, costMult: 1.24 },

    // Onglet Soldats : Tank (débloqué après level 2)
    { id: 'citadelPower', branch: 'citadel', maxLevel: 25, baseCost: 14, costMult: 1.22 },
    { id: 'citadelSize', branch: 'citadel', maxLevel: 12, baseCost: 16, costMult: 1.26 },

    // Onglet Soldats : Kamikaze (débloqué après level 3, miroir du saboteur)
    { id: 'powderPower', branch: 'powder', maxLevel: 25, baseCost: 13, costMult: 1.22 },
    { id: 'powderRadius', branch: 'powder', maxLevel: 15, baseCost: 14, costMult: 1.24 },

    // Onglet Soldats : Cavalier (Tier 2 / débloqué après level 5)
    { id: 'stablePower', branch: 'stable', maxLevel: 25, baseCost: 13, costMult: 1.22 },
    { id: 'stableSpeed', branch: 'stable', maxLevel: 15, baseCost: 14, costMult: 1.24 },

    // Onglet Soldats : Invocateur (Tier 2 / débloqué après level 6)
    { id: 'gravePower', branch: 'grave', maxLevel: 25, baseCost: 15, costMult: 1.22 },
    { id: 'graveCooldown', branch: 'grave', maxLevel: 15, baseCost: 16, costMult: 1.25 },

    // Onglet Soldats : Mortier / Pyromancien (Tier 2 / débloqué après level 7)
    { id: 'foundryPower', branch: 'foundry', maxLevel: 25, baseCost: 16, costMult: 1.22 },
    { id: 'foundryRadius', branch: 'foundry', maxLevel: 15, baseCost: 16, costMult: 1.25 },

    // Onglet Soldats : Golem Diviseur (Tier 2 / débloqué après level 8)
    { id: 'forgePower', branch: 'forge', maxLevel: 25, baseCost: 18, costMult: 1.23 },
    { id: 'forgeMini', branch: 'forge', maxLevel: 15, baseCost: 18, costMult: 1.26 },

    // Onglet Royale : Le Roi
    { id: 'kingDamage', branch: 'king', maxLevel: 25, baseCost: 10, costMult: 1.20 },
    { id: 'kingHp', branch: 'king', maxLevel: 25, baseCost: 10, costMult: 1.20 },

    // Onglet Royale : La Muraille
    { id: 'wallHp', branch: 'wall', maxLevel: 25, baseCost: 10, costMult: 1.20 },
    { id: 'wallThorns', branch: 'wall', maxLevel: 15, baseCost: 14, costMult: 1.25 },

    // Onglet Royale : Le Royaume (4 emplacements de base + 12 améliorations = 16 max)
    { id: 'plotSlots', branch: 'kingdom', maxLevel: 12, baseCost: 22, costMult: 1.24 },
    { id: 'maxBuildingLvl', branch: 'kingdom', maxLevel: 7, baseCost: 24, costMult: 1.32 },
    { id: 'startingCoins', branch: 'kingdom', maxLevel: 20, baseCost: 11, costMult: 1.21 }
];

export class MetaProgression {
    constructor() {
        this.data = this._load();
    }

    _defaultData() {
        return {
            crowns: 0,
            currentLevel: 1,
            highestLevel: 1,
            completedLevels: [],
            monsterKills: {},
            upgrades: {
                barracksPower: 0,
                archeryPower: 0,
                archeryRange: 0,
                stablePower: 0,
                stableSpeed: 0,
                citadelPower: 0,
                citadelSize: 0,
                powderPower: 0,
                powderRadius: 0,
                gravePower: 0,
                graveCooldown: 0,
                foundryPower: 0,
                foundryRadius: 0,
                forgePower: 0,
                forgeMini: 0,
                kingDamage: 0,
                kingHp: 0,
                wallHp: 0,
                wallThorns: 0,
                plotSlots: 0,
                maxBuildingLvl: 0,
                startingCoins: 0
            }
        };
    }

    _load() {
        const saved = cgSDK.loadData(SAVE_KEY, null);
        const base = this._defaultData();
        if (!saved) return base;

        const highestLevel = Math.max(1, Number(saved.highestLevel) || 1);
        let completedLevels = Array.isArray(saved.completedLevels)
            ? [...new Set(saved.completedLevels.map(Number).filter((n) => n >= 1))]
            : [];

        if (!Array.isArray(saved.completedLevels) && highestLevel > 1) {
            for (let l = 1; l < highestLevel; l++) {
                if (!getLevelConfig(l).isEmpty) {
                    completedLevels.push(l);
                }
            }
        }

        completedLevels.sort((a, b) => a - b);

        const data = {
            crowns: Number(saved.crowns) || 0,
            currentLevel: Math.max(1, Number(saved.currentLevel) || 1),
            highestLevel,
            completedLevels,
            monsterKills: saved.monsterKills && typeof saved.monsterKills === 'object'
                ? { ...saved.monsterKills }
                : {},
            upgrades: { ...base.upgrades, ...(saved.upgrades || {}) }
        };

        if (
            data.completedLevels.includes(data.currentLevel) ||
            getLevelConfig(data.currentLevel).isEmpty
        ) {
            const nextPlayable = this._findNextPlayableLevel(data.completedLevels);
            if (nextPlayable !== null) {
                data.currentLevel = nextPlayable;
            }
        }

        return data;
    }

    _findNextPlayableLevel(completedList = this.data.completedLevels) {
        for (let lvl = 1; lvl <= TOTAL_DISPLAYED_LEVELS; lvl++) {
            const cfg = getLevelConfig(lvl);
            if (!cfg.isEmpty && !completedList.includes(lvl)) {
                return lvl;
            }
        }
        return null;
    }

    save() {
        cgSDK.saveData(SAVE_KEY, this.data);
    }

    isLevelCompleted(level) {
        return this.data.completedLevels.includes(level);
    }

    getHighestUnlockedLevel() {
        const maxCompleted =
            this.data.completedLevels.length > 0 ? Math.max(...this.data.completedLevels) : 0;
        return Math.max(1, this.data.highestLevel, maxCompleted + 1);
    }

    getBranchRequiredLevel(branchId) {
        return BRANCH_UNLOCK_LEVELS[branchId] ?? 0;
    }

    isBranchUnlocked(branchId) {
        const reqLevel = this.getBranchRequiredLevel(branchId);
        if (reqLevel <= 0) return true;
        return (
            this.isLevelCompleted(reqLevel) ||
            this.getHighestUnlockedLevel() > reqLevel
        );
    }

    isBuildingUnlocked(buildingId) {
        return this.isBranchUnlocked(buildingId);
    }

    isUpgradeUnlocked(upgradeId) {
        const def = UPGRADE_DEFS.find((u) => u.id === upgradeId);
        if (!def) return false;
        return this.isBranchUnlocked(def.branch);
    }

    isLevelPlayable(level) {
        const cfg = getLevelConfig(level);
        if (cfg.isEmpty) return false;
        if (this.isLevelCompleted(level)) return false;
        return level <= this.getHighestUnlockedLevel();
    }

    hasAnyPlayableLevel() {
        return this._findNextPlayableLevel() !== null;
    }

    selectLevel(level) {
        if (!this.isLevelPlayable(level)) return false;
        this.data.currentLevel = level;
        this.save();
        return true;
    }

    getUpgradeLevel(id) {
        return this.data.upgrades[id] || 0;
    }

    getUpgradeCost(id) {
        const def = UPGRADE_DEFS.find((u) => u.id === id);
        if (!def) return Infinity;
        const lvl = this.getUpgradeLevel(id);
        if (lvl >= def.maxLevel) return Infinity;
        return Math.round(def.baseCost * Math.pow(def.costMult, lvl));
    }

    canBuy(id) {
        if (!this.isUpgradeUnlocked(id)) return false;
        const def = UPGRADE_DEFS.find((u) => u.id === id);
        if (!def) return false;
        const lvl = this.getUpgradeLevel(id);
        if (lvl >= def.maxLevel) return false;
        return this.data.crowns >= this.getUpgradeCost(id);
    }

    buyUpgrade(id) {
        if (!this.canBuy(id)) return false;
        const cost = this.getUpgradeCost(id);
        this.data.crowns -= cost;
        this.data.upgrades[id] = this.getUpgradeLevel(id) + 1;
        this.save();
        return true;
    }

    addCrowns(amount) {
        this.data.crowns += Math.max(0, Math.round(amount));
        this.save();
    }

    recordMonsterKill(monsterType, amount = 1) {
        if (!monsterType) return;
        if (!this.data.monsterKills || typeof this.data.monsterKills !== 'object') {
            this.data.monsterKills = {};
        }
        this.data.monsterKills[monsterType] = (this.data.monsterKills[monsterType] || 0) + amount;
    }

    getMonsterKills(monsterType) {
        return Number(this.data.monsterKills?.[monsterType]) || 0;
    }

    getTotalMonsterKills() {
        if (!this.data.monsterKills) return 0;
        return Object.values(this.data.monsterKills).reduce(
            (sum, v) => sum + (Number(v) || 0),
            0
        );
    }

    recordVictory(levelPlayed = this.data.currentLevel) {
        if (!this.data.completedLevels.includes(levelPlayed)) {
            this.data.completedLevels.push(levelPlayed);
            this.data.completedLevels.sort((a, b) => a - b);
        }

        const nextUnlocked = levelPlayed + 1;
        if (nextUnlocked > this.data.highestLevel) {
            this.data.highestLevel = nextUnlocked;
        }

        const nextPlayable = this._findNextPlayableLevel();
        if (nextPlayable !== null) {
            this.data.currentLevel = nextPlayable;
        }

        this.save();
    }

    getComputedStats() {
        const u = this.data.upgrades;
        const tankScale = 1 + u.citadelSize * 0.06;

        return {
            // Le Roi (portée mêlée serrée pour empêcher le kite back)
            kingDamage: Math.round((26 + u.kingDamage * 6) * Math.pow(1.045, u.kingDamage)),
            kingMaxHp: Math.round((130 + u.kingHp * 26) * Math.pow(1.045, u.kingHp)),
            kingVillageRegen: Math.round((10 + u.kingHp * 2.5) * Math.pow(1.04, u.kingHp)),
            kingSpeed: 185,
            kingAttackRange: 58,
            kingAttackCooldown: 0.46,
            kingMagnetRadius: 135,

            // La Muraille & Le Royaume
            wallMaxHp: Math.round((520 + u.wallHp * 110) * Math.pow(1.045, u.wallHp)),
            wallThornsRatio: Number((u.wallThorns * 0.12).toFixed(2)),
            unlockedPlots: Math.min(16, 4 + u.plotSlots),
            maxBuildingLevel: 3 + u.maxBuildingLvl,
            startingCoins: 60 + u.startingCoins * 15,

            // Épéiste (vitesse alignée sur Gobelin : 72)
            swordsmanDamage: Math.round((16 + u.barracksPower * 5) * Math.pow(1.045, u.barracksPower)),
            swordsmanHp: Math.round((95 + u.barracksPower * 28) * Math.pow(1.045, u.barracksPower)),
            swordsmanSpeed: 72,
            swordsmanCooldown: 0.72,

            // Archer (vitesse alignée sur Archer Squelette : 24)
            archerDamage: Math.round((13 + u.archeryPower * 4.5) * Math.pow(1.045, u.archeryPower)),
            archerHp: Math.round((60 + u.archeryPower * 16) * Math.pow(1.04, u.archeryPower)),
            archerSpeed: 24,
            archerCooldown: 1.80,
            archerRange: 300 + u.archeryRange * 20,

            // Kamikaze (miroir du Saboteur ennemi : 110 vitesse, explosion de zone)
            kamikazeDamage: Math.round((46 + u.powderPower * 12) * Math.pow(1.045, u.powderPower)),
            kamikazeHp: Math.round((42 + u.powderPower * 12) * Math.pow(1.04, u.powderPower)),
            kamikazeSpeed: 110,
            kamikazeRadius: 75 + u.powderRadius * 4,

            // Cavalier (réservé Tier 2 : attaque par dash avec dégâts sur la traînée)
            cavalryDamage: Math.round((28 + u.stablePower * 7.5) * Math.pow(1.045, u.stablePower)),
            cavalryHp: Math.round((130 + u.stablePower * 34) * Math.pow(1.045, u.stablePower)),
            cavalrySpeed: 115 + u.stableSpeed * 2,
            cavalryCooldown: 1.35,

            // Tank (vitesse alignée sur Brute : 44)
            tankHp: Math.round((340 + u.citadelPower * 85) * Math.pow(1.045, u.citadelPower)),
            tankDamage: Math.round((18 + u.citadelPower * 4.5) * Math.pow(1.045, u.citadelPower)),
            tankSpeed: 44,
            tankCooldown: 1.1,
            tankScale,
            tankCleaveRadius: Math.round(68 * (1 + u.citadelSize * 0.08)),
            tankRadius: Math.round(16 * (1 + u.citadelSize * 0.05)),

            // Invocateur (miroir du Necromancer : tir + invocations, avance continue)
            summonerHp: Math.round((115 + u.gravePower * 28) * Math.pow(1.04, u.gravePower)),
            summonerDamage: Math.round((18 + u.gravePower * 5) * Math.pow(1.045, u.gravePower)),
            summonerSpeed: 26,
            summonerRange: 270,
            summonerCooldown: 1.85,
            summonerSummonCooldown: Math.max(2.6, 5.2 * Math.pow(0.95, u.graveCooldown)),
            minionHp: Math.round((48 + u.gravePower * 14) * Math.pow(1.04, u.gravePower)),
            minionDamage: Math.round((12 + u.gravePower * 3.5) * Math.pow(1.045, u.gravePower)),

            // Mortier / Pyromancien (miroir du Pyromancer : AoE télégraphié, avance continue)
            mortarHp: Math.round((105 + u.foundryPower * 26) * Math.pow(1.04, u.foundryPower)),
            mortarDamage: Math.round((36 + u.foundryPower * 10) * Math.pow(1.045, u.foundryPower)),
            mortarSpeed: 24,
            mortarRange: 290,
            mortarCooldown: 2.5,
            mortarRadius: 58 + u.foundryRadius * 4,

            // Golem Diviseur (miroir de l'Obsidian Golem : se scinde en 2 mini-golems)
            golemHp: Math.round((480 + u.forgePower * 115) * Math.pow(1.045, u.forgePower)),
            golemDamage: Math.round((34 + u.forgePower * 8) * Math.pow(1.045, u.forgePower)),
            golemSpeed: 40,
            golemCooldown: 1.25,
            golemMiniMult: Number((0.45 + u.forgeMini * 0.03).toFixed(2))
        };
    }
}