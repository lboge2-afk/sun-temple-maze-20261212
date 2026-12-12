// Deterministic screenshot staging: real runs, posed at telling moments.

import { createRun } from './player.js';
import { cellId } from './temple.js';

function revealAround(run, cx, cy, radius) {
  for (let y = cy - radius; y <= cy + radius; y++) {
    for (let x = cx - radius; x <= cx + radius; x++) {
      if ((x - cx) ** 2 + (y - cy) ** 2 <= radius * radius + 1) run.explored.add(cellId(x, y));
    }
  }
}

function revealRoute(run, upto, radius = 2) {
  for (let i = 0; i <= Math.min(upto, run.floor.route.length - 1); i++) {
    revealAround(run, run.floor.route[i][0], run.floor.route[i][1], radius);
  }
}

function placeOnRoute(run, routeIndex, lookAhead = 5) {
  const route = run.floor.route;
  const at = route[Math.max(0, Math.min(route.length - 1, routeIndex))];
  const ahead = route[Math.max(0, Math.min(route.length - 1, routeIndex + lookAhead))];
  run.player.x = at[0] + 0.5;
  run.player.y = at[1] + 0.5;
  run.player.angle = Math.atan2(ahead[1] - at[1], ahead[0] - at[0]);
  run.lastTile = cellId(at[0], at[1]);
  return at;
}

function collectSome(run, count) {
  let collected = 0;
  for (const shard of run.floor.shards) {
    if (collected >= count) break;
    shard.taken = true;
    collected++;
  }
  run.shards = collected;
  run.combo = Math.min(3, collected);
  run.bestCombo = run.combo;
  run.comboTimer = 4;
}

function lightSome(run, count) {
  run.floor.torches.slice(0, count).forEach((torch) => {
    torch.lit = true;
    revealAround(run, torch.cx, torch.cy, 3);
  });
}

function lineClear(run, x0, y0, x1, y1) {
  const steps = Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 8);
  for (let i = 1; i < steps; i++) {
    const t = i / steps;
    const x = Math.floor(x0 + (x1 - x0) * t);
    const y = Math.floor(y0 + (y1 - y0) * t);
    if (run.floor.grid[y][x] === 1) return false;
    if (run.floor.door && !run.floor.door.open && run.floor.door.x === x && run.floor.door.y === y) return false;
  }
  return true;
}

function angleDiff(a, b) {
  let d = a - b;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return Math.abs(d);
}

function viewScore(run, routeIndex, target) {
  const route = run.floor.route;
  const cell = route[routeIndex];
  const ahead = route[Math.min(route.length - 1, routeIndex + 6)];
  const angle = target
    ? Math.atan2(target[1] + 0.5 - (cell[1] + 0.5), target[0] + 0.5 - (cell[0] + 0.5))
    : Math.atan2(ahead[1] - cell[1], ahead[0] - cell[0]);
  let score = 0;
  if (target && lineClear(run, cell[0] + 0.5, cell[1] + 0.5, target[0] + 0.5, target[1] + 0.5)) score += 30;
  const features = [
    ...run.floor.shards.filter((s) => !s.taken).map((s) => [s.x, s.y, 5]),
    ...run.floor.torches.map((t) => [t.x, t.y, 6]),
    ...run.floor.crystals.map((c) => [c.x, c.y, 4]),
    ...run.floor.banners.map((b) => [b.x, b.y, 2]),
    ...run.floor.guardians.map((g) => [g.x, g.y, 9]),
  ];
  for (const [fx, fy, weight] of features) {
    const dist = Math.hypot(fx - (cell[0] + 0.5), fy - (cell[1] + 0.5));
    if (dist < 1.6 || dist > 7) continue;
    const featureAngle = Math.atan2(fy - (cell[1] + 0.5), fx - (cell[0] + 0.5));
    if (angleDiff(featureAngle, angle) > 0.58) continue;
    if (!lineClear(run, cell[0] + 0.5, cell[1] + 0.5, fx, fy)) continue;
    score += weight * (1 - dist / 9);
  }
  // Penalize staring straight into a near wall.
  let clear = 0;
  for (let d = 0.4; d < 5; d += 0.2) {
    const x = Math.floor(cell[0] + 0.5 + Math.cos(angle) * d);
    const y = Math.floor(cell[1] + 0.5 + Math.sin(angle) * d);
    if (run.floor.grid[y][x] === 1) break;
    clear = d;
  }
  score += Math.min(12, clear * 2.4);
  return score;
}

