function onId(id, ev, fn, opts) {
  const el = document.getElementById(id);
  if (el) el.addEventListener(ev, fn, opts);
}

function fmtTime(sec) {
  const s = Math.max(0, Math.floor(sec));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

function hideAllScreens() {
  ['titleScreen','shopScreen','servantScreen','levelUpScreen','chestScreen','pauseScreen','endScreen','hud'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.classList.add('hidden');
  });
}

function updateMenuServantCard() {
  const ch = getSelectedChar();
  drawCharPortrait(ch.id, document.getElementById('menuPortrait'));
  const info = document.querySelector('.menu-portrait-info');
  if (info) {
    info.querySelector('.cls').textContent = ch.clsLabel;
    info.querySelector('.name').textContent = ch.name;
    info.querySelector('.np').textContent = 'NP: ' + ch.npName;
  }
}

function refreshMenuUI() {
  updateMenuServantCard();
  document.getElementById('menuQP').textContent = save.qp;
  document.getElementById('menuBestTime').textContent = fmtTime(save.bestTime || 0);
  document.getElementById('menuBestKills').textContent = save.bestKills || 0;
  document.getElementById('menuRuns').textContent = save.totalRuns || 0;
  document.getElementById('menuAudioBtn').textContent = save.soundOn ? '🔊 Sound: ON' : '🔇 Sound: OFF';
  document.getElementById('hudAudioBtn').textContent = save.soundOn ? '🔊' : '🔇';
}

function renderServantRoster() {
  if (!Array.isArray(save.unlockedChars)) save.unlockedChars = ['archer'];
  const active = getSelectedChar();
  document.getElementById('servantQP').textContent = save.qp;
  document.getElementById('servantCount').textContent = `${save.unlockedChars.length} / ${Object.keys(CHARS).length}`;
  const roster = document.getElementById('servantRoster');
  roster.innerHTML = '';
  for (const ch of Object.values(CHARS)) {
    const unlocked = save.unlockedChars.includes(ch.id);
    const selected = unlocked && active.id === ch.id;
    const card = document.createElement('button');
    card.className = `roster-card ${ch.id}` + (selected ? ' selected' : (!unlocked ? ' locked' : ''));
    const cv = document.createElement('canvas'); cv.width = 128; cv.height = 128; drawCharPortrait(ch.id, cv);
    const nm = document.createElement('div'); nm.className = 'r-name'; nm.textContent = ch.name;
    const cl = document.createElement('div'); cl.className = 'r-cls'; cl.textContent = ch.archLabel;
    const mt = document.createElement('div'); mt.className = 'r-meta'; mt.innerHTML = `${WEAPONS[ch.startWeapon].icon} ${WEAPONS[ch.startWeapon].name} · NP: ${ch.npLabel}`;
    const bt = document.createElement('div'); bt.className = 'r-btn'; bt.textContent = selected ? 'ACTIVE' : (unlocked ? 'SELECT' : `UNLOCK ✦ ${ch.cost} QP`);
    card.append(cv, nm, cl, mt, bt);
    card.addEventListener('click', () => {
      sfx.unlock();
      const msgEl = document.getElementById('servantMsg');
      if (unlocked) { save.selectedChar = ch.id; persistSave(); sfx.coin(); if (msgEl) msgEl.textContent = ''; }
      else {
        if (save.qp < ch.cost) { sfx.hit(); if (msgEl) msgEl.textContent = `Need ${ch.cost - save.qp} more QP to unlock ${ch.name}.`; return; }
        save.qp -= ch.cost; save.unlockedChars.push(ch.id); save.selectedChar = ch.id; persistSave(); sfx.chest(); if (msgEl) msgEl.textContent = '';
      }
      renderServantRoster(); refreshMenuUI();
    });
    roster.appendChild(card);
  }
  drawCharPortrait(active.id, document.getElementById('servantPortrait'));
  const box = document.getElementById('servantHeroBox');
  box.querySelector('.tag').textContent = active.tag;
  box.querySelector('h3').textContent = active.title;
  box.querySelector('.servant-bio').textContent = active.bio;
  document.getElementById('servantNote').textContent = `Exclusive Drop Pool: ${active.weapons.length} Weapons · ${active.passives.length} Passives`;
  const pu = save.powerUps;
  document.getElementById('servantStats').innerHTML = [
    ['Starting Weapon', WEAPONS[active.startWeapon].name],
    ['Max HP Scale', `${Math.round(active.hpMult * 100)}%`],
    ['Move Speed', `${Math.round(active.spdMult * 100)}%`],
    ['Base Crit', `${Math.round(active.baseCrit * 100) + (pu.luck || 0) * 3}%`],
    ['Special Attack', active.npName],
    ['Exclusive Pool', `${active.weapons.length}W / ${active.passives.length}P`]
  ].map(([k, v]) => `<div class="stat-cell"><div class="k">${k}</div><div class="v">${v}</div></div>`).join('');
  document.getElementById('evoTableBody').innerHTML = active.weapons.map(wid => {
    const w = WEAPONS[wid], p = PASSIVES[w.pair];
    return `<tr><td>${w.icon} ${w.name}</td><td>${p.icon} ${p.name}</td><td style="color:var(--gold); font-weight:700;">${w.evoName}</td></tr>`;
  }).join('');
}

