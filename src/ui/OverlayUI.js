import { i18n } from '../i18n/locales.js';
import { UPGRADE_DEFS } from '../world/MetaProgression.js';
import { LevelSelectMenu } from './LevelSelectMenu.js';

const UI_PALETTE = {
    k: '#12111a',
    g: '#fde047',
    G: '#ca8a04',
    s: '#cbd5e1',
    w: '#fff8eb',
    d: '#64748b',
    D: '#334155',
    u: '#475569',
    f: '#fdba74',
    F: '#fed7aa',
    B: '#1d4ed8',
    b: '#38bdf8',
    t: '#92400e',
    T: '#5c341d',
    U: '#3f2312',
    M: '#166534',
    m: '#4ade80',
    v: '#14532d',
    r: '#f43f5e',
    o: '#fb923c',
    O: '#c2410c',
    p: '#c084fc',
    P: '#581c87',
    c: '#67e8f9',
    a: '#94a3b8'
};

const UI_SPRITES = {
    crown: [
        '..............',
        '.kk...kk...kk.',
        'kggk.kggk.kggk',
        'kgggkggggkgggk',
        'kggggggggggggk',
        'kggbgggrggbggk',
        'kggggggggggggk',
        'kGGGGGGGGGGGGk',
        'kggggggggggggk',
        '.kkkkkkkkkkkk.',
        '..............'
    ],
    king: [
        '......kk..kk..kk......',
        '.....kggkkggkkggk.....',
        '.....kggggggggggk.....',
        '.....kGGggrrggGGk.....',
        '.....kkkkkkkkkkkk.....',
        '.....kffffffffffk.....',
        '.....kfkkffffkkfk.....',
        '.....kffffFFFFFFk.....',
        '....kkTTTTTTTTTTkk....',
        '...krrkBBBBBBBBkrrk...',
        '..krrrkBBggggBBkrrrk..',
        '..krrrkBBgbbgBBkrrrk..',
        '.krrrrkBBBBBBBBkrrrrk.',
        '.krrrrkUttttttUkrrrrk.',
        '.krrrrkUtTggggUkrrrrk.',
        '..krrk.kssssssk.krrk..',
        '..kkk..ksskkssk..kkk..',
        '......kddk..kddk......',
        '......kTTk..kTTk......',
        '.....kUUUk..kUUUk.....',
        '.....kkkkk..kkkkk.....',
        '......................'
    ],
    wall: [
        '....................',
        'kkkk..kkkk..kkkk..kk',
        'ksssk.ksssk.ksssk.ks',
        'kddsk.kddsk.kddsk.kd',
        'kkkkkkkkkkkkkkkkkkkk',
        'kssssddssssddssssddk',
        'kddssssddssssddssssk',
        'kssssddssssddssssddk',
        'kddsskkkkkkkkkkssssk',
        'kssskTTTTTTTTTTkddsk',
        'kddskTtTTggTTtTksssk',
        'kssskTtTTggTTtTkddsk',
        'kddskTtTTTTTTTTksssk',
        'kssskTtTTTTTTTTkddsk',
        'kddskTtTTTTTTTTksssk',
        'kssskTtTTTTTTTTkddsk',
        'kkkkkkkkkkkkkkkkkkkk',
        '....................'
    ],
    citadel: [
        '.........kk.........',
        '........krrk........',
        '.......krrrrk.......',
        '........kkkk........',
        '.......kkggkk.......',
        '......kBBBBBBk......',
        '.....kBBggggBBk.....',
        '....kBBBBBBBBBBk....',
        '...kkkkkkkkkkkkkk...',
        '...ksssssddsssssk...',
        '...kddssskkssddsk...',
        '...ksssskggkssssk...',
        '...kddsskggkssddk...',
        '...ksssssddsssssk...',
        '...kddsskkkkkkkkk...',
        '...kssskTTTTTTTTk...',
        '...kddskTtTTTTtTk...',
        '...kkkkkkkkkkkkkk...',
        '....................'
    ],
    swordsman: [
        '.......kkkk.............',
        '.....kkggggkk...........',
        '....kssssssssk..........',
        '...kswssssssddk.....kk..',
        '...kssggggggddk....kwwk.',
        '...ksDkkkkkkDdk....kwsk.',
        '....kuffffffuk.....kwsk.',
        '...kkBBBBBBBBkk....kwsk.',
        '..kssBBbggggbBdk...kwsk.',
        '.kwwsBBbggggbBddk..kggk.',
        '.kggsBBBBBBBBfFddkkUffUk',
        '.kwwsBBBBBBBBffk..kUggUk',
        '..kssUttttttUkk....kkkk.',
        '...kUtTggggTtUk.........',
        '...kBBBBBBBBBBk.........',
        '...kBuuBBBBuuBk.........',
        '..kddk......kDDk........',
        '.kddk........kDDk.......',
        '.kTTk........kUUk.......',
        '.kttk........kTTk.......',
        'kUUUk........kUUUk......',
        'kkkkk........kkkkk......'
    ],
    archer: [
        '......kkkkk.............',
        '....kkMMMMMkk...........',
        '...kMmmmmmmmMk..........',
        '..kMmMMMMMMMmvk.........',
        '.kMmMuvvvvvvuvk...kkk...',
        '..kUkuffffffuk...kggtk..',
        '.kttkuffFFffuk..kttwsk..',
        'kttgkMMMMMMMMkkkttwsk...',
        'kttwkMmggggmMmvkttwsk...',
        'kttk.kMMMMMMMMfFffwsk...',
        'kttk.kMmMMMMmMffttwsk...',
        '.kk..kUttttttUkkttwsk...',
        '.....kUtTggggTtUkttwsk..',
        '.....kMvvvvvvvMMkkggtk..',
        '.....kMvvu..uvvMk.kkk...',
        '....kMMk......kvvk......',
        '...kMMk........kvvk.....',
        '...kTTk........kUUk.....',
        '...kttk........kTTk.....',
        '..kUUUk........kUUUk....',
        '..kkkkk........kkkkk....',
        '........................'
    ],
    cavalry: [
        '..........kkkk..................',
        '........kkrgggkk................',
        '.......krrssssssk..........kk...',
        '......krkswssssddk........kwwk..',
        '......k.kssggggddk.......kwsk...',
        '........kssufffddk....kkkwsk....',
        '.......kkBBBBBBBBkk..kaatwsk....',
        '......kssBBbggggbBdkkssswgsk....',
        '......kdsBBBBBBBBffksswwtffk....',
        '.....kkssBBBBBBBBttggsssttk.....',
        '....kttttBBBBBBttggttssttk......',
        '..kkttttttggggttttttBggBk.......',
        '.kTTttttttBBBBBBttttBBgBBk......',
        'kTTttttttBBBBggggBBBBtttttk.....',
        'kTtttttttBBBBggggBBBBtttttk.....',
        'kT.ttttttBBBBBBBBBBBBtttttk.....',
        'k...kttttttggggggggttttttk......',
        '.....kttttttttttttttttttk.......',
        '......kTTk..kttkkTTk..kttk......',
        '.....kTTk..kttk..kTTk..kttk.....',
        '....kTTk..kssk....kTTk..kssk....',
        '...kTTk...kttk.....kTTk..kttk...',
        '...kUk....kttk.....kUk....kttk..',
        '...kk.....kUuk.....kk.....kUuk..',
        '..........kkk.............kkk...',
        '................................'
    ],
    tank: [
        '.........kbbgkk...........',
        '........kBBggbbk..........',
        '.......kksssssskk.........',
        '......kswwwwssssdk........',
        '..kkkkkssggggggsdk........',
        '.kswwgksDkkkkkkDdk........',
        '.kswwgkudddddddddukk......',
        '..kkkkksssBBggBBssskkk....',
        '...kTtkssBBBggBBBsswwwk...',
        '...kTtkdsBBBggBBBssggwk...',
        '..kUffUdsBBBBBBBBssggwk...',
        '...kTtkdsBBBBBBBBssggwk...',
        '....kk.kUttttttttssggwk...',
        '.......kUtTggggTtssggwk...',
        '.......kddddddddddssswk...',
        '.......kddgddddgddksssk...',
        '......kddddk..kddddksk....',
        '.....kddddk....kddddkk....',
        '.....kssddk....kssddk.....',
        '.....kDDDDk....kDDDDk.....',
        '....kDDDDDk....kDDDDDk....',
        '....kuDDDuk....kuDDDuk....',
        '....kkkkkkk....kkkkkkk....',
        '..........................',
        '..........................',
        '..........................'
    ],
    kamikaze: [
        '................kggk..',
        '......kkkkk....kwoowk.',
        '....kkBBBBbkk...kTTk..',
        '...kBBbggggbBk.kTTTTk.',
        '...kBBBBBBBBBk.kOoorTk',
        '....kufffffuk..kTOorTk',
        '....kfkFFkFfk..kTTTTk.',
        '...kkBBBBBBkk...kDDk..',
        '..kssBBggBBfFkkkTTTTk.',
        '..kwwBBggBBffffkkDDk..',
        '..kssBBBBBBffkk..kk...',
        '...kUttttttUkk........',
        '...kUtTggTtUk.........',
        '...kBBuuuuBBk.........',
        '..kDDk....kDDk........',
        '..kddk....kddk........',
        '.kTTk......kTTk.......',
        '.kttk......kttk.......',
        'kUUUk......kUUUk......',
        'kkkkk......kkkkk......',
        '......................',
        '......................'
    ],
    summoner: [
        '.......kkkkk...kppk...',
        '.....kkPPPPbkk.kwwk...',
        '....kPPbbgbbPPkkppk...',
        '...kPPBBBBBBPPk.kTk...',
        '....kufffffuk...kTk...',
        '....kfckFFkcfk..kTk...',
        '.....kuffffuk..kTTk...',
        '...kkBBBBBBBBkkkTk....',
        '..kssBBpggpBBfffTk....',
        '..kwwBBpggpBBffkk.....',
        '..kssBBBBBBBBkk.......',
        '...kPPBBBBBBPPk.......',
        '...kPPbggggbPPk.......',
        '..kPPBBBBBBBBPPk......',
        '..kPPBppppppBPPk......',
        '..kPPBBBBBBBBPPk......',
        '..kPPk..k..kPPk.......',
        '..kDDk......kDDk......',
        '.kUUUk......kUUUk.....',
        '.kkkkk......kkkkk.....',
        '......................',
        '......................'
    ],
    mortar: [
        '.......kkkkk..........',
        '.....kkDDDDDkk...kggk.',
        '....kDDgggggDDk.kwoowk',
        '...kDDdsssssdDDkkOoorK'.replace('K', 'k'),
        '....kufffffuk...kOook.',
        '....kfkFFkFfk...kDDDk.',
        '.....kuffffuk..kDDDDk.',
        '...kkBBBBBBBBkkDDDDDk.',
        '..kssBBoggoBBffDDgDDk.',
        '..kwwBBoggoBBffDDDDk..',
        '..kssBBBBBBBBkkkDDk...',
        '...kUttttttUkk..kk....',
        '...kUtTggTtUk.........',
        '...kBBBBBBBBk.........',
        '..kDDk....kDDk........',
        '..kddk....kddk........',
        '.kTTk......kTTk.......',
        '.kttk......kttk.......',
        'kUUUk......kUUUk......',
        'kkkkk......kkkkk......',
        '......................',
        '......................'
    ],
    golem: [
        '.......kkkkkkkkkkkk.......',
        '.....kkddddddddddddkk.....',
        '....kddssssssssssssddk....',
        '...kddsDDbggggbDDssddk....',
        '...kddsDDbccccbDDssddk....',
        '...kddssssssssssssddk.....',
        '..kkDDDDDDDDDDDDDDDDkk....',
        '.kssDDddssssssssddDDssk...',
        'kwwsDDdsBBBBBBBBsdDDswwk..',
        'ksssDDdsBBbccbBBsdDDsssk..',
        'kdddDDdsBBbccbBBsdDDdddk..',
        'kdddDDdsBBBBBBBBsdDDdddk..',
        'kDDDkDDdssssssssdDDkDDDk..',
        'kDDDkDDDDDDDDDDDDDDkDDDk..',
        '.kkk.kdddDDggDDdddk.kkk...',
        '.....kddDDggggDDddk.......',
        '.....kDDDDDDDDDDDDk.......',
        '....kDDDDk....kDDDDk......',
        '....kssddk....kssddk......',
        '...kDDDDDk....kDDDDDk.....',
        '...kDDddDk....kDDddDk.....',
        '...kuDDDuk....kuDDDuk.....',
        '...kkkkkkk....kkkkkkk.....',
        '..........................',
        '..........................',
        '..........................'
    ]
};

