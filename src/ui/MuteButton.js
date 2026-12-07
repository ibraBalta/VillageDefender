const STORAGE_KEY = 'kingdom_audio_muted';

export class MuteButton {
    /**
     * @param {Object} audio - Instance de ton gestionnaire audio
     */
    constructor(audio) {
        this.audio = audio;
        this.muted = localStorage.getItem(STORAGE_KEY) === 'true';
        this._savedGain = null;

        const existing = document.getElementById('kingdom-mute-btn');
        if (existing) existing.remove();

        this._captureInitialGain();
        this._wrapAudioMethods();
        this._injectStyles();
        this._buildButton();
        this._applyMuteState();
    }

    _captureInitialGain() {
        const gainParam = this.audio?.masterGain?.gain;
        if (gainParam && gainParam.value > 0.001) {
            this._savedGain = gainParam.value;
        } else if (typeof this.audio?.volume === 'number' && this.audio.volume > 0.001) {
            this._savedGain = this.audio.volume;
        } else {
            this._savedGain = 1;
        }
    }

    _wrapAudioMethods() {
        if (!this.audio || this.audio._muteBtnWrapped) return;
        this.audio._muteBtnWrapped = true;

        // 1. Bloque les play*() pendant le mute pour éviter l'empilement de nœuds WebAudio
        const proto = Object.getPrototypeOf(this.audio);
        const methodNames = new Set([
            ...Object.getOwnPropertyNames(this.audio),
            ...(proto ? Object.getOwnPropertyNames(proto) : [])
        ]);

        for (const name of methodNames) {
            if (name.startsWith('play') && typeof this.audio[name] === 'function') {
                const originalPlay = this.audio[name].bind(this.audio);
                this.audio[name] = (...args) => {
                    if (this.muted) return;
                    return originalPlay(...args);
                };
            }
        }

        // 2. Conserve le mute actif même quand syncMuteState() tourne à chaque frame
        if (typeof this.audio.syncMuteState === 'function') {
            const originalSync = this.audio.syncMuteState.bind(this.audio);
            this.audio.syncMuteState = () => {
                originalSync();
                if (this.muted) {
                    this._setAudioOutput(true);
                }
            };
        }
    }

    _injectStyles() {
        if (document.getElementById('kingdom-mute-style')) return;
        const style = document.createElement('style');
        style.id = 'kingdom-mute-style';
        style.textContent = `
      #kingdom-mute-btn {
        position: fixed;
        top: 10px;
        right: 12px;
        z-index: 99998;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 6px;
        height: 34px;
        padding: 0 10px;
        background: rgba(17, 19, 26, 0.94);
        color: #ffd166;
        border: 2px solid #5c677d;
        border-radius: 5px;
        font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
        font-size: 12px;
        font-weight: 800;
        cursor: pointer;
        user-select: none;
        box-shadow: 0 4px 12px rgba(0, 0, 0, 0.5);
        transition: background 0.12s, border-color 0.12s, transform 0.08s;
      }
      #kingdom-mute-btn:hover {
        background: #1b1f29;
        border-color: #ffd166;
      }
      #kingdom-mute-btn:active {
        transform: translateY(1px);
      }
      #kingdom-mute-btn.is-muted {
        color: #ff8fa3;
        border-color: #9b2226;
      }
      #kingdom-mute-btn.is-muted:hover {
        border-color: #ff8fa3;
      }
      #kingdom-mute-btn svg {
        width: 16px;
        height: 16px;
        fill: currentColor;
        flex-shrink: 0;
      }
    `;
        document.head.appendChild(style);
    }

    _buildButton() {
        this.btn = document.createElement('button');
        this.btn.id = 'kingdom-mute-btn';
        this.btn.type = 'button';

        ['pointerdown', 'mousedown', 'touchstart'].forEach((evt) => {
            this.btn.addEventListener(evt, (e) => e.stopPropagation());
        });

        this.btn.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            this.toggle();
        });

        document.body.appendChild(this.btn);
    }

    toggle() {
        this.muted = !this.muted;
        localStorage.setItem(STORAGE_KEY, String(this.muted));
        this._applyMuteState();
    }

    _applyMuteState() {
        this._setAudioOutput(this.muted);
        this._refreshVisual();
    }

    _setAudioOutput(silent) {
        if (!this.audio) return;

        if (typeof this.audio.setMuted === 'function') {
            this.audio.setMuted(silent);
        } else {
            if ('isMuted' in this.audio) this.audio.isMuted = silent;
            if ('muted' in this.audio) this.audio.muted = silent;
            if ('userMuted' in this.audio) this.audio.userMuted = silent;
        }

        const ctx = this.audio.ctx || this.audio.audioCtx || this.audio.context;
        const gainParam = this.audio.masterGain?.gain;

        if (gainParam && ctx) {
            const now = ctx.currentTime;
            if (!silent && gainParam.value > 0.001) {
                this._savedGain = gainParam.value;
            }
            gainParam.cancelScheduledValues(now);
            gainParam.setValueAtTime(gainParam.value, now);
            gainParam.linearRampToValueAtTime(silent ? 0 : (this._savedGain || 1), now + 0.015);
        } else if (gainParam) {
            gainParam.value = silent ? 0 : (this._savedGain || 1);
        }

        // Ne jamais suspendre ctx (évite l'accumulation des sons et le gros boum au resume)
        if (!silent && ctx && ctx.state === 'suspended') {
            ctx.resume().catch(() => {});
        }
    }

    _refreshVisual() {
        if (!this.btn) return;
        this.btn.classList.toggle('is-muted', this.muted);
        this.btn.title = this.muted ? 'Activer le son' : 'Couper le son';

        if (this.muted) {
            this.btn.innerHTML = `
        <svg viewBox="0 0 16 16" shape-rendering="crispEdges">
          <path d="M2 5h3l4-3v12l-4-3H2V5zm9 1l4 4m0-4l-4 4" stroke="currentColor" stroke-width="1.8" fill="none"/>
        </svg>
        <span>OFF</span>
      `;
        } else {
            this.btn.innerHTML = `
        <svg viewBox="0 0 16 16" shape-rendering="crispEdges">
          <path d="M2 5h3l4-3v12l-4-3H2V5zm9 1a3 3 0 0 1 0 4m2-6a6 6 0 0 1 0 8" stroke="currentColor" stroke-width="1.6" fill="none"/>
        </svg>
        <span>ON</span>
      `;
        }
    }

    destroy() {
        if (this.btn) this.btn.remove();
    }
}