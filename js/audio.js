// Web Audio API chiptune SFX engine (no external audio files needed)
class RetroAudio {
  constructor() {
    this.ctx = null;
    this.enabled = true;
  }

  ensure() {
    if (!this.enabled) return null;
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();
    }
    if (this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  toggle() {
    this.enabled = !this.enabled;
    return this.enabled;
  }

  tone(freq, duration = 0.08, type = "square", volume = 0.07, delay = 0, slideTo = null) {
    const ctx = this.ensure();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, slideTo), now + duration);
    }
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  cursor() {
    this.tone(880, 0.04, "square", 0.04);
  }

  confirm() {
    this.tone(660, 0.05, "square", 0.05, 0);
    this.tone(990, 0.08, "square", 0.05, 0.045);
  }

  cancel() {
    this.tone(440, 0.05, "square", 0.05, 0);
    this.tone(300, 0.08, "square", 0.05, 0.04);
  }

  error() {
    this.tone(180, 0.12, "sawtooth", 0.06);
  }

  step() {
    this.tone(140, 0.025, "triangle", 0.025);
  }

  door() {
    this.tone(320, 0.08, "triangle", 0.06, 0, 180);
    this.tone(240, 0.12, "triangle", 0.05, 0.07, 110);
  }

  attack() {
    this.tone(280, 0.07, "sawtooth", 0.08, 0, 90);
    this.tone(160, 0.09, "square", 0.07, 0.04, 60);
  }

  hit() {
    this.tone(130, 0.08, "sawtooth", 0.09, 0, 50);
  }

  magic(element = "fire") {
    if (element === "fire") {
      this.tone(260, 0.12, "sawtooth", 0.07, 0, 620);
      this.tone(520, 0.16, "sawtooth", 0.06, 0.08, 160);
    } else if (element === "ice") {
      this.tone(1100, 0.07, "triangle", 0.06, 0, 1600);
      this.tone(1400, 0.1, "sine", 0.06, 0.06, 700);
    } else if (element === "thunder") {
      this.tone(900, 0.05, "square", 0.08, 0, 200);
      this.tone(1200, 0.06, "sawtooth", 0.08, 0.05, 140);
      this.tone(600, 0.14, "sawtooth", 0.06, 0.1, 80);
    } else if (element === "holy") {
      [523, 659, 784, 1046].forEach((f, i) => {
        this.tone(f, 0.12, "triangle", 0.06, i * 0.05);
      });
    } else {
      this.tone(440, 0.12, "triangle", 0.06, 0, 880);
    }
  }

  heal() {
    [523, 659, 784, 987, 1046].forEach((f, i) => {
      this.tone(f, 0.11, "sine", 0.06, i * 0.055);
    });
  }

  encounter() {
    [440, 554, 440, 587, 659, 880].forEach((f, i) => {
      this.tone(f, 0.055, "square", 0.06, i * 0.045);
    });
  }

  chest() {
    [523, 659, 784, 1046].forEach((f, i) => {
      this.tone(f, 0.14, "square", 0.055, i * 0.09);
    });
  }

  victory() {
    const seq = [
      [523, 0.09, 0.0],
      [523, 0.09, 0.11],
      [523, 0.09, 0.22],
      [523, 0.22, 0.34],
      [415, 0.22, 0.60],
      [466, 0.22, 0.85],
      [523, 0.14, 1.10],
      [466, 0.09, 1.27],
      [523, 0.36, 1.38],
    ];
    seq.forEach(([f, d, t]) => this.tone(f, d, "square", 0.055, t));
  }

  levelUp() {
    const seq = [
      [392, 0.08, 0],
      [523, 0.08, 0.08],
      [659, 0.08, 0.16],
      [784, 0.1, 0.24],
      [659, 0.08, 0.36],
      [1046, 0.3, 0.45],
    ];
    seq.forEach(([f, d, t]) => this.tone(f, d, "square", 0.055, t));
  }
}

export const audio = new RetroAudio();
