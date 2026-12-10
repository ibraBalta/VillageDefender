export class DevTools {
    /**
     * @param {Object} options
     * @param {() => import('../world/GameSession.js').GameSession | null} options.getSession
     * @param {Object} [options.meta]
     * @param {() => void} [options.onRestart]
     */
    constructor({ getSession, meta = null, onRestart = null } = {}) {
        this.getSession = typeof getSession === 'function' ? getSession : () => null;
        this.metaRef = meta;
        this.onRestart = onRestart;

        this.isCollapsed = false;
        this.godMode = false;
        this.timeScale = 1;

        const existing = document.getElementById('kingdom-devtools-root');
        if (existing) existing.remove();

        this._injectStyles();
        this._buildDOM();
        this._bindEvents();

        this._tickInterval = setInterval(() => this._updateLoop(), 150);
    }

    _getMeta() {
        const s = this.getSession();
        return this.metaRef || (s && s.meta) || null;
    }

    _injectStyles() {
        if (document.getElementById('kingdom-devtools-style')) return;
        const style = document.createElement('style');
        style.id = 'kingdom-devtools-style';
        style.textContent = `
      #kingdom-devtools-root {
        position: fixed;
        bottom: 12px;
        left: 12px;
        z-index: 99999;
        font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
        font-size: 12px;
        color: #f1faee;
        user-select: none;
        -webkit-user-select: none;
      }
      #kingdom-devtools-root * {
        box-sizing: border-box;
      }
      .kdt-panel {
        width: 236px;
        background: rgba(17, 19, 26, 0.94);
        border: 2px solid #5c677d;
        border-radius: 6px;
        box-shadow: 0 8px 24px rgba(0, 0, 0, 0.65);
        overflow: hidden;
      }
      .kdt-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 6px 8px;
        background: #1b1f29;
        border-bottom: 1px solid #333a48;
        font-weight: 800;
        letter-spacing: 0.5px;
        color: #ffd166;
      }
      .kdt-toggle-btn {
        background: #2b313e;
        color: #f1faee;
        border: 1px solid #5c677d;
        border-radius: 4px;
        padding: 2px 8px;
        font-family: inherit;
        font-size: 12px;
        font-weight: 700;
        cursor: pointer;
      }
      .kdt-toggle-btn:hover {
        background: #3d4557;
      }
      .kdt-reopen-btn {
        display: none;
        align-items: center;
        gap: 6px;
        background: rgba(17, 19, 26, 0.94);
        color: #ffd166;
        border: 2px solid #5c677d;
        border-radius: 6px;
        padding: 6px 10px;
        font-family: inherit;
        font-size: 12px;
        font-weight: 800;
        cursor: pointer;
        box-shadow: 0 4px 14px rgba(0, 0, 0, 0.55);
      }
      .kdt-reopen-btn:hover {
        border-color: #ffd166;
        background: #1b1f29;
      }
      #kingdom-devtools-root.is-collapsed .kdt-panel {
        display: none;
      }
      #kingdom-devtools-root.is-collapsed .kdt-reopen-btn {
        display: inline-flex;
      }
      .kdt-status {
        padding: 5px 8px;
        background: #141720;
        border-bottom: 1px solid #2b313e;
        font-size: 11px;
        color: #90e0ef;
        display: flex;
        justify-content: space-between;
      }
      .kdt-body {
        padding: 8px;
        display: flex;
        flex-direction: column;
        gap: 6px;
      }
      .kdt-section {
        font-size: 10px;
        text-transform: uppercase;
        color: #8d99ae;
        margin-top: 2px;
      }
      .kdt-grid-2 {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 5px;
      }
      .kdt-grid-4 {
        display: grid;
        grid-template-columns: repeat(4, 1fr);
        gap: 4px;
      }
      .kdt-btn {
        background: #252a34;
        color: #f1faee;
        border: 1px solid #495057;
        border-radius: 4px;
        padding: 6px 5px;
        font-family: inherit;
        font-size: 11px;
        font-weight: 700;
        cursor: pointer;
        text-align: center;
        transition: background 0.1s, border-color 0.1s;
      }
      .kdt-btn:hover {
        background: #333a48;
        border-color: #8d99ae;
      }
      .kdt-btn:active {
        transform: translateY(1px);
      }
      .kdt-btn.gold { border-color: #d49a2a; color: #ffd166; }
      .kdt-btn.win { border-color: #2d6a4f; color: #80ed99; }
      .kdt-btn.danger { border-color: #9b2226; color: #ff8fa3; }
      .kdt-btn.active {
        background: #1d4e89;
        border-color: #90e0ef;
        color: #ffffff;
      }
    `;
        document.head.appendChild(style);
    }

    _buildDOM() {
        this.root = document.createElement('div');
        this.root.id = 'kingdom-devtools-root';

        this.root.innerHTML = `
      <button type="button" class="kdt-reopen-btn" data-action="expand">🛠 DevTools</button>
      <div class="kdt-panel">
        <div class="kdt-header">
          <span>🛠 DEVTOOLS</span>
          <button type="button" class="kdt-toggle-btn" data-action="collapse" title="Réduire">—</button>
        </div>
        <div class="kdt-status" id="kdt-status">En attente...</div>
        <div class="kdt-body">
          <div class="kdt-section">Ressources</div>
          <div class="kdt-grid-2">
            <button type="button" class="kdt-btn gold" data-action="add-gold">+100 000 Gold</button>
            <button type="button" class="kdt-btn gold" data-action="add-crowns">+100 000 Crown</button>
          </div>

          <div class="kdt-section">Vitesse</div>
          <div class="kdt-grid-4">
            <button type="button" class="kdt-btn active" data-speed="1">x1</button>
            <button type="button" class="kdt-btn" data-speed="2">x2</button>
            <button type="button" class="kdt-btn" data-speed="4">x4</button>
            <button type="button" class="kdt-btn" data-speed="8">x8</button>
          </div>

          <div class="kdt-section">Survie & Partie</div>
          <button type="button" class="kdt-btn" id="kdt-god-btn" data-action="toggle-god">God Mode: OFF</button>
          <div class="kdt-grid-2">
            <button type="button" class="kdt-btn win" data-action="win-level">Win Level</button>
            <button type="button" class="kdt-btn danger" data-action="lose-level">Lose Level</button>
          </div>
          <button type="button" class="kdt-btn danger" data-action="reset-game">Reset Game</button>
        </div>
      </div>
    `;

        document.body.appendChild(this.root);
        this.statusEl = this.root.querySelector('#kdt-status');
        this.godBtn = this.root.querySelector('#kdt-god-btn');
        this.speedBtns = Array.from(this.root.querySelectorAll('[data-speed]'));
    }

    _bindEvents() {
        ['pointerdown', 'mousedown', 'click', 'wheel', 'touchstart'].forEach((evt) => {
            this.root.addEventListener(evt, (e) => e.stopPropagation());
        });

        this.root.addEventListener('click', (e) => {
            const speedBtn = e.target.closest('[data-speed]');
            if (speedBtn) {
                const speed = Number(speedBtn.dataset.speed) || 1;
                this._setSpeed(speed);
                return;
            }

            const btn = e.target.closest('[data-action]');
            if (!btn) return;
            this._handleAction(btn.dataset.action);
        });
    }

    _setSpeed(speed) {
        this.timeScale = speed;
        this.speedBtns.forEach((btn) => {
            btn.classList.toggle('active', Number(btn.dataset.speed) === speed);
        });

        const s = this.getSession();
        if (s) {
            s.timeScale = speed;
        }
        this._updateLoop();
    }

    _syncGodUI() {
        this.godBtn.textContent = `God Mode: ${this.godMode ? 'ON (Invincible)' : 'OFF'}`;
        this.godBtn.classList.toggle('active', this.godMode);
    }

    _applyStateToSession(s) {
        if (!s) return;
        s.timeScale = this.timeScale;
        s.godMode = this.godMode;
        if (this.godMode && !s.isOver) {
            s.king.hp = s.king.maxHp;
            s.king.hitFlash = 0;
            s.wall.hp = s.wall.maxHp;
            s.wall.hitFlash = 0;
            s.wall.gateFlash = 0;
        }
    }

    _handleAction(action) {
        const s = this.getSession();
        const meta = this._getMeta();

        switch (action) {
            case 'collapse':
                this.isCollapsed = true;
                this.root.classList.add('is-collapsed');
                break;

            case 'expand':
                this.isCollapsed = false;
                this.root.classList.remove('is-collapsed');
                break;

            case 'add-gold':
                if (s) {
                    s.coins += 100000;
                    s.addFloatingText(s.king.x, s.king.y - 50, '+100 000●', '#ffd166');
                }
                break;

            case 'add-crowns':
                if (meta && typeof meta.addCrowns === 'function') {
                    meta.addCrowns(100000);
                    if (s) {
                        s.addFloatingText(s.king.x, s.king.y - 72, '+100 000 Crown', '#fde047');
                    }
                }
                break;

            case 'toggle-god':
                this.godMode = !this.godMode;
                this._syncGodUI();
                this._applyStateToSession(s);
                if (s && this.godMode) {
                    s.addFloatingText(s.king.x, s.king.y - 50, 'GOD MODE ON', '#80ed99');
                }
                break;

            case 'win-level':
                if (s && !s.isOver) {
                    s._finishRun('victory');
                }
                break;

            case 'lose-level':
                if (s && !s.isOver) {
                    this.godMode = false;
                    s.godMode = false;
                    this._syncGodUI();
                    s.wall.hp = 0;
                    s._finishRun('defeat_wall');
                }
                break;

            case 'reset-game':
                try {
                    if (
                        window.CrazyGames &&
                        window.CrazyGames.SDK &&
                        window.CrazyGames.SDK.environment !== 'disabled' &&
                        window.CrazyGames.SDK.data
                    ) {
                        window.CrazyGames.SDK.data.clear();
                    }
                } catch (_) {
                    // Ignore en mode hors SDK
                }
                localStorage.clear();
                window.location.reload();
                break;
        }

        this._updateLoop();
    }

    _updateLoop() {
        const s = this.getSession();
        if (!s) {
            this.statusEl.innerHTML = `<span>Menu</span><span>x${this.timeScale}</span>`;
            return;
        }

        this._applyStateToSession(s);

        if (!this.isCollapsed) {
            this.statusEl.innerHTML = `<span>Lvl ${s.level} • Mobs: ${s.enemies.length}</span><span>x${this.timeScale}</span>`;
        }
    }

    destroy() {
        clearInterval(this._tickInterval);
        if (this.root) this.root.remove();
    }
}