const TAB_CONFIG = {
    soldiers: {
        branches: ['barracks', 'archery', 'citadel', 'powder', 'stable', 'grave', 'foundry', 'forge']
    },
    royal: {
        branches: ['king', 'wall', 'kingdom']
    }
};

const SPRITE_URL_CACHE = new Map();

function escapeHtml(str) {
    return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
}

function getSpriteDataUrl(key) {
    if (SPRITE_URL_CACHE.has(key)) {
        return SPRITE_URL_CACHE.get(key);
    }
    const matrix = UI_SPRITES[key];
    if (!matrix) return '';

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
            if (ch !== '.' && UI_PALETTE[ch]) {
                ctx.fillStyle = UI_PALETTE[ch];
                ctx.fillRect(x, y, 1, 1);
            }
        }
    }

    const url = canvas.toDataURL();
    SPRITE_URL_CACHE.set(key, url);
    return url;
}

function renderSpriteImg(key, widthPx, heightPx) {
    const src = getSpriteDataUrl(key);
    if (!src) return '';
    return `<img class="pixel-art" src="${src}" width="${widthPx}" height="${heightPx}" alt="" />`;
}

export class OverlayUI {
    constructor(meta, audio, onStartNextRun) {
        this.meta = meta;
        this.audio = audio;
        this.onStartNextRun = onStartNextRun;
        this.container = document.getElementById('ui-overlay');
        this.canvas = document.getElementById('game-canvas');
        this.lastSummary = null;
        this.activeTab = 'soldiers';

        this.levelMenu = new LevelSelectMenu(meta, (selectedLevel) => {
            this.hide();
            this.onStartNextRun(selectedLevel);
        });

        this._syncBounds = this._syncBounds.bind(this);
        window.addEventListener('resize', this._syncBounds);
        if (typeof ResizeObserver !== 'undefined' && this.canvas) {
            this._resizeObserver = new ResizeObserver(this._syncBounds);
            this._resizeObserver.observe(this.canvas);
        }
    }

