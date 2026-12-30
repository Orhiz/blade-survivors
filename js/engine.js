const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d', { alpha: false });

const input = { keys: new Set(), joyActive: false, joyId: null, joyOx: 0, joyOy: 0, joyX: 0, joyY: 0, vecX: 0, vecY: 0, maxR: 56 };
let viewW = 800, viewH = 600, camZoom = 1;

const state = {
  mode: 'title', time: 0, endless: false, victoryAchieved: false,
  kills: 0, runQP: 0, rerollsLeft: 0, skipsLeft: 0, shake: 0, hitFlash: 0,
  ubwTimer: 0, ubwDuration: 10, ubwBlend: 0, ubwFireCd: 0, ubwQuoteTimer: 0,
  tgTimer: 0, tgDuration: 6, tgBlend: 0, tgPulseCd: 0,
  dpTimer: 0, dpDuration: 8, dpBlend: 0, dpPulseCd: 0,
  dexSlides: 0, dexVetTimer: 0, dexVetTarget: null, dexCleanTimer: 0,
  assStillTimer: 0, assParryCd: 0, assSlashCount: 0, assWasStill: false,
  spawnTimer: 0, waveEventDone: {}, breakableTimer: 0,
  camX: 0, camY: 0, pendingChests: 0, toastTimer: 0, defeatTimer: 0
};

let player = null;
let enemies = [], projectiles = [], enemyShots = [], fallingSwords = [], slashes = [], explosions = [], gems = [], breakables = [], particles = [], floats = [];
let weaponTimers = {};
let orbitalAngle = 0;

function resetJoystick() { input.joyActive = false; input.joyId = null; input.vecX = 0; input.vecY = 0; }

function updateJoy(cx, cy) {
  const dx = cx - input.joyOx, dy = cy - input.joyOy;
  const dist = Math.hypot(dx, dy);
  const clamped = Math.min(dist, input.maxR);
  const ang = Math.atan2(dy, dx);
  input.joyX = input.joyOx + Math.cos(ang) * clamped;
  input.joyY = input.joyOy + Math.sin(ang) * clamped;
  if (dist < 6) { input.vecX = 0; input.vecY = 0; }
  else { const m = clamped / input.maxR; input.vecX = Math.cos(ang) * m; input.vecY = Math.sin(ang) * m; }
}

function getMoveVector() {
  if (input.joyActive) return { x: input.vecX, y: input.vecY };
  let x = 0, y = 0;
  if (input.keys.has('w') || input.keys.has('arrowup')) y -= 1;
  if (input.keys.has('s') || input.keys.has('arrowdown')) y += 1;
  if (input.keys.has('a') || input.keys.has('arrowleft')) x -= 1;
  if (input.keys.has('d') || input.keys.has('arrowright')) x += 1;
  const d = Math.hypot(x, y);
  return d > 1 ? { x: x / d, y: y / d } : { x, y };
}

function resize() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  viewW = window.innerWidth; viewH = window.innerHeight;
  canvas.width = Math.floor(viewW * dpr); canvas.height = Math.floor(viewH * dpr);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const minSide = Math.min(viewW, viewH);
  camZoom = minSide < 460 ? 0.80 : (minSide < 640 ? 0.90 : 1.0);
}

function computeStats() {
  const pu = save.powerUps;
  const ch = (player && player.charId && CHARS[player.charId]) ? CHARS[player.charId] : getSelectedChar();
  const lvP = (id) => (player && player.passives[id]) ? player.passives[id] : 0;
  const assVit = ch.id === 'assassin' && (state.assStillTimer >= 0.65 || state.tgTimer > 0);
  const dexSlideMight = ch.id === 'dexter' ? (state.dexSlides || 0) * 0.015 : 0;
  const might = 1 + (pu.might || 0) * 0.05 + lvP('azoth') * 0.10 + lvP('whetstone') * 0.10 + lvP('code_of_harry') * 0.10 + dexSlideMight;
  const armor = (pu.armor || 0) + lvP('shroud') + lvP('stillness') + lvP('wooden_slide_box');
  const maxHp = Math.round((100 + lvP('shroud') * 12 + lvP('stillness') * 12 + lvP('wooden_slide_box') * 12) * (1 + (pu.maxHp || 0) * 0.10) * (ch.hpMult || 1));
  const recovery = 0.1 + (pu.recovery || 0) * 0.2 + lvP('pendant') * 0.4;
  let cd = 1 - (pu.cooldown || 0) * 0.04 - lvP('circuit') * 0.08 - lvP('gale_step') * 0.08 - lvP('apron_kit') * 0.08;
  if (state.ubwTimer > 0) cd *= 0.62;
  else if (state.tgTimer > 0) cd *= 0.70;
  else if (state.dpTimer > 0) cd *= 0.66;
  if (assVit && state.tgTimer <= 0) cd *= 0.68;
  cd = Math.max(0.32, cd);
  const area = (1 + (pu.area || 0) * 0.08 + lvP('jewel') * 0.12 + lvP('kodachi_oil') * 0.12 + lvP('duct_tape') * 0.12) * (assVit ? 1.22 : 1);
  const projSpeed = 1 + (pu.speed || 0) * 0.12 + lvP('hawkeye') * 0.15 + lvP('vitrification') * 0.15 + lvP('veterinarian_alias') * 0.15;
  const duration = 1 + (pu.duration || 0) * 0.15 + lvP('pendant') * 0.14 + lvP('kodachi_oil') * 0.10 + lvP('duct_tape') * 0.10;
  const amount = pu.amount || 0;
  const dexCleanSpd = (ch.id === 'dexter' && state.dexCleanTimer >= 3) ? 1.15 : 1;
  const moveSpeed = 178 * (ch.spdMult || 1) * (1 + (pu.moveSpeed || 0) * 0.07 + lvP('reinforce') * 0.14 + lvP('footwork') * 0.14 + lvP('nitrile_gloves') * 0.14) * dexCleanSpd * (state.ubwTimer > 0 ? 1.18 : (state.tgTimer > 0 ? 1.24 : (state.dpTimer > 0 ? 1.26 : 1)));
  const magnet = 98 * (1 + (pu.magnet || 0) * 0.25 + lvP('reinforce') * 0.22 + lvP('footwork') * 0.18 + lvP('nitrile_gloves') * 0.18);
  const luck = 1 + (pu.luck || 0) * 0.10 + lvP('golden') * 0.10 + lvP('discipline') * 0.10 + lvP('neat_monster') * 0.10;
  const growth = 1 + (pu.growth || 0) * 0.06 + lvP('golden') * 0.06 + lvP('discipline') * 0.06 + lvP('neat_monster') * 0.06;
  const curse = 1 + (pu.curse || 0) * 0.10;
  const greed = 1 + (pu.greed || 0) * 0.15 + lvP('golden') * 0.15 + lvP('discipline') * 0.14 + lvP('neat_monster') * 0.14 + (pu.curse || 0) * 0.10;
  const npRate = 1 + (pu.npRate || 0) * 0.15;
  const dexSlideCrit = ch.id === 'dexter' ? (state.dexSlides || 0) * 0.01 : 0;
  const crit = ch.baseCrit + lvP('hawkeye') * 0.04 + lvP('vitrification') * 0.05 + lvP('veterinarian_alias') * 0.04 + (pu.luck || 0) * 0.03 + dexSlideCrit + (assVit && state.tgTimer <= 0 ? 0.25 : 0) + (state.ubwTimer > 0 ? 0.30 : (state.tgTimer > 0 ? 0.35 : (state.dpTimer > 0 ? 0.38 : 0)));
  return { might, armor, maxHp, recovery, cd, area, projSpeed, duration, amount, moveSpeed, magnet, luck, growth, curse, greed, npRate, crit };
}

function showToast(msg, dur = 2.5) {
  const el = document.getElementById('toast');
  el.textContent = msg; el.classList.remove('hidden'); state.toastTimer = dur;
}

function addFloat(x, y, text, color = '#fff', size = 13) {
  if (floats.length > 70) floats.shift();
  floats.push({ x: x + (Math.random() - 0.5) * 14, y, vy: -48, text, color, size, life: 0.65, maxLife: 0.65 });
}

function addBurst(x, y, color, count = 6, spd = 120) {
  for (let i = 0; i < count; i++) {
    if (particles.length >= 220) break;
    const a = Math.random() * Math.PI * 2, v = (0.35 + Math.random() * 0.75) * spd;
    particles.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, color, r: 2 + Math.random() * 2.5, life: 0.25 + Math.random() * 0.22, maxLife: 0.45 });
  }
}

function nearestEnemy(ox, oy, maxDist = 720, skipSet = null) {
  let best = null, bd = maxDist * maxDist;
  for (let i = 0; i < enemies.length; i++) {
    const e = enemies[i];
    if (e.dead || (skipSet && skipSet.has(e))) continue;
    const dx = e.x - ox, dy = e.y - oy, d = dx * dx + dy * dy;
    if (d < bd) { bd = d; best = e; }
  }
  return best;
}

function newRun() {
  sfx.unlock(); resetJoystick();
  const activeCh = getSelectedChar();
  state.mode = 'playing'; state.time = 0; state.endless = false; state.victoryAchieved = false;
  state.kills = 0; state.runQP = 0;
  state.rerollsLeft = save.powerUps.reroll || 0; state.skipsLeft = save.powerUps.skip || 0;
  state.shake = 0; state.hitFlash = 0;
  state.ubwTimer = 0; state.ubwBlend = 0; state.ubwFireCd = 0; state.ubwQuoteTimer = 0;
  state.tgTimer = 0; state.tgBlend = 0; state.tgPulseCd = 0;
  state.dpTimer = 0; state.dpBlend = 0; state.dpPulseCd = 0;
  state.dexSlides = 0; state.dexVetTimer = 0.5; state.dexVetTarget = null; state.dexCleanTimer = 0;
  state.assStillTimer = 0; state.assParryCd = 0; state.assSlashCount = 0; state.assWasStill = false;
  state.spawnTimer = 0; state.waveEventDone = {}; state.breakableTimer = 2;
  state.camX = 0; state.camY = 0; state.pendingChests = 0; state.defeatTimer = 0;
  player = {
    charId: activeCh.id, x: 0, y: 0, r: 14, facingX: 1, facingY: 0, moving: false, anim: 0,
    hp: 100, maxHp: 100, xp: 0, nextXp: 6, level: 1, iFrames: 0,
    hurtAnimTimer: 0, atkAnimTimer: 0,
    revivalsLeft: save.powerUps.revival || 0, np: 0,
    weapons: { [activeCh.startWeapon]: 1 }, evolved: {}, passives: {}
  };
  const st = computeStats(); player.maxHp = st.maxHp; player.hp = st.maxHp;
  enemies = []; projectiles = []; enemyShots = []; fallingSwords = []; slashes = [];
  explosions = []; gems = []; breakables = []; particles = []; floats = [];
  weaponTimers = { [activeCh.startWeapon]: 0.12 };
  for (let i = 0; i < 6; i++) spawnBreakable();
  for (let i = 0; i < 12; i++) spawnEnemy('skeleton', (Math.PI * 2 * i) / 12, 320 + Math.random() * 80);
  hideAllScreens();
  document.getElementById('hud').classList.remove('hidden');
  document.getElementById('ubwBanner').classList.add('hidden');
  document.getElementById('bossBar').classList.add('hidden');
  updateHUDInventory();
  showToast('Survive 10:00 — Defeat the Shadow Giant!');
}

