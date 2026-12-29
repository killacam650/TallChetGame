// A believable human: roughly right, never exact. Used to compare difficulty.
import { CONFIG } from "../public/config.js";
import { STEP, createRun, passing, step } from "../public/sim.js";
import { buildLevel, duckNeeded, random } from "../public/level.js";

const { chet, duck } = CONFIG;
function survives(level, plan, rnd) {
  const wobble = () => rnd() + rnd() + rnd() - 1.5; // mostly small, sometimes not
  const run = createRun({ level, plan });
  const plans = run.obstacles.map(() => ({ early: 0.1 + 0.2 * wobble(), deep: 0.07 + 0.17 * wobble(), late: 0.05 + 0.12 * wobble() }));
  while (run.status === "play") {
    let hold = false;
    for (const [i, o] of run.obstacles.entries()) {
      if (o.done) continue;
      const p = plans[i], untilIn = (o.x - run.dist - chet.headFront) / level.speed;
      if (untilIn > 1.5) break;
      const need = Math.min(1, duckNeeded(o.lowest, run.lumps) + p.deep);
      const untilOut = untilIn + passing(o, level.speed) + p.late;
      if (untilIn > 0 ? untilIn <= Math.max(0, need - run.duck) * duck.downTime + p.early
        : untilOut > 0 && run.duck - (untilOut + STEP * 2) / duck.upTime < need) { hold = true; break; }
    }
    step(run, { duck: hold });
    run.events.length = 0;
  }
  return run.status === "clear";
}
/** Share of attempts lost, 0 to 1. */
export function lossRate(level, tries) {
  const rnd = random(4242);
  let lost = 0;
  for (let i = 0; i < tries; i++) if (!survives(level, buildLevel(level, 31 + (i % 40) * 7717), rnd)) lost++;
  return lost / tries;
}
