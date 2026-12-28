export type MusicMode = "ambient" | "battle" | "boss" | "silent";

export interface AudioSettings {
  muted: boolean;
  bgmEnabled: boolean;
  sfxEnabled: boolean;
  uiEnabled: boolean;
  volume: number;
}

export interface AudioDebugState {
  initialized: boolean;
  contextState: string;
  musicMode: MusicMode;
  muted: boolean;
  bgmEnabled: boolean;
  sfxEnabled: boolean;
  uiEnabled: boolean;
  volume: number;
}

const STORAGE_KEY = "thecosmic_audio_prefs_v1";

const DEFAULT_SETTINGS: AudioSettings = {
  muted: false,
  bgmEnabled: true,
  sfxEnabled: true,
  uiEnabled: true,
  volume: 0.75,
};

function loadSettings(): AudioSettings {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_SETTINGS };
    const parsed = JSON.parse(raw) as Partial<AudioSettings>;
    return {
      muted: typeof parsed.muted === "boolean" ? parsed.muted : DEFAULT_SETTINGS.muted,
      bgmEnabled:
        typeof parsed.bgmEnabled === "boolean" ? parsed.bgmEnabled : DEFAULT_SETTINGS.bgmEnabled,
      sfxEnabled:
        typeof parsed.sfxEnabled === "boolean" ? parsed.sfxEnabled : DEFAULT_SETTINGS.sfxEnabled,
      uiEnabled:
        typeof parsed.uiEnabled === "boolean" ? parsed.uiEnabled : DEFAULT_SETTINGS.uiEnabled,
      volume:
        typeof parsed.volume === "number" && Number.isFinite(parsed.volume)
          ? Math.max(0, Math.min(1, parsed.volume))
          : DEFAULT_SETTINGS.volume,
    };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

function saveSettings(settings: AudioSettings) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage errors
  }
}

function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

// Dm9 -> Bbmaj7 -> Gm9 -> Asus4
const AMBIENT_CHORDS: number[][] = [
  [50, 57, 60, 64, 67], // Dm9
  [46, 53, 57, 60, 62], // Bbmaj7
  [43, 50, 53, 57, 62], // Gm9
  [45, 50, 52, 57, 64], // Asus4
];

// D Phrygian combat scale (D, Eb, F, G, A, Bb, C)
const BATTLE_ARP = [62, 63, 65, 69, 67, 65, 63, 62, 62, 67, 69, 70, 69, 65, 63, 62];
const BATTLE_BASS = [38, 38, 39, 38, 43, 43, 41, 39];

const BOSS_ARP = [50, 51, 56, 57, 51, 50, 58, 57, 50, 51, 56, 62, 63, 62, 57, 51];
const BOSS_BASS = [38, 38, 39, 38, 38, 44, 43, 39];

class CosmicAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private compressor: DynamicsCompressorNode | null = null;
  private bgmGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private uiGain: GainNode | null = null;
  private engineGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  // Ambient BGM state
  private ambientBus: GainNode | null = null;
  private ambientDelay: DelayNode | null = null;
  private ambientFilter: BiquadFilterNode | null = null;
  private ambientTimer: ReturnType<typeof setInterval> | null = null;
  private ambientChordIdx = 0;
  private ambientVoices: OscillatorNode[] = [];
  private ambientLfo: OscillatorNode | null = null;

  // Combat BGM sequencer state
  private combatBus: GainNode | null = null;
  private combatTimer: ReturnType<typeof setInterval> | null = null;
  private combatStep = 0;
  private activeCombatMode: "battle" | "boss" | null = null;

  // Continuous flight thruster & gravity resonance
  private thrusterOsc: OscillatorNode | null = null;
  private thrusterFilter: BiquadFilterNode | null = null;
  private thrusterGain: GainNode | null = null;
  private noiseSrc: AudioBufferSourceNode | null = null;
  private noiseFilter: BiquadFilterNode | null = null;
  private noiseGain: GainNode | null = null;
  private gravOsc: OscillatorNode | null = null;
  private gravGain: GainNode | null = null;

  private settings: AudioSettings = loadSettings();
  private musicMode: MusicMode = "ambient";
  private lastHoverAt = 0;
  private unlockAttached = false;
  private listeners = new Set<(s: AudioSettings) => void>();

  private ensureContext(): AudioContext | null {
    if (typeof window === "undefined") return null;
    if (!this.ctx) {
      try {
        const AC =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (!AC) return null;
        this.ctx = new AC();

        this.compressor = this.ctx.createDynamicsCompressor();
        this.compressor.threshold.value = -14;
        this.compressor.knee.value = 18;
        this.compressor.ratio.value = 6;
        this.compressor.attack.value = 0.004;
        this.compressor.release.value = 0.14;

        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = this.settings.muted ? 0 : this.settings.volume;

        this.bgmGain = this.ctx.createGain();
        this.bgmGain.gain.value = this.settings.bgmEnabled ? 0.36 : 0;

        this.sfxGain = this.ctx.createGain();
        this.sfxGain.gain.value = this.settings.sfxEnabled ? 0.55 : 0;

        this.uiGain = this.ctx.createGain();
        this.uiGain.gain.value = this.settings.uiEnabled ? 0.34 : 0;

        this.engineGain = this.ctx.createGain();
        this.engineGain.gain.value = this.settings.sfxEnabled ? 0.28 : 0;

        this.bgmGain.connect(this.masterGain);
        this.sfxGain.connect(this.masterGain);
        this.uiGain.connect(this.masterGain);
        this.engineGain.connect(this.masterGain);
        this.masterGain.connect(this.compressor);
        this.compressor.connect(this.ctx.destination);

        this.buildNoiseBuffer();
        this.applyMusicMode();
      } catch {
        return null;
      }
    }
    return this.ctx;
  }

  private buildNoiseBuffer() {
    if (!this.ctx) return;
    const len = this.ctx.sampleRate * 2;
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this.noiseBuffer = buf;
  }

  public unlock = () => {
    const ctx = this.ensureContext();
    if (!ctx) return;
    if (ctx.state === "suspended") {
      ctx.resume().catch(() => {
        // Autoplay restriction still pending
      });
    }
    this.applyMusicMode();
  };

  public attachUnlockListeners() {
    if (this.unlockAttached || typeof window === "undefined") return;
    this.unlockAttached = true;
    const onGesture = () => {
      this.unlock();
      if (this.ctx && this.ctx.state === "running") {
        window.removeEventListener("pointerdown", onGesture);
        window.removeEventListener("keydown", onGesture);
      }
    };
    window.addEventListener("pointerdown", onGesture, { passive: true });
    window.addEventListener("keydown", onGesture, { passive: true });
  }

  public getSettings(): AudioSettings {
    return { ...this.settings };
  }

  public getDebugState(): AudioDebugState {
    return {
      initialized: this.ctx !== null,
      contextState: this.ctx?.state ?? "uninitialized",
      musicMode: this.musicMode,
      muted: this.settings.muted,
      bgmEnabled: this.settings.bgmEnabled,
      sfxEnabled: this.settings.sfxEnabled,
      uiEnabled: this.settings.uiEnabled,
      volume: this.settings.volume,
    };
  }

  public subscribe(listener: (s: AudioSettings) => void): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private emit() {
    saveSettings(this.settings);
    const snap = this.getSettings();
    for (const l of this.listeners) l(snap);
  }

  private applyBusGains() {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    this.masterGain?.gain.setTargetAtTime(
      this.settings.muted ? 0 : this.settings.volume,
      now,
      0.04
    );
    this.bgmGain?.gain.setTargetAtTime(this.settings.bgmEnabled ? 0.36 : 0, now, 0.08);
    this.sfxGain?.gain.setTargetAtTime(this.settings.sfxEnabled ? 0.55 : 0, now, 0.04);
    this.uiGain?.gain.setTargetAtTime(this.settings.uiEnabled ? 0.34 : 0, now, 0.03);
    this.engineGain?.gain.setTargetAtTime(this.settings.sfxEnabled ? 0.28 : 0, now, 0.06);
  }

  public setMuted(muted: boolean) {
    this.settings.muted = muted;
    this.applyBusGains();
    this.applyMusicMode();
    this.emit();
  }

  public setBgmEnabled(enabled: boolean) {
    this.settings.bgmEnabled = enabled;
    this.applyBusGains();
    this.applyMusicMode();
    this.emit();
  }

  public setSfxEnabled(enabled: boolean) {
    this.settings.sfxEnabled = enabled;
    this.applyBusGains();
    if (!enabled) this.updateFlight(0, 0, false);
    this.emit();
  }

  public setUiEnabled(enabled: boolean) {
    this.settings.uiEnabled = enabled;
    this.applyBusGains();
    this.emit();
  }

  public setVolume(volume: number) {
    this.settings.volume = Math.max(0, Math.min(1, volume));
    if (this.settings.volume > 0 && this.settings.muted) {
      this.settings.muted = false;
    }
    this.applyBusGains();
    this.applyMusicMode();
    this.emit();
  }

  // =========================================================================
  // Adaptive BGM (Ambient / Battle / Boss / Silent)
  // =========================================================================

  public setMusicMode(mode: MusicMode) {
    if (this.musicMode === mode) return;
    this.musicMode = mode;
    this.applyMusicMode();
  }

  private applyMusicMode() {
    if (!this.ctx || !this.bgmGain) return;
    const shouldPlay =
      !this.settings.muted && this.settings.bgmEnabled && this.musicMode !== "silent";

    if (!shouldPlay) {
      this.stopAmbientBgm();
      this.stopCombatBgm();
      return;
    }

    if (this.musicMode === "ambient") {
      this.stopCombatBgm();
      this.startAmbientBgm();
    } else if (this.musicMode === "battle" || this.musicMode === "boss") {
      this.stopAmbientBgm();
      this.startCombatBgm(this.musicMode);
    }
  }

  private startAmbientBgm() {
    if (!this.ctx || !this.bgmGain) return;
    if (this.ambientTimer !== null) return;

    const now = this.ctx.currentTime;
    const bus = this.ctx.createGain();
    bus.gain.setValueAtTime(0.001, now);
    bus.gain.linearRampToValueAtTime(1.0, now + 1.8);

    const filter = this.ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(420, now);
    filter.Q.setValueAtTime(1.2, now);

    // Slow LFO sweeping pad filter for breathing cosmic depth
    const lfo = this.ctx.createOscillator();
    const lfoGain = this.ctx.createGain();
    lfo.type = "sine";
    lfo.frequency.value = 0.085;
    lfoGain.gain.value = 210;
    lfo.connect(lfoGain);
    lfoGain.connect(filter.frequency);
    lfo.start(now);

    // Stereo-like space delay network
    const delay = this.ctx.createDelay(1.0);
    delay.delayTime.value = 0.42;
    const delayFb = this.ctx.createGain();
    delayFb.gain.value = 0.38;
    const delayMix = this.ctx.createGain();
    delayMix.gain.value = 0.32;

    filter.connect(bus);
    filter.connect(delay);
    delay.connect(delayFb);
    delayFb.connect(delay);
    delay.connect(delayMix);
    delayMix.connect(bus);
    bus.connect(this.bgmGain);

    this.ambientBus = bus;
    this.ambientFilter = filter;
    this.ambientDelay = delay;
    this.ambientLfo = lfo;
    this.ambientVoices = [];

    const playChord = () => {
      if (!this.ctx || !this.ambientFilter) return;
      const chord = AMBIENT_CHORDS[this.ambientChordIdx % AMBIENT_CHORDS.length];
      this.ambientChordIdx += 1;
      const t = this.ctx.currentTime;

      // Crossfade old pad voices out
      for (const old of this.ambientVoices) {
        try {
          old.stop(t + 1.2);
        } catch {
          // Already stopped
        }
      }
      this.ambientVoices = [];

      chord.forEach((midi, idx) => {
        if (!this.ctx || !this.ambientFilter) return;
        const osc = this.ctx.createOscillator();
        const vg = this.ctx.createGain();
        osc.type = idx % 2 === 0 ? "sine" : "triangle";
        osc.frequency.setValueAtTime(midiToFreq(midi), t);
        osc.detune.value = (idx - 2) * 5.5;

        vg.gain.setValueAtTime(0.0001, t);
        vg.gain.linearRampToValueAtTime(idx === 0 ? 0.14 : 0.065, t + 2.2);
        vg.gain.setValueAtTime(idx === 0 ? 0.14 : 0.065, t + 5.8);
        vg.gain.exponentialRampToValueAtTime(0.0001, t + 8.6);

        osc.connect(vg);
        vg.connect(this.ambientFilter);
        osc.start(t);
        osc.stop(t + 8.8);
        this.ambientVoices.push(osc);
      });

      // Sparse crystalline star chime
      const chimeNote = chord[Math.floor(Math.random() * chord.length)] + 12;
      const chime = this.ctx.createOscillator();
      const cg = this.ctx.createGain();
      chime.type = "sine";
      chime.frequency.setValueAtTime(midiToFreq(chimeNote), t + 1.8);
      cg.gain.setValueAtTime(0.0001, t + 1.8);
      cg.gain.linearRampToValueAtTime(0.055, t + 1.88);
      cg.gain.exponentialRampToValueAtTime(0.0001, t + 4.4);
      chime.connect(cg);
      cg.connect(this.ambientFilter);
      chime.start(t + 1.8);
      chime.stop(t + 4.6);
    };

    playChord();
    this.ambientTimer = setInterval(playChord, 7400);
  }

  private stopAmbientBgm() {
    if (this.ambientTimer !== null) {
      clearInterval(this.ambientTimer);
      this.ambientTimer = null;
    }
    if (this.ctx && this.ambientBus) {
      const t = this.ctx.currentTime;
      const bus = this.ambientBus;
      bus.gain.cancelScheduledValues(t);
      bus.gain.setTargetAtTime(0.0001, t, 0.25);
      const lfo = this.ambientLfo;
      const voices = [...this.ambientVoices];
      window.setTimeout(() => {
        try {
          lfo?.stop();
          for (const v of voices) v.stop();
          bus.disconnect();
        } catch {
          // Ignore already disposed
        }
      }, 900);
    }
    this.ambientBus = null;
    this.ambientFilter = null;
    this.ambientDelay = null;
    this.ambientLfo = null;
    this.ambientVoices = [];
  }

  private startCombatBgm(mode: "battle" | "boss") {
    if (!this.ctx || !this.bgmGain) return;
    if (this.combatTimer !== null && this.activeCombatMode === mode) return;
    this.stopCombatBgm();

    const now = this.ctx.currentTime;
    const bus = this.ctx.createGain();
    bus.gain.setValueAtTime(0.001, now);
    bus.gain.linearRampToValueAtTime(1.0, now + 0.45);
    bus.connect(this.bgmGain);
    this.combatBus = bus;
    this.activeCombatMode = mode;
    this.combatStep = 0;

    const bpm = mode === "boss" ? 140 : 128;
    const stepMs = (60 / bpm / 4) * 1000; // 16th notes
    const arpScale = mode === "boss" ? BOSS_ARP : BATTLE_ARP;
    const bassScale = mode === "boss" ? BOSS_BASS : BATTLE_BASS;

    const tick = () => {
      if (!this.ctx || !this.combatBus) return;
      const t = this.ctx.currentTime;
      const step = this.combatStep % 16;
      const bar = Math.floor(this.combatStep / 16);
      this.combatStep += 1;

      // Kick drum on quarter notes (0, 4, 8, 12) + extra boss punch on 14
      if (step % 4 === 0 || (mode === "boss" && step === 14)) {
        const kick = this.ctx.createOscillator();
        const kg = this.ctx.createGain();
        kick.type = "sine";
        kick.frequency.setValueAtTime(mode === "boss" ? 132 : 118, t);
        kick.frequency.exponentialRampToValueAtTime(36, t + 0.14);
        kg.gain.setValueAtTime(0.36, t);
        kg.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
        kick.connect(kg);
        kg.connect(this.combatBus);
        kick.start(t);
        kick.stop(t + 0.18);
      }

      // Crisp offbeat hi-hat
      if (this.noiseBuffer && (step % 2 === 1 || (mode === "boss" && step % 4 === 2))) {
        const hat = this.ctx.createBufferSource();
        hat.buffer = this.noiseBuffer;
        const hp = this.ctx.createBiquadFilter();
        hp.type = "highpass";
        hp.frequency.value = 7200;
        const hg = this.ctx.createGain();
        hg.gain.setValueAtTime(step % 4 === 2 ? 0.08 : 0.04, t);
        hg.gain.exponentialRampToValueAtTime(0.001, t + 0.035);
        hat.connect(hp);
        hp.connect(hg);
        hg.connect(this.combatBus);
        hat.start(t);
        hat.stop(t + 0.04);
      }

      // Driving synthwave bass pulse on 8th notes
      if (step % 2 === 0) {
        const bMidi = bassScale[(bar * 2 + Math.floor(step / 4)) % bassScale.length];
        const bass = this.ctx.createOscillator();
        const bf = this.ctx.createBiquadFilter();
        const bg = this.ctx.createGain();
        bass.type = "sawtooth";
        bass.frequency.setValueAtTime(midiToFreq(bMidi), t);
        bf.type = "lowpass";
        bf.Q.value = mode === "boss" ? 5.5 : 3.2;
        bf.frequency.setValueAtTime(mode === "boss" ? 820 : 620, t);
        bf.frequency.exponentialRampToValueAtTime(160, t + 0.14);
        bg.gain.setValueAtTime(0.2, t);
        bg.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
        bass.connect(bf);
        bf.connect(bg);
        bg.connect(this.combatBus);
        bass.start(t);
        bass.stop(t + 0.17);
      }

      // 16th-note sci-fi arpeggiator
      const arpMidi = arpScale[step];
      const arp = this.ctx.createOscillator();
      const af = this.ctx.createBiquadFilter();
      const ag = this.ctx.createGain();
      arp.type = mode === "boss" ? "square" : "triangle";
      arp.frequency.setValueAtTime(midiToFreq(arpMidi), t);
      af.type = "bandpass";
      af.frequency.setValueAtTime(mode === "boss" ? 1650 : 1280, t);
      af.Q.value = 1.6;
      ag.gain.setValueAtTime(0.075, t);
      ag.gain.exponentialRampToValueAtTime(0.001, t + 0.09);
      arp.connect(af);
      af.connect(ag);
      ag.connect(this.combatBus);
      arp.start(t);
      arp.stop(t + 0.1);
    };

    tick();
    this.combatTimer = setInterval(tick, stepMs);
  }

  private stopCombatBgm() {
    if (this.combatTimer !== null) {
      clearInterval(this.combatTimer);
      this.combatTimer = null;
    }
    this.activeCombatMode = null;
    if (this.ctx && this.combatBus) {
      const t = this.ctx.currentTime;
      const bus = this.combatBus;
      bus.gain.cancelScheduledValues(t);
      bus.gain.setTargetAtTime(0.0001, t, 0.12);
      window.setTimeout(() => {
        try {
          bus.disconnect();
        } catch {
          // Ignore
        }
      }, 450);
    }
    this.combatBus = null;
  }

  // =========================================================================
  // Dynamic Flight Thruster & Gravity Resonance
  // =========================================================================

  private ensureFlightNodes() {
    if (!this.ctx || !this.engineGain || this.thrusterOsc) return;
    const t = this.ctx.currentTime;

    this.thrusterOsc = this.ctx.createOscillator();
    this.thrusterOsc.type = "sawtooth";
    this.thrusterOsc.frequency.setValueAtTime(52, t);
    this.thrusterFilter = this.ctx.createBiquadFilter();
    this.thrusterFilter.type = "lowpass";
    this.thrusterFilter.frequency.setValueAtTime(140, t);
    this.thrusterGain = this.ctx.createGain();
    this.thrusterGain.gain.setValueAtTime(0.0, t);
    this.thrusterOsc.connect(this.thrusterFilter);
    this.thrusterFilter.connect(this.thrusterGain);
    this.thrusterGain.connect(this.engineGain);
    this.thrusterOsc.start(t);

    if (this.noiseBuffer) {
      this.noiseSrc = this.ctx.createBufferSource();
      this.noiseSrc.buffer = this.noiseBuffer;
      this.noiseSrc.loop = true;
      this.noiseFilter = this.ctx.createBiquadFilter();
      this.noiseFilter.type = "bandpass";
      this.noiseFilter.frequency.setValueAtTime(280, t);
      this.noiseFilter.Q.setValueAtTime(1.1, t);
      this.noiseGain = this.ctx.createGain();
      this.noiseGain.gain.setValueAtTime(0.0, t);
      this.noiseSrc.connect(this.noiseFilter);
      this.noiseFilter.connect(this.noiseGain);
      this.noiseGain.connect(this.engineGain);
      this.noiseSrc.start(t);
    }

    this.gravOsc = this.ctx.createOscillator();
    this.gravOsc.type = "sine";
    this.gravOsc.frequency.setValueAtTime(42, t);
    this.gravGain = this.ctx.createGain();
    this.gravGain.gain.setValueAtTime(0.0, t);
    this.gravOsc.connect(this.gravGain);
    this.gravGain.connect(this.engineGain);
    this.gravOsc.start(t);
  }

  public updateFlight(speedNorm: number, gravityG: number, inFlight: boolean) {
    if (!this.ctx || !this.engineGain) return;
    if (!inFlight || this.settings.muted || !this.settings.sfxEnabled) {
      const now = this.ctx.currentTime;
      this.thrusterGain?.gain.setTargetAtTime(0, now, 0.12);
      this.noiseGain?.gain.setTargetAtTime(0, now, 0.12);
      this.gravGain?.gain.setTargetAtTime(0, now, 0.18);
      return;
    }

    this.ensureFlightNodes();
    const now = this.ctx.currentTime;
    const sp = Math.max(0, Math.min(1, speedNorm));

    this.thrusterOsc?.frequency.setTargetAtTime(48 + sp * 74, now, 0.08);
    this.thrusterFilter?.frequency.setTargetAtTime(130 + sp * 380, now, 0.08);
    this.thrusterGain?.gain.setTargetAtTime(0.08 + sp * 0.22, now, 0.08);

    this.noiseFilter?.frequency.setTargetAtTime(220 + sp * 900, now, 0.08);
    this.noiseGain?.gain.setTargetAtTime(0.02 + sp * 0.14, now, 0.08);

    const gravLevel = gravityG > 0.6 ? Math.min(1, (gravityG - 0.6) / 3.2) : 0;
    this.gravOsc?.frequency.setTargetAtTime(38 + gravLevel * 22, now, 0.15);
    this.gravGain?.gain.setTargetAtTime(gravLevel * 0.24, now, 0.18);
  }

  // =========================================================================
  // Combat & Cutscene SFX
  // =========================================================================

  private canPlaySfx(): boolean {
    const ctx = this.ctx;
    return !!ctx && !!this.sfxGain && ctx.state === "running" && !this.settings.muted && this.settings.sfxEnabled;
  }

  public playPlayerLaser() {
    if (!this.canPlaySfx() || !this.ctx || !this.sfxGain) return;
    const t = this.ctx.currentTime;
    const detune = 0.96 + Math.random() * 0.08;

    const osc1 = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc1.type = "triangle";
    osc2.type = "sawtooth";
    osc1.frequency.setValueAtTime(1180 * detune, t);
    osc1.frequency.exponentialRampToValueAtTime(210 * detune, t + 0.085);
    osc2.frequency.setValueAtTime(590 * detune, t);
    osc2.frequency.exponentialRampToValueAtTime(140 * detune, t + 0.085);

    g.gain.setValueAtTime(0.14, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.095);

    const g2 = this.ctx.createGain();
    g2.gain.value = 0.35;
    osc1.connect(g);
    osc2.connect(g2);
    g2.connect(g);
    g.connect(this.sfxGain);

    osc1.start(t);
    osc2.start(t);
    osc1.stop(t + 0.1);
    osc2.stop(t + 0.1);
  }

  public playEnemyLaser(isBoss = false) {
    if (!this.canPlaySfx() || !this.ctx || !this.sfxGain) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = isBoss ? "sawtooth" : "square";
    osc.frequency.setValueAtTime(isBoss ? 320 : 540, t);
    osc.frequency.exponentialRampToValueAtTime(isBoss ? 82 : 165, t + (isBoss ? 0.18 : 0.09));
    g.gain.setValueAtTime(isBoss ? 0.14 : 0.065, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + (isBoss ? 0.2 : 0.1));
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + (isBoss ? 0.22 : 0.11));
  }

  public playHit(isBoss = false) {
    if (!this.canPlaySfx() || !this.ctx || !this.sfxGain) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(isBoss ? 780 : 960, t);
    osc.frequency.exponentialRampToValueAtTime(240, t + 0.055);
    g.gain.setValueAtTime(isBoss ? 0.1 : 0.08, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.06);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + 0.065);
  }

  public playExplosion(isBoss = false) {
    if (!this.canPlaySfx() || !this.ctx || !this.sfxGain) return;
    const t = this.ctx.currentTime;
    const dur = isBoss ? 0.95 : 0.34;

    if (this.noiseBuffer) {
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const lp = this.ctx.createBiquadFilter();
      lp.type = "lowpass";
      lp.frequency.setValueAtTime(isBoss ? 2200 : 1600, t);
      lp.frequency.exponentialRampToValueAtTime(110, t + dur);
      const ng = this.ctx.createGain();
      ng.gain.setValueAtTime(isBoss ? 0.34 : 0.22, t);
      ng.gain.exponentialRampToValueAtTime(0.001, t + dur);
      src.connect(lp);
      lp.connect(ng);
      ng.connect(this.sfxGain);
      src.start(t);
      src.stop(t + dur + 0.02);
    }

    const boom = this.ctx.createOscillator();
    const bg = this.ctx.createGain();
    boom.type = "sine";
    boom.frequency.setValueAtTime(isBoss ? 140 : 115, t);
    boom.frequency.exponentialRampToValueAtTime(28, t + (isBoss ? 0.65 : 0.28));
    bg.gain.setValueAtTime(isBoss ? 0.42 : 0.26, t);
    bg.gain.exponentialRampToValueAtTime(0.001, t + (isBoss ? 0.7 : 0.3));
    boom.connect(bg);
    bg.connect(this.sfxGain);
    boom.start(t);
    boom.stop(t + (isBoss ? 0.72 : 0.32));
  }

  public playPlayerDamage() {
    if (!this.canPlaySfx() || !this.ctx || !this.sfxGain) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = "square";
    osc.frequency.setValueAtTime(190, t);
    osc.frequency.exponentialRampToValueAtTime(62, t + 0.16);
    g.gain.setValueAtTime(0.18, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + 0.19);
  }

  public playWarpCutscene() {
    if (!this.canPlaySfx() || !this.ctx || !this.sfxGain) return;
    const t = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(110, t);
    osc.frequency.exponentialRampToValueAtTime(680, t + 0.65);
    osc.frequency.exponentialRampToValueAtTime(180, t + 1.15);
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(0.14, t + 0.45);
    g.gain.exponentialRampToValueAtTime(0.001, t + 1.2);

    const lp = this.ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.setValueAtTime(300, t);
    lp.frequency.exponentialRampToValueAtTime(2800, t + 0.65);
    osc.connect(lp);
    lp.connect(g);
    g.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + 1.25);

    if (this.noiseBuffer) {
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const bp = this.ctx.createBiquadFilter();
      bp.type = "bandpass";
      bp.frequency.setValueAtTime(240, t);
      bp.frequency.exponentialRampToValueAtTime(2600, t + 0.7);
      const ng = this.ctx.createGain();
      ng.gain.setValueAtTime(0.001, t);
      ng.gain.linearRampToValueAtTime(0.12, t + 0.5);
      ng.gain.exponentialRampToValueAtTime(0.001, t + 1.1);
      src.connect(bp);
      bp.connect(ng);
      ng.connect(this.sfxGain);
      src.start(t);
      src.stop(t + 1.15);
    }
  }

  public playBossAlert() {
    if (!this.canPlaySfx() || !this.ctx || !this.sfxGain) return;
    const t = this.ctx.currentTime;
    [0, 0.28].forEach((offset) => {
      if (!this.ctx || !this.sfxGain) return;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(220, t + offset);
      osc.frequency.linearRampToValueAtTime(140, t + offset + 0.22);
      g.gain.setValueAtTime(0.18, t + offset);
      g.gain.exponentialRampToValueAtTime(0.001, t + offset + 0.24);
      osc.connect(g);
      g.connect(this.sfxGain);
      osc.start(t + offset);
      osc.stop(t + offset + 0.25);
    });
  }

  public playVictoryFanfare() {
    if (!this.canPlaySfx() || !this.ctx || !this.sfxGain) return;
    const t = this.ctx.currentTime;
    const notes = [62, 66, 69, 74];
    notes.forEach((midi, i) => {
      if (!this.ctx || !this.sfxGain) return;
      const start = t + i * 0.11;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(midiToFreq(midi), start);
      g.gain.setValueAtTime(0.16, start);
      g.gain.exponentialRampToValueAtTime(0.001, start + 0.55);
      osc.connect(g);
      g.connect(this.sfxGain);
      osc.start(start);
      osc.stop(start + 0.58);
    });
  }

  public playGameOverSting() {
    if (!this.canPlaySfx() || !this.ctx || !this.sfxGain) return;
    const t = this.ctx.currentTime;
    const notes = [57, 55, 53, 50];
    notes.forEach((midi, i) => {
      if (!this.ctx || !this.sfxGain) return;
      const start = t + i * 0.16;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(midiToFreq(midi), start);
      g.gain.setValueAtTime(0.12, start);
      g.gain.exponentialRampToValueAtTime(0.001, start + 0.36);
      osc.connect(g);
      g.connect(this.sfxGain);
      osc.start(start);
      osc.stop(start + 0.38);
    });
  }

  // =========================================================================
  // UX / UI Micro-Interaction Sounds
  // =========================================================================

  private canPlayUi(): boolean {
    const ctx = this.ctx;
    return !!ctx && !!this.uiGain && ctx.state === "running" && !this.settings.muted && this.settings.uiEnabled;
  }

  public playUiHover() {
    const nowMs = performance.now();
    if (nowMs - this.lastHoverAt < 45) return;
    this.lastHoverAt = nowMs;
    if (!this.canPlayUi() || !this.ctx || !this.uiGain) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(1480, t);
    osc.frequency.exponentialRampToValueAtTime(1120, t + 0.024);
    g.gain.setValueAtTime(0.045, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.026);
    osc.connect(g);
    g.connect(this.uiGain);
    osc.start(t);
    osc.stop(t + 0.03);
  }

  public playUiClick() {
    if (!this.canPlayUi() || !this.ctx || !this.uiGain) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(980, t);
    osc.frequency.exponentialRampToValueAtTime(420, t + 0.038);
    g.gain.setValueAtTime(0.11, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.042);
    osc.connect(g);
    g.connect(this.uiGain);
    osc.start(t);
    osc.stop(t + 0.045);
  }

  public playUiModeSwitch() {
    if (!this.canPlayUi() || !this.ctx || !this.uiGain) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(440, t);
    osc.frequency.setValueAtTime(660, t + 0.045);
    osc.frequency.exponentialRampToValueAtTime(880, t + 0.11);
    g.gain.setValueAtTime(0.1, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.13);
    osc.connect(g);
    g.connect(this.uiGain);
    osc.start(t);
    osc.stop(t + 0.14);
  }

  public playUiModalOpen() {
    if (!this.canPlayUi() || !this.ctx || !this.uiGain) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(360, t);
    osc.frequency.exponentialRampToValueAtTime(840, t + 0.09);
    g.gain.setValueAtTime(0.09, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
    osc.connect(g);
    g.connect(this.uiGain);
    osc.start(t);
    osc.stop(t + 0.13);
  }

  public playUiModalClose() {
    if (!this.canPlayUi() || !this.ctx || !this.uiGain) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(720, t);
    osc.frequency.exponentialRampToValueAtTime(280, t + 0.085);
    g.gain.setValueAtTime(0.085, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.1);
    osc.connect(g);
    g.connect(this.uiGain);
    osc.start(t);
    osc.stop(t + 0.11);
  }

  public playUiSlide() {
    if (!this.canPlayUi() || !this.ctx || !this.uiGain) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(560, t);
    osc.frequency.exponentialRampToValueAtTime(780, t + 0.045);
    g.gain.setValueAtTime(0.075, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.055);
    osc.connect(g);
    g.connect(this.uiGain);
    osc.start(t);
    osc.stop(t + 0.06);
  }

  public playUiSuccess() {
    if (!this.canPlayUi() || !this.ctx || !this.uiGain) return;
    const t = this.ctx.currentTime;
    [740, 1110].forEach((freq, i) => {
      if (!this.ctx || !this.uiGain) return;
      const start = t + i * 0.075;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(freq, start);
      g.gain.setValueAtTime(0.11, start);
      g.gain.exponentialRampToValueAtTime(0.001, start + 0.2);
      osc.connect(g);
      g.connect(this.uiGain);
      osc.start(start);
      osc.stop(start + 0.22);
    });
  }
}

export const cosmicAudio = new CosmicAudioEngine();
