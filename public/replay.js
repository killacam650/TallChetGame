// Replays a finished run from its seed and button presses. The server uses
// this to work out the real height instead of trusting the number it is sent.
import { CONFIG } from "./config.js";
import { afterSpurt, createRun, step } from "./sim.js";
import { buildLevel } from "./level.js";

export const MAX_PRESSES = 2000;

/**
 * levels: one entry per level reached, in order: { seed, inputs }.
 * inputs: step numbers at which the duck button changed, starting released.
 * Retried attempts are left out, because a retry goes back to the height he
 * arrived with. Returns null if a level before the last wasn't cleared.
 */
export function replay({ levels }) {
  let height, run;
  for (const [n, { seed, inputs }] of levels.entries()) {
    if (run && run.status !== "clear") return null;
    if (run) height = afterSpurt(run.height);
    const level = CONFIG.levels[n];
    run = createRun({ level, plan: buildLevel(level, seed), height });
    let duck = false, next = 0;
    for (let i = 0; run.status === "play"; i++) {
      if (inputs[next] === i) {
        duck = !duck;
        next++;
      }
      step(run, { duck });
      run.events.length = 0;
    }
  }
  return run;
}

const validLevel = (l) =>
  Number.isInteger(l?.seed) && l.seed >= 0 && l.seed < 2 ** 32 &&
  Array.isArray(l.inputs) && l.inputs.length <= MAX_PRESSES &&
  l.inputs.every((n, i) => Number.isInteger(n) && n >= 0 && (i === 0 || n > l.inputs[i - 1]));

export const validRun = (r) =>
  Array.isArray(r?.levels) && r.levels.length > 0 && r.levels.length <= CONFIG.levels.length && r.levels.every(validLevel);

/** Tidy a player name, or return "" if it can't be used. */
export function cleanName(raw) {
  if (typeof raw !== "string") return "";
  const name = raw.normalize("NFKC").replace(/\s+/g, " ").trim();
  return [...name].length <= 14 && /^[\p{L}\p{M}\p{N} .'_-]+$/u.test(name) && /[\p{L}\p{N}]/u.test(name) ? name : "";
}
