import { i18n } from '../i18n/locales.js';
import {
    TOTAL_DISPLAYED_LEVELS,
    LEVELS_PER_ROW,
    LEVEL_TIERS,
    getLevelConfig
} from '../world/LevelConfig.js';

function escapeHtml(str) {
    return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
}

export class LevelSelectMenu {
    constructor(meta, onSelectLevel) {
        this.meta = meta;
        this.onSelectLevel = onSelectLevel;
        this._ensureStyles();
    }

    _ensureStyles() {
        if (document.getElementById('bastion-level-menu-styles')) return;
        const style = document.createElement('style');
        style.id = 'bastion-level-menu-styles';
        style.textContent = `
            #ui-overlay, #ui-overlay * {
                user-select: none;
                -webkit-user-select: none;
                -moz-user-select: none;
                -ms-user-select: none;
            }
            .levels-panel {
                display: flex;
                flex-direction: column;
                gap: 8px;
                width: 100%;
                max-width: 900px;
                margin: 0 auto;
                padding: 2px 6px;
            }
            .tier-row-group {
                display: flex;
                flex-direction: column;
                gap: 4px;
            }
            .tier-row-header {
                display: flex;
                align-items: center;
                justify-content: space-between;
                font-size: 10px;
                font-weight: 800;
                letter-spacing: 0.08em;
                text-transform: uppercase;
                color: #cbd5e1;
                padding: 0 4px;
            }
            .tier-row-header.empty-tier {
                color: #64748b;
            }
            .levels-row-grid {
                display: grid;
                grid-template-columns: repeat(${LEVELS_PER_ROW}, 1fr);
                gap: 8px;
            }
            .level-slot {
                display: flex;
                flex-direction: column;
                align-items: center;
                justify-content: center;
                min-height: 54px;
                padding: 6px 4px;
                border-radius: 7px;
                border: 2px solid #334155;
                background: rgba(15, 23, 42, 0.85);
                color: #f8fafc;
                font-family: inherit;
                transition: transform 0.12s ease, border-color 0.12s ease;
            }
            .level-slot.playable {
                border-color: #facc15;
                background: linear-gradient(180deg, rgba(234, 179, 8, 0.24), rgba(30, 41, 59, 0.95));
                cursor: pointer;
                box-shadow: 0 0 10px rgba(250, 204, 21, 0.22);
            }
            .level-slot.playable:hover {
                transform: translateY(-2px);
                border-color: #fef08a;
            }
            .level-slot.completed {
                border-color: #22c55e;
                background: rgba(20, 83, 45, 0.45);
                color: #bbf7d0;
                cursor: not-allowed;
                opacity: 0.88;
            }
            .level-slot.locked {
                border-color: #475569;
                background: rgba(30, 41, 59, 0.65);
                color: #94a3b8;
                cursor: not-allowed;
            }
            .level-slot.empty {
                border-style: dashed;
                border-color: #334155;
                background: rgba(15, 23, 42, 0.4);
                color: #475569;
                cursor: not-allowed;
            }
            .level-slot-num {
                font-size: 15px;
                font-weight: 900;
                line-height: 1.1;
            }
            .level-slot-state {
                margin-top: 2px;
                font-size: 9px;
                font-weight: 700;
                text-transform: uppercase;
                letter-spacing: 0.04em;
            }
            .level-slot.completed .level-slot-state {
                color: #4ade80;
            }
            .level-slot.playable .level-slot-state {
                color: #fde047;
            }
        `;
        document.head.appendChild(style);
    }

    renderHtml() {
        const completedText = i18n.t('levelCompleted');
        const playText = i18n.t('levelPlay');
        const lockedText = i18n.t('levelLocked');
        const emptyText = i18n.t('levelEmpty');
        const tierLabel = i18n.t('tierLabel');

        const rowsHtml = LEVEL_TIERS.map((tierCfg) => {
            const slots = [];
            for (
                let lvl = tierCfg.minLevel;
                lvl <= tierCfg.maxLevel && lvl <= TOTAL_DISPLAYED_LEVELS;
                lvl++
            ) {
                const cfg = getLevelConfig(lvl);
                const isCompleted = this.meta.isLevelCompleted(lvl);
                const isPlayable = this.meta.isLevelPlayable(lvl);

                let stateClass = 'locked';
                let stateLabel = lockedText;
                let disabledAttr = 'disabled';

                if (cfg.isEmpty) {
                    stateClass = 'empty';
                    stateLabel = emptyText;
                } else if (isCompleted) {
                    stateClass = 'completed';
                    stateLabel = `✓ ${completedText}`;
                } else if (isPlayable) {
                    stateClass = 'playable';
                    stateLabel = `▶ ${playText}`;
                    disabledAttr = '';
                }

                slots.push(`
                    <button
                        type="button"
                        class="level-slot ${stateClass}"
                        data-select-level="${lvl}"
                        ${disabledAttr}
                    >
                        <span class="level-slot-num">${cfg.isEmpty ? '—' : lvl}</span>
                        <span class="level-slot-state">${escapeHtml(stateLabel)}</span>
                    </button>
                `);
            }

            const headerText = tierCfg.isEmpty
                ? `${tierLabel} ${tierCfg.label} — ${emptyText}`
                : `${tierLabel} ${tierCfg.label}`;

            return `
                <div class="tier-row-group">
                    <div class="tier-row-header ${tierCfg.isEmpty ? 'empty-tier' : ''}">
                        <span>${escapeHtml(headerText)}</span>
                    </div>
                    <div class="levels-row-grid">
                        ${slots.join('')}
                    </div>
                </div>
            `;
        }).join('');

        return `<div class="levels-panel">${rowsHtml}</div>`;
    }

    bindEvents(container) {
        container.querySelectorAll('[data-select-level]').forEach((btn) => {
            btn.addEventListener('click', () => {
                const targetLevel = Number(btn.getAttribute('data-select-level'));
                if (this.meta.selectLevel(targetLevel) && this.onSelectLevel) {
                    this.onSelectLevel(targetLevel);
                }
            });
        });
    }
}