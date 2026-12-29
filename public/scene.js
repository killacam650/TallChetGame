// Shared by the growth spurt scenes between levels.
import { formatExact } from "./chet.js";
import { INK, box, sign } from "./paint.js";

export const clamp = (x) => Math.min(1, Math.max(0, x));
export const mix = (a, b, t) => a + (b - a) * t;
export const ease = (x) => ((x = clamp(x)), x * x * (3 - 2 * x));
/** Shoots out too far, then wobbles back to size. */
export const boing = (t) => (t <= 0 ? 0 : 1 - Math.exp(-t * 7) * Math.cos(t * 19));

/** Shakes the picture as each body part goes. */
export function jolt(ctx, pops, t, clock) {
  const latest = pops.findLast((p) => t >= p.at);
  if (!latest) return;
  const size = 2.4 * Math.exp(-(t - latest.at) * 9);
  ctx.translate(Math.sin(clock * 71) * size, Math.cos(clock * 57) * size);
}

export function bubble(ctx, t, text, x, y, w, start, end) {
  if (t < start || t > end) return;
  const s = Math.min(1, (t - start) / 0.14);
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  box(ctx, 0, -11, w, 20, "#fff", 1.3, 8);
  sign(ctx, text, w / 2, -0.8, 9, INK);
  ctx.restore();
}

/** The number everyone cares about, climbing with every pop. */
export function heightSign(ctx, { left, right, topEdge }, pops, t, from, to, lit) {
  const done = pops.reduce((sum, q) => sum + ease((t - q.at) / 0.35), 0) / pops.length;
  const W = right - left;
  const y = Math.max(topEdge + 22, -196);
  const mid = W > 170 ? 130 : left + W / 2; // clear of his speech on wide screens
  box(ctx, mid - 37, y - 12, 74, 24, lit ? "#ffd23f" : "#fff6e0", 1.4, 6);
  sign(ctx, formatExact(from * (to / from) ** done), mid, y + 0.8, 16, INK);
}
