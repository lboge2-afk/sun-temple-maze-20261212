// Player movement, temple hazards, guardians and run state.

import { buildFloor, findPath, isSolid, cellId } from './temple.js';

export function createRun(floorIndex, audio) {
  const floor = buildFloor(floorIndex);
  const startAngle = Math.atan2(floor.route[3][1] - floor.start[1], floor.route[3][0] - floor.start[0]);
  return {
    mode: 'play',
    floorIndex,
    floor,
    player: {
      x: floor.start[0] + 0.5,
      y: floor.start[1] + 0.5,
      angle: startAngle,
      bob: 0,
      moving: 0,
      radius: 0.22,
    },
    checkpoint: { x: floor.start[0] + 0.5, y: floor.start[1] + 0.5, angle: startAngle },
    time: 0,
    steps: 0,
    lastTile: cellId(floor.start[0], floor.start[1]),
    score: 0,
    shards: 0,
    combo: 0,
    bestCombo: 0,
    comboTimer: 0,
    explored: new Set(),
    message: '',
    messageTimer: 0,
    particles: [],
    floaters: [],
    invulnerable: 0,
    windTimer: 2.4,
    safeTimer: 0,
    finished: false,
    rating: 0,
    audio,
    shake: 0,
  };
}

function say(run, text, seconds = 2.6) {
  run.message = text;
  run.messageTimer = seconds;
}

function burst(run, x, y, color, count = 18, speed = 1.4) {
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    const v = speed * (0.35 + Math.random() * 0.85);
    run.particles.push({
      x, y, z: 0.35 + Math.random() * 0.5,
      vx: Math.cos(a) * v, vy: Math.sin(a) * v, vz: 0.7 + Math.random() * 1.1,
      life: 0.75 + Math.random() * 0.7, maxLife: 1.4, color,
      size: 0.025 + Math.random() * 0.045,
    });
  }
}

function reveal(run, cx, cy, radius) {
  for (let y = cy - radius; y <= cy + radius; y++) {
    for (let x = cx - radius; x <= cx + radius; x++) {
      if (x < 0 || y < 0 || x >= run.floor.width || y >= run.floor.height) continue;
      if ((x - cx) ** 2 + (y - cy) ** 2 <= radius * radius + 1) run.explored.add(cellId(x, y));
    }
  }
}

function collides(floor, x, y, radius) {
  const points = [
    [x - radius, y - radius], [x + radius, y - radius],
    [x - radius, y + radius], [x + radius, y + radius],
    [x, y - radius], [x, y + radius], [x - radius, y], [x + radius, y],
  ];
  return points.some(([px, py]) => isSolid(floor, px, py));
}

function tryMove(run, dx, dy) {
  const p = run.player;
  if (!collides(run.floor, p.x + dx, p.y, p.radius)) p.x += dx;
  if (!collides(run.floor, p.x, p.y + dy, p.radius)) p.y += dy;
}

