// Elegant overlay HUD: serif inscriptions, a round parchment map, a sun compass.

import { exploredPercent } from './player.js';
import { cellId } from './temple.js';

function text(ctx, value, x, y, size, color = '#fff3d6', align = 'left', weight = 600, family = 'Georgia, "Times New Roman", serif') {
  ctx.save();
  ctx.font = `${weight} ${size}px ${family}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.shadowColor = 'rgba(0,0,0,0.82)';
  ctx.shadowBlur = 7;
  ctx.shadowOffsetY = 2;
  ctx.fillStyle = color;
  ctx.fillText(value, x, y);
  ctx.restore();
}

function rule(ctx, x, y, w, align = 'left') {
  const start = align === 'right' ? x - w : align === 'center' ? x - w / 2 : x;
  const grad = ctx.createLinearGradient(start, y, start + w, y);
  grad.addColorStop(0, 'rgba(255,205,110,0)');
  grad.addColorStop(0.5, 'rgba(255,205,110,0.85)');
  grad.addColorStop(1, 'rgba(255,205,110,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(start, y, w, 1.6);
}

function drawMinimap(ctx, run, cx, cy, radius) {
  const floor = run.floor;
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.55)';
  ctx.shadowBlur = 16;
  ctx.shadowOffsetY = 5;
  ctx.beginPath();
  ctx.arc(cx, cy, radius + 9, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(20,11,14,0.72)';
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;
  ctx.strokeStyle = 'rgba(255,205,110,0.9)';
  ctx.lineWidth = 2.4;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx, cy, radius + 3, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(255,240,200,0.35)';
  ctx.lineWidth = 1.2;
  ctx.stroke();
  // Brass tick marks around the rim, like an astrolabe.
  ctx.strokeStyle = 'rgba(255,205,110,0.55)';
  ctx.lineWidth = 1.6;
  for (let i = 0; i < 24; i++) {
    const a = i * Math.PI / 12;
    const inner = i % 6 === 0 ? radius + 1 : radius + 4;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * inner, cy + Math.sin(a) * inner);
    ctx.lineTo(cx + Math.cos(a) * (radius + 8), cy + Math.sin(a) * (radius + 8));
    ctx.stroke();
  }

  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.clip();
  // Near-black ground: unexplored stone stays dark so lit corridors leap out.
  const ground = ctx.createRadialGradient(cx - radius * 0.3, cy - radius * 0.35, 8, cx, cy, radius);
  ground.addColorStop(0, 'rgba(43,28,24,0.96)');
  ground.addColorStop(1, 'rgba(16,10,13,0.97)');
  ctx.fillStyle = ground;
  ctx.fillRect(cx - radius, cy - radius, radius * 2, radius * 2);

  // Fit the whole floor inside the circle so no explored corner is clipped.
  const scale = (radius * 1.94) / Math.hypot(floor.width, floor.height);
  const ox = cx - floor.width * scale / 2;
  const oy = cy - floor.height * scale / 2;
  for (let y = 0; y < floor.height; y++) {
    for (let x = 0; x < floor.width; x++) {
      if (!run.explored.has(cellId(x, y))) continue;
      const wall = floor.grid[y][x] === 1;
      // Explored walls: dark umber. Explored corridors: bright gold, full
      // cell, so the walked paths read as thick connected routes at a glance.
      ctx.fillStyle = wall ? 'rgba(74,50,34,0.96)' : '#ffd977';
      ctx.fillRect(ox + x * scale, oy + y * scale, scale + 0.4, scale + 0.4);
      if (!wall) {
        ctx.fillStyle = 'rgba(255,244,205,0.55)';
        const inset = scale * 0.22;
        ctx.fillRect(ox + x * scale + inset, oy + y * scale + inset, scale - inset * 2, scale - inset * 2);
      }
    }
  }
  if (floor.door && run.explored.has(cellId(floor.door.x, floor.door.y))) {
    ctx.fillStyle = floor.door.open ? '#8fe3c0' : '#ff8a4d';
    ctx.strokeStyle = 'rgba(40,18,6,0.9)';
    ctx.lineWidth = 1.6;
    const dx = ox + floor.door.x * scale - 2;
    const dy = oy + floor.door.y * scale - 2;
    ctx.fillRect(dx, dy, scale + 4, scale + 4);
    ctx.strokeRect(dx, dy, scale + 4, scale + 4);
  }
  for (const shard of floor.shards) {
    if (shard.taken || !run.explored.has(cellId(shard.cx, shard.cy))) continue;
    ctx.fillStyle = '#fff3c4';
    ctx.strokeStyle = 'rgba(120,70,10,0.95)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(ox + shard.x * scale, oy + shard.y * scale, Math.max(3.2, scale * 0.34), 0, Math.PI * 2);
    ctx.fill(); ctx.stroke();
  }
  // Exit sun always marked: the way out is worth finding.
  const ex = ox + (floor.exit[0] + 0.5) * scale;
  const ey = oy + (floor.exit[1] + 0.5) * scale;
  const exitGlow = ctx.createRadialGradient(ex, ey, 1, ex, ey, 26);
  exitGlow.addColorStop(0, 'rgba(255,220,130,0.85)');
  exitGlow.addColorStop(1, 'rgba(255,160,50,0)');
  ctx.fillStyle = exitGlow;
  ctx.beginPath(); ctx.arc(ex, ey, 26, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#ffe9a8';
  ctx.lineWidth = 2.6;
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4;
    ctx.beginPath();
    ctx.moveTo(ex + Math.cos(a) * 12, ey + Math.sin(a) * 12);
    ctx.lineTo(ex + Math.cos(a) * 17, ey + Math.sin(a) * 17);
    ctx.stroke();
  }
  ctx.fillStyle = '#ffb63d';
  ctx.strokeStyle = 'rgba(90,45,10,0.95)';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(ex, ey, 9, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#fff6da';
  ctx.beginPath(); ctx.arc(ex, ey, 4, 0, Math.PI * 2); ctx.fill();
  // Explorer arrow with a halo, big enough to spot instantly.
  const px = ox + run.player.x * scale;
  const py = oy + run.player.y * scale;
  const halo = ctx.createRadialGradient(px, py, 1, px, py, 20);
  halo.addColorStop(0, 'rgba(255,248,225,0.75)');
  halo.addColorStop(1, 'rgba(255,248,225,0)');
  ctx.fillStyle = halo;
  ctx.beginPath(); ctx.arc(px, py, 20, 0, Math.PI * 2); ctx.fill();
  ctx.save();
  ctx.translate(px, py);
  ctx.rotate(run.player.angle);
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = 'rgba(70,35,5,0.95)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(13, 0); ctx.lineTo(-8, -8); ctx.lineTo(-3.5, 0); ctx.lineTo(-8, 8);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.restore();
  ctx.restore();

  // Explored plaque overlapping the bottom rim.
  const label = `${exploredPercent(run)}% explored`;
  ctx.save();
  ctx.font = '700 18px Georgia, "Times New Roman", serif';
  const labelW = ctx.measureText(label).width + 34;
  const labelY = cy + radius + 12;
  ctx.beginPath();
  ctx.roundRect(cx - labelW / 2, labelY - 14, labelW, 28, 14);
  ctx.fillStyle = 'rgba(24,14,16,0.88)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,205,110,0.85)';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.restore();
  text(ctx, label, cx, labelY + 1, 18, '#ffe9bd', 'center', 700);
}

function drawCompass(ctx, run, width) {
  const cx = width / 2;
  const cy = 54;
  const exitAngle = Math.atan2(run.floor.exit[1] + 0.5 - run.player.y, run.floor.exit[0] + 0.5 - run.player.x);
  let rel = exitAngle - run.player.angle;
  while (rel > Math.PI) rel -= Math.PI * 2;
  while (rel < -Math.PI) rel += Math.PI * 2;
  const dist = Math.hypot(run.floor.exit[0] + 0.5 - run.player.x, run.floor.exit[1] + 0.5 - run.player.y);
  ctx.save();
  ctx.strokeStyle = 'rgba(255,220,160,0.42)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(cx, cy + 34, 92, Math.PI * 1.18, Math.PI * 1.82);
  ctx.stroke();
  for (let i = -4; i <= 4; i++) {
    const a = Math.PI * 1.5 + i * 0.19;
    const inner = i === 0 ? 78 : 84;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * inner, cy + 34 + Math.sin(a) * inner);
    ctx.lineTo(cx + Math.cos(a) * 92, cy + 34 + Math.sin(a) * 92);
    ctx.stroke();
  }
  const markerAngle = Math.PI * 1.5 + Math.max(-1.15, Math.min(1.15, rel)) * 0.72;
  const mx = cx + Math.cos(markerAngle) * 92;
  const my = cy + 34 + Math.sin(markerAngle) * 92;
  const glow = ctx.createRadialGradient(mx, my, 1, mx, my, 22);
  glow.addColorStop(0, 'rgba(255,220,130,0.95)');
  glow.addColorStop(1, 'rgba(255,160,50,0)');
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(mx, my, 22, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#ffd35c';
  ctx.beginPath(); ctx.arc(mx, my, 5, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  text(ctx, `sun portal · ${Math.round(dist)} paces`, cx, cy + 48, 15, 'rgba(255,238,200,0.92)', 'center', 600);
}

export function formatTime(seconds) {
  const whole = Math.max(0, Math.floor(seconds));
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, '0')}`;
}

