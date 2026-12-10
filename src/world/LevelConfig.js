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
    const filteredPool = (tierConfig.enemyPool || []).filter(
        (entry) => level >= (entry.minLevel ?? 1)
    );
    const hasBossForLevel =
        tierConfig.boss && level >= (tierConfig.boss.minLevel ?? 1);

    return {
        level,
        tier: tierConfig.tier,
        themeId: tierConfig.themeId,
        isEmpty: false,
        wave: {
            prepDuration: tierConfig.wave.prepDuration,
            levelDuration: tierConfig.wave.levelDuration,
            totalWaveEnemies: tierConfig.wave.baseEnemies + level * tierConfig.wave.enemiesPerLevel,
            spawnExponent: tierConfig.wave.spawnExponent ?? 2.3,
            minGroupSize: tierConfig.wave.minGroupSize ?? 1,
            maxGroupSize: tierConfig.wave.maxGroupSize ?? 10,
            bossReinforceInterval: tierConfig.wave.bossReinforceInterval ?? 2.8,
            bossReinforceMinInterval: tierConfig.wave.bossReinforceMinInterval ?? 1.35
        },
        enemyScale,
        enemyPool: filteredPool,
        boss: hasBossForLevel ? tierConfig.boss : null
    };
}