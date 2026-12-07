export class DevTools {
    /**
     * @param {Object} options
     * @param {() => import('../world/GameSession.js').GameSession | null} options.getSession
     * @param {Object} [options.meta] - Instance MetaProgression (optionnel si session.meta existe)
     * @param {() => void} [options.onRestart] - Fonction pour relancer une partie proprement
     */
    constructor({ getSession, meta = null, onRestart = null } = {}) {
        this.getSession = typeof getSession === 'function' ? getSession : () => null;
        this.metaRef = meta;
        this.onRestart = onRestart;

        this.isCollapsed = false;
        this.godMode = false;

        const existing = document.getElementById('kingdom-devtools-root');
        if (existing) existing.remove();

        this._injectStyles();
        this._buildDOM();
        this._bindEvents();

        this._tickInterval = setInterval(() => this._updateLoop(), 200);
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
      }
      #kingdom-devtools-root * {
        box-sizing: border-box;
      }
      .kdt-panel {
        width: 248px;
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
      .kdt-grid {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 5px;
      }
      .kdt-btn {
        background: #252a34;
        color: #f1faee;
        border: 1px solid #495057;
        border-radius: 4px;
        padding: 5px 6px;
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
        <div class="kdt-status" id="kdt-status">En attente de partie...</div>
        <div class="kdt-body">
          <div class="kdt-section">Ressources & Survie</div>
          <div class="kdt-grid">
            <button type="button" class="kdt-btn gold" data-action="add-gold">+1000 Or</button>
            <button type="button" class="kdt-btn gold" data-action="add-crowns">+500 Couronnes</button>
            <button type="button" class="kdt-btn" data-action="heal-all">Soigner Tout</button>
            <button type="button" class="kdt-btn" id="kdt-god-btn" data-action="toggle-god">God Mode: OFF</button>
          </div>

          <div class="kdt-section">Vague & Combat</div>
          <div class="kdt-grid">
            <button type="button" class="kdt-btn" data-action="skip-time">+15s Vague</button>
            <button type="button" class="kdt-btn" data-action="spawn-boss">Spawn Boss</button>
            <button type="button" class="kdt-btn" data-action="kill-mobs">Tuer Mobs</button>
            <button type="button" class="kdt-btn win" data-action="win-level">Win Level</button>
          </div>

          <div class="kdt-section">Niveau & Sauvegarde</div>
          <div class="kdt-grid">
            <button type="button" class="kdt-btn" data-action="prev-level">Niveau -1</button>
            <button type="button" class="kdt-btn" data-action="next-level">Niveau +1</button>
            <button type="button" class="kdt-btn danger" data-action="lose-level">Lose Level</button>
            <button type="button" class="kdt-btn danger" data-action="restart-run">Restart Run</button>
          </div>
          <button type="button" class="kdt-btn danger" data-action="reset-save">Reset Game (Hard Reset)</button>
        </div>
      </div>
    `;

        document.body.appendChild(this.root);
        this.statusEl = this.root.querySelector('#kdt-status');
        this.godBtn = this.root.querySelector('#kdt-god-btn');
    }

    _bindEvents() {
        // Bloque la propagation vers le canvas du jeu
        ['pointerdown', 'mousedown', 'click', 'wheel', 'touchstart'].forEach((evt) => {
            this.root.addEventListener(evt, (e) => e.stopPropagation());
        });

        this.root.addEventListener('click', (e) => {
            const btn = e.target.closest('[data-action]');
            if (!btn) return;
            this._handleAction(btn.dataset.action);
        });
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
                    s.coins += 10000;
                    s.addFloatingText(s.king.x, s.king.y - 50, '+1000●', '#ffd166');
                }
                break;

            case 'add-crowns':
                if (meta && typeof meta.addCrowns === 'function') {
                    meta.addCrowns(50000);
                }
                break;

            case 'heal-all':
                if (s) {
                    s.king.hp = s.king.maxHp;
                    s.wall.hp = s.wall.maxHp;
                    s.addFloatingText(s.king.x, s.king.y - 50, 'MAX HP', '#80ed99');
                }
                break;

            case 'toggle-god':
                this.godMode = !this.godMode;
                this.godBtn.textContent = `God Mode: ${this.godMode ? 'ON' : 'OFF'}`;
                this.godBtn.classList.toggle('active', this.godMode);
                break;

            case 'skip-time':
                if (s && !s.isOver) {
                    s.time = Math.min(s.levelDuration, s.time + 15);
                }
                break;

            case 'spawn-boss':
                if (s && !s.isOver && !s.bossSpawned) {
                    s.time = s.levelDuration;
                }
                break;

            case 'kill-mobs':
                if (s && !s.isOver) {
                    for (let i = s.enemies.length - 1; i >= 0; i--) {
                        s._damageEnemy(s.enemies[i], 999999, true);
                    }
                }
                break;

            case 'win-level':
                if (s && !s.isOver) {
                    s._finishRun('victory');
                }
                break;

            case 'lose-level':
                if (s && !s.isOver) {
                    s.wall.hp = 0;
                    s._finishRun('defeat_wall');
                }
                break;

            case 'prev-level':
                if (meta && meta.data) {
                    meta.data.currentLevel = Math.max(1, (meta.data.currentLevel || 1) - 1);
                    if (typeof meta.save === 'function') meta.save();
                    this._triggerRestart(s);
                }
                break;

            case 'next-level':
                if (meta && meta.data) {
                    meta.data.currentLevel = (meta.data.currentLevel || 1) + 1;
                    if (typeof meta.save === 'function') meta.save();
                    this._triggerRestart(s);
                }
                break;

            case 'restart-run':
                this._triggerRestart(s);
                break;

            case 'reset-save':
                localStorage.clear();
                window.location.reload();
                break;
        }

        this._updateLoop();
    }

    _triggerRestart(session) {
        if (typeof this.onRestart === 'function') {
            this.onRestart();
        } else if (session && typeof session.reset === 'function') {
            session.reset();
        }
    }

    _updateLoop() {
        const s = this.getSession();
        if (!s) {
            this.statusEl.textContent = 'Menu / Hors partie';
            return;
        }

        if (this.godMode && !s.isOver) {
            s.king.hp = s.king.maxHp;
            s.wall.hp = s.wall.maxHp;
        }

        if (!this.isCollapsed) {
            const rem = Math.max(0, Math.ceil(s.levelDuration - s.time));
            this.statusEl.innerHTML = `<span>Lvl ${s.level} • ${s.bossSpawned ? 'BOSS' : rem + 's'}</span><span>Mobs: ${s.enemies.length}</span>`;
        }
    }

    destroy() {
        clearInterval(this._tickInterval);
        if (this.root) this.root.remove();
    }
}