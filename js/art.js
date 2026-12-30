let fuyukiTile = null;
let ubwTile = null;

const archerSheet = { img: null, meta: null, ready: false, refH: 64 };

function computeSheetRefHeight(meta) {
  const anims = meta.animations || {};
  const sampleIds = [].concat(anims.idle || []).concat(anims.walk || []).concat(anims.run || []);
  const heights = (sampleIds.length ? sampleIds.map(id => meta.frames[id]) : meta.frames)
    .filter(Boolean).map(f => f.h).sort((a, b) => a - b);
  return heights.length ? (heights[Math.floor(heights.length / 2)] || 64) : 64;
}

function loadArcherSheet() {
  let metaLoaded = false, imgLoaded = false;
  const finalize = () => {
    if (!metaLoaded || !imgLoaded) return;
    if (!archerSheet.meta || !Array.isArray(archerSheet.meta.frames) || !archerSheet.img.naturalWidth) return;
    archerSheet.refH = computeSheetRefHeight(archerSheet.meta);
    archerSheet.ready = true;
    try {
      if (typeof refreshMenuUI === 'function' && typeof state !== 'undefined' && state.mode === 'title') refreshMenuUI();
      if (typeof renderServantRoster === 'function' && typeof state !== 'undefined' && state.mode === 'servant') renderServantRoster();
    } catch {}
  };
  fetch('assets/Frames.json')
    .then(r => { if (!r.ok) throw new Error('Frames.json HTTP ' + r.status); return r.json(); })
    .then(data => { archerSheet.meta = data; metaLoaded = true; finalize(); })
    .catch(err => { console.warn('Could not load assets/Frames.json:', err); });
  const img = new Image();
  img.onload = () => { archerSheet.img = img; imgLoaded = true; finalize(); };
  img.onerror = () => { console.warn('Could not load assets/Cleanarcher.png'); };
  img.src = 'assets/Cleanarcher.png';
}

function getArcherFrameByTag(tag, idx = 0) {
  if (!archerSheet.ready) return null;
  const anims = archerSheet.meta.animations || {};
  const list = Array.isArray(anims[tag]) && anims[tag].length ? anims[tag] : null;
  if (!list) return null;
  return archerSheet.meta.frames[list[Math.abs(idx) % list.length]] || null;
}

function hasArcherDefeatAnim() {
  return Boolean(getArcherFrameByTag('defeat', 0));
}

