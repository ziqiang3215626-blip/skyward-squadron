// Skyward Squadron — boot, game loop and controls. Arrow keys / WASD or the
// mouse steer; hold SPACE or the mouse button to fire.

import { FIELD } from './config.js';
import { createRandom } from './random.js';
import { newGame, startFlight, step } from './world.js';
import { draw } from './render.js';
import { attachInput } from './input.js';
import { sfx } from './audio.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || 7);
const shot = params.get('shot');

const canvas = document.querySelector('#game');
canvas.width = FIELD.w;
canvas.height = FIELD.h;
const ctx = canvas.getContext('2d');

const state = newGame(createRandom(seed));
const ui = { ctx, floaters: [], hint: '' };
const keys = new Set();
let mouse = null;
let mouseSteerUntil = 0;
let pointerDown = false;

let best = 0;
try { best = Number(localStorage.getItem('skyward-squadron.best') || 0) || 0; } catch { /* private mode */ }

function saveBest() {
  if (state.score > best) {
    best = state.score;
    try { localStorage.setItem('skyward-squadron.best', String(best)); } catch { /* ignore */ }
  }
}

function drainEvents() {
  for (const e of state.events) {
    if (e.type === 'kill') {
      ui.floaters.push({ text: e.ace ? `ACE DOWN +${e.points}` : `+${e.points}`, x: 640, y: 280, color: '#ffd166', age: 0, big: e.ace });
      sfx.kill();
    } else if (e.type === 'ring') {
      ui.floaters.push({ text: `RING +${e.points}`, x: 640, y: 320, color: '#fff3c4', age: 0 });
      sfx.ring();
    } else if (e.type === 'pickup') {
      ui.floaters.push({ text: e.label, x: 640, y: 300, color: '#7bf1a8', age: 0, big: true });
      sfx.pickup();
    } else if (e.type === 'hit') {
      ui.floaters.push({ text: 'HULL HIT!', x: 640, y: 260, color: '#ff5964', age: 0, big: true });
      sfx.hit();
    } else if (e.type === 'shieldHit') {
      sfx.shieldHit();
    } else if (e.type === 'shoot') {
      sfx.shoot();
    } else if (e.type === 'spark') {
      sfx.spark();
    } else if (e.type === 'wave') {
      sfx.wave();
    } else if (e.type === 'bossDown') {
      ui.floaters.push({ text: `DREADNOUGHT DOWN +${e.points}`, x: 640, y: 250, color: '#ffd166', age: 0, big: true });
      sfx.bossDown();
    } else if (e.type === 'end') {
      sfx.stopEngine();
      if (e.won) sfx.win(); else sfx.lose();
      saveBest();
    }
  }
  state.events = [];
}

function begin() {
  startFlight(state);
  ui.floaters = [];
  ui.hint = 'Steer with arrows / WASD or mouse · hold SPACE to fire · M mute';
  sfx.startEngine();
  drainEvents();
}

function steerVector(now) {
  let x = 0, y = 0;
  if (keys.has('ArrowLeft') || keys.has('a') || keys.has('A')) x -= 1;
  if (keys.has('ArrowRight') || keys.has('d') || keys.has('D')) x += 1;
  if (keys.has('ArrowUp') || keys.has('w') || keys.has('W')) y += 1;
  if (keys.has('ArrowDown') || keys.has('s') || keys.has('S')) y -= 1;
  if (x === 0 && y === 0 && mouse && now < mouseSteerUntil) {
    x = Math.max(-1, Math.min(1, (mouse.x - FIELD.w / 2) / 260));
    y = Math.max(-1, Math.min(1, (FIELD.h / 2 - 40 - mouse.y) / 200));
    if (Math.abs(x) < 0.08) x = 0;
    if (Math.abs(y) < 0.08) y = 0;
  }
  return { x, y };
}

attachInput(canvas, FIELD, {
  onMove(p) {
    mouse = p;
    mouseSteerUntil = performance.now() + 4000;
  },
  onDown() {
    pointerDown = true;
    if (state.phase !== 'flying') begin();
  },
  onUp() {
    pointerDown = false;
  },
  onKey(key, down) {
    if (down) keys.add(key); else keys.delete(key);
    if (!down) return;
    if (key === 'm' || key === 'M') {
      ui.hint = sfx.toggleMute() ? 'Sound off' : 'Sound on';
      if (!sfx.muted && state.phase === 'flying') sfx.startEngine();
    } else if (key === 'r' || key === 'R') begin();
    else if (key === 'Enter' && state.phase !== 'flying') begin();
  },
});

if (shot) {
  stageShot(state, ui, shot);
  draw(state, ui, 1400);
  draw(state, ui, 1400);
  window.__shotReady = true;
} else {
  startFlight(state);
  state.phase = 'title';
  state.bannerTimer = 0;
  ui.hint = best > 0 ? `Best score so far: ${best}` : 'Click SCRAMBLE to defend the dawn';
  let last = performance.now();
  const frame = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (state.phase === 'flying') {
      const firing = keys.has(' ') || pointerDown;
      step(state, dt, steerVector(now), firing);
      sfx.setEngine((state.speed - 17) / 12);
      drainEvents();
    } else if (state.phase === 'title') {
      state.distance += dt * 6;
      state.plane.bank = Math.sin(now / 900) * 0.05;
    }
    for (const f of ui.floaters) f.age += dt * 1000;
    ui.floaters = ui.floaters.filter((f) => f.age < 1150);
    draw(state, ui, now);
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