function updateHUDInventory() {
  document.getElementById('weaponSlots').innerHTML = Object.keys(player.weapons).map(id => {
    const evo = !!player.evolved[id];
    return `<div class="inv-slot ${evo ? 'evo' : ''}">${WEAPONS[id].icon}<span class="lvl">${evo ? '★' : player.weapons[id]}</span></div>`;
  }).join('');
  document.getElementById('passiveSlots').innerHTML = Object.keys(player.passives).map(id => `<div class="inv-slot">${PASSIVES[id].icon}<span class="lvl">${player.passives[id]}</span></div>`).join('');
}

function updateHUD() {
  document.getElementById('xpFill').style.width = `${Math.min(100, (player.xp / player.nextXp) * 100)}%`;
  document.getElementById('hudLv').textContent = player.level;
  document.getElementById('hudKills').textContent = state.kills;
  document.getElementById('hudQP').textContent = state.runQP;
  document.getElementById('hpFill').style.width = `${Math.max(0, (player.hp / player.maxHp) * 100)}%`;
  document.getElementById('hpText').textContent = `${Math.ceil(player.hp)} / ${player.maxHp}`;
  document.getElementById('reviveText').textContent = player.revivalsLeft > 0 ? ` · 🕊️${player.revivalsLeft}` : '';
  const dxChip = document.getElementById('dexHudChip');
  if (dxChip) {
    if (player.charId === 'dexter') {
      dxChip.classList.remove('hidden');
      const clean = state.dexCleanTimer >= 3;
      dxChip.style.borderColor = clean ? '#34d399' : '#ef4444';
      dxChip.style.color = clean ? '#a7f3d0' : '#fecaca';
      dxChip.textContent = `🩸 ${state.dexSlides || 0}/30 · ${clean ? 'NO TRACE ✓' : 'BUILDING...'}`;
    } else dxChip.classList.add('hidden');
  }
  document.getElementById('hudTimer').textContent = fmtTime(state.time);
  document.getElementById('hudStage').textContent = state.ubwTimer > 0 ? 'Reality Marble' : (state.tgTimer > 0 ? 'Vitrification' : (state.dpTimer > 0 ? 'Kill Room' : (state.endless ? 'Endless Night' : 'Night Shift')));
  const boss = enemies.find(e => e.boss && !e.dead), bossEl = document.getElementById('bossBar');
  if (boss) { bossEl.classList.remove('hidden'); document.getElementById('bossName').textContent = boss.name; document.getElementById('bossFill').style.width = `${Math.max(0, (boss.hp / boss.maxHp) * 100)}%`; }
  else bossEl.classList.add('hidden');
  const npBtn = document.getElementById('npBtn'), npArc = document.getElementById('npArc'), npPct = document.getElementById('npPct'), circ = 232.5;
  npBtn.querySelector('.np-label').textContent = getSelectedChar().npLabel;
  if (state.ubwTimer > 0 || state.tgTimer > 0 || state.dpTimer > 0) {
    const rem = state.ubwTimer > 0 ? state.ubwTimer : (state.tgTimer > 0 ? state.tgTimer : state.dpTimer);
    const dur = state.ubwTimer > 0 ? state.ubwDuration : (state.tgTimer > 0 ? state.tgDuration : state.dpDuration);
    npArc.style.strokeDashoffset = circ * (1 - rem / dur); npPct.textContent = `${rem.toFixed(1)}s`;
    npBtn.classList.remove('ready'); npBtn.classList.add('active');
  } else {
    const pct = Math.floor(player.np); npArc.style.strokeDashoffset = circ * (1 - player.np / 100);
    npPct.textContent = pct >= 100 ? 'READY!' : `${pct}%`;
    npBtn.classList.toggle('ready', pct >= 100); npBtn.classList.remove('active');
  }
}