    _syncBounds() {
        if (!this.container || !this.canvas) return;
        const w = this.canvas.offsetWidth;
        const h = this.canvas.offsetHeight;
        if (w > 0 && h > 0) {
            this.container.style.left = `${this.canvas.offsetLeft}px`;
            this.container.style.top = `${this.canvas.offsetTop}px`;
            this.container.style.width = `${w}px`;
            this.container.style.height = `${h}px`;
        }
    }

    showEndRun(summary) {
        this.lastSummary = summary;
        this._syncBounds();
        this._render();
        this.container.classList.remove('hidden');
        requestAnimationFrame(this._syncBounds);
    }

    hide() {
        this.container.classList.add('hidden');
    }

    _getBranchTitle(branchId) {
        const keyMap = {
            barracks: 'branchBarracks',
            archery: 'branchArchery',
            powder: 'branchPowder',
            stable: 'branchStable',
            grave: 'branchGrave',
            foundry: 'branchFoundry',
            forge: 'branchForge',
            citadel: 'branchCitadel',
            king: 'branchKing',
            wall: 'branchWall',
            kingdom: 'branchKingdom'
        };
        const key = keyMap[branchId];
        return key ? i18n.t(key) : branchId;
    }

    _getBranchLockedMessage(reqLevel) {
        const key = `unlockAfterLevel_${reqLevel}`;
        const translated = i18n.t(key);
        if (translated && translated !== key) return translated;
        const lang = String(i18n.lang || i18n.locale || 'fr').toLowerCase();
        return lang.startsWith('en')
            ? `Available after completing Level ${reqLevel}`
            : `Disponible après avoir fini le level ${reqLevel}`;
    }

