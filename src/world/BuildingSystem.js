import { i18n } from '../i18n/locales.js';
import { SoldierSystem } from './SoldierSystem.js';
import { EnemySystem } from './EnemySystem.js';

export const BUILDING_DEFS = [
    { id: 'mine', baseCost: 20, color: '#ffd166', icon: '⛏' },
    { id: 'barracks', baseCost: 25, color: '#4ea8de', icon: '⚔' },
    { id: 'tower', baseCost: 25, color: '#90e0ef', icon: '🏹' },
    { id: 'mason', baseCost: 20, color: '#52b788', icon: '🧱' }
];

// 16 emplacements (grille 4x4 symétrique, allée centrale y = 380 dégagée)
const PLOT_POSITIONS = [
    // Colonne 1 (proche muraille)
    { x: 370, y: 270 },
    { x: 370, y: 490 },
    { x: 370, y: 160 },
    { x: 370, y: 600 },
    // Colonne 2
    { x: 275, y: 270 },
    { x: 275, y: 490 },
    { x: 275, y: 160 },
    { x: 275, y: 600 },
    // Colonne 3
    { x: 180, y: 270 },
    { x: 180, y: 490 },
    { x: 180, y: 160 },
    { x: 180, y: 600 },
    // Colonne 4 (arrière du village)
    { x: 85, y: 270 },
    { x: 85, y: 490 },
    { x: 85, y: 160 },
    { x: 85, y: 600 }
];

export class BuildingSystem {
    static createPlots(unlockedCount) {
        return PLOT_POSITIONS.map((pos, index) => ({
            index,
            x: pos.x,
            y: pos.y,
            radius: 34,
            unlocked: index < unlockedCount,
            hovered: false,
            building: null
        }));
    }

    static getBuildingCost(typeId, nextLevel = 1) {
        const def = BUILDING_DEFS.find((b) => b.id === typeId);
        if (!def) return 999;
        return Math.round(def.baseCost * Math.pow(1.65, nextLevel - 1));
    }

    static getTotalInvestedCost(typeId, currentLevel) {
        let total = 0;
        for (let lvl = 1; lvl <= currentLevel; lvl++) {
            total += this.getBuildingCost(typeId, lvl);
        }
        return total;
    }

    static getHologramButtons(session, plot) {
        if (!plot || !plot.unlocked || !plot.hovered) return [];

        if (!plot.building) {
            const offsets = [
                { dx: 0, dy: -56 },
                { dx: 62, dy: 0 },
                { dx: 0, dy: 56 },
                { dx: -62, dy: 0 }
            ];
            return BUILDING_DEFS.map((def, idx) => ({
                action: 'build',
                type: def.id,
                icon: def.icon,
                label: '',
                color: def.color,
                cost: def.baseCost,
                costText: `${def.baseCost}●`,
                affordable: session.coins >= def.baseCost,
                x: plot.x + offsets[idx].dx,
                y: plot.y + offsets[idx].dy,
                radius: 22
            }));
        }

        const b = plot.building;
        const isMax = b.level >= session.maxBuildingLevel;
        const upgradeCost = isMax ? 0 : this.getBuildingCost(b.type, b.level + 1);
        const refundAmount = this.getTotalInvestedCost(b.type, b.level);

        return [
            {
                action: 'destroy',
                type: b.type,
                icon: '✖',
                label: i18n.t('actionDestroy'),
                color: '#ff9f1c',
                cost: 0,
                costText: `+${refundAmount}●`,
                affordable: true,
                x: plot.x - 56,
                y: plot.y - 8,
                radius: 25
            },
            {
                action: 'upgrade',
                type: b.type,
                icon: '⬆',
                label: i18n.t('actionUpgrade'),
                color: isMax ? '#52b788' : '#90e0ef',
                cost: upgradeCost,
                costText: isMax ? i18n.t('maxLvl') : `${upgradeCost}●`,
                affordable: !isMax && session.coins >= upgradeCost,
                isMax,
                x: plot.x + 56,
                y: plot.y - 8,
                radius: 25
            }
        ];
    }

    static handlePointerClick(session, logicalX, logicalY) {
        if (session.isOver) return false;

        for (const plot of session.plots) {
            const buttons = this.getHologramButtons(session, plot);
            for (const btn of buttons) {
                if (Math.hypot(logicalX - btn.x, logicalY - btn.y) <= btn.radius + 8) {
                    if (btn.action === 'build') {
                        this.construct(session, plot, btn.type);
                    } else if (btn.action === 'upgrade') {
                        this.upgrade(session, plot);
                    } else if (btn.action === 'destroy') {
                        this.destroy(session, plot);
                    }
                    return true;
                }
            }
        }
        return false;
    }

