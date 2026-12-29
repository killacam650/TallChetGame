// Before the Moon: Chet's back is killing him, and there's a chair.
// Drawn in units of his old height, ground at y = 0.
import { CONFIG } from "./config.js";
import { drawChet, pose } from "./chet.js";
import { INK, box, ink, sign, words } from "./paint.js";
import { boing, bubble, clamp, ease, heightSign, jolt, mix } from "./scene.js";
import * as moon from "./moon.js";
import { ticket } from "./sf.js";

export const length = 10.6;
const SIT = 0.62, LAUNCH = 4.3, OFF = 7.5, LAND = 8.7;
const POPS = [
  { at: LAUNCH + 0.15, word: "FWOOOSH!", x: 14, y: -84, color: "#ffe14d" }, // neck
  { at: 5.4, word: "KABOOM!", x: 14, y: -30, color: "#ff9d4d" }, // legs
  { at: 6.4, word: "KA-FWOOM!", x: 14, y: -66, color: "#ff5fa2" }, // the rest
];
const COUNT = [[2.75, "3"], [3.25, "2"], [3.75, "1"]];
export const cues = [
  [0.9, "sigh"], [1.9, "creakDown"], ...COUNT.map(([at]) => [at, "beep"]), [3.45, "uhOh"],
  [LAUNCH, "launch"], [POPS[0].at, "creeeak"], [POPS[1].at, "kaboom"], [POPS[2].at, "kaboom"], [POPS[2].at + 0.1, "sproing"],
  [LAND, "thud"], [LAND + 0.4, "heckle"],
];

/** Nose at y = 0, pointing up. */
function rocket(ctx, long, burning, clock) {
  if (burning) for (const [wide, len, color] of [[6.5, 40, "#ff4d3d"], [4.6, 29, "#ff9d2e"], [2.6, 17, "#ffe14d"]]) {
    const tip = long + len + Math.sin(clock * 50 + len) * 5;
    ctx.beginPath(); ctx.moveTo(-wide, long); ctx.quadraticCurveTo(-wide * 1.5, long + len * 0.5, 0, tip); ctx.quadraticCurveTo(wide * 1.5, long + len * 0.5, wide, long); ctx.closePath();
    ctx.fillStyle = color; ctx.fill();
    if (wide === 6.5) ink(ctx, 1.1);
  }
  for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(s * 6, long - 14); ctx.lineTo(s * 13, long); ctx.lineTo(s * 6, long - 2); ctx.closePath(); ctx.fillStyle = "#e23d3d"; ctx.fill(); ink(ctx, 1.1); }
  ctx.beginPath(); ctx.moveTo(-7, long - 1); ctx.lineTo(-7, 12); ctx.quadraticCurveTo(-6, 2, 0, 0); ctx.quadraticCurveTo(6, 2, 7, 12); ctx.lineTo(7, long - 1); ctx.closePath();
  ctx.fillStyle = "#fffaf2"; ctx.fill(); ink(ctx, 1.2);
  box(ctx, -7, 16, 14, 4, "#e23d3d", 0.9);
  ctx.beginPath(); ctx.arc(0, 26, 3.2, 0, 7); ctx.fillStyle = "#9fe3ff"; ctx.fill(); ink(ctx, 1);
}

