// Level 2's look: a school bus stretched to fit him, full of ordinary-sized
// children. Drawn in units with the floor at y = 0 and up negative.
import { INK, box, ink, sign } from "./paint.js";

const C = {
  yellow: "#ffc62e", yellowDark: "#eaa91a", cream: "#fff3dc", sky: "#a9e4fb", skyTop: "#7fd0f5",
  hill: "#8fd07c", hillDark: "#6fb864", floor: "#66758f", floorDark: "#56647d", road: "#4b4f63",
  roof: "#e2593f", roofDark: "#bd432c", steel: "#e6edf5", steelDark: "#b7c3d3", strap: "#7a5bd0",
};
const SKIN = ["#f3c3a5", "#a9714b", "#e0a47c", "#7d4f35", "#f7d3ba"];
const HAIR = ["#4a2f22", "#e0a13c", "#1f1b24", "#b5482f", "#7d5a3c"];
const TOPS = ["#5bb0ff", "#ff7f8e", "#5fc48a", "#a98be0", "#ff9d4d"];
const pick = (list, n) => list[((n % list.length) + list.length) % list.length];

// In real inches: a seat with a child who has just noticed him.
const SEAT = 44;
function seat(c, n, l, t) {
  const bob = Math.sin(t * 7 + n * 1.7) * 0.9;
  const cheering = n % 3 === 0;
  if (n % 6 !== 5) {
    const x = 21, y = -41 + bob;
    if (cheering) {
      for (const s of [-1, 1]) {
        c.beginPath(); c.moveTo(x + s * 6, y + 15); c.lineTo(x + s * 11, y - 8 + Math.sin(t * 11 + n + s) * 2.4);
        c.strokeStyle = INK; c.lineWidth = 4 + l * 1.6; c.stroke();
        c.strokeStyle = pick(SKIN, n * 3); c.lineWidth = 4; c.stroke();
      }
    }
    box(c, x - 8, y + 8, 16, 26, pick(TOPS, n * 2 + 1), l, 5);
    c.beginPath(); c.arc(x, y, 8.4, 0, 7); c.fillStyle = pick(SKIN, n * 3); c.fill(); ink(c, l);
    c.beginPath(); c.arc(x, y - 1.6, 8.6, Math.PI * 1.02, Math.PI * 1.98); c.closePath(); c.fillStyle = pick(HAIR, n * 2); c.fill(); ink(c, l);
    if (n % 4 === 1) for (const s of [-1, 1]) { c.beginPath(); c.arc(x + s * 9.4, y - 1, 3.4, 0, 7); c.fillStyle = pick(HAIR, n * 2); c.fill(); ink(c, l); }
    c.fillStyle = INK;
    c.beginPath(); c.arc(x - 3, y + 0.6, 1.25, 0, 7); c.arc(x + 3, y + 0.6, 1.25, 0, 7); c.fill();
    c.beginPath(); c.ellipse(x, y + 4.4, cheering ? 2.8 : 1.5, cheering ? 2.4 : 1.8, 0, 0, 7); c.fill();
  } else {
    box(c, 13, -37, 17, 20, "#ff7f8e", l, 5); // a lone backpack
    box(c, 16, -28, 11, 8, "#ffb0bd", l, 2);
  }
  box(c, 0, -34, 9, 30, "#2f8f86", l, 4);
  box(c, 0, -17, 34, 11, "#3bab9f", l, 4);
  box(c, 5, -6, 4, 6, "#445", 0);
  box(c, 27, -6, 4, 6, "#445", 0);
}

export function create() {
  return {};
}