function damageEnemy(e, rawDmg, kx = 0, ky = 0, knock = 65, isExec = false) {
  if (e.dead) return;
  const st = computeStats();
  const isDex = player && player.charId === 'dexter';
  const isCrit = (isExec === 'crit') || Math.random() < st.crit;
  const critMult = (isDex && state.dexCleanTimer >= 3) ? 2.15 : 1.85;
  const vetMult = (isDex && e === state.dexVetTarget) ? 1.75 : 1;
  const sedated = e.slowTimer > 0 || e.trapTimer > 0;
  const doExec = isDex && sedated && (isExec || state.dpTimer > 0);
  const execMult = doExec ? 2.1 : 1;
  const dmg = Math.max(1, Math.round(rawDmg * st.might * (isCrit ? critMult : 1) * vetMult * execMult));
  e.hp -= dmg; e.hitFlash = 0.09;
  if (doExec && !e.boss && e.hp > 0 && e.hp <= e.maxHp * 0.30) { e.hp = 0; addFloat(e.x, e.y - e.r - 12, 'EXECUTE!', '#ef4444', 17); }
  if (e.kbResist < 1 && knock > 0) { const k = knock * (1 - e.kbResist); e.vx += kx * k; e.vy += ky * k; }
  const col = doExec ? '#fb7185' : (isCrit ? '#fde047' : '#ffffff');
  addFloat(e.x, e.y - e.r, doExec ? `${dmg}!!` : (isCrit ? `${dmg}!` : `${dmg}`), col, (doExec || isCrit) ? 16 : 12);
  if (e.hp <= 0) killEnemy(e); else sfx.hit();
}

function killEnemy(e) {
  if (e.dead) return;
  e.dead = true; state.kills++;
  const st = computeStats();
  if (state.ubwTimer <= 0 && state.tgTimer <= 0 && state.dpTimer <= 0) player.np = Math.min(100, player.np + (e.npVal || 1.0) * st.npRate);
  addBurst(e.x, e.y, e.burstColor || '#dc2626', e.boss ? 28 : (e.elite ? 14 : 6), e.boss ? 220 : 125);
  if (e.boss) {
    state.shake = Math.max(state.shake, 16); sfx.explode();
    const qp = Math.round(e.qp * st.greed); state.runQP += qp;
    addFloat(e.x, e.y - 24, `+${qp} QP`, '#f5c451', 20);
    dropGem(e.x, e.y, e.xp, true);
    if (e.finalBoss && !state.victoryAchieved) { triggerVictory(); return; }
    state.pendingChests++; showToast('Boss Slain! Relic Chest Manifested!'); openNextChest(); return;
  }
  if (e.elite) {
    state.runQP += Math.round(e.qp * st.greed);
    gems.push({ x: e.x, y: e.y, type: 'chest', val: 1, r: 13, mag: false });
    sfx.explode(); return;
  }
  dropGem(e.x, e.y, e.xp, false);
  if (player && player.charId === 'dexter') {
    if (e === state.dexVetTarget) {
      state.dexVetTarget = null; state.dexVetTimer = 0.45;
      gems.push({ x: e.x, y: e.y - 6, type: 'slide_trophy', val: 1, r: 10, mag: false });
    } else if (state.dpTimer > 0 && Math.random() < 0.20) {
      gems.push({ x: e.x, y: e.y - 4, type: 'slide_trophy', val: 1, r: 10, mag: false });
    }
  }
  if (Math.random() < 0.025 * st.luck) {
    gems.push({ x: e.x + 8, y: e.y + 4, type: 'qp', val: Math.round((4 + state.time * 0.04) * st.greed), r: 10, mag: false });
  }
}

function dropGem(x, y, val, big = false) {
  if (!big && gems.length > 165) {
    const t = gems.find(g => g.type === 'gem' && Math.hypot(g.x - x, g.y - y) < 120);
    if (t) { t.val += val; return; }
  }
  gems.push({ x, y, type: 'gem', val, r: val >= 10 ? 7.5 : (val >= 4 ? 6.5 : 5.5), mag: false });
}

function spawnBreakable() {
  if (breakables.length >= 14) return;
  const a = Math.random() * Math.PI * 2, d = 340 + Math.random() * 290;
  breakables.push({ x: player.x + Math.cos(a) * d, y: player.y + Math.sin(a) * d, r: 14, kind: Math.random() < 0.5 ? 'lantern' : 'brazier' });
}

function breakObject(b) {
  addBurst(b.x, b.y, '#fb923c', 10, 110);
  const st = computeStats(), roll = Math.random() * 100;
  if (roll < 28) gems.push({ x: b.x, y: b.y, type: 'qp', val: Math.round((8 + Math.random() * 10) * st.greed), r: 10, mag: false });
  else if (roll < 56) gems.push({ x: b.x, y: b.y, type: 'tofu', val: 24, r: 10, mag: false });
  else if (roll < 78) gems.push({ x: b.x, y: b.y, type: 'spark', val: 32, r: 10, mag: false });
  else if (roll < 91) gems.push({ x: b.x, y: b.y, type: 'magnet', val: 1, r: 10, mag: false });
  else gems.push({ x: b.x, y: b.y, type: 'purge', val: 1, r: 10, mag: false });
}

function spawnEnemy(kind, ang = null, dist = null) {
  const def = ENEMY_DEFS[kind];
  if (!def.boss && !def.elite && enemies.length >= 220) return;
  const st = computeStats();
  const minScale = 1 + state.time / 190;
  const endlessBoost = state.time > STAGE_DURATION ? 1 + (state.time - STAGE_DURATION) / 140 : 1;
  const a = ang === null ? Math.random() * Math.PI * 2 : ang;
  const d = dist === null ? (Math.max(viewW, viewH) * 0.56 / camZoom + 60 + Math.random() * 80) : dist;
  const hp = Math.round(def.hp * minScale * endlessBoost * st.curse);
  enemies.push({
    kind, name: def.name, x: player.x + Math.cos(a) * d, y: player.y + Math.sin(a) * d, vx: 0, vy: 0,
    hp, maxHp: hp,
    spd: def.spd * (1 + Math.min(0.55, state.time / 660)) * (0.94 + Math.random() * 0.12) * Math.min(1.55, st.curse),
    r: def.r, dmg: Math.round(def.dmg * (1 + state.time / 480)),
    xp: def.xp, qp: def.qp, npVal: def.npVal, color: def.color, burstColor: def.burst,
    kbResist: def.kb, elite: !!def.elite, boss: !!def.boss, finalBoss: !!def.finalBoss, shooter: !!def.shooter,
    shootCd: 2.0 + Math.random() * 1.4, hitFlash: 0, anim: Math.random() * 6, dead: false
  });
}

function updateWaveDirector(dt) {
  const t = state.time, st = computeStats();
  const evt = (k, s, fn) => { if (t >= s && !state.waveEventDone[k]) { state.waveEventDone[k] = true; fn(); } };
  evt('hound1', 120, () => { spawnEnemy('hound'); showToast('Elite Approaching: Shadow Hound!'); });
  evt('ring1', 180, () => { for (let i = 0; i < 24; i++) spawnEnemy('skeleton', (Math.PI * 2 * i) / 24, 410); showToast('Encirclement!'); });
  evt('golem1', 240, () => { spawnEnemy('golem'); showToast('Mini-Boss: Demonic Golem!'); });
  evt('hound2', 330, () => { spawnEnemy('hound'); spawnEnemy('hound'); });
  evt('ring2', 390, () => { for (let i = 0; i < 28; i++) spawnEnemy('hassan', (Math.PI * 2 * i) / 28, 430); showToast('Hassan Ambush!'); });
  evt('knight1', 450, () => { spawnEnemy('knight'); showToast('Boss: Dark Knight Appears!'); });
  evt('finalBoss', 570, () => { spawnEnemy('giant'); showToast('⚠ FINAL BOSS: SHADOW GIANT!'); });
  if (t > STAGE_DURATION + 45) {
    const slot = Math.floor((t - STAGE_DURATION) / 90);
    evt('endBoss_' + slot, STAGE_DURATION + 45 + slot * 90, () => { spawnEnemy(slot % 2 === 0 ? 'knight' : 'golem'); spawnEnemy('hound'); });
  }
  state.spawnTimer -= dt;
  if (state.spawnTimer <= 0) {
    state.spawnTimer = Math.max(0.22, 1.05 - t * 0.00145) / Math.min(2.0, st.curse);
    const batch = Math.min(10, 2 + Math.floor(t / 58));
    for (let i = 0; i < batch; i++) {
      const r = Math.random();
      let kind = 'skeleton';
      if (t < 35) kind = 'skeleton';
      else if (t < 90) kind = r < 0.55 ? 'skeleton' : 'wisp';
      else if (t < 180) kind = r < 0.38 ? 'skeleton' : (r < 0.68 ? 'wisp' : 'mud');
      else if (t < 300) kind = r < 0.24 ? 'skeleton' : (r < 0.52 ? 'wisp' : (r < 0.78 ? 'mud' : 'hassan'));
      else kind = r < 0.18 ? 'skeleton' : (r < 0.38 ? 'wisp' : (r < 0.66 ? 'mud' : 'hassan'));
      spawnEnemy(kind);
    }
  }
  state.breakableTimer -= dt;
  if (state.breakableTimer <= 0) { state.breakableTimer = 5.5; spawnBreakable(); }
}

function triggerUBW() {
  if (state.mode !== 'playing' || !player) return;
  if (state.ubwTimer > 0 || state.tgTimer > 0 || state.dpTimer > 0) return;
  if (player.np < 100) { showToast(`NP Gauge: ${Math.floor(player.np)}%`, 1.2); return; }
  sfx.ubw();
  const st = computeStats();
  player.np = 0;
  if (player.charId === 'assassin') { activateTsubameGaeshi(st); return; }
  if (player.charId === 'dexter') { activateDarkPassenger(st); return; }
  state.ubwDuration = 10 * st.duration; state.ubwTimer = state.ubwDuration;
  state.ubwQuoteTimer = 2.6; state.ubwFireCd = 0.08; state.shake = 18; state.hitFlash = 0.35;
  player.iFrames = Math.max(player.iFrames, 1.5);
  const b = document.getElementById('ubwBanner');
  document.getElementById('ubwTitle').textContent = 'UNLIMITED BLADE WORKS';
  document.getElementById('ubwQuote').textContent = UBW_QUOTES[Math.floor(Math.random() * UBW_QUOTES.length)];
  b.classList.remove('hidden');
  enemyShots.length = 0;
  explosions.push({ x: player.x, y: player.y, r: 0, maxR: 380, color: '#f59e0b', life: 0.5, maxLife: 0.5, hitSet: new Set(), dmg: 55 });
  for (const e of enemies) {
    const dx = e.x - player.x, dy = e.y - player.y, d = Math.hypot(dx, dy) || 1;
    if (d < 420) damageEnemy(e, 60, dx / d, dy / d, 240);
  }
}

function spawnTGSlashBurst(cx, cy, r, dmg, forceCrit = false) {
  const base = Math.random() * Math.PI * 2;
  for (let k = 0; k < 3; k++) {
    slashes.push({ x: cx, y: cy, fixed: true, ang: base + (Math.PI * 2 * k) / 3, r, life: 0.30, maxLife: 0.30, arcHalf: 1.38, lineW: 19, coreW: 6, color: k === 1 ? '#38bdf8' : '#818cf8', coreColor: '#f8fafc', dmg, hitSet: new Set(), exec: forceCrit ? 'crit' : false });
  }
  for (let s = enemyShots.length - 1; s >= 0; s--) {
    const es = enemyShots[s];
    if (Math.hypot(es.x - cx, es.y - cy) < r + es.r + 16) { addBurst(es.x, es.y, '#818cf8', 4, 90); enemyShots.splice(s, 1); }
  }
}

