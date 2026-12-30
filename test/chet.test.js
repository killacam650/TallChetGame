import test from "node:test";
import assert from "node:assert/strict";
import { CONFIG } from "../public/config.js";
import { formatHeight, pose, strideOver } from "../public/chet.js";

const span = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

test("Chet bends without stretching at every duck, step and height", () => {
  for (const height of [77, 84, 200, 1000, 3600, 12000]) {
    let last = -101;
    for (let i = 0; i <= 50; i++) {
      const duck = i / 50;
      for (let walk = 0; walk < 6.3; walk += 0.3) {
        const p = pose({ duck, height, walk });
        for (const { leg, arm } of [p.near, p.far]) {
          assert.ok(Math.abs(span(leg.hip, leg.knee) - p.bone) < 1e-6, "thigh length");
          assert.ok(Math.abs(span(leg.knee, leg.foot) - p.bone) < 1e-6, "shin length");
          assert.ok(leg.knee.y < 0, "knee above ground");
          assert.ok(arm.hand.y < 0, "hand above ground");
          for (const q of [leg.knee, arm.elbow, arm.hand]) assert.ok(q.y > p.top, "head is highest");
        }
        assert.ok(Math.abs(span(p.hip, p.shoulder) - p.torso) < 1e-6, "torso length");
        // Head is 14 units tall before scaling, so its top is exactly the duck height.
        assert.ok(Math.abs(p.head.y - 7 * p.head.scale - p.top) < 1e-9);
      }
      const { top } = pose({ duck, height });
      assert.ok(top > last, "lower with every bit of duck");
      last = top;
    }
    assert.ok(Math.abs(last + 100 * CONFIG.chet.duckRatio) < 1e-9);
  }
});

test("Heights read in feet and inches", () => {
  assert.equal(formatHeight(CONFIG.chet.startHeight), `6'5"`);
  assert.equal(formatHeight(3600), `300'0"`);
  assert.equal(formatHeight(95.99), `7'11"`);
});

test("Nothing snaps when a duck starts or ends, and his feet don't slide", () => {
  for (const height of [77, 300, 1500, 9000])
    for (let start = 0; start < Math.PI * 2; start += 0.25)
      for (const rate of [1 / CONFIG.duck.downTime, -1 / CONFIG.duck.upTime]) {
        let last;
        for (let i = -2; i < 40; i++) { // sixtieths of a second
          const duck = Math.min(1, Math.max(0, (rate > 0 ? 0 : 1) + (i / 60) * rate));
          const p = pose({ duck, height, walk: start - strideOver(i), stride: CONFIG.chet.stride });
          if (last) {
            const moved = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
            assert.ok(moved(p.near.leg.knee, last.near.leg.knee) < 4.7, `knee, duck ${duck}, height ${height}`);
            assert.ok(moved(p.hip, last.hip) < 4.5, `hip, duck ${duck}, height ${height}`);
            assert.ok(moved(p.head, last.head) < 4.5, `head, duck ${duck}, height ${height}`);
            const planted = duck === 0 && p.near.leg.tilt === 0 && last.near.leg.tilt === 0;
            if (planted) assert.ok(Math.abs(last.near.leg.foot.x - p.near.leg.foot.x - 1) < 0.05, `foot slides, height ${height}`);
          }
          last = p;
        }
      }
});
