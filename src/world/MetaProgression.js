import { cgSDK } from '../sdk/crazygames.js';

const SAVE_KEY = 'bastion25d_meta_v1';

export const UPGRADE_DEFS = [
    // Branche 1 : Le Roi
    { id: 'kingDamage', branch: 'king', maxLevel: 20, baseCost: 12, costMult: 1.45 },
    { id: 'kingHp', branch: 'king', maxLevel: 20, baseCost: 10, costMult: 1.42 },
    { id: 'kingSpeed', branch: 'king', maxLevel: 15, baseCost: 14, costMult: 1.48 },
    // Branche 2 : La Muraille
    { id: 'wallHp', branch: 'wall', maxLevel: 20, baseCost: 10, costMult: 1.42 },
    { id: 'wallThorns', branch: 'wall', maxLevel: 12, baseCost: 16, costMult: 1.55 },
    // Branche 3 : Le Royaume (2 emplacements de base + 18 niveaux = 20 emplacements max)
    { id: 'plotSlots', branch: 'kingdom', maxLevel: 18, baseCost: 25, costMult: 1.32 },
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
            upgrades: {
                kingDamage: 0,
                kingHp: 0,
                kingSpeed: 0,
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
        return {
            crowns: Number(saved.crowns) || 0,
            currentLevel: Math.max(1, Number(saved.currentLevel) || 1),
            highestLevel: Math.max(1, Number(saved.highestLevel) || 1),
            upgrades: { ...base.upgrades, ...(saved.upgrades || {}) }
        };
    }

    save() {
        cgSDK.saveData(SAVE_KEY, this.data);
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

    recordVictory() {
        this.data.currentLevel += 1;
        if (this.data.currentLevel > this.data.highestLevel) {
            this.data.highestLevel = this.data.currentLevel;
        }
        this.save();
    }

    getComputedStats() {
        const u = this.data.upgrades;
        return {
            kingDamage: 35 + u.kingDamage * 8,
            kingMaxHp: 110 + u.kingHp * 30,
            kingVillageRegen: 6 + u.kingHp * 2,
            kingSpeed: 250 + u.kingSpeed * 12,
            kingMagnetRadius: 130 + u.kingSpeed * 15,
            wallMaxHp: 450 + u.wallHp * 140,
            wallThornsRatio: u.wallThorns * 0.15,
            unlockedPlots: Math.min(20, 2 + u.plotSlots), // 2 à 20 emplacements
            maxBuildingLevel: 2 + u.maxBuildingLvl, // Nv.2 à Nv.10
            startingCoins: 25 + u.startingCoins * 15 // 25 pièces dès le début pour poser 1 bâtiment
        };
    }
}