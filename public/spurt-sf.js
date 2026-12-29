// Before San Francisco: Chet arrives in his Tesla. He doesn't fit in it, so he
// stands on it. Then they both get charged.
// Drawn in units of his old height, street at y = 0.
import { drawChet, pose } from "./chet.js";
import { INK, box, ink, star, words } from "./paint.js";
import { boing, bubble, clamp, ease, heightSign, jolt, mix } from "./scene.js";
import * as sf from "./sf.js";

export const length = 10.1;
const STOP = 2.6, PLUG = 3.7;
const POPS = [
  { at: 4.1, word: "BZZT!", x: 18, y: -74, color: "#8fdcff" }, // arms
  { at: 4.9, word: "ZAP!", x: 18, y: -44, color: "#ffd23f" }, // legs
  { at: 5.7, word: "KA-ZAP!", x: 18, y: -98, color: "#ff9d4d" }, // the rest
  { at: 6.55, word: "CRUNCH!", x: 14, y: -52, color: "#ff6b52" }, // the car
];
const CRUNCH = POPS[3].at;
export const cues = [
  [0.05, "skate"], [1.8, "roomy"], [STOP - 0.5, "brakes"], [STOP + 0.1, "chime"], [PLUG, "plug"],
  [POPS[0].at, "bzzt"], [POPS[1].at, "zap"], [POPS[2].at, "kazap"], [CRUNCH, "crunch"], [7.2, "chime"], [8.7, "sigh"],
];
const CAR = { size: 1.25, high: 7 }; // half as big again as it should be, so it reads
/** Close on the car, back for the reveal, and in again for the damage. */
const zoomAt = (t) => 1 + 2 * (1 - ease((t - 1) / 0.9)) + 1.4 * ease((t - CRUNCH + 0.12) / 0.3) * (1 - ease((t - 8) / 0.45));

