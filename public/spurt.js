// Between levels: Chet waits for the bus and grows, one body part at a time.
// Drawn in units of his old height, floor at y = 0.
import { CONFIG } from "./config.js";
import { drawChet, formatExact, pose } from "./chet.js";
import { INK, box, ink, sign, star, words } from "./paint.js";

export const SPURT_LENGTH = 8.4;
const clamp = (x) => Math.min(1, Math.max(0, x));
const mix = (a, b, t) => a + (b - a) * t;
const ease = (x) => ((x = clamp(x)), x * x * (3 - 2 * x));

const POPS = [
  { at: 2.35, part: "farLeg", word: "CRICK!", y: -40, color: "#ffd23f" },
  { at: 3.15, part: "nearLeg", word: "CRACK!", y: -40, color: "#ff9d4d" },
  { at: 3.95, part: "back", word: "SPROING!", y: -92, color: "#ff6b52" },
  { at: 4.75, part: "arms", word: "POP!", y: -84, color: "#8fdcff" },
];
export const SPURT_CUES = [
  [0.4, "tweet"], [1.45, "rumble"], [1.75, "uhOh"],
  ...POPS.map((p) => [p.at, p.word.toLowerCase().replace("!", "")]),
  [POPS[2].at + 0.32, "ping"], [5.5, "sigh"], [6.1, "tweet"], [6.5, "busHorn"], [6.95, "brakes"],
];
// Shoots out too far, then wobbles back to size.
const boing = (t) => (t <= 0 ? 0 : 1 - Math.exp(-t * 7) * Math.cos(t * 19));
const NEST_AT = POPS[2].at + 0.07;
const BRANCH = -128; // just above his head until his back goes

function nest(ctx, k, chirp) {
  ctx.save();
  ctx.scale(k, k);
  ctx.beginPath(); // bird
  ctx.ellipse(1, -7, 4, 3.6, 0, 0, 7);
  ctx.fillStyle = "#5bb0ff"; ctx.fill(); ink(ctx, 0.9);
  ctx.beginPath(); ctx.arc(3.6, -11, 3, 0, 7); ctx.fill(); ink(ctx, 0.9);
  ctx.beginPath(); ctx.moveTo(6, -12); ctx.lineTo(9.4, chirp ? -13 : -11.4); ctx.lineTo(6.2, -10.8); ctx.lineTo(9, chirp ? -9.4 : -11); ctx.lineTo(6, -9.8);
  ctx.closePath(); ctx.fillStyle = "#ff9d4d"; ctx.fill(); ink(ctx, 0.6);
  ctx.beginPath(); ctx.arc(4.4, -11.6, 0.7, 0, 7); ctx.fillStyle = INK; ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-8, -5); ctx.quadraticCurveTo(0, -3, 8, -5); ctx.quadraticCurveTo(7, 1.6, 0, 1.6); ctx.quadraticCurveTo(-7, 1.6, -8, -5);
  ctx.closePath(); ctx.fillStyle = "#a8713f"; ctx.fill(); ink(ctx, 0.9);
  ctx.beginPath();
  ctx.moveTo(-6, -2.6); ctx.lineTo(3, -0.6); ctx.moveTo(-2, -3.4); ctx.lineTo(6, -2); ctx.moveTo(-9.4, -4); ctx.lineTo(-5, -4.4); ctx.moveTo(6, -3); ctx.lineTo(10, -5.4);
  ctx.strokeStyle = "#6f4523"; ctx.lineWidth = 0.9; ctx.stroke();
  ctx.restore();
}