function bestRouteIndex(run, from, to, target = null) {
  let best = from;
  let bestScore = -Infinity;
  for (let i = from; i <= to; i++) {
    const score = viewScore(run, i, target);
    if (score > bestScore) {
      bestScore = score;
      best = i;
    }
  }
  return best;
}

export function stageShot(mode, audio) {
  if (mode === 'title') {
    const run = createRun(0, audio);
    lightSome(run, 3);
    collectSome(run, 2);
    const at = bestRouteIndex(run, 3, Math.min(20, run.floor.route.length - 8));
    placeOnRoute(run, at, 7);
    revealRoute(run, at, 2);
    return { mode: 'title', run, selected: 2 };
  }
  if (mode === 'deep') {
    const run = createRun(4, audio);
    lightSome(run, 5);
    collectSome(run, 7);
    if (run.floor.door) {
      run.floor.door.open = true;
      run.floor.door.amount = 1;
    }
    const at = bestRouteIndex(
      run,
      Math.floor(run.floor.route.length * 0.38),
      Math.floor(run.floor.route.length * 0.72),
    );
    placeOnRoute(run, at, 6);
    revealRoute(run, at, 2);
    run.time = 74;
    run.steps = 61;
    run.score = 2840;
    run.message = 'A guardian patrols the amber deep.';
    run.messageTimer = 3;
    const ahead = run.floor.route[Math.min(run.floor.route.length - 1, at + 6)];
    if (run.floor.guardians[0]) {
      run.floor.guardians[0].x = ahead[0] + 0.5;
      run.floor.guardians[0].y = ahead[1] + 0.5;
      run.player.angle = Math.atan2(ahead[1] + 0.5 - run.player.y, ahead[0] + 0.5 - run.player.x);
      for (const shard of run.floor.shards) {
        const dist = Math.hypot(shard.x - run.floor.guardians[0].x, shard.y - run.floor.guardians[0].y);
        if (!shard.taken && dist < 3.4) {
          shard.taken = true;
          run.shards++;
        }
      }
    }
    return { mode: 'play', run, selected: 4 };
  }
  if (mode === 'finish') {
    const run = createRun(2, audio);
    placeOnRoute(run, run.floor.route.length - 2, 2);
    revealRoute(run, run.floor.route.length - 1, 2);
    lightSome(run, 5);
    collectSome(run, 7);
    if (run.floor.door) {
      run.floor.door.open = true;
      run.floor.door.amount = 1;
    }
    run.time = 82;
    run.steps = 68;
    run.score = 3960;
    run.rating = 3;
    run.finished = true;
    run.mode = 'finish';
    return { mode: 'finish', run, selected: 2 };
  }
  // Cover: Amber Deep, portal straight ahead down the last corridor.
  const run = createRun(3, audio);
  lightSome(run, 5);
  collectSome(run, 8);
  if (run.floor.door) {
    run.floor.door.open = true;
    run.floor.door.amount = 1;
  }
  const chosen = run.floor.route.length - 5;
  placeOnRoute(run, chosen, 6);
  run.player.angle = Math.atan2(
    run.floor.exit[1] + 0.5 - run.player.y,
    run.floor.exit[0] + 0.5 - run.player.x,
  );
  revealRoute(run, chosen, 1);
  run.time = 91;
  run.steps = 82;
  run.score = 4210;
  run.message = 'The sun portal burns ahead.';
  run.messageTimer = 3;
  return { mode: 'play', run, selected: 2 };
}
