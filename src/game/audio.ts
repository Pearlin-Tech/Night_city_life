/** All sound is synthesised in the browser: no audio files. Muted until the visitor opts in. */
export class Sound {
  private ctx: AudioContext | null = null;
  private master!: GainNode;
  private rain!: GainNode;
  private timer = 0;
  enabled = false;

  setEnabled(on: boolean) {
    this.enabled = on;
    if (on && !this.ctx) this.init();
    if (!this.ctx) return;
    if (on) void this.ctx.resume();
    this.master.gain.setTargetAtTime(on ? 0.6 : 0, this.ctx.currentTime, 0.2);
  }

  setRain(level: number) {
    if (this.ctx) this.rain.gain.setTargetAtTime(level * 0.12, this.ctx.currentTime, 0.6);
  }

  private init() {
    const ctx = new AudioContext();
    this.ctx = ctx;
    this.master = ctx.createGain();
    this.master.gain.value = 0;
    this.master.connect(ctx.destination);

    const noise = ctx.createBufferSource();
    noise.buffer = this.noiseBuffer(3);
    noise.loop = true;
    const lp = ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = 2600;
    this.rain = ctx.createGain();
    this.rain.gain.value = 0.12;
    noise.connect(lp).connect(this.rain).connect(this.master);
    noise.start();

    const chords = [
      [220, 261.6, 329.6, 392],
      [174.6, 220, 261.6, 329.6],
      [196, 246.9, 293.7, 370],
      [164.8, 196, 246.9, 293.7],
    ];
    let i = 0;
    const play = () => {
      if (this.enabled) chords[i++ % chords.length].forEach((f, k) => this.tone(f, 5.5, 0.022, "triangle", k * 0.22, 1.2));
    };
    play();
    this.timer = window.setInterval(play, 5200);
  }

  private noiseBuffer(seconds: number) {
    const ctx = this.ctx!;
    const buf = ctx.createBuffer(1, ctx.sampleRate * seconds, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    return buf;
  }

  private tone(freq: number, dur: number, vol: number, type: OscillatorType = "sine", delay = 0, attack = 0.02, endFreq?: number) {
    const ctx = this.ctx;
    if (!ctx || !this.enabled) return;
    const t = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (endFreq) osc.frequency.exponentialRampToValueAtTime(endFreq, t + dur);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(vol, t + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(gain).connect(this.master);
    osc.start(t);
    osc.stop(t + dur + 0.05);
  }

  private burst(dur: number, freq: number, vol: number, pulse = 0) {
    const ctx = this.ctx;
    if (!ctx || !this.enabled) return;
    const t = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer(dur);
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = freq;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(vol, t);
    if (pulse) for (let s = 0; s < dur; s += pulse) gain.gain.setValueAtTime(s % (pulse * 2) < pulse ? vol : vol * 0.25, t + s);
    gain.gain.setTargetAtTime(0.0001, t + dur * 0.6, dur * 0.15);
    src.connect(filter).connect(gain).connect(this.master);
    src.start(t);
  }

  step() { this.burst(0.07, 900, 0.09); }
  chime() { [659, 880, 1319].forEach((f, i) => this.tone(f, 0.7, 0.09, "sine", i * 0.09)); }
  rankUp() { [392, 523, 659, 784, 1047].forEach((f, i) => this.tone(f, 1.1, 0.1, "triangle", i * 0.11)); }
  blip() { this.tone(620, 0.12, 0.07, "square"); }
  meow() { this.tone(520, 0.45, 0.09, "sawtooth", 0, 0.08, 780); this.tone(760, 0.3, 0.05, "triangle", 0.22, 0.02, 420); }
  purr() { this.burst(2.2, 180, 0.5, 0.045); }
  pulse() { this.tone(900, 0.5, 0.14, "sine", 0, 0.01, 120); this.burst(0.3, 3000, 0.08); }
  shutter() { this.burst(0.05, 6000, 0.25); this.tone(1800, 0.04, 0.05, "square", 0.06); }
  honk() { this.tone(330, 0.35, 0.09, "square"); this.tone(415, 0.35, 0.07, "square"); }

  dispose() {
    window.clearInterval(this.timer);
    void this.ctx?.close();
    this.ctx = null;
  }
}
