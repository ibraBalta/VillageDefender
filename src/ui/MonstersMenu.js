import { i18n } from '../i18n/locales.js';
import { LEVEL_TIERS } from '../world/LevelConfig.js';
import { PALETTE } from '../render/sprites/palette.js';
import { MONSTER_SPRITES } from '../render/sprites/monsters.js';

const SPRITE_ALIAS = {
    goblin: 'goblin_warrior_0',
    skeleton_archer: 'skeleton_archer_0',
    brute: 'orc_tank_0',
    saboteur: 'goblin_bomber_0',
    boss: 'boss_0',
    dark_lancer: 'dark_lancer_0',
    necromancer: 'necromancer_0',
    minion_skeleton: 'minion_skeleton_0',
    pyromancer: 'pyromancer_0',
    obsidian_golem: 'obsidian_golem_0',
    eclipse_general: 'eclipse_general_0'
};

const SPRITE_URL_CACHE = new Map();

function escapeHtml(str) {
    return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
}

function getMonsterSpriteUrl(monsterType) {
    const key = SPRITE_ALIAS[monsterType] || `${monsterType}_0`;
    if (SPRITE_URL_CACHE.has(key)) {
        return SPRITE_URL_CACHE.get(key);
    }
    const matrix = MONSTER_SPRITES[key];
    if (!matrix || matrix.length === 0) return '';

    const h = matrix.length;
    const w = matrix[0].length;
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    ctx.imageSmoothingEnabled = false;

    for (let y = 0; y < h; y++) {
        const row = matrix[y];
        for (let x = 0; x < w; x++) {
            const ch = row[x];
            if (ch !== '.' && PALETTE[ch]) {
                ctx.fillStyle = PALETTE[ch];
                ctx.fillRect(x, y, 1, 1);
            }
        }
    }

    const url = canvas.toDataURL();
    SPRITE_URL_CACHE.set(key, url);
    return url;
}

function formatCount(n) {
    return Number(n || 0).toLocaleString('en-US');
}

export class MonstersMenu {
    constructor(meta) {
        this.meta = meta;
        this._ensureStyles();
    }

    _ensureStyles() {
        if (document.getElementById('bastion-monsters-menu-styles')) return;
        const style = document.createElement('style');
        style.id = 'bastion-monsters-menu-styles';
        style.textContent = `
            .monsters-panel {
                display: flex;
                flex-direction: column;
                gap: 10px;
                width: 100%;
                max-width: 1120px;
                margin: 0 auto;
                padding: 2px 6px;
            }
            .monsters-summary {
                display: flex;
                align-items: center;
                justify-content: center;
                gap: 18px;
                background: #161a26;
                border: 1.5px solid #3c465c;
                box-shadow: 0 0 0 1px #12111a;
                border-radius: 4px;
                padding: 6px 14px;
                font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
                font-size: 12px;
                font-weight: 800;
                color: #cbd5e1;
            }
            .monsters-summary .ms-val {
                color: #fde047;
                font-weight: 900;
            }
            .monsters-tier-group {
                display: flex;
                flex-direction: column;
                gap: 5px;
            }
            .monsters-tier-header {
                font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
                font-size: 11px;
                font-weight: 900;
                letter-spacing: 0.08em;
                text-transform: uppercase;
                color: #fde68a;
                padding: 0 4px;
            }
            .monsters-grid {
                display: grid;
                grid-template-columns: repeat(auto-fill, minmax(168px, 1fr));
                gap: 8px;
            }
            .monster-card {
                display: flex;
                flex-direction: column;
                align-items: center;
                gap: 5px;
                padding: 8px 10px;
                border-radius: 5px;
                background: linear-gradient(180deg, #232838 0%, #191d29 100%);
                border: 1.5px solid #4a5366;
                box-shadow: 0 0 0 1.5px #12111a, inset 0 2px 0 rgba(255, 248, 235, 0.08);
            }
            .monster-card.boss {
                border-color: #ca8a04;
                background: linear-gradient(180deg, #31212f 0%, #1b1623 100%);
                box-shadow: 0 0 0 1.5px #12111a, inset 0 2px 0 rgba(253, 224, 71, 0.16);
            }
            .monster-card.locked {
                opacity: 0.62;
                border-style: dashed;
                border-color: #3c465c;
                background: rgba(15, 23, 42, 0.6);
            }
            .monster-top {
                width: 100%;
                display: flex;
                align-items: center;
                justify-content: space-between;
                font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
                font-size: 10px;
                font-weight: 800;
                color: #94a3b8;
            }
            .monster-badge-boss {
                background: #9f1239;
                color: #fde047;
                border: 1px solid #fde047;
                border-radius: 3px;
                padding: 0 5px;
                font-size: 9px;
                letter-spacing: 0.05em;
            }
            .monster-sprite-box {
                width: 58px;
                height: 52px;
                display: flex;
                align-items: center;
                justify-content: center;
                background: radial-gradient(circle at center, #2a3147 0%, #12151f 100%);
                border: 1.5px solid #3c465c;
                border-radius: 4px;
            }
            .monster-card.boss .monster-sprite-box {
                border-color: #ca8a04;
                background: radial-gradient(circle at center, #3f2136 0%, #14111a 100%);
            }
            .monster-card.locked .monster-sprite-box img {
                filter: brightness(0) opacity(0.35);
            }
            .monster-name {
                font-size: 12.5px;
                font-weight: 800;
                color: #fff8eb;
                text-align: center;
                line-height: 1.15;
            }
            .monster-card.locked .monster-name {
                color: #64748b;
            }
            .monster-kills {
                font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
                font-size: 11px;
                font-weight: 800;
                color: #67e8f9;
                background: #131722;
                border: 1px solid #334155;
                border-radius: 3px;
                padding: 2px 8px;
                width: 100%;
                text-align: center;
            }
            .monster-kills.locked-text {
                color: #94a3b8;
            }
            .monster-kills .mk-num {
                color: #fde047;
                font-weight: 900;
            }
        `;
        document.head.appendChild(style);
    }