function activateTsubameGaeshi(st) {
  state.tgDuration = 5.0 * st.duration; state.tgTimer = state.tgDuration;
  state.tgPulseCd = 0.55; state.assParryCd = 0; state.assStillTimer = 1.0;
  state.ubwQuoteTimer = 2.2; state.shake = 16; state.hitFlash = 0.26;
  player.iFrames = Math.max(player.iFrames, 1.4);
  const b = document.getElementById('ubwBanner');
  document.getElementById('ubwTitle').textContent = 'TSUBAME GAESHI';
  document.getElementById('ubwQuote').textContent = '"Three concurrent blades — space itself yields."';
  b.classList.remove('hidden');
  enemyShots.length = 0;
  spawnTGSlashBurst(player.x, player.y, 195 * st.area, 92, true);
  const prio = enemies.filter(e => !e.dead && Math.hypot(e.x - player.x, e.y - player.y) < 520)
    .sort((a, b) => (b.boss ? 2 : (b.elite ? 1 : 0)) - (a.boss ? 2 : (a.elite ? 1 : 0)) || b.maxHp - a.maxHp).slice(0, 2);
  for (const tg of prio) spawnTGSlashBurst(tg.x, tg.y, 130 * st.area, 68, true);
}

function updateSpecials(dt) {
  if (state.ubwTimer > 0) {
    state.ubwTimer -= dt; state.ubwBlend = Math.min(1, state.ubwBlend + dt * 2.2);
    state.ubwQuoteTimer -= dt;
    if (state.ubwQuoteTimer <= 0) document.getElementById('ubwBanner').classList.add('hidden');
    state.ubwFireCd -= dt;
    if (state.ubwFireCd <= 0) {
      state.ubwFireCd = 0.16;
      const target = nearestEnemy(player.x, player.y, 700), st = computeStats();
      for (let k = 0; k < 2; k++) {
        const ang = target ? Math.atan2(target.y - player.y, target.x - player.x) + (Math.random() - 0.5) * 0.45 : Math.random() * Math.PI * 2;
        const offA = ang + Math.PI / 2, off = (Math.random() - 0.5) * 150, spd = 620 * st.projSpeed;
        projectiles.push({ kind: 'ubw_blade', x: player.x + Math.cos(offA) * off - Math.cos(ang) * 45, y: player.y + Math.sin(offA) * off - Math.sin(ang) * 45, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd, ang, dmg: 34, pierce: 2, r: 10, life: 1.35, color: k === 0 ? '#f5c451' : '#e2e8f0', hitSet: new Set() });
      }
    }
    if (state.ubwTimer <= 0) { state.ubwTimer = 0; document.getElementById('ubwBanner').classList.add('hidden'); showToast('Reality Marble Faded...', 1.6); }
  } else state.ubwBlend = Math.max(0, state.ubwBlend - dt * 0.9);

  if (state.tgTimer > 0) {
    player.np = 0; state.tgTimer -= dt; state.tgBlend = Math.min(1, state.tgBlend + dt * 3.0);
    state.ubwQuoteTimer -= dt;
    if (state.ubwQuoteTimer <= 0) document.getElementById('ubwBanner').classList.add('hidden');
    state.tgPulseCd -= dt;
    if (state.tgPulseCd <= 0) {
      state.tgPulseCd = 0.65; sfx.slash();
      const st = computeStats();
      const prio = enemies.filter(e => !e.dead && Math.hypot(e.x - player.x, e.y - player.y) < 440)
        .sort((a, b) => (b.boss ? 2 : (b.elite ? 1 : 0)) - (a.boss ? 2 : (a.elite ? 1 : 0)) || b.maxHp - a.maxHp)[0];
      spawnTGSlashBurst(prio ? prio.x : player.x, prio ? prio.y : player.y, 132 * st.area, 56, true);
    }
    if (state.tgTimer <= 0) { state.tgTimer = 0; document.getElementById('ubwBanner').classList.add('hidden'); showToast('Vitrification Faded...', 1.5); }
  } else state.tgBlend = Math.max(0, state.tgBlend - dt * 1.4);
  updateDarkPassenger(dt);
}

function activateDarkPassenger(st) {
  state.dpDuration = 7.0 * st.duration; state.dpTimer = state.dpDuration;
  state.dpPulseCd = 0.48; state.ubwQuoteTimer = 2.4; state.shake = 15; state.hitFlash = 0.28;
  player.iFrames = Math.max(player.iFrames, 1.5);
  const b = document.getElementById('ubwBanner');
  document.getElementById('ubwTitle').textContent = 'THE KILL ROOM';
  document.getElementById('ubwQuote').textContent = '"Tonight\'s the night. Everyone is on the table."';
  b.classList.remove('hidden');
  enemyShots.length = 0;
  // Sedate entire screen & auto-execute weakened non-bosses!
  for (const e of enemies) {
    if (e.dead) continue;
    e.slowTimer = Math.max(e.slowTimer || 0, 3.6);
    if (!e.boss && e.hp <= e.maxHp * 0.35) { addFloat(e.x, e.y - e.r - 10, 'EXECUTE!', '#ef4444', 16); killEnemy(e); }
  }
}

function updateDarkPassenger(dt) {
  if (state.dpTimer > 0) {
    player.np = 0; state.dpTimer -= dt; state.dpBlend = Math.min(1, state.dpBlend + dt * 3.0);
    state.ubwQuoteTimer -= dt;
    if (state.ubwQuoteTimer <= 0) document.getElementById('ubwBanner').classList.add('hidden');
    state.dpPulseCd -= dt;
    if (state.dpPulseCd <= 0) {
      state.dpPulseCd = 0.48; sfx.slash();
      const st = computeStats();
      const tgt = (state.dexVetTarget && !state.dexVetTarget.dead) ? state.dexVetTarget : nearestEnemy(player.x, player.y, 460);
      const ang = tgt ? Math.atan2(tgt.y - player.y, tgt.x - player.x) : Math.atan2(player.facingY, player.facingX);
      slashes.push({ x: player.x, y: player.y, ang, r: 108 * st.area, life: 0.18, maxLife: 0.18, arcHalf: 0.58, lineW: 13, coreW: 4, color: '#dc2626', coreColor: '#fecaca', dmg: 42, hitSet: new Set(), exec: true });
    }
    if (state.dpTimer <= 0) {
      state.dpTimer = 0; document.getElementById('ubwBanner').classList.add('hidden');
      // Disposal: Slice of Life overboard sweep!
      enemyShots.length = 0; state.shake = 12; sfx.explode();
      for (const e of enemies) {
        if (!e.dead && (e.slowTimer > 0 || e.trapTimer > 0)) {
          const dx = e.x - player.x, dy = e.y - player.y, d = Math.hypot(dx, dy) || 1;
          damageEnemy(e, 75, dx / d, dy / d, 190, true);
        }
      }
      showToast('Disposal Complete — No Trace Left.', 1.9);
    }
  } else state.dpBlend = Math.max(0, state.dpBlend - dt * 1.4);
}

