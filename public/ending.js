// The end. Nothing above him at last. Almost.
// Drawn in units, ground at y = 0.
import { CONFIG } from "./config.js";
import { drawBottle, drawChet, formatExact, pose } from "./chet.js";
import { INK, box, sign, star, words } from "./paint.js";
import { boing, bubble, clamp, ease, mix } from "./scene.js";
import * as moon from "./moon.js";

export const length = 12.6;
const UP = 3, BEER = 5.6, BONK = 9.75, R = 25;
export const cues = [
  [1.7, "ping"], [UP, "crack"], [UP + 0.45, "relief"], [BEER - 0.05, "clink"], [BEER + 0.65, "glug"], [BEER + 1.75, "burp"],
  [BONK - 0.55, "incoming"], [BONK, "bonk"], [BONK + 0.75, "heckle"], [BONK + 1.3, "win"], [BONK + 1.5, "sigh"],
];

let place;
export function draw(ctx, view, { time: t, from, lumps }, clock, calm) {
  const { left, right, topEdge, bottom } = view;
  const W = right - left;
  if (place?.from !== from) place = { from, scene: moon.create() };
  const wide = { left: left - 4, right: right + 4, topEdge: topEdge - 4, bottom: bottom + 4 };
  const hit = t - BONK;
  ctx.save();
  if (!calm && hit > 0) ctx.translate(Math.sin(clock * 71) * 2 * Math.exp(-hit * 7), Math.cos(clock * 57) * 2 * Math.exp(-hit * 7));
  moon.draw(ctx, wide, place.scene, { inches: 0, height: from, time: clock, quiet: true, home: t < BONK - 0.8 });

  const x = mix(-60, 0, clamp(t / 1.5)), walking = t < 1.5;
  const stretch = boing(t - UP) * 0.05;
  const swig = ease((t - BEER - 0.35) / 0.3) * (1 - ease((t - BEER - 1.45) / 0.3));
  const p = pose({
    height: Math.min(from, 700), // only for the picture: a face worth looking at
    lumps: lumps + (hit > 0 ? 1 : 0), lumpSize: hit > 0 ? clamp(hit / 0.35) : 1,
    duck: 0.2 * (1 - ease((t - UP) / 0.12)), // he has forgotten how to stand up
    walk: walking ? 0.9 - ((x + 60) * Math.PI) / (47.7 * 0.38 * CONFIG.chet.stride) : 0.9,
    stride: walking ? CONFIG.chet.stride : 0.5,
    grow: { back: 1 + stretch, nearLeg: 1 + stretch, farLeg: 1 + stretch },
    beer: t > BEER, swig,
    bonk: hit > 0 ? Math.max(0, 1 - hit / 0.8) : 0,
    mood: hit > 0 ? (hit < 0.8 ? "yell" : "dazed") : t < UP - 0.3 ? "worry" : "",
  });
  ctx.beginPath(); ctx.ellipse(x, 1.2, 16, 1.7, 0, 0, 7); ctx.fillStyle = "#33241f33"; ctx.fill();
  ctx.save(); ctx.translate(x, 0); drawChet(ctx, p); ctx.restore();

  // The bottle he binned on night one has made its own way here.
  if (t > BEER - 1.3 && t <= BEER) {
    const f = ease((t - BEER + 1.3) / 1.3), { hand } = p.far.arm;
    ctx.save();
    ctx.translate(mix(right + 8, hand.x, f), mix(-118, hand.y, f));
    drawBottle(ctx, p.k * mix(1.7, 1, f), (1 - f) * 9);
    ctx.restore();
  }
  // Home. It would be.
  if (t > BONK - 0.8) {
    const touch = p.head.x + 7 * p.k + R - 1;
    const f = clamp((t - BONK + 0.8) / 0.8);
    const ex = hit > 0 ? touch + 9 * (1 - Math.exp(-hit * 5)) + Math.sin(clock * 1.5) : mix(right + R + 6, touch, f * f);
    moon.earth(ctx, ex, -103, R, 1.4, hit > 0 && hit < 0.9 ? "ow" : "hm");
  }
  if (hit > 0.05) {
    for (let i = 0; i < 4; i++) { const a = clock * 5 + (i * Math.PI) / 2; star(ctx, p.head.x + Math.cos(a) * 12, p.top - 3 + Math.sin(a) * 3, 2.5, a); }
    if (hit < 1) words(ctx, view, "BONK!", -14, -134 - hit * 8, 17 * Math.min(1, hit / 0.08) + 0.01, "#ff6b52");
  }
  if (hit > 0.7) for (let i = 0; i < 26; i++) { // party popper
    const age = hit - 0.7, a = i * 2.4;
    const cx = left + ((i * 47) % W), cy = topEdge + ((i * 31 + age * 46) % (-topEdge));
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(a + clock * 3); ctx.fillStyle = ["#ff5fa2", "#5ff0ff", "#ffe14d", "#8dff6a"][i % 4]; ctx.fillRect(-1.6, -0.9, 3.2, 1.8); ctx.restore();
  }
  bubble(ctx, t, "Wait...", 13, -98, 44, 1.6, 2.8);
  bubble(ctx, t, "Headroom!", 13, -108, 62, UP + 0.5, BEER - 0.9);
  bubble(ctx, t, "Perfect.", 13, -108, 48, BEER + 2, BONK - 0.75);
  bubble(ctx, t, "HA HA HA HA!", 6, -38, 70, BONK + 0.75, BONK + 1.9);
  bubble(ctx, t, "Of course.", -8, -64, 56, BONK + 1.45, 99);
  const size = Math.min(1, W / 126);
  if (t > UP + 0.5 && t < length) {
    const mid = W > 170 ? 130 : left + W / 2, y = Math.max(topEdge + 22, -196);
    box(ctx, mid - 37 * size, y - 12, 74 * size, 24, "#ffe14d", 1.4, 6);
    sign(ctx, formatExact(from), mid, y + 0.8, 15 * size, INK);
  }
  ctx.restore();
}