    _collectTierEntries() {
        const seen = new Set();
        const groups = [];

        for (const tierCfg of LEVEL_TIERS) {
            if (tierCfg.isEmpty) continue;
            const entries = [];

            const sortedPool = [...(tierCfg.enemyPool || [])].sort(
                (a, b) => (a.minLevel ?? 1) - (b.minLevel ?? 1)
            );
            for (const item of sortedPool) {
                if (seen.has(item.type)) continue;
                seen.add(item.type);
                entries.push({
                    type: item.type,
                    minLevel: item.minLevel ?? tierCfg.minLevel,
                    isBoss: false
                });

                // Inclure le squelette invoqué juste après le nécromancien
                if (item.type === 'necromancer' && !seen.has('minion_skeleton')) {
                    seen.add('minion_skeleton');
                    entries.push({
                        type: 'minion_skeleton',
                        minLevel: item.minLevel ?? 7,
                        isBoss: false
                    });
                }
            }

            if (tierCfg.boss && !seen.has(tierCfg.boss.type)) {
                seen.add(tierCfg.boss.type);
                entries.push({
                    type: tierCfg.boss.type,
                    minLevel: tierCfg.boss.minLevel ?? tierCfg.maxLevel,
                    isBoss: true
                });
            }

            if (entries.length > 0) {
                groups.push({ tierCfg, entries });
            }
        }

        return groups;
    }

    renderHtml() {
        const highestUnlocked = this.meta.getHighestUnlockedLevel();
        const groups = this._collectTierEntries();
        const tierLabel = i18n.t('tierLabel');
        const levelLabel = i18n.t('level');
        const killsLabel = i18n.t('monstersKillsLabel');
        const totalKilled = this.meta.getTotalMonsterKills();

        let unlockedCount = 0;
        let totalCount = 0;

        const tiersHtml = groups
            .map(({ tierCfg, entries }) => {
                const cardsHtml = entries
                    .map((entry) => {
                        totalCount++;
                        const isUnlocked = entry.minLevel <= highestUnlocked;
                        if (isUnlocked) unlockedCount++;

                        const kills = this.meta.getMonsterKills(entry.type);
                        const spriteUrl = getMonsterSpriteUrl(entry.type);
                        const displayName = isUnlocked
                            ? i18n.t(`mon_${entry.type}`)
                            : '???';
                        const imgSize = entry.isBoss
                            ? entry.type === 'eclipse_general'
                                ? { w: 54, h: 42 }
                                : { w: 50, h: 43 }
                            : entry.type === 'dark_lancer'
                                ? { w: 52, h: 40 }
                                : entry.type === 'brute' || entry.type === 'obsidian_golem'
                                    ? { w: 44, h: 43 }
                                    : { w: 40, h: 42 };

                        const spriteImg = spriteUrl
                            ? `<img class="pixel-art" src="${spriteUrl}" width="${imgSize.w}" height="${imgSize.h}" alt="" />`
                            : '';

                        const badgeHtml = entry.isBoss
                            ? `<span class="monster-badge-boss">${escapeHtml(i18n.t('boss'))}</span>`
                            : '';

                        const bottomHtml = isUnlocked
                            ? `<div class="monster-kills">${escapeHtml(killsLabel)}: <span class="mk-num">${formatCount(kills)}</span></div>`
                            : `<div class="monster-kills locked-text">🔒 ${escapeHtml(levelLabel)} ${entry.minLevel}</div>`;

                        return `
                            <div class="monster-card ${entry.isBoss ? 'boss' : ''} ${isUnlocked ? '' : 'locked'}">
                                <div class="monster-top">
                                    <span>${escapeHtml(levelLabel)} ${entry.minLevel}</span>
                                    ${badgeHtml}
                                </div>
                                <div class="monster-sprite-box">${spriteImg}</div>
                                <div class="monster-name">${escapeHtml(displayName)}</div>
                                ${bottomHtml}
                            </div>
                        `;
                    })
                    .join('');

                return `
                    <div class="monsters-tier-group">
                        <div class="monsters-tier-header">${escapeHtml(`${tierLabel} ${tierCfg.label}`)}</div>
                        <div class="monsters-grid">${cardsHtml}</div>
                    </div>
                `;
            })
            .join('');

        return `
            <div class="monsters-panel">
                <div class="monsters-summary">
                    <span>${escapeHtml(i18n.t('monstersDiscovered'))}: <span class="ms-val">${unlockedCount}/${totalCount}</span></span>
                    <span>${escapeHtml(i18n.t('monstersTotalSlain'))}: <span class="ms-val">${formatCount(totalKilled)}</span></span>
                </div>
                ${tiersHtml}
            </div>
        `;
    }
}
