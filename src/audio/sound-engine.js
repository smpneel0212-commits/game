(function (global) {
  'use strict';

  const NG = (global.NapoleonGame = global.NapoleonGame || {});

  class SoundEngine {
    constructor() {
      this.ctx = null;
      this.masterGain = null;
      this.musicGain = null;
      this.sfxGain = null;
      this.noiseBuffer = null;
      this.muted = false;
      this.musicEnabled = true;
      this.sfxEnabled = true;
      this.musicTimer = null;
      this.mode = 'menu'; // 'menu' | 'battle' | 'silent'
      this.step = 0;
    }

    init() {
      if (this.ctx) {
        if (this.ctx.state === 'suspended') {
          this.ctx.resume().catch(() => {});
        }
        return true;
      }
      const AudioCtx = global.AudioContext || global.webkitAudioContext;
      if (!AudioCtx) return false;
      try {
        this.ctx = new AudioCtx();
        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = this.muted ? 0 : 0.72;
        this.masterGain.connect(this.ctx.destination);

        this.musicGain = this.ctx.createGain();
        this.musicGain.gain.value = this.musicEnabled ? 0.28 : 0;
        this.musicGain.connect(this.masterGain);

        this.sfxGain = this.ctx.createGain();
        this.sfxGain.gain.value = this.sfxEnabled ? 0.65 : 0;
        this.sfxGain.connect(this.masterGain);

        this._buildNoiseBuffer();
        return true;
      } catch (e) {
        return false;
      }
    }

    _buildNoiseBuffer() {
      const len = this.ctx.sampleRate * 2;
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      this.noiseBuffer = buf;
    }

    setMuted(flag) {
      this.muted = !!flag;
      if (this.masterGain) {
        this.masterGain.gain.setTargetAtTime(this.muted ? 0 : 0.72, this.ctx.currentTime, 0.04);
      }
    }

    setMusicEnabled(flag) {
      this.musicEnabled = !!flag;
      if (this.musicGain && this.ctx) {
        this.musicGain.gain.setTargetAtTime(this.musicEnabled ? 0.28 : 0, this.ctx.currentTime, 0.05);
      }
    }

    setSfxEnabled(flag) {
      this.sfxEnabled = !!flag;
      if (this.sfxGain && this.ctx) {
        this.sfxGain.gain.setTargetAtTime(this.sfxEnabled ? 0.65 : 0, this.ctx.currentTime, 0.05);
      }
    }

    startMusic(mode) {
      this.mode = mode || 'menu';
      if (this.musicTimer) {
        clearInterval(this.musicTimer);
        this.musicTimer = null;
      }
      if (this.mode === 'silent') return;
      this.step = 0;
      const intervalMs = this.mode === 'battle' ? 320 : 640;
      this.musicTimer = setInterval(() => {
        if (!this.ctx || this.ctx.state !== 'running' || this.muted || !this.musicEnabled) return;
        this._tickMusic();
      }, intervalMs);
    }

    _tickMusic() {
      const t = this.ctx.currentTime;
      const step = this.step++;

      if (this.mode === 'menu') {
        // Solemn Imperial brass & string pad progression in D minor / F major
        const progression = [
          [146.83, 220.0, 293.66, 349.23],
          [130.81, 196.0, 261.63, 329.63],
          [116.54, 174.61, 233.08, 293.66],
          [110.0, 164.81, 220.0, 277.18]
        ];
        if (step % 4 === 0) {
          const chord = progression[Math.floor(step / 4) % progression.length];
          chord.forEach((freq, idx) => {
            this._playTone(freq, t, 2.2, idx === 0 ? 'triangle' : 'sine', 0.05, this.musicGain);
          });
        }
        // Subtle fife motif
        const fifeNotes = [587.33, 0, 659.25, 698.46, 587.33, 523.25, 440.0, 0];
        const f = fifeNotes[step % fifeNotes.length];
        if (f > 0) {
          this._playTone(f, t, 0.45, 'sine', 0.045, this.musicGain);
        }
      } else if (this.mode === 'battle') {
        // Napoleonic Pas de Charge snare cadence + occasional fife & low horn
        const pattern = [1, 0, 1, 1, 1, 0, 1, 0];
        const accent = step % 8 === 0;
        if (pattern[step % pattern.length]) {
          this._playSnare(t, accent ? 0.14 : 0.08, this.musicGain);
        }
        if (step % 16 === 0) {
          this._playTone(146.83, t, 1.4, 'sawtooth', 0.04, this.musicGain, 500);
          this._playTone(220.0, t, 1.4, 'triangle', 0.035, this.musicGain);
        }
        const fife = [587.33, 659.25, 698.46, 880.0, 783.99, 698.46, 659.25, 587.33];
        if (step % 2 === 0 && (step % 32) < 16) {
          this._playTone(fife[(step / 2) % fife.length], t, 0.25, 'sine', 0.04, this.musicGain);
        }
      }
    }

    _playTone(freq, time, dur, type, vol, dest, lowpassFreq) {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type || 'sine';
      osc.frequency.setValueAtTime(freq, time);

      gain.gain.setValueAtTime(0.0001, time);
      gain.gain.linearRampToValueAtTime(vol, time + Math.min(0.06, dur * 0.2));
      gain.gain.exponentialRampToValueAtTime(0.0001, time + dur);

      if (lowpassFreq) {
        const filter = this.ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.value = lowpassFreq;
        osc.connect(filter);
        filter.connect(gain);
      } else {
        osc.connect(gain);
      }
      gain.connect(dest || this.sfxGain);
      osc.start(time);
      osc.stop(time + dur + 0.04);
    }

    _playSnare(time, vol, dest) {
      if (!this.ctx || !this.noiseBuffer) return;
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 1900;
      filter.Q.value = 1.2;

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(vol, time);
      gain.gain.exponentialRampToValueAtTime(0.001, time + 0.14);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(dest || this.sfxGain);
      src.start(time);
      src.stop(time + 0.16);
    }

    playClick() {
      if (!this.init() || this.muted || !this.sfxEnabled) return;
      const t = this.ctx.currentTime;
      this._playTone(540, t, 0.06, 'triangle', 0.09, this.sfxGain);
    }

    playOrder() {
      if (!this.init() || this.muted || !this.sfxEnabled) return;
      const t = this.ctx.currentTime;
      this._playSnare(t, 0.16, this.sfxGain);
      this._playTone(440, t + 0.03, 0.12, 'triangle', 0.08, this.sfxGain);
    }

    playFormationChange() {
      if (!this.init() || this.muted || !this.sfxEnabled) return;
      const t = this.ctx.currentTime;
      this._playSnare(t, 0.2, this.sfxGain);
      this._playSnare(t + 0.09, 0.24, this.sfxGain);
    }

    playMusketVolley(intensity = 1) {
      if (!this.init() || this.muted || !this.sfxEnabled || !this.noiseBuffer) return;
      const t = this.ctx.currentTime;
      const cracks = Math.min(5, Math.max(2, Math.round(intensity * 3)));
      for (let i = 0; i < cracks; i++) {
        const delay = i * 0.025 + Math.random() * 0.03;
        const src = this.ctx.createBufferSource();
        src.buffer = this.noiseBuffer;

        const hp = this.ctx.createBiquadFilter();
        hp.type = 'bandpass';
        hp.frequency.value = 1100 + Math.random() * 900;
        hp.Q.value = 0.8;

        const g = this.ctx.createGain();
        g.gain.setValueAtTime(0.18 * Math.min(1.2, intensity), t + delay);
        g.gain.exponentialRampToValueAtTime(0.001, t + delay + 0.22);

        src.connect(hp);
        hp.connect(g);
        g.connect(this.sfxGain);
        src.start(t + delay);
        src.stop(t + delay + 0.25);
      }
    }

    playCannon(isCanister = false) {
      if (!this.init() || this.muted || !this.sfxEnabled || !this.noiseBuffer) return;
      const t = this.ctx.currentTime;

      // Sub-bass cannon punch
      const osc = this.ctx.createOscillator();
      const oscGain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(isCanister ? 140 : 105, t);
      osc.frequency.exponentialRampToValueAtTime(26, t + 0.45);
      oscGain.gain.setValueAtTime(0.45, t);
      oscGain.gain.exponentialRampToValueAtTime(0.001, t + 0.52);
      osc.connect(oscGain);
      oscGain.connect(this.sfxGain);
      osc.start(t);
      osc.stop(t + 0.55);

      // Black powder roar + valley echo
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const lp = this.ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(isCanister ? 2600 : 900, t);
      lp.frequency.exponentialRampToValueAtTime(160, t + 0.75);

      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.42, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.85);

      src.connect(lp);
      lp.connect(g);
      g.connect(this.sfxGain);
      src.start(t);
      src.stop(t + 0.9);
    }

    playBugleCharge() {
      if (!this.init() || this.muted || !this.sfxEnabled) return;
      const t = this.ctx.currentTime;
      const notes = [
        [523.25, 0, 0.14],
        [659.25, 0.13, 0.14],
        [783.99, 0.26, 0.16],
        [1046.5, 0.42, 0.36]
      ];
      notes.forEach(([f, off, dur]) => {
        this._playTone(f, t + off, dur, 'sawtooth', 0.13, this.sfxGain, 1800);
      });
    }

    playMarshalAbility() {
      if (!this.init() || this.muted || !this.sfxEnabled) return;
      const t = this.ctx.currentTime;
      [293.66, 440, 587.33, 880].forEach((f, i) => {
        this._playTone(f, t + i * 0.06, 0.45, 'triangle', 0.12, this.sfxGain);
      });
      this._playSnare(t, 0.25, this.sfxGain);
    }

    playVictoryFanfare() {
      if (!this.init() || this.muted || !this.sfxEnabled) return;
      const t = this.ctx.currentTime;
      const fanfare = [
        [392.0, 0, 0.18],
        [523.25, 0.18, 0.18],
        [659.25, 0.36, 0.18],
        [783.99, 0.56, 0.65]
      ];
      fanfare.forEach(([f, off, d]) => this._playTone(f, t + off, d, 'triangle', 0.18, this.sfxGain));
    }

    playDefeatDirge() {
      if (!this.init() || this.muted || !this.sfxEnabled) return;
      const t = this.ctx.currentTime;
      const dirge = [
        [293.66, 0, 0.35],
        [261.63, 0.35, 0.35],
        [220.0, 0.7, 0.8]
      ];
      dirge.forEach(([f, off, d]) => this._playTone(f, t + off, d, 'sine', 0.16, this.sfxGain));
    }

    playSaberSlash() {
      if (!this.init() || this.muted || !this.sfxEnabled || !this.noiseBuffer) return;
      const t = this.ctx.currentTime;
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(2400, t);
      bp.frequency.exponentialRampToValueAtTime(750, t + 0.16);
      bp.Q.value = 1.6;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.28, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
      src.connect(bp);
      bp.connect(g);
      g.connect(this.sfxGain);
      src.start(t);
      src.stop(t + 0.2);
      this._playTone(980, t + 0.02, 0.11, 'triangle', 0.09, this.sfxGain);
    }

    playPistol() {
      if (!this.init() || this.muted || !this.sfxEnabled || !this.noiseBuffer) return;
      const t = this.ctx.currentTime;
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 1600;
      bp.Q.value = 0.7;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.36, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.26);
      src.connect(bp);
      bp.connect(g);
      g.connect(this.sfxGain);
      src.start(t);
      src.stop(t + 0.28);
      this._playTone(180, t, 0.12, 'sine', 0.24, this.sfxGain);
    }

    playLevelUp() {
      if (!this.init() || this.muted || !this.sfxEnabled) return;
      const t = this.ctx.currentTime;
      [[440, 0], [554.37, 0.09], [659.25, 0.18], [880, 0.28]].forEach(([f, off]) => {
        this._playTone(f, t + off, 0.38, 'triangle', 0.16, this.sfxGain);
      });
    }

    playHoofbeat(gallop = false) {
      if (!this.init() || this.muted || !this.sfxEnabled || !this.noiseBuffer) return;
      const t = this.ctx.currentTime;
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const lp = this.ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = gallop ? 420 : 290;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(gallop ? 0.11 : 0.06, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.085);
      src.connect(lp);
      lp.connect(g);
      g.connect(this.sfxGain);
      src.start(t);
      src.stop(t + 0.095);
    }

    playHorseWhinny() {
      if (!this.init() || this.muted || !this.sfxEnabled) return;
      const t = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(520, t);
      osc.frequency.exponentialRampToValueAtTime(860, t + 0.12);
      osc.frequency.exponentialRampToValueAtTime(410, t + 0.42);
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 1100;
      g.gain.setValueAtTime(0.08, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.45);
      osc.connect(bp);
      bp.connect(g);
      g.connect(this.sfxGain);
      osc.start(t);
      osc.stop(t + 0.48);
    }
  }

  NG.sound = new SoundEngine();
})(window);
