import { cgSDK } from '../sdk/crazygames.js';

export class InputManager {
    constructor(canvas, onFirstAction, onPointerClickLogical) {
        this.canvas = canvas;
        this.onFirstAction = onFirstAction;
        this.onPointerClickLogical = onPointerClickLogical;
        this.keys = new Set();
        this.dashRequested = false;
        this.buildHotkey = null;
        this.hasInteracted = false;

        this.deviceType = cgSDK.getDeviceType();
        this.isTouchDevice = this.deviceType !== 'desktop';

        this.joystick = {
            active: false,
            touchId: null,
            originX: 0,
            originY: 0,
            dx: 0,
            dy: 0,
            maxRadius: 55
        };

        this._bindEvents();
    }

    _notifyInteraction() {
        if (!this.hasInteracted) {
            this.hasInteracted = true;
            if (this.onFirstAction) this.onFirstAction();
        }
    }

    _clientToLogical(clientX, clientY) {
        const rect = this.canvas.getBoundingClientRect();
        const x = ((clientX - rect.left) / rect.width) * 1280;
        const y = ((clientY - rect.top) / rect.height) * 720;
        return { x, y };
    }

    _bindEvents() {
        window.addEventListener('keydown', (e) => {
            if (e.code === 'Escape' || ((e.ctrlKey || e.metaKey) && e.code === 'KeyW')) {
                return;
            }

            const movementCodes = [
                'KeyW', 'KeyZ', 'ArrowUp',
                'KeyS', 'ArrowDown',
                'KeyA', 'KeyQ', 'ArrowLeft',
                'KeyD', 'ArrowRight'
            ];

            if (movementCodes.includes(e.code)) {
                e.preventDefault();
                this.keys.add(e.code);
                this._notifyInteraction();
            } else if (e.code === 'Space') {
                e.preventDefault();
                this.dashRequested = true;
                this._notifyInteraction();
            } else if (['Digit1', 'Digit2', 'Digit3', 'Digit4'].includes(e.code)) {
                this.buildHotkey = Number(e.code.replace('Digit', '')) - 1;
                this._notifyInteraction();
            }
        });

        window.addEventListener('keyup', (e) => {
            this.keys.delete(e.code);
        });

        window.addEventListener('blur', () => {
            this.keys.clear();
        });

        if (!this.isTouchDevice) {
            this.canvas.addEventListener('mousedown', (e) => {
                if (e.button !== 0) return;
                this._notifyInteraction();
                const pos = this._clientToLogical(e.clientX, e.clientY);
                const consumedByUI = this.onPointerClickLogical ? this.onPointerClickLogical(pos.x, pos.y) : false;
                if (!consumedByUI) {
                    this.dashRequested = true;
                }
            });
        } else {
            this._bindTouchEvents();
        }
    }

    _bindTouchEvents() {
        this.canvas.addEventListener('touchstart', (e) => {
            e.preventDefault();
            this._notifyInteraction();
            const rect = this.canvas.getBoundingClientRect();

            for (const touch of e.changedTouches) {
                const pos = this._clientToLogical(touch.clientX, touch.clientY);
                const consumedByUI = this.onPointerClickLogical ? this.onPointerClickLogical(pos.x, pos.y) : false;
                if (consumedByUI) continue;

                const relX = touch.clientX - rect.left;
                if (relX < rect.width * 0.5 && !this.joystick.active) {
                    this.joystick.active = true;
                    this.joystick.touchId = touch.identifier;
                    this.joystick.originX = touch.clientX;
                    this.joystick.originY = touch.clientY;
                    this.joystick.dx = 0;
                    this.joystick.dy = 0;
                } else {
                    this.dashRequested = true;
                }
            }
        }, { passive: false });

        this.canvas.addEventListener('touchmove', (e) => {
            e.preventDefault();
            if (!this.joystick.active) return;

            for (const touch of e.changedTouches) {
                if (touch.identifier === this.joystick.touchId) {
                    const rawDx = touch.clientX - this.joystick.originX;
                    const rawDy = touch.clientY - this.joystick.originY;
                    const dist = Math.hypot(rawDx, rawDy);
                    const clamped = Math.min(dist, this.joystick.maxRadius);
                    const angle = Math.atan2(rawDy, rawDx);

                    this.joystick.dx = dist > 4 ? (Math.cos(angle) * clamped) / this.joystick.maxRadius : 0;
                    this.joystick.dy = dist > 4 ? (Math.sin(angle) * clamped) / this.joystick.maxRadius : 0;
                }
            }
        }, { passive: false });

        const endTouch = (e) => {
            for (const touch of e.changedTouches) {
                if (touch.identifier === this.joystick.touchId) {
                    this.joystick.active = false;
                    this.joystick.touchId = null;
                    this.joystick.dx = 0;
                    this.joystick.dy = 0;
                }
            }
        };

        this.canvas.addEventListener('touchend', endTouch);
        this.canvas.addEventListener('touchcancel', endTouch);
    }

    getMoveVector() {
        if (this.isTouchDevice && this.joystick.active) {
            return { x: this.joystick.dx, y: this.joystick.dy };
        }

        let x = 0;
        let y = 0;

        if (this.keys.has('KeyA') || this.keys.has('KeyQ') || this.keys.has('ArrowLeft')) x -= 1;
        if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) x += 1;
        if (this.keys.has('KeyW') || this.keys.has('KeyZ') || this.keys.has('ArrowUp')) y -= 1;
        if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) y += 1;

        if (x !== 0 && y !== 0) {
            const inv = 1 / Math.SQRT2;
            x *= inv;
            y *= inv;
        }

        return { x, y };
    }

    consumeDash() {
        if (this.dashRequested) {
            this.dashRequested = false;
            return true;
        }
        return false;
    }

    consumeBuildHotkey() {
        const key = this.buildHotkey;
        this.buildHotkey = null;
        return key;
    }
}