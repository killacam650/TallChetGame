// Before the Wedding: the group photo. Chet grows a bit more with every flash.
// Drawn in units of his old height, floor at y = 0.
import { CONFIG } from "./config.js";
import { drawChet, pose } from "./chet.js";
import { INK, box, ink, sign, star, words } from "./paint.js";
import { boing, bubble, clamp, ease, heightSign, jolt, mix } from "./scene.js";

export const length = 9;
const POPS = [
  { at: 2.5, word: "CREEEAK!", x: 16, y: -100, color: "#8fdcff" }, // neck
  { at: 3.45, word: "CRACK!", x: 20, y: -46, color: "#ff9d4d" }, // legs, straight up into the bell
  { at: 4.45, word: "SNAP!", x: 18, y: -84, color: "#ff6b52" }, // neck goes back, torso goes up
  { at: 5.3, word: "FWOOMP!", x: 22, y: -22, color: "#ffd23f" }, // feet
];
const DONG = POPS[1].at + 0.08;
const PHOTO = 6.45;
export const cues = [
  [1.35, "cheese"], [1.9, "uhOh"],
  ...POPS.map((p) => [p.at - 0.1, "flash"]),
  [POPS[0].at, "creeeak"], [POPS[1].at, "crack"], [DONG, "dong"], [POPS[2].at, "snap"], [POPS[3].at, "fwoomp"],
  [6.1, "flash"], [PHOTO, "photo"], [7.3, "sigh"],
];

function bell(ctx, swing) {
  ctx.save();
  ctx.rotate(swing);
  ctx.beginPath(); ctx.arc(0, 15.4, 2.2, 0, 7); ctx.fillStyle = "#c98a1c"; ctx.fill(); ink(ctx, 0.9);
  ctx.beginPath();
  ctx.moveTo(-4, 0); ctx.quadraticCurveTo(-7, 9, -10.5, 13); ctx.lineTo(10.5, 13); ctx.quadraticCurveTo(7, 9, 4, 0); ctx.quadraticCurveTo(0, -4, -4, 0);
  ctx.closePath(); ctx.fillStyle = "#ffcf4d"; ctx.fill(); ink(ctx, 1.2);
  box(ctx, -11, 11.6, 22, 3, "#f0b429", 1, 1.5);
  ctx.restore();
}

/** Bride and groom, about k units per inch. Shared by the scene and the photo. */
function couple(ctx, k, hop, awed) {
  ctx.save();
  ctx.translate(0, -hop);
  ctx.scale(k, k);
  const l = 2.6;
  const head = (x, hair) => {
    ctx.beginPath(); ctx.arc(x, -59, 9.4, 0, 7); ctx.fillStyle = "#f3c3a5"; ctx.fill(); ink(ctx, l);
    ctx.beginPath(); ctx.arc(x, -61, 9.6, Math.PI * 1.02, Math.PI * 1.98); ctx.closePath(); ctx.fillStyle = hair; ctx.fill(); ink(ctx, l);
    ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(x - 3, -58, 1.5, 0, 7); ctx.arc(x + 3, -58, 1.5, 0, 7); ctx.fill();
    ctx.beginPath();
    if (awed) ctx.arc(x, -53, 2.2, 0, 7);
    else ctx.arc(x, -55.4, 3.4, 0.2, Math.PI - 0.2);
    ctx.lineWidth = 1.6; ctx.strokeStyle = INK; awed ? ctx.fill() : ctx.stroke();
  };
  ctx.beginPath(); ctx.moveTo(-18, -69); ctx.lineTo(-37, -6); ctx.lineTo(-10, -14); ctx.closePath(); ctx.fillStyle = "#ffffffcc"; ctx.fill(); ink(ctx, l * 0.7);
  ctx.beginPath(); ctx.moveTo(-22, -50); ctx.lineTo(-8, -50); ctx.lineTo(3, 0); ctx.lineTo(-33, 0); ctx.closePath(); ctx.fillStyle = "#fffaf2"; ctx.fill(); ink(ctx, l);
  box(ctx, 7, -26, 15, 26, "#3b3a55", l, 2);
  box(ctx, 5, -51, 19, 28, "#3b3a55", l, 4);
  ctx.fillStyle = "#fffaf2"; ctx.fillRect(12, -50, 5, 13);
  head(-15, "#b5482f");
  head(14.5, "#1f1b24");
  ctx.restore();
}

