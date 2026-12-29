// Character design sheet. This page is replaced by the game at stage 2.
import { CONFIG } from "./config.js";
import { LOOK, drawChet, formatHeight, pose } from "./chet.js";

const $ = (id) => document.getElementById(id);
const START = CONFIG.chet.startHeight;

function begin(canvas, ratio) {
  const w = canvas.clientWidth, h = w * ratio, dpr = Math.min(3, devicePixelRatio || 1);
  if (canvas.width !== Math.round(w * dpr)) {
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
  }
  const ctx = canvas.getContext("2d");
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  return { ctx, w, h };
}

// Real-size things beside him: a 6'8" door, a 5'6" person and a 24 ft house.
function scenery(ctx, w, ground, perInch, xs) {
  ctx.fillStyle = "#aee3f5";
  ctx.fillRect(0, 0, w, ground);
  ctx.fillStyle = "#7cc576";
  ctx.fillRect(0, ground, w, 999);
  ctx.save();
  ctx.lineJoin = "round";
  ctx.strokeStyle = LOOK.outline;
  for (const [i, x] of xs.entries()) {
    ctx.save();
    ctx.translate(x, ground);
    ctx.scale(perInch, perInch);
    if (perInch * 288 < ground) {
      ctx.lineWidth = Math.max(4, 1.5 / perInch);
      ctx.fillStyle = ["#fff0cf", "#ffc9b8", "#d9d0ff"][i % 3];
      ctx.fillRect(-190, -170, 380, 170);
      ctx.strokeRect(-190, -170, 380, 170);
      ctx.beginPath();
      ctx.moveTo(-225, -165); ctx.lineTo(0, -288); ctx.lineTo(225, -165); ctx.closePath();
      ctx.fillStyle = "#e2593f"; ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#6b4a3a"; ctx.fillRect(-20, -80, 40, 80);
    } else {
      ctx.lineWidth = Math.max(1, 1.5 / perInch);
      ctx.fillStyle = "#8ecde3";
      ctx.fillRect(-18, -80, 36, 80);
      ctx.strokeStyle = "#5d9fb8";
      ctx.strokeRect(-18, -80, 36, 80);
    }
    ctx.restore();
  }
  ctx.restore();
}

function figure(ctx, x, ground, tallPx, options) {
  ctx.save();
  ctx.translate(x, ground);
  ctx.fillStyle = "#33241f33";
  ctx.beginPath();
  ctx.ellipse(0, 0, tallPx * 0.16, tallPx * 0.012, 0, 0, 7);
  ctx.fill();
  ctx.scale(tallPx / 100, tallPx / 100);
  drawChet(ctx, pose(options));
  ctx.restore();
}

function sheet(id, height) {
  const { ctx, w, h } = begin($(id), 0.98);
  const ground = h * 0.88, tall = h * 0.66;
  scenery(ctx, w, ground, tall / height, height > 1000 ? [w * 0.34, w * 0.95] : [w * 0.16]);
  ctx.textAlign = "center";
  ctx.font = `600 ${Math.max(13, w * 0.032)}px ui-rounded, "Arial Rounded MT Bold", system-ui, sans-serif`;
  [["Standing", 0.12, 0], ["Half-ducked", 0.39, 0.5], ["Fully ducked", 0.7, 1]].forEach(([name, x, duck]) => {
    figure(ctx, w * x, ground, tall, { height, duck });
    ctx.fillStyle = LOOK.outline;
    ctx.fillText(name, w * x, h * 0.96);
  });
}

// A still from the planned opening: strolling out of the bar, beer in hand.
function bar() {
  const { ctx, w, h } = begin($("bar"), 0.98);
  const ground = h * 0.92, tall = h * 0.72, u = tall / 100;
  ctx.fillStyle = "#3a3f73";
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = "#ffe9a8";
  ctx.beginPath(); ctx.arc(w * 0.88, h * 0.13, 16 * u / 2, 0, 7); ctx.fill();
  ctx.fillStyle = "#565b8c";
  ctx.fillRect(0, ground, w, h);
  ctx.strokeStyle = LOOK.outline;
  ctx.lineWidth = 1.4 * u;
  const box = (x, y, bw, bh, color) => {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, bw, bh);
    ctx.strokeRect(x, y, bw, bh);
  };
  const wall = w * 0.62;
  box(-9, h * 0.05, wall + 9, ground - h * 0.05, "#a4503c");
  box(w * 0.1, ground - 86 * u, 40 * u, 86 * u, "#ffc861"); // open doorway, too low for him
  box(w * 0.1 - 13 * u, ground - 86 * u, 13 * u, 86 * u, "#6b3a2a"); // open door
  box(w * 0.08, h * 0.085, wall - w * 0.13, 17 * u, "#2a2340");
  ctx.fillStyle = "#ff8fb0";
  ctx.textAlign = "center";
  ctx.font = `800 ${13 * u}px ui-rounded, "Arial Rounded MT Bold", system-ui, sans-serif`;
  ctx.fillText("BAR", w * 0.08 + (wall - w * 0.13) / 2, h * 0.085 + 13.2 * u);
  figure(ctx, w * 0.66, ground, tall, { beer: true, walk: 0.5 });
}

const live = { duck: 0, walk: 0, held: false, last: 0 };
const hold = (on) => {
  live.held = on;
  $("duck").classList.toggle("on", on);
};
$("duck").addEventListener("pointerdown", (e) => {
  $("duck").setPointerCapture(e.pointerId);
  hold(true);
});
for (const type of ["pointerup", "pointercancel", "lostpointercapture"]) $("duck").addEventListener(type, () => hold(false));
$("duck").addEventListener("contextmenu", (e) => e.preventDefault());
addEventListener("keydown", (e) => {
  if (e.code === "Space") { e.preventDefault(); hold(true); }
});
addEventListener("keyup", (e) => { if (e.code === "Space") hold(false); });
addEventListener("blur", () => hold(false));

function frame(now) {
  const dt = Math.min(0.05, (now - live.last) / 1000);
  live.last = now;
  live.duck = Math.min(1, Math.max(0, live.duck + (live.held ? dt / 0.6 : -dt / 0.25)));
  live.walk -= dt * 6;
  const height = START * (3600 / START) ** Number($("height").value);
  $("tall").textContent = formatHeight(height);
  const { ctx, w, h } = begin($("live"), 0.98);
  const ground = h * 0.92, tall = h * 0.84;
  scenery(ctx, w, ground, tall / height, [w * 0.2, w * 0.85]);
  figure(ctx, w * 0.5, ground, tall, { height, duck: live.duck, walk: live.walk });
  requestAnimationFrame(frame);
}

function sheets() {
  sheet("start", START);
  sheet("giant", 3600);
  bar();
}
addEventListener("resize", sheets);
sheets();
requestAnimationFrame(frame);