export function drawSpurt(ctx, view, { time: t, from, to }, clock, calm) {
  const { left, right, topEdge, bottom } = view;
  const W = right - left;
  ctx.save();
  const latest = POPS.findLast((p) => t >= p.at);
  if (latest && !calm) {
    const jolt = 2.4 * Math.exp(-(t - latest.at) * 9);
    ctx.translate(Math.sin(clock * 71) * jolt, Math.cos(clock * 57) * jolt);
  }

  // Morning outside the house.
  ctx.fillStyle = "#ffdfa6";
  ctx.fillRect(left - 5, topEdge - 5, W + 10, bottom - topEdge + 10);
  ctx.beginPath(); ctx.arc(right - 22, Math.max(topEdge + 52, -185), 14, 0, 7); ctx.fillStyle = "#fff6d8"; ctx.fill();
  ctx.fillStyle = "#f7c98a";
  for (let i = -3; i < 12; i++) ctx.fillRect(left + i * 44, -50 - ((i * i * 17) % 34), 36, 80);
  for (let i = 0; i < W / 9 + 1; i++) box(ctx, left + i * 9, -32, 7.4, 32, "#fff3dc", 0.9, 2);
  ctx.fillStyle = "#4b4f63";
  ctx.fillRect(left - 5, 0, W + 10, bottom + 10);
  ctx.fillStyle = "#ffe9a8";
  for (let i = 0; i < W / 40 + 1; i++) ctx.fillRect(left + i * 40, 28, 20, 2.6);
  box(ctx, left - 8, 0, W + 16, 9, "#cfd3dd", 1.2);

  // The tree whose branch he is about to meet.
  const shaken = t > NEST_AT ? Math.sin((t - NEST_AT) * 26) * 3.4 * Math.exp(-(t - NEST_AT) * 3) : 0;
  box(ctx, -40, -170, 13, 170, "#8d5a30", 1.2);
  ctx.save();
  ctx.translate(-32, BRANCH - 2);
  ctx.rotate((shaken * Math.PI) / 180);
  box(ctx, 0, -3, 58, 6, "#8d5a30", 1.2, 3);
  for (const [x, y, r] of [[54, -8, 11], [42, -14, 10]]) { ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fillStyle = "#6fbf5e"; ctx.fill(); ink(ctx, 1.1); }
  ctx.restore();
  for (const [x, y, r] of [[-56, -172, 22], [-30, -190, 26], [-4, -172, 20]]) { ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fillStyle = "#58b368"; ctx.fill(); ink(ctx, 1.2); }

  // Bus stop.
  box(ctx, 58, -72, 3, 72, "#8b90a8", 1);
  box(ctx, 44, -92, 31, 22, "#3f6fd8", 1.2, 4);
  sign(ctx, "BUS", 59.5, -84.4, 9, "#fff");
  sign(ctx, "STOP", 59.5, -76, 7.4, "#fff");

  // And the bus, at last.
  const busX = mix(right + 10, 26, ease((t - 6.5) / 0.9));
  if (t > 6.5) {
    ctx.save();
    ctx.translate(busX, 4);
    for (const x of [26, 128]) { ctx.beginPath(); ctx.arc(x, 0, 12, 0, 7); ctx.fillStyle = "#2b2a35"; ctx.fill(); ink(ctx, 1.2); ctx.beginPath(); ctx.arc(x, 0, 5.5, 0, 7); ctx.fillStyle = "#e6edf5"; ctx.fill(); ink(ctx, 1); }
    box(ctx, 0, -98, 260, 92, "#ffc62e", 1.4, 8);
    box(ctx, 10, -76, 26, 70, "#7fd0f5", 1.2, 2);
    for (let i = 0; i < 5; i++) box(ctx, 48 + i * 32, -76, 24, 26, "#a9e4fb", 1.2, 3);
    ctx.fillStyle = INK; ctx.fillRect(42, -38, 220, 2.6);
    sign(ctx, "SCHOOL BUS", 92, -86.6, 11, INK);
    ctx.restore();
  }

  // Chet.
  const x = mix(-64, 0, clamp(t / 1.35));
  const grow = {};
  for (const p of POPS) grow[p.part] = 1 + (p.part === "arms" ? 0.6 : 0.29) * boing(t - p.at);
  const rumble = t > 1.45 && t < 2.35 && !calm ? Math.sin(clock * 60) * 0.7 : 0;
  const popping = POPS.some((p) => t >= p.at && t < p.at + 0.6);
  const sore = t > 5.35;
  const p = pose({
    height: from, grow,
    walk: t < 1.35 ? 0.9 - ((x + 64) * Math.PI) / (47.7 * 0.38 * CONFIG.chet.stride) : 0.9 + (popping ? Math.sin(clock * 30) * 0.12 : 0),
    stride: t < 1.35 ? CONFIG.chet.stride : 0.6,
    bonk: t > NEST_AT ? Math.max(0, 1 - (t - NEST_AT) / 0.7) : 0,
    mood: t < 1.4 ? "" : popping ? "yell" : t > NEST_AT + 0.6 && t < POPS[3].at ? "dazed" : t < 5.35 ? "worry" : t < 6.6 ? "grit" : "",
    strain: popping ? 0.8 : 0,
  });
  ctx.beginPath(); ctx.ellipse(x, 0.6, 17, 1.8, 0, 0, 7); ctx.fillStyle = "#33241f33"; ctx.fill();
  ctx.save();
  ctx.translate(x + rumble, 0);
  drawChet(ctx, p);
  if (t > 1.45 && t < 2.35) {
    ctx.lineWidth = 1.3; ctx.strokeStyle = "#e2593f"; ctx.lineCap = "round";
    for (const s of [-1, 1]) for (const y of [-34, -27, -20]) {
      const a = Math.sin(clock * 26 + y) * 1.4;
      ctx.beginPath(); ctx.moveTo(s * 13 + a, y); ctx.lineTo(s * 18 + a, y - 2 * s); ctx.stroke();
    }
  }
  if (t > NEST_AT) {
    ctx.save();
    ctx.translate(p.head.x + 0.4, p.top + 1.6);
    ctx.rotate(p.head.tilt * 0.8);
    nest(ctx, 0.95, t > 5.4 && Math.sin(clock * 15) > 0);
    ctx.restore();
    if (t < POPS[3].at + 0.4)
      for (let i = 0; i < 4; i++) {
        const a = clock * 5 + (i * Math.PI) / 2;
        star(ctx, p.head.x + Math.cos(a) * 14, p.top + 3 + Math.sin(a) * 3, 2.5, a);
      }
  }
  ctx.restore();
  if (t <= NEST_AT) {
    ctx.save();
    ctx.translate(2, BRANCH - 6);
    nest(ctx, 0.95, false);
    ctx.restore();
  }

  // His shorts button gives up.
  const ping = t - (POPS[2].at + 0.3);
  if (ping > 0 && ping < 1.3) {
    const bx = 6 + ping * 62, by = -70 - ping * 70 + ping * ping * 100;
    ctx.beginPath(); ctx.ellipse(bx, by, 2.6 * Math.abs(Math.cos(ping * 15)) + 0.5, 2.6, 0, 0, 7);
    ctx.fillStyle = "#fff3dc"; ctx.fill(); ink(ctx, 0.9);
    if (ping < 0.7) words(ctx, view, "ping!", bx + 5, by - 5, 6, "#fff");
  }

  for (const q of POPS) {
    const age = t - q.at;
    if (age > 0 && age < 0.75) words(ctx, view, q.word, 20, q.y - age * 8, 14 * Math.min(1, age / 0.08) + 0.01, q.color);
  }
  const say = (text, w, start, end, y) => {
    if (t < start || t > end) return;
    ctx.save();
    ctx.translate(13, y);
    const s = Math.min(1, (t - start) / 0.14);
    ctx.scale(s, s);
    box(ctx, 0, -11, w, 20, "#fff", 1.3, 8);
    sign(ctx, text, w / 2, -0.8, 9, INK);
    ctx.restore();
  };
  say("Uh oh.", 38, 1.6, 2.3, -104);
  say("Growing pains.", 71, 5.45, 7.1, -114);

  // The number everyone cares about, climbing with every pop.
  const done = POPS.reduce((sum, q) => sum + ease((t - q.at) / 0.35), 0) / POPS.length;
  const height = from * (to / from) ** done;
  const y = Math.max(topEdge + 22, -196);
  const mid = W > 170 ? 130 : left + W / 2; // clear of his speech on wide screens
  box(ctx, mid - 37, y - 12, 74, 24, popping ? "#ffd23f" : "#fff6e0", 1.4, 6);
  sign(ctx, formatExact(height), mid, y + 0.8, 16, INK);
  ctx.restore();
}
