import { cgSDK } from '../sdk/crazygames.js';

export class AudioSynth {
    constructor() {
        this.ctx = null;
        this.masterGain = null;
        this.compressor = null;
        this.noiseBuffer = null;
        this.isMuted = false;
    }

    unlock() {
        if (!this.ctx) {
            const AudioCtx = window.AudioContext || window.webkitAudioContext;
            if (!AudioCtx) return;
            this.ctx = new AudioCtx();

            this.masterGain = this.ctx.createGain();
            this.compressor = this.ctx.createDynamicsCompressor();
            this.compressor.threshold.setValueAtTime(-16, this.ctx.currentTime);
            this.compressor.knee.setValueAtTime(18, this.ctx.currentTime);
            this.compressor.ratio.setValueAtTime(6, this.ctx.currentTime);
            this.compressor.attack.setValueAtTime(0.004, this.ctx.currentTime);
            this.compressor.release.setValueAtTime(0.16, this.ctx.currentTime);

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
            // Légère coloration naturelle pour éviter le souffle numérique trop agressif
            data[i] = (lastOut + 0.12 * white) / 1.12;
            lastOut = data[i];
            data[i] *= 2.4;
        }
        return buffer;
    }

    _canPlay() {
        return Boolean(this.ctx && !this.isMuted && !cgSDK.shouldMuteAudio());
    }

    _playNoise({
                   startTime,
                   duration,
                   filterType = 'bandpass',
                   freqStart = 1000,
                   freqEnd = 400,
                   q = 1.5,
                   gainPeak = 0.25,
                   attack = 0.008
               }) {
        if (!this.noiseBuffer) return;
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
        gain.gain.linearRampToValueAtTime(gainPeak, startTime + attack);
        gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

        src.connect(filter);
        filter.connect(gain);
        gain.connect(this.masterGain);

        src.start(startTime, Math.random() * 1.2, duration + 0.02);
        src.stop(startTime + duration + 0.02);
    }

    syncMuteState() {
        if (!this.masterGain || !this.ctx) return;
        const sdkMuted = cgSDK.shouldMuteAudio();
        const targetGain = sdkMuted || this.isMuted ? 0 : 0.42;
        this.masterGain.gain.setTargetAtTime(targetGain, this.ctx.currentTime, 0.015);
    }

    /**
     * Coup d'épée : souffle d'air fendu + reflet métallique d'acier
     */
    playSwordSlash() {
        if (!this._canPlay()) return;
        const now = this.ctx.currentTime;
        const jitter = 0.94 + Math.random() * 0.12;

        // 1. Souffle d'air de la lame
        this._playNoise({
            startTime: now,
            duration: 0.14,
            filterType: 'bandpass',
            freqStart: 1550 * jitter,
            freqEnd: 340 * jitter,
            q: 2.1,
            gainPeak: 0.42,
            attack: 0.012
        });

        // 2. Poids du mouvement (corps grave très court)
        const bodyOsc = this.ctx.createOscillator();
        const bodyGain = this.ctx.createGain();
        bodyOsc.type = 'triangle';
        bodyOsc.frequency.setValueAtTime(175 * jitter, now);
        bodyOsc.frequency.exponentialRampToValueAtTime(58, now + 0.11);
        bodyGain.gain.setValueAtTime(0.24, now);
        bodyGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.12);
        bodyOsc.connect(bodyGain);
        bodyGain.connect(this.masterGain);
        bodyOsc.start(now);
        bodyOsc.stop(now + 0.12);

