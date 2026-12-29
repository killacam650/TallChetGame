// Level 4's look: San Francisco at more or less true scale, far below him.
// Drawn in units with the street at y = 0 and up negative.
import { chatter, makeCrowd, person, pick } from "./crowd.js";
import { INK, box, ink, sign } from "./paint.js";

const C = {
  skyTop: "#55b8e8", sky: "#ffe2b8", hill: "#7fc4a4", hillDark: "#69b092", tower: "#a9c3d6", towerDark: "#93b0c6",
  orange: "#e2512f", orangeDark: "#b83a20", street: "#565a6e", line: "#ffd23f", walk: "#cfd3dd",
  earth: "#8a5a44", earthDark: "#774a37", tunnel: "#3a3346", fog: "#f3f7fb", white: "#fffaf2", glass: "#9fe3ff",
};
const PAINTS = ["#ff9fb0", "#8fd6c4", "#ffd27a", "#a9b8f2", "#f7a072", "#c7e08a"];
const poly = (c, pts, color, l) => {
  c.beginPath();
  for (const [x, y] of pts) c.lineTo(x, y);
  c.closePath();
  c.fillStyle = color;
  c.fill();
  if (l) ink(c, l);
};
const disc = (c, x, y, r, color, l) => {
  c.beginPath(); c.arc(x, y, r, 0, 7); c.fillStyle = color; c.fill();
  if (l) ink(c, l);
};

// ---- Real things, in inches ------------------------------------------------
/** A painted Victorian, four storeys up. */
const house = (c, n, l) => {
  const wall = pick(PAINTS, n * 5), h = 390 + ((n * 47) % 4) * 26;
  box(c, 6, -h, 288, h, wall, l);
  poly(c, [[-4, -h], [150, -h - 130], [304, -h]], "#6b5a7a", l);
  poly(c, [[52, -h - 6], [150, -h - 92], [248, -h - 6]], C.white, l);
  disc(c, 150, -h - 36, 17, C.glass, l);
  box(c, 24, -h + 24, 136, h - 150, C.white, l);
  for (let y = -h + 42; y < -190; y += 116) for (const x of [36, 98]) box(c, x, y, 48, 78, C.glass, l);
  for (let y = -h + 42; y < -190; y += 116) box(c, 196, y, 62, 78, C.glass, l);
  box(c, 34, -106, 116, 106, "#6b5a7a", l);
  box(c, 200, -118, 58, 118, "#8d4f33", l);
};
const shop = (name, color) => (c, n, l) => {
  box(c, 6, -300, 348, 300, color, l);
  box(c, 24, -276, 312, 84, C.white, l, 10);
  c.font = "800 62px system-ui, sans-serif"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillStyle = INK;
  c.fillText(name, 180, -232);
  for (let i = 0; i < 6; i++) box(c, 18 + i * 54, -180, 54, 34, i % 2 ? C.white : C.orange, l);
  box(c, 30, -128, 180, 92, C.glass, l);
  box(c, 240, -132, 84, 132, "#6b5a7a", l);
};
const houses = makeCrowd([
  [300, house], [300, house], [360, shop("BURRITO", "#8fd6c4")], [300, house], [300, house], [300, house],
  [360, shop("$9 TOAST", "#ffd27a")], [300, house], [300, house], [360, shop("AI GYM", "#a9b8f2")], [300, house],
], { steps: 1, loop: 1, tall: 640 });