/** His car. squash: 0 factory fresh, 1 flat. */
function car(ctx, roll, squash) {
  ctx.save();
  ctx.scale(CAR.size * (1 + squash * 0.35), CAR.size * (1 - squash * 0.78));
  const l = 8.5;
  ctx.beginPath();
  ctx.moveTo(-l, -1.4);
  ctx.quadraticCurveTo(-l - 0.2, -3.4, -l + 1.6, -3.7);
  ctx.quadraticCurveTo(-3.6, -5.7, 0, -5.6);
  ctx.quadraticCurveTo(3, -5.5, 4.8, -3.7);
  ctx.quadraticCurveTo(l, -3.4, l, -1.4);
  ctx.closePath();
  ctx.fillStyle = "#e23d3d"; ctx.fill(); ink(ctx, 0.9);
  ctx.beginPath(); ctx.moveTo(-5, -3.7); ctx.quadraticCurveTo(-2.6, -5, 0, -5); ctx.quadraticCurveTo(2.2, -4.9, 3.6, -3.7); ctx.closePath();
  ctx.fillStyle = "#9fe3ff"; ctx.fill(); ink(ctx, 0.5);
  ctx.beginPath(); ctx.moveTo(-0.6, -5); ctx.lineTo(-0.6, -1.6); ink(ctx, 0.5);
  ctx.beginPath(); ctx.arc(l - 0.8, -2.7, 0.7, 0, 7); ctx.fillStyle = "#fff6d8"; ctx.fill(); ink(ctx, 0.4);
  for (const [x, away] of [[-5.2, -1], [5.2, 1]]) {
    ctx.save();
    ctx.translate(x + away * squash * 2, -1.3);
    ctx.rotate(roll);
    ctx.beginPath(); ctx.arc(0, 0, 1.8, 0, 7); ctx.fillStyle = "#3a3346"; ctx.fill(); ink(ctx, 0.7);
    ctx.beginPath(); ctx.moveTo(-1, 0); ctx.lineTo(1, 0); ctx.moveTo(0, -1); ctx.lineTo(0, 1); ctx.strokeStyle = "#dfe8f7"; ctx.lineWidth = 0.5; ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
}

function bolt(ctx, x, y, a, size, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(a);
  ctx.scale(size, size);
  ctx.beginPath();
  for (const [px, py] of [[2, -1.6], [8, -2.4], [7, -0.2], [14, 0], [6, 2.8], [7.4, 0.8], [2, 1.2]]) ctx.lineTo(px, py);
  ctx.closePath();
  ctx.fillStyle = color; ctx.fill(); ink(ctx, 1 / size);
  ctx.restore();
}

let city; // the street behind him, kept between frames
export function draw(ctx, view, { time: t, from, to }, clock, calm) {
  const { left, right, topEdge, bottom } = view;
  const W = right - left;
  if (city?.from !== from) city = { from, scene: { ...sf.create(from), next: Infinity } };
  const wide = { left: left - 4, right: right + 4, topEdge: topEdge - 4, bottom: bottom + 4 };
  // He stays put and the city rolls to a stop under him.
  const rest = 1 - clamp(t / STOP);
  const rolled = -260 * rest * rest;
  const world = { inches: (rolled * from) / 100 + 40000, height: from, time: clock, ceiling: 152, detail: view.dpr * view.unit * 2 };
  const zoom = zoomAt(t);
  ctx.save();
  if (!calm) jolt(ctx, POPS, t, clock);
  ctx.save();
  ctx.scale(zoom, zoom);
  sf.draw(ctx, wide, city.scene, world);
  sf.drawOver(ctx, wide, world);

  // Charging post, which arrives with the pavement.
  const post = 25 - rolled;
  if (post < right + 10) {
    box(ctx, post - 3.4, -15, 6.8, 15, "#fffaf2", 1, 2);
    box(ctx, post - 1.7, -13, 3.4, 7, "#e23d3d", 0.7, 1);
    bolt(ctx, post - 1.2, -9.5, 1.6, 0.17, "#ffd23f");
  }

  const squash = boing(t - CRUNCH);
  const roll = rolled / (1.8 * CAR.size);
  const plugged = ease((t - PLUG + 0.35) / 0.35);
  if (t > PLUG - 0.35) {
    const live = t > POPS[0].at && t < CRUNCH && Math.floor(clock * 16) % 2;
    ctx.beginPath(); ctx.moveTo(post - 3, -8);
    ctx.quadraticCurveTo(16, 3, mix(post - 4, 9.8, plugged), -3);
    ctx.lineWidth = 2.4; ctx.strokeStyle = INK; ctx.stroke();
    ctx.lineWidth = 1.1; ctx.strokeStyle = live ? "#ffd23f" : "#6b7086"; ctx.stroke();
  }

  // Chet, surfing his car.
  const [arms, legs, back] = POPS.map((p) => boing(t - p.at));
  const zapped = POPS.slice(0, 3).find((p) => t >= p.at && t < p.at + 0.55);
  const wobble = t < STOP + 0.5 ? Math.sin(t * 6) * 0.07 : 0;
  const p = pose({
    height: from,
    duck: t < STOP + 0.5 ? 0.2 * (1 - ease((t - STOP) / 0.5)) + Math.abs(wobble) : 0,
    walk: 0.9 + (zapped && !calm ? Math.sin(clock * 60) * 0.12 : 0),
    stride: 0.35,
    grow: { arms: 1 + 0.42 * arms, nearLeg: 1 + 0.26 * legs, farLeg: 1 + 0.26 * legs, back: 1 + 0.3 * back },
    mood: zapped ? "yell" : t > CRUNCH ? (t < CRUNCH + 0.9 ? "worry" : "") : t > POPS[0].at ? "dazed" : t > PLUG ? "worry" : "",
    strain: zapped ? 0.8 : 0,
  });
  const deck = -CAR.high * (1 - squash * 0.78);
  ctx.beginPath(); ctx.ellipse(0, 1.2, 14, 1.5, 0, 0, 7); ctx.fillStyle = "#33241f44"; ctx.fill();
  car(ctx, roll, squash);
  if (t < STOP - 0.4) {
    ctx.strokeStyle = "#ffffffcc"; ctx.lineWidth = 1.2;
    for (let i = 0; i < 5; i++) { const y = -4 - i * 21, x = -16 - ((i * 13 + clock * 90) % 22); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 13, y); ctx.stroke(); }
  }
  ctx.save();
  ctx.translate(0, deck);
  ctx.rotate(wobble * 0.7);
  if (zapped) {
    const age = (t - zapped.at) / 0.55;
    ctx.globalAlpha = 1 - age * age;
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2 + Math.floor(clock * (calm ? 0 : 12)) * 0.5;
      bolt(ctx, Math.cos(a) * 9, p.top * 0.55 + Math.sin(a) * 46, a, 1.05, i % 2 ? "#ffd23f" : "#fff6a8");
    }
    ctx.globalAlpha = 1;
  }
  drawChet(ctx, p);
  if (t > POPS[2].at && t < CRUNCH) for (let i = 0; i < 4; i++) { const a = clock * 5 + (i * Math.PI) / 2; star(ctx, p.head.x + Math.cos(a) * 12, p.top - 2 + Math.sin(a) * 3, 2.4, a); }
  ctx.restore();
  ctx.restore();

  for (const q of POPS) {
    const age = t - q.at;
    if (age > 0 && age < 0.75) words(ctx, view, q.word, q.x, q.y - age * 8, 13 * Math.min(1, age / 0.08) + 0.01, q.color);
  }
  bubble(ctx, t, "So roomy.", 15, -100, 56, 1.75, 2.75);
  bubble(ctx, t, "You've arrived.", 8, -24, 78, STOP + 0.1, 3.65);
  bubble(ctx, t, "Rate your ride?", 8, -24, 80, 7.2, 8.6);
  bubble(ctx, t, "Two stars.", 13, -116, 58, 8.6, 9.8);
  heightSign(ctx, view, POPS, t, from, to, !!zapped || (t > CRUNCH && t < CRUNCH + 0.5));
  ctx.restore();
}