export function draw(ctx, view, scene, { inches, height, time, ceiling }) {
  const { left, right, topEdge, bottom } = view;
  const W = right - left;
  const s = 100 / height;
  const at = (x) => (x - inches) * s;
  const body = (inches * s) % 1e6; // how far the bus itself has slid past
  const repeat = (period, offset, fn) => {
    for (let i = Math.floor((left + offset) / period); i * period - offset < right; i++) fn(i * period - offset, i);
  };

  // The view through the windows, and above the roof.
  ctx.fillStyle = C.skyTop;
  ctx.fillRect(left, topEdge, W, bottom - topEdge);
  ctx.fillStyle = C.sky;
  ctx.fillRect(left, -ceiling, W, ceiling);
  ctx.fillStyle = "#ffffff";
  repeat(150, time * 5, (x, i) => {
    const y = -168 - ((i * 37) % 3) * 13;
    ctx.beginPath();
    for (const [dx, r] of [[0, 9], [11, 12], [24, 8]]) ctx.arc(x + dx, y, r, 0, 7);
    ctx.fill();
  });
  repeat(95, time * 16, (x, i) => {
    ctx.beginPath();
    ctx.ellipse(x, -44, 66, 26 + ((i * 7) % 3) * 6, 0, 0, 7);
    ctx.fillStyle = i % 2 ? C.hill : C.hillDark;
    ctx.fill();
  });
  repeat(58, time * 46, (x, i) => {
    if (i % 3) {
      box(ctx, x - 1.6, -66, 3.2, 26, "#8d5a30", 0.9);
      ctx.beginPath();
      ctx.arc(x, -73, 10, 0, 7);
      ctx.fillStyle = "#58b368";
      ctx.fill();
      ink(ctx, 0.9);
    } else {
      box(ctx, x - 11, -70, 22, 30, pick(TOPS, i), 0.9);
      ctx.beginPath();
      ctx.moveTo(x - 14, -70); ctx.lineTo(x, -83); ctx.lineTo(x + 14, -70); ctx.closePath();
      ctx.fillStyle = C.roof;
      ctx.fill();
      ink(ctx, 0.9);
    }
  });

  // Bus side: panel below, pillars between the windows, trim above.
  const sill = 50, head = 108;
  box(ctx, left - 5, -sill, W + 10, sill, C.yellow, 1.2);
  ctx.fillStyle = C.yellowDark;
  ctx.fillRect(left, -sill * 0.42, W, 2.4);
  ctx.fillRect(left, -sill * 0.42 + 5, W, 2.4);
  repeat(74, body, (x) => {
    ctx.strokeStyle = "#ffffff88";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x + 24, -62); ctx.lineTo(x + 44, -98);
    ctx.stroke();
    box(ctx, x, -head - 1, 10, head - sill + 2, C.yellow, 1.2);
  });
  box(ctx, left - 5, -ceiling, W + 10, ceiling - head, C.cream, 1.2);
  box(ctx, left - 5, -sill - 2.4, W + 10, 3.4, C.steel, 0.9);

  for (let i = Math.floor((left / s + inches) / SEAT) - 1; at(i * SEAT) < right; i++) {
    ctx.save();
    ctx.translate(at(i * SEAT), 0);
    ctx.scale(s, s);
    ctx.lineCap = ctx.lineJoin = "round";
    seat(ctx, i, 0.85 / s, time);
    ctx.restore();
  }

  // Floor, chassis, wheels and road.
  ctx.fillStyle = C.road;
  ctx.fillRect(left, 9, W, bottom);
  ctx.fillStyle = "#ffe9a8";
  repeat(40, time * 90, (x) => ctx.fillRect(x, 46, 20, 2.6));
  box(ctx, left - 5, 7, W + 10, 14, C.yellow, 1.2);
  ctx.fillStyle = INK;
  ctx.fillRect(left, 12.5, W, 2.6);
  repeat(130, body, (x) => {
    ctx.save();
    ctx.translate(x + 60, 25);
    ctx.beginPath(); ctx.arc(0, 0, 13, 0, 7); ctx.fillStyle = "#2b2a35"; ctx.fill(); ink(ctx, 1.2);
    ctx.rotate(time * 7);
    ctx.beginPath(); ctx.arc(0, 0, 6.4, 0, 7); ctx.fillStyle = C.steel; ctx.fill(); ink(ctx, 1);
    ctx.fillStyle = C.steelDark;
    for (let i = 0; i < 4; i++) { ctx.rotate(Math.PI / 2); ctx.fillRect(2, -1, 3, 2); }
    ctx.restore();
  });
  box(ctx, left - 5, 0, W + 10, 8, C.floor, 1.2);
  ctx.fillStyle = C.floorDark;
  repeat(9, body, (x) => ctx.fillRect(x, 1.2, 1.6, 5.8));

  // Roof, with the bus's name along it.
  box(ctx, left - 5, -ceiling - 24, W + 10, 24, C.yellow, 1.3);
  ctx.fillStyle = INK;
  ctx.fillRect(left, -ceiling - 4.6, W, 2.2);
  repeat(170, body, (x) => sign(ctx, "SCHOOL BUS", x + 95, -ceiling - 13.6, 13, INK));
  box(ctx, left - 5, -ceiling - 27, W + 10, 4, C.yellowDark, 1.2);
}

