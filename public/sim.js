// The rules of the game. No drawing, no browser: tests and the game share it.
import { CONFIG } from "./config.js";

export const STEP = 1 / 120;
const { chet, duck, back, bonk, bonus, coin } = CONFIG;
const approach = (x, to, by) => (x < to ? Math.min(to, x + by) : Math.max(to, x - by));

// A smooth up-and-down wave, -1 to 1. Plain arithmetic, so every browser and
// the server get exactly the same answer.
function wave(turns) {
  const x = 2 * (turns - Math.floor(turns)) - 1;
  return 4 * x * (1 - Math.abs(x));
}

/** How high an obstacle's lowest edge is at a given moment. */
export function gapAt(o, t, { quake }) {
  if (!o.bob || !quake) return o.gap;
  const strength = Math.max(0, Math.min(1, (t - quake.from) * 2, (quake.to - t) * 2));
  return o.gap + o.bob.size * strength * wave(t / quake.period + o.bob.start);
}

/** How far ahead of him its near edge is. Meteors close in faster than he walks. */
export const ahead = (o, dist) => (o.rush ? chet.headFront + (o.x - chet.headFront - dist) * o.rush : o.x - dist);

/** Seconds from first reaching his head to being clear of it. */
export const passing = (o, speed) => (o.width + chet.headFront + chet.headBack) / (speed * (o.rush ?? 1));

/** The lowest it gets while it is over his head. */
export function lowestGap(o, level) {
  if (!o.bob) return o.gap;
  const start = (o.x - chet.headFront) / level.speed, end = start + passing(o, level.speed);
  let low = Infinity;
  for (let t = start; t < end + 0.01; t += 0.01) low = Math.min(low, gapAt(o, t, level));
  return low;
}

export function createRun({ level, plan, height = chet.startHeight, lives = bonk.lives, lumps = 0 }) {
  return {
    level, plan, lives, lumps,
    t: 0, dist: 0, height,
    duck: 0, meter: 0, lock: 0, pop: 0, invincible: 0,
    combo: 0, coins: 0, shaves: 0, status: "play",
    // Live state for each thing in the level, in the order it arrives.
    obstacles: plan.obstacles.map((o) => ({ ...o, lowest: lowestGap(o, level), gapLeft: Infinity, hit: false, done: false })),
    items: plan.items.map((i) => ({ ...i, done: false })),
    events: [],
  };
}

/** His height at the start of the next level. */
export const afterSpurt = (height) => height * CONFIG.spurt;

export const bodyScale = (lumps) => 1 + bonk.grow * lumps;

/** Top of his head, lumps included, in units above the floor. */
export const headTop = (duckAmount, lumps) =>
  100 * bodyScale(lumps) * (1 - (1 - chet.duckRatio) * duckAmount) + bonk.lump * lumps;

// What touching each kind of item does. Future power-ups go here.
const ITEMS = {
  coin(run) {
    const gain = run.height * bonus.coin;
    run.height += gain;
    run.coins++;
    run.events.push({ type: "coin", gain });
  },
};

/** Advance one fixed STEP. input: { duck: boolean }. */
export function step(run, input) {
  if (run.status !== "play") return;
  const dt = STEP;
  run.t += dt;
  run.dist += run.level.speed * dt;
  run.height *= 2 ** (dt / chet.doubleEvery);
  run.invincible = Math.max(0, run.invincible - dt);

  // Ducking and his sore back.
  run.lock = Math.max(0, run.lock - dt);
  const holding = input.duck && run.lock === 0;
  if (holding) {
    run.duck = approach(run.duck, 1, dt / duck.downTime);
    run.meter += dt * (back.fillShallow + (back.fillDeep - back.fillShallow) * run.duck);
    if (run.meter >= 1) {
      run.meter = 1;
      run.lock = back.lockTime;
      run.events.push({ type: "backOut" });
    }
  } else {
    run.duck = approach(run.duck, 0, dt / (run.lock > 0 ? back.popTime : duck.upTime));
    run.meter = Math.max(0, run.meter - dt * back.drain);
  }

  const top = headTop(run.duck, run.lumps);
  const rear = run.dist - chet.headBack,
    front = run.dist + chet.headFront;

  for (const item of run.items) {
    if (item.done || item.x - coin.radius > front) continue;
    if (item.x + coin.radius < rear) item.done = true;
    else if (top >= item.y - coin.radius) {
      item.done = item.taken = true;
      ITEMS[item.kind](run);
    }
  }

  for (const o of run.obstacles) {
    if (o.done || o.x > front) continue;
    if (ahead(o, run.dist) + o.width < -chet.headBack) {
      o.done = true;
      if (!o.hit && o.gapLeft < bonus.shaveGap) {
        run.combo = Math.min(bonus.maxCombo, run.combo + 1);
        run.shaves++;
        const gain = run.height * bonus.shave * run.combo;
        run.height += gain;
        run.events.push({ type: "shave", gain, combo: run.combo });
      }
      continue;
    }
    const gap = gapAt(o, run.t, run.level) - top;
    if (gap >= 0) o.gapLeft = Math.min(o.gapLeft, gap);
    else if (!o.hit) {
      o.hit = true; // passing one while invincible never earns a close shave
      if (run.invincible > 0) continue;
      run.lives--;
      run.combo = 0;
      run.invincible = bonk.invincible;
      run.events.push({ type: "bonk", obstacle: o, lives: run.lives });
      if (run.lives <= 0) {
        run.status = "over";
        return;
      }
      run.lumps++;
    }
  }
  if (run.t >= run.level.length) {
    run.status = "clear";
    run.events.push({ type: "clear" });
  }
}