function renderShop() {
  document.getElementById('shopQP').textContent = save.qp;
  const grid = document.getElementById('shopGrid'); grid.innerHTML = '';
  for (const def of POWERUPS) {
    const owned = save.powerUps[def.id] || 0, maxed = owned >= def.max, cost = powerUpCost(def);
    const card = document.createElement('button');
    card.className = 'shop-item' + (maxed ? ' maxed' : (save.qp >= cost ? ' affordable' : ''));
    let pips = ''; for (let i = 0; i < def.max; i++) pips += `<span class="pip ${i < owned ? 'on' : ''}"></span>`;
    card.innerHTML = `<div class="shop-item-top"><div class="shop-icon">${def.icon}</div><div class="shop-name">${def.name}</div></div><div class="shop-desc">${def.desc}</div><div class="rank-pips">${pips}</div><div class="shop-price"><span>${maxed ? 'MAXED' : `✦ ${cost} QP`}</span><span style="color:#9ca3af; font-size:10px;">${owned}/${def.max}</span></div>`;
    card.addEventListener('click', () => {
      sfx.unlock(); if (maxed) return;
      const c = powerUpCost(def); if (save.qp < c) { sfx.hit(); return; }
      save.qp -= c; save.powerUps[def.id] = owned + 1; persistSave(); sfx.coin(); renderShop(); refreshMenuUI();
    });
    grid.appendChild(card);
  }
  const spent = calculateRefundTotal();
  document.getElementById('refundBtn').textContent = spent > 0 ? `Refund All (+${spent} QP)` : 'Refund All';
  document.getElementById('refundBtn').disabled = spent <= 0;
}

function buildLevelChoices() {
  const pool = [], ch = (player && player.charId && CHARS[player.charId]) ? CHARS[player.charId] : getSelectedChar();
  const wCount = Object.keys(player.weapons).length, pCount = Object.keys(player.passives).length;
  for (const w of Object.values(WEAPONS)) {
    if (!ch.weapons.includes(w.id)) continue;
    const lv = player.weapons[w.id] || 0;
    if ((lv > 0 && lv < w.maxLv) || (lv === 0 && wCount < 6)) pool.push({ kind: 'weapon', id: w.id, curLv: lv, synergy: !!player.passives[w.pair] });
  }
  for (const p of Object.values(PASSIVES)) {
    if (!ch.passives.includes(p.id)) continue;
    const lv = player.passives[p.id] || 0;
    if ((lv > 0 && lv < p.maxLv) || (lv === 0 && pCount < 6)) pool.push({ kind: 'passive', id: p.id, curLv: lv, synergy: !!(p.pairW && player.weapons[p.pairW]) });
  }
  const weighted = pool.map(c => ({ c, score: Math.random() * (c.synergy ? 1.55 : 1) * (c.curLv > 0 ? 1.3 : 1) })).sort((a, b) => b.score - a.score).map(x => x.c);
  const picks = weighted.slice(0, Math.random() < 0.25 * computeStats().luck ? 4 : 3);
  if (picks.length === 0) { picks.push({ kind: 'qp', val: 55 }); picks.push({ kind: 'heal', val: 40 }); }
  return picks;
}

function openLevelUp() { resetJoystick(); state.mode = 'levelup'; sfx.levelUp(); renderLevelUpChoices(); document.getElementById('levelUpScreen').classList.remove('hidden'); }

