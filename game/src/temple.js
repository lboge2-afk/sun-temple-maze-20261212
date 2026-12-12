// Temple floors: seeded maze generation, feature placement, pathfinding.
// Pure logic only, so the test suite can import this file in Node.

export const FLOORS = [
  { name: 'First Court', epithet: 'where the sun first entered', width: 15, height: 11, seed: 1201, shards: 5, need: 0, traps: 2, torches: 5, guardians: 0, wind: 0, braid: 2 },
  { name: 'Hall of Reeds', epithet: 'banners still breathing', width: 19, height: 13, seed: 2717, shards: 7, need: 3, traps: 4, torches: 7, guardians: 1, wind: 1, braid: 4 },
  { name: 'Ruby Crossing', epithet: 'the red stone remembers', width: 21, height: 15, seed: 3911, shards: 9, need: 4, traps: 6, torches: 8, guardians: 1, wind: 2, braid: 5 },
  { name: 'Amber Deep', epithet: 'gold asleep in the walls', width: 25, height: 17, seed: 5023, shards: 11, need: 5, traps: 8, torches: 10, guardians: 2, wind: 3, braid: 7 },
  { name: 'Heart of the Sun', epithet: 'the last door of morning', width: 29, height: 19, seed: 6947, shards: 13, need: 6, traps: 10, torches: 12, guardians: 2, wind: 4, braid: 9 },
];

export function seeded(seed) {
  let state = seed >>> 0 || 1;
  return () => {
    state = Math.imul(state ^ (state >>> 15), 2246822519);
    state = Math.imul(state ^ (state >>> 13), 3266489917);
    return ((state ^ (state >>> 16)) >>> 0) / 4294967296;
  };
}

export function hash2(x, y, salt = 0) {
  let n = Math.imul(x + 101, 374761393) ^ Math.imul(y + 57, 668265263) ^ Math.imul(salt + 17, 1442695041);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
}

const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
export const cellId = (x, y) => `${x},${y}`;

function carveMaze(width, height, random, braid) {
  const grid = Array.from({ length: height }, () => Array(width).fill(1));
  const stack = [[1, 1]];
  grid[1][1] = 0;
  while (stack.length) {
    const [x, y] = stack[stack.length - 1];
    const options = [];
    for (const [dx, dy] of DIRS) {
      const nx = x + dx * 2;
      const ny = y + dy * 2;
      if (nx > 0 && ny > 0 && nx < width - 1 && ny < height - 1 && grid[ny][nx] === 1) {
        options.push([nx, ny, dx, dy]);
      }
    }
    if (!options.length) {
      stack.pop();
      continue;
    }
    const [nx, ny, dx, dy] = options[Math.floor(random() * options.length)];
    grid[y + dy][x + dx] = 0;
    grid[ny][nx] = 0;
    stack.push([nx, ny]);
  }
  // Braiding opens a few loops so a wrong turn is a detour, not a dead stop.
  let opened = 0;
  let guard = 0;
  while (opened < braid && guard++ < 500) {
    const x = 1 + Math.floor(random() * (width - 2));
    const y = 1 + Math.floor(random() * (height - 2));
    if (grid[y][x] !== 1) continue;
    const horizontal = grid[y][x - 1] === 0 && grid[y][x + 1] === 0;
    const vertical = grid[y - 1][x] === 0 && grid[y + 1][x] === 0;
    if (horizontal || vertical) {
      grid[y][x] = 0;
      opened++;
    }
  }
  return grid;
}

export function findPath(grid, start, goal, blocked = new Set()) {
  const height = grid.length;
  const width = grid[0].length;
  const queue = [start];
  const came = new Map([[cellId(start[0], start[1]), null]]);
  while (queue.length) {
    const [x, y] = queue.shift();
    if (x === goal[0] && y === goal[1]) {
      const path = [];
      let cursor = [x, y];
      while (cursor) {
        path.push(cursor);
        cursor = came.get(cellId(cursor[0], cursor[1]));
      }
      return path.reverse();
    }
    for (const [dx, dy] of DIRS) {
      const nx = x + dx;
      const ny = y + dy;
      const id = cellId(nx, ny);
      if (nx < 0 || ny < 0 || nx >= width || ny >= height) continue;
      if (grid[ny][nx] !== 0 || blocked.has(id) || came.has(id)) continue;
      came.set(id, [x, y]);
      queue.push([nx, ny]);
    }
  }
  return null;
}

function distances(grid, start, blocked = new Set()) {
  const dist = new Map([[cellId(start[0], start[1]), 0]]);
  const queue = [start];
  while (queue.length) {
    const [x, y] = queue.shift();
    const d = dist.get(cellId(x, y));
    for (const [dx, dy] of DIRS) {
      const nx = x + dx;
      const ny = y + dy;
      const id = cellId(nx, ny);
      if (!grid[ny] || grid[ny][nx] !== 0 || blocked.has(id) || dist.has(id)) continue;
      dist.set(id, d + 1);
      queue.push([nx, ny]);
    }
  }
  return dist;
}

