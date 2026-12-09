import { cgSDK } from '../sdk/crazygames.js';
import { TOTAL_DISPLAYED_LEVELS, getLevelConfig } from './LevelConfig.js';

const SAVE_KEY = 'bastion25d_meta_v2';

export const UPGRADE_DEFS = [
    // Onglet Soldats : Épéiste
    { id: 'barracksPower', branch: 'barracks', maxLevel: 25, baseCost: 11, costMult: 1.21 },

    // Onglet Soldats : Archer
    { id: 'archeryPower', branch: 'archery', maxLevel: 25, baseCost: 12, costMult: 1.21 },
    { id: 'archeryRange', branch: 'archery', maxLevel: 15, baseCost: 14, costMult: 1.24 },

    // Onglet Soldats : Cavalier
    { id: 'stablePower', branch: 'stable', maxLevel: 25, baseCost: 13, costMult: 1.22 },
    { id: 'stableSpeed', branch: 'stable', maxLevel: 15, baseCost: 14, costMult: 1.24 },

    // Onglet Soldats : Tank
    { id: 'citadelPower', branch: 'citadel', maxLevel: 25, baseCost: 14, costMult: 1.22 },
    { id: 'citadelSize', branch: 'citadel', maxLevel: 12, baseCost: 16, costMult: 1.26 },

    // Onglet Soldats : Ouvrier
    { id: 'masonEfficiency', branch: 'mason', maxLevel: 25, baseCost: 11, costMult: 1.21 },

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
            upgrades: {
                barracksPower: 0,
                archeryPower: 0,
                archeryRange: 0,
                stablePower: 0,
                stableSpeed: 0,
                citadelPower: 0,
                citadelSize: 0,
                masonEfficiency: 0,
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
            // Le Roi
            kingDamage: Math.round((26 + u.kingDamage * 6) * Math.pow(1.045, u.kingDamage)),
            kingMaxHp: Math.round((130 + u.kingHp * 26) * Math.pow(1.045, u.kingHp)),
            kingVillageRegen: Math.round((10 + u.kingHp * 2.5) * Math.pow(1.04, u.kingHp)),
            kingSpeed: 185,
            kingAttackRange: 86,
            kingAttackCooldown: 0.46,
            kingMagnetRadius: 135,

            // La Muraille & Le Royaume (4 emplacements et 60 gold de départ)
            wallMaxHp: Math.round((520 + u.wallHp * 110) * Math.pow(1.045, u.wallHp)),
            wallThornsRatio: Number((u.wallThorns * 0.12).toFixed(2)),
            unlockedPlots: Math.min(16, 4 + u.plotSlots),
            maxBuildingLevel: 3 + u.maxBuildingLvl,
            startingCoins: 60 + u.startingCoins * 15,

            // Épéiste (frontline polyvalente)
            swordsmanDamage: Math.round((16 + u.barracksPower * 5) * Math.pow(1.045, u.barracksPower)),
            swordsmanHp: Math.round((95 + u.barracksPower * 28) * Math.pow(1.045, u.barracksPower)),
            swordsmanCooldown: 0.72,

            // Archer (temps de tir fixé à 1.80s)
            archerDamage: Math.round((13 + u.archeryPower * 4.5) * Math.pow(1.045, u.archeryPower)),
            archerHp: Math.round((60 + u.archeryPower * 16) * Math.pow(1.04, u.archeryPower)),
            archerCooldown: 1.80,
            archerRange: 300 + u.archeryRange * 20,

            // Cavalier (interception rapide + charge)
            cavalryDamage: Math.round((22 + u.stablePower * 6.5) * Math.pow(1.045, u.stablePower)),
            cavalryHp: Math.round((125 + u.stablePower * 34) * Math.pow(1.045, u.stablePower)),
            cavalrySpeed: 190 + u.stableSpeed * 11,
            cavalryCooldown: 0.82,

            // Tank (contrôle de foule & encaissement)
            tankHp: Math.round((340 + u.citadelPower * 85) * Math.pow(1.045, u.citadelPower)),
            tankDamage: Math.round((18 + u.citadelPower * 4.5) * Math.pow(1.045, u.citadelPower)),
            tankCooldown: 1.1,
            tankScale,
            tankCleaveRadius: Math.round(68 * (1 + u.citadelSize * 0.08)),
            tankRadius: Math.round(16 * (1 + u.citadelSize * 0.05)),

            // Ouvrier (réparation de la muraille)
            builderRepair: Math.round((16 + u.masonEfficiency * 6) * Math.pow(1.045, u.masonEfficiency)),
            builderCooldown: Math.max(0.55, 1.55 * Math.pow(0.94, u.masonEfficiency)),
            builderSpeed: 135 + u.masonEfficiency * 5
        };
    }
}