function fireWeapon(id, lv, evo) {
  const def = WEAPONS[id], st = computeStats();
  const countBase = def.baseCount + Math.floor(lv / 2) + st.amount + (evo ? 2 : 0);
  const dmgBase = def.baseDmg * (1 + (lv - 1) * 0.16) * (evo ? 1.75 : 1);
  const area = def.baseArea * st.area * (1 + (lv - 1) * 0.05) * (evo ? 1.35 : 1);
  const faceAng = Math.atan2(player.facingY, player.facingX);
  if (player.charId === 'archer' && (id === 'kanshou' || id === 'caladbolg' || id === 'caliburn')) player.atkAnimTimer = 0.26;

  if (id === 'kanshou') {
    const n = Math.min(8, countBase); sfx.slash();
    for (let i = 0; i < n; i++) {
      const target = nearestEnemy(player.x, player.y, 560);
      const base = target ? Math.atan2(target.y - player.y, target.x - player.x) : faceAng;
      const ang = base + (i - (n - 1) / 2) * (evo ? 0.30 : 0.24), spd = (evo ? 470 : 410) * st.projSpeed;
      projectiles.push({ kind: evo ? 'overedge' : 'kanshou', isWhite: i % 2 === 1, x: player.x, y: player.y, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd, spin: 0, dmg: dmgBase, r: (evo ? 24 : 14) * area, life: 1.55 * st.duration, maxLife: 1.55 * st.duration, hitCdMap: new Map() });
    }
    if (evo) slashes.push({ x: player.x, y: player.y, ang: faceAng, r: 108 * area, life: 0.26, maxLife: 0.26, color: '#f8fafc', dmg: dmgBase * 0.9, hitSet: new Set(), overedge: true });
  } else if (id === 'caladbolg') {
    const n = Math.min(4, 1 + Math.floor(lv / 4) + st.amount + (evo ? 1 : 0)); sfx.arrow();
    for (let i = 0; i < n; i++) {
      const target = nearestEnemy(player.x, player.y, 680);
      const ang = (target ? Math.atan2(target.y - player.y, target.x - player.x) : faceAng) + (i - (n - 1) / 2) * 0.22;
      const spd = 450 * st.projSpeed;
      projectiles.push({ kind: evo ? 'caladbolg_evo' : 'caladbolg', x: player.x, y: player.y, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd, ang, dmg: dmgBase, expR: (evo ? 132 : 84) * area, r: 11 * area, life: 1.5, pierce: evo ? 2 : 1, hitSet: new Set(), evo });
    }
  } else if (id === 'hrunting') {
    const n = Math.min(6, 1 + Math.floor(lv / 3) + st.amount + (evo ? 2 : 0)); sfx.arrow();
    for (let i = 0; i < n; i++) {
      const ang = Math.random() * Math.PI * 2, spd = 410 * st.projSpeed;
      projectiles.push({ kind: evo ? 'hrunting_evo' : 'hrunting', x: player.x, y: player.y, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd, ang, spd, dmg: dmgBase, bounces: evo ? 6 : (2 + Math.floor(lv / 2)), r: 10 * area, life: 2.6 * st.duration, hitSet: new Set(), target: null, evo });
    }
  } else if (id === 'blade_rain') {
    const n = Math.min(10, 2 + Math.floor(lv * 0.85) + st.amount + (evo ? 4 : 0));
    for (let i = 0; i < n; i++) {
      let tx = player.x + (Math.random() - 0.5) * 420, ty = player.y + (Math.random() - 0.5) * 320;
      if (enemies.length && Math.random() < 0.8) { const e = enemies[Math.floor(Math.random() * enemies.length)]; tx = e.x + (Math.random() - 0.5) * 35; ty = e.y + (Math.random() - 0.5) * 35; }
      fallingSwords.push({ tx, ty, delay: 0.25 + i * 0.08, r: (evo ? 60 : 42) * area, dmg: dmgBase, struck: false, linger: evo ? 0.8 : 0.35, evo });
    }
  } else if (id === 'caliburn') {
    sfx.slash();
    const target = nearestEnemy(player.x, player.y, 420);
    const ang = target ? Math.atan2(target.y - player.y, target.x - player.x) : faceAng;
    for (let w = 0; w < ((lv >= 5 || evo) ? 2 : 1); w++) {
      slashes.push({ x: player.x, y: player.y, ang: ang + (w === 1 ? Math.PI : 0), r: (evo ? 175 : 112) * area, life: 0.32, maxLife: 0.32, color: evo ? '#fef08a' : '#f5c451', dmg: dmgBase, hitSet: new Set(), evo });
    }
    if (evo) {
      const spd = 680 * st.projSpeed;
      projectiles.push({ kind: 'excalibur_beam', x: player.x, y: player.y, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd, ang, dmg: dmgBase * 1.15, pierce: 99, r: 44 * area, life: 1.1, hitSet: new Set() });
    }
  } else if (id === 'black_keys') {
    const n = Math.min(9, 2 + Math.floor(lv / 2) + st.amount + (evo ? 3 : 0)); sfx.slash();
    const target = nearestEnemy(player.x, player.y, 600);
    const base = target ? Math.atan2(target.y - player.y, target.x - player.x) : faceAng;
    for (let i = 0; i < n; i++) {
      const ang = base + (i - (n - 1) / 2) * (evo ? 0.14 : 0.11), spd = (evo ? 680 : 560) * st.projSpeed;
      projectiles.push({ kind: evo ? 'judgement_key' : 'black_key', x: player.x, y: player.y, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd, ang, dmg: dmgBase, pierce: evo ? 4 : (lv >= 5 ? 2 : 1), r: (evo ? 12 : 8) * area, life: 1.25, hitSet: new Set(), evo });
    }
  } else if (id === 'kill_knife') {
    sfx.slash();
    const vet = (state.dexVetTarget && !state.dexVetTarget.dead && Math.hypot(state.dexVetTarget.x - player.x, state.dexVetTarget.y - player.y) < 340) ? state.dexVetTarget : null;
    const sed = !vet ? enemies.find(e => !e.dead && (e.slowTimer > 0 || e.trapTimer > 0) && Math.hypot(e.x - player.x, e.y - player.y) < 300) : null;
    const target = vet || sed || nearestEnemy(player.x, player.y, 320);
    const base = target ? Math.atan2(target.y - player.y, target.x - player.x) : faceAng;
    const strikes = evo ? 2 : (lv >= 5 ? 2 : 1);
    for (let k = 0; k < strikes; k++) {
      slashes.push({ x: player.x, y: player.y, ang: base + (strikes === 2 ? (k === 0 ? -0.22 : 0.22) : 0), r: (evo ? 124 : 92) * area, life: 0.16, maxLife: 0.16, arcHalf: evo ? 0.68 : 0.52, lineW: evo ? 15 : 10, coreW: 4, color: evo ? '#ef4444' : '#e2e8f0', coreColor: '#ffffff', dmg: dmgBase * (evo ? 1.25 : 1), hitSet: new Set(), evo, exec: true });
    }
  } else if (id === 'm99_syringe') {
    const n = Math.min(7, 2 + Math.floor(lv / 2) + st.amount + (evo ? 2 : 0)); sfx.arrow();
    const unsed = enemies.find(e => !e.dead && !(e.slowTimer > 0) && Math.hypot(e.x - player.x, e.y - player.y) < 580);
    const target = unsed || nearestEnemy(player.x, player.y, 600);
    const base = target ? Math.atan2(target.y - player.y, target.x - player.x) : faceAng;
    for (let i = 0; i < n; i++) {
      const ang = base + (i - (n - 1) / 2) * (evo ? 0.20 : 0.16), spd = (evo ? 660 : 540) * st.projSpeed;
      projectiles.push({ kind: evo ? 'm99_evo' : 'm99_dart', x: player.x, y: player.y, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd, ang, dmg: dmgBase, pierce: evo ? 4 : 1, r: (evo ? 11 : 8) * area, life: 1.25, hitSet: new Set(), evo });
    }
  } else if (id === 'bone_saw') {
    const n = Math.min(5, 1 + Math.floor(lv / 3) + st.amount + (evo ? 2 : 0)); sfx.slash();
    const target = nearestEnemy(player.x, player.y, 500);
    const base = target ? Math.atan2(target.y - player.y, target.x - player.x) : faceAng;
    for (let i = 0; i < n; i++) {
      const ang = base + (i - (n - 1) / 2) * 0.28, spd = (evo ? 460 : 390) * st.projSpeed;
      projectiles.push({ kind: evo ? 'dismember_saw' : 'bone_saw', x: player.x, y: player.y, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd, spin: 0, dmg: dmgBase, r: (evo ? 24 : 16) * area, life: 1.55 * st.duration, maxLife: 1.55 * st.duration, hitCdMap: new Map(), evo, exec: true });
    }
  } else if (id === 'plastic_drop') {
    const n = Math.min(6, 2 + Math.floor(lv / 2) + st.amount + (evo ? 2 : 0));
    for (let i = 0; i < n; i++) {
      let tx = player.x + (Math.random() - 0.5) * 320, ty = player.y + (Math.random() - 0.5) * 240;
      if (enemies.length && Math.random() < 0.85) { const e = enemies[Math.floor(Math.random() * enemies.length)]; tx = e.x; ty = e.y; }
      fallingSwords.push({ kind: 'plastic_wrap', tx, ty, delay: 0.16 + i * 0.08, r: (evo ? 78 : 56) * area, dmg: dmgBase, struck: false, linger: (evo ? 4.2 : 2.6) * st.duration, maxLinger: (evo ? 4.2 : 2.6) * st.duration, tickCd: 0.4, evo });
    }
  } else if (id === 'cleaver_throw') {
    const n = Math.min(5, 1 + Math.floor(lv / 3) + st.amount + (evo ? 2 : 0)); sfx.slash();
    const target = nearestEnemy(player.x, player.y, 580);
    const base = target ? Math.atan2(target.y - player.y, target.x - player.x) : faceAng;
    for (let i = 0; i < n; i++) {
      const ang = base + (i - (n - 1) / 2) * 0.22, spd = (evo ? 540 : 450) * st.projSpeed;
      projectiles.push({ kind: evo ? 'butcher_cleaver' : 'cleaver', x: player.x, y: player.y, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd, ang, dmg: dmgBase, pierce: evo ? 6 : 3, r: (evo ? 18 : 13) * area, life: 1.35, hitSet: new Set(), evo });
    }
  } else if (id === 'monohoshizao') {
    sfx.slash();
    const target = nearestEnemy(player.x, player.y, 380);
    const base = target ? Math.atan2(target.y - player.y, target.x - player.x) : faceAng;
    state.assSlashCount = ((state.assSlashCount || 0) + 1) % 3;
    const isRefract = state.assSlashCount === 0;
    if (isRefract) {
      addFloat(player.x, player.y - 26, 'III', '#38bdf8', 14);
      for (let k = 0; k < 3; k++) {
        slashes.push({ x: player.x, y: player.y, ang: base + (k - 1) * 0.58, r: (evo ? 148 : 114) * area, life: 0.26, maxLife: 0.26, arcHalf: 1.42, lineW: evo ? 19 : 14, coreW: 5, color: k === 1 ? '#38bdf8' : '#818cf8', coreColor: '#ffffff', dmg: dmgBase * (evo ? 1.45 : 1.35), hitSet: new Set(), evo, exec: 'crit' });
      }
      if (evo) slashes.push({ x: player.x, y: player.y, ang: base + Math.PI, r: 120 * area, life: 0.25, maxLife: 0.25, arcHalf: 1.3, lineW: 16, coreW: 4, color: '#a78bfa', coreColor: '#f8fafc', dmg: dmgBase * 1.2, hitSet: new Set(), evo, exec: 'crit' });
    } else {
      const swings = evo ? 2 : (lv >= 5 ? 2 : 1);
      for (let k = 0; k < swings; k++) {
        slashes.push({ x: player.x, y: player.y, ang: base + (k === 1 ? Math.PI : 0), r: (evo ? 132 : 98) * area, life: 0.22, maxLife: 0.22, arcHalf: evo ? 1.42 : 1.28, lineW: evo ? 18 : 13, coreW: evo ? 5 : 3.5, color: evo ? '#38bdf8' : '#818cf8', coreColor: '#f8fafc', dmg: dmgBase * (evo ? 1.15 : 1), hitSet: new Set(), evo });
      }
    }
  } else if (id === 'swallow_flurry') {
    const vit = state.assStillTimer >= 0.65 || state.tgTimer > 0;
    const n = Math.min(8, 2 + Math.floor(lv / 2) + st.amount + (evo ? 3 : 0)); sfx.slash();
    const target = nearestEnemy(player.x, player.y, 460);
    const base = target ? Math.atan2(target.y - player.y, target.x - player.x) : faceAng;
    for (let i = 0; i < n; i++) {
      const ang = base + (i - (n - 1) / 2) * (evo ? 0.16 : 0.13) + (Math.random() - 0.5) * 0.05;
      const spd = (evo ? 700 : 600) * st.projSpeed * (vit ? 1.4 : 1);
      projectiles.push({ kind: evo ? 'gale_swallow' : 'swallow_cut', x: player.x, y: player.y, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd, ang, dmg: dmgBase * (vit ? 1.15 : 1), pierce: (evo ? 3 : 1) + (vit ? 1 : 0), r: (evo ? 12 : 9) * area, life: evo ? 0.68 : 0.52, hitSet: new Set(), evo });
    }
  } else if (id === 'moon_split') {
    const vit = state.assStillTimer >= 0.65 || state.tgTimer > 0;
    sfx.slash();
    const target = nearestEnemy(player.x, player.y, 380);
    const base = target ? Math.atan2(target.y - player.y, target.x - player.x) : faceAng;
    for (let set = 0; set < ((evo || vit) ? 2 : 1); set++) {
      const dir = base + (set === 1 ? Math.PI : 0);
      [-0.50, 0.50].forEach((off, idx) => slashes.push({ x: player.x, y: player.y, ang: dir + off, r: (evo ? 142 : 102) * area, life: 0.24, maxLife: 0.24, arcHalf: 0.95, lineW: evo ? 17 : 12, coreW: 4, color: idx === 0 ? '#a78bfa' : '#38bdf8', coreColor: '#fff', dmg: dmgBase * (evo ? 1.2 : 1), hitSet: new Set(), evo }));
    }
  } else if (id === 'temple_dash') {
    const target = nearestEnemy(player.x, player.y, 460);
    const base = target ? Math.atan2(target.y - player.y, target.x - player.x) : faceAng;
    const n = Math.min(7, 3 + Math.floor(lv / 2) + st.amount + (evo ? 2 : 0));
    for (let i = 0; i < n; i++) {
      const dist = 56 + i * 52;
      fallingSwords.push({ kind: 'shadow_cut', tx: player.x + Math.cos(base) * dist, ty: player.y + Math.sin(base) * dist, delay: 0.10 + i * 0.06, r: (evo ? 62 : 46) * area, dmg: dmgBase, struck: false, linger: 0.34, evo });
    }
  } else if (id === 'iai_draw') {
    const vit = state.assStillTimer >= 0.65 || state.tgTimer > 0;
    sfx.slash();
    const n = Math.min(4, 1 + Math.floor(lv / 4) + st.amount + (evo ? 1 : 0));
    const target = nearestEnemy(player.x, player.y, 580);
    const base = target ? Math.atan2(target.y - player.y, target.x - player.x) : faceAng;
    for (let i = 0; i < n; i++) {
      const ang = base + (i - (n - 1) / 2) * 0.24, spd = (evo ? 580 : 490) * st.projSpeed;
      projectiles.push({ kind: evo ? 'vacuum_wave' : 'iai_wave', x: player.x, y: player.y, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd, ang, dmg: dmgBase * (vit ? 1.55 : 1), pierce: evo ? 8 : 4, r: (evo ? 32 : 21) * area * (vit ? 1.35 : 1), life: 0.92, hitSet: new Set(), evo });
    }
  }
}