function renderLevelUpChoices() {
  const actCh = (player && player.charId && CHARS[player.charId]) ? CHARS[player.charId] : getSelectedChar();
  document.getElementById('lvlUpVerb').textContent = actCh.levelTitle;
  document.getElementById('lvlUpSub').textContent = actCh.levelSub;
  document.getElementById('lvlUpNum').textContent = player.level;
  document.getElementById('rerollLeft').textContent = state.rerollsLeft;
  document.getElementById('skipLeft').textContent = state.skipsLeft;
  document.getElementById('rerollBtn').disabled = state.rerollsLeft <= 0;
  document.getElementById('skipBtn').disabled = state.skipsLeft <= 0;
  const list = document.getElementById('choicesList'); list.innerHTML = '';
  buildLevelChoices().forEach((p, idx) => {
    const btn = document.createElement('button');
    btn.className = 'choice-card' + (p.synergy ? ' synergy' : '');
    if (p.kind === 'weapon') {
      const w = WEAPONS[p.id];
      btn.innerHTML = `<div class="choice-icon">${w.icon}</div><div class="choice-info"><div class="choice-head"><span class="choice-title">${idx + 1}. ${w.name}</span><span class="choice-badge ${p.curLv === 0 ? 'badge-new' : 'badge-up'}">${p.curLv === 0 ? 'NEW' : `LV ${p.curLv} → ${p.curLv + 1}`}</span></div><div class="choice-desc">${w.desc}</div><div class="choice-pair">${p.synergy ? '★ Synergy Owned: ' : 'Evolves w/ '}${PASSIVES[w.pair].name} → ${w.evoName}</div></div>`;
    } else if (p.kind === 'passive') {
      const ps = PASSIVES[p.id];
      btn.innerHTML = `<div class="choice-icon">${ps.icon}</div><div class="choice-info"><div class="choice-head"><span class="choice-title">${idx + 1}. ${ps.name}</span><span>${p.synergy ? '<span class="choice-badge badge-syn">KEY</span> ' : ''}<span class="choice-badge ${p.curLv === 0 ? 'badge-new' : 'badge-up'}">${p.curLv === 0 ? 'NEW' : `LV ${p.curLv} → ${p.curLv + 1}`}</span></span></div><div class="choice-desc">${ps.desc}</div>${ps.pairW ? `<div class="choice-pair">${p.synergy ? '★ Evolution Key for ' : 'Pairs w/ '}${WEAPONS[ps.pairW].name}</div>` : ''}</div>`;
    } else if (p.kind === 'qp') {
      btn.innerHTML = `<div class="choice-icon">💰</div><div class="choice-info"><div class="choice-head"><span class="choice-title">QP Treasure Bag</span><span class="choice-badge badge-util">+${p.val} QP</span></div><div class="choice-desc">All slots maxed! Claim bonus QP for the Shop.</div></div>`;
    } else {
      const isAss = player && player.charId === 'assassin', isDx = player && player.charId === 'dexter';
      btn.innerHTML = `<div class="choice-icon">${isAss ? '🍙' : (isDx ? '🥪' : '🍲')}</div><div class="choice-info"><div class="choice-head"><span class="choice-title">${isAss ? 'Onigiri Feast' : (isDx ? 'Cuban Sandwich Feast' : 'Mapo Tofu Feast')}</span><span class="choice-badge badge-util">+${p.val} HP</span></div><div class="choice-desc">Restores health immediately.</div></div>`;
    }
    btn.addEventListener('click', () => {
      sfx.coin();
      if (p.kind === 'weapon') { player.weapons[p.id] = (player.weapons[p.id] || 0) + 1; if (!weaponTimers[p.id]) weaponTimers[p.id] = 0.1; }
      else if (p.kind === 'passive') player.passives[p.id] = (player.passives[p.id] || 0) + 1;
      else if (p.kind === 'qp') state.runQP += p.val;
      else player.hp = Math.min(player.maxHp, player.hp + p.val);
      updateHUDInventory(); document.getElementById('levelUpScreen').classList.add('hidden'); state.mode = 'playing';
      if (player.xp >= player.nextXp) { player.xp -= player.nextXp; player.level++; player.nextXp = Math.round(7 + player.level * 6.5 + Math.pow(player.level, 1.42) * 1.75); openLevelUp(); }
    });
    list.appendChild(btn);
  });
}

function findEvolvableWeapon() {
  for (const id of Object.keys(player.weapons)) {
    const w = WEAPONS[id];
    if (!player.evolved[id] && player.weapons[id] >= w.maxLv && player.passives[w.pair]) return id;
  }
  return null;
}

