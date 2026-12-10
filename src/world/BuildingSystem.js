import { i18n } from '../i18n/locales.js';
import { SoldierSystem } from './SoldierSystem.js';

export const BUILDING_DEFS = [
    { id: 'barracks', unitType: 'swordsman', baseCost: 20, color: '#4ea8de', icon: '⚔' },
    { id: 'archery', unitType: 'archer', baseCost: 24, color: '#90e0ef', icon: '🏹' },
    { id: 'citadel', unitType: 'tank', baseCost: 32, color: '#e07a5f', icon: '🛡' },
    { id: 'stable', unitType: 'cavalry', baseCost: 28, color: '#ffd166', icon: '🐎' },
    { id: 'mason', unitType: 'builder', baseCost: 20, color: '#52b788', icon: '🔨' }
];

// 16 emplacements (grille 4x4 symétrique, allée centrale y = 380 dégagée)
const PLOT_POSITIONS = [
    { x: 370, y: 270 },
    { x: 370, y: 490 },
    { x: 370, y: 160 },
    { x: 370, y: 600 },
    { x: 275, y: 270 },
    { x: 275, y: 490 },
    { x: 275, y: 160 },
    { x: 275, y: 600 },
    { x: 180, y: 270 },
    { x: 180, y: 490 },
    { x: 180, y: 160 },
    { x: 180, y: 600 },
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
        return Math.round(def.baseCost * Math.pow(1.5, nextLevel - 1));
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
            const availableDefs = BUILDING_DEFS.filter(
                (def) => !session.meta || session.meta.isBuildingUnlocked(def.id)
            );
            if (availableDefs.length === 0) return [];

            const wheelRadius = 56;
            return availableDefs.map((def, idx) => {
                const angle = -Math.PI * 0.5 + (idx * Math.PI * 2) / availableDefs.length;
                return {
                    action: 'build',
                    type: def.id,
                    icon: def.icon,
                    label: '',
                    color: def.color,
                    cost: def.baseCost,
                    costText: `${def.baseCost}●`,
                    affordable: session.coins >= def.baseCost,
                    x: plot.x + Math.cos(angle) * wheelRadius,
                    y: plot.y + Math.sin(angle) * wheelRadius,
                    radius: 20
                };
            });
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
                label: `+1 ${i18n.t('spawnUnitShort')}`,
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
        if (session.meta && !session.meta.isBuildingUnlocked(typeId)) return false;

        const cost = this.getBuildingCost(typeId, 1);
        if (session.coins < cost) return false;

        session.coins -= cost;
        plot.building = {
            type: typeId,
            level: 1,
            popAnim: 1.0
        };
        session.audio.playBuild();
        session.spawnParticles(plot.x, plot.y, '#ffd166', 14);
        session.addFloatingText(plot.x, plot.y - 48, `${i18n.t(`bld_${typeId}`)} (x1)`, '#ffd166');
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
        session.addFloatingText(plot.x, plot.y - 50, `${i18n.t(`bld_${b.type}`)} (x${nextLvl})!`, '#90e0ef');
        return true;
    }

    static destroy(session, plot) {
        if (!plot || !plot.unlocked || !plot.building) return false;
        const b = plot.building;
        const refund = this.getTotalInvestedCost(b.type, b.level);

        session.coins += refund;
        plot.building = null;

        // Supprime uniquement les ouvriers sortis de ce bâtiment
        if (b.type === 'mason') {
            for (let i = session.builders.length - 1; i >= 0; i--) {
                if (session.builders[i].plotIndex === plot.index) {
                    const builder = session.builders[i];
                    session.spawnParticles(builder.x, builder.y, '#52b788', 8);
                    session.builders.splice(i, 1);
                }
            }
        }

        session.audio.playCoin(session.coinCombo++);
        session.spawnParticles(plot.x, plot.y, '#ffd166', 16);
        session.addFloatingText(plot.x, plot.y - 44, `${i18n.t('demolishedText')} +${refund}●`, '#ffd166');
        return true;
    }

    static update(session, dt) {
        let hasActiveBuilding = false;

        for (const plot of session.plots) {
            if (!plot.unlocked) continue;
            plot.hovered = Math.hypot(session.king.x - plot.x, session.king.y - plot.y) <= plot.radius + 6;

            if (plot.building) {
                hasActiveBuilding = true;
                if (plot.building.popAnim > 0) {
                    plot.building.popAnim = Math.max(0, plot.building.popAnim - dt * 3.5);
                }
            }
        }

        if (!hasActiveBuilding) {
            session.unitSpawnTimer = Math.min(session.unitSpawnTimer, session.unitSpawnInterval * 0.7);
            return;
        }

        session.unitSpawnTimer += dt;
        if (session.unitSpawnTimer >= session.unitSpawnInterval) {
            session.unitSpawnTimer -= session.unitSpawnInterval;
            this._spawnAllBuildingsWave(session);
        }
    }

    static _spawnAllBuildingsWave(session) {
        let spawnedAny = false;

        for (const plot of session.plots) {
            if (!plot.unlocked || !plot.building) continue;
            const b = plot.building;
            const def = BUILDING_DEFS.find((d) => d.id === b.type);
            if (!def) continue;

            // Niveau du bâtiment = nombre d'unités générées à chaque vague (+1 par niveau)
            const spawnCount = b.level;

            if (def.unitType === 'builder') {
                const activeBuilders = session.builders.filter((u) => u.plotIndex === plot.index).length;
                const maxBuilders = b.level * 2;
                const toSpawn = Math.min(spawnCount, Math.max(0, maxBuilders - activeBuilders));
                for (let n = 0; n < toSpawn; n++) {
                    const offsetY = (n - (toSpawn - 1) * 0.5) * 18;
                    SoldierSystem.spawnBuilder(session, plot.index, plot.x + 22, plot.y + offsetY);
                    spawnedAny = true;
                }
            } else {
                const activeSoldiers = session.soldiers.filter((u) => u.plotIndex === plot.index).length;
                const maxSoldiers = b.level * 4;
                const toSpawn = Math.min(spawnCount, Math.max(0, maxSoldiers - activeSoldiers));
                for (let n = 0; n < toSpawn; n++) {
                    const offsetY = (n - (toSpawn - 1) * 0.5) * 16;
                    SoldierSystem.spawnUnit(session, def.unitType, plot.index, plot.x + 22, plot.y + offsetY);
                    spawnedAny = true;
                }
            }

            if (spawnedAny) {
                b.popAnim = 0.65;
            }
        }

        if (spawnedAny) {
            session.audio.playBuild();
        }
    }
}