// Pure simulation for Skyward Squadron: steering, gunfire, raiders and aces,
// flak, pickups, combo scoring, waves and the dreadnought boss. Rendering
// reads state; events feed floaters and sounds.

import { BOUNDS, SPAWN_Z, PASS_Z, WAVES, BOSS_HP, MAX_HULL } from './config.js';

export function newGame(rng) {
  return {
    rng,
    phase: 'title',        // title | flying | victory | defeat
    time: 0,
    distance: 0,
    plane: { x: 0, y: 8, vx: 0, vy: 0, bank: 0 },
    entities: [],          // raider | ace | flak | ring | repair | upgrade | shield
    bullets: [],           // {x, y, z, vx, vy}
    particles: [],         // {x, y, z, vx, vy, vz, age, life, color, r}
    spawnTimer: 0.5,
    fireTimer: 0,
    speed: 17,
    score: 0,
    combo: 1,
    comboTimer: 0,
    kills: 0,
    rings: 0,
    hull: MAX_HULL,
    shield: 0,
    weapon: 1,             // 1 single, 2 twin, 3 triple spread
    wave: 0,
    waveKills: 0,
    waveSpawned: 0,
    boss: null,            // {x, y, z, hp, maxHp, phase}
    heading: 90,
    invuln: 0,
    events: [],
    message: '',
    banner: '',
    bannerTimer: 0,
  };
}

export function startFlight(state) {
  const rng = state.rng;
  Object.assign(state, newGame(rng));
  state.phase = 'flying';
  startWave(state, 0);
}

function startWave(state, index) {
  state.wave = index;
  state.waveKills = 0;
  state.waveSpawned = 0;
  state.banner = WAVES[index].name;
  state.bannerTimer = 2.6;
  state.events.push({ type: 'wave', wave: index });
  if (index === 2) {
    state.boss = { x: 0, y: 16, z: 96, hp: BOSS_HP, maxHp: BOSS_HP, phase: 0 };
  }
}

function rand(state, lo, hi) { return lo + state.rng() * (hi - lo); }

function spawnRaider(state) {
  const wave = WAVES[state.wave];
  state.waveSpawned += 1;
  const ace = wave.aceEvery > 0 && state.waveSpawned % wave.aceEvery === 0;
  state.entities.push({
    kind: ace ? 'ace' : 'raider',
    x: rand(state, -BOUNDS.x + 8, BOUNDS.x - 8),
    y: rand(state, BOUNDS.yMin + 8, BOUNDS.yMax - 6),
    z: SPAWN_Z,
    hp: ace ? 5 : 2,
    maxHp: ace ? 5 : 2,
    weave: rand(state, 0, Math.PI * 2),
    resolved: false,
    spin: state.rng() * Math.PI * 2,
  });
}

function spawnAmbient(state) {
  const roll = state.rng();
  const kind = roll < 0.42 ? 'flak' : roll < 0.68 ? 'ring' : roll < 0.8 ? 'repair' : roll < 0.92 ? 'upgrade' : 'shield';
  state.entities.push({
    kind,
    x: rand(state, -BOUNDS.x + 10, BOUNDS.x - 10),
    y: rand(state, BOUNDS.yMin + 8, BOUNDS.yMax - 6),
    z: SPAWN_Z,
    r: kind === 'flak' ? rand(state, 12, 17) : 12,
    resolved: false,
    spin: state.rng() * Math.PI * 2,
  });
}

function explode(state, x, y, z, big = false) {
  const n = big ? 42 : 20;
  for (let i = 0; i < n; i++) {
    const a = state.rng() * Math.PI * 2;
    const sp = rand(state, 4, big ? 26 : 16);
    state.particles.push({
      x, y, z,
      vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, vz: rand(state, -6, 2),
      age: 0, life: rand(state, 0.5, 1.1),
      color: ['#ffd166', '#f4845f', '#e5383b', '#fff3c4'][Math.floor(state.rng() * 4)],
      r: rand(state, 1.2, big ? 3.2 : 2.2),
    });
  }
}

function damage(state, amount, cause) {
  if (state.invuln > 0 || state.phase !== 'flying') return;
  if (state.shield > 0) {
    state.shield = Math.max(0, state.shield - amount);
    state.events.push({ type: 'shieldHit' });
  } else {
    state.hull -= amount;
    state.events.push({ type: 'hit', hull: state.hull, cause });
  }
  state.combo = 1;
  state.comboTimer = 0;
  state.invuln = 0.9;
  if (state.hull <= 0) {
    state.hull = 0;
    state.phase = 'defeat';
    state.message = 'The squadron flies on without you.';
    explode(state, state.plane.x, state.plane.y, 10, true);
    state.events.push({ type: 'end', won: false });
  }
}

