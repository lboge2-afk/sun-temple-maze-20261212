// Custom raycaster: procedural stone textures, DDA wall casting,
// perspective floor casting and warm distance shading. No libraries.

import { wallKind, hash2 } from './temple.js';

const TEX = 256;
let textureCache = null;
let floorPixels = null;
let ceilingPixels = null;

function makeCanvas(w, h) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  return canvas;
}

function speckle(ctx, random, count, colors, alpha, size = 2) {
  for (let i = 0; i < count; i++) {
    ctx.globalAlpha = alpha * (0.35 + random() * 0.65);
    ctx.fillStyle = colors[Math.floor(random() * colors.length)];
    const s = 1 + random() * size;
    ctx.fillRect(random() * TEX, random() * TEX, s, s);
  }
  ctx.globalAlpha = 1;
}

function stoneBase(ctx, random, palette, rows = 6, cols = 4) {
  const grad = ctx.createLinearGradient(0, 0, 0, TEX);
  grad.addColorStop(0, palette[0]);
  grad.addColorStop(0.55, palette[1]);
  grad.addColorStop(1, palette[2]);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, TEX, TEX);
  const rowH = TEX / rows;
  const colW = TEX / cols;
  for (let r = 0; r < rows; r++) {
    const offset = r % 2 ? -colW / 2 : 0;
    for (let c = -1; c < cols + 1; c++) {
      const x = offset + c * colW;
      const y = r * rowH;
      const inset = 2;
      const variation = (random() - 0.5) * 0.16;
      ctx.fillStyle = variation > 0
        ? `rgba(255,232,180,${variation})`
        : `rgba(42,20,8,${-variation})`;
      ctx.fillRect(x + inset, y + inset, colW - inset * 2, rowH - inset * 2);
      const blockGrad = ctx.createLinearGradient(x, y, x, y + rowH);
      blockGrad.addColorStop(0, 'rgba(255,240,200,0.24)');
      blockGrad.addColorStop(0.22, 'rgba(255,255,255,0)');
      blockGrad.addColorStop(1, 'rgba(42,20,8,0.34)');
      ctx.fillStyle = blockGrad;
      ctx.fillRect(x + inset, y + inset, colW - inset * 2, rowH - inset * 2);
      ctx.strokeStyle = 'rgba(255,232,180,0.20)';
      ctx.lineWidth = 1.2;
      ctx.strokeRect(x + inset + 0.5, y + inset + 0.5, colW - inset * 2 - 1, rowH - inset * 2 - 1);
      // Chisel marks inside each block.
      ctx.strokeStyle = 'rgba(70,40,18,0.16)';
      ctx.lineWidth = 1;
      for (let m = 0; m < 3; m++) {
        const mx = x + 6 + random() * (colW - 12);
        const my = y + 5 + random() * (rowH - 10);
        ctx.beginPath();
        ctx.moveTo(mx, my);
        ctx.lineTo(mx + 5 + random() * 9, my + (random() - 0.5) * 4);
        ctx.stroke();
      }
    }
    ctx.fillStyle = 'rgba(34,17,8,0.62)';
    ctx.fillRect(0, r * rowH - 1.5, TEX, 3);
  }
  for (let r = 0; r < rows; r++) {
    const offset = r % 2 ? -colW / 2 : 0;
    for (let c = 0; c <= cols; c++) {
      ctx.fillStyle = 'rgba(34,17,8,0.48)';
      ctx.fillRect(offset + c * colW - 1.5, r * rowH, 3, rowH);
    }
  }
  speckle(ctx, random, 4200, palette, 0.18, 2.2);
  speckle(ctx, random, 900, ['#fff3cf', '#5d3418'], 0.12, 1.3);
}