export function updateRun(run, input, dt) {
  if (run.mode !== 'play' || run.finished) return;
  const floor = run.floor;
  const p = run.player;
  run.time += dt;
  run.messageTimer = Math.max(0, run.messageTimer - dt);
  run.invulnerable = Math.max(0, run.invulnerable - dt);
  run.shake = Math.max(0, run.shake - dt * 2.4);
  if (run.comboTimer > 0) {
    run.comboTimer -= dt;
    if (run.comboTimer <= 0) run.combo = 0;
  }

  if (input.turn) p.angle += input.turn * dt * 2.35;
  const speed = input.sprint ? 3.55 : 2.55;
  const forwardX = Math.cos(p.angle);
  const forwardY = Math.sin(p.angle);
  const rightX = -forwardY;
  const rightY = forwardX;
  let moveX = forwardX * input.forward + rightX * input.strafe;
  let moveY = forwardY * input.forward + rightY * input.strafe;
  const length = Math.hypot(moveX, moveY);
  p.moving = length > 0.05 ? Math.min(1, length) : Math.max(0, p.moving - dt * 7);
  if (length > 0.05) {
    moveX = moveX / length * speed * dt;
    moveY = moveY / length * speed * dt;
    tryMove(run, moveX, moveY);
    p.bob += dt * (input.sprint ? 13 : 10);
    if (Math.sin(p.bob) > 0.96 && Math.random() < 0.5) run.audio?.step();
  }

  const tileX = Math.floor(p.x);
  const tileY = Math.floor(p.y);
  const tile = cellId(tileX, tileY);
  if (tile !== run.lastTile) {
    run.steps++;
    run.score += 4;
    run.lastTile = tile;
  }
  reveal(run, tileX, tileY, 3);

  // Stone door: opens when the explorer carries enough sun shards.
  if (floor.door && !floor.door.open) {
    const d = Math.hypot(p.x - (floor.door.x + 0.5), p.y - (floor.door.y + 0.5));
    if (d < 1.45) {
      if (run.shards >= floor.door.need) {
        floor.door.open = true;
        say(run, 'The stone door grinds open. Sunlight spills through.');
        run.audio?.door();
        burst(run, floor.door.x + 0.5, floor.door.y + 0.5, '#ffd35c', 34, 1.8);
        run.score += 250;
      } else if (run.messageTimer <= 0) {
        say(run, `The door is sealed. It wants ${floor.door.need} sun shards — you carry ${run.shards}.`);
        run.audio?.deny();
      }
    }
  }
  if (floor.door?.open && floor.door.amount < 1) {
    floor.door.amount = Math.min(1, floor.door.amount + dt * 0.55);
  }

  // Shards and combo chain.
  for (const shard of floor.shards) {
    if (shard.taken) continue;
    if (Math.hypot(p.x - shard.x, p.y - shard.y) < 0.48) {
      shard.taken = true;
      run.shards++;
      run.combo = run.comboTimer > 0 ? Math.min(5, run.combo + 1) : 1;
      run.bestCombo = Math.max(run.bestCombo, run.combo);
      run.comboTimer = 6;
      const gained = 200 * run.combo;
      run.score += gained;
      run.floaters.push({ text: `sun shard +${gained}${run.combo > 1 ? ` · combo x${run.combo}` : ''}`, timer: 1.6 });
      burst(run, shard.x, shard.y, '#ffd35c', 24, 1.5);
      run.audio?.shard(run.combo);
      if (floor.door && !floor.door.open && run.shards === floor.door.need) {
        say(run, 'Enough shards. The sealed door will open now.');
      }
    }
  }

  // Torches light themselves as you pass and paint the map around them.
  for (const torch of floor.torches) {
    if (!torch.lit && Math.hypot(p.x - torch.x, p.y - torch.y) < 1.15) {
      torch.lit = true;
      reveal(run, torch.cx, torch.cy, 6);
      run.score += 60;
      run.floaters.push({ text: 'torch lit · map revealed', timer: 1.5 });
      burst(run, torch.x, torch.y, '#ff9a3c', 16, 1.0);
      run.audio?.torch();
      run.checkpoint = { x: p.x, y: p.y, angle: p.angle };
    }
  }

  // Cracked floor: stand too long and the stones give way.
  let onSafeGround = true;
  for (const trap of floor.traps) {
    const standing = tileX === trap.x && tileY === trap.y;
    if (standing && trap.state === 'armed') {
      trap.state = 'shaking';
      trap.timer = 0.55;
      run.audio?.crack();
    }
    if (trap.state === 'shaking') {
      trap.timer -= dt;
      if (!standing) {
        trap.state = 'armed';
      } else if (trap.timer <= 0) {
        trap.state = 'fallen';
        run.time += 8;
        run.steps += 6;
        run.shake = 1;
        p.x = run.checkpoint.x;
        p.y = run.checkpoint.y;
        p.angle = run.checkpoint.angle;
        run.lastTile = cellId(Math.floor(p.x), Math.floor(p.y));
        say(run, 'The floor gave way. You climb back at the last torch. +8s');
        run.audio?.fall();
        burst(run, p.x, p.y, '#c9a06a', 26, 1.6);
        onSafeGround = false;
      }
    }
  }
  if (onSafeGround) {
    run.safeTimer += dt;
    if (run.safeTimer > 9) {
      run.checkpoint = { x: p.x, y: p.y, angle: p.angle };
      run.safeTimer = 0;
    }
  }

  // Temple wind: marked by drifting leaves, it shoves the unwary.
  run.windTimer -= dt;
  const windHere = floor.wind.find((zone) => zone.x === tileX && zone.y === tileY);
  if (windHere && run.windTimer <= 0) {
    run.windTimer = 2.8;
    const beforeX = p.x;
    const beforeY = p.y;
    tryMove(run, windHere.dx * 0.72, windHere.dy * 0.72);
    run.steps += 1;
    run.shake = Math.max(run.shake, 0.45);
    say(run, 'A temple gust shoves you sideways.', 1.8);
    run.audio?.wind();
    burst(run, beforeX, beforeY, '#b7d977', 20, 1.9);
  }

  // Guardians patrol between far corners; a touch costs time and ground.
  for (const guardian of floor.guardians) {
    guardian.cx = Math.floor(guardian.x);
    guardian.cy = Math.floor(guardian.y);
    if (!guardian.path.length) {
      const target = guardian.waypoints[guardian.target % guardian.waypoints.length];
      guardian.target++;
      const blocked = floor.door && !floor.door.open ? new Set([cellId(floor.door.x, floor.door.y)]) : new Set();
      guardian.path = findPath(floor.grid, [guardian.cx, guardian.cy], target, blocked) || [];
      guardian.path.shift();
    }
    const next = guardian.path[0];
    if (next) {
      const tx = next[0] + 0.5;
      const ty = next[1] + 0.5;
      const dx = tx - guardian.x;
      const dy = ty - guardian.y;
      const d = Math.hypot(dx, dy);
      if (d < 0.06) guardian.path.shift();
      else {
        guardian.x += dx / d * guardian.speed * dt;
        guardian.y += dy / d * guardian.speed * dt;
      }
    }
    if (run.invulnerable <= 0 && Math.hypot(p.x - guardian.x, p.y - guardian.y) < 0.55) {
      run.invulnerable = 2.2;
      run.time += 5;
      run.shake = 1;
      const dx = p.x - guardian.x;
      const dy = p.y - guardian.y;
      const d = Math.hypot(dx, dy) || 1;
      tryMove(run, dx / d * 0.85, dy / d * 0.85);
      say(run, 'The guardian strikes. +5s — keep moving.');
      run.audio?.hit();
      burst(run, p.x, p.y, '#ff7a3c', 28, 1.8);
    }
  }

  // Exit portal.
  const exitX = floor.exit[0] + 0.5;
  const exitY = floor.exit[1] + 0.5;
  if (Math.hypot(p.x - exitX, p.y - exitY) < 0.58) {
    run.finished = true;
    run.mode = 'finish';
    const pace = Math.max(0, Math.round((floor.parTime - run.time) * 12));
    run.score += 600 + pace + run.shards * 90;
    run.rating = 1;
    if (run.steps <= floor.parSteps && run.shards >= Math.ceil(floor.shards.length * 0.55)) run.rating = 2;
    if (run.steps <= floor.parSteps && run.time <= floor.parTime && run.shards >= Math.ceil(floor.shards.length * 0.75)) run.rating = 3;
    burst(run, exitX, exitY, '#ffe9a8', 70, 2.4);
    run.audio?.portal();
  }

  for (const particle of run.particles) {
    particle.life -= dt;
    particle.x += particle.vx * dt;
    particle.y += particle.vy * dt;
    particle.z += particle.vz * dt;
    particle.vz -= dt * 1.7;
    if (particle.z < 0.03) particle.z = 0.03;
  }
  run.particles = run.particles.filter((particle) => particle.life > 0);
  for (const floater of run.floaters) floater.timer -= dt;
  run.floaters = run.floaters.filter((floater) => floater.timer > 0);
}

export function exploredPercent(run) {
  let open = 0;
  for (const row of run.floor.grid) for (const cell of row) if (cell === 0) open++;
  let seen = 0;
  for (const id of run.explored) {
    const [x, y] = id.split(',').map(Number);
    if (run.floor.grid[y] && run.floor.grid[y][x] === 0) seen++;
  }
  return open ? Math.round(seen / open * 100) : 0;
}