const walker = [70, (c, n, l, t) => { c.translate(35, 0); person(c, n * 7 + 2, l * 0.6, t); }];
const tree = [150, (c, n, l) => {
  box(c, 66, -110, 18, 110, "#8d5a3b", l);
  for (const [x, y, r] of [[48, -132, 44], [104, -138, 42], [76, -178, 46]]) disc(c, x, y, r, "#5fb36a", l);
}];
const driverless = [240, (c, n, l, t) => { // nobody is driving it, and it shows
  const dx = Math.sin(t * 2.7) * 9;
  c.translate(dx, 0);
  poly(c, [[20, -20], [22, -48], [64, -52], [88, -82], [160, -82], [188, -50], [212, -44], [212, -20]], C.white, l);
  poly(c, [[76, -52], [94, -74], [154, -74], [174, -52]], C.glass, l * 0.7);
  box(c, 108, -98, 30, 16, INK, l, 5);
  for (const x of [58, 176]) disc(c, x, -18, 17, "#3a3346", l);
}];
const cableCar = [400, (c, n, l, t) => {
  for (const x of [66, 350]) { c.save(); c.translate(x, -28); person(c, n + x, l * 0.6, t); c.restore(); }
  box(c, 30, -132, 340, 18, "#ffd27a", l, 8);
  box(c, 96, -116, 208, 92, "#8b2f3a", l);
  for (let i = 0; i < 4; i++) box(c, 108 + i * 48, -106, 38, 44, C.glass, l);
  for (const x of [40, 356]) box(c, x, -116, 7, 92, C.white, l * 0.7);
  box(c, 26, -34, 348, 16, "#ffd27a", l);
  for (const x of [120, 280]) disc(c, x, -13, 13, "#3a3346", l);
}];
const seaLions = [250, (c, n, l, t) => {
  box(c, 6, -20, 238, 14, "#a8713f", l);
  for (const [x, i] of [[60, 0], [150, 1]]) {
    const nod = Math.sin(t * 5.4 + i * 2) * 5;
    c.beginPath(); c.moveTo(x - 46, -22); c.quadraticCurveTo(x - 6, -34, x + 8, -70 + nod); c.quadraticCurveTo(x + 24, -92 + nod, x + 44, -74 + nod);
    c.quadraticCurveTo(x + 50, -30, x + 34, -22); c.closePath(); c.fillStyle = "#8a6a55"; c.fill(); ink(c, l);
    disc(c, x + 26, -76 + nod, 3.5, INK);
  }
}];
const street = makeCrowd([
  walker, tree, walker, walker, cableCar, walker, tree, driverless, walker, walker, walker, tree, seaLions,
  walker, tree, walker, driverless, walker, walker, tree, walker,
], { steps: 6, loop: Math.PI / 2.7, tall: 235 });

const CHAT = ["$4,000 for a studio!", "He's in the bike lane!", "Should've worn layers.", "We're pre-revenue.", "He's blocking my wifi.", "Can he see Oakland?", "Is he a startup?", "Watch the sourdough!"];
const SHRUGS = ["Meh. That's nothing.", "Did you feel that?", "Barely a 3.", "Rent's still due."];
export const twists = { quake: { start: "EARTHQUAKE!", end: "JUST A LITTLE ONE!", sounds: ["quake", "phew"] } };

export function create(height) {
  return { chat: [], next: height * 0.5, said: 0 };
}