function updateOrbitals(id, spinDir, cdField, sparkCol) {
  if (!player.weapons[id]) return;
  const st = computeStats(), lv = player.weapons[id], evo = !!player.evolved[id];
  const count = (id === 'rho_aias' || id === 'blood_slides') ? (evo ? 7 : Math.min(6, 2 + Math.floor(lv / 2) + st.amount)) : (evo ? 6 : Math.min(5, 2 + Math.floor(lv / 2) + st.amount));
  const orbitR = (evo ? 85 : 67) * st.area, rad = (evo ? 22 : 17) * st.area;
  const slideBonus = id === 'blood_slides' ? (1 + (state.dexSlides || 0) * 0.04) : 1;
  const dmg = WEAPONS[id].baseDmg * (1 + (lv - 1) * 0.18) * (evo ? 1.8 : 1) * slideBonus;
  for (let i = 0; i < count; i++) {
    const tBoost = (id === 'tempest_guard' && (state.assStillTimer >= 0.65 || state.tgTimer > 0)) ? 1.75 : 1;
    const a = spinDir * tBoost * orbitalAngle + (Math.PI * 2 * i) / count;
    const px = player.x + Math.cos(a) * orbitR, py = player.y + Math.sin(a) * orbitR;
    for (let s = enemyShots.length - 1; s >= 0; s--) {
      const es = enemyShots[s];
      if (Math.hypot(es.x - px, es.y - py) < rad + es.r + 8) {
        addBurst(es.x, es.y, sparkCol, 5, 95); enemyShots.splice(s, 1);
        if (id === 'tempest_guard' && state.tgTimer <= 0) player.np = Math.min(100, player.np + 2.5);
      }
    }
    for (let j = 0; j < enemies.length; j++) {
      const e = enemies[j];
      if (e.dead || (e[cdField] && e[cdField] > 0)) continue;
      if (Math.hypot(e.x - px, e.y - py) < rad + e.r) {
        const dx = e.x - player.x, dy = e.y - player.y, d = Math.hypot(dx, dy) || 1;
        damageEnemy(e, dmg, dx / d, dy / d, evo ? 150 : 100);
        e[cdField] = evo ? 0.27 : 0.41;
      }
    }
  }
}

function updateWeapons(dt) {
  const st = computeStats();
  orbitalAngle += dt * ((player.evolved.rho_aias || player.evolved.tempest_guard) ? 3.2 : 2.35);
  for (const id of Object.keys(player.weapons)) {
    if (id === 'rho_aias' || id === 'tempest_guard' || id === 'blood_slides') continue;
    weaponTimers[id] = (weaponTimers[id] || 0) - dt;
    if (weaponTimers[id] <= 0) {
      weaponTimers[id] = WEAPONS[id].baseCd * st.cd * (player.evolved[id] ? 0.80 : 1);
      fireWeapon(id, player.weapons[id], !!player.evolved[id]);
    }
  }
  updateOrbitals('rho_aias', 1, 'aiasCd', '#f472b6');
  updateOrbitals('tempest_guard', -1.25, 'tempestCd', '#c4b5fd');
  updateOrbitals('blood_slides', 0.95, 'slideCd', '#ef4444');
}

function checkBreakableHit(x, y, r) {
  for (let i = breakables.length - 1; i >= 0; i--) {
    if (Math.hypot(breakables[i].x - x, breakables[i].y - y) < r + breakables[i].r) { breakObject(breakables[i]); breakables.splice(i, 1); }
  }
}

function hurtPlayer(rawDmg) {
  if (player.iFrames > 0) return;
  if (player.charId === 'assassin' && (state.assStillTimer >= 0.65 || state.tgTimer > 0) && state.assParryCd <= 0) {
    const stP = computeStats();
    state.assParryCd = 2.6; player.iFrames = 0.78; state.shake = Math.max(state.shake, 9);
    if (state.tgTimer <= 0) player.np = Math.min(100, player.np + 8);
    sfx.slash(); addFloat(player.x, player.y - 26, 'PARRY!', '#a5b4fc', 18);
    spawnTGSlashBurst(player.x, player.y, 138 * stP.area, 52, true);
    for (const e of enemies) {
      if (e.dead) continue;
      const dx = e.x - player.x, dy = e.y - player.y, d = Math.hypot(dx, dy) || 1;
      if (d < 155) { e.vx += (dx / d) * 190 * (1 - e.kbResist); e.vy += (dy / d) * 190 * (1 - e.kbResist); }
    }
    return;
  }
  const st = computeStats(), dmg = Math.max(1, rawDmg - st.armor);
  player.hp -= dmg; player.iFrames = 0.36; player.hurtAnimTimer = 0.24;
  if (player.charId === 'dexter' && state.dexCleanTimer >= 3) { state.dexCleanTimer = 0; showToast('CODE SLIP! No Trace Lost', 1.4); } else if (player.charId === 'dexter') state.dexCleanTimer = 0;
  state.hitFlash = 0.22; state.shake = Math.max(state.shake, 7);
  sfx.playerHit(); addFloat(player.x, player.y - 20, `-${dmg}`, '#f87171', 15);
  if (player.hp <= 0) {
    if (player.revivalsLeft > 0) {
      player.revivalsLeft--; player.hp = Math.round(player.maxHp * 0.5); player.iFrames = 2.6;
      sfx.revive(); state.shake = 14; enemyShots.length = 0;
      explosions.push({ x: player.x, y: player.y, r: 0, maxR: 280, color: '#fde047', life: 0.45, maxLife: 0.45, hitSet: new Set(), dmg: 70 });
      showToast('REVIVAL! Command Seal Restores You!', 2.4);
    } else if (player.charId === 'archer' && typeof hasArcherDefeatAnim === 'function' && hasArcherDefeatAnim()) {
      resetJoystick(); state.mode = 'defeating'; state.defeatTimer = 0;
    } else endRun(false);
  }
}

function collectPickup(g) {
  const st = computeStats();
  if (g.type === 'gem') {
    sfx.gem(); player.xp += g.val * st.growth;
    if (player.xp >= player.nextXp) {
      player.xp -= player.nextXp; player.level++;
      player.nextXp = Math.round(7 + player.level * 6.5 + Math.pow(player.level, 1.42) * 1.75);
      openLevelUp();
    }
  } else if (g.type === 'qp') {
    sfx.coin(); state.runQP += g.val; addFloat(player.x, player.y - 16, `+${g.val} QP`, '#f5c451', 14);
  } else if (g.type === 'tofu') {
    sfx.coin(); const heal = Math.round(g.val * (1 + (save.powerUps.maxHp || 0) * 0.1));
    player.hp = Math.min(player.maxHp, player.hp + heal);
    const food = player.charId === 'assassin' ? 'Rice Ball!' : (player.charId === 'dexter' ? 'Pork Sandwich!' : 'Mapo Tofu!');
    addFloat(player.x, player.y - 18, `+${heal} HP (${food})`, '#34d399', 14);
  } else if (g.type === 'spark') {
    sfx.coin(); player.np = Math.min(100, player.np + g.val); addFloat(player.x, player.y - 18, `NP +${g.val}%`, '#f97316', 14);
  } else if (g.type === 'magnet') {
    sfx.chest(); for (const o of gems) if (o.type === 'gem' || o.type === 'qp') o.mag = true;
    showToast(player.charId === 'assassin' ? 'Wind Calls! Gathering All Essence!' : (player.charId === 'dexter' ? 'Blood Trail! Gathering All Evidence!' : 'Leyline Surge! Gathering All Mana!'), 1.8);
  } else if (g.type === 'purge') {
    sfx.ubw(); state.hitFlash = 0.4; enemyShots.length = 0;
    for (const e of enemies) if (!e.boss) killEnemy(e);
    showToast(player.charId === 'assassin' ? 'Gate Cleared!' : (player.charId === 'dexter' ? 'Clean Sweep! No Trace Left!' : 'Baptismal Purge!'), 1.8);
  } else if (g.type === 'slide_trophy') {
    sfx.coin();
    state.dexSlides = Math.min(30, (state.dexSlides || 0) + 1);
    player.hp = Math.min(player.maxHp, player.hp + 4);
    if (state.dpTimer <= 0) player.np = Math.min(100, player.np + 4);
    addFloat(player.x, player.y - 20, `SLIDE ${state.dexSlides}/30 (+4 HP)`, '#fca5a5', 14);
  } else if (g.type === 'chest') { state.pendingChests++; openNextChest(); }
}