        // 3. Reflet d'acier subtil
        const steelOsc = this.ctx.createOscillator();
        const steelGain = this.ctx.createGain();
        steelOsc.type = 'sine';
        steelOsc.frequency.setValueAtTime(2680 * jitter, now + 0.01);
        steelOsc.frequency.exponentialRampToValueAtTime(1920 * jitter, now + 0.08);
        steelGain.gain.setValueAtTime(0.0001, now);
        steelGain.gain.linearRampToValueAtTime(0.06, now + 0.015);
        steelGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.085);
        steelOsc.connect(steelGain);
        steelGain.connect(this.masterGain);
        steelOsc.start(now);
        steelOsc.stop(now + 0.09);
    }

    /**
     * Impact physique : coup sourd + craquement d'armure/bouclier
     */
    playHit(pitchBoost = 1) {
        if (!this._canPlay()) return;
        const now = this.ctx.currentTime;
        const jitter = (0.92 + Math.random() * 0.16) * pitchBoost;

        // 1. Impact grave (thud)
        const thudOsc = this.ctx.createOscillator();
        const thudGain = this.ctx.createGain();
        thudOsc.type = 'sine';
        thudOsc.frequency.setValueAtTime(140 * Math.min(1.4, jitter), now);
        thudOsc.frequency.exponentialRampToValueAtTime(38, now + 0.095);
        thudGain.gain.setValueAtTime(0.38, now);
        thudGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.1);
        thudOsc.connect(thudGain);
        thudGain.connect(this.masterGain);
        thudOsc.start(now);
        thudOsc.stop(now + 0.11);

        // 2. Craquement d'impact filtré
        this._playNoise({
            startTime: now,
            duration: 0.065,
            filterType: 'bandpass',
            freqStart: 880 * jitter,
            freqEnd: 320,
            q: 1.8,
            gainPeak: 0.28,
            attack: 0.003
        });
    }

    /**
     * Charge du destrier : double battement de sabots + bourrasque + bride métallique
     */
    playDash() {
        if (!this._canPlay()) return;
        const now = this.ctx.currentTime;

        // 1. Bourrasque de vitesse
        this._playNoise({
            startTime: now,
            duration: 0.22,
            filterType: 'bandpass',
            freqStart: 260,
            freqEnd: 880,
            q: 1.6,
            gainPeak: 0.34,
            attack: 0.03
        });

        // 2. Double coup de sabots (ba-dum)
        [0, 0.055].forEach((offset, idx) => {
            const hoof = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            hoof.type = 'sine';
            const startF = idx === 0 ? 125 : 148;
            hoof.frequency.setValueAtTime(startF, now + offset);
            hoof.frequency.exponentialRampToValueAtTime(42, now + offset + 0.07);
            gain.gain.setValueAtTime(0.32, now + offset);
            gain.gain.exponentialRampToValueAtTime(0.0001, now + offset + 0.075);
            hoof.connect(gain);
            gain.connect(this.masterGain);
            hoof.start(now + offset);
            hoof.stop(now + offset + 0.08);
        });

        // 3. Léger cliquetis de harnais
        const jingle = this.ctx.createOscillator();
        const jingleGain = this.ctx.createGain();
        jingle.type = 'sine';
        jingle.frequency.setValueAtTime(3150, now + 0.02);
        jingleGain.gain.setValueAtTime(0.045, now + 0.02);
        jingleGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.11);
        jingle.connect(jingleGain);
        jingleGain.connect(this.masterGain);
        jingle.start(now + 0.02);
        jingle.stop(now + 0.12);
    }

    /**
     * Pièce d'or : tintement métallique inharmonique réaliste
     */
    playCoin(combo = 0) {
        if (!this._canPlay()) return;
        const now = this.ctx.currentTime;
        const scale = [1, 1.06, 1.125, 1.25, 1.335, 1.5];
        const mult = scale[combo % scale.length];

        // Partiels métalliques non entiers (simule une pièce d'or qui tinte)
        const partials = [
            { freq: 1860 * mult, gain: 0.16, dur: 0.18 },
            { freq: 2795 * mult, gain: 0.11, dur: 0.14 },
            { freq: 4420 * mult, gain: 0.05, dur: 0.045 }
        ];

        partials.forEach((p) => {
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(p.freq, now);
            gain.gain.setValueAtTime(p.gain, now);
            gain.gain.exponentialRampToValueAtTime(0.0001, now + p.dur);
            osc.connect(gain);
            gain.connect(this.masterGain);
            osc.start(now);
            osc.stop(now + p.dur + 0.01);
        });
    }

    /**
     * Construction / Amélioration : coup de marteau + accord de pierre/bois chaleureux
     */
    playBuild() {
        if (!this._canPlay()) return;
        const now = this.ctx.currentTime;

        // 1. Coup de marteau initial sur bois/pierre
        this._playNoise({
            startTime: now,
            duration: 0.06,
            filterType: 'bandpass',
            freqStart: 620,
            freqEnd: 240,
            q: 2.2,
            gainPeak: 0.35,
            attack: 0.003
        });

        // 2. Accord médiéval chaleureux (Ré - La - Ré) filtré
        const notes = [293.66, 440.0, 587.33];
        notes.forEach((freq, idx) => {
            const t = now + idx * 0.055;
            const osc = this.ctx.createOscillator();
            const filter = this.ctx.createBiquadFilter();
            const gain = this.ctx.createGain();

            osc.type = 'triangle';
            osc.frequency.setValueAtTime(freq, t);

            filter.type = 'lowpass';
            filter.frequency.setValueAtTime(1400, t);
            filter.frequency.exponentialRampToValueAtTime(480, t + 0.24);

            gain.gain.setValueAtTime(0.0001, t);
            gain.gain.linearRampToValueAtTime(0.24, t + 0.012);
            gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.25);

            osc.connect(filter);
            filter.connect(gain);
            gain.connect(this.masterGain);
            osc.start(t);
            osc.stop(t + 0.26);
        });
    }

    /**
     * Tir d'archer : corde d'arc pincée + léger sifflement de flèche
     */
    playArrowShoot() {
        if (!this._canPlay()) return;
        const now = this.ctx.currentTime;
        const jitter = 0.94 + Math.random() * 0.12;

        // 1. Corde d'arc (twang grave et sec)
        const stringOsc = this.ctx.createOscillator();
        const stringGain = this.ctx.createGain();
        stringOsc.type = 'triangle';
        stringOsc.frequency.setValueAtTime(260 * jitter, now);
        stringOsc.frequency.exponentialRampToValueAtTime(115 * jitter, now + 0.065);
        stringGain.gain.setValueAtTime(0.15, now);
        stringGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.07);
        stringOsc.connect(stringGain);
        stringGain.connect(this.masterGain);
        stringOsc.start(now);
        stringOsc.stop(now + 0.075);

        // 2. Sifflement d'air de la flèche
        this._playNoise({
            startTime: now + 0.008,
            duration: 0.065,
            filterType: 'bandpass',
            freqStart: 2400 * jitter,
            freqEnd: 1100 * jitter,
            q: 3.0,
            gainPeak: 0.11,
            attack: 0.008
        });
    }

    /**
     * Explosion (Saboteur / Boss) : onde sub-basse + grondement de gravats filtré
     */
    playExplosion() {
        if (!this._canPlay()) return;
        const now = this.ctx.currentTime;

        // 1. Onde de choc sub-basse
        const subOsc = this.ctx.createOscillator();
        const subGain = this.ctx.createGain();
        subOsc.type = 'sine';
        subOsc.frequency.setValueAtTime(105, now);
        subOsc.frequency.exponentialRampToValueAtTime(24, now + 0.46);
        subGain.gain.setValueAtTime(0.55, now);
        subGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.48);
        subOsc.connect(subGain);
        subGain.connect(this.masterGain);
        subOsc.start(now);
        subOsc.stop(now + 0.5);

        // 2. Grondement d'explosion passe-bas
        this._playNoise({
            startTime: now,
            duration: 0.55,
            filterType: 'lowpass',
            freqStart: 1200,
            freqEnd: 110,
            q: 1.1,
            gainPeak: 0.52,
            attack: 0.006
        });

        // 3. Éclat initial sec
        this._playNoise({
            startTime: now,
            duration: 0.12,
            filterType: 'bandpass',
            freqStart: 950,
            freqEnd: 380,
            q: 1.4,
            gainPeak: 0.36,
            attack: 0.003
        });
    }

    /**
     * Cor de guerre du Boss : cuivre grave multi-voix avec filtre résonant
     */
    playBossHorn() {
        if (!this._canPlay()) return;
        const now = this.ctx.currentTime;
        const dur = 1.25;

        const filter = this.ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.Q.setValueAtTime(3.2, now);
        filter.frequency.setValueAtTime(130, now);
        filter.frequency.linearRampToValueAtTime(540, now + 0.24);
        filter.frequency.exponentialRampToValueAtTime(210, now + dur);

        const masterHornGain = this.ctx.createGain();
        masterHornGain.gain.setValueAtTime(0.0001, now);
        masterHornGain.gain.linearRampToValueAtTime(0.46, now + 0.18);
        masterHornGain.gain.setValueAtTime(0.42, now + 0.75);
        masterHornGain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

        filter.connect(masterHornGain);
        masterHornGain.connect(this.masterGain);

        // Trois voix : fondamentale grave, légère désaccordure (épaisseur) et quinte
        const voices = [
            { base: 73.42, detune: -6, type: 'sawtooth' }, // Ré1
            { base: 73.42, detune: 7, type: 'sawtooth' },  // Ré1 désaccordé
            { base: 110.0, detune: 0, type: 'triangle' }   // La1 (quinte)
        ];

        voices.forEach((v) => {
            const osc = this.ctx.createOscillator();
            osc.type = v.type;
            osc.detune.setValueAtTime(v.detune, now);
            // Attaque du souffle qui monte légèrement vers la note juste
            osc.frequency.setValueAtTime(v.base * 0.93, now);
            osc.frequency.linearRampToValueAtTime(v.base, now + 0.16);
            osc.frequency.linearRampToValueAtTime(v.base * 0.97, now + dur);
            osc.connect(filter);
            osc.start(now);
            osc.stop(now + dur + 0.02);
        });

        // Souffle d'air dans l'embouchure du cor
        this._playNoise({
            startTime: now,
            duration: 0.45,
            filterType: 'bandpass',
            freqStart: 280,
            freqEnd: 190,
            q: 2.5,
            gainPeak: 0.16,
            attack: 0.08
        });
    }

    /**
     * Fanfare de victoire royale : cuivres filtrés + éclat de harpe sur l'accord final
     */
    playVictory() {
        if (!this._canPlay()) return;
        const now = this.ctx.currentTime;

        // Fanfare en Ré majeur : Ré4 -> Fa#4 -> La4 -> Ré5
        const fanfare = [
            { freq: 293.66, time: 0.0, dur: 0.22, vol: 0.24 },
            { freq: 369.99, time: 0.13, dur: 0.22, vol: 0.24 },
            { freq: 440.0, time: 0.26, dur: 0.24, vol: 0.26 },
            { freq: 587.33, time: 0.4, dur: 0.65, vol: 0.32 },
            { freq: 440.0, time: 0.4, dur: 0.65, vol: 0.18 },
            { freq: 293.66, time: 0.4, dur: 0.65, vol: 0.2 }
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
            filter.frequency.linearRampToValueAtTime(2100, t + 0.06);
            filter.frequency.exponentialRampToValueAtTime(780, t + n.dur);

            gain.gain.setValueAtTime(0.0001, t);
            gain.gain.linearRampToValueAtTime(n.vol, t + 0.025);
            gain.gain.exponentialRampToValueAtTime(0.0001, t + n.dur);

            osc.connect(filter);
            filter.connect(gain);
            gain.connect(this.masterGain);
            osc.start(t);
            osc.stop(t + n.dur + 0.02);
        });
    }
}