export const TIER_1 = {
    tier: 1,
    minLevel: 1,
    maxLevel: 5,
    isEmpty: false,
    themeId: 'goblin_horde',
    label: '1 - 5',
    wave: {
        prepDuration: 10.0,
        levelDuration: 60.0,
        baseEnemies: 100,
        enemiesPerLevel: 100,
        bossReinforceInterval: 2.6
    },
    scaling: {
        base: 1.35,
        perLevel: 0.45
    },
    enemyPool: [
        {
            type: 'saboteur',
            minProgress: 0.25,
            maxRoll: 0.22,
            radius: 16,
            height: 36,
            baseSpeed: 155,
            speedPerLevel: 4,
            maxBonusSpeed: 45,
            baseHp: 32,
            baseDamage: 48,
            attackCooldown: 1.0,
            coinDrop: 4,
            crownValue: 2
        },
        {
            type: 'brute',
            minProgress: 0.10,
            maxRoll: 0.45,
            radius: 24,
            height: 54,
            baseSpeed: 60,
            speedPerLevel: 2.5,
            maxBonusSpeed: 22,
            baseHp: 130,
            baseDamage: 26,
            attackCooldown: 1.15,
            coinDrop: 6,
            crownValue: 3
        },
        {
            type: 'skeleton_archer',
            minProgress: 0.05,
            maxRoll: 0.70,
            radius: 16,
            height: 44,
            baseSpeed: 80,
            speedPerLevel: 3,
            maxBonusSpeed: 28,
            baseHp: 35,
            baseDamage: 14,
            attackRange: 245,
            attackCooldown: 1.45,
            initialAttackTimer: 0.3,
            coinDrop: 3,
            crownValue: 2
        },
        {
            type: 'goblin',
            minProgress: 0.0,
            maxRoll: 1.0,
            radius: 16,
            height: 36,
            baseSpeed: 102,
            speedPerLevel: 3.5,
            maxBonusSpeed: 38,
            baseHp: 42,
            baseDamage: 12,
            attackCooldown: 0.85,
            coinDrop: 2,
            crownValue: 1
        }
    ],
    boss: {
        type: 'boss',
        radius: 42,
        height: 112,
        speed: 52,
        baseScale: 1.4,
        scalePerLevel: 0.55,
        baseHp: 780,
        baseDamage: 34,
        attackCooldown: 1.2,
        slamTimer: 2.8,
        slamCooldown: 3.8,
        slamRadius: 105,
        slamDamageMult: 1.4,
        coinDrop: 25
    }
};