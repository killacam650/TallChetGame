import test from "node:test";
import assert from "node:assert/strict";
import { CONFIG } from "../public/config.js";
import { afterSpurt, createRun, step } from "../public/sim.js";
import { autoplay, buildLevel } from "../public/level.js";
import { cleanName, replay, validRun } from "../public/replay.js";

function playLevel(n, seed, skill, height) {
  const level = CONFIG.levels[n];
  const run = createRun({ level, plan: buildLevel(level, seed), height });
  const inputs = [];
  for (let i = 0; run.status === "play"; i++) {
    const { duck } = autoplay(run, skill);
    if (duck !== (inputs.length % 2 === 1)) inputs.push(i);
    step(run, { duck });
  }
  return { run, level: { seed, inputs } };
}
const facts = (r) => [r.height, r.lives, r.coins, r.status];

test("Replaying the button presses gives exactly the same run", () => {
  for (const seed of [1, 99, 4294967295])
    for (const skill of [0.05, 0.12, -0.12]) {
      const { run, level } = playLevel(0, seed, skill);
      assert.ok(validRun({ levels: [level] }));
      assert.deepEqual(facts(replay({ levels: [level] })), facts(run));
    }
});

test("A run over several levels replays, growth spurts included", () => {
  const levels = [];
  let height, last;
  for (let n = 0; n < CONFIG.levels.length; n++) {
    last = playLevel(n, 77 + n, 0.08, height);
    assert.equal(last.run.status, "clear");
    levels.push(last.level);
    height = afterSpurt(last.run.height);
  }
  assert.deepEqual(facts(replay({ levels })), facts(last.run));
});

test("A level can't be skipped by losing it", () => {
  const lost = playLevel(0, 5, -0.5).level;
  assert.equal(replay({ levels: [{ seed: 5, inputs: [] }, lost] }), null);
});

test("Bad runs are refused", () => {
  const good = { seed: 1, inputs: [] };
  for (const l of [null, {}, { seed: -1, inputs: [] }, { seed: 1.5, inputs: [] }, { seed: 1, inputs: [5, 5] }, { seed: 1, inputs: ["1"] }, { seed: 1, inputs: Array.from({ length: 2001 }, (_, i) => i) }])
    assert.equal(validRun({ levels: [l] }), false);
  for (const r of [null, {}, { levels: [] }, { levels: Array(CONFIG.levels.length + 1).fill(good) }]) assert.equal(validRun(r), false);
  assert.equal(validRun({ levels: [good] }), true);
});

test("Names are tidied, and unusable ones refused", () => {
  assert.equal(cleanName("  Big   Dave "), "Big Dave");
  assert.equal(cleanName("Zoë-Lou"), "Zoë-Lou");
  for (const bad of ["", "   ", "<b>hi</b>", "x".repeat(15), "...", 7, "a\u202Eb"]) assert.equal(cleanName(bad), "");
});