function addScore(state, base) {
  const pts = base * state.combo;
  state.score += pts;
  state.combo = Math.min(8, state.combo + 1);
  state.comboTimer = 4;
  return pts;
}

// steer {x,y} in -1..1, firing boolean
export function step(state, dt, steer, firing) {
  if (state.phase !== 'flying') return;
  state.time += dt;
  state.speed = Math.min(29, 17 + state.time * 0.1 + state.wave * 1.5);
  state.distance += state.speed * dt;
  state.invuln = Math.max(0, state.invuln - dt);
  state.bannerTimer = Math.max(0, state.bannerTimer - dt);
  if (state.comboTimer > 0) {
    state.comboTimer -= dt;
    if (state.comboTimer <= 0) state.combo = 1;
  }

  const p = state.plane;
  const ACCEL = 135, DAMP = 3.2;
  p.vx += steer.x * ACCEL * dt;
  p.vy += steer.y * ACCEL * dt;
  p.vx -= p.vx * DAMP * dt;
  p.vy -= p.vy * DAMP * dt;
  p.x = Math.max(-BOUNDS.x, Math.min(BOUNDS.x, p.x + p.vx * dt));
  p.y = Math.max(BOUNDS.yMin, Math.min(BOUNDS.yMax, p.y + p.vy * dt));
  p.bank += ((Math.max(-0.42, Math.min(0.42, -p.vx * 0.010))) - p.bank) * Math.min(1, dt * 6);
  state.heading = (state.heading + p.vx * dt * 0.55 + 360) % 360;

  // Gunfire
  state.fireTimer -= dt;
  if (firing && state.fireTimer <= 0) {
    state.fireTimer = 0.14;
    const spreads = state.weapon === 1 ? [0] : state.weapon === 2 ? [-3.2, 3.2] : [-6, 0, 6];
    for (const off of spreads) {
      state.bullets.push({
        x: p.x + off * 0.4, y: p.y + 1, z: 9,
        vx: off * 1.6, vy: 0,
      });
    }
    state.events.push({ type: 'shoot' });
  }

  // Spawning
  const wave = WAVES[state.wave];
  state.spawnTimer -= dt;
  if (state.spawnTimer <= 0) {
    if (state.waveSpawned < wave.raiders) spawnRaider(state);
    else if (state.rng() < 0.75) spawnAmbient(state);
    if (state.rng() < 0.4) spawnAmbient(state);
    state.spawnTimer = rand(state, 0.85, 1.45);
  }

  // Boss movement: strafes slowly, holds range
  if (state.boss) {
    const b = state.boss;
    b.phase += dt;
    b.x = Math.sin(b.phase * 0.35) * 30;
    b.y = 16 + Math.sin(b.phase * 0.6) * 7;
    b.z = 96 + Math.sin(b.phase * 0.22) * 10;
  }

  // Bullets
  for (const b of state.bullets) {
    b.z += 95 * dt;
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    if (b.dead) continue;
    for (const e of state.entities) {
      if ((e.kind === 'raider' || e.kind === 'ace') && !e.resolved
          && Math.abs(b.z - e.z) < 5
          && Math.hypot(b.x - e.x, b.y - e.y) < 9) {
        b.dead = true;
        e.hp -= 1;
        explode(state, e.x, e.y, e.z);
        if (e.hp <= 0) {
          e.resolved = true;
          e.dead = true;
          state.kills += 1;
          state.waveKills += 1;
          const pts = addScore(state, e.kind === 'ace' ? 300 : 150);
          state.events.push({ type: 'kill', points: pts, ace: e.kind === 'ace' });
          explode(state, e.x, e.y, e.z, true);
        } else {
          state.events.push({ type: 'spark' });
        }
        break;
      }
    }
    if (!b.dead && state.boss && Math.abs(b.z - state.boss.z) < 7
        && Math.hypot(b.x - state.boss.x, b.y - state.boss.y) < 21) {
      b.dead = true;
      state.boss.hp -= 1;
      explode(state, b.x, b.y, state.boss.z);
      state.events.push({ type: 'bossHit', hp: state.boss.hp });
      if (state.boss.hp <= 0) {
        explode(state, state.boss.x, state.boss.y, state.boss.z, true);
        const pts = addScore(state, 2000);
        state.events.push({ type: 'bossDown', points: pts });
        state.boss = null;
        state.phase = 'victory';
        state.message = 'The dreadnought falls — the dawn is ours!';
        state.events.push({ type: 'end', won: true });
      }
    }
  }
  state.bullets = state.bullets.filter((b) => !b.dead && b.z < SPAWN_Z + 20);

  // Entities approach; raiders weave and home slightly
  for (const e of state.entities) {
    e.z -= state.speed * dt;
    e.spin += dt * 1.6;
    if (e.kind === 'raider' || e.kind === 'ace') {
      e.weave += dt * (e.kind === 'ace' ? 3.2 : 2.1);
      e.x += Math.sin(e.weave) * (e.kind === 'ace' ? 14 : 8) * dt;
      if (e.z < 70) {
        e.x += Math.max(-1, Math.min(1, (p.x - e.x) / 30)) * 7 * dt;
        e.y += Math.max(-1, Math.min(1, (p.y - e.y) / 24)) * 5 * dt;
      }
    }
    if (!e.resolved && e.z <= PASS_Z) {
      e.resolved = true;
      const dist = Math.hypot(p.x - e.x, p.y - e.y);
      if (e.kind === 'raider' || e.kind === 'ace') {
        if (dist < 13) {
          e.dead = true;
          explode(state, e.x, e.y, 9, true);
          damage(state, e.kind === 'ace' ? 26 : 18, 'collision');
        }
      } else if (e.kind === 'flak') {
        if (dist <= e.r) {
          explode(state, e.x, e.y, 9);
          damage(state, 14, 'flak');
        }
      } else if (e.kind === 'ring') {
        if (dist <= 17) {
          state.rings += 1;
          const pts = addScore(state, 100);
          state.events.push({ type: 'ring', points: pts });
        }
      } else if (dist <= 13) {
        if (e.kind === 'repair') {
          state.hull = Math.min(MAX_HULL, state.hull + 30);
          state.events.push({ type: 'pickup', label: 'HULL +30' });
        } else if (e.kind === 'upgrade') {
          state.weapon = Math.min(3, state.weapon + 1);
          state.events.push({ type: 'pickup', label: `GUNS LV ${state.weapon}` });
        } else if (e.kind === 'shield') {
          state.shield = 40;
          state.events.push({ type: 'pickup', label: 'SHIELD UP' });
        }
      }
    }
  }
  state.entities = state.entities.filter((e) => !e.dead && e.z > 2.5);

  for (const pt of state.particles) {
    pt.age += dt;
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    pt.z += (pt.vz - state.speed * 0.55) * dt;
  }
  state.particles = state.particles.filter((pt) => pt.age < pt.life && pt.z > 2);

  // Wave progression (boss wave ends by boss kill)
  if (state.phase === 'flying' && state.wave < 2
      && state.waveSpawned >= wave.raiders
      && !state.entities.some((e) => (e.kind === 'raider' || e.kind === 'ace') && !e.resolved)) {
    startWave(state, state.wave + 1);
  }
}

