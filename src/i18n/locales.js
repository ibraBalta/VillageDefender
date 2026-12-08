const DICTIONARY = {
    en: {
        level: 'LEVEL',
        wall: 'WALL',
        king: 'KING',
        spawnBar: 'SPAWN',
        spawnUnitShort: 'UNIT',
        boss: 'BOSS',
        bossIncoming: 'BOSS INCOMING!',
        dashReady: 'DASH [SPACE]',
        dashCooldown: 'DASH',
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
        statKills: 'Monsters Slain',
        statBoss: 'Boss Bonus',
        statCrowns: 'Crowns Earned',
        retryLevel: 'RETRY LEVEL',
        nextLevel: 'START LEVEL',
        // Upgrade branches
        branchKing: 'The King',
        branchWall: 'The Wall',
        branchKingdom: 'The Kingdom',
        branchBarracks: 'Barracks',
        branchArchery: 'Archery',
        branchStable: 'Cavalry',
        branchCitadel: 'Bastion (Tank)',
        branchMason: 'Mason Guild',
        // Permanent upgrades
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
        upg_barracksDamage_name: 'Forged Swords',
        upg_barracksDamage_desc: '+6 Swordsman damage',
        upg_barracksHp_name: 'Infantry Mail',
        upg_barracksHp_desc: '+25 Swordsman HP',
        upg_archeryDamage_name: 'Bodkin Arrows',
        upg_archeryDamage_desc: '+6 Archer ranged damage',
        upg_archeryRate_name: 'Quick Draw',
        upg_archeryRate_desc: '+8% Archer attack speed & +14 HP',
        upg_stableDamage_name: 'Heavy Lances',
        upg_stableDamage_desc: '+10 Cavalry damage (2x on Charge)',
        upg_stableHp_name: 'Warhorse Barding',
        upg_stableHp_desc: '+32 Cavalry HP & +8 speed',
        upg_citadelHp_name: 'Titan Plate',
        upg_citadelHp_desc: '+65 Tank HP',
        upg_citadelDamage_name: 'Siege Hammers',
        upg_citadelDamage_desc: '+7 Tank cleave damage & +2.5% armor',
        upg_masonRepair_name: 'Master Masonry',
        upg_masonRepair_desc: '+8 Wall HP repaired per strike',
        upg_masonSpeed_name: 'Swift Builders',
        upg_masonSpeed_desc: '+8% repair speed & +12 move speed',
        boughtMax: 'MAXED'
    }
};

export class I18n {
    constructor() {
        this.lang = 'en';
    }

    setLocale(_localeCode) {
        this.lang = 'en';
    }

    t(key) {
        return DICTIONARY.en[key] || key;
    }
}

export const i18n = new I18n();