function drawGlyphs(ctx, random, color, alpha = 0.5) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = 3;
  for (let i = 0; i < 7; i++) {
    const x = 28 + random() * 200;
    const y = 28 + random() * 200;
    const kind = Math.floor(random() * 4);
    if (kind === 0) {
      ctx.beginPath(); ctx.arc(x, y, 13, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.arc(x, y, 4, 0, Math.PI * 2); ctx.fill();
      for (let r = 0; r < 8; r++) {
        const a = r * Math.PI / 4;
        ctx.beginPath();
        ctx.moveTo(x + Math.cos(a) * 17, y + Math.sin(a) * 17);
        ctx.lineTo(x + Math.cos(a) * 24, y + Math.sin(a) * 24);
        ctx.stroke();
      }
    } else if (kind === 1) {
      ctx.beginPath();
      ctx.moveTo(x - 18, y + 10); ctx.quadraticCurveTo(x, y - 18, x + 18, y + 10);
      ctx.quadraticCurveTo(x, y + 2, x - 18, y + 10);
      ctx.stroke();
      ctx.beginPath(); ctx.arc(x, y - 2, 4, 0, Math.PI * 2); ctx.fill();
    } else if (kind === 2) {
      for (let s = 0; s < 3; s++) {
        ctx.beginPath();
        ctx.moveTo(x - 20, y + s * 9);
        ctx.bezierCurveTo(x - 8, y - 6 + s * 9, x + 8, y + 16 + s * 9, x + 20, y + s * 9);
        ctx.stroke();
      }
    } else {
      ctx.beginPath();
      ctx.moveTo(x, y - 20); ctx.lineTo(x + 15, y + 14); ctx.lineTo(x - 15, y + 14);
      ctx.closePath(); ctx.stroke();
    }
  }
  ctx.restore();
}