    _getUpgradeDesc(itemId) {
        const key = `upg_${itemId}_desc`;
        const text = i18n.t(key);
        return text && text !== key ? text : '';
    }

    _hasAffordableInTab(tabId) {
        const branchIds = TAB_CONFIG[tabId]?.branches || [];
        return UPGRADE_DEFS.some(
            (u) => branchIds.includes(u.branch) && this.meta.canBuy(u.id)
        );
    }

    _getBranchSpriteKey(branchId) {
        const map = {
            king: 'king',
            wall: 'wall',
            kingdom: 'crown',
            barracks: 'swordsman',
            archery: 'archer',
            powder: 'kamikaze',
            stable: 'cavalry',
            grave: 'summoner',
            foundry: 'mortar',
            forge: 'golem',
            citadel: 'tank'
        };
        return map[branchId] || 'crown';
    }

    _getUpgradeSpriteKey(item) {
        const id = (item.id || '').toLowerCase();
        if (id.includes('citadel')) return 'tank';
        if (id.includes('powder')) return 'kamikaze';
        if (id.includes('stable')) return 'cavalry';
        if (id.includes('grave')) return 'summoner';
        if (id.includes('foundry')) return 'mortar';
        if (id.includes('forge')) return 'golem';
        if (id.includes('archery')) return 'archer';
        if (id.includes('barracks')) return 'swordsman';
        if (id.includes('wall')) return 'wall';
        if (id.includes('king')) return 'king';
        if (id.includes('building')) return 'citadel';
        if (id.includes('coin') || id.includes('plot')) return 'crown';
        return this._getBranchSpriteKey(item.branch);
    }