let place;
export function draw(ctx, view, { time: t, from, to }, clock, calm) {
  const { left, right, topEdge, bottom } = view;
  const W = right - left;
  if (place?.from !== from) place = { from, scene: moon.create() };
  const wide = { left: left - 5, right: right + 5, topEdge: topEdge - 420, bottom: bottom + 5 };
  const up = Math.max(0, t - LAUNCH), climb = up * up * 95; // how far below the ground is
  ctx.save();
  if (!calm) {
    jolt(ctx, POPS, t, clock);
    if (t > LAUNCH && t < OFF) ctx.translate(Math.sin(clock * 67) * 0.7, Math.cos(clock * 59) * 0.7);
  }

  moon.space(ctx, wide, { slid: 0, time: clock });
  const day = 1 - clamp((t - LAUNCH - 0.5) / 1.5);
  if (day > 0) {
    ctx.globalAlpha = day;
    ctx.fillStyle = "#8fd6f2";
    ctx.fillRect(wide.left, wide.topEdge, W + 10, bottom - wide.topEdge + 5);
    ctx.globalAlpha = 1;
  }
  if (t > LAUNCH + 0.2 && t < 6.6) for (let i = 0; i < 9; i++) { // clouds going the wrong way
    const y = ((i * 97 + climb * 1.1) % 420) - 330, x = left + ((i * 61) % W);
    ctx.globalAlpha = day * 0.9 + 0.08;
    ctx.fillStyle = "#fff";
    ctx.beginPath(); ctx.ellipse(x, y, 15, 5, 0, 0, 7); ctx.ellipse(x + 9, y - 4, 9, 5, 0, 0, 7); ctx.fill();
    ctx.globalAlpha = 1;
  }

  // The launch pad he hasn't noticed.
  if (climb < 260) {
    ctx.save();
    ctx.translate(0, climb);
    ctx.fillStyle = "#4c9fd0"; ctx.fillRect(wide.left, -13, W + 10, 14);
    for (const dx of [0, 9]) box(ctx, -62 + dx * 1.4, -112, 3, 112, "#e2512f", 1);
    for (let y = -108; y < -4; y += 13) { ctx.beginPath(); ctx.moveTo(-59, y); ctx.lineTo(-50, y + 13); ink(ctx, 1); }
    box(ctx, wide.left, 0, W + 10, bottom + 10, "#b9bccb", 1.3);
    for (let i = 0; i < W / 16 + 2; i++) { ctx.fillStyle = "#ffd23f"; ctx.fillRect(left + i * 16, 3, 8, 3); }
    box(ctx, 51, -20, 2.4, 20, "#8d5a3b", 0.9);
    box(ctx, 30, -40, 45, 22, "#fff", 1.2, 2);
    sign(ctx, "ROCKET.", 52.5, -33.4, 8, "#e23d3d");
    sign(ctx, "NOT A CHAIR.", 52.5, -24.4, 5.8, INK);
    ctx.restore();
  }
  // The Moon, coming up to meet him.
  if (t > OFF - 0.6) {
    const drop = 330 * (1 - ease((t - OFF + 0.6) / (LAND - OFF + 0.6)));
    ctx.save();
    ctx.translate(0, drop);
    moon.draw(ctx, wide, place.scene, { inches: 0, height: from, time: clock, bare: true, quiet: true });
    ctx.restore();
  }

  const x = mix(-66, 0, clamp(t / 1.5)), walking = t < 1.5;
  const sit = SIT * ease((t - 1.75) / 0.5) * (1 - ease((t - OFF) / 0.6));
  const land = t > LAND ? 0.4 * Math.exp(-(t - LAND) * 5) * Math.abs(Math.sin((t - LAND) * 9)) : 0;
  const [neck, legs, back] = POPS.map((p) => boing(t - p.at));
  const popping = POPS.some((p) => t >= p.at && t < p.at + 0.6);
  const p = pose({
    height: from,
    duck: sit + land,
    walk: walking ? 0.9 - ((x + 66) * Math.PI) / (47.7 * 0.38 * CONFIG.chet.stride) : 0.9 + (t > LAUNCH && t < OFF && !calm ? Math.sin(clock * 30) * 0.1 : 0),
    stride: walking ? CONFIG.chet.stride : 0.6,
    grow: { neck: 1 + 5.5 * neck - 5.1 * back, nearLeg: 1 + 0.27 * legs, farLeg: 1 + 0.27 * legs, back: 1 + 0.32 * back, arms: 1 + 0.32 * back },
    mood: popping ? "yell" : t > 3.3 && t < OFF ? "worry" : t > LAND && t < LAND + 0.8 ? "dazed" : t < 1.8 ? "grit" : "",
    strain: popping ? 0.8 : t < 1.8 ? 0.5 : 0,
  });

  // The "chair". Its nose is wherever his backside is, until it's used up.
  const seated = pose({ height: from, duck: SIT, stride: 0.6 });
  const tall = -seated.hip.y;
  const spent = Math.max(0, t - OFF);
  ctx.save();
  if (t < LAUNCH) ctx.translate(seated.hip.x, seated.hip.y);
  else ctx.translate(p.hip.x, p.hip.y + spent * spent * 420);
  if (spent < 1.2) rocket(ctx, tall, t > LAUNCH && t < OFF, clock);
  ctx.restore();
  if (climb < 60) { ctx.beginPath(); ctx.ellipse(x, 1.4 + climb, 17, 1.8, 0, 0, 7); ctx.fillStyle = "#33241f33"; ctx.fill(); }

  ctx.save();
  ctx.translate(x, 0);
  drawChet(ctx, p);
  ctx.translate(p.far.arm.hand.x, p.far.arm.hand.y + 5);
  ctx.scale(0.8, 0.8);
  ticket(ctx);
  ctx.restore();
  if (t > LAUNCH && t < LAUNCH + 1.1) for (let i = 0; i < 12; i++) { // smoke
    const age = t - LAUNCH, dx = (i - 5.5) * (6 + age * 26);
    ctx.globalAlpha = 1 - age / 1.1;
    ctx.beginPath(); ctx.arc(p.hip.x + dx, climb * 0.7 - 3 + (i % 3) * 3, 7 + age * 13, 0, 7); ctx.fillStyle = "#fff"; ctx.fill();
    ctx.globalAlpha = 1;
  }

  for (const [at, n] of COUNT) if (t >= at && t < at + 0.42) words(ctx, view, n, 24, -84, 34 * Math.min(1, (t - at) / 0.08) + 0.01, "#ff5f4d");
  for (const q of POPS) {
    const age = t - q.at;
    if (age > 0 && age < 0.8) words(ctx, view, q.word, q.x, q.y - age * 8, 13 * Math.min(1, age / 0.08) + 0.01, q.color);
  }
  bubble(ctx, t, "Ooh, a chair.", 13, -106, 66, 1.1, 2.3);
  bubble(ctx, t, "Uh oh.", 24, -56, 40, 3.45, LAUNCH);
  bubble(ctx, t, "Look! A ladder!", 10, -36, 76, LAND + 0.45, length - 0.35);
  heightSign(ctx, view, POPS, t, from, to, popping);
  ctx.restore();
}
