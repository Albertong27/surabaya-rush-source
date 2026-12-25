// All sounds are synthesised, so there is nothing to download.
const ENGINE = { motorbike: [62, 'sawtooth', .05], car: [46, 'sawtooth', .045], bus: [30, 'square', .05], bicycle: null };
export class Sound {
  constructor(muted) { this.muted = muted; this.tick = 0; this.honkT = 5; }
  start() {
    if (!this.ctx) {
      const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
      const c = this.ctx = new C(), n = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = n.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      this.noise = n; this.out = c.createGain(); this.out.gain.value = this.muted ? 0 : .8;
      const comp = c.createDynamicsCompressor(); this.out.connect(comp); comp.connect(c.destination);
      this.lp = c.createBiquadFilter(); this.lp.type = 'lowpass'; this.eg = c.createGain(); this.eg.gain.value = 0; this.o1 = c.createOscillator(); this.o2 = c.createOscillator(); this.o2.type = 'triangle';
      this.o1.connect(this.lp); this.o2.connect(this.lp); this.lp.connect(this.eg); this.eg.connect(this.out); this.o1.start(); this.o2.start();
      const bed = (type, f, q) => { const s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain(); s.buffer = n; s.loop = true; b.type = type; b.frequency.value = f; b.Q.value = q; g.gain.value = 0; s.connect(b); b.connect(g); g.connect(this.out); s.start(); return g; };
      this.wind = bed('bandpass', 420, .5); this.street = bed('lowpass', 190, .4); this.rain = bed('highpass', 2400, .3); this.skid = bed('bandpass', 1300, 3);
    }
    this.ctx.resume();
  }
  setMuted(m) { this.muted = m; if (this.ctx) this.out.gain.setTargetAtTime(m ? 0 : .8, this.ctx.currentTime, .03); }
  quiet() { if (this.ctx) for (const g of [this.eg, this.wind, this.street, this.rain, this.skid]) g.gain.setTargetAtTime(0, this.ctx.currentTime, .06); }
  update(dt, { key, v, vmax, wet, brake, scrape, near }) {
    if (!this.ctx) return; const t = this.ctx.currentTime, set = (p, x, k = .06) => p.setTargetAtTime(x, t, k), e = ENGINE[key], r = Math.min(1.4, v / vmax);
    if (e) { const g = Math.min(3.999, r * 4), f = e[0] * (.95 + (g % 1) * .75 + Math.floor(g) * .22); this.o1.type = e[1]; set(this.o1.frequency, f); set(this.o2.frequency, f * 2.01); set(this.lp.frequency, 260 + r * 900); set(this.eg.gain, e[2] * (brake ? .55 : 1) * (.7 + r * .6)); }
    else { set(this.eg.gain, 0); if ((this.tick -= dt * v) < 0) { this.tick = 1.5; this.blip(2100, .018, .02, 'square'); } }
    set(this.wind.gain, r * r * .09); set(this.street.gain, .16); set(this.rain.gain, wet * .11, .4); set(this.skid.gain, scrape ? .12 : brake && v > 6 ? .035 : 0);
    // other drivers use their horns
    if ((this.honkT -= dt) < 0) { this.honkT = 3.5 + Math.random() * 7; if (near.length) { const c = near[Math.floor(Math.random() * near.length)]; this.honk(c.type, c.pan, c.d); } }
  }
  env(g, vol, len, at = 0) { const t = this.ctx.currentTime + at; g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(.0002, vol), t + .008); g.gain.exponentialRampToValueAtTime(.0001, t + len); return t; }
  blip(f, vol, len, type = 'sine', at = 0, to = f, pan = 0) {
    if (!this.ctx) return; const o = this.ctx.createOscillator(), g = this.ctx.createGain(); let end = g; o.type = type; const t = this.env(g, vol, len, at); o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(to, t + len);
    if (this.ctx.createStereoPanner) { end = this.ctx.createStereoPanner(); end.pan.value = pan; g.connect(end); } o.connect(g); end.connect(this.out); o.start(t); o.stop(t + len + .02);
  }
  hiss(f, vol, len, type = 'lowpass') { if (!this.ctx) return; const s = this.ctx.createBufferSource(), b = this.ctx.createBiquadFilter(), g = this.ctx.createGain(); s.buffer = this.noise; b.type = type; b.frequency.value = f; const t = this.env(g, vol, len); s.connect(b); b.connect(g); g.connect(this.out); s.start(t, Math.random()); s.stop(t + len + .02); }
  honk(type, pan, d) { const v = .07 * Math.max(.25, 1 - d / 60), f = { moto: 520, car: 400, angkot: 360, bus: 210, becak: 1500 }[type] || 420; if (type === 'becak') { this.blip(f, v, .3, 'sine', 0, f, pan); this.blip(f, v, .3, 'sine', .18, f, pan); return; } for (const at of [0, .17]) { this.blip(f, v, .13, 'square', at, f, pan); this.blip(f * 1.25, v * .7, .13, 'square', at, f * 1.25, pan); } }
  crash(p) { this.hiss(900 + p * 500, .5 + p * .3, .35 + p * .2); this.blip(120, .4, .25, 'triangle', 0, 45); this.hiss(4200, .12, .5, 'highpass'); }
  bump() { this.blip(95, .5, .14, 'triangle', 0, 50); this.hiss(500, .25, .1); }
  splash() { this.hiss(1500, .16, .3, 'highpass'); }
  near(n) { this.hiss(1100, .12, .22, 'bandpass'); this.blip(620 + n * 90, .07, .16, 'sine'); }
  good() { this.blip(660, .09, .12); this.blip(880, .09, .2, 'sine', .1); }
  fine() { this.blip(300, .1, .16, 'square'); this.blip(220, .1, .28, 'square', .17); }
  over() { [392, 330, 262].forEach((f, i) => this.blip(f, .13, .35, 'triangle', .25 + i * .2)); }
  click() { this.blip(700, .05, .05, 'triangle'); }
}