function backdrop(ctx, x, y, w, h) {
  ctx.fillStyle = "#bfe6d2";
  ctx.fillRect(x, y, w, h);
}

export function draw(ctx, view, { time: t, from, to }, clock, calm) {
  const { left, right, topEdge, bottom } = view;
  const W = right - left;
  ctx.save();
  if (!calm) jolt(ctx, POPS, t, clock);

  // A sunny garden.
  backdrop(ctx, left - 5, topEdge - 5, W + 10, bottom - topEdge + 10);
  ctx.fillStyle = "#a3d9bd";
  for (let i = -1; i < W / 60 + 1; i++) { ctx.beginPath(); ctx.ellipse(left + i * 60 + 30, -8, 46, 34 + ((i * i * 7) % 16), 0, 0, 7); ctx.fill(); }
  ctx.fillStyle = "#6fbf5e";
  ctx.fillRect(left - 5, -9, W + 10, bottom + 20);
  ctx.fillStyle = "#5fae4f";
  for (let i = 0; i < W / 11 + 1; i++) ctx.fillRect(left + i * 11, 8 + ((i * i * 7) % 30), 4.5, 1.6);
  box(ctx, left - 8, -1, W + 16, 7, "#f3d9c4", 1.1); // path

  // Flower arch, with the bell hanging where nobody could possibly reach it.
  for (const x of [-42, 40]) box(ctx, x - 2.4, -146, 4.8, 146, "#fffaf2", 1.2);
  box(ctx, -47, -150, 92, 6, "#fffaf2", 1.2, 2);
  for (let i = 0; i < 13; i++) { ctx.beginPath(); ctx.arc(-46 + i * 7.5, -147 + Math.sin(i * 2.4) * 2.4, 5, 0, 7); ctx.fillStyle = ["#ff8fb0", "#fff", "#ffcf4d"][i % 3]; ctx.fill(); ink(ctx, 0.9); }
  for (const x of [-42, 40]) for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.arc(x + Math.sin(i * 3) * 2, -136 + i * 13, 3.6, 0, 7); ctx.fillStyle = ["#6fbf5e", "#ff8fb0"][i % 2]; ctx.fill(); ink(ctx, 0.8); }
  ctx.beginPath(); ctx.moveTo(1, -144); ctx.lineTo(1 + (t > DONG ? Math.sin((t - DONG) * 9) * 5 * Math.exp(-(t - DONG)) : 0), -137); ink(ctx, 1.4);
  if (t <= DONG) { ctx.save(); ctx.translate(1, -136); bell(ctx, Math.sin(clock * 2) * 0.05); ctx.restore(); }

  // Chet.
  const x = mix(-64, 0, clamp(t / 1.2));
  const [neck, legs, snap, feet] = POPS.map((p) => boing(t - p.at));
  const popping = POPS.some((p) => t >= p.at && t < p.at + 0.6);
  const p = pose({
    height: from,
    grow: {
      neck: 1 + 6 * neck - 5.6 * snap,
      nearLeg: 1 + 0.29 * legs, farLeg: 1 + 0.29 * legs,
      back: 1 + 0.36 * snap, arms: 1 + 0.36 * snap,
      feet: 1 + 1.1 * feet,
    },
    walk: t < 1.2 ? 0.9 - ((x + 64) * Math.PI) / (47.7 * 0.38 * CONFIG.chet.stride) : 0.9,
    stride: t < 1.2 ? CONFIG.chet.stride : 0.6,
    bonk: t > DONG ? Math.max(0, 1 - (t - DONG) / 0.7) : 0,
    mood: popping ? "yell" : t > DONG + 0.6 && t < POPS[2].at ? "dazed" : t > 1.8 && t < POPS[3].at ? "worry" : t > POPS[3].at && t < 7.2 ? "grit" : "",
    strain: popping ? 0.8 : 0,
  });
  ctx.beginPath(); ctx.ellipse(x, 1.6, 19, 2, 0, 0, 7); ctx.fillStyle = "#33241f33"; ctx.fill();
  ctx.save();
  ctx.translate(x, 0);
  drawChet(ctx, p);
  if (t > DONG) {
    ctx.save();
    ctx.translate(p.head.x + 0.3, p.top - 5);
    bell(ctx, Math.sin((t - DONG) * 15) * 0.3 * Math.exp(-(t - DONG) * 1.4));
    ctx.restore();
    if (t < POPS[2].at) for (let i = 0; i < 4; i++) { const a = clock * 5 + (i * Math.PI) / 2; star(ctx, p.head.x + Math.cos(a) * 16, p.top + 4 + Math.sin(a) * 3, 2.5, a); }
  }
  ctx.restore();

  // The couple, thrown in the air when his feet arrive.
  const k = 100 / from;
  const size = Math.max(k, 0.2);
  const toss = t - POPS[3].at - 0.05;
  const hop = toss > 0 && toss < 0.7 ? Math.sin((toss / 0.7) * Math.PI) * 15 : 0;
  ctx.save();
  ctx.translate(37, 3);
  couple(ctx, size, hop, t > POPS[0].at);
  ctx.restore();
  // Photographer on a box.
  ctx.save();
  ctx.translate(74, 4);
  ctx.scale(size, size);
  box(ctx, -15, -22, 30, 22, "#a8653a", 2.6, 2);
  box(ctx, -8, -50, 16, 28, "#3b3a55", 2.6, 2);
  box(ctx, -10, -74, 20, 28, "#5bb0ff", 2.6, 4);
  ctx.beginPath(); ctx.arc(0, -83, 9.4, 0, 7); ctx.fillStyle = "#a9714b"; ctx.fill(); ink(ctx, 2.6);
  box(ctx, -19, -90, 18, 13, "#2b2a35", 2.4, 2);
  ctx.beginPath(); ctx.arc(-19, -83.5, 5, 0, 7); ctx.fillStyle = "#9fe3ff"; ctx.fill(); ink(ctx, 2);
  ctx.restore();

  for (const q of POPS) {
    const age = t - q.at;
    if (age > 0 && age < 0.75) words(ctx, view, q.word, q.x, q.y - age * 8, 13 * Math.min(1, age / 0.08) + 0.01, q.color);
  }
  bubble(ctx, t, "Say cheese!", 26, -44, 56, 1.35, 2.4);
  bubble(ctx, t, "Not again.", 13, -106, 52, 1.85, 2.45);

  // Flashes: soft and brief.
  for (const at of [...POPS.map((q) => q.at - 0.1), 6.1]) {
    const age = t - at;
    if (age > 0 && age < 0.3) {
      ctx.globalAlpha = (calm ? 0.12 : 0.5) * (1 - age / 0.3);
      ctx.fillStyle = "#fff";
      ctx.fillRect(left - 9, topEdge - 9, W + 18, bottom - topEdge + 18);
      ctx.globalAlpha = 1;
    }
  }

  // The finished photo: a lovely couple and two enormous shoes.
  if (t > PHOTO) {
    const up = ease((t - PHOTO) / 0.4);
    ctx.save();
    ctx.translate(W > 170 ? 84 : left + W / 2 + 8, mix(bottom + 60, -44, up));
    ctx.rotate(0.07);
    box(ctx, -37, -42, 74, 84, "#fffaf2", 1.4, 3);
    ctx.save();
    ctx.beginPath(); ctx.rect(-32, -37, 64, 60); ctx.clip();
    backdrop(ctx, -32, -37, 64, 60);
    ctx.fillStyle = "#6fbf5e"; ctx.fillRect(-32, 9, 64, 20);
    ctx.save();
    ctx.translate(-13, 16);
    ctx.scale(2.1, 2.1);
    drawChet(ctx, p);
    ctx.restore();
    ctx.translate(17, 17);
    couple(ctx, 0.46, 0, false);
    ctx.restore();
    ctx.beginPath(); ctx.rect(-32, -37, 64, 60); ink(ctx, 1.1);
    sign(ctx, "Best day ever!", 0, 32.6, 8, INK);
    ctx.restore();
  }
  heightSign(ctx, view, POPS, t, from, to, popping);
  ctx.restore();
}
