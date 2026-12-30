// Builds a level from its config, and proves it can be beaten before use.
import { CONFIG } from "./config.js";
import { STEP, bodyScale, createRun, headTop, lowestGap, passing, step } from "./sim.js";

const { chet, duck, bonk, coin } = CONFIG;
const mix = (a, b, t) => a + (b - a) * t;

export function random(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** How far down he must be to fit under a gap (0 standing, 1 fully ducked). */
export const duckNeeded = (gap, lumps) =>
  Math.max(0, (1 - (gap - bonk.lump * lumps) / (100 * bodyScale(lumps))) / (1 - chet.duckRatio));

export function layOut(level, seed) {
  const rnd = random(seed);
  const obstacles = [],
    items = [];
  const { meteors } = level;
  const kinds = Object.keys(level.kinds).filter((k) => k !== "meteor");
  let arrive = level.firstObstacle;
  let lastEnd = 0;
  const add = (time, gap, only) => {
    const storm = meteors && time > meteors.storm;
    const falls = meteors && time > meteors.from && rnd() < (storm ? meteors.stormChance : meteors.chance);
    const kind = falls ? "meteor" : only ?? kinds[Math.floor(rnd() * kinds.length)];
    const [a, b] = level.kinds[kind];
    const width = mix(a, b, rnd());
    // x is where its near edge meets the front of his head at `time`.
    const x = time * level.speed + chet.headFront;
    const o = { kind, x, width, gap };
    if (falls) o.rush = meteors.rush;
    const { quake } = level;
    if (quake && !falls && time > quake.from - 0.5 && time < quake.to) {
      const size = mix(...quake.bob, rnd());
      o.bob = { size, start: rnd() };
      o.gap = Math.max(gap, level.gapHard + size);
    }
    obstacles.push(o);
    return time + passing(o, level.speed);
  };
  for (;;) {
    const p = Math.min(1, (arrive - level.firstObstacle) / (level.length * 0.75));
    const low = mix(level.gapEasy - 6, level.gapHard, p);
    const gap = mix(low, mix(level.gapEasy, level.gapHard + 14, p), rnd());
    // A pair never appears in the opening third.
    const pair = p > 0.33 && rnd() < level.pairChance;
    if (arrive + (level.group ? 3 : 1.6) > level.length - level.clearFinish) break;

    const lead = duckNeeded(gap, 0) * duck.downTime;
    if (rnd() < level.coinChance) {
      // The last coin sits just before he has to duck. That's the temptation.
      const count = 1 + Math.floor(rnd() * 3);
      for (let i = count - 1; i >= 0; i--) {
        const time = arrive - lead - 0.2 - i * 0.24;
        if (time > lastEnd + 0.3) items.push({ kind: "coin", x: time * level.speed, y: coin.height });
      }
    }
    const { group } = level;
    if (group && rnd() < group.chance) {
      const count = group.count[0] + Math.floor(rnd() * (group.count[1] - group.count[0] + 1));
      const beat = mix(...group.beat, rnd());
      for (let i = 0; i < count; i++) lastEnd = add(arrive + i * beat, gap, group.kind);
    } else lastEnd = add(arrive, gap);
    if (pair) lastEnd = add(lastEnd + mix(0.25, 0.5, rnd()), Math.min(level.gapEasy, gap + mix(0, 10, rnd())));
    arrive = lastEnd + mix(level.restEasy, level.restHard, p) * mix(0.85, 1.2, rnd()) * (obstacles.at(-1).rush ? meteors.rest : 1) + lead * 0.5;
  }
  return { seed, obstacles, items };
}

/**
 * An honest player: same controls, same rules, no peeking inside the game.
 * `early` is how many seconds sooner than necessary it ducks.
 */
export function autoplay(run, early) {
  const d = run.duck;
  for (const o of run.obstacles) {
    if (o.done) continue;
    const untilIn = (o.x - run.dist - chet.headFront) / run.level.speed;
    if (untilIn > 1.5) break;
    const need = Math.min(1, duckNeeded(o.lowest - 1.5, run.lumps));
    const untilOut = untilIn + passing(o, run.level.speed);
    if (untilIn > 0) {
      if (untilIn <= Math.max(0, need - d) * duck.downTime + early) return { duck: true };
    } else if (d - (untilOut + STEP * 2) / duck.upTime < need) return { duck: true };
  }
  return { duck: false };
}

/** Plays a whole level. Any bonk or back pop counts as a failure. */
export function tryLevel(level, plan, { lumps = 0, early = 0.05 } = {}) {
  const run = createRun({ level, plan, lumps });
  while (run.status === "play") {
    step(run, autoplay(run, early));
    if (run.events.some((e) => e.type === "bonk" || e.type === "backOut")) return { ok: false, run };
  }
  return { ok: true, run };
}

// With no lumps and with the most he can have while still alive, both for a
// sharp player and for one who ducks 0.15 seconds sooner than needed.
export function isBeatable(level, plan) {
  const checks = check(level, plan);
  for (;;) {
    const { done, value } = checks.next();
    if (done) return value;
  }
}
// In small pieces, so the browser can spread the work over many frames.
function* check(level, plan) {
  if (plan.obstacles.some((o) => headTop(1, bonk.lives - 1) >= lowestGap(o, level))) return false;
  // Hardest first, so a bad layout is thrown out quickly.
  for (let lumps = bonk.lives - 1; lumps >= 0; lumps--)
    for (const early of [0.15, 0.03]) if (!tryLevel(level, plan, { lumps, early }).ok) return false;
      else yield;
  return true;
}

export function buildLevel(level, seed) {
  const search = findLevel(level, seed);
  for (;;) {
    const { done, value } = search.next();
    if (done) return value;
  }
}
/** The same search, one small piece per next(). */
export function* findLevel(level, seed) {
  for (let i = 0; i < 200; i++) {
    const plan = layOut(level, (seed + i * 7919) >>> 0);
    if (yield* check(level, plan)) return plan;
  }
  throw new Error(`No beatable layout for ${level.id}. Check its config.`);
}
