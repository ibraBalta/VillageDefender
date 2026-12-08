import { cgSDK } from '../sdk/crazygames.js';

const VOICE_LIMITS = {
    hit: { maxVoices: 4, minInterval: 0.045 },
    sword: { maxVoices: 3, minInterval: 0.065 },
    arrow: { maxVoices: 3, minInterval: 0.075 },
    coin: { maxVoices: 4, minInterval: 0.045 },
    explosion: { maxVoices: 2, minInterval: 0.09 }
};

export class AudioSynth {
    constructor() {
        this.ctx = null;
        this.masterGain = null;
        this.combatBus = null;
        this.priorityBus = null;
        this.compressor = null;
        this.noiseBuffer = null;
        this.isMuted = false;

        // Suivi anti-spam et densité de bataille
        this.lastTriggerTime = {};
        this.activeVoices = {
            hit: 0,
            sword: 0,
            arrow: 0,
            coin: 0,
            explosion: 0
        };
        this.recentCombatEvents = [];
    }

    unlock() {
        if (!this.ctx) {
            const AudioCtx = window.AudioContext || window.webkitAudioContext;
            if (!AudioCtx) return;
            this.ctx = new AudioCtx();

            this.masterGain = this.ctx.createGain();
            this.combatBus = this.ctx.createGain();
            this.priorityBus = this.ctx.createGain();

            // Filtre anti-fatigue auditive sur le bus de combat (coupe les aigus stridents en 50v50)
            const combatLowpass = this.ctx.createBiquadFilter();
            combatLowpass.type = 'lowpass';
            combatLowpass.frequency.setValueAtTime(4400, this.ctx.currentTime);
            combatLowpass.Q.setValueAtTime(0.7, this.ctx.currentTime);

            this.combatBus.gain.setValueAtTime(0.82, this.ctx.currentTime);
            this.priorityBus.gain.setValueAtTime(1.0, this.ctx.currentTime);

            // Limiteur doux en sortie pour éviter tout écrêtage sans effet de pompage
            this.compressor = this.ctx.createDynamicsCompressor();
            this.compressor.threshold.setValueAtTime(-14, this.ctx.currentTime);
            this.compressor.knee.setValueAtTime(12, this.ctx.currentTime);
            this.compressor.ratio.setValueAtTime(10, this.ctx.currentTime);
            this.compressor.attack.setValueAtTime(0.002, this.ctx.currentTime);
            this.compressor.release.setValueAtTime(0.12, this.ctx.currentTime);

            this.combatBus.connect(combatLowpass);
            combatLowpass.connect(this.masterGain);
            this.priorityBus.connect(this.masterGain);

            this.masterGain.connect(this.compressor);
            this.compressor.connect(this.ctx.destination);

            this.noiseBuffer = this._createNoiseBuffer();
        }

        if (this.ctx.state === 'suspended') {
            this.ctx.resume();
        }
        this.syncMuteState();
    }

    _createNoiseBuffer() {
        const length = this.ctx.sampleRate * 2;
        const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
        const data = buffer.getChannelData(0);
        let lastOut = 0;
        for (let i = 0; i < length; i++) {
            const white = Math.random() * 2 - 1;
            data[i] = (lastOut + 0.12 * white) / 1.12;
            lastOut = data[i];
            data[i] *= 2.2;
        }
        return buffer;
    }

    _canPlay() {
        return Boolean(this.ctx && !this.isMuted && !cgSDK.shouldMuteAudio());
    }

    /**
     * Réserve un slot de polyphonie et calcule le facteur d'atténuation selon la densité du combat.
     * Retourne null si le quota est atteint pour éviter la bouillie sonore.
     */
    _acquireVoice(category, duration) {
        const now = this.ctx.currentTime;
        const rule = VOICE_LIMITS[category];
        if (!rule) return 1;

        const last = this.lastTriggerTime[category] || 0;
        if (now - last < rule.minInterval) return null;

        const currentCount = this.activeVoices[category] || 0;
        if (currentCount >= rule.maxVoices) return null;

        this.lastTriggerTime[category] = now;
        this.activeVoices[category] = currentCount + 1;

        // Libère le slot à la fin du son
        setTimeout(() => {
            if (this.activeVoices[category] > 0) {
                this.activeVoices[category] -= 1;
            }
        }, Math.ceil(duration * 1000) + 15);

        // Fenêtre glissante sur 250 ms pour mesurer l'intensité de la bataille
        this.recentCombatEvents.push(now);
        while (this.recentCombatEvents.length > 0 && now - this.recentCombatEvents[0] > 0.25) {
            this.recentCombatEvents.shift();
        }

        const density = this.recentCombatEvents.length;
        const crowdScale = 1 / (1 + Math.max(0, density - 2) * 0.14);
        const voiceScale = 1 / Math.sqrt(currentCount + 1);

        return Math.max(0.28, crowdScale * voiceScale);
    }

