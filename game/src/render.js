// Scene composition: raycast temple, billboards, light, dust and overlays.

import { renderRaycast, projectSprite, drawBillboard } from './raycast.js';
import { sprites, drawTrapDecal } from './sprites.js';
import { drawHud, hudText, hudRule, formatTime } from './hud.js';
import { FLOORS, hash2 } from './temple.js';

function drawLightAndDust(ctx, width, height, time, playerAngle) {
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  for (let i = 0; i < 4; i++) {
    const drift = ((time * 9 + i * 337) % (width + 520)) - 260;
    const grad = ctx.createLinearGradient(drift, 0, drift + 210, height);
    grad.addColorStop(0, 'rgba(255,214,130,0.16)');
    grad.addColorStop(0.55, 'rgba(255,180,90,0.055)');
    grad.addColorStop(1, 'rgba(255,160,70,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(drift, -20);
    ctx.lineTo(drift + 92, -20);
    ctx.lineTo(drift + 330, height);
    ctx.lineTo(drift + 150, height);
    ctx.closePath();
    ctx.fill();
  }
  // Dust motes hanging in the light.
  for (let i = 0; i < 90; i++) {
    const seedX = hash2(i, 31, 7);
    const seedY = hash2(i, 47, 11);
    const x = ((seedX * width + time * (5 + seedY * 9) - playerAngle * 36) % width + width) % width;
    const y = (seedY * height + Math.sin(time * 0.7 + i) * 12 + height) % height;
    const r = 0.8 + seedX * 2.1;
    ctx.globalAlpha = 0.10 + seedY * 0.28;
    ctx.fillStyle = '#ffe6ae';
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

function wallOffset(floor, cx, cy, amount = 0.34) {
  const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  for (const [dx, dy] of dirs) {
    if (floor.grid[cy + dy] && floor.grid[cy + dy][cx + dx] === 1) {
      return { x: cx + 0.5 + dx * amount, y: cy + 0.5 + dy * amount };
    }
  }
  return { x: cx + 0.5, y: cy + 0.5 };
}

function drawParticles(ctx, run, view, width, height) {
  const items = [];
  for (const particle of run.particles) {
    const projected = projectSprite(run.player, view, width, height, particle.x, particle.y, 0.2, particle.z);
    if (projected) items.push({ particle, projected });
  }
  items.sort((a, b) => b.projected.depth - a.projected.depth);
  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  for (const { particle, projected } of items) {
    const alpha = Math.max(0, Math.min(1, particle.life / particle.maxLife));
    const radius = Math.max(1.2, projected.size * particle.size * 4);
    ctx.globalAlpha = alpha * 0.85;
    ctx.fillStyle = particle.color;
    ctx.shadowColor = particle.color;
    ctx.shadowBlur = 12;
    ctx.beginPath();
    ctx.arc(projected.x, projected.y, radius, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawExplorerHand(ctx, run, width, height, time) {
  // A brass sun-compass held low in view: needle tracks the portal.
  const bob = Math.sin(run.player.bob || 0) * (run.player.moving ? 6 : 2) + Math.sin(time * 1.7) * 2;
  const sway = Math.cos(run.player.bob || 0) * (run.player.moving ? 4 : 1);
  const x = width - 342 + sway;
  const y = height - 104 + bob;
  const exitAngle = Math.atan2(run.floor.exit[1] + 0.5 - run.player.y, run.floor.exit[0] + 0.5 - run.player.x);
  let rel = exitAngle - run.player.angle;
  while (rel > Math.PI) rel -= Math.PI * 2;
  while (rel < -Math.PI) rel += Math.PI * 2;
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.65)';
  ctx.shadowBlur = 18;
  ctx.shadowOffsetY = 8;
  const caseGrad = ctx.createRadialGradient(x - 22, y - 26, 8, x, y, 72);
  caseGrad.addColorStop(0, '#ffe49a');
  caseGrad.addColorStop(0.45, '#c9973f');
  caseGrad.addColorStop(1, '#6d4214');
  ctx.fillStyle = caseGrad;
  ctx.beginPath(); ctx.arc(x, y, 64, 0, Math.PI * 2); ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = '#4e2d0e';
  ctx.lineWidth = 3;
  ctx.stroke();
  const face = ctx.createRadialGradient(x - 14, y - 18, 6, x, y, 54);
  face.addColorStop(0, '#fff3cf');
  face.addColorStop(0.7, '#e8cf96');
  face.addColorStop(1, '#b98d55');
  ctx.fillStyle = face;
  ctx.beginPath(); ctx.arc(x, y, 52, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(110,70,25,0.65)';
  ctx.lineWidth = 1.6;
  for (let i = 0; i < 24; i++) {
    const a = i * Math.PI / 12;
    const inner = i % 6 === 0 ? 38 : 44;
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(a) * inner, y + Math.sin(a) * inner);
    ctx.lineTo(x + Math.cos(a) * 49, y + Math.sin(a) * 49);
    ctx.stroke();
  }
  // Engraved sun rose.
  ctx.strokeStyle = 'rgba(150,92,28,0.55)';
  ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.arc(x, y, 27, 0, Math.PI * 2); ctx.stroke();
  for (let i = 0; i < 12; i++) {
    const a = i * Math.PI / 6;
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(a) * 31, y + Math.sin(a) * 31);
    ctx.lineTo(x + Math.cos(a) * 38, y + Math.sin(a) * 38);
    ctx.stroke();
  }
  // Needle: gold half toward the portal, dark half away.
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rel - Math.PI / 2);
  ctx.fillStyle = '#e07f1e';
  ctx.beginPath();
  ctx.moveTo(0, -46); ctx.lineTo(8, 0); ctx.lineTo(-8, 0);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#4b2c18';
  ctx.beginPath();
  ctx.moveTo(0, 42); ctx.lineTo(7, 0); ctx.lineTo(-7, 0);
  ctx.closePath(); ctx.fill();
  ctx.restore();
  const jewel = ctx.createRadialGradient(x - 3, y - 4, 1, x, y, 13);
  jewel.addColorStop(0, '#fffbe8');
  jewel.addColorStop(0.55, '#ffd35c');
  jewel.addColorStop(1, '#b96a16');
  ctx.fillStyle = jewel;
  ctx.beginPath(); ctx.arc(x, y, 11, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#6d4214';
  ctx.stroke();
  // Crown loop and chain falling out of frame.
  ctx.strokeStyle = '#c9973f';
  ctx.lineWidth = 6;
  ctx.beginPath(); ctx.arc(x, y - 72, 13, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = 'rgba(201,151,63,0.75)';
  ctx.lineWidth = 3;
  ctx.setLineDash([7, 6]);
  ctx.beginPath();
  ctx.moveTo(x + 10, y - 78);
  ctx.quadraticCurveTo(x + 92, y - 42, x + 118, height + 20);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();
}
export function renderScene(ctx, run, width, height, time, showHud = true, muted = false) {
  ctx.save();
  if (run.shake > 0) {
    const amount = run.shake * 7;
    ctx.translate((Math.random() - 0.5) * amount, (Math.random() - 0.5) * amount);
  }
  const view = renderRaycast(ctx, width, height, run.floor, run.player, time);
  const art = sprites();
  const floor = run.floor;

  for (const trap of floor.traps) {
    const projected = projectSprite(run.player, view, width, height, trap.x + 0.5, trap.y + 0.5, 1, 0);
    if (projected && projected.depth < 9) drawTrapDecal(ctx, projected, trap, time);
  }

  const billboards = [];
  const add = (image, x, y, scale, lift = 0) => {
    const projected = projectSprite(run.player, view, width, height, x, y, scale, lift);
    if (projected && projected.depth < 18) billboards.push({ image, projected });
  };
  for (const banner of floor.banners) {
    const at = wallOffset(floor, banner.cx, banner.cy, 0.38);
    add(art.banner, at.x, at.y, 0.48, 0.34);
  }
  for (const crystal of floor.crystals) {
    const at = wallOffset(floor, crystal.cx, crystal.cy, 0.28);
    add(art.crystal, at.x, at.y, 0.50, 0);
  }
  for (const torch of floor.torches) {
    const flicker = torch.lit ? 1 + Math.sin(time * 11 + torch.phase) * 0.045 : 1;
    const at = wallOffset(floor, torch.cx, torch.cy, 0.36);
    add(torch.lit ? art.torchLit : art.torchDark, at.x, at.y, 0.58 * flicker, 0.14);
  }
  for (const shard of floor.shards) {
    if (!shard.taken) add(art.shard, shard.x, shard.y, 0.42, 0.30 + Math.sin(time * 2.4 + shard.phase) * 0.045);
  }
  for (const guardian of floor.guardians) {
    add(art.guardian, guardian.x, guardian.y, 0.80 + Math.sin(time * 3 + guardian.phase) * 0.016, 0);
  }
  const portalPulse = 1.12 + Math.sin(time * 2.2) * 0.04;
  add(art.portal, floor.exit[0] + 0.5, floor.exit[1] + 0.5, portalPulse, 0.10);

  billboards.sort((a, b) => b.projected.depth - a.projected.depth);
  for (const item of billboards) drawBillboard(ctx, item.image, item.projected, view, width);

  // Portal light pillar when the way out is in view.
  const portal = projectSprite(run.player, view, width, height, floor.exit[0] + 0.5, floor.exit[1] + 0.5, 1.2, 0.1);
  if (portal && portal.depth < 14) {
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    const beam = ctx.createLinearGradient(portal.x, 0, portal.x, portal.floorY);
    beam.addColorStop(0, 'rgba(255,230,160,0.34)');
    beam.addColorStop(1, 'rgba(255,170,70,0)');
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(portal.x - portal.size * 0.10, -10);
    ctx.lineTo(portal.x + portal.size * 0.10, -10);
    ctx.lineTo(portal.x + portal.size * 0.34, portal.floorY);
    ctx.lineTo(portal.x - portal.size * 0.34, portal.floorY);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  drawParticles(ctx, run, view, width, height);
  drawLightAndDust(ctx, width, height, time, run.player.angle);

  // Warm grade and vignette.
  const vignette = ctx.createRadialGradient(width / 2, height / 2, height * 0.28, width / 2, height / 2, height * 0.86);
  vignette.addColorStop(0, 'rgba(0,0,0,0)');
  vignette.addColorStop(0.72, 'rgba(20,8,10,0.10)');
  vignette.addColorStop(1, 'rgba(8,4,10,0.52)');
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, width, height);
  if (run.invulnerable > 1.75) {
    ctx.fillStyle = `rgba(255,70,30,${(run.invulnerable - 1.75) * 0.28})`;
    ctx.fillRect(0, 0, width, height);
  }
  ctx.restore();

  if (showHud) drawExplorerHand(ctx, run, width, height, time);
  if (showHud) drawHud(ctx, run, width, height, muted);
}

export function titleTablets(width, height) {
  const tabletW = 206;
  const gap = 18;
  const total = FLOORS.length * tabletW + (FLOORS.length - 1) * gap;
  const startX = (width - total) / 2;
  return FLOORS.map((floor, i) => ({
    index: i,
    x: startX + i * (tabletW + gap),
    y: height - 178,
    w: tabletW,
    h: 128,
    floor,
  }));
}

function drawTablet(ctx, tablet, selected, stars) {
  const { x, y, w, h, floor, index } = tablet;
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.65)';
  ctx.shadowBlur = 18;
  ctx.shadowOffsetY = 8;
  const grad = ctx.createLinearGradient(x, y, x, y + h);
  grad.addColorStop(0, selected ? 'rgba(112,70,32,0.94)' : 'rgba(52,34,28,0.88)');
  grad.addColorStop(1, selected ? 'rgba(62,34,20,0.96)' : 'rgba(28,18,20,0.92)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(x, y + h);
  ctx.lineTo(x, y + 34);
  ctx.quadraticCurveTo(x + w / 2, y - 28, x + w, y + 34);
  ctx.lineTo(x + w, y + h);
  ctx.closePath();
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = selected ? '#ffd977' : 'rgba(255,205,110,0.42)';
  ctx.lineWidth = selected ? 3 : 1.6;
  ctx.stroke();
  hudText(ctx, String(index + 1), x + w / 2, y + 34, 27, '#ffd977', 'center', 700);
  hudText(ctx, floor.name, x + w / 2, y + 68, 19, '#fff0c8', 'center', 700);
  hudText(ctx, `${floor.width} x ${floor.height} · ${floor.shards} shards`, x + w / 2, y + 92, 13, 'rgba(255,238,205,0.78)', 'center', 400);
  const starText = '★'.repeat(stars || 0) + '☆'.repeat(3 - (stars || 0));
  hudText(ctx, starText, x + w / 2, y + 114, 18, '#ffd35c', 'center', 700);
  ctx.restore();
}

export function renderTitle(ctx, previewRun, width, height, time, selected, starsByFloor) {
  renderScene(ctx, previewRun, width, height, time, false);
  const shade = ctx.createLinearGradient(0, 0, 0, height);
  shade.addColorStop(0, 'rgba(10,6,16,0.42)');
  shade.addColorStop(0.48, 'rgba(10,6,16,0.08)');
  shade.addColorStop(1, 'rgba(8,4,12,0.72)');
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, width, height);

  hudText(ctx, 'SUNKEN SUN TEMPLE', width / 2, 112, 72, '#ffe9a8', 'center', 700);
  hudRule(ctx, width / 2, 158, 560, 'center');
  hudText(ctx, 'Five floors below the morning. Follow the shards. Reach the sun portal.', width / 2, 190, 21, '#fff0c8', 'center', 400);
  hudText(ctx, 'WASD walk · drag or arrows to look · Shift hurry', width / 2, 224, 16, 'rgba(255,238,205,0.82)', 'center', 400);

  for (const tablet of titleTablets(width, height)) {
    drawTablet(ctx, tablet, tablet.index === selected, starsByFloor[tablet.index]);
  }
  hudText(ctx, 'Choose a floor, or press Enter to descend', width / 2, height - 24, 17, '#ffe9bd', 'center', 600);
}

export function finishButtons(width, height) {
  return [
    { id: 'next', label: 'Descend deeper', x: width / 2 - 252, y: height / 2 + 132, w: 232, h: 52 },
    { id: 'replay', label: 'Walk it again', x: width / 2 + 20, y: height / 2 + 132, w: 232, h: 52 },
  ];
}

function drawButton(ctx, button, primary = false) {
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.55)';
  ctx.shadowBlur = 14;
  ctx.shadowOffsetY = 5;
  const grad = ctx.createLinearGradient(button.x, button.y, button.x, button.y + button.h);
  grad.addColorStop(0, primary ? '#e8a83e' : 'rgba(72,46,30,0.94)');
  grad.addColorStop(1, primary ? '#9a5c18' : 'rgba(38,24,22,0.96)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.roundRect(button.x, button.y, button.w, button.h, 12);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = 'rgba(255,220,150,0.8)';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  hudText(ctx, button.label, button.x + button.w / 2, button.y + button.h / 2 + 1, 19, primary ? '#fff8e6' : '#ffe9bd', 'center', 700);
  ctx.restore();
}

export function renderFinish(ctx, run, width, height, time) {
  renderScene(ctx, run, width, height, time, false);
  ctx.fillStyle = 'rgba(10,6,14,0.48)';
  ctx.fillRect(0, 0, width, height);
  const panelW = 620;
  const panelH = 430;
  const x = (width - panelW) / 2;
  const y = (height - panelH) / 2 - 24;
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.72)';
  ctx.shadowBlur = 34;
  ctx.shadowOffsetY = 14;
  const grad = ctx.createLinearGradient(x, y, x, y + panelH);
  grad.addColorStop(0, 'rgba(74,44,28,0.96)');
  grad.addColorStop(1, 'rgba(30,18,22,0.97)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(x, y + panelH);
  ctx.lineTo(x, y + 58);
  ctx.quadraticCurveTo(x + panelW / 2, y - 52, x + panelW, y + 58);
  ctx.lineTo(x + panelW, y + panelH);
  ctx.closePath();
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = 'rgba(255,205,110,0.86)';
  ctx.lineWidth = 2.4;
  ctx.stroke();
  ctx.restore();

  const last = run.floorIndex >= FLOORS.length - 1;
  hudText(ctx, last ? 'THE SUN IS YOURS' : 'FLOOR COMPLETE', width / 2, y + 72, 43, '#ffe9a8', 'center', 700);
  hudText(ctx, run.floor.spec.name, width / 2, y + 112, 20, 'rgba(255,238,205,0.86)', 'center', 400);
  hudText(ctx, '★'.repeat(run.rating) + '☆'.repeat(3 - run.rating), width / 2, y + 162, 54, '#ffd35c', 'center', 700);
  const rows = [
    ['Time', `${formatTime(run.time)}  ·  par ${formatTime(run.floor.parTime)}`],
    ['Steps', `${run.steps}  ·  par ${run.floor.parSteps}`],
    ['Sun shards', `${run.shards} / ${run.floor.shards.length}  ·  best combo x${run.bestCombo}`],
    ['Score', run.score.toLocaleString('en-US')],
  ];
  rows.forEach(([label, value], i) => {
    const rowY = y + 218 + i * 38;
    hudText(ctx, label, width / 2 - 190, rowY, 19, 'rgba(255,238,205,0.78)', 'left', 400);
    hudText(ctx, value, width / 2 + 190, rowY, 20, '#fff3d6', 'right', 700);
  });
  const buttons = finishButtons(width, height);
  if (last) buttons[0].label = 'Return to the title';
  drawButton(ctx, buttons[0], true);
  drawButton(ctx, buttons[1], false);
}

export function renderPause(ctx, run, width, height, time) {
  renderScene(ctx, run, width, height, time, false);
  ctx.fillStyle = 'rgba(8,5,14,0.58)';
  ctx.fillRect(0, 0, width, height);
  hudText(ctx, 'RESTING IN THE DARK', width / 2, height / 2 - 72, 42, '#ffe9a8', 'center', 700);
  hudRule(ctx, width / 2, height / 2 - 34, 420, 'center');
  hudText(ctx, 'WASD walk · drag or arrows to look · Shift hurry', width / 2, height / 2 + 6, 19, '#fff0c8', 'center', 400);
  hudText(ctx, 'Gather shards to open sealed doors. Torches paint the map.', width / 2, height / 2 + 40, 17, 'rgba(255,238,205,0.82)', 'center', 400);
  hudText(ctx, 'Press P to continue · R to restart this floor', width / 2, height / 2 + 92, 17, '#ffd977', 'center', 600);
}
