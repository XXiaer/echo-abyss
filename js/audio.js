// js/audio.js
'use strict';

class AudioManager {
    constructor() {
        this.ctx = null;
        this.initialized = false;
        this.masterGain = null;

        // Ambient oscillators
        this.ambientNodes = [];
        this.heartbeatTimer = 0;
        this.lastHeartbeatDist = Infinity;
    }

    init() {
        if (this.initialized) return;
        try {
            this.ctx = new (window.AudioContext || window.webkitAudioContext)();
            this.masterGain = this.ctx.createGain();
            this.masterGain.gain.value = 0.3;
            this.masterGain.connect(this.ctx.destination);
            this.initialized = true;
        } catch (e) {
            console.warn('Web Audio API not available:', e);
        }
    }

    _playTone(freq, duration, type = 'sine', volume = 0.3, rampDown = true) {
        if (!this.initialized) return;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = type;
        osc.frequency.value = freq;
        gain.gain.value = volume;
        if (rampDown) {
            gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + duration);
        }
        osc.connect(gain);
        gain.connect(this.masterGain);
        osc.start(this.ctx.currentTime);
        osc.stop(this.ctx.currentTime + duration);
    }

    _playNoise(duration, volume = 0.2, filterFreq = 1000) {
        if (!this.initialized) return;
        const bufferSize = Math.floor(this.ctx.sampleRate * duration);
        const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
            data[i] = Math.random() * 2 - 1;
        }
        const source = this.ctx.createBufferSource();
        source.buffer = buffer;

        const filter = this.ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.value = filterFreq;
        filter.Q.value = 0.5;

        const gain = this.ctx.createGain();
        gain.gain.value = volume;
        gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + duration);

        source.connect(filter);
        filter.connect(gain);
        gain.connect(this.masterGain);
        source.start(this.ctx.currentTime);
        source.stop(this.ctx.currentTime + duration);
    }

    playSonarPulse(level) {
        const freq = level === 3 ? 80 : level === 2 ? 120 : 180;
        const duration = level === 3 ? 0.8 : level === 2 ? 0.5 : 0.25;
        this._playTone(freq, duration, 'sine', 0.4);
        this._playTone(freq * 1.5, duration * 0.6, 'sine', 0.15);
        this._playNoise(duration * 0.3, 0.1, 200 + level * 100);
    }

    playWallEcho(material = 0) {
        const freq = material === 1 ? 300 : 200;
        this._playTone(freq, 0.15, 'triangle', 0.1);
        this._playTone(freq * 0.5, 0.25, 'sine', 0.05);
    }

    playFragmentPulse() {
        this._playTone(800, 0.08, 'sine', 0.05);
    }

    playFragmentCollect() {
        this._playTone(1200, 0.1, 'sine', 0.2);
        this._playTone(1600, 0.15, 'sine', 0.15);
        this._playTone(2000, 0.08, 'sine', 0.1);
        this._playNoise(0.2, 0.08, 3000);
    }

    playMonsterAlert() {
        this._playTone(60, 0.5, 'sawtooth', 0.15);
    }

    playMonsterFootstep() {
        this._playNoise(0.08, 0.08, 100);
        this._playTone(40, 0.06, 'sine', 0.1);
    }

    playAmbient(floor) {
        this.stopAmbient();
        if (!this.initialized) return;

        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        const lfo = this.ctx.createOscillator();
        const lfoGain = this.ctx.createGain();

        const baseFreq = 30 + floor * 10;
        osc.type = 'sine';
        osc.frequency.value = baseFreq;
        gain.gain.value = 0.08;

        lfo.type = 'sine';
        lfo.frequency.value = 0.1 + Math.random() * 0.3;
        lfoGain.gain.value = 3;
        lfo.connect(lfoGain);
        lfoGain.connect(osc.frequency);

        osc.connect(gain);
        gain.connect(this.masterGain);
        osc.start();
        lfo.start();

        this.ambientNodes.push(osc, gain, lfo, lfoGain);

        // Ambient noise bursts
        this._startAmbientNoise();
    }

    _startAmbientNoise() {
        const playNoise = () => {
            if (!this.initialized) return;
            this._playNoise(0.3 + Math.random() * 0.5, 0.02, 300);
            if (this.ambientNodes.length > 0) {
                setTimeout(playNoise, 2000 + Math.random() * 4000);
            }
        };
        playNoise();
    }

    stopAmbient() {
        for (const node of this.ambientNodes) {
            try { node.stop(); } catch (e) { /* already stopped */ }
        }
        this.ambientNodes = [];
    }

    playHeartbeat(distanceInTiles) {
        if (!this.initialized) return;
        const now = this.ctx.currentTime;

        let interval;
        if (distanceInTiles <= 1) interval = 0.3;
        else if (distanceInTiles <= 2) interval = 0.5;
        else if (distanceInTiles <= 3) interval = 0.8;
        else return;

        if (now - this.heartbeatTimer < interval) return;
        this.heartbeatTimer = now;

        this._playTone(50, 0.1, 'sine', 0.2, true);
        setTimeout(() => this._playTone(50, 0.1, 'sine', 0.15, true), 100);
    }

    playVictory() {
        const notes = [200, 300, 400, 600, 800];
        notes.forEach((freq, i) => {
            setTimeout(() => this._playTone(freq, 0.4, 'sine', 0.2), i * 150);
        });
    }

    playGameOver() {
        this._playTone(100, 1.0, 'sawtooth', 0.3);
        this._playTone(80, 0.8, 'sine', 0.2);
        this._playNoise(0.5, 0.15, 200);
    }
}
