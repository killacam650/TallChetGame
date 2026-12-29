// The opening: Chet ducks out of the bar, has a swig, leaves the bottle and
// strolls home. Drawn in units, floor at y = 0. Also the title backdrop.
import { CONFIG } from "./config.js";
import { drawBottle, drawChet, pose } from "./chet.js";

export const INTRO_LENGTH = 7.7;
// Sounds, by the second they happen.
export const INTRO_CUES = [[0.05, "doorCreak"], [1.4, "stepOut"], [3.62, "glug"], [4.38, "burp"], [4.95, "homeTime"], [5.82, "clink"]];
const INK = "#33241f";
const DOOR = { x: -24, w: 64, h: 66 };
const BIN = { x: 113, w: 20, h: 47 };
const HOME = 172;
const clamp = (x) => Math.min(1, Math.max(0, x));
const ease = (x) => ((x = clamp(x)), x * x * (3 - 2 * x));
const span = (t, a, b) => ease((t - a) / (b - a));

// Where he is, and how far he has walked, at each moment.
const walked = (t) => {
  const go = (a, b, v) => Math.max(0, Math.min(t, b) - a) * v;
  return 6 + go(1.5, 3.1, 38) + go(5, 9, 46);
};

export function introState(t) {
  const x = walked(t);
  const moving = (t > 1.5 && t < 3.1) || t > 5;
  return {
    x,
    beer: t < 5.62,
    options: {
      duck: 0.84 * (span(t, 0.7, 1.35) - span(t, 2.5, 3)),
      walk: -((x - 6) * Math.PI) / (47.7 * 0.38 * CONFIG.chet.stride) + 0.9,
      stride: CONFIG.chet.stride * (moving ? 1 : 0.75),
      swig: span(t, 3.3, 3.65) - span(t, 4.3, 4.6),
      beer: t < 5.62,
    },
  };
}