function update(dt) {
  if (state.mode === 'defeating') {
    state.defeatTimer += dt;
    if (state.defeatTimer >= 0.72) endRun(false);
    return;
  }
  if (state.mode !== 'playing') return;
  state.time += dt;
  if (state.shake > 0) state.shake = Math.max(0, state.shake - dt * 36);
  if (state.hitFlash > 0) state.hitFlash = Math.max(0, state.hitFlash - dt);
  if (state.toastTimer > 0) { state.toastTimer -= dt; if (state.toastTimer <= 0) document.getElementById('toast').classList.add('hidden'); }

  const st = computeStats();
  if (st.maxHp !== player.maxHp) { const diff = st.maxHp - player.maxHp; player.maxHp = st.maxHp; if (diff > 0) player.hp += diff; player.hp = Math.min(player.hp, player.maxHp); }
  player.hp = Math.min(player.maxHp, player.hp + st.recovery * dt);
  if (state.ubwTimer <= 0 && state.tgTimer <= 0 && state.dpTimer <= 0) player.np = Math.min(100, player.np + 0.9 * st.npRate * dt);
  if (player.iFrames > 0) player.iFrames -= dt;
  if (player.hurtAnimTimer > 0) player.hurtAnimTimer -= dt;
  if (player.atkAnimTimer > 0) player.atkAnimTimer -= dt;

  const mv = getMoveVector();
  player.moving = (mv.x !== 0 || mv.y !== 0);
  if (state.assParryCd > 0) state.assParryCd -= dt;
  if (player.moving) {
    player.x += mv.x * st.moveSpeed * dt; player.y += mv.y * st.moveSpeed * dt; player.facingX = mv.x; player.facingY = mv.y; player.anim += dt * 11;
    if (player.charId === 'assassin' && state.tgTimer <= 0) {
      if (state.assWasStill) {
        state.assWasStill = false; state.assStillTimer = 0; sfx.slash();
        slashes.push({ x: player.x, y: player.y, ang: Math.atan2(mv.y, mv.x), r: 118 * st.area, life: 0.22, maxLife: 0.22, arcHalf: 1.25, lineW: 15, coreW: 4, color: '#38bdf8', coreColor: '#ffffff', dmg: 38, hitSet: new Set(), exec: 'crit' });
      } else state.assStillTimer = Math.max(0, state.assStillTimer - dt * 3.0);
    }
  } else {
    player.anim += dt * 2.5;
    if (player.charId === 'assassin') {
      state.assStillTimer = Math.min(1.0, state.assStillTimer + dt * 1.6);
      if (state.assStillTimer >= 0.65) state.assWasStill = true;
    }
  }
  state.camX += (player.x - state.camX) * Math.min(1, dt * 10);
  state.camY += (player.y - state.camY) * Math.min(1, dt * 10);

  if (player.charId === 'dexter') {
    state.dexCleanTimer += dt;
    if (!state.dexVetTarget || state.dexVetTarget.dead) {
      state.dexVetTarget = null; state.dexVetTimer -= dt;
      if (state.dexVetTimer <= 0) {
        state.dexVetTimer = 0.8;
        let best = null, bestScore = -1;
        for (const e of enemies) {
          if (e.dead) continue;
          const d = Math.hypot(e.x - player.x, e.y - player.y);
          if (d > 560) continue;
          const sc = (e.boss ? 10000 : (e.elite ? 5000 : e.maxHp)) - d * 0.25;
          if (sc > bestScore) { bestScore = sc; best = e; }
        }
        state.dexVetTarget = best;
      }
    }
  }
  updateSpecials(dt);
  updateWaveDirector(dt);
  updateWeapons(dt);

  for (let i = projectiles.length - 1; i >= 0; i--) {
    const p = projectiles[i]; p.life -= dt;
    if (p.kind === 'kanshou' || p.kind === 'overedge' || p.kind === 'bone_saw' || p.kind === 'dismember_saw') {
      p.spin += dt * (p.kind === 'overedge' ? 20 : 16);
      const prog = 1 - p.life / p.maxLife;
      if (prog > 0.36) {
        const dx = player.x - p.x, dy = player.y - p.y, d = Math.hypot(dx, dy) || 1, spd = (p.kind === 'overedge' ? 560 : 480) * st.projSpeed;
        p.vx += ((dx / d) * spd - p.vx) * Math.min(1, dt * 8); p.vy += ((dy / d) * spd - p.vy) * Math.min(1, dt * 8);
        if (prog > 0.48 && d < 22) { projectiles.splice(i, 1); continue; }
      }
      p.x += p.vx * dt; p.y += p.vy * dt; checkBreakableHit(p.x, p.y, p.r);
      for (const e of enemies) {
        if (e.dead) continue;
        const last = p.hitCdMap.get(e) || 0;
        if (last > 0) { p.hitCdMap.set(e, last - dt); continue; }
        if (Math.hypot(e.x - p.x, e.y - p.y) < p.r + e.r) { p.hitCdMap.set(e, 0.28); const d = Math.hypot(p.vx, p.vy) || 1; damageEnemy(e, p.dmg, p.vx / d, p.vy / d, 80, p.exec || false); }
      }
    } else if (p.kind === 'hrunting' || p.kind === 'hrunting_evo') {
      if (!p.target || p.target.dead || p.hitSet.has(p.target)) p.target = nearestEnemy(p.x, p.y, 440, p.hitSet);
      if (p.target) {
        const ta = Math.atan2(p.target.y - p.y, p.target.x - p.x), diff = Math.atan2(Math.sin(ta - p.ang), Math.cos(ta - p.ang));
        p.ang += Math.max(-dt * 9, Math.min(dt * 9, diff)); p.vx = Math.cos(p.ang) * p.spd; p.vy = Math.sin(p.ang) * p.spd;
      }
      p.x += p.vx * dt; p.y += p.vy * dt; checkBreakableHit(p.x, p.y, p.r);
      for (const e of enemies) {
        if (e.dead || p.hitSet.has(e)) continue;
        if (Math.hypot(e.x - p.x, e.y - p.y) < p.r + e.r) {
          p.hitSet.add(e); p.bounces--; damageEnemy(e, p.dmg, Math.cos(p.ang), Math.sin(p.ang), 55); addBurst(p.x, p.y, '#ef4444', 4, 80);
          p.target = nearestEnemy(p.x, p.y, 380, p.hitSet); if (p.bounces <= 0) { p.life = 0; break; }
        }
      }
    } else {
      p.x += p.vx * dt; p.y += p.vy * dt; checkBreakableHit(p.x, p.y, p.r);
      for (const e of enemies) {
        if (e.dead || p.hitSet.has(e)) continue;
        if (Math.hypot(e.x - p.x, e.y - p.y) < p.r + e.r) {
          p.hitSet.add(e); const d = Math.hypot(p.vx, p.vy) || 1;
          damageEnemy(e, p.dmg, p.vx / d, p.vy / d, p.kind === 'excalibur_beam' ? 140 : 50);
          if (p.kind === 'm99_dart' || p.kind === 'm99_evo') e.slowTimer = Math.max(e.slowTimer || 0, p.evo ? 2.4 : 1.5);
          if (p.kind === 'caladbolg' || p.kind === 'caladbolg_evo') {
            sfx.explode(); state.shake = Math.max(state.shake, p.evo ? 8 : 5);
            explosions.push({ x: p.x, y: p.y, r: 8, maxR: p.expR, color: p.evo ? '#c084fc' : '#a78bfa', life: 0.36, maxLife: 0.36, hitSet: new Set(), dmg: p.dmg * 1.15, pull: !!p.evo });
          }
          p.pierce--; if (p.pierce <= 0) { p.life = 0; break; }
        }
      }
    }
    if (p.life <= 0) projectiles.splice(i, 1);
  }

  for (let i = fallingSwords.length - 1; i >= 0; i--) {
    const f = fallingSwords[i];
    if (!f.struck) {
      f.delay -= dt;
      if (f.delay <= 0) {
        f.struck = true; sfx.slash(); addBurst(f.tx, f.ty, f.evo ? '#f5c451' : '#7dd3fc', 7, 110); checkBreakableHit(f.tx, f.ty, f.r);
        for (const e of enemies) if (!e.dead && Math.hypot(e.x - f.tx, e.y - f.ty) < f.r + e.r) { damageEnemy(e, f.dmg, 0, 0, 40); if (f.kind === 'plastic_wrap') e.slowTimer = Math.max(e.slowTimer || 0, f.evo ? 2.2 : 1.3); }
      }
    } else {
      f.linger -= dt;
      if (f.kind === 'plastic_wrap') {
        f.tickCd = (f.tickCd || 0.42) - dt;
        for (const e of enemies) {
          if (!e.dead && Math.hypot(e.x - f.tx, e.y - f.ty) < f.r * 0.95 + e.r) {
            e.trapTimer = Math.max(e.trapTimer || 0, 0.25);
            e.slowTimer = Math.max(e.slowTimer || 0, 0.6);
          }
        }
        if (f.tickCd <= 0) {
          f.tickCd = f.evo ? 0.34 : 0.46;
          for (const e of enemies) if (!e.dead && Math.hypot(e.x - f.tx, e.y - f.ty) < f.r * 0.95 + e.r) damageEnemy(e, f.dmg * 0.55, 0, 0, 0, f.evo);
        }
      }
      if (f.linger <= 0) fallingSwords.splice(i, 1);
    }
  }

  for (let i = slashes.length - 1; i >= 0; i--) {
    const s = slashes[i]; s.life -= dt;
    if (!s.fixed) { s.x = player.x; s.y = player.y; }
    checkBreakableHit(s.x + Math.cos(s.ang) * (s.r * 0.5), s.y + Math.sin(s.ang) * (s.r * 0.5), s.r * 0.55);
    for (const e of enemies) {
      if (e.dead || s.hitSet.has(e)) continue;
      const dx = e.x - s.x, dy = e.y - s.y, dist = Math.hypot(dx, dy);
      if (dist < s.r + e.r) {
        const diff = Math.abs(Math.atan2(Math.sin(Math.atan2(dy, dx) - s.ang), Math.cos(Math.atan2(dy, dx) - s.ang)));
        if (diff < (s.arcHalf || (s.overedge ? 1.45 : 1.15))) { s.hitSet.add(e); damageEnemy(e, s.dmg, dx / (dist || 1), dy / (dist || 1), 160, s.exec || false); }
      }
    }
    if (s.life <= 0) slashes.splice(i, 1);
  }

  for (let i = explosions.length - 1; i >= 0; i--) {
    const ex = explosions[i]; ex.life -= dt; ex.r = ex.maxR * (1 - ex.life / ex.maxLife);
    for (const e of enemies) {
      if (e.dead) continue;
      const dx = e.x - ex.x, dy = e.y - ex.y, d = Math.hypot(dx, dy) || 1;
      if (d < ex.r + e.r) {
        if (ex.pull && !e.boss) { e.x -= (dx / d) * 140 * dt; e.y -= (dy / d) * 140 * dt; }
        if (!ex.hitSet.has(e)) { ex.hitSet.add(e); damageEnemy(e, ex.dmg, dx / d, dy / d, ex.pull ? 0 : 120); }
      }
    }
    if (ex.life <= 0) explosions.splice(i, 1);
  }

  for (let i = enemies.length - 1; i >= 0; i--) {
    const e = enemies[i]; if (e.dead) { enemies.splice(i, 1); continue; }
    if (e.hitFlash > 0) e.hitFlash -= dt;
    if (e.aiasCd > 0) e.aiasCd -= dt;
    if (e.tempestCd > 0) e.tempestCd -= dt;
    if (e.slideCd > 0) e.slideCd -= dt;
    if (e.slowTimer > 0) e.slowTimer -= dt;
    if (e.trapTimer > 0) e.trapTimer -= dt;
    e.anim += dt * 7;
    const dx = player.x - e.x, dy = player.y - e.y, dist = Math.hypot(dx, dy) || 1;
    if (!e.boss && dist > 980) { const a = Math.random() * Math.PI * 2; e.x = player.x + Math.cos(a) * 560; e.y = player.y + Math.sin(a) * 480; continue; }
    e.vx *= Math.pow(0.06, dt); e.vy *= Math.pow(0.06, dt);
    const slowMult = e.trapTimer > 0 ? 0.30 : (e.slowTimer > 0 ? 0.40 : 1);
    e.x += ((dx / dist) * e.spd * slowMult + e.vx) * dt; e.y += ((dy / dist) * e.spd * slowMult + e.vy) * dt;
    if (e.shooter && dist < 560) {
      e.shootCd -= dt;
      if (e.shootCd <= 0) {
        e.shootCd = e.finalBoss ? 1.65 : 2.35;
        const cnt = e.finalBoss ? 9 : 5, base = Math.atan2(dy, dx);
        for (let k = 0; k < cnt; k++) {
          const ang = base + (k - (cnt - 1) / 2) * (e.finalBoss ? 0.3 : 0.22);
          enemyShots.push({ x: e.x, y: e.y, vx: Math.cos(ang) * 230, vy: Math.sin(ang) * 230, r: e.finalBoss ? 9 : 7, dmg: Math.round(e.dmg * 0.85), life: 3.4 });
        }
      }
    }
    if (dist < e.r + player.r - 3) hurtPlayer(e.dmg);
  }

  for (let i = 0; i < enemies.length; i++) {
    const a = enemies[i];
    for (let j = i + 1; j < enemies.length && j < i + 14; j++) {
      const b = enemies[j], dx = b.x - a.x, dy = b.y - a.y, min = a.r + b.r, d2 = dx * dx + dy * dy;
      if (d2 > 0.1 && d2 < min * min) {
        const d = Math.sqrt(d2), push = (min - d) * 0.45, nx = dx / d, ny = dy / d;
        if (!a.boss) { a.x -= nx * push; a.y -= ny * push; }
        if (!b.boss) { b.x += nx * push; b.y += ny * push; }
      }
    }
  }

  for (let i = enemyShots.length - 1; i >= 0; i--) {
    const es = enemyShots[i]; es.life -= dt; es.x += es.vx * dt; es.y += es.vy * dt;
    if (Math.hypot(es.x - player.x, es.y - player.y) < es.r + player.r - 2) { hurtPlayer(es.dmg); enemyShots.splice(i, 1); continue; }
    if (es.life <= 0) enemyShots.splice(i, 1);
  }

  for (let i = gems.length - 1; i >= 0; i--) {
    const g = gems[i], dx = player.x - g.x, dy = player.y - g.y, d = Math.hypot(dx, dy) || 1;
    if (d < st.magnet || (g.type === 'chest' && d < 62)) g.mag = true;
    if (g.mag) { const spd = Math.max(360, st.moveSpeed * 2.5); g.x += (dx / d) * spd * dt; g.y += (dy / d) * spd * dt; }
    if (d < player.r + g.r + 6) { collectPickup(g); gems.splice(i, 1); if (state.mode !== 'playing') return; }
  }

  for (let i = particles.length - 1; i >= 0; i--) {
    const pt = particles[i]; pt.life -= dt; pt.x += pt.vx * dt; pt.y += pt.vy * dt;
    pt.vx *= Math.pow(0.15, dt); pt.vy *= Math.pow(0.15, dt); if (pt.life <= 0) particles.splice(i, 1);
  }
  for (let i = floats.length - 1; i >= 0; i--) {
    const fl = floats[i]; fl.life -= dt; fl.y += fl.vy * dt; fl.vy *= Math.pow(0.25, dt); if (fl.life <= 0) floats.splice(i, 1);
  }
  updateHUD();
}