    _playNoise({
                   startTime,
                   duration,
                   filterType = 'bandpass',
                   freqStart = 1000,
                   freqEnd = 400,
                   q = 1.5,
                   gainPeak = 0.25,
                   attack = 0.008,
                   destination = null
               }) {
        if (!this.noiseBuffer) return;
        const targetBus = destination || this.combatBus;

        const src = this.ctx.createBufferSource();
        src.buffer = this.noiseBuffer;
        src.loop = true;

        const filter = this.ctx.createBiquadFilter();
        filter.type = filterType;
        filter.Q.setValueAtTime(q, startTime);
        filter.frequency.setValueAtTime(Math.max(20, freqStart), startTime);
        if (freqEnd !== freqStart) {
            filter.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), startTime + duration);
        }

        const gain = this.ctx.createGain();
        gain.gain.setValueAtTime(0.0001, startTime);
        gain.gain.linearRampToValueAtTime(Math.max(0.0002, gainPeak), startTime + attack);
        gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

        src.connect(filter);
        filter.connect(gain);
        gain.connect(targetBus);

        src.onended = () => {
            src.disconnect();
            filter.disconnect();
            gain.disconnect();
        };

        src.start(startTime, Math.random() * 1.2, duration + 0.02);
        src.stop(startTime + duration + 0.02);
    }

    syncMuteState() {
        if (!this.masterGain || !this.ctx) return;
        const sdkMuted = cgSDK.shouldMuteAudio();
        const targetGain = sdkMuted || this.isMuted ? 0 : 0.44;
        this.masterGain.gain.setTargetAtTime(targetGain, this.ctx.currentTime, 0.015);
    }

    /**
     * Coup d'épée : souffle d'air fendu + corps grave léger
     */
    playSwordSlash() {
        if (!this._canPlay()) return;
        const scale = this._acquireVoice('sword', 0.13);
        if (scale === null) return;

        const now = this.ctx.currentTime;
        const jitter = 0.92 + Math.random() * 0.16;

        this._playNoise({
            startTime: now,
            duration: 0.12,
            filterType: 'bandpass',
            freqStart: 1350 * jitter,
            freqEnd: 320 * jitter,
            q: 2.0,
            gainPeak: 0.28 * scale,
            attack: 0.01,
            destination: this.combatBus
        });

        const bodyOsc = this.ctx.createOscillator();
        const bodyGain = this.ctx.createGain();
        bodyOsc.type = 'triangle';
        bodyOsc.frequency.setValueAtTime(165 * jitter, now);
        bodyOsc.frequency.exponentialRampToValueAtTime(55, now + 0.1);
        bodyGain.gain.setValueAtTime(0.18 * scale, now);
        bodyGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.11);

        bodyOsc.connect(bodyGain);
        bodyGain.connect(this.combatBus);
        bodyOsc.onended = () => {
            bodyOsc.disconnect();
            bodyGain.disconnect();
        };
        bodyOsc.start(now);
        bodyOsc.stop(now + 0.11);
    }

    /**
     * Impact physique : coup sourd contrôlé + craquement court
     */
    playHit(pitchBoost = 1) {
        if (!this._canPlay()) return;
        const scale = this._acquireVoice('hit', 0.095);
        if (scale === null) return;

        const now = this.ctx.currentTime;
        const jitter = (0.9 + Math.random() * 0.2) * pitchBoost;

        const thudOsc = this.ctx.createOscillator();
        const thudGain = this.ctx.createGain();
        thudOsc.type = 'sine';
        thudOsc.frequency.setValueAtTime(132 * Math.min(1.35, jitter), now);
        thudOsc.frequency.exponentialRampToValueAtTime(40, now + 0.085);
        thudGain.gain.setValueAtTime(0.28 * scale, now);
        thudGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.09);

        thudOsc.connect(thudGain);
        thudGain.connect(this.combatBus);
        thudOsc.onended = () => {
            thudOsc.disconnect();
            thudGain.disconnect();
        };
        thudOsc.start(now);
        thudOsc.stop(now + 0.095);

        this._playNoise({
            startTime: now,
            duration: 0.055,
            filterType: 'bandpass',
            freqStart: 780 * jitter,
            freqEnd: 290,
            q: 1.7,
            gainPeak: 0.2 * scale,
            attack: 0.003,
            destination: this.combatBus
        });
    }

    /**
     * Tir d'archer : corde sèche et discrète (évite le sifflement aigu en masse)
     */
    playArrowShoot() {
        if (!this._canPlay()) return;
        const scale = this._acquireVoice('arrow', 0.07);
        if (scale === null) return;

        const now = this.ctx.currentTime;
        const jitter = 0.92 + Math.random() * 0.16;

        const stringOsc = this.ctx.createOscillator();
        const stringGain = this.ctx.createGain();
        stringOsc.type = 'triangle';
        stringOsc.frequency.setValueAtTime(240 * jitter, now);
        stringOsc.frequency.exponentialRampToValueAtTime(110 * jitter, now + 0.06);
        stringGain.gain.setValueAtTime(0.11 * scale, now);
        stringGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.065);

        stringOsc.connect(stringGain);
        stringGain.connect(this.combatBus);
        stringOsc.onended = () => {
            stringOsc.disconnect();
            stringGain.disconnect();
        };
        stringOsc.start(now);
        stringOsc.stop(now + 0.07);

        this._playNoise({
            startTime: now + 0.006,
            duration: 0.05,
            filterType: 'bandpass',
            freqStart: 1650 * jitter,
            freqEnd: 850 * jitter,
            q: 2.4,
            gainPeak: 0.065 * scale,
            attack: 0.006,
            destination: this.combatBus
        });
    }

    /**
     * Explosion (Saboteur / Boss) : sub-basse ronde + grondement filtré
     */
    playExplosion() {
        if (!this._canPlay()) return;
        const scale = this._acquireVoice('explosion', 0.45);
        if (scale === null) return;

        const now = this.ctx.currentTime;

        const subOsc = this.ctx.createOscillator();
        const subGain = this.ctx.createGain();
        subOsc.type = 'sine';
        subOsc.frequency.setValueAtTime(98, now);
        subOsc.frequency.exponentialRampToValueAtTime(26, now + 0.42);
        subGain.gain.setValueAtTime(0.42 * scale, now);
        subGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.44);

        subOsc.connect(subGain);
        subGain.connect(this.combatBus);
        subOsc.onended = () => {
            subOsc.disconnect();
            subGain.disconnect();
        };
        subOsc.start(now);
        subOsc.stop(now + 0.45);

        this._playNoise({
            startTime: now,
            duration: 0.46,
            filterType: 'lowpass',
            freqStart: 950,
            freqEnd: 110,
            q: 1.1,
            gainPeak: 0.38 * scale,
            attack: 0.006,
            destination: this.combatBus
        });
    }

    /**
     * Pièce d'or : tintement doux et plafonné lors des ramassages de masse
     */
    playCoin(combo = 0) {
        if (!this._canPlay()) return;
        const scale = this._acquireVoice('coin', 0.14);
        if (scale === null) return;

        const now = this.ctx.currentTime;
        const notes = [1, 1.06, 1.125, 1.25, 1.335, 1.5];
        const mult = notes[combo % notes.length];

        const partials = [
            { freq: 1560 * mult, gain: 0.11 * scale, dur: 0.14 },
            { freq: 2340 * mult, gain: 0.06 * scale, dur: 0.1 }
        ];

        partials.forEach((p) => {
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(p.freq, now);
            gain.gain.setValueAtTime(p.gain, now);
            gain.gain.exponentialRampToValueAtTime(0.0001, now + p.dur);

            osc.connect(gain);
            gain.connect(this.priorityBus);
            osc.onended = () => {
                osc.disconnect();
                gain.disconnect();
            };
            osc.start(now);
            osc.stop(now + p.dur + 0.01);
        });
    }

    /**
     * Charge du destrier (Prioritaire : toujours lisible en pleine bataille)
     */
    playDash() {
        if (!this._canPlay()) return;
        const now = this.ctx.currentTime;

        this._playNoise({
            startTime: now,
            duration: 0.2,
            filterType: 'bandpass',
            freqStart: 260,
            freqEnd: 820,
            q: 1.6,
            gainPeak: 0.28,
            attack: 0.025,
            destination: this.priorityBus
        });

        [0, 0.055].forEach((offset, idx) => {
            const hoof = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            hoof.type = 'sine';
            hoof.frequency.setValueAtTime(idx === 0 ? 125 : 148, now + offset);
            hoof.frequency.exponentialRampToValueAtTime(42, now + offset + 0.07);
            gain.gain.setValueAtTime(0.28, now + offset);
            gain.gain.exponentialRampToValueAtTime(0.0001, now + offset + 0.075);

            hoof.connect(gain);
            gain.connect(this.priorityBus);
            hoof.onended = () => {
                hoof.disconnect();
                gain.disconnect();
            };
            hoof.start(now + offset);
            hoof.stop(now + offset + 0.08);
        });
    }

    /**
     * Construction / Amélioration / Spawn de vague (Prioritaire)
     */
    playBuild() {
        if (!this._canPlay()) return;
        const now = this.ctx.currentTime;

        this._playNoise({
            startTime: now,
            duration: 0.055,
            filterType: 'bandpass',
            freqStart: 620,
            freqEnd: 240,
            q: 2.2,
            gainPeak: 0.26,
            attack: 0.003,
            destination: this.priorityBus
        });

        const notes = [293.66, 440.0, 587.33];
        notes.forEach((freq, idx) => {
            const t = now + idx * 0.05;
            const osc = this.ctx.createOscillator();
            const filter = this.ctx.createBiquadFilter();
            const gain = this.ctx.createGain();

            osc.type = 'triangle';
            osc.frequency.setValueAtTime(freq, t);

            filter.type = 'lowpass';
            filter.frequency.setValueAtTime(1300, t);
            filter.frequency.exponentialRampToValueAtTime(460, t + 0.22);

            gain.gain.setValueAtTime(0.0001, t);
            gain.gain.linearRampToValueAtTime(0.18, t + 0.012);
            gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.23);

            osc.connect(filter);
            filter.connect(gain);
            gain.connect(this.priorityBus);
            osc.onended = () => {
                osc.disconnect();
                filter.disconnect();
                gain.disconnect();
            };
            osc.start(t);
            osc.stop(t + 0.24);
        });
    }

    /**
     * Cor de guerre du Boss (Prioritaire)
     */
    playBossHorn() {
        if (!this._canPlay()) return;
        const now = this.ctx.currentTime;
        const dur = 1.25;

        const filter = this.ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.Q.setValueAtTime(3.0, now);
        filter.frequency.setValueAtTime(130, now);
        filter.frequency.linearRampToValueAtTime(520, now + 0.24);
        filter.frequency.exponentialRampToValueAtTime(210, now + dur);

        const masterHornGain = this.ctx.createGain();
        masterHornGain.gain.setValueAtTime(0.0001, now);
        masterHornGain.gain.linearRampToValueAtTime(0.42, now + 0.18);
        masterHornGain.gain.setValueAtTime(0.38, now + 0.75);
        masterHornGain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

        filter.connect(masterHornGain);
        masterHornGain.connect(this.priorityBus);

        const voices = [
            { base: 73.42, detune: -6, type: 'sawtooth' },
            { base: 73.42, detune: 7, type: 'sawtooth' },
            { base: 110.0, detune: 0, type: 'triangle' }
        ];

        voices.forEach((v) => {
            const osc = this.ctx.createOscillator();
            osc.type = v.type;
            osc.detune.setValueAtTime(v.detune, now);
            osc.frequency.setValueAtTime(v.base * 0.93, now);
            osc.frequency.linearRampToValueAtTime(v.base, now + 0.16);
            osc.frequency.linearRampToValueAtTime(v.base * 0.97, now + dur);
            osc.connect(filter);
            osc.onended = () => osc.disconnect();
            osc.start(now);
            osc.stop(now + dur + 0.02);
        });

        this._playNoise({
            startTime: now,
            duration: 0.45,
            filterType: 'bandpass',
            freqStart: 280,
            freqEnd: 190,
            q: 2.5,
            gainPeak: 0.14,
            attack: 0.08,
            destination: this.priorityBus
        });
    }

    /**
     * Fanfare de victoire royale (Prioritaire)
     */
    playVictory() {
        if (!this._canPlay()) return;
        const now = this.ctx.currentTime;

        const fanfare = [
            { freq: 293.66, time: 0.0, dur: 0.22, vol: 0.22 },
            { freq: 369.99, time: 0.13, dur: 0.22, vol: 0.22 },
            { freq: 440.0, time: 0.26, dur: 0.24, vol: 0.24 },
            { freq: 587.33, time: 0.4, dur: 0.65, vol: 0.28 },
            { freq: 440.0, time: 0.4, dur: 0.65, vol: 0.16 },
            { freq: 293.66, time: 0.4, dur: 0.65, vol: 0.18 }
        ];

        fanfare.forEach((n) => {
            const t = now + n.time;
            const osc = this.ctx.createOscillator();
            const filter = this.ctx.createBiquadFilter();
            const gain = this.ctx.createGain();

            osc.type = 'sawtooth';
            osc.frequency.setValueAtTime(n.freq, t);

            filter.type = 'lowpass';
            filter.Q.setValueAtTime(1.8, t);
            filter.frequency.setValueAtTime(520, t);
            filter.frequency.linearRampToValueAtTime(2000, t + 0.06);
            filter.frequency.exponentialRampToValueAtTime(760, t + n.dur);

            gain.gain.setValueAtTime(0.0001, t);
            gain.gain.linearRampToValueAtTime(n.vol, t + 0.025);
            gain.gain.exponentialRampToValueAtTime(0.0001, t + n.dur);

            osc.connect(filter);
            filter.connect(gain);
            gain.connect(this.priorityBus);
            osc.onended = () => {
                osc.disconnect();
                filter.disconnect();
                gain.disconnect();
            };
            osc.start(t);
            osc.stop(t + n.dur + 0.02);
        });
    }
}