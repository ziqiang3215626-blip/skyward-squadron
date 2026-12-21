// Screenshot staging: the autopilot fights the real mission, so every shot
// is a genuine game state. Title over the opening wave, mid-battle with
// raiders locked and tracers flying, the dreadnought victory, and a defeat.

import { startFlight, step, autopilot } from './world.js';

function fly(state, seconds, controlFn) {
  const dt = 1 / 30;
  let t = 0;
  while (state.phase === 'flying' && t < seconds) {
    const c = controlFn(state);
    step(state, dt, c.steer, c.firing);
    t += dt;
  }
  state.events = [];
}

export function stageShot(state, ui, shot) {
  if (shot === 'start') {
    startFlight(state);
    fly(state, 2.4, autopilot);
    state.phase = 'title';
    state.bannerTimer = 0;
    ui.hint = 'Click SCRAMBLE to defend the dawn';
    return;
  }
  if (shot === 'play') {
    startFlight(state);
    // Fight into wave 2, then freeze with raiders in view, tracers in the
    // air and the combo running.
    let guard = 0;
    while (state.phase === 'flying' && guard++ < 200) {
      fly(state, 0.2, autopilot);
      const raiders = state.entities.filter(
        (e) => (e.kind === 'raider' || e.kind === 'ace') && e.z > 26 && e.z < 110).length;
      const foregroundClear = state.entities.every((e) => e.z > 44);
      if (state.wave >= 1 && raiders >= 2 && state.bullets.length >= 3
          && state.combo >= 3 && state.bannerTimer <= 0
          && foregroundClear && Math.abs(state.plane.bank) < 0.28) break;
    }
    ui.hint = 'Steer with arrows / WASD or mouse · hold SPACE to fire';
    return;
  }
  if (shot === 'end') {
    for (let attempt = 0; attempt < 8; attempt++) {
      startFlight(state);
      fly(state, 300, autopilot);
      if (state.phase === 'victory') break;
    }
    ui.hint = 'The dreadnought falls — fly again any time';
    return;
  }
  if (shot === 'lose') {
    // Ram every raider and flak cloud without firing until the hull gives.
    startFlight(state);
    fly(state, 300, (s) => {
      let target = null;
      for (const e of s.entities) {
        if (!e.resolved && e.z > 7 && e.kind !== 'ring'
            && e.kind !== 'repair' && e.kind !== 'upgrade' && e.kind !== 'shield') {
          if (!target || e.z < target.z) target = e;
        }
      }
      if (!target) return { steer: { x: 0, y: 0 }, firing: false };
      return {
        steer: {
          x: Math.max(-1, Math.min(1, (target.x - s.plane.x) / 9)),
          y: Math.max(-1, Math.min(1, (target.y - s.plane.y) / 7)),
        },
        firing: false,
      };
    });
    ui.hint = 'The squadron flies on — try again';
    return;
  }
}
