import { cgSDK } from '../sdk/crazygames.js';
import { TOTAL_DISPLAYED_LEVELS, getLevelConfig } from './LevelConfig.js';

const SAVE_KEY = 'bastion25d_meta_v2';

export const UPGRADE_DEFS = [
    // Onglet Soldats : Épéiste
    { id: 'barracksPower', branch: 'barracks', maxLevel: 15, baseCost: 12, costMult: 1.44 },

    // Onglet Soldats : Archer
    { id: 'archeryPower', branch: 'archery', maxLevel: 15, baseCost: 14, costMult: 1.44 },
    { id: 'archeryRange', branch: 'archery', maxLevel: 12, baseCost: 15, costMult: 1.48 },

    // Onglet Soldats : Cavalier
    { id: 'stablePower', branch: 'stable', maxLevel: 15, baseCost: 15, costMult: 1.45 },
    { id: 'stableSpeed', branch: 'stable', maxLevel: 12, baseCost: 15, costMult: 1.48 },

    // Onglet Soldats : Tank
    { id: 'citadelPower', branch: 'citadel', maxLevel: 15, baseCost: 15, costMult: 1.45 },
    { id: 'citadelSize', branch: 'citadel', maxLevel: 10, baseCost: 18, costMult: 1.52 },

    // Onglet Soldats : Ouvrier
    { id: 'masonEfficiency', branch: 'mason', maxLevel: 15, baseCost: 13, costMult: 1.44 },

    // Onglet Royale : Le Roi
    { id: 'kingDamage', branch: 'king', maxLevel: 20, baseCost: 12, costMult: 1.45 },
    { id: 'kingHp', branch: 'king', maxLevel: 20, baseCost: 10, costMult: 1.42 },

    // Onglet Royale : La Muraille
    { id: 'wallHp', branch: 'wall', maxLevel: 20, baseCost: 10, costMult: 1.42 },
    { id: 'wallThorns', branch: 'wall', maxLevel: 12, baseCost: 16, costMult: 1.55 },

    // Onglet Royale : Le Royaume
    { id: 'plotSlots', branch: 'kingdom', maxLevel: 14, baseCost: 25, costMult: 1.4 },
    { id: 'maxBuildingLvl', branch: 'kingdom', maxLevel: 8, baseCost: 22, costMult: 1.85 },
    { id: 'startingCoins', branch: 'kingdom', maxLevel: 15, baseCost: 12, costMult: 1.45 }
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
        const tankScale = 1 + u.citadelSize * 0.08;

        return {
            kingDamage: 35 + u.kingDamage * 8,
            kingMaxHp: 110 + u.kingHp * 30,
            kingVillageRegen: 6 + u.kingHp * 2,
            kingSpeed: 250,
            kingMagnetRadius: 130,

            wallMaxHp: 450 + u.wallHp * 140,
            wallThornsRatio: u.wallThorns * 0.15,
            unlockedPlots: Math.min(16, 2 + u.plotSlots),
            maxBuildingLevel: 2 + u.maxBuildingLvl,
            startingCoins: 25 + u.startingCoins * 15,

            swordsmanDamage: 18 + u.barracksPower * 10,
            swordsmanHp: 90 + u.barracksPower * 45,

            archerDamage: 15 + u.archeryPower * 12,
            archerHp: 55 + u.archeryPower * 18,
            archerCooldown: 1.05,
            archerRange: 300 + u.archeryRange * 24,

            cavalryDamage: 26 + u.stablePower * 12,
            cavalryHp: 115 + u.stablePower * 45,
            cavalrySpeed: 260 + u.stableSpeed * 18,

            tankHp: 340 + u.citadelPower * 115,
            tankDamage: 22 + u.citadelPower * 6,
            tankScale,
            tankCleaveRadius: Math.round(68 * (1 + u.citadelSize * 0.1)),
            tankRadius: Math.round(16 * (1 + u.citadelSize * 0.06)),

            builderRepair: 18 + u.masonEfficiency * 10,
            builderCooldown: Math.max(0.45, 1.55 * Math.pow(0.91, u.masonEfficiency)),
            builderSpeed: 175 + u.masonEfficiency * 8
        };
    }
}