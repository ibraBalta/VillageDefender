import { TIER_1 } from './levels/tier1.js';
import { TIER_2 } from './levels/tier2.js';
import { TIER_3 } from './levels/tier3.js';
import { TIER_4 } from './levels/tier4.js';

export const TOTAL_DISPLAYED_LEVELS = 20;
export const LEVELS_PER_ROW = 5;

export const LEVEL_TIERS = [TIER_1, TIER_2, TIER_3, TIER_4];

export function getTierForLevel(level) {
    return (
        LEVEL_TIERS.find((t) => level >= t.minLevel && level <= t.maxLevel) ||
        LEVEL_TIERS[LEVEL_TIERS.length - 1]
    );
}

export function getLevelConfig(level) {
    const tierConfig = getTierForLevel(level);
    if (tierConfig.isEmpty) {
        return {
            level,
            tier: tierConfig.tier,
            themeId: tierConfig.themeId,
            isEmpty: true,
            wave: null,
            enemyScale: 1,
            enemyPool: [],
            boss: null
        };
    }

    const offset = Math.max(0, level - 1);
    const enemyScale = tierConfig.scaling.base + offset * tierConfig.scaling.perLevel;

    return {
        level,
        tier: tierConfig.tier,
        themeId: tierConfig.themeId,
        isEmpty: false,
        wave: {
            prepDuration: tierConfig.wave.prepDuration,
            levelDuration: tierConfig.wave.levelDuration,
            totalWaveEnemies: tierConfig.wave.baseEnemies + level * tierConfig.wave.enemiesPerLevel,
            bossReinforceInterval: tierConfig.wave.bossReinforceInterval
        },
        enemyScale,
        enemyPool: tierConfig.enemyPool,
        boss: tierConfig.boss
    };
}