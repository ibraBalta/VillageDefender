const DICTIONARY = {
    en: {
        level: 'LEVEL',
        wall: 'WALL',
        king: 'KING',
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
        bld_mine: 'Gold Mine',
        bld_barracks: 'Barracks',
        bld_tower: 'Archer Tower',
        bld_mason: 'Mason',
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
        // Permanent upgrades
        upg_kingDamage_name: 'Royal Blade',
        upg_kingDamage_desc: '+8 sword & dash damage',
        upg_kingHp_name: 'Royal Armor',
        upg_kingHp_desc: '+30 Max HP & +2 HP/s village regen',
        upg_kingSpeed_name: 'Swift Boots',
        upg_kingSpeed_desc: '+12 Move speed & +15 coin magnet',
        upg_wallHp_name: 'Stone Bastion',
        upg_wallHp_desc: '+140 Max Wall HP',
        upg_wallThorns_name: 'Wall Spikes',
        upg_wallThorns_desc: '+15% melee damage reflected to attackers',
        upg_plotSlots_name: 'Village Expansion',
        upg_plotSlots_desc: 'Unlock +1 building plot (up to 16)',
        upg_maxBuildingLvl_name: 'Master Architect',
        upg_maxBuildingLvl_desc: '+1 max in-run building level',
        upg_startingCoins_name: 'Royal Treasury',
        upg_startingCoins_desc: '+15 starting gold coins per run',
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