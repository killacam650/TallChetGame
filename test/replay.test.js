import test from "node:test";
import assert from "node:assert/strict";
import { CONFIG } from "../public/config.js";
import { createRun, step } from "../public/sim.js";
import { autoplay, buildLevel } from "../public/level.js";
import { cleanName, replay, validRun } from "../public/replay.js";

test("Replaying the button presses gives exactly the same run", () => {
  const level = CONFIG.levels[0];
  for (const seed of [1, 99, 4294967295])
    for (const skill of [0.05, 0.12, -0.12]) {
      const run = createRun({ level, plan: buildLevel(level, seed) });
      const inputs = [];
      for (let i = 0; run.status === "play"; i++) {
        const { duck } = autoplay(run, skill);
        if (duck !== (inputs.length % 2 === 1)) inputs.push(i);
        step(run, { duck });
      }
      assert.ok(validRun({ seed, inputs }));
      const again = replay({ seed, inputs });
      assert.deepEqual([again.height, again.lives, again.coins, again.status], [run.height, run.lives, run.coins, run.status]);
    }
});

test("Bad runs are refused", () => {
  for (const r of [null, {}, { seed: -1, inputs: [] }, { seed: 1.5, inputs: [] }, { seed: 1, inputs: [5, 5] }, { seed: 1, inputs: ["1"] }, { seed: 1, inputs: Array.from({ length: 2001 }, (_, i) => i) }])
    assert.equal(validRun(r), false);
});

test("Names are tidied, and unusable ones refused", () => {
  assert.equal(cleanName("  Big   Dave "), "Big Dave");
  assert.equal(cleanName("Zoë-Lou"), "Zoë-Lou");
  for (const bad of ["", "   ", "<b>hi</b>", "x".repeat(15), "...", 7, "a\u202Eb"]) assert.equal(cleanName(bad), "");
});