function drawCracks(ctx, random, count) {
  ctx.save();
  ctx.strokeStyle = 'rgba(35,18,10,0.55)';
  ctx.lineWidth = 1.1;
  for (let i = 0; i < count; i++) {
    let x = random() * TEX;
    let y = random() * TEX * 0.5;
    ctx.beginPath();
    ctx.moveTo(x, y);
    for (let s = 0; s < 7; s++) {
      x += (random() - 0.5) * 34;
      y += 14 + random() * 24;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  ctx.restore();
}

function makeTexture(kind) {
  const canvas = makeCanvas(TEX, TEX);
  const ctx = canvas.getContext('2d');
  let seed = 17;
  for (const ch of kind) seed = seed * 31 + ch.charCodeAt(0);
  let state = seed >>> 0;
  const random = () => {
    state = Math.imul(state ^ (state >>> 15), 2246822519);
    state = Math.imul(state ^ (state >>> 13), 3266489917);
    return ((state ^ (state >>> 16)) >>> 0) / 4294967296;
  };

  if (kind === 'sand') {
    stoneBase(ctx, random, ['#c99a5b', '#a9783f', '#7c5228']);
    drawGlyphs(ctx, random, '#6e451f', 0.18);
    drawCracks(ctx, random, 3);
  } else if (kind === 'carved') {
    stoneBase(ctx, random, ['#d3a868', '#b38245', '#835a2c']);
    drawGlyphs(ctx, random, '#5d3418', 0.62);
    ctx.strokeStyle = 'rgba(255,214,130,0.35)';
    ctx.lineWidth = 5;
    ctx.strokeRect(14, 14, TEX - 28, TEX - 28);
    drawCracks(ctx, random, 2);
  } else if (kind === 'moss') {
    stoneBase(ctx, random, ['#b98d55', '#8f6a38', '#5f4a26']);
    for (let i = 0; i < 46; i++) {
      const x = random() * TEX;
      const y = TEX * 0.35 + random() * TEX * 0.65;
      const r = 8 + random() * 30;
      const grad = ctx.createRadialGradient(x, y, 1, x, y, r);
      grad.addColorStop(0, 'rgba(82,116,58,0.46)');
      grad.addColorStop(1, 'rgba(52,86,38,0)');
      ctx.fillStyle = grad;
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    }
    speckle(ctx, random, 900, ['#7fae4e', '#476b32', '#a9c46a'], 0.35, 2);
    drawCracks(ctx, random, 4);
  } else if (kind === 'basalt') {
    stoneBase(ctx, random, ['#66504a', '#4b3833', '#2d211f'], 7, 5);
    drawGlyphs(ctx, random, '#c99a5b', 0.34);
    drawCracks(ctx, random, 5);
  } else if (kind === 'gold') {
    stoneBase(ctx, random, ['#d8ae67', '#b98a42', '#86602a']);
    ctx.strokeStyle = '#ffe59a';
    ctx.lineWidth = 7;
    ctx.strokeRect(18, 18, TEX - 36, TEX - 36);
    ctx.strokeStyle = 'rgba(120,72,20,0.75)';
    ctx.lineWidth = 2;
    ctx.strokeRect(28, 28, TEX - 56, TEX - 56);
    drawGlyphs(ctx, random, '#fff0b8', 0.72);
  } else if (kind === 'door') {
    stoneBase(ctx, random, ['#9b7442', '#7a562c', '#51371d'], 3, 2);
    ctx.fillStyle = 'rgba(30,16,8,0.72)';
    ctx.fillRect(TEX / 2 - 4, 0, 8, TEX);
    ctx.strokeStyle = '#ffd977';
    ctx.lineWidth = 6;
    ctx.strokeRect(16, 16, TEX - 32, TEX - 32);
    const cx = TEX / 2;
    const cy = TEX / 2;
    const glow = ctx.createRadialGradient(cx, cy, 4, cx, cy, 72);
    glow.addColorStop(0, 'rgba(255,236,170,0.95)');
    glow.addColorStop(0.45, 'rgba(255,176,64,0.55)');
    glow.addColorStop(1, 'rgba(255,140,40,0)');
    ctx.fillStyle = glow;
    ctx.beginPath(); ctx.arc(cx, cy, 72, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#ffe9a8';
    ctx.lineWidth = 7;
    ctx.beginPath(); ctx.arc(cx, cy, 38, 0, Math.PI * 2); ctx.stroke();
    for (let i = 0; i < 12; i++) {
      const a = i * Math.PI / 6;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * 48, cy + Math.sin(a) * 48);
      ctx.lineTo(cx + Math.cos(a) * 66, cy + Math.sin(a) * 66);
      ctx.stroke();
    }
    ctx.fillStyle = '#fff6cf';
    ctx.beginPath(); ctx.arc(cx, cy, 15, 0, Math.PI * 2); ctx.fill();
  } else if (kind === 'floor') {
    stoneBase(ctx, random, ['#9a7447', '#7d5a33', '#553b20'], 4, 4);
    ctx.strokeStyle = 'rgba(255,220,150,0.16)';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(TEX / 2, TEX / 2, 72, 0, Math.PI * 2); ctx.stroke();
    drawGlyphs(ctx, random, '#4e3319', 0.22);
  }
  return canvas;
}

export function textures() {
  if (!textureCache) {
    textureCache = {};
    for (const kind of ['sand', 'carved', 'moss', 'basalt', 'gold', 'door', 'floor']) {
      textureCache[kind] = makeTexture(kind);
    }
    floorPixels = textureCache.floor.getContext('2d').getImageData(0, 0, TEX, TEX).data;
    ceilingPixels = textureCache.basalt.getContext('2d').getImageData(0, 0, TEX, TEX).data;
  }
  return textureCache;
}

export function castRays(floor, player, columns, fov) {
  const hits = new Array(columns);
  const dirX = Math.cos(player.angle);
  const dirY = Math.sin(player.angle);
  const planeScale = Math.tan(fov / 2);
  const planeX = -dirY * planeScale;
  const planeY = dirX * planeScale;
  for (let i = 0; i < columns; i++) {
    const cameraX = 2 * i / (columns - 1) - 1;
    const rayX = dirX + planeX * cameraX;
    const rayY = dirY + planeY * cameraX;
    let mapX = Math.floor(player.x);
    let mapY = Math.floor(player.y);
    const deltaX = Math.abs(1 / (rayX || 1e-9));
    const deltaY = Math.abs(1 / (rayY || 1e-9));
    let stepX, stepY, sideX, sideY;
    if (rayX < 0) { stepX = -1; sideX = (player.x - mapX) * deltaX; }
    else { stepX = 1; sideX = (mapX + 1 - player.x) * deltaX; }
    if (rayY < 0) { stepY = -1; sideY = (player.y - mapY) * deltaY; }
    else { stepY = 1; sideY = (mapY + 1 - player.y) * deltaY; }
    let side = 0;
    let kind = 'sand';
    let guard = 0;
    while (guard++ < 80) {
      if (sideX < sideY) { sideX += deltaX; mapX += stepX; side = 0; }
      else { sideY += deltaY; mapY += stepY; side = 1; }
      if (mapX < 0 || mapY < 0 || mapX >= floor.width || mapY >= floor.height) {
        kind = 'basalt';
        break;
      }
      const doorHere = floor.door && floor.door.x === mapX && floor.door.y === mapY;
      if (floor.grid[mapY][mapX] === 1 || (doorHere && !floor.door.open)) {
        kind = wallKind(floor, mapX, mapY);
        break;
      }
      if (doorHere && floor.door.open && floor.door.amount < 0.92) {
        kind = 'door';
        break;
      }
    }
    const dist = Math.max(0.05, side === 0 ? sideX - deltaX : sideY - deltaY);
    let wallX = side === 0 ? player.y + dist * rayY : player.x + dist * rayX;
    wallX -= Math.floor(wallX);
    hits[i] = { dist, side, wallX, kind, cx: mapX, cy: mapY };
  }
  return hits;
}

const floorCanvas = typeof document !== 'undefined' ? makeCanvas(512, 220) : null;

function renderPlane(ctx, width, height, horizon, player, fov, time, ceilingPlane = false) {
  textures();
  const pixels = ceilingPlane ? ceilingPixels : floorPixels;
  const repeat = ceilingPlane ? 1 : 2;
  const fw = floorCanvas.width;
  const fh = floorCanvas.height;
  const fctx = floorCanvas.getContext('2d');
  const image = fctx.createImageData(fw, fh);
  const data = image.data;
  const dirX = Math.cos(player.angle);
  const dirY = Math.sin(player.angle);
  const planeScale = Math.tan(fov / 2);
  const leftX = dirX + dirY * planeScale;
  const leftY = dirY - dirX * planeScale;
  const rightX = dirX - dirY * planeScale;
  const rightY = dirY + dirX * planeScale;
  const posZ = height * 0.5;
  for (let y = 0; y < fh; y++) {
    const screenY = ceilingPlane
      ? (y / fh) * horizon
      : horizon + (y / fh) * (height - horizon);
    const p = Math.max(1, Math.abs(screenY - horizon));
    const rowDistance = posZ / p;
    const stepX = rowDistance * (rightX - leftX) / fw;
    const stepY = rowDistance * (rightY - leftY) / fw;
    let floorX = player.x + rowDistance * leftX;
    let floorY = player.y + rowDistance * leftY;
    const shade = ceilingPlane
      ? Math.max(0.10, Math.min(0.52, 0.62 - rowDistance * 0.055))
      : Math.max(0.18, Math.min(1.08, 1.25 - rowDistance * 0.11));
    for (let x = 0; x < fw; x++) {
      const sampleX = floorX * repeat;
      const sampleY = floorY * repeat;
      const tx = Math.abs(Math.floor((sampleX - Math.floor(sampleX)) * TEX)) % TEX;
      const ty = Math.abs(Math.floor((sampleY - Math.floor(sampleY)) * TEX)) % TEX;
      const src = (ty * TEX + tx) * 4;
      const dst = (y * fw + x) * 4;
      const warm = 1 + Math.sin(time * 0.7 + floorX * 1.7 + floorY) * 0.025;
      data[dst] = Math.min(255, pixels[src] * shade * warm);
      data[dst + 1] = Math.min(255, pixels[src + 1] * shade);
      data[dst + 2] = Math.min(255, pixels[src + 2] * shade * 0.92);
      data[dst + 3] = 255;
      floorX += stepX;
      floorY += stepY;
    }
  }
  fctx.putImageData(image, 0, 0);
  ctx.imageSmoothingEnabled = true;
  if (ceilingPlane) ctx.drawImage(floorCanvas, 0, 0, width, horizon);
  else ctx.drawImage(floorCanvas, 0, horizon, width, height - horizon);
}

export function renderRaycast(ctx, width, height, floor, player, time) {
  const tex = textures();
  const horizon = height * 0.52 + Math.sin(player.bob || 0) * 3;
  const fov = 1.12;

  renderPlane(ctx, width, height, horizon, player, fov, time, true);
  // Stone ribs sweeping overhead, with gold edges catching the light.
  ctx.save();
  for (let i = -2; i < 7; i++) {
    const x = i * width / 5 + ((player.angle * 90) % (width / 5));
    ctx.strokeStyle = 'rgba(18,10,16,0.62)';
    ctx.lineWidth = 26;
    ctx.beginPath();
    ctx.moveTo(x, horizon + 8);
    ctx.quadraticCurveTo(x + width * 0.12, height * 0.02, x + width * 0.28, horizon + 8);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,205,110,0.20)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x + 8, horizon + 8);
    ctx.quadraticCurveTo(x + width * 0.12 + 8, height * 0.02, x + width * 0.28 + 8, horizon + 8);
    ctx.stroke();
  }
  ctx.restore();

  renderPlane(ctx, width, height, horizon, player, fov, time, false);

  const columnW = 3;
  const columns = Math.ceil(width / columnW);
  const hits = castRays(floor, player, columns, fov);
  const zbuffer = new Array(columns);
  for (let i = 0; i < columns; i++) {
    const hit = hits[i];
    zbuffer[i] = hit.dist;
    const wallH = height * 1.42 / hit.dist;
    const top = horizon - wallH / 2;
    const texture = tex[hit.kind] || tex.sand;
    let texX = Math.floor(hit.wallX * (TEX - 2));
    if (hit.kind === 'door' && floor.door) {
      // The two door slabs part from the middle as amount rises.
      const open = floor.door.amount || 0;
      if (Math.abs(hit.wallX - 0.5) < open * 0.48) continue;
      texX = Math.floor((hit.wallX < 0.5
        ? Math.max(0, hit.wallX - open * 0.48)
        : Math.min(1, hit.wallX + open * 0.48)) * (TEX - 2));
    }
    ctx.drawImage(texture, texX, 0, 2, TEX, i * columnW, top, columnW + 1, wallH);
    const shade = Math.min(0.82, Math.max(0, (hit.dist - 1.2) * 0.105) + (hit.side ? 0.16 : 0));
    if (shade > 0.01) {
      ctx.fillStyle = `rgba(24,12,18,${shade})`;
      ctx.fillRect(i * columnW, top, columnW + 1, wallH);
    }
    const glow = Math.max(0, 0.20 - hit.dist * 0.028);
    if (glow > 0.01) {
      ctx.fillStyle = `rgba(255,190,92,${glow})`;
      ctx.fillRect(i * columnW, top, columnW + 1, wallH);
    }
    // Ambient occlusion where wall meets floor and ceiling.
    const ao = Math.min(90, wallH * 0.16);
    const baseGrad = ctx.createLinearGradient(0, top + wallH - ao, 0, top + wallH);
    baseGrad.addColorStop(0, 'rgba(20,10,8,0)');
    baseGrad.addColorStop(1, 'rgba(20,10,8,0.42)');
    ctx.fillStyle = baseGrad;
    ctx.fillRect(i * columnW, top + wallH - ao, columnW + 1, ao);
    const topGrad = ctx.createLinearGradient(0, top, 0, top + ao);
    topGrad.addColorStop(0, 'rgba(12,7,12,0.40)');
    topGrad.addColorStop(1, 'rgba(12,7,12,0)');
    ctx.fillStyle = topGrad;
    ctx.fillRect(i * columnW, top, columnW + 1, ao);
    // Gold trim line where wall meets floor and ceiling.
    ctx.fillStyle = 'rgba(255,205,110,0.28)';
    ctx.fillRect(i * columnW, top + wallH - 3, columnW + 1, 2);
    ctx.fillRect(i * columnW, top + 1, columnW + 1, 2);
  }
  return { zbuffer, horizon, fov, columnW, columns };
}