export function draw(ctx, view, scene, { inches, height, time, ceiling, quake = 0, detail }) {
  const { left, right, topEdge, bottom } = view;
  const W = right - left, s = 100 / height;
  const slid = (inches * s) % 1e6;
  const repeat = (period, offset, fn) => {
    for (let i = Math.floor((left + offset) / period) - 1; i * period - offset < right; i++) fn(i * period - offset, i);
  };
  const air = ctx.createLinearGradient(0, -200, 0, -20);
  air.addColorStop(0, C.skyTop);
  air.addColorStop(1, C.sky);
  ctx.fillStyle = air;
  ctx.fillRect(left, topEdge, W, -topEdge);

  // The skyline, sinking as he grows.
  const far = Math.min(1, 26 / Math.sqrt(height));
  repeat(430, slid * 0.1 + 40, (x) => {
    ctx.save();
    ctx.translate(x, -14);
    ctx.scale(far, far);
    // A hill with the big three-pronged aerial on it.
    ctx.beginPath(); ctx.ellipse(70, 30, 120, 92, 0, Math.PI, 0); ctx.fillStyle = C.hill; ctx.fill();
    ctx.beginPath(); ctx.ellipse(180, 30, 100, 62, 0, Math.PI, 0); ctx.fillStyle = C.hillDark; ctx.fill();
    ctx.lineWidth = 2.2;
    for (const [color, dash] of [[C.white, []], [C.orange, [9, 9]]]) {
      ctx.strokeStyle = color;
      ctx.setLineDash(dash);
      for (const dx of [-9, 0, 9]) { ctx.beginPath(); ctx.moveTo(70 + dx, -58); ctx.lineTo(70 + dx * 0.55, -92); ctx.lineTo(70 + dx, -142); ctx.stroke(); }
    }
    ctx.setLineDash([]);
    ctx.fillStyle = C.orange; ctx.fillRect(62, -94, 16, 3); ctx.fillRect(60, -122, 20, 3);
    // Downtown.
    for (const [bx, bw, bh, dark] of [[262, 26, 88, 1], [284, 24, 124, 0], [344, 28, 104, 1], [370, 24, 72, 0], [392, 26, 94, 1]]) { ctx.fillStyle = dark ? C.towerDark : C.tower; ctx.fillRect(bx, -bh, bw, bh + 20); }
    ctx.beginPath(); ctx.moveTo(306, 20); ctx.lineTo(326, -196); ctx.lineTo(346, 20); ctx.fillStyle = C.white; ctx.fill();
    ctx.beginPath(); ctx.roundRect(236, -166, 28, 190, [14, 14, 0, 0]); ctx.fillStyle = "#8fb4cf"; ctx.fill();
    ctx.fillStyle = "#ffffff66";
    for (let i = 0; i < 7; i++) { ctx.fillRect(240, -140 + i * 18, 20, 5); ctx.fillRect(348, -94 + i * 14, 20, 4); }
    ctx.restore();
  });

  // The city at his feet.
  const rattle = quake * Math.sin(time * 47) * 0.7;
  ctx.save();
  ctx.translate(0, rattle);
  houses(ctx, scene, view, { inches: inches * 0.9, s, time, line: Math.min(0.55 / s, 11), detail });
  ctx.restore();
  ctx.save();
  ctx.translate(0, -Math.abs(rattle) * 1.4);
  street(ctx, scene, view, { inches, s, time, line: Math.min(0.4 / s, 5), detail });
  ctx.restore();
  chatter(ctx, scene, view, quake > 0.5 ? SHRUGS : CHAT, { inches, height });

  // Road, then the train running underneath it.
  ctx.fillStyle = C.earth;
  ctx.fillRect(left, 8, W, bottom);
  ctx.fillStyle = C.earthDark;
  repeat(17, slid, (x, i) => ctx.fillRect(x, 13 + ((i * i * 7) % 27), 6, 2));
  box(ctx, left - 5, 0, W + 10, 10, C.street, 1.2);
  ctx.fillStyle = C.walk;
  ctx.fillRect(left, 0.6, W, 1.7);
  ctx.fillStyle = C.line;
  repeat(20, slid, (x) => ctx.fillRect(x, 5.4, 10, 1.3));
  box(ctx, left - 5, 17, W + 10, 13, C.tunnel, 1.2);
  const gone = W + 190, train = right - ((time * 62) % gone);
  for (let i = 0; i < 4; i++) {
    const x = train + i * 34;
    if (x > right || x + 33 < left) continue;
    box(ctx, x, 19, 32.6, 9, "#dfe8f7", 0.9, i ? 1.5 : [6, 1.5, 1.5, 1.5]);
    ctx.fillStyle = "#4c8fd6"; ctx.fillRect(x + 0.6, 25, 31.4, 1.6);
    for (let j = 0; j < 4; j++) box(ctx, x + 5 + j * 6.6, 20.6, 4.6, 3.4, C.line, 0.6);
  }
}

