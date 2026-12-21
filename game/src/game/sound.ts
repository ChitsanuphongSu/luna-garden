class CozySoundEngine {
  private ctx: AudioContext | null = null;
  private enabled = true;

  setEnabled(enabled: boolean) {
    this.enabled = enabled;
  }

  private getContext(): AudioContext | null {
    if (!this.enabled || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType = 'sine',
    volume = 0.12,
    delay = 0,
    slideToFreq?: number
  ) {
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideToFreq) {
      osc.frequency.exponentialRampToValueAtTime(slideToFreq, now + duration);
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playClick() {
    this.playTone(520, 0.07, 'triangle', 0.06, 0, 620);
  }

  playTill() {
    this.playTone(170, 0.11, 'triangle', 0.14, 0, 110);
    this.playTone(290, 0.07, 'sine', 0.06, 0.03, 210);
  }

  playPlant() {
    this.playTone(392, 0.09, 'sine', 0.1, 0, 494);
    this.playTone(587.33, 0.12, 'triangle', 0.09, 0.06);
  }

  playWater() {
    this.playTone(420, 0.09, 'sine', 0.08, 0, 640);
    this.playTone(540, 0.1, 'sine', 0.08, 0.06, 780);
    this.playTone(680, 0.11, 'sine', 0.06, 0.12, 920);
  }

  playHarvest(isSpecial = false) {
    this.playTone(523.25, 0.12, 'triangle', 0.11, 0);
    this.playTone(659.25, 0.14, 'triangle', 0.11, 0.06);
    this.playTone(783.99, 0.18, 'sine', 0.12, 0.12);
    if (isSpecial) {
      this.playTone(1046.5, 0.28, 'sine', 0.12, 0.18);
      this.playTone(1318.5, 0.32, 'sine', 0.08, 0.25);
    }
  }

  playCoin() {
    this.playTone(880, 0.1, 'sine', 0.1, 0);
    this.playTone(1174.66, 0.22, 'triangle', 0.11, 0.07);
  }

  playPetHeart() {
    this.playTone(587.33, 0.1, 'sine', 0.09, 0, 783.99);
    this.playTone(880, 0.16, 'sine', 0.09, 0.09, 987.77);
  }

  playHybridSuccess() {
    const notes = [523.25, 659.25, 783.99, 987.77, 1046.5, 1318.51];
    notes.forEach((n, idx) => {
      this.playTone(n, 0.34, idx % 2 === 0 ? 'sine' : 'triangle', 0.1, idx * 0.075);
    });
  }

  playMorningChime() {
    const chord = [392.0, 493.88, 587.33, 783.99];
    chord.forEach((n, idx) => {
      this.playTone(n, 0.55, 'sine', 0.085, idx * 0.09);
    });
  }

  playWarn() {
    this.playTone(260, 0.1, 'triangle', 0.09, 0, 220);
    this.playTone(210, 0.12, 'triangle', 0.08, 0.09, 185);
  }
}

export const soundFX = new CozySoundEngine();
