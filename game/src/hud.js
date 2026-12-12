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
  ctx.beginPath();
  ctx.arc(cx, cy, radius + 9, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(24,14,18,0.58)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,205,110,0.78)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx, cy, radius + 3, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(255,240,200,0.28)';
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.clip();
  const parchment = ctx.createRadialGradient(cx - radius * 0.3, cy - radius * 0.35, 8, cx, cy, radius);
  parchment.addColorStop(0, 'rgba(96,62,34,0.88)');
  parchment.addColorStop(1, 'rgba(38,24,24,0.94)');
  ctx.fillStyle = parchment;
  ctx.fillRect(cx - radius, cy - radius, radius * 2, radius * 2);

  const scale = Math.min((radius * 1.82) / floor.width, (radius * 1.82) / floor.height);
  const ox = cx - floor.width * scale / 2;
  const oy = cy - floor.height * scale / 2;
  for (let y = 0; y < floor.height; y++) {
    for (let x = 0; x < floor.width; x++) {
      if (!run.explored.has(cellId(x, y))) continue;
      const wall = floor.grid[y][x] === 1;
      ctx.fillStyle = wall ? 'rgba(214,164,92,0.92)' : 'rgba(255,226,160,0.94)';
      ctx.fillRect(ox + x * scale, oy + y * scale, Math.max(1, scale - 0.6), Math.max(1, scale - 0.6));
    }
  }
  if (floor.door && run.explored.has(cellId(floor.door.x, floor.door.y))) {
    ctx.fillStyle = floor.door.open ? '#8fe3c0' : '#ff8a4d';
    ctx.fillRect(ox + floor.door.x * scale - 1, oy + floor.door.y * scale - 1, scale + 2, scale + 2);
  }
  for (const shard of floor.shards) {
    if (shard.taken || !run.explored.has(cellId(shard.cx, shard.cy))) continue;
    ctx.fillStyle = '#ffd35c';
    ctx.beginPath();
    ctx.arc(ox + shard.x * scale, oy + shard.y * scale, 2.4, 0, Math.PI * 2);
    ctx.fill();
  }
  // Exit sun always marked: the way out is worth finding.
  const ex = ox + (floor.exit[0] + 0.5) * scale;
  const ey = oy + (floor.exit[1] + 0.5) * scale;
  ctx.strokeStyle = '#ffe9a8';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(ex, ey, 6, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#ffd35c';
  ctx.beginPath(); ctx.arc(ex, ey, 3, 0, Math.PI * 2); ctx.fill();
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4;
    ctx.beginPath();
    ctx.moveTo(ex + Math.cos(a) * 8, ey + Math.sin(a) * 8);
    ctx.lineTo(ex + Math.cos(a) * 11, ey + Math.sin(a) * 11);
    ctx.stroke();
  }
  // Explorer arrow.
  const px = ox + run.player.x * scale;
  const py = oy + run.player.y * scale;
  ctx.save();
  ctx.translate(px, py);
  ctx.rotate(run.player.angle);
  ctx.fillStyle = '#fff8e6';
  ctx.strokeStyle = 'rgba(90,45,10,0.9)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(8, 0); ctx.lineTo(-5, -5); ctx.lineTo(-2, 0); ctx.lineTo(-5, 5);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.restore();
  ctx.restore();

  text(ctx, `${exploredPercent(run)}% explored`, cx, cy + radius + 24, 16, '#ffe9bd', 'center', 600);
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
  if (muted) text(ctx, 'sound off', width - 34, height - 178, 14, 'rgba(255,238,205,0.7)', 'right', 400);

  drawMinimap(ctx, run, width - 104, height - 104, 72);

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
