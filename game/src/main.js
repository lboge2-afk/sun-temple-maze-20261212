// Sunken Sun Temple: first-person descent through five temple floors.

import { createRun, updateRun } from './player.js';
import { createInput } from './input.js';
import { TempleAudio } from './audio.js';
import { renderScene, renderTitle, renderFinish, renderPause, titleTablets, finishButtons } from './render.js';
import { stageShot } from './shots.js';
import { FLOORS } from './temple.js';

const WIDTH = 1280;
const HEIGHT = 800;
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');
const audio = new TempleAudio();
const params = new URLSearchParams(location.search);
const shotMode = params.get('shot');

let starsByFloor = [0, 0, 0, 0, 0];
try {
  const saved = JSON.parse(localStorage.getItem('sunken-sun-temple-stars') || '[]');
  if (Array.isArray(saved)) starsByFloor = FLOORS.map((_, i) => saved[i] || 0);
} catch {
  starsByFloor = [0, 0, 0, 0, 0];
}

let mode = 'title';
let selected = 0;
let run = createRun(0, audio);
let preview = stageShot('title', audio).run;
let finishSaved = false;

if (shotMode) {
  const staged = stageShot(shotMode, audio);
  mode = staged.mode;
  run = staged.run;
  preview = staged.run;
  selected = staged.selected;
}

function saveStars() {
  try {
    localStorage.setItem('sunken-sun-temple-stars', JSON.stringify(starsByFloor));
  } catch {
    // Private browsing can refuse storage; the run still counts.
  }
}

function startFloor(index) {
  selected = Math.max(0, Math.min(FLOORS.length - 1, index));
  run = createRun(selected, audio);
  mode = 'play';
  finishSaved = false;
  audio.ensure();
  audio.select();
}

function goTitle() {
  mode = 'title';
  preview = stageShot('title', audio).run;
}

const input = createInput(canvas, {
  wakeAudio: () => audio.ensure(),
  look: (delta) => {
    if (mode === 'play') run.player.angle += delta;
  },
  confirm: () => {
    audio.ensure();
    if (mode === 'title') startFloor(selected);
    else if (mode === 'pause') mode = 'play';
    else if (mode === 'finish') {
      if (run.floorIndex >= FLOORS.length - 1) goTitle();
      else startFloor(run.floorIndex + 1);
    }
  },
  pause: () => {
    if (mode === 'play') mode = 'pause';
    else if (mode === 'pause') mode = 'play';
  },
  restart: () => {
    if (mode === 'play' || mode === 'pause' || mode === 'finish') startFloor(run.floorIndex);
  },
  mute: () => audio.toggleMute(),
  choose: (index) => {
    if (mode === 'title') {
      selected = index;
      audio.ensure();
      audio.select();
    }
  },
  click: (x, y) => {
    audio.ensure();
    if (mode === 'title') {
      const tablet = titleTablets(WIDTH, HEIGHT).find((item) => x >= item.x && x <= item.x + item.w && y >= item.y - 20 && y <= item.y + item.h);
      if (tablet) startFloor(tablet.index);
    } else if (mode === 'finish') {
      const button = finishButtons(WIDTH, HEIGHT).find((item) => x >= item.x && x <= item.x + item.w && y >= item.y && y <= item.y + item.h);
      if (button?.id === 'next') {
        if (run.floorIndex >= FLOORS.length - 1) goTitle();
        else startFloor(run.floorIndex + 1);
      } else if (button?.id === 'replay') {
        startFloor(run.floorIndex);
      }
    } else if (mode === 'pause') {
      mode = 'play';
    }
  },
});

function resize() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.floor(window.innerWidth * dpr);
  canvas.height = Math.floor(window.innerHeight * dpr);
}
window.addEventListener('resize', resize);
resize();

let last = performance.now();
let elapsed = shotMode ? 2.35 : 0;
let statusTimer = 0;

function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!shotMode) elapsed += dt;

  if (mode === 'play' && !shotMode) {
    updateRun(run, input, dt);
    if (run.mode === 'finish') {
      mode = 'finish';
      if (!finishSaved) {
        finishSaved = true;
        starsByFloor[run.floorIndex] = Math.max(starsByFloor[run.floorIndex] || 0, run.rating);
        saveStars();
      }
    }
  }
  if (mode === 'title' && !shotMode) {
    preview.player.angle += Math.sin(elapsed * 0.22) * dt * 0.05;
  }

  const scale = Math.min(canvas.width / WIDTH, canvas.height / HEIGHT);
  const offsetX = (canvas.width - WIDTH * scale) / 2;
  const offsetY = (canvas.height - HEIGHT * scale) / 2;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#171021';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(scale, 0, 0, scale, offsetX, offsetY);

  if (mode === 'title') renderTitle(ctx, preview, WIDTH, HEIGHT, elapsed, selected, starsByFloor);
  else if (mode === 'pause') renderPause(ctx, run, WIDTH, HEIGHT, elapsed);
  else if (mode === 'finish') renderFinish(ctx, run, WIDTH, HEIGHT, elapsed);
  else renderScene(ctx, run, WIDTH, HEIGHT, elapsed, true, audio.muted);

  statusTimer -= dt;
  if (statusTimer <= 0) {
    statusTimer = 0.4;
    status.textContent = mode === 'title'
      ? `Sunken Sun Temple title. Floor ${selected + 1} selected.`
      : `${run.floor.spec.name}. ${run.steps} steps. ${run.shards} sun shards. Score ${run.score}.`;
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
