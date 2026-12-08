import { cgSDK } from '../sdk/crazygames.js';

const SAVE_KEY = 'bastion25d_meta_v1';

export const UPGRADE_DEFS = [
    // Branche 1 : Le Roi (pas de vitesse de déplacement ni de gold magnet)
    { id: 'kingDamage', branch: 'king', maxLevel: 20, baseCost: 12, costMult: 1.45 },
    { id: 'kingHp', branch: 'king', maxLevel: 20, baseCost: 10, costMult: 1.42 },
    // Branche 2 : La Muraille
    { id: 'wallHp', branch: 'wall', maxLevel: 20, baseCost: 10, costMult: 1.42 },
    { id: 'wallThorns', branch: 'wall', maxLevel: 12, baseCost: 16, costMult: 1.55 },
    // Branche 3 : Le Royaume
    { id: 'plotSlots', branch: 'kingdom', maxLevel: 14, baseCost: 25, costMult: 1.4 },
    { id: 'maxBuildingLvl', branch: 'kingdom', maxLevel: 8, baseCost: 22, costMult: 1.85 },
    { id: 'startingCoins', branch: 'kingdom', maxLevel: 15, baseCost: 12, costMult: 1.45 },
    // Branche 4 : Caserne (Fantassins)
    { id: 'barracksDamage', branch: 'barracks', maxLevel: 15, baseCost: 12, costMult: 1.42 },
    { id: 'barracksHp', branch: 'barracks', maxLevel: 15, baseCost: 12, costMult: 1.42 },
    // Branche 5 : Camp d'Archers (Archers)
    { id: 'archeryDamage', branch: 'archery', maxLevel: 15, baseCost: 14, costMult: 1.44 },
    { id: 'archeryRate', branch: 'archery', maxLevel: 12, baseCost: 16, costMult: 1.48 },
    // Branche 6 : Écurie (Cavalerie)
    { id: 'stableDamage', branch: 'stable', maxLevel: 15, baseCost: 15, costMult: 1.45 },
    { id: 'stableHp', branch: 'stable', maxLevel: 15, baseCost: 14, costMult: 1.44 },
    // Branche 7 : Bastion Lourd (Tanks)
    { id: 'citadelHp', branch: 'citadel', maxLevel: 15, baseCost: 15, costMult: 1.44 },
    { id: 'citadelDamage', branch: 'citadel', maxLevel: 15, baseCost: 16, costMult: 1.46 },
    // Branche 8 : Guilde des Maçons (Constructeurs)
    { id: 'masonRepair', branch: 'mason', maxLevel: 15, baseCost: 12, costMult: 1.42 },
    { id: 'masonSpeed', branch: 'mason', maxLevel: 12, baseCost: 14, costMult: 1.46 }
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
                wallHp: 0,
                wallThorns: 0,
                plotSlots: 0,
                maxBuildingLvl: 0,
                startingCoins: 0,
                barracksDamage: 0,
                barracksHp: 0,
                archeryDamage: 0,
                archeryRate: 0,
                stableDamage: 0,
                stableHp: 0,
                citadelHp: 0,
                citadelDamage: 0,
                masonRepair: 0,
                masonSpeed: 0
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
            // Roi (vitesse et aimant fixes)
            kingDamage: 35 + u.kingDamage * 8,
            kingMaxHp: 110 + u.kingHp * 30,
            kingVillageRegen: 6 + u.kingHp * 2,
            kingSpeed: 250,
            kingMagnetRadius: 130,
            // Muraille & Royaume
            wallMaxHp: 450 + u.wallHp * 140,
            wallThornsRatio: u.wallThorns * 0.15,
            unlockedPlots: Math.min(16, 2 + u.plotSlots),
            maxBuildingLevel: 2 + u.maxBuildingLvl,
            startingCoins: 25 + u.startingCoins * 15,
            // Fantassins (Barracks)
            swordsmanDamage: 16 + u.barracksDamage * 6,
            swordsmanHp: 80 + u.barracksHp * 25,
            // Archers (Archery)
            archerDamage: 14 + u.archeryDamage * 6,
            archerCooldown: Math.max(0.45, 1.15 * Math.pow(0.92, u.archeryRate)),
            archerHp: 50 + u.archeryRate * 14,
            // Cavalerie (Stable)
            cavalryDamage: 24 + u.stableDamage * 10,
            cavalryHp: 105 + u.stableHp * 32,
            cavalrySpeed: 265 + u.stableHp * 8,
            // Tank (Citadel)
            tankHp: 240 + u.citadelHp * 65,
            tankDamage: 20 + u.citadelDamage * 7,
            tankArmor: Math.min(0.65, 0.25 + u.citadelDamage * 0.025),
            // Constructeurs (Mason)
            builderRepair: 16 + u.masonRepair * 8,
            builderCooldown: Math.max(0.65, 1.6 * Math.pow(0.92, u.masonSpeed)),
            builderSpeed: 165 + u.masonSpeed * 12
        };
    }
}