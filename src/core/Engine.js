export class Engine {
    constructor(canvas, updateFn, renderFn) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d', { alpha: false });
        this.updateFn = updateFn;
        this.renderFn = renderFn;

        // Résolution logique 16:9 standard
        this.logicalWidth = 1280;
        this.logicalHeight = 720;

        this.lastTimestamp = 0;
        this.running = false;
        this._loop = this._loop.bind(this);
        this._handleResize = this._handleResize.bind(this);

        window.addEventListener('resize', this._handleResize);
        this._handleResize();
    }

    _handleResize() {
        const parent = this.canvas.parentElement;
        const availW = parent ? parent.clientWidth : window.innerWidth;
        const availH = parent ? parent.clientHeight : window.innerHeight;

        const targetRatio = this.logicalWidth / this.logicalHeight;
        let displayW = availW;
        let displayH = availW / targetRatio;

        if (displayH > availH) {
            displayH = availH;
            displayW = availH * targetRatio;
        }

        // Plafonner DPR à 2 pour préserver les FPS sur Chromebook
        const dpr = Math.min(window.devicePixelRatio || 1, 2);

        this.canvas.style.width = `${Math.floor(displayW)}px`;
        this.canvas.style.height = `${Math.floor(displayH)}px`;
        this.canvas.width = Math.floor(this.logicalWidth * dpr);
        this.canvas.height = Math.floor(this.logicalHeight * dpr);

        this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    start() {
        if (this.running) return;
        this.running = true;
        this.lastTimestamp = performance.now();
        requestAnimationFrame(this._loop);
    }

    stop() {
        this.running = false;
    }

    _loop(now) {
        if (!this.running) return;

        // Delta time borné à 50 ms pour éviter les sauts physiques lors d'un changement d'onglet
        const dt = Math.min((now - this.lastTimestamp) / 1000, 0.05);
        this.lastTimestamp = now;

        this.updateFn(dt);
        this.renderFn(this.ctx);

        requestAnimationFrame(this._loop);
    }
}