function shuffled(list, random) {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function buildFloor(index) {
  const spec = FLOORS[index];
  const random = seeded(spec.seed);
  const grid = carveMaze(spec.width, spec.height, random, spec.braid);
  const start = [1, 1];
  const dist = distances(grid, start);
  let exit = start;
  let best = -1;
  for (const [id, d] of dist) {
    if (d > best) {
      best = d;
      exit = id.split(',').map(Number);
    }
  }
  const route = findPath(grid, start, exit);
  const routeSet = new Set(route.map(([x, y]) => cellId(x, y)));

  // A stone door sits on the true route on deeper floors. Enough shards are
  // guaranteed on the near side, so the floor can always be opened.
  let door = null;
  if (spec.need > 0) {
    // Pick a route cell whose closure truly seals the floor (braid loops can
    // bypass an arbitrary route cell), closest to 55% along the route.
    const target = route.length * 0.55;
    const candidates = route
      .map((cell, i) => ({ cell, i }))
      .filter(({ i }) => i > 3 && i < route.length - 3)
      .sort((a, b) => Math.abs(a.i - target) - Math.abs(b.i - target));
    for (const { cell } of candidates) {
      const blocked = new Set([cellId(cell[0], cell[1])]);
      if (!findPath(grid, start, exit, blocked)) {
        door = { x: cell[0], y: cell[1], need: spec.need, open: false, amount: 0 };
        break;
      }
    }
    if (!door) {
      const at = route[Math.floor(target)];
      door = { x: at[0], y: at[1], need: spec.need, open: false, amount: 0 };
    }
  }
  const doorBlock = door ? new Set([cellId(door.x, door.y)]) : new Set();
  const nearDist = distances(grid, start, doorBlock);

  const openCells = [];
  for (let y = 1; y < spec.height - 1; y++) {
    for (let x = 1; x < spec.width - 1; x++) {
      if (grid[y][x] === 0) openCells.push([x, y]);
    }
  }
  const taken = new Set([cellId(...start), cellId(...exit), ...(door ? [cellId(door.x, door.y)] : [])]);
  const take = (candidates, count) => {
    if (count <= 0) return [];
    const picked = [];
    for (const cell of shuffled(candidates, random)) {
      const id = cellId(cell[0], cell[1]);
      if (taken.has(id)) continue;
      taken.add(id);
      picked.push(cell);
      if (picked.length >= count) break;
    }
    return picked;
  };

  const nearCells = openCells.filter(([x, y]) => nearDist.has(cellId(x, y)) && (dist.get(cellId(x, y)) || 0) >= 3);
  const farCells = openCells.filter(([x, y]) => (dist.get(cellId(x, y)) || 0) >= 4);
  const branchCells = openCells.filter(([x, y]) => !routeSet.has(cellId(x, y)));
  const wallSideCells = openCells.filter(([x, y]) => DIRS.some(([dx, dy]) => grid[y + dy] && grid[y + dy][x + dx] === 1));

  const shards = [
    ...take(nearCells, Math.min(spec.need + 1, spec.shards)),
    ...take(farCells, spec.shards),
  ].slice(0, spec.shards).map(([x, y], i) => ({ x: x + 0.5, y: y + 0.5, cx: x, cy: y, taken: false, phase: i * 1.37 }));
  const traps = take(branchCells.length ? branchCells : farCells, spec.traps)
    .map(([x, y]) => ({ x, y, state: 'armed', timer: 0 }));
  const torches = take(wallSideCells, spec.torches)
    .map(([x, y], i) => ({ x: x + 0.5, y: y + 0.5, cx: x, cy: y, lit: false, phase: i * 2.1 }));
  const crystals = take(farCells, 5 + index * 2)
    .map(([x, y], i) => ({ x: x + 0.5, y: y + 0.5, cx: x, cy: y, phase: i * 0.9 }));
  const banners = take(wallSideCells, 4 + index)
    .map(([x, y], i) => ({ x: x + 0.5, y: y + 0.5, cx: x, cy: y, phase: i * 1.7 }));

  const wind = [];
  for (const [x, y] of take(route.slice(4, -4), spec.wind)) {
    const [dx, dy] = DIRS[Math.floor(random() * 4)];
    wind.push({ x, y, dx, dy });
  }

  const guardians = [];
  const guardStarts = take(farCells, spec.guardians);
  for (let i = 0; i < guardStarts.length; i++) {
    const [gx, gy] = guardStarts[i];
    const waypoints = shuffled(farCells, random).slice(0, 3);
    guardians.push({
      x: gx + 0.5, y: gy + 0.5, cx: gx, cy: gy,
      waypoints, target: 0, path: [], speed: 0.72 + index * 0.07, phase: i * 2.4,
    });
  }

  return {
    index,
    spec,
    grid,
    width: spec.width,
    height: spec.height,
    start,
    exit,
    route,
    door,
    shards,
    traps,
    torches,
    crystals,
    banners,
    wind,
    guardians,
    parSteps: Math.round(route.length * 1.25),
    parTime: Math.round(route.length * 1.45 + 18),
  };
}

export function isSolid(floor, x, y) {
  const cx = Math.floor(x);
  const cy = Math.floor(y);
  if (cx < 0 || cy < 0 || cx >= floor.width || cy >= floor.height) return true;
  if (floor.grid[cy][cx] === 1) return true;
  if (floor.door && !floor.door.open && floor.door.x === cx && floor.door.y === cy) return true;
  return false;
}

export function wallKind(floor, x, y) {
  if (floor.door && floor.door.x === x && floor.door.y === y) return 'door';
  const h = hash2(x, y, floor.index * 31 + 7);
  if (h > 0.90) return 'gold';
  if (h > 0.68) return 'carved';
  if (h > 0.46) return 'moss';
  if (h > 0.34) return 'basalt';
  return 'sand';
}