/** The fog rolls in over everything hanging from it. */
export function drawOver(ctx, { left, right }, { inches, height, time, ceiling }) {
  const slid = ((inches * 100) / height) * 0.55 + time * 3;
  const puffs = (period, offset, y, r) => {
    ctx.beginPath();
    for (let i = Math.floor((left + offset) / period) - 1; i * period - offset < right + r; i++) {
      const x = i * period - offset, size = r + ((i * i * 7) % 5);
      ctx.moveTo(x + size, y);
      ctx.arc(x, y, size, 0, 7);
    }
  };
  // Outline first, then fill, so the puffs join into one bank.
  for (const [w, color] of [[2.4, INK], [0, C.fog]])
    for (const [period, shift, y, r] of [[19, 0, -ceiling - 12, 11], [23, 9, -ceiling - 23, 12]]) {
      puffs(period, slid + shift, y, r);
      ctx.fillStyle = color;
      ctx.fill();
      if (w) { ctx.strokeStyle = color; ctx.lineWidth = w; ctx.stroke(); }
    }
  // It has a face. Locals call it Karl.
  for (let i = Math.floor((left + slid) / 250) - 1; i * 250 - slid < right; i++) {
    const x = i * 250 - slid + 90, y = -ceiling - 17;
    ctx.beginPath(); ctx.arc(x - 6, y, 2.6, 0.2, Math.PI - 0.2); ctx.moveTo(x + 8.6, y + 0.5); ctx.arc(x + 6, y, 2.6, 0.2, Math.PI - 0.2);
    ink(ctx, 1.1);
    ctx.beginPath(); ctx.ellipse(x, y + 6.4, 2.6, 1.6 + Math.sin(time * 1.6) * 0.8, 0, 0, 7); ctx.fillStyle = INK; ctx.fill();
    ctx.fillStyle = "#ff9fb088"; ctx.beginPath(); ctx.arc(x - 11, y + 4.4, 2.2, 0, 7); ctx.arc(x + 11, y + 4.4, 2.2, 0, 7); ctx.fill();
  }
}

export function ticket(ctx) {
  box(ctx, -7, -8.5, 14, 17, C.white, 1, 1);
  ctx.fillStyle = C.orange; ctx.fillRect(-6.5, -8, 13, 4.6);
  sign(ctx, "$97", 0, 0.8, 5.6, INK);
  ctx.fillStyle = "#33241f66"; ctx.fillRect(-4.6, 4.4, 9.2, 0.9); ctx.fillRect(-4.6, 6.2, 6, 0.9);
}
/** Nobody parks for free in this town. */
export const finale = { length: 2.4, catchAt: 0.85, sound: "ticket", shout: "PARKING TICKET!" };
export function drawFinale(ctx, view, hand, age, time) {
  const f = Math.min(1, age / finale.catchAt);
  ctx.save();
  ctx.translate(view.right + 10 + (hand.x + 3 - view.right - 10) * f, -112 + (hand.y + 6 + 112) * f + Math.sin(f * 12) * 7 * (1 - f));
  ctx.rotate(f < 1 ? Math.sin(time * 13) * 0.6 : 0.14);
  ticket(ctx);
  ctx.restore();
}

export function drawObstacleBack() {}

