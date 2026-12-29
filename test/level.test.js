import test from "node:test";
import assert from "node:assert/strict";
import { CONFIG } from "../public/config.js";
import { STEP, ahead, bodyScale, createRun, gapAt, headTop, step } from "../public/sim.js";
import { buildLevel, isBeatable, tryLevel } from "../public/level.js";
import { lossRate } from "./sloppy.js";
import { pose } from "../public/chet.js";

const run = (level, plan, hold, seconds, options = {}) => {
  const r = createRun({ level, plan, ...options });
  for (let i = 0; i < seconds / STEP; i++) step(r, { duck: hold(r) });
  return r;
};
const has = (r, type) => r.events.filter((e) => e.type === type);
const empty = { obstacles: [], items: [] };
const house = CONFIG.levels[0];

test("The beatable check rejects impossible levels", () => {
  const at = (x, gap, width = 10) => ({ kind: "door", x, width, gap });
  assert.equal(isBeatable(house, { obstacles: [at(200, 54)], items: [] }), false, "too low with lumps");
  assert.equal(isBeatable(house, { obstacles: [at(200, 70, 150)], items: [] }), false, "too long for his back");
  assert.equal(isBeatable(house, { obstacles: [at(200, 70)], items: [] }), true);
});

test("Longer holds go lower, and letting go stands him up", () => {
  const short = run(house, empty, () => true, 0.2),
    long = run(house, empty, () => true, 0.5);
  assert.ok(long.duck > short.duck && short.duck > 0);
  assert.equal(run(house, empty, (r) => r.t < 0.5, 1).duck, 0);
});

test("A full back meter pops him up and blocks ducking for 0.75 seconds", () => {
  const r = createRun({ level: house, plan: empty });
  while (!has(r, "backOut").length) step(r, { duck: true });
  const popped = r.t;
  while (r.duck > 0) step(r, { duck: true });
  assert.ok(r.t - popped < 0.15);
  while (r.duck === 0) step(r, { duck: true });
  assert.ok(Math.abs(r.t - popped - 0.75) < 0.03);
});

test("Bonks cost a life, add a lump and give brief invincibility; three end the run", () => {
  const door = (x) => ({ kind: "door", x, width: 10, gap: 80 });
  const near = run(house, { obstacles: [door(100), door(140)], items: [] }, () => false, 4);
  assert.equal(near.lives, 2);
  assert.equal(near.lumps, 1);
  assert.equal(near.shaves, 0);
  const far = run(house, { obstacles: [door(100), door(300), door(500)], items: [] }, () => false, 12);
  assert.equal(far.status, "over");
  assert.equal(far.lives, 0);
});

test("Lumps make him bigger but never add to his score", () => {
  const door = { obstacles: [{ kind: "door", x: 100, width: 10, gap: 80 }], items: [] };
  assert.equal(run(house, door, () => false, 4).height, run(house, empty, () => false, 4).height);
  assert.ok(headTop(0, 1) > headTop(0, 0));
});

test("Close shaves and coins add height, and combos grow", () => {
  const lamps = [100, 300].map((x) => ({ kind: "lamp", x, width: 10, gap: 102 }));
  const r = run(house, { obstacles: lamps, items: [{ kind: "coin", x: 200, y: CONFIG.coin.height }] }, () => false, 8);
  assert.deepEqual(has(r, "shave").map((e) => e.combo), [1, 2]);
  assert.equal(r.coins, 1);
  assert.ok(r.height > run(house, empty, () => false, 8).height);
});

test("Skilful, late ducking earns close shaves in a real level", () => {
  const { run: r } = tryLevel(house, buildLevel(house, 5), { early: 0.03 });
  assert.ok(r.shaves >= 3, `only ${r.shaves}`);
});

test("Growth doubles on schedule", () => {
  const r = run({ ...house, length: 99 }, empty, () => false, CONFIG.chet.doubleEvery);
  assert.ok(Math.abs(r.height / CONFIG.chet.startHeight - 2) < 0.001);
});

test("The head you see is the head that hits", () => {
  for (const lumps of [0, 1, 2])
    for (const duck of [0, 0.4, 1])
      for (const height of [77, 166, 3600]) {
        const p = pose({ duck, height, lumps });
        const seen = -p.top * bodyScale(lumps) + lumps * CONFIG.bonk.lump;
        assert.ok(Math.abs(seen - headTop(duck, lumps)) < 1e-9);
      }
});

test("In the dark, everything shows up with time to react", () => {
  for (const { blackout, speed, length } of CONFIG.levels) {
    if (!blackout) continue;
    assert.ok((blackout.reveal - CONFIG.chet.headFront) / speed > CONFIG.duck.downTime + 0.6);
    assert.ok(blackout.to < length);
  }
});

test("In an earthquake, obstacles really move, and only then", () => {
  const level = CONFIG.levels.find((l) => l.quake);
  const { from, to, bob } = level.quake;
  const moving = buildLevel(level, 3).obstacles.filter((o) => o.bob);
  assert.ok(moving.length >= 6);
  for (const o of moving) {
    assert.equal(gapAt(o, from - 1, level), o.gap);
    assert.equal(gapAt(o, to + 1, level), o.gap);
    const seen = Array.from({ length: 200 }, (_, i) => gapAt(o, from + 2 + i / 100, level));
    assert.ok(Math.max(...seen) - Math.min(...seen) > bob[0] * 1.9);
  }
});

test("Levels get faster and lower, and the Moon is the busiest", () => {
  const busy = CONFIG.levels.map((level) => {
    let n = 0;
    for (let seed = 1; seed <= 40; seed++) n += buildLevel(level, seed * 7919).obstacles.length / 40;
    return n;
  });
  assert.ok(busy.at(-1) > Math.max(...busy.slice(0, -1)) + 1, busy.map((n) => n.toFixed(1)).join(", "));
  for (let i = 1; i < CONFIG.levels.length; i++) {
    assert.ok(CONFIG.levels[i].speed > CONFIG.levels[i - 1].speed);
    assert.ok(CONFIG.levels[i].gapHard < CONFIG.levels[i - 1].gapHard);
  }
});

test("An imperfect player loses on the Moon more than anywhere else", () => {
  const [sf, moon] = CONFIG.levels.slice(-2).map((level) => lossRate(level, 160));
  assert.ok(moon > sf + 0.05, `San Francisco ${sf}, the Moon ${moon}`);
});

test("Meteors close in faster than he walks, and arrive on time", () => {
  const level = CONFIG.levels.at(-1);
  const meteors = buildLevel(level, 9).obstacles.filter((o) => o.kind === "meteor");
  assert.ok(meteors.length >= 8);
  for (const o of meteors) {
    const at = (seconds) => ahead(o, o.x - CONFIG.chet.headFront - seconds * level.speed);
    assert.ok(Math.abs(at(0) - CONFIG.chet.headFront) < 1e-9);
    assert.ok(Math.abs(at(0.5) - at(0) - (level.speed * level.meteors.rush) / 2) < 1e-6);
  }
});