    _renderPortrait(key, size = 'lg') {
        if (size === 'lg') {
            if (key === 'cavalry') return renderSpriteImg('cavalry', 46, 38);
            if (key === 'crown') return renderSpriteImg('crown', 34, 27);
            if (key === 'wall') return renderSpriteImg('wall', 40, 36);
            return renderSpriteImg(key, 40, 40);
        }
        if (key === 'cavalry') return renderSpriteImg('cavalry', 26, 21);
        if (key === 'crown') return renderSpriteImg('crown', 20, 16);
        return renderSpriteImg(key, 22, 22);
    }

    _renderUpgradeFramesHtml(isRoyalTab) {
        const activeBranches = TAB_CONFIG[this.activeTab].branches;
        const crownSm = renderSpriteImg('crown', 18, 14);

        const frames = activeBranches
            .map((branchId) => {
                const branchKey = this._getBranchSpriteKey(branchId);
                const portraitHtml = this._renderPortrait(branchKey, 'lg');
                const unlocked = this.meta.isBranchUnlocked(branchId);

                if (!unlocked) {
                    const reqLevel = this.meta.getBranchRequiredLevel(branchId);
                    const lockText = this._getBranchLockedMessage(reqLevel);
                    return `
                        <div class="unit-frame locked ${isRoyalTab ? 'royal' : ''}" style="opacity: 0.68;">
                            <div class="frame-header">
                                <div class="portrait-box ${isRoyalTab ? 'royal' : ''}">
                                    ${portraitHtml}
                                </div>
                                <div class="frame-title">${escapeHtml(this._getBranchTitle(branchId))}</div>
                            </div>
                            <div class="upg-list" style="display: flex; align-items: center; justify-content: center; text-align: center; padding: 14px 10px; min-height: 76px;">
                                <span style="color: #94a3b8; font-weight: 700; font-size: 0.85rem;">
                                    🔒 ${escapeHtml(lockText)}
                                </span>
                            </div>
                        </div>
                    `;
                }

                const items = UPGRADE_DEFS.filter((u) => u.branch === branchId);
                const rowsHtml = items
                    .map((item) => {
                        const lvl = this.meta.getUpgradeLevel(item.id);
                        const isMax = lvl >= item.maxLevel;
                        const cost = this.meta.getUpgradeCost(item.id);
                        const affordable = this.meta.canBuy(item.id);
                        const pct = Math.min(100, Math.round((lvl / item.maxLevel) * 100));
                        const itemKey = this._getUpgradeSpriteKey(item);
                        const miniIcon = this._renderPortrait(itemKey, 'sm');

                        const nameText = i18n.t(`upg_${item.id}_name`);
                        const descText = this._getUpgradeDesc(item.id);
                        const lvlBadge = isMax
                            ? `MAX (${lvl}/${item.maxLevel})`
                            : `Lv.${lvl} → ${lvl + 1}`;

                        return `
                            <div
                                class="upg-row"
                                data-tt-name="${escapeHtml(nameText)}"
                                data-tt-lvl="${escapeHtml(lvlBadge)}"
                                data-tt-desc="${escapeHtml(descText)}"
                            >
                                <div class="upg-left">
                                    <div class="upg-mini-icon">${miniIcon}</div>
                                    <div class="upg-info">
                                        <div class="upg-top-line">
                                            <span class="upg-name">${escapeHtml(nameText)}</span>
                                            <span class="upg-lvl">Lv.${lvl}/${item.maxLevel}</span>
                                        </div>
                                        ${descText ? `<div class="upg-desc ${isRoyalTab ? 'royal' : ''}">${escapeHtml(descText)}</div>` : ''}
                                        <div class="lvl-bar">
                                            <div class="lvl-fill ${isRoyalTab ? 'royal' : ''}" style="width: ${pct}%"></div>
                                        </div>
                                    </div>
                                </div>
                                <button class="upg-btn" data-upg="${item.id}" ${!affordable ? 'disabled' : ''}>
                                    ${isMax ? i18n.t('boughtMax') : `${crownSm} ${cost}`}
                                </button>
                            </div>
                        `;
                    })
                    .join('');

                return `
                    <div class="unit-frame ${isRoyalTab ? 'royal' : ''}">
                        <div class="frame-header">
                            <div class="portrait-box ${isRoyalTab ? 'royal' : ''}">
                                ${portraitHtml}
                            </div>
                            <div class="frame-title">${escapeHtml(this._getBranchTitle(branchId))}</div>
                        </div>
                        <div class="upg-list">
                            ${rowsHtml}
                        </div>
                    </div>
                `;
            })
            .join('');

        return `
            <div class="cards-grid ${isRoyalTab ? 'royal-grid' : 'soldiers-grid'}">
                ${frames}
            </div>
        `;
    }