export function projectSprite(player, view, width, height, x, y, scale = 1, lift = 0) {
  const relX = x - player.x;
  const relY = y - player.y;
  const dirX = Math.cos(player.angle);
  const dirY = Math.sin(player.angle);
  const planeScale = Math.tan(view.fov / 2);
  const planeX = -dirY * planeScale;
  const planeY = dirX * planeScale;
  const invDet = 1 / (planeX * dirY - dirX * planeY);
  const transformX = invDet * (dirY * relX - dirX * relY);
  const transformY = invDet * (-planeY * relX + planeX * relY);
  if (transformY <= 0.12) return null;
  const screenX = width / 2 * (1 + transformX / transformY);
  const size = height * 1.42 / transformY * scale;
  const floorY = view.horizon + size / 2;
  return {
    x: screenX,
    y: floorY - size * lift,
    size,
    depth: transformY,
    floorY,
  };
}

export function drawBillboard(ctx, image, projected, view, width) {
  if (!projected) return;
  const size = projected.size;
  const left = projected.x - size / 2;
  const top = projected.y - size;
  if (left > width || left + size < 0) return;
  const slice = 4;
  for (let x = Math.max(0, Math.floor(left)); x < Math.min(width, left + size); x += slice) {
    const column = Math.min(view.columns - 1, Math.floor(x / view.columnW));
    if (projected.depth > view.zbuffer[column] + 0.04) continue;
    const srcX = (x - left) / size * image.width;
    const srcW = Math.max(1, slice / size * image.width);
    ctx.drawImage(image, srcX, 0, srcW, image.height, x, top, slice + 1, size);
  }
}
