// audio.js — all sound is synthesized with WebAudio, no audio files and
// no network. A gobble is a fast falling sawtooth warble; pickups are
// bright blips; the escape fanfare is a little major arpeggio; being
// caught is a slow descending slide. Created lazily on the first gesture
// so browsers never block the page for autoplay.
export class SoundFX {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.muted = false;
  }

  ensure() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return true;
    }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.22;
      this.master.connect(this.ctx.destination);
      return true;
    } catch {
      return false;
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }

  tone(freq, dur, type, vol, slideTo, delay = 0) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g);
    g.connect(this.master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  gobble() {
    // Three quick "gob-gob-gob" warbles, falling in pitch.
    for (let i = 0; i < 3; i++) this.tone(420 - i * 60, 0.11, 'sawtooth', 0.5, 180, i * 0.09);
  }

  jump() {
    this.tone(300, 0.16, 'square', 0.16, 620);
  }

  pickup() {
    this.tone(880, 0.09, 'sine', 0.4, 1320);
  }

  golden() {
    this.tone(660, 0.1, 'sine', 0.4, 990);
    this.tone(990, 0.12, 'sine', 0.35, 1480, 0.07);
    this.tone(1320, 0.16, 'sine', 0.3, 1760, 0.14);
  }

  stumble() {
    this.tone(220, 0.25, 'sawtooth', 0.45, 70);
  }

  hide() {
    this.tone(520, 0.12, 'sine', 0.25, 340);
  }

  caught() {
    this.tone(392, 0.3, 'triangle', 0.4, 370);
    this.tone(370, 0.3, 'triangle', 0.4, 330, 0.28);
    this.tone(330, 0.55, 'triangle', 0.4, 165, 0.56);
  }

  escaped() {
    const notes = [523, 659, 784, 1047];
    notes.forEach((f, i) => this.tone(f, 0.22, 'triangle', 0.4, f, i * 0.13));
    this.gobble();
  }

  click() {
    this.tone(700, 0.05, 'sine', 0.3, 900);
  }
}
