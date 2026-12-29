// Shared by the beatable-*.test.js files, which run side by side.
import test from "node:test";
import assert from "node:assert/strict";
import { CONFIG } from "../public/config.js";
import { buildLevel, tryLevel } from "../public/level.js";

export function checkLevel(index) {
  const level = CONFIG.levels[index];
  test(`${level.name}: 300 layouts are beatable, with 0, 1 and 2 lumps`, () => {
    for (let seed = 1; seed <= 300; seed++) {
      const plan = buildLevel(level, seed * 104729);
      assert.ok(plan.obstacles.length >= 12, `only ${plan.obstacles.length} obstacles`);
      for (let lumps = 0; lumps < CONFIG.bonk.lives; lumps++)
        for (const early of [0.03, 0.08, 0.15]) {
          const { ok, run } = tryLevel(level, plan, { lumps, early });
          assert.ok(ok, `seed ${seed}, ${lumps} lumps, ${early}s early, at ${run.t.toFixed(2)}s`);
          if (early === 0.03) assert.equal(run.coins, plan.items.length, `every coin reachable, seed ${seed}`);
        }
    }
  });
}
