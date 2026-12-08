import { i18n } from '../i18n/locales.js';
import { UPGRADE_DEFS } from '../world/MetaProgression.js';

export class OverlayUI {
    constructor(meta, audio, onStartNextRun) {
        this.meta = meta;
        this.audio = audio;
        this.onStartNextRun = onStartNextRun;
        this.container = document.getElementById('ui-overlay');
        this.lastSummary = null;
    }

    showEndRun(summary) {
        this.lastSummary = summary;
        this._render();
        this.container.classList.remove('hidden');
    }

    hide() {
        this.container.classList.add('hidden');
    }

    _render() {
        if (!this.lastSummary) return;
        const s = this.lastSummary;

        const titleKey =
            s.reason === 'victory'
                ? 'victoryTitle'
                : s.reason === 'defeat_wall'
                    ? 'defeatWallTitle'
                    : 'defeatKingTitle';

        const branches = [
            { id: 'king', title: i18n.t('branchKing') },
            { id: 'wall', title: i18n.t('branchWall') },
            { id: 'kingdom', title: i18n.t('branchKingdom') },
            { id: 'barracks', title: i18n.t('branchBarracks') },
            { id: 'archery', title: i18n.t('branchArchery') },
            { id: 'stable', title: i18n.t('branchStable') },
            { id: 'citadel', title: i18n.t('branchCitadel') },
            { id: 'mason', title: i18n.t('branchMason') }
        ];

        const branchesHtml = branches
            .map((branch) => {
                const items = UPGRADE_DEFS.filter((u) => u.branch === branch.id);
                const cardsHtml = items
                    .map((item) => {
                        const lvl = this.meta.getUpgradeLevel(item.id);
                        const isMax = lvl >= item.maxLevel;
                        const cost = this.meta.getUpgradeCost(item.id);
                        const affordable = this.meta.canBuy(item.id);

                        return `
              <div class="upg-card">
                <div class="upg-top">
                  <span>${i18n.t(`upg_${item.id}_name`)}</span>
                  <span class="upg-lvl">Lv.${lvl}/${item.maxLevel}</span>
                </div>
                <div class="upg-desc">${i18n.t(`upg_${item.id}_desc`)}</div>
                <button class="upg-btn" data-upg="${item.id}" ${!affordable ? 'disabled' : ''}>
                  ${isMax ? i18n.t('boughtMax') : `👑 ${cost}`}
                </button>
              </div>
            `;
                    })
                    .join('');

                return `
          <div class="branch-col">
            <div class="branch-title">${branch.title}</div>
            ${cardsHtml}
          </div>
        `;
            })
            .join('');

        const nextLvl = this.meta.data.currentLevel;
        const ctaText = s.isVictory
            ? `${i18n.t('nextLevel')} ${nextLvl}`
            : `${i18n.t('retryLevel')} ${nextLvl}`;

        this.container.innerHTML = `
      <div class="panel" style="max-width: 1120px; width: 94%;">
        <div class="panel-header">
          <div class="result-title ${s.isVictory ? 'victory' : 'defeat'}">
            ${i18n.t(titleKey)}
          </div>
          <div class="crown-bank">👑 ${this.meta.data.crowns}</div>
        </div>

        <div class="stats-row">
          <div class="stat-box">
            <div class="stat-label">${i18n.t('statKills')}</div>
            <div class="stat-value">${s.kills}</div>
          </div>
          <div class="stat-box">
            <div class="stat-label">${i18n.t('statBoss')}</div>
            <div class="stat-value">+${s.bossBonus} 👑</div>
          </div>
          <div class="stat-box">
            <div class="stat-label">${i18n.t('statCrowns')}</div>
            <div class="stat-value" style="color:#ffd166">+${s.crownsEarned} 👑</div>
          </div>
        </div>

        <div class="branches-grid" style="display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 8px; max-height: 50vh; overflow-y: auto; padding-right: 4px;">
          ${branchesHtml}
        </div>

        <div class="cta-row">
          <button class="play-btn" id="btn-next-run">${ctaText}</button>
        </div>
      </div>
    `;

        this.container.querySelectorAll('[data-upg]').forEach((btn) => {
            btn.addEventListener('click', () => {
                const upgId = btn.getAttribute('data-upg');
                if (this.meta.buyUpgrade(upgId)) {
                    this.audio.playBuild();
                    this._render();
                }
            });
        });

        const playBtn = this.container.querySelector('#btn-next-run');
        if (playBtn) {
            playBtn.addEventListener('click', () => {
                this.hide();
                this.onStartNextRun();
            });
        }
    }
}