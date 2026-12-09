export const TIER_1 = {
    tier: 1,
    minLevel: 1,
    maxLevel: 5,
    isEmpty: false,
    themeId: 'goblin_horde',
    label: '1 - 5',
    wave: {
        prepDuration: 8.0,
        levelDuration: 60.0,
        baseEnemies: 100,
        enemiesPerLevel: 100,
        bossReinforceInterval: 2.6
    },
    scaling: {
        base: 1.0,
        perLevel: 0.32
    },
    enemyPool: [
        {
            type: 'saboteur',
            minProgress: 0.35,
            maxRoll: 0.08,
            radius: 16,
            height: 36,
            baseSpeed: 110,
            speedPerLevel: 2.5,
            maxBonusSpeed: 30,
            baseHp: 34,
            baseDamage: 42,
            attackCooldown: 1.0,
            coinDrop: 3,
            crownValue: 0.6
        },
        {
            type: 'brute',
            minProgress: 0.18,
            maxRoll: 0.20,
            radius: 24,
            height: 54,
            baseSpeed: 44,
            speedPerLevel: 1.6,
            maxBonusSpeed: 15,
            baseHp: 145,
            baseDamage: 24,
            attackCooldown: 1.2,
            coinDrop: 4,
            crownValue: 0.9
        },
        {
            type: 'skeleton_archer',
            minProgress: 0.08,
            maxRoll: 0.36,
            radius: 16,
            height: 44,
            baseSpeed: 58,
            speedPerLevel: 1.8,
            maxBonusSpeed: 18,
            baseHp: 38,
            baseDamage: 8,
            attackRange: 245,
            attackCooldown: 1.80,
            initialAttackTimer: 0.45,
            coinDrop: 2,
            crownValue: 0.6
        },
        {
            type: 'goblin',
            minProgress: 0.0,
            maxRoll: 1.0,
            radius: 16,
            height: 36,
            baseSpeed: 72,
            speedPerLevel: 2.2,
            maxBonusSpeed: 24,
            baseHp: 46,
            baseDamage: 11,
            attackCooldown: 0.95,
            coinDrop: 2,
            crownValue: 0.35
        }
    ],
    boss: {
        type: 'boss',
        radius: 42,
        height: 112,
        speed: 38,
        baseScale: 1.0,
        scalePerLevel: 0.42,
        baseHp: 1100,
        baseDamage: 28,
        attackCooldown: 1.25,
        slamTimer: 2.8,
        slamCooldown: 3.8,
        slamRadius: 105,
        slamDamageMult: 1.4,
        coinDrop: 30
    }
};