export function altitude(state) {
  return Math.round(420 + (state.plane.y - BOUNDS.yMin) * 22);
}

export function airspeed(state) {
  return Math.round(state.speed * 11.5);
}

export function objectiveText(state) {
  if (state.wave === 2) {
    return state.boss ? 'OBJECTIVE · BRING DOWN THE DREADNOUGHT' : 'OBJECTIVE COMPLETE';
  }
  const wave = WAVES[state.wave];
  return `OBJECTIVE · DOWN ${wave.raiders} RAIDERS (${Math.min(state.waveKills, wave.raiders)}/${wave.raiders})`;
}

// Autopilot: line up on the nearest raider (or the boss), keep firing,
// sidestep flak. Used by screenshot staging.
export function autopilot(state) {
  const p = state.plane;
  let target = null;
  for (const e of state.entities) {
    if ((e.kind === 'raider' || e.kind === 'ace') && !e.resolved && e.z > PASS_Z) {
      if (!target || e.z < target.z) target = e;
    }
  }
  if (!target && state.boss) target = state.boss;
  let sx = 0, sy = 0;
  if (target) {
    sx = Math.max(-1, Math.min(1, (target.x - p.x) / 13));
    sy = Math.max(-1, Math.min(1, (target.y - p.y) / 10));
  }
  for (const e of state.entities) {
    if (e.kind === 'flak' && !e.resolved && e.z > PASS_Z && e.z < 40) {
      const dx = p.x - e.x, dy = p.y - e.y;
      if (Math.hypot(dx, dy) < e.r + 11) {
        sx += dx >= 0 ? 0.9 : -0.9;
        sy += dy >= 0 ? 0.6 : -0.6;
      }
    }
  }
  return {
    steer: { x: Math.max(-1, Math.min(1, sx)), y: Math.max(-1, Math.min(1, sy)) },
    firing: true,
  };
}
