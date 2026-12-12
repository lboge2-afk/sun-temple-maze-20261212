// Procedural billboard sprites: shards, torches, banners, guardians, portal.

let cache = null;

function canvas(size = 256) {
  const el = document.createElement('canvas');
  el.width = size;
  el.height = size;
  return el;
}

function glow(ctx, x, y, r, color, alpha = 0.55) {
  const grad = ctx.createRadialGradient(x, y, 1, x, y, r);
  grad.addColorStop(0, color.replace('A', String(alpha)));
  grad.addColorStop(1, color.replace('A', '0'));
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

function shardSprite() {
  const el = canvas();
  const ctx = el.getContext('2d');
  glow(ctx, 128, 128, 112, 'rgba(255,190,64,A)', 0.62);
  const facets = [
    ['#fff3b0', [[128, 28], [168, 104], [128, 132]]],
    ['#ffc94d', [[128, 28], [128, 132], [88, 104]]],
    ['#f39c2c', [[88, 104], [128, 132], [112, 224]]],
    ['#ffdf7e', [[168, 104], [144, 224], [128, 132]]],
    ['#d97c1e', [[112, 224], [128, 132], [144, 224]]],
  ];
  for (const [color, points] of facets) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(points[0][0], points[0][1]);
    for (let i = 1; i < points.length; i++) ctx.lineTo(points[i][0], points[i][1]);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(120,64,10,0.45)';
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(255,255,240,0.9)';
  ctx.beginPath();
  ctx.moveTo(128, 42); ctx.lineTo(142, 96); ctx.lineTo(128, 112); ctx.lineTo(116, 92);
  ctx.closePath(); ctx.fill();
  return el;
}

function crystalSprite() {
  const el = canvas();
  const ctx = el.getContext('2d');
  glow(ctx, 128, 150, 105, 'rgba(64,220,205,A)', 0.42);
  const spikes = [
    [128, 36, 34, '#a7fff2', '#159a94'],
    [82, 92, 25, '#7fe8dc', '#0f766e'],
    [174, 104, 22, '#c9fff6', '#1aa79b'],
    [104, 132, 18, '#5fd3c7', '#0b5f63'],
    [152, 140, 16, '#8ff0df', '#128277'],
  ];
  for (const [x, top, w, light, dark] of spikes) {
    const grad = ctx.createLinearGradient(x - w, top, x + w, 230);
    grad.addColorStop(0, light);
    grad.addColorStop(1, dark);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(x, top);
    ctx.lineTo(x + w, 150);
    ctx.lineTo(x + w * 0.45, 232);
    ctx.lineTo(x - w * 0.45, 232);
    ctx.lineTo(x - w, 150);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(220,255,248,0.55)';
    ctx.stroke();
  }
  ctx.fillStyle = '#4b3423';
  ctx.beginPath(); ctx.ellipse(128, 236, 76, 18, 0, 0, Math.PI * 2); ctx.fill();
  return el;
}

function torchSprite(lit) {
  const el = canvas();
  const ctx = el.getContext('2d');
  if (lit) glow(ctx, 128, 92, 118, 'rgba(255,150,44,A)', 0.68);
  // Iron sconce and wooden haft.
  ctx.strokeStyle = '#2d211c';
  ctx.lineWidth = 13;
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(104, 238); ctx.lineTo(124, 142); ctx.stroke();
  ctx.strokeStyle = '#6d4423';
  ctx.lineWidth = 8;
  ctx.beginPath(); ctx.moveTo(106, 232); ctx.lineTo(124, 146); ctx.stroke();
  ctx.fillStyle = '#241913';
  ctx.beginPath();
  ctx.moveTo(88, 150); ctx.lineTo(168, 150); ctx.lineTo(148, 112); ctx.lineTo(108, 112);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#8a5a2b';
  ctx.fillRect(92, 142, 72, 10);
  if (lit) {
    const flame = ctx.createRadialGradient(128, 104, 4, 128, 92, 66);
    flame.addColorStop(0, '#fffbe8');
    flame.addColorStop(0.32, '#ffd35c');
    flame.addColorStop(0.68, '#f47b20');
    flame.addColorStop(1, 'rgba(190,48,16,0)');
    ctx.fillStyle = flame;
    ctx.beginPath();
    ctx.moveTo(128, 18);
    ctx.bezierCurveTo(164, 62, 172, 96, 150, 126);
    ctx.bezierCurveTo(138, 142, 116, 142, 104, 124);
    ctx.bezierCurveTo(84, 94, 96, 58, 128, 18);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,238,0.95)';
    ctx.beginPath();
    ctx.ellipse(128, 104, 17, 30, 0, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillStyle = '#17110e';
    ctx.beginPath(); ctx.ellipse(128, 112, 34, 15, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(190,190,190,0.35)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(128, 104);
    ctx.bezierCurveTo(112, 82, 142, 68, 128, 42);
    ctx.stroke();
  }
  return el;
}

function bannerSprite() {
  const el = canvas();
  const ctx = el.getContext('2d');
  ctx.fillStyle = '#3a2418';
  ctx.fillRect(34, 18, 188, 10);
  ctx.fillStyle = '#c9973f';
  ctx.beginPath(); ctx.arc(34, 23, 11, 0, Math.PI * 2); ctx.arc(222, 23, 11, 0, Math.PI * 2); ctx.fill();
  const cloth = ctx.createLinearGradient(52, 0, 204, 0);
  cloth.addColorStop(0, '#7e1f2d');
  cloth.addColorStop(0.28, '#b8323f');
  cloth.addColorStop(0.55, '#8c2434');
  cloth.addColorStop(1, '#641826');
  ctx.fillStyle = cloth;
  ctx.beginPath();
  ctx.moveTo(52, 28);
  ctx.lineTo(204, 28);
  ctx.lineTo(196, 206);
  ctx.lineTo(128, 164);
  ctx.lineTo(60, 206);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,205,110,0.75)';
  ctx.lineWidth = 4;
  ctx.stroke();
  // Sun emblem stitched in gold thread.
  ctx.strokeStyle = '#ffd977';
  ctx.fillStyle = '#ffd977';
  ctx.lineWidth = 6;
  ctx.beginPath(); ctx.arc(128, 104, 34, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.arc(128, 104, 13, 0, Math.PI * 2); ctx.fill();
  for (let i = 0; i < 12; i++) {
    const a = i * Math.PI / 6;
    ctx.beginPath();
    ctx.moveTo(128 + Math.cos(a) * 43, 104 + Math.sin(a) * 43);
    ctx.lineTo(128 + Math.cos(a) * 58, 104 + Math.sin(a) * 58);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(255,220,150,0.85)';
  for (let x = 66; x <= 190; x += 18) ctx.fillRect(x, 38, 3, 118);
  return el;
}

function guardianSprite() {
  const el = canvas();
  const ctx = el.getContext('2d');
  glow(ctx, 128, 128, 108, 'rgba(255,92,44,A)', 0.30);
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath(); ctx.ellipse(128, 238, 66, 14, 0, 0, Math.PI * 2); ctx.fill();
  // Stone torso with carved plates.
  const body = ctx.createLinearGradient(62, 70, 194, 240);
  body.addColorStop(0, '#8b6b4a');
  body.addColorStop(0.55, '#65482e');
  body.addColorStop(1, '#3d2a1c');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(78, 92); ctx.lineTo(178, 92); ctx.lineTo(196, 196); ctx.lineTo(166, 238);
  ctx.lineTo(90, 238); ctx.lineTo(60, 196);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(255,214,150,0.35)';
  ctx.lineWidth = 3;
  ctx.stroke();
  // Arms.
  ctx.strokeStyle = '#543a24';
  ctx.lineWidth = 30;
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(76, 112); ctx.lineTo(42, 188); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(180, 112); ctx.lineTo(214, 188); ctx.stroke();
  ctx.strokeStyle = '#7a5a36';
  ctx.lineWidth = 18;
  ctx.beginPath(); ctx.moveTo(76, 112); ctx.lineTo(46, 182); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(180, 112); ctx.lineTo(210, 182); ctx.stroke();
  // Gold mask and burning eyes.
  const mask = ctx.createLinearGradient(82, 18, 174, 112);
  mask.addColorStop(0, '#ffe49a');
  mask.addColorStop(0.55, '#d99a35');
  mask.addColorStop(1, '#8a5a1c');
  ctx.fillStyle = mask;
  ctx.beginPath();
  ctx.moveTo(128, 12); ctx.lineTo(174, 42); ctx.lineTo(164, 104); ctx.lineTo(128, 126);
  ctx.lineTo(92, 104); ctx.lineTo(82, 42);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#6d4214';
  ctx.lineWidth = 4;
  ctx.stroke();
  for (let i = 0; i < 9; i++) {
    const a = Math.PI * (0.12 + i * 0.095);
    ctx.strokeStyle = '#ffcf67';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(128 + Math.cos(a + Math.PI) * 48, 58 + Math.sin(a + Math.PI) * 42);
    ctx.lineTo(128 + Math.cos(a + Math.PI) * 66, 58 + Math.sin(a + Math.PI) * 58);
    ctx.stroke();
  }
  ctx.fillStyle = '#2a1408';
  ctx.beginPath(); ctx.ellipse(106, 66, 13, 8, -0.25, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(150, 66, 13, 8, 0.25, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ff5a26';
  ctx.beginPath(); ctx.arc(106, 66, 5, 0, Math.PI * 2); ctx.arc(150, 66, 5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#fff0b0';
  ctx.beginPath(); ctx.arc(106, 66, 2, 0, Math.PI * 2); ctx.arc(150, 66, 2, 0, Math.PI * 2); ctx.fill();
  // Chest sun core.
  glow(ctx, 128, 158, 48, 'rgba(255,170,50,A)', 0.75);
  ctx.fillStyle = '#ffd35c';
  ctx.beginPath(); ctx.arc(128, 158, 17, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#ffe9a8';
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(128, 158, 27, 0, Math.PI * 2); ctx.stroke();
  return el;
}

function portalSprite() {
  const el = canvas(320);
  const ctx = el.getContext('2d');
  glow(ctx, 160, 160, 154, 'rgba(255,190,70,A)', 0.72);
  const inner = ctx.createRadialGradient(160, 160, 8, 160, 160, 104);
  inner.addColorStop(0, '#fffbe8');
  inner.addColorStop(0.35, '#ffd35c');
  inner.addColorStop(0.72, '#f47b20');
  inner.addColorStop(1, 'rgba(160,52,18,0.12)');
  ctx.fillStyle = inner;
  ctx.beginPath(); ctx.arc(160, 160, 104, 0, Math.PI * 2); ctx.fill();
  // Swirling arcs.
  for (let i = 0; i < 5; i++) {
    ctx.strokeStyle = `rgba(255,246,200,${0.75 - i * 0.11})`;
    ctx.lineWidth = 9 - i;
    ctx.beginPath();
    ctx.arc(160, 160, 88 - i * 15, i * 1.25, i * 1.25 + Math.PI * 1.25);
    ctx.stroke();
  }
  // Stone-and-gold ring with sun rays.
  ctx.strokeStyle = '#6d4a26';
  ctx.lineWidth = 22;
  ctx.beginPath(); ctx.arc(160, 160, 116, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = '#ffcf67';
  ctx.lineWidth = 7;
  ctx.beginPath(); ctx.arc(160, 160, 116, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = '#ffe9a8';
  ctx.lineWidth = 8;
  ctx.lineCap = 'round';
  for (let i = 0; i < 16; i++) {
    const a = i * Math.PI / 8;
    const innerR = i % 2 ? 132 : 128;
    const outerR = i % 2 ? 146 : 156;
    ctx.beginPath();
    ctx.moveTo(160 + Math.cos(a) * innerR, 160 + Math.sin(a) * innerR);
    ctx.lineTo(160 + Math.cos(a) * outerR, 160 + Math.sin(a) * outerR);
    ctx.stroke();
  }
  return el;
}

export function sprites() {
  if (!cache) {
    cache = {
      shard: shardSprite(),
      crystal: crystalSprite(),
      torchLit: torchSprite(true),
      torchDark: torchSprite(false),
      banner: bannerSprite(),
      guardian: guardianSprite(),
      portal: portalSprite(),
    };
  }
  return cache;
}

export function drawTrapDecal(ctx, projected, trap, time) {
  if (!projected) return;
  const w = projected.size * 0.68;
  const h = w * 0.26;
  const x = projected.x;
  const y = projected.floorY - h * 0.18;
  ctx.save();
  ctx.globalAlpha = Math.min(0.92, 2.4 / projected.depth);
  ctx.fillStyle = trap.state === 'fallen' ? '#120b09' : 'rgba(52,30,18,0.72)';
  ctx.beginPath();
  ctx.ellipse(x, y, w / 2, h / 2, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = trap.state === 'shaking' ? '#ffb35c' : 'rgba(255,220,160,0.55)';
  ctx.lineWidth = Math.max(1, projected.size * 0.012);
  for (let i = 0; i < 6; i++) {
    const a = i * Math.PI / 3 + 0.4;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(a) * w * 0.44, y + Math.sin(a) * h * 0.44);
    ctx.stroke();
  }
  if (trap.state === 'shaking') {
    ctx.strokeStyle = `rgba(255,120,50,${0.45 + Math.sin(time * 24) * 0.3})`;
    ctx.beginPath(); ctx.ellipse(x, y, w * 0.56, h * 0.62, 0, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.restore();
}
