// Mossbell Garden — tiny WebAudio sound effects.
// One job: short synthesized blips for every action. No audio files, no
// network: a few oscillators and a noise buffer, built on first use.

export class SoundFX {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.master = null;
  }

  ensure() {
    if (this.ctx) return true;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.18;
      this.master.connect(this.ctx.destination);
      return true;
    } catch {
      return false;
    }
  }

  resume() {
    if (this.ensure() && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  tone(freq, dur, type = 'sine', when = 0, slideTo = null) {
    if (this.muted || !this.ensure()) return;
    const t0 = this.ctx.currentTime + when;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo !== null) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    gain.gain.setValueAtTime(0.9, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  // Soft thock of a seed going into the soil.
  plant() {
    this.tone(220, 0.09, 'triangle', 0, 140);
    this.tone(440, 0.07, 'sine', 0.05, 330);
  }

  // Falling droplets for the watering can.
  water() {
    this.tone(880, 0.08, 'sine', 0, 520);
    this.tone(740, 0.08, 'sine', 0.07, 430);
    this.tone(620, 0.1, 'sine', 0.14, 360);
  }

  // Happy two-note pick for a harvest.
  harvest() {
    this.tone(523, 0.1, 'triangle');
    this.tone(784, 0.14, 'triangle', 0.09);
  }

  // Little coin arpeggio for a prize crop.
  prize() {
    this.tone(523, 0.09, 'triangle');
    this.tone(659, 0.09, 'triangle', 0.08);
    this.tone(784, 0.12, 'triangle', 0.16);
    this.tone(1047, 0.18, 'triangle', 0.24);
  }

  // Page-turn chime when the day ends.
  endDay() {
    this.tone(392, 0.12, 'sine', 0, 330);
    this.tone(330, 0.16, 'sine', 0.1, 262);
  }

  // Dull tap for a refused action.
  denied() {
    this.tone(160, 0.1, 'square', 0, 110);
  }
}