export function drawHud(ctx, run, width, height, muted) {
  const floor = run.floor;
  text(ctx, floor.spec.name.toUpperCase(), 34, 38, 25, '#ffe9bd', 'left', 700);
  text(ctx, floor.spec.epithet, 35, 66, 16, 'rgba(255,238,205,0.82)', 'left', 400);
  rule(ctx, 34, 84, 230);

  text(ctx, `${formatTime(run.time)}`, width - 34, 36, 29, '#fff3d6', 'right', 700);
  text(ctx, `${run.steps} steps · par ${floor.parSteps}`, width - 34, 66, 16, 'rgba(255,238,205,0.88)', 'right', 600);
  rule(ctx, width - 34, 84, 210, 'right');

  drawCompass(ctx, run, width);

  const shardNeed = floor.door ? ` / ${floor.door.need} for the door` : '';
  text(ctx, `☀ ${run.shards} sun shards${shardNeed}`, 34, height - 58, 20, '#ffd977', 'left', 700);
  text(ctx, `score ${run.score.toLocaleString('en-US')}${run.combo > 1 ? ` · combo x${run.combo}` : ''}`, 34, height - 30, 16, 'rgba(255,238,205,0.88)', 'left', 600);
  text(ctx, 'WASD walk · drag to look · Shift hurry · P pause · R restart', width / 2, height - 24, 14, 'rgba(255,240,214,0.66)', 'center', 400);
  if (muted) text(ctx, 'sound off', width - 34, 108, 14, 'rgba(255,238,205,0.7)', 'right', 400);

  drawMinimap(ctx, run, width - 148, height - 172, 126);

  // Center sight dot.
  ctx.save();
  ctx.fillStyle = 'rgba(255,246,220,0.88)';
  ctx.shadowColor = 'rgba(0,0,0,0.8)';
  ctx.shadowBlur = 5;
  ctx.beginPath(); ctx.arc(width / 2, height / 2, 2.6, 0, Math.PI * 2); ctx.fill();
  ctx.restore();

  if (run.messageTimer > 0 && run.message) {
    const alpha = Math.min(1, run.messageTimer / 0.45);
    ctx.save();
    ctx.globalAlpha = alpha;
    text(ctx, run.message, width / 2, height - 92, 21, '#fff0c8', 'center', 600);
    ctx.restore();
  }
  run.floaters.forEach((floater, i) => {
    ctx.save();
    ctx.globalAlpha = Math.min(1, floater.timer / 0.5);
    text(ctx, floater.text, width / 2, height * 0.62 - i * 28 - (1.6 - floater.timer) * 18, 22, '#ffd977', 'center', 700);
    ctx.restore();
  });
}

export { text as hudText, rule as hudRule };
