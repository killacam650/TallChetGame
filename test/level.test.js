import test from "node:test";
import assert from "node:assert/strict";
import { CONFIG } from "../public/config.js";
import { STEP, bodyScale, createRun, headTop, step } from "../public/sim.js";
import { buildLevel, isBeatable, tryLevel } from "../public/level.js";
import { pose } from "../public/chet.js";

const run = (level, plan, hold, seconds, options = {}) => {
  const r = createRun({ level, plan, ...options });
  for (let i = 0; i < seconds / STEP; i++) step(r, { duck: hold(r) });
  return r;
};
const has = (r, type) => r.events.filter((e) => e.type === type);
const empty = { obstacles: [], items: [] };
const house = CONFIG.levels[0];

for (const level of CONFIG.levels)
  test(`${level.name}: 300 layouts are beatable, with 0, 1 and 2 lumps`, () => {
    for (let seed = 1; seed <= 300; seed++) {
      const plan = buildLevel(level, seed * 104729);
      assert.ok(plan.obstacles.length >= 12, `only ${plan.obstacles.length} obstacles`);
      for (let lumps = 0; lumps < CONFIG.bonk.lives; lumps++)
        for (const early of [0.03, 0.08, 0.15]) {
          const { ok, run: r } = tryLevel(level, plan, { lumps, early });
          assert.ok(ok, `seed ${seed}, ${lumps} lumps, ${early}s early, at ${r.t.toFixed(2)}s`);
          if (early === 0.03) assert.equal(r.coins, plan.items.length, `every coin reachable, seed ${seed}`);
        }
    }
  });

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
