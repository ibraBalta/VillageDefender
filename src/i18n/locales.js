const DICTIONARY = {
    en: {
        level: 'LVL',
        wall: 'WALL',
        king: 'KING',
        spawnBar: 'SPAWN',
        spawnUnitShort: 'UNIT',
        boss: 'BOSS',
        bossIncoming: 'BOSS INCOMING!',
        prepCountdownTitle: 'PREPARE YOUR DEFENSES',
        surrender: 'SURRENDER',
        controlsDesktop: 'Move: WASD / ZQSD / Arrows  •  Dash: Space  •  Build / Upgrade: Stand on pad + Click',
        controlsMobile: 'Drag left side to move  •  Tap right side to Dash  •  Tap pad options to Build / Upgrade',
        plotEmpty: 'BUILD',
        plotLocked: 'LOCKED',
        maxLvl: 'MAX',
        actionUpgrade: 'UPGRADE',
        actionDestroy: 'DESTROY',
        demolishedText: 'Refund',

        // Buildings
        bld_barracks: 'Swordsman',
        bld_archery: 'Archery Range',
        bld_stable: 'Cavalry Stable',
        bld_citadel: 'Heavy Bastion',
        bld_mason: 'Mason Guild',

        // End of run
        victoryTitle: 'LEVEL CLEARED!',
        defeatWallTitle: 'THE WALL HAS FALLEN',
        defeatKingTitle: 'THE KING HAS FALLEN',
        defeatSurrenderTitle: 'RETREAT CALLED',
        statKills: 'Monsters Slain',
        statBoss: 'Boss Bonus',
        statCrowns: 'Crowns Earned',
        retryLevel: 'RETRY LEVEL',
        nextLevel: 'START LEVEL',

        // Tabs
        tabSoldiers: 'SOLDIERS',
        tabRoyal: 'ROYAL',
        tabLevels: 'LEVELS',

        // Levels Menu
        tierLabel: 'TIER',
        levelCompleted: 'CLEARED',
        levelPlay: 'PLAY',
        levelLocked: 'LOCKED',
        levelEmpty: 'EMPTY',
        allLevelsCleared: 'ALL LEVELS CLEARED',

        // Upgrade branches
        branchBarracks: 'Swordsman',
        branchArchery: 'Archer',
        branchStable: 'Cavalry',
        branchCitadel: 'Tank (AoE)',
        branchMason: 'Builder',
        branchKing: 'The King',
        branchWall: 'The Wall',
        branchKingdom: 'The Kingdom',

        // Soldier upgrades
        upg_barracksPower_name: 'Blade & Mail',
        upg_barracksPower_desc: '+10 Damage & +45 HP',

        upg_archeryPower_name: 'Heavy Broadheads',
        upg_archeryPower_desc: '+12 Damage & +18 HP',
        upg_archeryRange_name: 'Longbow Sight',
        upg_archeryRange_desc: '+24 Attack Range',

        upg_stablePower_name: 'War Lance & Barding',
        upg_stablePower_desc: '+12 Damage & +45 HP',
        upg_stableSpeed_name: 'Swift Chargers',
        upg_stableSpeed_desc: '+18 Move Speed',

        upg_citadelPower_name: 'Colossus Might',
        upg_citadelPower_desc: '+6 AoE Damage & +115 HP',
        upg_citadelSize_name: 'Titan Growth',
        upg_citadelSize_desc: '+8% Unit Size & +10% AoE Radius',

        upg_masonEfficiency_name: 'Master Builders',
        upg_masonEfficiency_desc: '+9% Repair Speed & +10 Wall HP / strike',

        // Royal upgrades
        upg_kingDamage_name: 'Royal Blade',
        upg_kingDamage_desc: '+8 sword & dash damage',
        upg_kingHp_name: 'Royal Armor',
        upg_kingHp_desc: '+30 Max HP & +2 HP/s village regen',
        upg_wallHp_name: 'Stone Bastion',
        upg_wallHp_desc: '+140 Max Wall HP',
        upg_wallThorns_name: 'Wall Spikes',
        upg_wallThorns_desc: '+15% melee damage reflected',
        upg_plotSlots_name: 'Village Expansion',
        upg_plotSlots_desc: 'Unlock +1 building plot (up to 16)',
        upg_maxBuildingLvl_name: 'Master Architect',
        upg_maxBuildingLvl_desc: '+1 max unit spawn per building',
        upg_startingCoins_name: 'Royal Treasury',
        upg_startingCoins_desc: '+15 starting gold coins',

        boughtMax: 'MAXED'
    }
};

export class I18n {
    constructor() {
        this.lang = 'en';
    }

    setLocale(localeCode) {
        const code = String(localeCode || 'en').slice(0, 2).toLowerCase();
        this.lang = DICTIONARY[code] ? code : 'en';
    }

    t(key) {
        return DICTIONARY[this.lang]?.[key] || DICTIONARY.en[key] || key;
    }
}

export const i18n = new I18n();