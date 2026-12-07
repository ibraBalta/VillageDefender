class CrazyGamesService {
    constructor() {
        this.isReady = false;
        this.isEnabled = false;
        this.environment = 'disabled';
        this.isGameplayActive = false;
    }

    async init() {
        if (!window.CrazyGames || !window.CrazyGames.SDK) {
            this.environment = 'disabled';
            this.isReady = true;
            return false;
        }

        try {
            await window.CrazyGames.SDK.init();
            this.environment = window.CrazyGames.SDK.environment; // "crazygames" | "local" | "disabled"
            this.isEnabled = this.environment !== 'disabled';
            this.isReady = true;
            return this.isEnabled;
        } catch (err) {
            console.warn('[CG SDK] Init fallback:', err);
            this.environment = 'disabled';
            this.isEnabled = false;
            this.isReady = true;
            return false;
        }
    }

    // --- Cycle de vie Gameplay ---
    gameplayStart() {
        if (!this.isEnabled || this.isGameplayActive) return;
        window.CrazyGames.SDK.game.gameplayStart();
        this.isGameplayActive = true;
    }

    gameplayStop() {
        if (!this.isEnabled || !this.isGameplayActive) return;
        window.CrazyGames.SDK.game.gameplayStop();
        this.isGameplayActive = false;
    }

    happytime() {
        if (!this.isEnabled) return;
        window.CrazyGames.SDK.game.happytime();
    }

    // --- Paramètres système & appareil ---
    shouldMuteAudio() {
        if (!this.isEnabled) return false;
        return Boolean(window.CrazyGames.SDK.game.settings?.muteAudio);
    }

    getDeviceType() {
        if (!this.isEnabled) return 'desktop';
        return window.CrazyGames.SDK.user.systemInfo?.device?.type || 'desktop';
    }

    getLocale() {
        if (!this.isEnabled) return 'en';
        const raw = window.CrazyGames.SDK.user.systemInfo?.locale || 'en';
        return raw.split('-')[0].toLowerCase();
    }

    // --- Sauvegarde Cloud (avec fallback local) ---
    saveData(key, valueObj) {
        const serialized = JSON.stringify(valueObj);
        if (this.isEnabled) {
            window.CrazyGames.SDK.data.setItem(key, serialized);
        } else {
            localStorage.setItem(key, serialized);
        }
    }

    loadData(key, defaultValue = null) {
        try {
            const raw = this.isEnabled
                ? window.CrazyGames.SDK.data.getItem(key)
                : localStorage.getItem(key);
            return raw ? JSON.parse(raw) : defaultValue;
        } catch {
            return defaultValue;
        }
    }

    // --- Chiffrement AES-GCM Leaderboard ---
    async encryptScore(score, encryptionKeyBase64) {
        const iv = window.crypto.getRandomValues(new Uint8Array(12));
        const keyBytes = Uint8Array.from(atob(encryptionKeyBase64), c => c.charCodeAt(0));
        const cryptoKey = await window.crypto.subtle.importKey(
            'raw',
            keyBytes,
            { name: 'AES-GCM', iv },
            false,
            ['encrypt']
        );
        const encrypted = await window.crypto.subtle.encrypt(
            { name: 'AES-GCM', iv },
            cryptoKey,
            new TextEncoder().encode(score.toString())
        );
        const combined = new Uint8Array(iv.length + encrypted.byteLength);
        combined.set(iv);
        combined.set(new Uint8Array(encrypted), iv.length);
        return btoa(String.fromCharCode(...combined));
    }
}

export const cgSDK = new CrazyGamesService();