function drawArcherPortrait(canvas) {
  const c = canvas.getContext('2d');
  const w = canvas.width, h = canvas.height;
  c.clearRect(0, 0, w, h);
  const bg = c.createRadialGradient(w * 0.5, h * 0.35, w * 0.08, w * 0.5, h * 0.5, w * 0.72);
  bg.addColorStop(0, '#7f1d1d'); bg.addColorStop(0.55, '#2b0d14'); bg.addColorStop(1, '#0d070a');
  c.fillStyle = bg; c.fillRect(0, 0, w, h);
  // Crossed sword silhouettes
  c.save(); c.translate(w / 2, h * 0.48);
  c.strokeStyle = 'rgba(245,196,81,0.32)'; c.lineWidth = Math.max(1, w * 0.014);
  c.beginPath(); c.arc(0, 0, w * 0.40, 0, Math.PI * 2); c.stroke();
  c.restore();
  if (archerSheet.ready) {
    const fr = getArcherFrameByTag('idle', 0) || archerSheet.meta.frames[0];
    if (fr) {
      const scale = Math.min((w * 0.88) / fr.w, (h * 0.90) / fr.h);
      const dw = fr.w * scale, dh = fr.h * scale;
      c.save(); c.imageSmoothingEnabled = false;
      c.drawImage(archerSheet.img, fr.x, fr.y, fr.w, fr.h, (w - dw) / 2, h - dh - h * 0.04, dw, dh);
      c.restore(); return;
    }
  }
  c.save(); c.translate(w / 2, h * 0.48);
  c.strokeStyle = '#1e293b'; c.lineWidth = w * 0.05;
  c.beginPath(); c.moveTo(-w * 0.36, -h * 0.24); c.lineTo(w * 0.36, h * 0.36); c.stroke();
  c.strokeStyle = '#e2e8f0'; c.lineWidth = w * 0.036;
  c.beginPath(); c.moveTo(w * 0.36, -h * 0.24); c.lineTo(-w * 0.36, h * 0.36); c.stroke();
  c.restore();
  // Clean silhouette bust
  c.fillStyle = '#18181f';
  c.beginPath(); c.moveTo(w * 0.16, h); c.quadraticCurveTo(w * 0.2, h * 0.62, w * 0.5, h * 0.58);
  c.quadraticCurveTo(w * 0.8, h * 0.62, w * 0.84, h); c.closePath(); c.fill();
  c.fillStyle = '#dc2626';
  c.beginPath(); c.moveTo(w * 0.06, h); c.quadraticCurveTo(w * 0.12, h * 0.58, w * 0.36, h * 0.58); c.lineTo(w * 0.28, h); c.closePath(); c.fill();
  c.beginPath(); c.moveTo(w * 0.94, h); c.quadraticCurveTo(w * 0.88, h * 0.58, w * 0.64, h * 0.58); c.lineTo(w * 0.72, h); c.closePath(); c.fill();
  // Head & spiky hair
  c.fillStyle = '#d19871'; c.beginPath(); c.arc(w * 0.5, h * 0.42, w * 0.16, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#e2e8f0'; c.fillRect(w * 0.38, h * 0.56, w * 0.24, h * 0.06);
  c.fillStyle = '#f1f5f9';
  c.beginPath(); c.moveTo(w * 0.32, h * 0.38); c.lineTo(w * 0.26, h * 0.2); c.lineTo(w * 0.38, h * 0.18);
  c.lineTo(w * 0.5, h * 0.08); c.lineTo(w * 0.62, h * 0.18); c.lineTo(w * 0.74, h * 0.2); c.lineTo(w * 0.68, h * 0.38);
  c.quadraticCurveTo(w * 0.5, h * 0.26, w * 0.32, h * 0.38); c.closePath(); c.fill();
  // Class badge mark
  c.fillStyle = '#fff'; c.font = `800 ${Math.round(w * 0.14)}px Georgia, serif`;
  c.textAlign = 'center'; c.fillText('A', w * 0.5, h * 0.86);
}

function drawAssassinPortrait(canvas) {
  const c = canvas.getContext('2d');
  const w = canvas.width, h = canvas.height;
  c.clearRect(0, 0, w, h);
  const bg = c.createRadialGradient(w * 0.5, h * 0.32, w * 0.06, w * 0.5, h * 0.5, w * 0.78);
  bg.addColorStop(0, '#4338ca'); bg.addColorStop(0.5, '#1e1b4b'); bg.addColorStop(1, '#090714');
  c.fillStyle = bg; c.fillRect(0, 0, w, h);
  c.fillStyle = 'rgba(224,231,255,0.22)'; c.beginPath(); c.arc(w * 0.72, h * 0.24, w * 0.16, 0, Math.PI * 2); c.fill();
  c.save(); c.translate(w * 0.5, h * 0.5); c.rotate(-0.62);
  c.fillStyle = '#e2e8f0'; c.fillRect(-w * 0.02, -h * 0.56, w * 0.04, h * 1.05);
  c.fillStyle = '#f5c451'; c.fillRect(-w * 0.07, h * 0.12, w * 0.14, h * 0.025);
  c.restore();
  // Ponytail + kimono bust
  c.fillStyle = '#312e81';
  c.beginPath(); c.moveTo(w * 0.28, h * 0.28); c.quadraticCurveTo(w * 0.1, h * 0.45, w * 0.14, h * 0.76); c.lineTo(w * 0.34, h * 0.7); c.closePath(); c.fill();
  c.fillStyle = '#7c3aed';
  c.beginPath(); c.moveTo(w * 0.16, h); c.quadraticCurveTo(w * 0.22, h * 0.62, w * 0.5, h * 0.58); c.quadraticCurveTo(w * 0.78, h * 0.62, w * 0.84, h); c.closePath(); c.fill();
  c.fillStyle = '#2e1065';
  c.beginPath(); c.moveTo(w * 0.06, h); c.quadraticCurveTo(w * 0.14, h * 0.58, w * 0.38, h * 0.59); c.lineTo(w * 0.34, h); c.closePath(); c.fill();
  c.beginPath(); c.moveTo(w * 0.94, h); c.quadraticCurveTo(w * 0.86, h * 0.58, w * 0.62, h * 0.59); c.lineTo(w * 0.66, h); c.closePath(); c.fill();
  // Head & indigo hair
  c.fillStyle = '#f3d5c1'; c.beginPath(); c.arc(w * 0.5, h * 0.42, w * 0.155, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#3730a3';
  c.beginPath(); c.moveTo(w * 0.32, h * 0.39); c.lineTo(w * 0.3, h * 0.2); c.lineTo(w * 0.5, h * 0.1); c.lineTo(w * 0.7, h * 0.2); c.lineTo(w * 0.68, h * 0.39);
  c.quadraticCurveTo(w * 0.5, h * 0.26, w * 0.32, h * 0.39); c.closePath(); c.fill();
  c.fillStyle = '#e0e7ff'; c.font = `800 ${Math.round(w * 0.14)}px Georgia, serif`;
  c.textAlign = 'center'; c.fillText('S', w * 0.5, h * 0.86);
}

function drawDexterPortrait(canvas) {
  const c = canvas.getContext('2d');
  const w = canvas.width, h = canvas.height;
  c.clearRect(0, 0, w, h);
  const bg = c.createRadialGradient(w * 0.5, h * 0.34, w * 0.08, w * 0.5, h * 0.5, w * 0.78);
  bg.addColorStop(0, '#0f3d44'); bg.addColorStop(0.55, '#1e1116'); bg.addColorStop(1, '#09070a');
  c.fillStyle = bg; c.fillRect(0, 0, w, h);
  // Subtle glass blood slide behind portrait
  c.save(); c.translate(w * 0.72, h * 0.38); c.rotate(0.28);
  c.fillStyle = 'rgba(226,232,240,0.18)'; c.strokeStyle = 'rgba(248,250,252,0.45)'; c.lineWidth = Math.max(1, w * 0.01);
  c.fillRect(-w * 0.10, -h * 0.24, w * 0.20, h * 0.48); c.strokeRect(-w * 0.10, -h * 0.24, w * 0.20, h * 0.48);
  c.fillStyle = '#dc2626'; c.beginPath(); c.arc(0, 0, w * 0.045, 0, Math.PI * 2); c.fill();
  c.restore();
  // Olive Henley shirt & kill apron strap
  c.fillStyle = '#4f583b';
  c.beginPath(); c.moveTo(w * 0.14, h); c.quadraticCurveTo(w * 0.22, h * 0.62, w * 0.5, h * 0.58);
  c.quadraticCurveTo(w * 0.78, h * 0.62, w * 0.86, h); c.closePath(); c.fill();
  c.fillStyle = '#292e1f'; c.fillRect(w * 0.47, h * 0.58, w * 0.06, h * 0.20);
  c.fillStyle = '#18181b'; c.fillRect(w * 0.28, h * 0.60, w * 0.06, h * 0.40); c.fillRect(w * 0.66, h * 0.60, w * 0.06, h * 0.40);
  // Head & short swept auburn-brown hair
  c.fillStyle = '#f0c4a3'; c.beginPath(); c.arc(w * 0.5, h * 0.42, w * 0.155, 0, Math.PI * 2); c.fill();
  c.fillStyle = '#6b3e26';
  c.beginPath(); c.moveTo(w * 0.34, h * 0.38); c.lineTo(w * 0.33, h * 0.23); c.lineTo(w * 0.48, h * 0.17);
  c.lineTo(w * 0.66, h * 0.21); c.lineTo(w * 0.67, h * 0.38); c.quadraticCurveTo(w * 0.52, h * 0.27, w * 0.34, h * 0.38); c.closePath(); c.fill();
  c.fillStyle = '#ef4444'; c.font = `800 ${Math.round(w * 0.14)}px Georgia, serif`;
  c.textAlign = 'center'; c.fillText('D', w * 0.5, h * 0.88);
}

function drawDexterSprite(p) {
  const bob = p.moving ? Math.sin(p.anim) * 2.2 : Math.sin(p.anim) * 0.8;
  const flip = p.facingX < -0.1 ? -1 : 1;
  ctx.save(); ctx.translate(p.x, p.y);
  if (p.iFrames > 0 && Math.floor(p.iFrames * 16) % 2 === 0) ctx.globalAlpha = 0.55;
  ctx.fillStyle = 'rgba(0,0,0,0.46)'; ctx.beginPath(); ctx.ellipse(0, 14, 15, 6, 0, 0, Math.PI * 2); ctx.fill();
  if (state.dpTimer > 0) {
    const pulse = 1 + Math.sin(state.time * 12) * 0.08;
    ctx.strokeStyle = 'rgba(239,68,68,0.92)'; ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.ellipse(0, 14, 25 * pulse, 10 * pulse, 0, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.scale(flip, 1);
  // Dark trousers
  ctx.fillStyle = '#1f2026'; ctx.fillRect(-6, 5 + bob, 5, 9); ctx.fillRect(1, 5 + bob, 5, 9);
  // Olive Henley torso & black rubber gloved hands
  ctx.fillStyle = '#5a6345'; ctx.fillRect(-7, -8 + bob, 14, 14);
  ctx.fillStyle = '#18181b'; ctx.fillRect(5, 0 + bob, 4, 4); ctx.fillRect(-9, 1 + bob, 4, 4);
  // Curved surgical kill knife gleaming forward
  ctx.strokeStyle = '#e2e8f0'; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.moveTo(8, 1 + bob); ctx.lineTo(18, -5 + bob); ctx.stroke();
  ctx.fillStyle = '#111827'; ctx.fillRect(6, 0 + bob, 4, 2.5);
  // Head & short swept auburn-brown hair
  ctx.fillStyle = '#f0c4a3'; ctx.beginPath(); ctx.arc(0, -13 + bob, 7.2, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#6b3e26';
  ctx.beginPath(); ctx.moveTo(-7.5, -13 + bob); cCurveTop(ctx, bob); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#1e293b'; ctx.fillRect(2, -14 + bob, 2.5, 2);
  ctx.restore();
}

function cCurveTop(c, bob) {
  c.lineTo(-8, -19 + bob); c.lineTo(-1, -22 + bob); c.lineTo(7, -19 + bob); c.lineTo(7.5, -13 + bob); c.quadraticCurveTo(1, -17 + bob, -7.5, -13 + bob);
}

function drawCharPortrait(id, canvas) {
  if (id === 'assassin') drawAssassinPortrait(canvas);
  else if (id === 'dexter') drawDexterPortrait(canvas);
  else drawArcherPortrait(canvas);
}

function buildTiles() {
  const size = 256;
  fuyukiTile = document.createElement('canvas');
  fuyukiTile.width = fuyukiTile.height = size;
  const fc = fuyukiTile.getContext('2d');
  fc.fillStyle = '#1b1d28'; fc.fillRect(0, 0, size, size);
  fc.strokeStyle = 'rgba(255,255,255,0.045)'; fc.lineWidth = 2;
  const rh = size / 4, cw = size / 4;
  for (let r = 0; r < 4; r++) {
    const off = (r % 2) * (cw / 2);
    for (let c = -1; c <= 4; c++) {
      const shade = ((r * 7 + c * 13) & 3) * 3;
      fc.fillStyle = `rgb(${25 + shade}, ${27 + shade}, ${38 + shade})`;
      fc.fillRect(c * cw + off + 2, r * rh + 2, cw - 4, rh - 4);
      fc.strokeRect(c * cw + off + 1, r * rh + 1, cw - 2, rh - 2);
    }
  }
  fc.strokeStyle = 'rgba(245,196,81,0.05)'; fc.lineWidth = 1;
  fc.beginPath(); fc.moveTo(0, 128); fc.lineTo(128, 128); fc.lineTo(128, 256); fc.stroke();

  ubwTile = document.createElement('canvas');
  ubwTile.width = ubwTile.height = size;
  const uc = ubwTile.getContext('2d');
  uc.fillStyle = '#3d1d17'; uc.fillRect(0, 0, size, size);
  uc.strokeStyle = 'rgba(18, 6, 6, 0.55)'; uc.lineWidth = 2;
  uc.beginPath(); uc.moveTo(0, 64); uc.lineTo(80, 96); uc.lineTo(160, 74); uc.lineTo(256, 120);
  uc.moveTo(90, 0); uc.lineTo(80, 96); uc.lineTo(118, 210); uc.lineTo(90, 256); uc.stroke();
  [[42, 70, -0.18], [136, 48, 0.14], [218, 112, -0.12], [68, 198, 0.2], [176, 224, -0.22]].forEach(([sx, sy, rot]) => {
    uc.save(); uc.translate(sx, sy); uc.rotate(rot);
    uc.fillStyle = 'rgba(0,0,0,0.45)'; uc.beginPath(); uc.ellipse(0, 2, 12, 4, 0, 0, Math.PI * 2); uc.fill();
    uc.fillStyle = '#1e1b1d'; uc.fillRect(-2, -26, 4, 28);
    uc.fillStyle = '#9ca3af'; uc.fillRect(-1, -25, 1.5, 25);
    uc.fillStyle = '#b45309'; uc.fillRect(-7, -27, 14, 3);
    uc.fillStyle = '#0f0a0c'; uc.fillRect(-1.5, -36, 3, 9);
    uc.restore();
  });
}

function drawSwordShape(x, y, ang, len, bladeCol, edgeCol) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(ang);
  ctx.fillStyle = bladeCol;
  ctx.beginPath(); ctx.moveTo(len, 0); ctx.lineTo(-len * 0.5, -3.6); ctx.lineTo(-len * 0.5, 3.6); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = edgeCol; ctx.lineWidth = 1; ctx.stroke();
  ctx.fillStyle = '#f5c451'; ctx.fillRect(-len * 0.55, -7, 3, 14);
  ctx.fillStyle = '#1e1b1d'; ctx.fillRect(-len * 0.85, -2, len * 0.3, 4);
  ctx.restore();
}

function drawCharSprite(p) {
  if (p.charId === 'assassin') drawAssassinSprite(p);
  else if (p.charId === 'dexter') drawDexterSprite(p);
  else drawArcherSprite(p);
}

function drawArcherSprite(p) {
  const bob = p.moving ? Math.sin(p.anim) * 2.4 : Math.sin(p.anim) * 0.9;
  const flip = p.facingX < -0.1 ? -1 : 1;
  if (archerSheet.ready) {
    let fr = null;
    if (state.mode === 'defeating') {
      const defList = (archerSheet.meta.animations && archerSheet.meta.animations.defeat) || [];
      const idx = defList.length ? Math.min(defList.length - 1, Math.floor((state.defeatTimer / 0.72) * defList.length)) : 0;
      fr = getArcherFrameByTag('defeat', idx);
    } else if (p.hurtAnimTimer > 0) {
      fr = getArcherFrameByTag('hurt', Math.floor((0.24 - p.hurtAnimTimer) * 14));
    } else if (p.moving) {
      fr = getArcherFrameByTag('run', Math.floor(p.anim * 0.9)) || getArcherFrameByTag('walk', Math.floor(p.anim * 0.85));
    } else if (state.ubwTimer > 0) {
      fr = getArcherFrameByTag('aura', Math.floor(state.time * 6));
    } else if (p.atkAnimTimer > 0) {
      fr = getArcherFrameByTag('attack', Math.floor((0.26 - p.atkAnimTimer) * 20));
    }
    if (!fr) fr = getArcherFrameByTag('idle', Math.floor(state.time * 2)) || archerSheet.meta.frames[0];
    if (fr) {
      const targetH = 52, scale = targetH / (archerSheet.refH || 64);
      const dw = fr.w * scale, dh = fr.h * scale;
      ctx.save(); ctx.translate(p.x, p.y);
      if (state.mode !== 'defeating' && p.iFrames > 0 && Math.floor(p.iFrames * 16) % 2 === 0) ctx.globalAlpha = 0.58;
      ctx.fillStyle = 'rgba(0,0,0,0.48)'; ctx.beginPath(); ctx.ellipse(0, 14, 16, 6, 0, 0, Math.PI * 2); ctx.fill();
      if (state.ubwTimer > 0) {
        const pulse = 1 + Math.sin(state.time * 14) * 0.08;
        ctx.strokeStyle = 'rgba(245,196,81,0.92)'; ctx.lineWidth = 2.2;
        ctx.beginPath(); ctx.ellipse(0, 14, 26 * pulse, 10.5 * pulse, 0, 0, Math.PI * 2); ctx.stroke();
        if (p.moving) { ctx.fillStyle = 'rgba(220,38,38,0.22)'; ctx.beginPath(); ctx.arc(0, -10, 26 * pulse, 0, Math.PI * 2); ctx.fill(); }
      }
      ctx.scale(flip, 1); ctx.imageSmoothingEnabled = false;
      ctx.drawImage(archerSheet.img, fr.x, fr.y, fr.w, fr.h, -dw / 2, 14 - dh, dw, dh);
      ctx.restore(); return;
    }
  }
  ctx.save(); ctx.translate(p.x, p.y);
  if (p.iFrames > 0 && Math.floor(p.iFrames * 16) % 2 === 0) ctx.globalAlpha = 0.55;
  ctx.fillStyle = 'rgba(0,0,0,0.46)'; ctx.beginPath(); ctx.ellipse(0, 14, 15, 6, 0, 0, Math.PI * 2); ctx.fill();
  if (state.ubwTimer > 0) {
    ctx.strokeStyle = 'rgba(245,196,81,0.9)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(0, 14, 24, 10, 0, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.scale(flip, 1);
  // Placeholder red coat + dark torso + white hair + twin blades
  const sway = p.moving ? Math.sin(p.anim * 1.4) * 5 : 0;
  ctx.fillStyle = '#b91c1c';
  ctx.beginPath(); ctx.moveTo(-8, -3 + bob); ctx.lineTo(-16 + sway, 14 + bob); ctx.lineTo(12, 13 + bob); ctx.lineTo(8, -3 + bob); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#18181f'; ctx.fillRect(-6, -8 + bob, 12, 13);
  ctx.fillStyle = '#e2e8f0'; ctx.fillRect(-6, 3 + bob, 12, 2);
  ctx.strokeStyle = '#f8fafc'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(7, 1 + bob); ctx.lineTo(17, -6 + bob); ctx.stroke();
  ctx.strokeStyle = '#1e293b'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(-7, 2 + bob); ctx.lineTo(-16, -4 + bob); ctx.stroke();
  ctx.fillStyle = '#d19871'; ctx.beginPath(); ctx.arc(0, -13 + bob, 7.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#f1f5f9';
  cSpikeHair(ctx, bob, '#f1f5f9');
  ctx.fillStyle = '#1e293b'; ctx.fillRect(2, -14 + bob, 2.5, 2);
  ctx.restore();
}

function cSpikeHair(c, bob, col) {
  c.fillStyle = col;
  c.beginPath(); c.moveTo(-8, -13 + bob); c.lineTo(-10, -20 + bob); c.lineTo(-3, -19 + bob);
  c.lineTo(0, -24 + bob); c.lineTo(5, -20 + bob); c.lineTo(9, -20 + bob); c.lineTo(7, -14 + bob); c.closePath(); c.fill();
}

function drawAssassinSprite(p) {
  const bob = p.moving ? Math.sin(p.anim) * 2.5 : Math.sin(p.anim) * 0.9;
  const flip = p.facingX < -0.1 ? -1 : 1;
  ctx.save(); ctx.translate(p.x, p.y);
  if (p.iFrames > 0 && Math.floor(p.iFrames * 16) % 2 === 0) ctx.globalAlpha = 0.55;
  ctx.fillStyle = 'rgba(0,0,0,0.46)'; ctx.beginPath(); ctx.ellipse(0, 14, 15, 6, 0, 0, Math.PI * 2); ctx.fill();
  if (state.tgTimer > 0) {
    ctx.strokeStyle = 'rgba(129,140,248,0.92)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(0, 14, 24, 10, 0, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.scale(flip, 1);
  // Nodachi across back
  ctx.strokeStyle = '#e2e8f0'; ctx.lineWidth = 2.6; ctx.beginPath(); ctx.moveTo(-19, -15 + bob); ctx.lineTo(15, 11 + bob); ctx.stroke();
  ctx.strokeStyle = '#f5c451'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-10, -10 + bob); ctx.lineTo(-14, -5 + bob); ctx.stroke();
  // Ponytail + purple kimono/haori
  const tail = p.moving ? Math.sin(p.anim * 1.5) * 6 : 0;
  ctx.fillStyle = '#312e81'; ctx.beginPath(); ctx.moveTo(-5, -14 + bob); ctx.lineTo(-20 + tail, -2 + bob); ctx.lineTo(-12 + tail * 0.6, -1 + bob); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#7c3aed'; ctx.beginPath(); ctx.moveTo(-8, -3 + bob); ctx.lineTo(-12, 13 + bob); ctx.lineTo(10, 13 + bob); ctx.lineTo(7, -3 + bob); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#2e1065'; ctx.fillRect(-7, -7 + bob, 14, 13);
  ctx.fillStyle = '#f3d5c1'; ctx.beginPath(); ctx.arc(0, -13 + bob, 7.2, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#3730a3'; cSpikeHair(ctx, bob, '#3730a3');
  ctx.fillStyle = '#1e1b4b'; ctx.fillRect(2, -14 + bob, 2.5, 2);
  ctx.restore();
}

function drawEnemy(e) {
  const bob = Math.sin(e.anim) * (e.boss ? 2.5 : 1.5);
  ctx.save(); ctx.translate(e.x, e.y);
  ctx.fillStyle = 'rgba(0,0,0,0.42)';
  ctx.beginPath(); ctx.ellipse(0, e.r * 0.85, e.r * 0.9, e.r * 0.38, 0, 0, Math.PI * 2); ctx.fill();
  if (e.elite || e.boss) {
    ctx.strokeStyle = e.finalBoss ? '#ef4444' : '#f5c451'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(0, e.r * 0.85, e.r * 1.15, e.r * 0.5, 0, 0, Math.PI * 2); ctx.stroke();
  }
  const col = e.hitFlash > 0 ? '#ffffff' : e.color;
  if (e.kind === 'skeleton') {
    ctx.fillStyle = col; ctx.beginPath(); ctx.arc(0, -3 + bob, 8, 0, Math.PI * 2); ctx.fill();
    ctx.fillRect(-5, 3 + bob, 10, 8);
    ctx.fillStyle = '#ef4444'; ctx.fillRect(-3, -4 + bob, 2, 2); ctx.fillRect(1, -4 + bob, 2, 2);
  } else if (e.kind === 'wisp') {
    ctx.fillStyle = col; ctx.beginPath(); ctx.arc(0, bob, e.r, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fef08a'; ctx.fillRect(-4, -2 + bob, 2, 2); ctx.fillRect(2, -2 + bob, 2, 2);
  } else if (e.kind === 'mud') {
    ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(0, 2 + bob * 0.6, e.r * 1.05, e.r * 0.82, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fb7185'; ctx.fillRect(-5, -2, 3, 3); ctx.fillRect(2, -1, 3, 3);
  } else if (e.kind === 'hassan') {
    ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(0, -14 + bob); ctx.lineTo(12, 10 + bob); ctx.lineTo(-12, 10 + bob); ctx.closePath(); ctx.fill();
    ctx.fillStyle = e.hitFlash > 0 ? '#fff' : '#f1f5f9'; ctx.beginPath(); ctx.arc(0, -5 + bob, 6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#dc2626'; ctx.fillRect(-3, -6 + bob, 2, 2); ctx.fillRect(1, -6 + bob, 2, 2);
  } else {
    ctx.fillStyle = col; ctx.beginPath(); ctx.arc(0, -e.r * 0.15 + bob, e.r * 0.88, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = e.finalBoss ? '#dc2626' : '#f5c451'; ctx.lineWidth = e.finalBoss ? 3.5 : 2; ctx.stroke();
    ctx.fillStyle = e.finalBoss ? '#fef08a' : '#f87171';
    ctx.fillRect(-e.r * 0.35, -e.r * 0.25 + bob, e.r * 0.22, e.r * 0.14);
    ctx.fillRect(e.r * 0.13, -e.r * 0.25 + bob, e.r * 0.22, e.r * 0.14);
  }
  ctx.restore();
}

function drawUBWGears(t, cx, cy) {
  ctx.save(); ctx.globalAlpha = state.ubwBlend * 0.16; ctx.strokeStyle = '#110606';
  [[cx - 260, cy - 160, 145, 0.15], [cx + 250, cy + 120, 180, -0.11]].forEach(([gx, gy, r, spd]) => {
    ctx.save(); ctx.translate(gx, gy); ctx.rotate(t * spd); ctx.lineWidth = 22;
    ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.stroke();
    for (let i = 0; i < 10; i++) {
      ctx.save(); ctx.rotate((Math.PI * 2 * i) / 10); ctx.fillStyle = '#110606'; ctx.fillRect(r - 4, -14, 28, 28); ctx.restore();
    }
    ctx.restore();
  });
  ctx.restore();
}

function renderTitleBackdrop(t) {
  const grad = ctx.createLinearGradient(0, 0, 0, viewH);
  grad.addColorStop(0, '#120810'); grad.addColorStop(0.55, '#3b1113'); grad.addColorStop(1, '#7c2d12');
  ctx.fillStyle = grad; ctx.fillRect(0, 0, viewW, viewH);
  ctx.save(); ctx.translate(viewW / 2, viewH * 0.42); ctx.rotate(t * 0.08);
  ctx.strokeStyle = 'rgba(245,196,81,0.12)'; ctx.lineWidth = 2;
  const R = Math.min(viewW, viewH) * 0.36;
  ctx.beginPath(); ctx.arc(0, 0, R, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.arc(0, 0, R * 0.82, 0, Math.PI * 2); ctx.stroke();
  ctx.restore();
  ctx.fillStyle = '#0c0608'; ctx.fillRect(0, viewH - 64, viewW, 64);
  const count = Math.max(10, Math.floor(viewW / 55));
  for (let i = 0; i < count; i++) {
    const sx = (i + 0.5) * (viewW / count) + Math.sin(i * 4.2) * 14;
    const sh = 42 + ((i * 29) % 44);
    ctx.save(); ctx.translate(sx, viewH - 58); ctx.rotate(Math.sin(i * 2.1) * 0.25);
    ctx.fillStyle = '#12080a'; ctx.fillRect(-3, -sh, 6, sh + 12); ctx.fillRect(-10, -sh + 12, 20, 4);
    ctx.restore();
  }
}

const kbSheet = { img: null, meta: null, ready: false };

function loadKbAssets() {
  let metaOk = false, imgOk = false;
  const finish = () => {
    if (!metaOk || !imgOk) return;
    if (!kbSheet.meta || !Array.isArray(kbSheet.meta.frames) || !kbSheet.meta.frames.length || !kbSheet.img.naturalWidth) return;
    kbSheet.ready = true;
  };
  fetch('assets/kb-frames.json')
    .then(r => { if (!r.ok) throw new Error('kb-frames.json HTTP ' + r.status); return r.json(); })
    .then(d => { kbSheet.meta = d; metaOk = true; finish(); })
    .catch(err => { console.warn('Could not load assets/kb-frames.json:', err); });
  const img = new Image();
  img.onload = () => { kbSheet.img = img; imgOk = true; finish(); };
  img.onerror = () => { console.warn('Could not load assets/kb-clean.png'); };
  img.src = 'assets/kb-clean.png';

  // Optional inventory icon (replaces emoji only if assets/kb-icon.png exists)
  const iconImg = new Image();
  iconImg.onload = () => {
    if (typeof WEAPONS !== 'undefined' && WEAPONS.kanshou) {
      WEAPONS.kanshou.icon = '<img src="assets/kb-icon.png" alt="K&amp;B" style="width:1.35em;height:1.35em;vertical-align:-0.25em;object-fit:contain;border-radius:3px;image-rendering:pixelated;">';
      try {
        if (typeof renderServantRoster === 'function' && typeof state !== 'undefined' && state.mode === 'servant') renderServantRoster();
        if (typeof updateHUDInventory === 'function' && typeof player !== 'undefined' && player) updateHUDInventory();
      } catch {}
    }
  };
  iconImg.src = 'assets/kb-icon.png';
}

function drawKanshouProj(p) {
  if (!kbSheet.ready) return false;
  const frames = kbSheet.meta.frames;
  const isEvo = p.kind === 'overedge';
  const idx = isEvo ? (p.isWhite ? 3 : 2) : (p.isWhite ? 1 : 0);
  const fr = frames[idx] || frames[p.isWhite ? 1 : 0] || frames[0];
  if (!fr) return false;
  const targetLen = isEvo ? Math.max(66, p.r * 3.1) : Math.max(38, p.r * 3.0);
  const scale = targetLen / Math.max(fr.w, fr.h);
  const dw = fr.w * scale, dh = fr.h * scale;
  ctx.save();
  ctx.translate(p.x, p.y);
  if (isEvo) {
    ctx.fillStyle = p.isWhite ? 'rgba(56,189,248,0.20)' : 'rgba(220,38,38,0.22)';
    ctx.beginPath(); ctx.arc(0, 0, targetLen * 0.44, 0, Math.PI * 2); ctx.fill();
  }
  ctx.rotate(p.spin);
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(kbSheet.img, fr.x, fr.y, fr.w, fr.h, -dw / 2, -dh / 2, dw, dh);
  ctx.restore();
  return true;
}

loadArcherSheet();
loadKbAssets();
