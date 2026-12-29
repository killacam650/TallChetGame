// The rules of the game. No drawing, no browser: tests and the game share it.
import { CONFIG } from "./config.js";

export const STEP = 1 / 120;
const { chet, duck, back, bonk, bonus, coin } = CONFIG;
const approach = (x, to, by) => (x < to ? Math.min(to, x + by) : Math.max(to, x - by));

export function createRun({ level, plan, height = chet.startHeight, lives = bonk.lives, lumps = 0 }) {
  return {
    level, plan, lives, lumps,
    t: 0, dist: 0, height,
    duck: 0, meter: 0, lock: 0, pop: 0, invincible: 0,
    combo: 0, coins: 0, shaves: 0, status: "play",
    // Live state for each thing in the level, in the order it arrives.
    obstacles: plan.obstacles.map((o) => ({ ...o, gapLeft: Infinity, hit: false, done: false })),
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
    if (o.x + o.width < rear) {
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
    const gap = o.gap - top;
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