    _bindTooltipEvents() {
        const tooltip = this.container.querySelector('#upg-tooltip');
        if (!tooltip) return;

        const ttName = tooltip.querySelector('.tt-name');
        const ttLvl = tooltip.querySelector('.tt-lvl');
        const ttBody = tooltip.querySelector('.tt-body');

        const positionTooltip = (row) => {
            const rect = row.getBoundingClientRect();
            const ttRect = tooltip.getBoundingClientRect();
            const margin = 8;

            let left = rect.left + (rect.width - ttRect.width) * 0.5;
            left = Math.max(margin, Math.min(window.innerWidth - ttRect.width - margin, left));

            let top = rect.top - ttRect.height - 6;
            if (top < margin) {
                top = Math.min(window.innerHeight - ttRect.height - margin, rect.bottom + 6);
            }

            tooltip.style.left = `${Math.round(left)}px`;
            tooltip.style.top = `${Math.round(top)}px`;
        };

        this.container.querySelectorAll('[data-tt-name]').forEach((row) => {
            row.addEventListener('mouseenter', () => {
                ttName.textContent = row.getAttribute('data-tt-name') || '';
                ttLvl.textContent = row.getAttribute('data-tt-lvl') || '';
                ttBody.textContent = row.getAttribute('data-tt-desc') || '';
                tooltip.classList.add('visible');
                positionTooltip(row);
            });

            row.addEventListener('mouseleave', () => {
                tooltip.classList.remove('visible');
            });
        });
    }