export function drawObstacleBack() {}

/** The part that can hit him. Its lowest edge is exactly the gap. */
export function drawObstacle(ctx, o, x, ceiling, swing = 0) {
  const w = o.width, h = ceiling - o.gap;
  ctx.lineJoin = "round";
  if (o.kind === "roof") {
    // A lowered section of roof with a hazard-striped lip.
    const dy = -Math.abs(swing) * 5;
    box(ctx, x + 0.6, -ceiling, w - 1.2, h - 6 + dy, C.roof, 1.2);
    ctx.fillStyle = C.roofDark;
    for (const rx of [3, w - 4.6]) for (let y = -ceiling + 4; y < -o.gap - 10; y += 8) ctx.fillRect(x + rx, y + dy, 1.7, 1.7);
    if (h > 26) sign(ctx, "LOW", x + w / 2, -ceiling + (h - 7) * 0.36, 7, C.cream);
    if (h > 26) sign(ctx, "ROOF", x + w / 2, -ceiling + (h - 7) * 0.36 + 7.4, 7, C.cream);
    ctx.save();
    ctx.beginPath();
    ctx.rect(x + 0.6, -o.gap - 6.6 + dy, w - 1.2, 6);
    ctx.fillStyle = "#ffd23f";
    ctx.fill();
    ctx.clip();
    ctx.fillStyle = INK;
    for (let i = -6; i < w; i += 7) {
      ctx.beginPath();
      ctx.moveTo(x + i, -o.gap + dy); ctx.lineTo(x + i + 6, -o.gap - 7 + dy); ctx.lineTo(x + i + 9.4, -o.gap - 7 + dy); ctx.lineTo(x + i + 3.4, -o.gap + dy);
      ctx.fill();
    }
    ctx.restore();
    ctx.beginPath();
    ctx.rect(x + 0.6, -o.gap - 6.6 + dy, w - 1.2, 6);
    ink(ctx, 1.2);
    return;
  }
  // Hand rail: a pole from the roof, a bar, and two chunky grab loops.
  box(ctx, x + w / 2 - 1.5, -ceiling, 3, h - 13, C.steel, 1.1);
  box(ctx, x + w / 2 - 3.4, -ceiling, 6.8, 3, C.steelDark, 1, 1);
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.translate(x + w / 2 + side * w * 0.26, -o.gap - 13);
    ctx.rotate(swing * (1 + side * 0.25));
    ctx.beginPath();
    ctx.moveTo(0, 0); ctx.lineTo(0, 5);
    ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.stroke();
    ctx.strokeStyle = C.strap; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, 4.6); ctx.lineTo(2, 11.6); ctx.lineTo(-2, 11.6); ctx.closePath();
    ctx.strokeStyle = INK; ctx.lineWidth = 2.8; ctx.stroke();
    ctx.strokeStyle = C.strap; ctx.lineWidth = 1.2; ctx.stroke();
    ctx.restore();
  }
  box(ctx, x + 0.5, -o.gap - 15.4, w - 1, 4, C.steel, 1.1, 2);
}