const ADS = ["AI", "AI 2", "B2B", "AI AI"];
/** The part that can hit him. Its lowest edge is exactly the gap. */
export function drawObstacle(ctx, o, x, ceiling, swing = 0, time = 0) {
  const w = o.width, h = ceiling - o.gap, up = -8; // cables start inside the fog
  ctx.save();
  ctx.lineJoin = ctx.lineCap = "round";
  if (o.kind === "copter" || o.kind === "blimp") {
    ctx.translate(x + w / 2, -o.gap - 8);
    ctx.rotate(swing * 1.4);
    if (o.kind === "copter") {
      poly(ctx, [[1, -4], [w * 0.5 + 9, -5.6], [w * 0.5 + 9, -3.8], [1, 2]], "#ffd23f", 1);
      ctx.beginPath(); ctx.arc(w * 0.5 + 9, -5, 3.4, time * 30, time * 30 + 4); ink(ctx, 0.9);
      ctx.beginPath(); ctx.moveTo(-3, 4); ctx.lineTo(-3.6, 7); ctx.moveTo(3, 4); ctx.lineTo(3.6, 7); ink(ctx, 1.1);
      box(ctx, -w / 2, 6.4, w, 1.6, "#3a3346", 0);
      ctx.beginPath(); ctx.ellipse(0, -1, w / 2, 6, 0, 0, 7); ctx.fillStyle = "#ffd23f"; ctx.fill(); ink(ctx, 1.2);
      ctx.beginPath(); ctx.moveTo(-w / 2 + 0.6, -1.4); ctx.quadraticCurveTo(-w * 0.34, -6, -1.6, -6); ctx.lineTo(-1.6, -1.4); ctx.closePath(); ctx.fillStyle = C.glass; ctx.fill(); ink(ctx, 0.9);
      sign(ctx, "NEWS", 0.4, 1.7, 3.5, INK);
      ctx.beginPath(); ctx.moveTo(0, -7); ctx.lineTo(0, -10); ink(ctx, 1.3);
      const r = w * (0.35 + 0.6 * Math.abs(Math.cos(time * 26)));
      ctx.beginPath(); ctx.moveTo(-r, -10); ctx.lineTo(r, -10); ink(ctx, 1.6);
    } else {
      box(ctx, -3.6, 4, 7.2, 3.9, "#6b5a7a", 0.9, 1.2);
      poly(ctx, [[w * 0.2, -4], [w * 0.5 + 1, -8.4], [w * 0.5 + 1, 6], [w * 0.2, 2]], C.orange, 1);
      ctx.beginPath(); ctx.ellipse(0, -1, w / 2, 5.7, 0, 0, 7); ctx.fillStyle = C.white; ctx.fill(); ink(ctx, 1.2);
      const ad = pick(ADS, Math.round(o.x / 7));
      sign(ctx, ad, -0.8, -0.7, ad.length > 3 ? 4.4 : 5.8, C.orangeDark);
    }
    ctx.restore();
    return;
  }
  ctx.translate(x + w / 2, -ceiling);
  ctx.rotate(swing * (o.kind === "bridge" ? 0.25 : 1));
  if (o.kind === "bridge") {
    // A stretch of the Golden Gate, hanging by its own cables.
    for (const dx of [-0.42, -0.14, 0.14, 0.42]) { ctx.beginPath(); ctx.moveTo(dx * w, up); ctx.lineTo(dx * w, h - 12); ctx.lineWidth = 2; ctx.strokeStyle = INK; ctx.stroke(); ctx.lineWidth = 0.9; ctx.strokeStyle = C.orange; ctx.stroke(); }
    for (const [dx, color] of [[-0.3, "#5bb0ff"], [0.1, "#ffd23f"]]) box(ctx, dx * w, h - 15.4, 4.6, 2.8, color, 0.8, 1);
    box(ctx, -w / 2 + 0.6, h - 12.8, w - 1.2, 3.4, C.orange, 1.1);
    box(ctx, -w / 2 + 0.6, h - 3, w - 1.2, 2.4, C.orange, 1.1);
    ctx.beginPath();
    const n = 4, c = (w - 3) / n;
    for (let i = 0; i < n; i++) { const a = -w / 2 + 1.5 + i * c; ctx.moveTo(a, h - 9); ctx.lineTo(a + c / 2, h - 3.4); ctx.lineTo(a + c, h - 9); }
    ctx.lineWidth = 2.4; ctx.strokeStyle = INK; ctx.stroke();
    ctx.lineWidth = 1.1; ctx.strokeStyle = C.orange; ctx.stroke();
  } else {
    // A crane has somebody's portable toilet.
    ctx.beginPath(); ctx.moveTo(0, up); ctx.lineTo(0, h - 21); ink(ctx, 1.4);
    ctx.beginPath(); ctx.moveTo(-w * 0.36, h - 15.6); ctx.lineTo(0, h - 21); ctx.lineTo(w * 0.36, h - 15.6); ink(ctx, 1);
    box(ctx, -2, h - 24, 4, 4, C.line, 0.9, 1);
    box(ctx, -w / 2 + 0.6, h - 14.6, w - 1.2, 14, "#3fa7d6", 1.1, 1);
    box(ctx, -w / 2 + 0.1, h - 16.4, w - 0.2, 2.6, C.white, 1, 1);
    box(ctx, -w * 0.3, h - 12.6, w * 0.6, 11.6, "#8fd6f2", 0.9);
    ctx.beginPath(); ctx.arc(0, h - 9, 1.7, 0.6, 5.4); ctx.closePath(); ctx.fillStyle = INK; ctx.fill();
    box(ctx, w * 0.12, h - 5.6, 1.5, 1.5, C.orange, 0.4);
  }
  ctx.restore();
}
