// Replays a finished run from its seed and button presses. The server uses
// this to work out the real height instead of trusting the number it is sent.
import { CONFIG } from "./config.js";
import { createRun, step } from "./sim.js";
import { buildLevel } from "./level.js";

export const MAX_PRESSES = 2000;

/** inputs: step numbers at which the duck button changed, starting released. */
export function replay({ seed, inputs }) {
  const level = CONFIG.levels[0];
  const run = createRun({ level, plan: buildLevel(level, seed) });
  let duck = false, next = 0;
  for (let i = 0; run.status === "play"; i++) {
    if (inputs[next] === i) {
      duck = !duck;
      next++;
    }
    step(run, { duck });
    run.events.length = 0;
  }
  return run;
}

export function validRun(r) {
  return Number.isInteger(r?.seed) && r.seed >= 0 && r.seed < 2 ** 32 &&
    Array.isArray(r.inputs) && r.inputs.length <= MAX_PRESSES &&
    r.inputs.every((n, i) => Number.isInteger(n) && n >= 0 && (i === 0 || n > r.inputs[i - 1]));
}

/** Tidy a player name, or return "" if it can't be used. */
export function cleanName(raw) {
  if (typeof raw !== "string") return "";
  const name = raw.normalize("NFKC").replace(/\s+/g, " ").trim();
  return [...name].length <= 14 && /^[\p{L}\p{M}\p{N} .'_-]+$/u.test(name) && /[\p{L}\p{N}]/u.test(name) ? name : "";
}