function openNextChest() {
  if (state.pendingChests <= 0) return;
  state.pendingChests--; resetJoystick(); state.mode = 'chest'; sfx.chest();
  const st = computeStats(), reel = document.getElementById('chestReel'), okBtn = document.getElementById('chestOkBtn');
  reel.innerHTML = ''; okBtn.classList.add('hidden');
  const rewards = [], evoId = findEvolvableWeapon();
  if (evoId) { player.evolved[evoId] = true; rewards.push({ evo: true, icon: WEAPONS[evoId].icon, name: WEAPONS[evoId].evoName, sub: 'EVOLVED!' }); }
  const roll = Math.random(), totalTarget = 1 + (evoId ? (roll < 0.3 * st.luck ? 2 : 0) : (roll < 0.12 * st.luck ? 4 : (roll < 0.45 * st.luck ? 2 : 0)));
  while (rewards.length < totalTarget) {
    const ups = [];
    for (const id of Object.keys(player.weapons)) if (player.weapons[id] < WEAPONS[id].maxLv) ups.push({ kind: 'w', id });
    for (const id of Object.keys(player.passives)) if (player.passives[id] < PASSIVES[id].maxLv) ups.push({ kind: 'p', id });
    if (ups.length) {
      const pick = ups[Math.floor(Math.random() * ups.length)];
      if (pick.kind === 'w') { player.weapons[pick.id]++; rewards.push({ icon: WEAPONS[pick.id].icon, name: WEAPONS[pick.id].name, sub: `Lv.${player.weapons[pick.id]}` }); }
      else { player.passives[pick.id]++; rewards.push({ icon: PASSIVES[pick.id].icon, name: PASSIVES[pick.id].name, sub: `Lv.${player.passives[pick.id]}` }); }
    } else { const qp = Math.round((35 + Math.random() * 30) * st.greed); state.runQP += qp; rewards.push({ icon: '💰', name: `+${qp} QP`, sub: 'Treasury' }); }
  }
  const bonusQP = Math.round((20 + rewards.length * 16) * st.greed); state.runQP += bonusQP;
  document.getElementById('chestHeader').textContent = evoId ? '★ WEAPON EVOLVED!' : '✦ Relic Chest';
  document.getElementById('chestSub').textContent = `Relic opened! Bonus +${bonusQP} QP granted.`;
  document.getElementById('chestScreen').classList.remove('hidden');
  rewards.forEach((rw, i) => setTimeout(() => {
    const c = document.createElement('div'); c.className = 'chest-reward' + (rw.evo ? ' evo-glow' : '');
    c.innerHTML = `<div style="font-size:32px;">${rw.icon}</div><div style="font-weight:700; font-size:12px; color:#fff; margin-top:4px;">${rw.name}</div><div style="font-size:11px; color:${rw.evo ? '#fef08a' : '#f5c451'}; font-weight:800;">${rw.sub}</div>`;
    reel.appendChild(c); if (i === rewards.length - 1) okBtn.classList.remove('hidden');
  }, 200 * (i + 1)));
  updateHUDInventory();
}

function togglePause() {
  if (state.mode === 'playing') {
    resetJoystick(); state.mode = 'paused';
    document.getElementById('pauseTime').textContent = fmtTime(state.time);
    const st = computeStats();
    document.getElementById('pauseStats').innerHTML = [['Might', `${Math.round(st.might * 100)}%`], ['Armor', st.armor], ['Area', `${Math.round(st.area * 100)}%`], ['Cooldown', `${Math.round(st.cd * 100)}%`], ['Crit %', `${Math.round(st.crit * 100)}%`], ['Move Spd', `${Math.round(st.moveSpeed)}`]].map(([k, v]) => `<div class="stat-cell"><div class="k">${k}</div><div class="v">${v}</div></div>`).join('');
    document.getElementById('pauseScreen').classList.remove('hidden');
  } else if (state.mode === 'paused') { document.getElementById('pauseScreen').classList.add('hidden'); state.mode = 'playing'; }
}

function finalizeSave() {
  save.qp += state.runQP; save.totalRuns = (save.totalRuns || 0) + 1;
  if (state.time > (save.bestTime || 0)) save.bestTime = Math.floor(state.time);
  if (state.kills > (save.bestKills || 0)) save.bestKills = state.kills;
  persistSave();
}

function showEndScreen(victory, bonusQP) {
  hideAllScreens();
  const ch = (player && player.charId && CHARS[player.charId]) ? CHARS[player.charId] : getSelectedChar();
  document.getElementById('endTitle').textContent = victory ? 'Victory!' : 'Defeated';
  document.getElementById('endBadge').textContent = victory ? `Clear Bonus +${bonusQP} QP` : '';
  document.getElementById('endFlavor').textContent = victory ? ch.winQuote : ch.loseQuote;
  document.getElementById('sumTime').textContent = fmtTime(state.time);
  document.getElementById('sumKills').textContent = state.kills;
  document.getElementById('sumLv').textContent = player.level;
  document.getElementById('sumQP').textContent = `+${state.runQP}`;
  document.getElementById('endEndlessBtn').classList.toggle('hidden', !victory);
  document.getElementById('endScreen').classList.remove('hidden');
}

