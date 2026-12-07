const DICTIONARY = {
    en: {
        level: 'LEVEL',
        wall: 'WALL',
        king: 'KING',
        boss: 'BOSS',
        bossIncoming: 'BOSS INCOMING!',
        dashReady: 'DASH [SPACE / CLICK]',
        dashCooldown: 'DASH',
        controlsDesktop: 'Move: WASD / ZQSD / Arrows  •  Dash: Space or Click  •  Build / Upgrade: Stand on pad + Click',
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
        upg_plotSlots_desc: 'Unlock +1 building plot (up to 6)',
        upg_maxBuildingLvl_name: 'Master Architect',
        upg_maxBuildingLvl_desc: '+1 max in-run building level',
        upg_startingCoins_name: 'Royal Treasury',
        upg_startingCoins_desc: '+15 starting gold coins per run',
        boughtMax: 'MAXED'
    },
    fr: {
        level: 'NIVEAU',
        wall: 'MURAILLE',
        king: 'ROI',
        boss: 'BOSS',
        bossIncoming: 'ARRIVÉE DU BOSS !',
        dashReady: 'CHARGE [ESPACE / CLIC]',
        dashCooldown: 'CHARGE',
        controlsDesktop: 'Déplacer : ZQSD / WASD / Flèches  •  Charge : Espace / Clic  •  Bâtir / Gérer : Pad + Clic',
        controlsMobile: 'Glisser à gauche pour bouger  •  Toucher à droite pour Charger  •  Toucher un pad pour gérer',
        plotEmpty: 'BÂTIR',
        plotLocked: 'VERROUILLÉ',
        maxLvl: 'MAX',
        actionUpgrade: 'AMÉLIORER',
        actionDestroy: 'DÉTRUIRE',
        demolishedText: 'Remboursé',
        // Bâtiments
        bld_mine: 'Mine d’Or',
        bld_barracks: 'Caserne',
        bld_tower: 'Tour Archers',
        bld_mason: 'Maçon',
        // Fin de partie
        victoryTitle: 'NIVEAU TERMINÉ !',
        defeatWallTitle: 'LA MURAILLE EST TOMBÉE',
        defeatKingTitle: 'LE ROI EST TOMBÉ',
        statKills: 'Monstres tués',
        statBoss: 'Bonus Boss',
        statCrowns: 'Couronnes gagnées',
        retryLevel: 'REJOUER NIVEAU',
        nextLevel: 'LANCER NIVEAU',
        // Branches
        branchKing: 'Le Roi',
        branchWall: 'La Muraille',
        branchKingdom: 'Le Royaume',
        // Améliorations permanentes
        upg_kingDamage_name: 'Lame Royale',
        upg_kingDamage_desc: '+8 dégâts d’épée et de charge',
        upg_kingHp_name: 'Armure Royale',
        upg_kingHp_desc: '+30 PV Max et +2 PV/s régén. au village',
        upg_kingSpeed_name: 'Bottes Célères',
        upg_kingSpeed_desc: '+12 vitesse et +15 aimant à pièces',
        upg_wallHp_name: 'Bastion de Pierre',
        upg_wallHp_desc: '+140 PV Max de la muraille',
        upg_wallThorns_name: 'Épines de Pierre',
        upg_wallThorns_desc: '+15% de dégâts renvoyés aux assaillants',
        upg_plotSlots_name: 'Extension du Village',
        upg_plotSlots_desc: 'Débloque +1 emplacement (max 6)',
        upg_maxBuildingLvl_name: 'Maître Architecte',
        upg_maxBuildingLvl_desc: '+1 niveau max des bâtiments en partie',
        upg_startingCoins_name: 'Trésor Royal',
        upg_startingCoins_desc: '+15 pièces d’or au départ de chaque partie',
        boughtMax: 'MAX'
    }
};

export class I18n {
    constructor() {
        this.lang = 'en';
    }

    setLocale(localeCode) {
        this.lang = DICTIONARY[localeCode] ? localeCode : 'en';
    }

    t(key) {
        return DICTIONARY[this.lang]?.[key] || DICTIONARY.en[key] || key;
    }
}

export const i18n = new I18n();