function render(now) {
  if (state.mode === 'title' || state.mode === 'shop' || state.mode === 'servant') { renderTitleBackdrop(now * 0.001); return; }
  ctx.save();
  const sx = state.shake > 0 ? (Math.random() - 0.5) * state.shake : 0;
  const sy = state.shake > 0 ? (Math.random() - 0.5) * state.shake : 0;
  ctx.fillStyle = '#0e0a0f'; ctx.fillRect(0, 0, viewW, viewH);
  ctx.translate(viewW / 2 + sx, viewH / 2 + sy); ctx.scale(camZoom, camZoom); ctx.translate(-state.camX, -state.camY);

  const halfW = (viewW / 2) / camZoom + 60, halfH = (viewH / 2) / camZoom + 60;
  const minX = state.camX - halfW, maxX = state.camX + halfW, minY = state.camY - halfH, maxY = state.camY + halfH;
  const ts = 256, tx0 = Math.floor(minX / ts) * ts, ty0 = Math.floor(minY / ts) * ts;
  for (let y = ty0; y <= maxY; y += ts) for (let x = tx0; x <= maxX; x += ts) ctx.drawImage(fuyukiTile, x, y);
  if (state.ubwBlend > 0.01) {
    ctx.globalAlpha = state.ubwBlend;
    for (let y = ty0; y <= maxY; y += ts) for (let x = tx0; x <= maxX; x += ts) ctx.drawImage(ubwTile, x, y);
    ctx.globalAlpha = 1; drawUBWGears(now * 0.001, state.camX, state.camY);
  }

  for (const f of fallingSwords) {
    if (f.kind === 'plastic_wrap') {
      if (!f.struck) { ctx.strokeStyle = f.evo ? 'rgba(239,68,68,0.8)' : 'rgba(226,232,240,0.65)'; ctx.lineWidth = 2; ctx.strokeRect(f.tx - f.r * 0.8, f.ty - f.r * 0.8, f.r * 1.6, f.r * 1.6); }
      else { const al = Math.min(1, Math.max(0, f.linger / 0.55)); ctx.save(); ctx.globalAlpha = al * 0.28; ctx.fillStyle = f.evo ? '#7f1d1d' : '#cbd5e1'; ctx.fillRect(f.tx - f.r * 0.85, f.ty - f.r * 0.85, f.r * 1.7, f.r * 1.7); ctx.globalAlpha = al * 0.85; ctx.strokeStyle = f.evo ? '#ef4444' : '#e2e8f0'; ctx.lineWidth = 2; ctx.strokeRect(f.tx - f.r * 0.85, f.ty - f.r * 0.85, f.r * 1.7, f.r * 1.7); ctx.restore(); }
      continue;
    }
    if (f.kind === 'shadow_cut') {
      if (!f.struck) { ctx.strokeStyle = f.evo ? 'rgba(56,189,248,0.8)' : 'rgba(167,139,250,0.7)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(f.tx, f.ty, f.r, 0, Math.PI * 2); ctx.stroke(); }
      else { const al = Math.max(0, f.linger / 0.32); ctx.save(); ctx.translate(f.tx, f.ty); ctx.globalAlpha = al; ctx.strokeStyle = f.evo ? '#38bdf8' : '#c4b5fd'; ctx.lineWidth = 8 * al; ctx.beginPath(); ctx.moveTo(-f.r * 0.9, -f.r * 0.65); ctx.lineTo(f.r * 0.9, f.r * 0.65); ctx.stroke(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 3 * al; ctx.stroke(); ctx.restore(); }
      continue;
    }
    if (!f.struck) {
      const p = Math.max(0, Math.min(1, 1 - f.delay / 0.35));
      ctx.strokeStyle = f.evo ? 'rgba(245,196,81,0.75)' : 'rgba(56,189,248,0.65)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(f.tx, f.ty, f.r, 0, Math.PI * 2); ctx.stroke();
      drawSwordShape(f.tx, f.ty - (1 - p) * 260, Math.PI / 2, f.evo ? 28 : 22, f.evo ? '#f5c451' : '#bae6fd', '#fff');
    } else { ctx.globalAlpha = Math.max(0, f.linger / 0.5); drawSwordShape(f.tx, f.ty - 6, Math.PI / 2, 22, f.evo ? '#f5c451' : '#94a3b8', '#fff'); ctx.globalAlpha = 1; }
  }

  for (const b of breakables) {
    if (b.x < minX || b.x > maxX || b.y < minY || b.y > maxY) continue;
    ctx.fillStyle = 'rgba(0,0,0,0.4)'; ctx.beginPath(); ctx.ellipse(b.x, b.y + 10, 12, 5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#57534e'; ctx.fillRect(b.x - 6, b.y + 2, 12, 9);
    ctx.fillStyle = 'rgba(251,146,60,0.25)'; ctx.beginPath(); ctx.arc(b.x, b.y - 4, 20 + Math.sin(now * 0.008 + b.x) * 3, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = b.kind === 'lantern' ? '#fca5a5' : '#fb923c'; ctx.fillRect(b.x - 7, b.y - 11, 14, 13);
    ctx.fillStyle = '#fde047'; ctx.fillRect(b.x - 3, b.y - 8, 6, 7);
  }

  for (const g of gems) {
    if (g.x < minX || g.x > maxX || g.y < minY || g.y > maxY) continue;
    if (g.type === 'gem') {
      ctx.fillStyle = g.val >= 10 ? '#f87171' : (g.val >= 4 ? '#34d399' : '#38bdf8');
      ctx.beginPath(); ctx.moveTo(g.x, g.y - g.r); ctx.lineTo(g.x + g.r * 0.72, g.y); ctx.lineTo(g.x, g.y + g.r); ctx.lineTo(g.x - g.r * 0.72, g.y); ctx.closePath(); ctx.fill();
    } else if (g.type === 'qp') { ctx.fillStyle = '#f5c451'; ctx.beginPath(); ctx.arc(g.x, g.y, 7, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = '#78350f'; ctx.lineWidth = 1.5; ctx.stroke(); }
    else if (g.type === 'tofu') { ctx.fillStyle = '#1f2937'; ctx.beginPath(); ctx.arc(g.x, g.y + 1, 9, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#dc2626'; ctx.beginPath(); ctx.arc(g.x, g.y, 7, 0, Math.PI * 2); ctx.fill(); }
    else if (g.type === 'spark') { ctx.fillStyle = '#fb923c'; ctx.beginPath(); ctx.arc(g.x, g.y, 9, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#fef08a'; ctx.beginPath(); ctx.arc(g.x, g.y, 4, 0, Math.PI * 2); ctx.fill(); }
    else if (g.type === 'magnet') { ctx.fillStyle = '#38bdf8'; ctx.beginPath(); ctx.arc(g.x, g.y, 8, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke(); }
    else if (g.type === 'purge') { ctx.fillStyle = '#fef08a'; ctx.fillRect(g.x - 3, g.y - 10, 6, 20); ctx.fillRect(g.x - 8, g.y - 4, 16, 5); }
    else if (g.type === 'slide_trophy') {
      const pu = 1 + Math.sin(now * 0.012) * 0.14; ctx.save(); ctx.translate(g.x, g.y); ctx.scale(pu, pu);
      ctx.fillStyle = 'rgba(239,68,68,0.28)'; ctx.beginPath(); ctx.arc(0, 0, 14, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(226,232,240,0.85)'; ctx.fillRect(-8, -4.5, 16, 9);
      ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 1.4; ctx.strokeRect(-8, -4.5, 16, 9);
      ctx.fillStyle = '#dc2626'; ctx.beginPath(); ctx.arc(0, 0, 3.2, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    } else if (g.type === 'chest') {
      const pu = 1 + Math.sin(now * 0.01) * 0.14; ctx.save(); ctx.translate(g.x, g.y); ctx.scale(pu, pu);
      ctx.fillStyle = '#92400e'; ctx.fillRect(-11, -8, 22, 16); ctx.strokeStyle = '#f5c451'; ctx.lineWidth = 2.5; ctx.strokeRect(-11, -8, 22, 16);
      ctx.fillStyle = '#fde047'; ctx.fillRect(-3, -2, 6, 5); ctx.restore();
    }
  }

  for (const ex of explosions) {
    const a = Math.max(0, ex.life / ex.maxLife);
    ctx.globalAlpha = a * 0.55; ctx.fillStyle = ex.color; ctx.beginPath(); ctx.arc(ex.x, ex.y, ex.r, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = a; ctx.strokeStyle = '#fff'; ctx.lineWidth = 4 * a; ctx.stroke(); ctx.globalAlpha = 1;
  }

  for (const e of enemies) {
    if (e.x < minX - 40 || e.x > maxX + 40 || e.y < minY - 40 || e.y > maxY + 40) continue;
    drawEnemy(e);
    if (e.slowTimer > 0) {
      ctx.fillStyle = '#22d3ee'; ctx.fillRect(e.x - 10, e.y - e.r - 9, 20, 3);
    }
    if (player.charId === 'dexter' && e === state.dexVetTarget) {
      const pulse = 1 + Math.sin(now * 0.015) * 0.10;
      const br = (e.r + 7) * pulse;
      ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.arc(e.x, e.y, br, 0, Math.PI * 2); ctx.stroke();
      ctx.font = '800 9px monospace'; ctx.textAlign = 'center'; ctx.fillStyle = '#fecaca';
      ctx.fillText('VET', e.x, e.y - br - 3);
    }
  }
  if (player.charId === 'assassin' && state.assStillTimer > 0.1) {
    const full = state.assStillTimer >= 0.65 || state.tgTimer > 0;
    const prog = Math.min(1, state.assStillTimer / 0.65);
    const rr = 34 + (full ? Math.sin(now * 0.01) * 4 : (1 - prog) * 18);
    ctx.save(); ctx.translate(player.x, player.y + 8);
    ctx.strokeStyle = full ? 'rgba(129,140,248,0.88)' : 'rgba(167,139,250,0.45)';
    ctx.lineWidth = full ? 2.5 : 1.5;
    ctx.beginPath(); ctx.ellipse(0, 0, rr, rr * 0.44, 0, 0, Math.PI * 2); ctx.stroke();
    if (full && state.assParryCd <= 0) {
      ctx.strokeStyle = 'rgba(224,231,255,0.85)'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.ellipse(0, 0, rr + 7, (rr + 7) * 0.44, 0, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.restore();
  }
  drawCharSprite(player);

  const stNow = computeStats();
  if (player.weapons.rho_aias) {
    const evo = !!player.evolved.rho_aias, petals = evo ? 7 : Math.min(6, 2 + Math.floor(player.weapons.rho_aias / 2) + stNow.amount);
    const orbitR = (evo ? 86 : 68) * stNow.area, pRad = (evo ? 20 : 15) * stNow.area;
    for (let i = 0; i < petals; i++) {
      const a = orbitalAngle + (Math.PI * 2 * i) / petals;
      ctx.save(); ctx.translate(player.x + Math.cos(a) * orbitR, player.y + Math.sin(a) * orbitR); ctx.rotate(a);
      ctx.fillStyle = 'rgba(244,114,182,0.45)'; ctx.strokeStyle = '#fbcfe8'; ctx.lineWidth = 2; ctx.beginPath();
      for (let h = 0; h < 6; h++) { const ha = (Math.PI / 3) * h; const hx = Math.cos(ha) * pRad * 0.65, hy = Math.sin(ha) * pRad; if (h === 0) ctx.moveTo(hx, hy); else ctx.lineTo(hx, hy); }
      ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
    }
  }
  if (player.weapons.tempest_guard) {
    const evo = !!player.evolved.tempest_guard, blades = evo ? 6 : Math.min(5, 2 + Math.floor(player.weapons.tempest_guard / 2) + stNow.amount);
    const orbitR = (evo ? 84 : 66) * stNow.area, bRad = (evo ? 24 : 18) * stNow.area;
    for (let i = 0; i < blades; i++) {
      const tBoost = (state.assStillTimer >= 0.65 || state.tgTimer > 0) ? 1.75 : 1;
      const a = -orbitalAngle * 1.25 * tBoost + (Math.PI * 2 * i) / blades;
      ctx.save(); ctx.translate(player.x + Math.cos(a) * orbitR, player.y + Math.sin(a) * orbitR); ctx.rotate(a + Math.PI / 2);
      ctx.strokeStyle = evo ? '#38bdf8' : '#c4b5fd'; ctx.lineWidth = evo ? 7 : 5; ctx.beginPath(); ctx.arc(0, 0, bRad, -1.0, 1.0); ctx.stroke();
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke(); ctx.restore();
    }
  }

  if (player.weapons.blood_slides) {
    const evo = !!player.evolved.blood_slides, slides = evo ? 7 : Math.min(6, 2 + Math.floor(player.weapons.blood_slides / 2) + stNow.amount);
    const orbitR = (evo ? 85 : 67) * stNow.area;
    for (let i = 0; i < slides; i++) {
      const a = 0.95 * orbitalAngle + (Math.PI * 2 * i) / slides;
      ctx.save(); ctx.translate(player.x + Math.cos(a) * orbitR, player.y + Math.sin(a) * orbitR); ctx.rotate(a + Math.PI / 2);
      ctx.fillStyle = 'rgba(226,232,240,0.45)'; ctx.strokeStyle = evo ? '#ef4444' : '#f8fafc'; ctx.lineWidth = 1.8;
      ctx.fillRect(-10, -5, 20, 10); ctx.strokeRect(-10, -5, 20, 10);
      ctx.fillStyle = '#dc2626'; ctx.beginPath(); ctx.arc(0, 0, evo ? 4.2 : 3.2, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    }
  }

  for (const s of slashes) {
    const a = Math.max(0, s.life / s.maxLife), halfArc = s.arcHalf || 1.1;
    ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(s.ang); ctx.globalAlpha = a;
    ctx.strokeStyle = s.color; ctx.lineWidth = (s.lineW || (s.evo ? 24 : 15)) * a;
    ctx.beginPath(); ctx.arc(0, 0, s.r * (0.72 + (1 - a) * 0.28), -halfArc, halfArc); ctx.stroke();
    ctx.strokeStyle = s.coreColor || '#fff'; ctx.lineWidth = (s.coreW || 5) * a; ctx.stroke(); ctx.restore();
  }

  for (const p of projectiles) {
    if (p.kind === 'bone_saw' || p.kind === 'dismember_saw') {
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.spin);
      ctx.fillStyle = p.evo ? '#991b1b' : '#cbd5e1'; ctx.strokeStyle = p.evo ? '#fca5a5' : '#334155'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(0, 0, p.r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#18181b'; ctx.beginPath(); ctx.arc(0, 0, p.r * 0.35, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    } else if (p.kind === 'm99_dart' || p.kind === 'm99_evo') {
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.ang);
      ctx.fillStyle = p.evo ? '#2dd4bf' : '#67e8f9'; ctx.fillRect(-9, -2.5, 16, 5);
      ctx.strokeStyle = '#f8fafc'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(7, 0); ctx.lineTo(14, 0); ctx.stroke(); ctx.restore();
    } else if (p.kind === 'cleaver' || p.kind === 'butcher_cleaver') {
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.ang);
      ctx.fillStyle = p.evo ? '#991b1b' : '#cbd5e1'; ctx.strokeStyle = p.evo ? '#fecaca' : '#1f2937'; ctx.lineWidth = 2;
      ctx.fillRect(-8, -9, 20, 14); ctx.strokeRect(-8, -9, 20, 14);
      ctx.fillStyle = '#5c3420'; ctx.fillRect(-17, -4, 10, 6); ctx.restore();
    } else if (p.kind === 'kanshou' || p.kind === 'overedge') {
      if (typeof drawKanshouProj === 'function' && drawKanshouProj(p)) continue;
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.spin);
      const s = p.kind === 'overedge' ? 24 : 13;
      ctx.fillStyle = p.isWhite ? '#f8fafc' : '#1f2937'; ctx.strokeStyle = p.isWhite ? '#38bdf8' : '#ef4444'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(0, -s); ctx.quadraticCurveTo(s * 0.6, -s * 0.1, 0, s); ctx.quadraticCurveTo(-s * 0.4, 0, 0, -s); ctx.fill(); ctx.stroke(); ctx.restore();
    } else if (p.kind === 'caladbolg' || p.kind === 'caladbolg_evo') drawSwordShape(p.x, p.y, p.ang, p.evo ? 28 : 22, p.evo ? '#c084fc' : '#a78bfa', '#fde047');
    else if (p.kind === 'hrunting' || p.kind === 'hrunting_evo') drawSwordShape(p.x, p.y, p.ang, p.evo ? 24 : 19, '#ef4444', '#fca5a5');
    else if (p.kind === 'excalibur_beam') { ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.ang); ctx.fillStyle = 'rgba(254,240,138,0.75)'; ctx.beginPath(); ctx.ellipse(0, 0, 38, p.r, 0, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.ellipse(6, 0, 22, p.r * 0.5, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore(); }
    else if (p.kind === 'ubw_blade') drawSwordShape(p.x, p.y, p.ang, 22, p.color, '#fff');
    else if (p.kind === 'swallow_cut' || p.kind === 'gale_swallow') { ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.ang); ctx.strokeStyle = p.evo ? '#38bdf8' : '#c4b5fd'; ctx.lineWidth = p.evo ? 4 : 3; ctx.beginPath(); ctx.moveTo(-16, 0); ctx.lineTo(14, 0); ctx.stroke(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(-6, 0); ctx.lineTo(16, 0); ctx.stroke(); ctx.restore(); }
    else if (p.kind === 'iai_wave' || p.kind === 'vacuum_wave') { ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.ang); ctx.strokeStyle = p.evo ? '#38bdf8' : '#a78bfa'; ctx.lineWidth = p.evo ? 10 : 7; ctx.beginPath(); ctx.arc(-10, 0, p.r, -1.15, 1.15); ctx.stroke(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.stroke(); ctx.restore(); }
    else drawSwordShape(p.x, p.y, p.ang, p.evo ? 20 : 14, p.evo ? '#f5c451' : '#334155', '#e2e8f0');
  }

  for (const es of enemyShots) {
    ctx.fillStyle = 'rgba(220,38,38,0.45)'; ctx.beginPath(); ctx.arc(es.x, es.y, es.r + 4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fca5a5'; ctx.beginPath(); ctx.arc(es.x, es.y, es.r * 0.65, 0, Math.PI * 2); ctx.fill();
  }
  for (const pt of particles) { ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife); ctx.fillStyle = pt.color; ctx.beginPath(); ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2); ctx.fill(); }
  ctx.globalAlpha = 1;
  ctx.textAlign = 'center';
  for (const fl of floats) {
    ctx.globalAlpha = Math.max(0, fl.life / fl.maxLife); ctx.font = `800 ${fl.size}px "Segoe UI", sans-serif`;
    ctx.fillStyle = '#000'; ctx.fillText(fl.text, fl.x + 1, fl.y + 1); ctx.fillStyle = fl.color; ctx.fillText(fl.text, fl.x, fl.y);
  }
  ctx.globalAlpha = 1;
  ctx.restore();

  if (state.ubwBlend > 0.01) {
    const g = ctx.createRadialGradient(viewW / 2, viewH / 2, viewW * 0.25, viewW / 2, viewH / 2, viewW * 0.72);
    g.addColorStop(0, 'rgba(245,158,11,0)'); g.addColorStop(1, `rgba(127,29,29,${0.36 * state.ubwBlend})`);
    ctx.fillStyle = g; ctx.fillRect(0, 0, viewW, viewH);
  }
  if (state.tgBlend > 0.01) {
    const g = ctx.createRadialGradient(viewW / 2, viewH / 2, viewW * 0.22, viewW / 2, viewH / 2, viewW * 0.72);
    g.addColorStop(0, 'rgba(99,102,241,0)'); g.addColorStop(1, `rgba(30,27,75,${0.48 * state.tgBlend})`);
    ctx.fillStyle = g; ctx.fillRect(0, 0, viewW, viewH);
  }
  if (state.dpBlend > 0.01) {
    const g = ctx.createRadialGradient(viewW / 2, viewH / 2, viewW * 0.2, viewW / 2, viewH / 2, viewW * 0.72);
    g.addColorStop(0, 'rgba(15,61,68,0)'); g.addColorStop(1, `rgba(127,29,29,${0.48 * state.dpBlend})`);
    ctx.fillStyle = g; ctx.fillRect(0, 0, viewW, viewH);
    ctx.save(); ctx.globalAlpha = state.dpBlend * 0.55; ctx.strokeStyle = '#e2e8f0'; ctx.lineWidth = 6;
    ctx.strokeRect(4, 4, viewW - 8, viewH - 8); ctx.restore();
  }
  if (state.hitFlash > 0) { ctx.fillStyle = `rgba(220,38,38,${state.hitFlash * 0.65})`; ctx.fillRect(0, 0, viewW, viewH); }
  if (input.joyActive && state.mode === 'playing') {
    ctx.save(); ctx.strokeStyle = 'rgba(245,196,81,0.52)'; ctx.fillStyle = 'rgba(20,12,18,0.35)'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(input.joyOx, input.joyOy, input.maxR, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = 'rgba(220,38,38,0.72)'; ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(input.joyX, input.joyY, 22, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); ctx.restore();
  }
}

// Input listeners
canvas.addEventListener('touchstart', (e) => {
  sfx.unlock(); if (state.mode !== 'playing' || input.joyId !== null) return;
  const t = e.changedTouches[0]; input.joyId = t.identifier; input.joyActive = true;
  input.joyOx = input.joyX = t.clientX; input.joyOy = input.joyY = t.clientY; input.vecX = input.vecY = 0;
}, { passive: true });
canvas.addEventListener('touchmove', (e) => {
  if (!input.joyActive) return;
  for (const t of e.changedTouches) if (t.identifier === input.joyId) { updateJoy(t.clientX, t.clientY); if (e.cancelable) e.preventDefault(); break; }
}, { passive: false });
const endTouch = (e) => { for (const t of e.changedTouches) if (t.identifier === input.joyId) { resetJoystick(); break; } };
canvas.addEventListener('touchend', endTouch, { passive: true });
canvas.addEventListener('touchcancel', endTouch, { passive: true });

let mouseDrag = false;
canvas.addEventListener('mousedown', (e) => { sfx.unlock(); if (state.mode !== 'playing' || e.button !== 0) return; mouseDrag = true; input.joyActive = true; input.joyOx = input.joyX = e.clientX; input.joyOy = input.joyY = e.clientY; });
window.addEventListener('mousemove', (e) => { if (mouseDrag && state.mode === 'playing') updateJoy(e.clientX, e.clientY); });
window.addEventListener('mouseup', () => { if (mouseDrag) { mouseDrag = false; resetJoystick(); } });
window.addEventListener('keydown', (e) => {
  sfx.unlock(); const k = e.key.toLowerCase(); input.keys.add(k);
  if (['arrowup','arrowdown','arrowleft','arrowright',' '].includes(k) && state.mode === 'playing') e.preventDefault();
  if (state.mode === 'playing') { if (k === ' ' || k === 'x' || k === 'e') triggerUBW(); if (k === 'p' || k === 'escape') togglePause(); }
  else if (state.mode === 'paused' && (k === 'p' || k === 'escape')) togglePause();
  else if (state.mode === 'levelup' && ['1','2','3','4'].includes(k)) { const c = document.querySelectorAll('#choicesList .choice-card')[parseInt(k, 10) - 1]; if (c) c.click(); }
});
window.addEventListener('keyup', (e) => input.keys.delete(e.key.toLowerCase()));
document.addEventListener('visibilitychange', () => { if (document.hidden && state.mode === 'playing') togglePause(); });
window.addEventListener('resize', resize);
window.addEventListener('orientationchange', () => setTimeout(resize, 120));