export function drawBar(ctx, view, t, clock) {
  const { left, right, topEdge, bottom } = view;
  const state = introState(t);
  const cam = state.x - 6;
  const box = (x, y, w, h, color, line = 1.3, r = 0) => {
    ctx.beginPath();
    if (r) ctx.roundRect(x, y, w, h, r);
    else ctx.rect(x, y, w, h);
    ctx.fillStyle = color;
    ctx.fill();
    if (line) {
      ctx.strokeStyle = INK;
      ctx.lineWidth = line;
      ctx.stroke();
    }
  };
  const text = (str, x, y, size, color) => {
    ctx.font = `800 ${size}px ui-rounded, "Arial Rounded MT Bold", system-ui, sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = color;
    ctx.fillText(str, x, y);
  };

  ctx.lineJoin = "round";
  ctx.fillStyle = "#2f3470";
  ctx.fillRect(left, topEdge, right - left, bottom - topEdge);
  ctx.fillStyle = "#fff3c9";
  for (let i = 0; i < 40; i++) {
    const x = left + ((i * 73.7) % (right - left)), y = topEdge + ((i * 41.3) % Math.max(1, -topEdge - 40));
    ctx.fillRect(x, y, 0.9 + (i % 3) * 0.4, 0.9 + (i % 3) * 0.4);
  }
  ctx.beginPath();
  ctx.arc(right - 24, Math.max(topEdge + 40, -172), 12, 0, 7);
  ctx.fillStyle = "#ffe9a8";
  ctx.fill();
  // Far rooftops drift slowly.
  ctx.fillStyle = "#3d4488";
  for (let i = -3; i < 14; i++) {
    const x = i * 46 - cam * 0.35;
    ctx.fillRect(x, -64 - ((i * i * 13) % 42), 38, 120);
  }

  ctx.save();
  ctx.translate(-cam, 0);
  const camLeft = left + cam, camRight = right + cam;
  // Pavement.
  ctx.fillStyle = "#5a5f98";
  ctx.fillRect(camLeft, 0, right - left, bottom);
  box(camLeft - 5, 0, right - left + 10, 7, "#8b90c4", 1.2);
  ctx.fillStyle = "#6d72a8";
  for (let i = Math.floor(camLeft / 30); i * 30 < camRight; i++) ctx.fillRect(i * 30, 0.8, 1, 5.6);

  // The bar.
  box(-400, -150, 484, 150, "#a8503f", 1.4);
  ctx.fillStyle = "#96442f";
  for (let y = 0; y < 14; y++) for (let x = 0; x < 9; x++) if ((x * 7 + y * 5) % 11 < 3) ctx.fillRect(-56 + x * 15 + (y % 2) * 7, -146 + y * 10.5, 10, 4);
  box(-404, -156, 492, 8, "#7c3527", 1.3);
  box(-18, -118, 80, 26, "#2a2340", 1.4, 4);
  const buzz = Math.sin(clock * 23) > -0.96 ? 1 : 0.45;
  ctx.globalAlpha = buzz;
  text("BAR", 22, -104.4, 20, "#ff8fb0");
  ctx.globalAlpha = 1;
  box(56, -62, 20, 26, "#ffd880", 1.2);
  ctx.fillStyle = INK;
  ctx.fillRect(65.5, -62, 1.2, 26);

  // Doorway, warm inside.
  box(DOOR.x - 4, -DOOR.h - 4, DOOR.w + 8, DOOR.h + 4, "#5b2f22", 1.3);
  box(DOOR.x, -DOOR.h, DOOR.w, DOOR.h, "#ffcf6e", 1.2);
  ctx.save();
  ctx.beginPath();
  ctx.rect(DOOR.x, -DOOR.h, DOOR.w, DOOR.h);
  ctx.clip();
  box(DOOR.x + 2, -24, 22, 40, "#b06a36", 1);
  box(DOOR.x, -26, 26, 4, "#d98b4f", 1);
  ctx.restore();

  // Bin and home, further up the street.
  box(BIN.x + 1, -BIN.h + 4, BIN.w - 2, BIN.h - 4, "#4f9d6b", 1.2, 2);
  box(BIN.x - 1, -BIN.h, BIN.w + 2, 6, "#6cbf88", 1.2, 2);
  box(HOME, -150, 260, 150, "#79cfc0", 1.4);
  ctx.beginPath();
  ctx.moveTo(HOME - 14, -148); ctx.lineTo(HOME + 130, -230); ctx.lineTo(HOME + 274, -148); ctx.closePath();
  ctx.fillStyle = "#ef6a4c";
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.4;
  ctx.stroke();
  box(HOME + 30, -70, 44, 70, "#ef6a4c", 1.3);
  box(HOME + 98, -84, 36, 34, "#ffd880", 1.3);
  box(HOME + 34, -92, 36, 13, "#fff3dc", 1.1, 2);
  text("HOME", HOME + 52, -85.2, 9, INK);

  if (!state.beer) {
    const settle = clamp((t - 5.62) / 0.22);
    ctx.save();
    ctx.translate(BIN.x + 9, -BIN.h - 1.6 - Math.sin(settle * Math.PI) * 5);
    drawBottle(ctx, 1, Math.sin(settle * 9) * 0.25 * (1 - settle));
    ctx.restore();
  }

  // Inside the bar he is hidden by the wall above the door, until he ducks.
  const out = clamp((t - 1.35) / 0.3);
  ctx.save();
  if (out < 1) {
    ctx.beginPath();
    ctx.rect(DOOR.x - out * 60, -DOOR.h - out * 60, DOOR.w + out * 120, DOOR.h + out * 60 + 8);
    ctx.clip();
  }
  ctx.translate(state.x, -3 * (1 - out));
  ctx.beginPath();
  ctx.ellipse(0, 0.5, 16, 1.8, 0, 0, 7);
  ctx.fillStyle = "#33241f44";
  ctx.fill();
  drawChet(ctx, pose(state.options));
  ctx.restore();

  if (t > 4.55 && t < 6.2) {
    const pop = Math.min(1, (t - 4.55) / 0.14);
    ctx.save();
    ctx.translate(state.x + 20, -112);
    ctx.scale(pop, pop);
    box(-6, -12, 62, 20, "#fff", 1.3, 8);
    text("Home time.", 25, -1.6, 9.5, INK);
    ctx.restore();
  }
  ctx.restore();
}