    _render() {
        if (!this.lastSummary) return;
        const s = this.lastSummary;

        const titleKey =
            s.reason === 'victory'
                ? 'victoryTitle'
                : s.reason === 'surrender'
                    ? 'defeatSurrenderTitle'
                    : s.reason === 'defeat_wall'
                        ? 'defeatWallTitle'
                        : 'defeatKingTitle';

        const crownLg = renderSpriteImg('crown', 24, 19);
        const kingHeaderImg = renderSpriteImg('king', 32, 32);
        const killsIcon = renderSpriteImg('swordsman', 22, 22);

        const soldiersTabIcon = renderSpriteImg('swordsman', 22, 22);
        const royalTabIcon = renderSpriteImg('crown', 22, 17);
        const levelsTabIcon = renderSpriteImg('citadel', 22, 22);

        const soldiersDot = this._hasAffordableInTab('soldiers') ? '<span class="tab-dot"></span>' : '';
        const royalDot = this._hasAffordableInTab('royal') ? '<span class="tab-dot"></span>' : '';

        const isLevelsTab = this.activeTab === 'levels';
        const isRoyalTab = this.activeTab === 'royal';

        const mainContentHtml = isLevelsTab
            ? this.levelMenu.renderHtml()
            : this._renderUpgradeFramesHtml(isRoyalTab);

        const hasPlayable = this.meta.hasAnyPlayableLevel();
        const nextLvl = this.meta.data.currentLevel;
        const ctaText = !hasPlayable
            ? i18n.t('allLevelsCleared')
            : s.isVictory
                ? `${i18n.t('nextLevel')} ${nextLvl}`
                : `${i18n.t('retryLevel')} ${nextLvl}`;

        this.container.innerHTML = `
            <div class="upgrade-scene">
                <header class="scene-topbar">
                    <div class="title-banner">
                        <div class="header-king-badge">${kingHeaderImg}</div>
                        <div class="result-title ${s.isVictory ? 'victory' : 'defeat'}">
                            ${i18n.t(titleKey)}
                        </div>
                    </div>
                </header>

                <section class="scene-stats-bar">
                    <div class="stat-card">
                        ${killsIcon}
                        <div class="stat-text-group">
                            <span class="stat-label">${i18n.t('statKills')}</span>
                            <span class="stat-value">${s.kills}</span>
                        </div>
                    </div>

                    <div class="stat-card">
                        ${crownLg}
                        <div class="stat-text-group">
                            <span class="stat-label">${i18n.t('statCrowns')}</span>
                            <span class="stat-value gold">+${s.crownsEarned}</span>
                        </div>
                    </div>

                    <div class="stat-card treasury">
                        ${crownLg}
                        <div class="stat-text-group">
                            <span class="stat-label">TOTAL</span>
                            <span class="stat-value gold">${this.meta.data.crowns}</span>
                        </div>
                    </div>
                </section>

                <nav class="scene-tabs" role="tablist">
                    <button
                        class="tab-btn ${this.activeTab === 'soldiers' ? 'active' : ''}"
                        data-tab="soldiers"
                        role="tab"
                        aria-selected="${this.activeTab === 'soldiers'}"
                    >
                        ${soldiersTabIcon}
                        <span>${i18n.t('tabSoldiers')}</span>
                        ${soldiersDot}
                    </button>
                    <button
                        class="tab-btn ${this.activeTab === 'royal' ? 'active' : ''}"
                        data-tab="royal"
                        role="tab"
                        aria-selected="${this.activeTab === 'royal'}"
                    >
                        ${royalTabIcon}
                        <span>${i18n.t('tabRoyal')}</span>
                        ${royalDot}
                    </button>
                    <button
                        class="tab-btn ${this.activeTab === 'levels' ? 'active' : ''}"
                        data-tab="levels"
                        role="tab"
                        aria-selected="${this.activeTab === 'levels'}"
                    >
                        ${levelsTabIcon}
                        <span>${i18n.t('tabLevels')}</span>
                    </button>
                </nav>

                <main class="scene-content">
                    ${mainContentHtml}
                </main>

                <footer class="scene-footer">
                    <button class="play-btn" id="btn-next-run" ${!hasPlayable ? 'disabled' : ''}>${ctaText}</button>
                </footer>
            </div>

            <div class="upg-tooltip" id="upg-tooltip" role="tooltip">
                <div class="tt-header">
                    <span class="tt-name"></span>
                    <span class="tt-lvl"></span>
                </div>
                <div class="tt-body"></div>
            </div>
        `;

        this._bindTooltipEvents();
        if (isLevelsTab) {
            this.levelMenu.bindEvents(this.container);
        }

        this.container.querySelectorAll('[data-tab]').forEach((tabBtn) => {
            tabBtn.addEventListener('click', () => {
                const targetTab = tabBtn.getAttribute('data-tab');
                if (targetTab && targetTab !== this.activeTab) {
                    this.activeTab = targetTab;
                    this._render();
                }
            });
        });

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
        if (playBtn && hasPlayable) {
            playBtn.addEventListener('click', () => {
                this.hide();
                this.onStartNextRun(this.meta.data.currentLevel);
            });
        }
    }
}