    static construct(session, plot, typeId) {
        if (!plot || !plot.unlocked || plot.building) return false;
        const cost = this.getBuildingCost(typeId, 1);
        if (session.coins < cost) return false;

        session.coins -= cost;
        plot.building = {
            type: typeId,
            level: 1,
            timer: 0,
            popAnim: 1.0
        };
        session.audio.playBuild();
        session.spawnParticles(plot.x, plot.y, '#ffd166', 14);
        session.addFloatingText(plot.x, plot.y - 48, `${i18n.t(`bld_${typeId}`)} Lv.1`, '#ffd166');
        return true;
    }

    static upgrade(session, plot) {
        if (!plot || !plot.unlocked || !plot.building) return false;
        const b = plot.building;
        if (b.level >= session.maxBuildingLevel) return false;

        const nextLvl = b.level + 1;
        const upgCost = this.getBuildingCost(b.type, nextLvl);
        if (session.coins < upgCost) return false;

        session.coins -= upgCost;
        b.level = nextLvl;
        b.popAnim = 1.0;
        session.audio.playBuild();
        session.spawnParticles(plot.x, plot.y, '#90e0ef', 16);
        session.addFloatingText(plot.x, plot.y - 50, `${i18n.t(`bld_${b.type}`)} Lv.${nextLvl}!`, '#90e0ef');
        return true;
    }

    static destroy(session, plot) {
        if (!plot || !plot.unlocked || !plot.building) return false;
        const b = plot.building;
        const refund = this.getTotalInvestedCost(b.type, b.level);

        session.coins += refund;
        plot.building = null;

        session.audio.playCoin(session.coinCombo++);
        session.spawnParticles(plot.x, plot.y, '#ffd166', 16);
        session.addFloatingText(plot.x, plot.y - 44, `${i18n.t('demolishedText')} +${refund}●`, '#ffd166');
        return true;
    }

    static update(session, dt) {
        for (const plot of session.plots) {
            if (!plot.unlocked) continue;
            plot.hovered = Math.hypot(session.king.x - plot.x, session.king.y - plot.y) <= plot.radius + 6;

            if (plot.building && plot.building.popAnim > 0) {
                plot.building.popAnim = Math.max(0, plot.building.popAnim - dt * 3.5);
            }

            const b = plot.building;
            if (!b) continue;
            b.timer += dt;

            if (b.type === 'mine') {
                if (b.timer >= 3.0) {
                    b.timer -= 3.0;
                    const gain = 6 + (b.level - 1) * 5;
                    session.coins += gain;
                    session.audio.playCoin(session.coinCombo++);
                    session.addFloatingText(plot.x, plot.y - 46, `+${gain}`, '#ffd166');
                }
            } else if (b.type === 'barracks') {
                const interval = Math.max(2.6, 6.2 - (b.level - 1) * 0.4);
                const ownedSoldiers = session.soldiers.filter((s) => s.plotIndex === plot.index).length;
                if (b.timer >= interval && ownedSoldiers < 3) {
                    b.timer = 0;
                    SoldierSystem.spawnSoldier(session, plot.index, plot.x + 24, plot.y, b.level);
                }
            } else if (b.type === 'tower') {
                const interval = Math.max(0.38, 1.25 - (b.level - 1) * 0.09);
                if (b.timer >= interval) {
                    const target = EnemySystem.findNearestEnemy(session, plot.x, plot.y, 720, false);
                    if (target) {
                        b.timer = 0;
                        session.audio.playArrowShoot();
                        session.arrows.push({
                            x: plot.x,
                            y: plot.y - 52,
                            target,
                            speed: 580,
                            damage: 18 + (b.level - 1) * 12,
                            isFire: b.level >= 3
                        });
                    }
                }
            } else if (b.type === 'mason') {
                if (b.timer >= 3.5 && session.wall.hp < session.wall.maxHp) {
                    b.timer -= 3.5;
                    const repair = 28 + (b.level - 1) * 20;
                    session.wall.hp = Math.min(session.wall.maxHp, session.wall.hp + repair);
                    session.spawnParticles(session.wall.x, 380, '#52b788', 8);
                    session.addFloatingText(session.wall.x - 20, 290, `+${repair}`, '#52b788');
                }
            }
        }
    }
}