function triggerVictory() {
  state.victoryAchieved = true; resetJoystick(); state.mode = 'end';
  const bonus = Math.round(500 * computeStats().greed); state.runQP += bonus; finalizeSave(); showEndScreen(true, bonus);
}
function endRun(victory) { resetJoystick(); state.mode = 'end'; finalizeSave(); showEndScreen(victory, 0); }

// Wire UI Buttons safely
const openServants = () => { sfx.unlock(); state.mode = 'servant'; hideAllScreens(); const m = document.getElementById('servantMsg'); if (m) m.textContent = ''; renderServantRoster(); document.getElementById('servantScreen').classList.remove('hidden'); };
const openShop = () => { sfx.unlock(); state.mode = 'shop'; hideAllScreens(); renderShop(); document.getElementById('shopScreen').classList.remove('hidden'); };
const backToTitle = () => { state.mode = 'title'; hideAllScreens(); refreshMenuUI(); document.getElementById('titleScreen').classList.remove('hidden'); };

onId('playBtn', 'click', newRun);
onId('shopBtn', 'click', openShop);
onId('shopCloseBtn', 'click', backToTitle);
onId('servantBtn', 'click', openServants);
onId('menuServantPreview', 'click', openServants);
onId('servantCloseBtn', 'click', backToTitle);
onId('refundBtn', 'click', () => { const ref = calculateRefundTotal(); if (ref <= 0) return; save.qp += ref; save.powerUps = {}; persistSave(); sfx.chest(); renderShop(); refreshMenuUI(); });

const grantDevQP = (btn) => {
  sfx.unlock();
  save.qp = (Number(save.qp) || 0) + 5000;
  persistSave();
  sfx.coin();
  refreshMenuUI();
  if (state.mode === 'shop') renderShop();
  if (state.mode === 'servant') { const sm = document.getElementById('servantMsg'); if (sm) sm.textContent = ''; renderServantRoster(); }
  if (btn) { const old = btn.textContent; btn.textContent = '+5,000 ✓'; setTimeout(() => { btn.textContent = old; }, 450); }
};
document.addEventListener('click', (e) => {
  const b = e.target && e.target.closest ? e.target.closest('#devQpShopBtn, #devQpRosterBtn') : null;
  if (b) grantDevQP(b);
});

const toggleAudio = () => { save.soundOn = !save.soundOn; persistSave(); if (save.soundOn) sfx.unlock(); refreshMenuUI(); };
onId('menuAudioBtn', 'click', toggleAudio);
onId('hudAudioBtn', 'click', toggleAudio);
onId('pauseBtn', 'click', togglePause);
onId('resumeBtn', 'click', togglePause);
onId('pauseShopExitBtn', 'click', () => endRun(false));
onId('npBtn', 'touchstart', (e) => { e.stopPropagation(); sfx.unlock(); triggerUBW(); }, { passive: true });
onId('npBtn', 'click', (e) => { e.stopPropagation(); sfx.unlock(); triggerUBW(); });
onId('rerollBtn', 'click', () => { if (state.rerollsLeft <= 0) return; state.rerollsLeft--; sfx.slash(); renderLevelUpChoices(); });
onId('skipBtn', 'click', () => { if (state.skipsLeft <= 0) return; state.skipsLeft--; state.runQP += 10; sfx.coin(); document.getElementById('levelUpScreen').classList.add('hidden'); state.mode = 'playing'; });
onId('chestOkBtn', 'click', () => { document.getElementById('chestScreen').classList.add('hidden'); if (state.pendingChests > 0) openNextChest(); else state.mode = 'playing'; });
onId('endEndlessBtn', 'click', () => { state.runQP = 0; state.endless = true; hideAllScreens(); document.getElementById('hud').classList.remove('hidden'); state.mode = 'playing'; showToast('Endless Night Begins!', 2.2); });
onId('endRetryBtn', 'click', newRun);
onId('endShopBtn', 'click', openShop);
onId('endMenuBtn', 'click', backToTitle);

// Boot
resize();
buildTiles();
refreshMenuUI();
let lastTs = performance.now();
function frame(ts) {
  const dt = Math.min(0.05, Math.max(0.001, (ts - lastTs) / 1000));
  lastTs = ts;
  try {
    update(dt);
    render(ts);
  } catch (err) {
    if (window.showGameErr) window.showGameErr(err && err.message ? err.message : String(err));
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
