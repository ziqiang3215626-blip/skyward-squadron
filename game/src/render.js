// Rendering for Skyward Squadron: dawn sea and islands, raider biplanes
// coming head-on, tracer fire, explosions, a dreadnought airship, and a
// full instrument HUD — hull, shield, guns, combo, radar, objective.

import { FIELD, HORIZON_Y, FOCAL, PALETTE, MAX_HULL } from './config.js';
import { altitude, airspeed, objectiveText } from './world.js';

const FONT = '"Trebuchet MS", "Segoe UI", system-ui, sans-serif';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, s, x, y, size, color, align = 'left', weight = 'bold') {
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(s, x, y);
}

function circle(ctx, x, y, r, fill) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
}

function project(state, e) {
  const scale = FOCAL / e.z;
  return {
    x: FIELD.w / 2 + (e.x - state.plane.x) * scale,
    y: HORIZON_Y - (e.y - state.plane.y) * scale,
    scale,
  };
}

function hash(n) {
  let x = Math.imul(n ^ 0x9e3779b9, 0x85ebca6b);
  x ^= x >>> 13;
  return ((x >>> 0) % 10000) / 10000;
}

function drawSky(ctx, state) {
  const g = ctx.createLinearGradient(0, 0, 0, HORIZON_Y + 40);
  g.addColorStop(0, '#3a6ea5');
  g.addColorStop(0.45, '#7fb2d9');
  g.addColorStop(0.78, '#f6c177');
  g.addColorStop(1, '#f9dc9a');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, FIELD.w, HORIZON_Y + 2);

  const sunX = 980 - state.plane.x * 1.6, sunY = HORIZON_Y - 66;
  const glow = ctx.createRadialGradient(sunX, sunY, 10, sunX, sunY, 260);
  glow.addColorStop(0, 'rgba(255, 236, 170, 0.95)');
  glow.addColorStop(0.25, 'rgba(255, 205, 110, 0.55)');
  glow.addColorStop(1, 'rgba(255, 205, 110, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(sunX - 280, sunY - 280, 560, 560);
  circle(ctx, sunX, sunY, 46, '#fff3c4');
  circle(ctx, sunX, sunY, 38, '#ffe89a');

  for (const [par, baseY, color, seedBase] of [
    [0.7, HORIZON_Y, 'rgba(90, 120, 160, 0.55)', 100],
    [1.6, HORIZON_Y + 4, 'rgba(46, 84, 110, 0.8)', 300],
  ]) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, baseY);
    for (let x = 0; x <= FIELD.w; x += 32) {
      const worldX = x + state.plane.x * par * 4 + state.distance * par * 0.6;
      const n = hash(Math.floor(worldX / 180) + seedBase);
      const n2 = hash(Math.floor(worldX / 180) + seedBase + 1);
      const frac = (worldX % 180) / 180;
      const hgt = (n * (1 - frac) + n2 * frac) * 64;
      ctx.lineTo(x, baseY - Math.max(0, hgt - 14));
    }
    ctx.lineTo(FIELD.w, baseY);
    ctx.closePath();
    ctx.fill();
  }

  for (let i = 0; i < 14; i++) {
    const speed = 6 + hash(i + 50) * 10;
    const cx = ((hash(i) * 1600 - state.distance * speed - state.plane.x * 3) % 1600 + 1600) % 1600 - 160;
    const cy = 40 + hash(i + 20) * 190;
    const s = 0.6 + hash(i + 30) * 1.1;
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    for (const [dx, dy, r] of [[0, 0, 34], [-30, 8, 24], [30, 8, 26], [0, -14, 26]]) {
      ctx.beginPath();
      ctx.ellipse(cx + dx * s, cy + dy * s, r * s, r * 0.55 * s, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawSea(ctx, state) {
  const g = ctx.createLinearGradient(0, HORIZON_Y, 0, FIELD.h);
  g.addColorStop(0, '#f2c879');
  g.addColorStop(0.18, '#5e9db8');
  g.addColorStop(1, '#1d5c7a');
  ctx.fillStyle = g;
  ctx.fillRect(0, HORIZON_Y, FIELD.w, FIELD.h - HORIZON_Y);

  const sunX = 980 - state.plane.x * 1.6;
  for (let i = 0; i < 46; i++) {
    const row = i / 46;
    const y = HORIZON_Y + 6 + row * row * (FIELD.h - HORIZON_Y - 10);
    const w = 24 + row * 190;
    const jitter = (hash(i * 7 + Math.floor(state.distance * 2)) - 0.5) * 110 * row;
    ctx.fillStyle = `rgba(255, 226, 150, ${0.42 - row * 0.26})`;
    ctx.fillRect(sunX - w / 2 + jitter, y, w * (0.3 + hash(i + 3) * 0.55), 2.5 + row * 3);
  }

  ctx.strokeStyle = 'rgba(255,255,255,0.09)';
  ctx.lineWidth = 2;
  for (let i = -8; i <= 8; i++) {
    const topX = FIELD.w / 2 + i * 46 - state.plane.x * 2;
    const botX = FIELD.w / 2 + i * 190 - state.plane.x * 9;
    ctx.beginPath();
    ctx.moveTo(topX, HORIZON_Y + 4);
    ctx.lineTo(botX, FIELD.h);
    ctx.stroke();
  }
  for (let i = 0; i < 9; i++) {
    const phase = ((state.distance * 0.55 + i / 9) % 1);
    const y = HORIZON_Y + phase * phase * (FIELD.h - HORIZON_Y);
    ctx.strokeStyle = `rgba(255,255,255,${0.05 + phase * 0.13})`;
    ctx.lineWidth = 1 + phase * 3;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(FIELD.w, y);
    ctx.stroke();
  }
}

function drawRing(ctx, x, y, r, spin) {
  ctx.save();
  ctx.shadowColor = 'rgba(255, 190, 60, 0.9)';
  ctx.shadowBlur = Math.min(26, r * 0.3);
  ctx.strokeStyle = '#f4b942';
  ctx.lineWidth = Math.max(3, r * 0.13);
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = '#fff3c4';
  ctx.lineWidth = Math.max(1.5, r * 0.045);
  ctx.beginPath(); ctx.arc(x, y, r * 0.9, 0, Math.PI * 2); ctx.stroke();
  if (r > 26) {
    for (let i = 0; i < 4; i++) {
      const a = spin + i * Math.PI / 2;
      circle(ctx, x + Math.cos(a) * r, y + Math.sin(a) * r, Math.max(2, r * 0.05), '#fff8e7');
    }
  }
  ctx.restore();
}

function drawFlak(ctx, x, y, r, spin) {
  ctx.save();
  const puffs = [[0, 0, 1], [-0.62, 0.16, 0.72], [0.62, 0.16, 0.75], [-0.3, -0.34, 0.66], [0.34, -0.3, 0.7], [0, 0.3, 0.8]];
  for (const [dx, dy, s] of puffs) {
    ctx.fillStyle = '#4a5568';
    ctx.beginPath();
    ctx.ellipse(x + dx * r, y + dy * r * 0.8, r * s, r * s * 0.72, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const [dx, dy, s] of puffs.slice(3)) {
    ctx.fillStyle = '#5d6b82';
    ctx.beginPath();
    ctx.ellipse(x + dx * r, y + dy * r * 0.8 - r * 0.08, r * s * 0.8, r * s * 0.55, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  if (Math.sin(spin * 7) > 0.55 && r > 30) {
    ctx.fillStyle = '#ffe66d';
    ctx.beginPath();
    const bx = x, by = y + r * 0.55, s = r / 60;
    ctx.moveTo(bx + 6 * s, by);
    ctx.lineTo(bx - 8 * s, by + 26 * s);
    ctx.lineTo(bx + 1 * s, by + 26 * s);
    ctx.lineTo(bx - 6 * s, by + 48 * s);
    ctx.lineTo(bx + 12 * s, by + 20 * s);
    ctx.lineTo(bx + 3 * s, by + 20 * s);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function drawPickup(ctx, x, y, r, kind, spin) {
  const bob = Math.sin(spin * 2) * r * 0.12;
  ctx.save();
  ctx.translate(x, y + bob);
  ctx.shadowColor = 'rgba(255,255,255,0.8)';
  ctx.shadowBlur = 14;
  const colors = { repair: '#2a9d8f', upgrade: '#e76f51', shield: '#4361ee' };
  circle(ctx, 0, 0, r, colors[kind]);
  ctx.shadowBlur = 0;
  ctx.strokeStyle = '#fff8e7';
  ctx.lineWidth = Math.max(2, r * 0.09);
  ctx.beginPath(); ctx.arc(0, 0, r * 0.86, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = '#fff';
  if (kind === 'repair') {
    ctx.fillRect(-r * 0.16, -r * 0.52, r * 0.32, r * 1.04);
    ctx.fillRect(-r * 0.52, -r * 0.16, r * 1.04, r * 0.32);
  } else if (kind === 'upgrade') {
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.55); ctx.lineTo(r * 0.45, r * 0.1); ctx.lineTo(r * 0.16, r * 0.1);
    ctx.lineTo(r * 0.16, r * 0.55); ctx.lineTo(-r * 0.16, r * 0.55); ctx.lineTo(-r * 0.16, r * 0.1);
    ctx.lineTo(-r * 0.45, r * 0.1); ctx.closePath(); ctx.fill();
  } else {
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.55);
    ctx.quadraticCurveTo(r * 0.5, -r * 0.35, r * 0.42, r * 0.05);
    ctx.quadraticCurveTo(r * 0.35, r * 0.45, 0, r * 0.6);
    ctx.quadraticCurveTo(-r * 0.35, r * 0.45, -r * 0.42, r * 0.05);
    ctx.quadraticCurveTo(-r * 0.5, -r * 0.35, 0, -r * 0.55);
    ctx.fill();
  }
  ctx.restore();
}

// Enemy biplane, head-on: dark wings, red markings, spinning prop, HP pips.
function drawRaider(ctx, x, y, s, ace, hp, maxHp, t) {
  ctx.save();
  ctx.translate(x, y);
  const w = 15 * s; // half wingspan px
  const bodyC = ace ? '#6a040f' : '#370617';
  const wingC = ace ? '#9d0208' : '#5f0f40';
  // lower wing
  ctx.fillStyle = wingC;
  ctx.beginPath();
  ctx.moveTo(-w, 2.6 * s); ctx.lineTo(w, 2.6 * s); ctx.lineTo(w * 0.88, 4.6 * s); ctx.lineTo(-w * 0.88, 4.6 * s);
  ctx.closePath(); ctx.fill();
  // struts
  ctx.strokeStyle = '#2b2d42';
  ctx.lineWidth = Math.max(1, 0.5 * s);
  for (const d of [-1, 1]) {
    ctx.beginPath(); ctx.moveTo(d * w * 0.55, -2.8 * s); ctx.lineTo(d * w * 0.55, 3 * s); ctx.stroke();
  }
  // upper wing
  ctx.fillStyle = wingC;
  ctx.beginPath();
  ctx.moveTo(-w * 1.08, -4.6 * s); ctx.lineTo(w * 1.08, -4.6 * s); ctx.lineTo(w * 0.95, -2.4 * s); ctx.lineTo(-w * 0.95, -2.4 * s);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#e5383b';
  ctx.fillRect(-w * 1.08, -4.6 * s, w * 2.16, 0.8 * s);
  // fuselage + cockpit
  ctx.fillStyle = bodyC;
  ctx.beginPath();
  ctx.ellipse(0, 0.4 * s, 3.4 * s, 5.2 * s, 0, 0, Math.PI * 2);
  ctx.fill();
  circle(ctx, 0, -1.6 * s, 1.7 * s, '#f2c094');
  ctx.fillStyle = '#22223b';
  ctx.beginPath(); ctx.arc(0, -2 * s, 1.8 * s, Math.PI, Math.PI * 2); ctx.fill();
  // prop blur
  ctx.fillStyle = 'rgba(40,30,20,0.4)';
  ctx.beginPath();
  ctx.ellipse(0, 1.2 * s, 6.4 * s, 1.7 * s, Math.sin(t / 14) * 0.45, 0, Math.PI * 2);
  ctx.fill();
  circle(ctx, 0, 1.2 * s, 1.1 * s, '#e9c46a');
  // muzzle flashes
  if (Math.sin(t / 90 + x) > 0.6 && s > 2.2) {
    circle(ctx, -w * 0.55, 3.4 * s, 0.9 * s, '#ffe66d');
    circle(ctx, w * 0.55, 3.4 * s, 0.9 * s, '#ffe66d');
  }
  ctx.restore();
  // HP pips
  if (s > 1.6) {
    const pw = Math.max(5, 2.2 * s);
    for (let i = 0; i < maxHp; i++) {
      ctx.fillStyle = i < hp ? '#ff5964' : 'rgba(255,255,255,0.35)';
      ctx.fillRect(x - (maxHp * pw) / 2 + i * pw, y - 7.2 * s, pw - 2, 4);
    }
  }
}

function drawBoss(ctx, state, t) {
  const b = state.boss;
  const pr = project(state, b);
  const s = pr.scale;
  ctx.save();
  ctx.translate(pr.x, pr.y);
  // envelope
  const env = ctx.createLinearGradient(0, -15 * s, 0, 15 * s);
  env.addColorStop(0, '#8d6e63');
  env.addColorStop(0.5, '#b08968');
  env.addColorStop(1, '#6f4e37');
  ctx.fillStyle = env;
  ctx.beginPath();
  ctx.ellipse(0, 0, 30 * s, 13.5 * s, 0, 0, Math.PI * 2);
  ctx.fill();
  // stripes + insignia
  ctx.fillStyle = 'rgba(106,4,15,0.85)';
  for (const dx of [-19, 19]) {
    ctx.beginPath();
    ctx.ellipse(dx * s, 0, 3.2 * s, 12.4 * s, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  circle(ctx, 0, -2 * s, 5.4 * s, '#fdf0d5');
  text(ctx, '✠', 0, -2 * s, 8 * s, '#6a040f', 'center');
  // tail fins
  ctx.fillStyle = '#6a040f';
  for (const d of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(d * 27 * s, 0);
    ctx.lineTo(d * 36 * s, -11 * s);
    ctx.lineTo(d * 36 * s, 3 * s);
    ctx.closePath(); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(d * 27 * s, 2 * s);
    ctx.lineTo(d * 35 * s, 12 * s);
    ctx.lineTo(d * 35 * s, 1 * s);
    ctx.closePath(); ctx.fill();
  }
  // gondola + gun turrets
  ctx.fillStyle = '#3d405b';
  rr(ctx, -11 * s, 11.5 * s, 22 * s, 6.5 * s, 2.4 * s); ctx.fill();
  for (const dx of [-14, 0, 14]) {
    circle(ctx, dx * s, 12.6 * s, 2.6 * s, '#22223b');
    ctx.strokeStyle = '#22223b';
    ctx.lineWidth = Math.max(1.5, 0.8 * s);
    ctx.beginPath();
    ctx.moveTo(dx * s, 13.4 * s);
    ctx.lineTo(dx * s * 1.25, 17.5 * s);
    ctx.stroke();
  }
  // engine pods with props
  for (const d of [-1, 1]) {
    ctx.fillStyle = '#5e503f';
    ctx.beginPath();
    ctx.ellipse(d * 17 * s, 10.5 * s, 5.5 * s, 3 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(40,30,20,0.4)';
    ctx.beginPath();
    ctx.ellipse(d * 22.5 * s, 10.5 * s, 1.6 * s, 5.2 * s, Math.sin(t / 16 + d) * 0.4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawPlane(ctx, state, t) {
  const p = state.plane;
  const bobY = Math.sin(t / 340) * 5;
  const cx = FIELD.w / 2 + p.vx * 0.7;
  const cy = 500 - p.vy * 0.6 + bobY;
  const blink = state.invuln > 0 && Math.floor(t / 110) % 2 === 0;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(p.bank);
  if (blink) ctx.globalAlpha = 0.45;
  if (state.shield > 0) {
    ctx.strokeStyle = 'rgba(100, 160, 255, 0.75)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(0, -6, 240, 96, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.fillStyle = '#b91c1c';
  ctx.beginPath();
  ctx.moveTo(-8, 34); ctx.lineTo(0, -34); ctx.lineTo(10, 34); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#fdf0d5';
  ctx.beginPath();
  ctx.moveTo(-72, 52); ctx.lineTo(72, 52); ctx.lineTo(58, 68); ctx.lineTo(-58, 68); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#d62828';
  ctx.fillRect(-72, 52, 144, 6);
  ctx.fillStyle = '#e9d8a6';
  ctx.beginPath();
  ctx.moveTo(-196, 34); ctx.lineTo(196, 34); ctx.lineTo(178, 58); ctx.lineTo(-178, 58); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#d62828';
  ctx.fillRect(-196, 34, 392, 7);
  for (const d of [-1, 1]) {
    circle(ctx, d * 148, 47, 11, '#2a6f97');
    circle(ctx, d * 148, 47, 6.5, '#fdf0d5');
    circle(ctx, d * 148, 47, 3, '#d62828');
  }
  const body = ctx.createLinearGradient(-34, 0, 34, 0);
  body.addColorStop(0, '#a4161a');
  body.addColorStop(0.5, '#e5383b');
  body.addColorStop(1, '#a4161a');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(-30, 58);
  ctx.quadraticCurveTo(-36, -30, -16, -66);
  ctx.quadraticCurveTo(0, -78, 16, -66);
  ctx.quadraticCurveTo(36, -30, 30, 58);
  ctx.quadraticCurveTo(0, 72, -30, 58);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#fdf0d5';
  ctx.fillRect(-31, 30, 62, 10);
  ctx.fillStyle = '#5e503f';
  ctx.beginPath();
  ctx.ellipse(0, -34, 19, 24, 0, 0, Math.PI * 2);
  ctx.fill();
  circle(ctx, 0, -44, 13, '#f2c094');
  ctx.fillStyle = '#7f4f24';
  ctx.beginPath();
  ctx.arc(0, -47, 13.5, Math.PI * 1.02, Math.PI * 1.98);
  ctx.fill();
  ctx.fillRect(-13.5, -49, 27, 5);
  ctx.strokeStyle = '#ffd166';
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(4, -34);
  ctx.quadraticCurveTo(26 + Math.sin(t / 90) * 6, -18, 20 + Math.sin(t / 70 + 1) * 9, 6);
  ctx.stroke();
  ctx.strokeStyle = '#7f4f24';
  ctx.lineWidth = 5;
  for (const d of [-1, 1]) {
    ctx.beginPath(); ctx.moveTo(d * 26, -6); ctx.lineTo(d * 62, -64); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(d * 26, 22); ctx.lineTo(d * 96, -60); ctx.stroke();
  }
  ctx.fillStyle = '#fdf0d5';
  ctx.beginPath();
  ctx.moveTo(-218, -84); ctx.lineTo(218, -84); ctx.lineTo(200, -58); ctx.lineTo(-200, -58); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#d62828';
  ctx.fillRect(-218, -84, 436, 8);
  for (const d of [-1, 1]) {
    circle(ctx, d * 168, -71, 10, '#2a6f97');
    circle(ctx, d * 168, -71, 6, '#fdf0d5');
    circle(ctx, d * 168, -71, 2.8, '#d62828');
  }
  ctx.save();
  ctx.translate(0, -74);
  ctx.fillStyle = 'rgba(70, 50, 30, 0.35)';
  ctx.beginPath();
  ctx.ellipse(0, 0, 58, 15, Math.sin(t / 16) * 0.5, 0, Math.PI * 2);
  ctx.fill();
  circle(ctx, 0, 0, 8, '#5e503f');
  ctx.restore();
  ctx.restore();
}

function drawDial(ctx, x, y, r, label, frac, valueText) {
  ctx.save();
  circle(ctx, x, y, r, 'rgba(24,42,58,0.82)');
  ctx.strokeStyle = PALETTE.hudLine;
  ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.stroke();
  for (let i = 0; i <= 10; i++) {
    const a = Math.PI * 0.75 + i * Math.PI * 1.5 / 10;
    ctx.strokeStyle = 'rgba(255,248,231,0.8)';
    ctx.lineWidth = i % 5 === 0 ? 3 : 1.5;
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(a) * (r - 9), y + Math.sin(a) * (r - 9));
    ctx.lineTo(x + Math.cos(a) * (r - 3), y + Math.sin(a) * (r - 3));
    ctx.stroke();
  }
  const na = Math.PI * 0.75 + Math.max(0, Math.min(1, frac)) * Math.PI * 1.5;
  ctx.strokeStyle = '#ffd166';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + Math.cos(na) * (r - 14), y + Math.sin(na) * (r - 14));
  ctx.stroke();
  circle(ctx, x, y, 5, '#ffd166');
  text(ctx, label, x, y + r - 16, 11, 'rgba(255,248,231,0.9)', 'center');
  text(ctx, valueText, x, y + 16, 14, '#fff', 'center');
  ctx.restore();
}

function drawRadar(ctx, state) {
  const cx = FIELD.w - 92, cy = 470, r = 62;
  ctx.save();
  circle(ctx, cx, cy, r, 'rgba(10, 34, 28, 0.82)');
  ctx.strokeStyle = 'rgba(120, 255, 190, 0.7)';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
  for (const f of [0.38, 0.7]) {
    ctx.strokeStyle = 'rgba(120, 255, 190, 0.3)';
    ctx.beginPath(); ctx.arc(cx, cy, r * f, 0, Math.PI * 2); ctx.stroke();
  }
  const sweep = (state.time * 1.6) % (Math.PI * 2);
  ctx.strokeStyle = 'rgba(120, 255, 190, 0.85)';
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(cx + Math.cos(sweep) * r, cy + Math.sin(sweep) * r);
  ctx.stroke();
  // blips: x -> horizontal, z -> up
  const blip = (e, color, size) => {
    const bx = cx + ((e.x - state.plane.x) / 95) * r;
    const by = cy + r * 0.82 - (e.z / 145) * r * 1.64;
    if (Math.hypot(bx - cx, by - cy) < r - 3) circle(ctx, bx, by, size, color);
  };
  for (const e of state.entities) {
    if (e.resolved) continue;
    if (e.kind === 'raider' || e.kind === 'ace') blip(e, '#ff5964', e.kind === 'ace' ? 4 : 3);
    else if (e.kind === 'ring') blip(e, '#ffd166', 2.5);
    else if (e.kind !== 'flak') blip(e, '#7bf1a8', 2.5);
  }
  if (state.boss) blip(state.boss, '#ff0a54', 6);
  // own ship marker
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.moveTo(cx, cy + r * 0.82 - 7);
  ctx.lineTo(cx - 5, cy + r * 0.82 + 5);
  ctx.lineTo(cx + 5, cy + r * 0.82 + 5);
  ctx.closePath(); ctx.fill();
  text(ctx, 'RADAR', cx, cy - r + 13, 10, 'rgba(120,255,190,0.9)', 'center');
  ctx.restore();
}

function drawHud(ctx, state, ui) {
  ctx.fillStyle = PALETTE.hudBg;
  rr(ctx, 18, 14, FIELD.w - 36, 58, 14); ctx.fill();
  ctx.strokeStyle = PALETTE.hudLine;
  ctx.lineWidth = 2;
  rr(ctx, 18, 14, FIELD.w - 36, 58, 14); ctx.stroke();

  const items = [
    ['ALTITUDE', `${altitude(state)} m`],
    ['SPEED', `${airspeed(state)} km/h`],
    ['HEADING', `${String(Math.round(state.heading)).padStart(3, '0')}°`],
    ['KILLS', String(state.kills)],
    ['SCORE', String(state.score)],
  ];
  items.forEach(([label, value], i) => {
    const x = 120 + i * 205;
    text(ctx, label, x, 32, 12, 'rgba(255,209,102,0.95)', 'center');
    text(ctx, value, x, 55, 22, '#fff', 'center');
  });
  if (state.combo > 1) {
    text(ctx, `COMBO ×${state.combo}`, 1145, 44, 22, '#ffd166', 'center');
  } else {
    text(ctx, 'COMBO ×1', 1145, 44, 16, 'rgba(255,255,255,0.45)', 'center');
  }

  // objective bar
  const cx = FIELD.w / 2;
  ctx.fillStyle = 'rgba(24,42,58,0.6)';
  rr(ctx, cx - 300, 80, 600, 30, 10); ctx.fill();
  text(ctx, objectiveText(state), cx, 96, 14, '#ffe9b8', 'center');

  // hull / shield / guns panel, top-left under bar
  ctx.fillStyle = 'rgba(24,42,58,0.66)';
  rr(ctx, 18, 80, 252, 86, 12); ctx.fill();
  text(ctx, 'HULL', 34, 98, 12, 'rgba(255,209,102,0.95)');
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  rr(ctx, 88, 90, 166, 15, 7); ctx.fill();
  ctx.fillStyle = state.hull > 45 ? '#80ed99' : state.hull > 22 ? '#ffd166' : '#ff5964';
  rr(ctx, 88, 90, 166 * Math.max(0, state.hull) / MAX_HULL, 15, 7); ctx.fill();
  text(ctx, 'SHIELD', 34, 124, 12, 'rgba(255,209,102,0.95)');
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  rr(ctx, 88, 116, 166, 15, 7); ctx.fill();
  ctx.fillStyle = '#64a0ff';
  rr(ctx, 88, 116, 166 * state.shield / 40, 15, 7); ctx.fill();
  text(ctx, 'GUNS', 34, 150, 12, 'rgba(255,209,102,0.95)');
  for (let i = 0; i < 3; i++) {
    text(ctx, i < state.weapon ? '▰' : '▱', 104 + i * 34, 150, 18,
      i < state.weapon ? '#ffd166' : 'rgba(255,255,255,0.35)', 'center');
  }
  text(ctx, `LV ${state.weapon}`, 226, 150, 13, '#fff', 'center');

  // boss HP bar
  if (state.boss) {
    const w = 560, x = cx - w / 2, y = 122;
    ctx.fillStyle = 'rgba(24,42,58,0.7)';
    rr(ctx, x - 8, y - 8, w + 16, 44, 12); ctx.fill();
    text(ctx, '☠ DREADNOUGHT', cx, y + 4, 13, '#ff8fa3', 'center');
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    rr(ctx, x, y + 16, w, 13, 6); ctx.fill();
    ctx.fillStyle = '#e5383b';
    rr(ctx, x, y + 16, w * Math.max(0, state.boss.hp) / state.boss.maxHp, 13, 6); ctx.fill();
  }

  // wave banner
  if (state.bannerTimer > 0 && state.phase === 'flying') {
    ctx.globalAlpha = Math.min(1, state.bannerTimer);
    text(ctx, state.banner, cx, 210, 44, '#fff3c4', 'center');
    ctx.globalAlpha = 1;
  }

  drawDial(ctx, 92, 624, 62, 'ALT m', altitude(state) / 2200, String(altitude(state)));
  drawDial(ctx, FIELD.w - 92, 624, 62, 'km/h', airspeed(state) / 340, String(airspeed(state)));
  drawRadar(ctx, state);

  for (const f of ui.floaters) {
    ctx.globalAlpha = Math.max(0, 1 - f.age / 1150);
    text(ctx, f.text, f.x, f.y - f.age / 20, f.big ? 34 : 24, f.color, 'center');
    ctx.globalAlpha = 1;
  }

  text(ctx, ui.hint, FIELD.w / 2, 700, 14, 'rgba(255,248,231,0.92)', 'center', 'normal');
}

function panel(ctx, w, h) {
  ctx.fillStyle = 'rgba(24,42,58,0.42)';
  ctx.fillRect(0, 0, FIELD.w, FIELD.h);
  const x = (FIELD.w - w) / 2, y = (FIELD.h - h) / 2;
  ctx.fillStyle = PALETTE.parchment;
  rr(ctx, x, y, w, h, 22); ctx.fill();
  ctx.strokeStyle = PALETTE.gold;
  ctx.lineWidth = 5;
  rr(ctx, x, y, w, h, 22); ctx.stroke();
  return { x, y };
}

function drawTitle(ctx, state, t) {
  const { y } = panel(ctx, 820, 440);
  text(ctx, '✈ SKYWARD SQUADRON ✈', 640, y + 70, 50, PALETTE.ink, 'center');
  text(ctx, 'Three waves of raiders. One dreadnought. Dawn is counting on you.', 640, y + 118, 20, '#7f6a55', 'center', 'normal');
  drawRaider(ctx, 470, y + 208, 4.2, false, 2, 2, t);
  drawRing(ctx, 640, y + 208, 48, t / 300);
  drawRaider(ctx, 810, y + 208, 4.2, true, 5, 5, t);
  text(ctx, 'Steer with arrow keys / WASD or mouse · hold SPACE or click to fire', 640, y + 300, 17, PALETTE.ink, 'center', 'normal');
  text(ctx, 'Chain kills for combo ×8 · grab repairs, gun upgrades and shields', 640, y + 328, 17, PALETTE.ink, 'center', 'normal');
  ctx.fillStyle = PALETTE.gold;
  rr(ctx, 640 - 140, y + 356, 280, 54, 14); ctx.fill();
  text(ctx, '▶  SCRAMBLE', 640, y + 384, 22, '#5e503f', 'center');
}

function drawEndPanel(ctx, state, t) {
  const won = state.phase === 'victory';
  const { y } = panel(ctx, 660, 460);
  text(ctx, won ? '★ DAWN IS OURS ★' : 'SQUADRON LOST', 640, y + 64, 40,
    won ? PALETTE.goldDark : '#c1121f', 'center');
  text(ctx, state.message, 640, y + 106, 18, PALETTE.ink, 'center', 'normal');
  drawRing(ctx, 640, y + 176, 42, t / 300);
  const rows = [
    ['Raiders downed', state.kills],
    ['Rings threaded', state.rings],
    ['Wave reached', `${state.wave + 1} / 3`],
    ['Hull remaining', `${Math.max(0, Math.round(state.hull))}%`],
    ['Final score', state.score],
  ];
  rows.forEach(([label, value], i) => {
    text(ctx, label, 640 - 160, y + 248 + i * 27, 16, '#5e503f', 'left', 'normal');
    text(ctx, String(value), 640 + 160, y + 248 + i * 27, 16, PALETTE.ink, 'right');
  });
  ctx.fillStyle = PALETTE.gold;
  rr(ctx, 640 - 140, y + 396, 280, 42, 12); ctx.fill();
  text(ctx, won ? '▶  FLY AGAIN' : '↻  TRY AGAIN', 640, y + 418, 18, '#5e503f', 'center');
}

export function draw(state, ui, t) {
  const ctx = ui.ctx;
  drawSky(ctx, state);
  drawSea(ctx, state);

  if (state.boss) drawBoss(ctx, state, t);

  const sorted = state.entities.slice().sort((a, b) => b.z - a.z);
  let lockTarget = null;
  for (const e of sorted) {
    if (e.z < 12) continue;
    const pr = project(state, e);
    if (pr.x < -340 || pr.x > FIELD.w + 340 || pr.y < -340 || pr.y > FIELD.h + 340) continue;
    if (e.kind === 'raider' || e.kind === 'ace') {
      drawRaider(ctx, pr.x, pr.y, pr.scale, e.kind === 'ace', e.hp, e.maxHp, t);
      if (!lockTarget || e.z < lockTarget.e.z) lockTarget = { e, pr };
    } else if (e.kind === 'flak') {
      drawFlak(ctx, pr.x, pr.y, e.r * pr.scale, e.spin);
    } else if (e.kind === 'ring') {
      drawRing(ctx, pr.x, pr.y, 17 * pr.scale * 0.78, e.spin);
    } else {
      drawPickup(ctx, pr.x, pr.y, 8.5 * pr.scale, e.kind, e.spin);
    }
  }

  // target lock reticle on the nearest raider
  if (lockTarget && state.phase === 'flying') {
    const { pr } = lockTarget;
    const r = Math.max(26, 17 * pr.scale);
    ctx.strokeStyle = '#ff5964';
    ctx.lineWidth = 3;
    for (const [dx, dy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      ctx.beginPath();
      ctx.moveTo(pr.x + dx * r, pr.y + dy * r - dy * r * 0.45);
      ctx.lineTo(pr.x + dx * r, pr.y + dy * r);
      ctx.lineTo(pr.x + dx * r - dx * r * 0.45, pr.y + dy * r);
      ctx.stroke();
    }
    text(ctx, 'LOCK', pr.x, pr.y - r - 14, 12, '#ff5964', 'center');
  }

  // tracers
  for (const b of state.bullets) {
    const pr = project(state, b);
    ctx.strokeStyle = 'rgba(255, 230, 109, 0.95)';
    ctx.lineWidth = Math.max(2, pr.scale * 0.55);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(pr.x, pr.y);
    const tail = project(state, { x: b.x - b.vx * 0.05, y: b.y, z: Math.max(6, b.z - 7) });
    ctx.lineTo(tail.x, tail.y);
    ctx.stroke();
  }

  // explosion particles
  for (const pt of state.particles) {
    const pr = project(state, pt);
    ctx.globalAlpha = Math.max(0, 1 - pt.age / pt.life);
    circle(ctx, pr.x, pr.y, Math.max(1.5, pt.r * pr.scale * 0.8), pt.color);
    ctx.globalAlpha = 1;
  }

  drawPlane(ctx, state, t);
  drawHud(ctx, state, ui);
  if (state.phase === 'title') drawTitle(ctx, state, t);
  if (state.phase === 'victory' || state.phase === 'defeat') drawEndPanel(ctx, state, t);
}
