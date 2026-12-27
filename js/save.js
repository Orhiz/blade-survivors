```js
function defaultSave() {
  return {
    qp: 0,
    powerUps: {},
    unlockedChars: ['archer'],
    selectedChar: 'archer',
    bestTime: 0,
    bestKills: 0,
    totalRuns: 0,
    soundOn: true
  };
}

function loadSave() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return defaultSave();
    const parsed = JSON.parse(raw);
    return Object.assign(defaultSave(), parsed, { powerUps: parsed.powerUps || {} });
  } catch {
    return defaultSave();
  }
}

let save = loadSave();

function persistSave() {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch {}
}

function getSelectedChar() {
  if (!Array.isArray(save.unlockedChars)) save.unlockedChars = ['archer'];
  const id = save.selectedChar || 'archer';
  if (CHARS[id] && save.unlockedChars.includes(id)) return CHARS[id];
  return CHARS.archer;
}

function totalPowerUpRanks() {
  let t = 0;
  for (const p of POWERUPS) t += (save.powerUps[p.id] || 0);
  return t;
}

function powerUpCost(def) {
  const owned = save.powerUps[def.id] || 0;
  if (owned >= def.max) return Infinity;
  const total = totalPowerUpRanks();
  return def.base * (owned + 1) + Math.floor(40 * Math.pow(1.11, total));
}

function calculateRefundTotal() {
  const totalRanks = totalPowerUpRanks();
  let baseSum = 0;
  for (const p of POWERUPS) {
    const r = save.powerUps[p.id] || 0;
    for (let i = 1; i <= r; i++) baseSum += p.base * i;
  }
  let feeSum = 0;
  for (let k = 0; k < totalRanks; k++) feeSum += Math.floor(40 * Math.pow(1.11, k));
  return baseSum + feeSum;
}

class SoundEngine {
  constructor() { this.ctx = null; this.lastGem = 0; this.gemPitch = 0; }
  unlock() {
    if (!save.soundOn) return;
    try {
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        this.ctx = new AC();
      }
      if (this.ctx.state === 'suspended') this.ctx.resume();
    } catch {}
  }
  tone(freq, endFreq, dur, type = 'triangle', vol = 0.08, delay = 0) {
    if (!save.soundOn || !this.ctx || this.ctx.state !== 'running') return;
    try {
      const t = this.ctx.currentTime + delay;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(Math.max(30, freq), t);
      if (endFreq !== freq) osc.frequency.exponentialRampToValueAtTime(Math.max(30, endFreq), t + dur);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(vol, t + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      osc.connect(gain); gain.connect(this.ctx.destination);
      osc.start(t); osc.stop(t + dur + 0.02);
    } catch {}
  }
  slash()     { this.tone(920, 320, 0.09, 'sawtooth', 0.045); }
  arrow()     { this.tone(540, 1180, 0.12, 'triangle', 0.055); }
  explode()   { this.tone(180, 42, 0.28, 'sawtooth', 0.11); this.tone(620, 110, 0.16, 'triangle', 0.06); }
  hit()       { this.tone(240 + Math.random() * 80, 90, 0.045, 'square', 0.025); }
  playerHit() { this.tone(170, 55, 0.2, 'sawtooth', 0.13); }
  gem() {
    const now = performance.now();
    if (now - this.lastGem < 60) return;
    if (now - this.lastGem < 380) this.gemPitch = Math.min(10, this.gemPitch + 1);
    else this.gemPitch = 0;
    this.lastGem = now;
    const base = 540 * Math.pow(1.06, this.gemPitch);
    this.tone(base, base * 1.25, 0.075, 'sine', 0.05);
  }
  coin()    { this.tone(980, 1480, 0.08, 'triangle', 0.065); this.tone(1320, 1760, 0.09, 'sine', 0.05, 0.05); }
  levelUp() { [523, 659, 784, 1046].forEach((f, i) => this.tone(f, f * 1.02, 0.22, 'triangle', 0.08, i * 0.065)); }
  chest()   { [392, 523, 659, 784, 1046, 1318].forEach((f, i) => this.tone(f, f * 1.01, 0.26, 'triangle', 0.075, i * 0.06)); }
  ubw() {
    this.tone(110, 38, 0.75, 'sawtooth', 0.16);
    this.tone(880, 220, 0.45, 'triangle', 0.09, 0.05);
    this.tone(1320, 1760, 0.5, 'sine', 0.07, 0.14);
    [440, 554, 659].forEach((f, i) => this.tone(f, f * 1.005, 0.65, 'triangle', 0.065, 0.25 + i * 0.05));
  }
  revive() { [440, 554, 659, 880, 1108].forEach((f, i) => this.tone(f, f, 0.3, 'sine', 0.09, i * 0.07)); }
}

const sfx = new SoundEngine();
```