// Level 1's look. Everything here is decoration: the rules live in sim.js.
// Drawn in units with the floor at y = 0 and up negative.
const INK = "#33241f";
const C = {
  wall: "#93dccb", stripe: "#82cfbd", panel: "#5fb7aa", panelDark: "#4ba194", rail: "#fff3dc",
  floor: "#e39a5b", floorDark: "#cb8045", earth: "#a8623a",
  slab: "#fff3dc", attic: "#4d5b8c", atticDark: "#435080",
  door: "#ef6a4c", doorDark: "#cf5238", trim: "#fff3dc", shade: "#ffc93c", bulb: "#fffbe0",
};

const ink = (ctx, w) => {
  ctx.strokeStyle = INK;
  ctx.lineWidth = w;
  ctx.stroke();
};
const box = (ctx, x, y, w, h, color, line = 1.2, r = 0) => {
  ctx.beginPath();
  if (r) ctx.roundRect(x, y, w, h, r);
  else ctx.rect(x, y, w, h);
  ctx.fillStyle = color;
  ctx.fill();
  if (line) ink(ctx, line);
};

// Ordinary-sized things, in real inches. They shrink as Chet grows.
const THINGS = [
  [90, (c, l) => { // sofa
    box(c, 4, -36, 82, 26, "#ff8fa3", l, 6);
    box(c, 0, -24, 16, 22, "#f2708a", l, 6);
    box(c, 74, -24, 16, 22, "#f2708a", l, 6);
    box(c, 14, -20, 62, 14, "#ffb0bd", l, 4);
  }],
  [34, (c, l, t) => { // dog, delighted
    box(c, 4, -17, 22, 11, "#c98d52", l, 5);
    for (const x of [6, 20]) box(c, x, -9, 4, 9, "#c98d52", l);
    box(c, 20, -27, 13, 13, "#c98d52", l, 5);
    box(c, 19, -27, 5, 10, "#8d5a30", l, 2);
    c.fillStyle = INK; c.beginPath(); c.arc(28, -22, 1.4, 0, 7); c.arc(32.5, -19.5, 1.6, 0, 7); c.fill();
    c.beginPath(); c.moveTo(4, -15); c.lineTo(-3, -23 + Math.sin(t * 16) * 4); ink(c, 3.4);
  }],
  [30, (c, l) => { // plant
    for (const [x, y, a] of [[8, -40, -0.6], [15, -48, 0], [22, -40, 0.6]]) {
      c.beginPath(); c.ellipse(x, y, 6, 15, a, 0, 7); c.fillStyle = "#58b368"; c.fill(); ink(c, l);
    }
    box(c, 5, -22, 20, 22, "#ffc93c", l, 2);
  }],
  [30, (c, l) => { // granny with a cup of tea, looking up
    box(c, 5, -44, 20, 40, "#a98be0", l, 7);
    for (const x of [8, 17]) box(c, x, -5, 7, 5, "#5b4a8a", l, 2);
    c.beginPath(); c.arc(15, -51, 8, 0, 7); c.fillStyle = "#f3c3a5"; c.fill(); ink(c, l);
    c.beginPath(); c.arc(14, -57, 7.5, Math.PI, 0); c.arc(8, -61, 4, 0, 7); c.fillStyle = "#eee7f5"; c.fill(); ink(c, l);
    c.fillStyle = INK; c.beginPath(); c.arc(12, -53, 1.2, 0, 7); c.arc(18, -53, 1.2, 0, 7); c.fill();
    c.beginPath(); c.arc(15, -47.5, 1.8, 0, 7); c.fill();
    box(c, 22, -34, 7, 6, "#fff", l, 1);
  }],
  [56, (c, l) => { // television
    box(c, 0, -18, 56, 18, "#c98d52", l, 2);
    box(c, 6, -50, 44, 30, "#3d3a52", l, 4);
    box(c, 10, -46, 30, 22, "#9fe3ff", l * 0.7, 2);
  }],
  [32, (c, l) => { // fridge
    box(c, 0, -66, 32, 66, "#fdf6ea", l, 4);
    c.beginPath(); c.moveTo(0, -44); c.lineTo(32, -44); ink(c, l);
    box(c, 4, -58, 2.5, 9, INK, 0); box(c, 4, -38, 2.5, 14, INK, 0);
    box(c, 15, -36, 9, 8, "#ffc93c", l * 0.6);
  }],
  [26, (c, l, t) => { // cat, unimpressed
    c.beginPath(); c.moveTo(4, -4); c.quadraticCurveTo(-9, -8, -5, -19 + Math.sin(t * 3) * 2); ink(c, 3.2);
    box(c, 3, -17, 15, 17, "#6c6a80", l, 6);
    box(c, 7, -27, 14, 12, "#6c6a80", l, 5);
    c.beginPath(); c.moveTo(8, -25); c.lineTo(9, -31); c.lineTo(13, -27); c.moveTo(15, -27); c.lineTo(19, -31); c.lineTo(20, -25);
    c.fillStyle = "#6c6a80"; c.fill(); ink(c, l);
    c.fillStyle = "#ffe27a"; c.fillRect(10, -23, 3.4, 2); c.fillRect(16, -23, 3.4, 2);
  }],
];
const PICTURES = ["#ffc93c", "#ff8fa3", "#9fb8ff"];

export function createHouse() {
  return { things: [], next: 40, index: 0 };
}

export function drawHouse(ctx, view, scene, { inches, height, time, ceiling }) {
  const { left, right, topEdge, bottom } = view;
  const s = 100 / height; // units per real inch, right now
  const at = (x) => (x - inches) * s; // real-inch position to screen units
  const W = right - left;

  ctx.fillStyle = C.wall;
  ctx.fillRect(left, -ceiling, W, ceiling);
  ctx.fillStyle = C.stripe;
  const period = 24;
  for (let i = Math.floor((left / s + inches) / period); at(i * period) < right; i++)
    ctx.fillRect(at(i * period), -ceiling, 10 * s, ceiling);

  // Family photos, hung for people of normal height.
  for (let i = Math.floor((left / s + inches) / 88) - 1; at(i * 88) < right; i++) {
    const x = at(i * 88 + 30), w = 18 * s, h = 22 * s, y = -74 * s;
    box(ctx, x, y, w, h, C.rail, 1, 1);
    box(ctx, x + w * 0.16, y + h * 0.14, w * 0.68, h * 0.72, PICTURES[((i % 3) + 3) % 3], 0);
    ctx.beginPath();
    ctx.arc(x + w / 2, y + h * 0.48, w * 0.17, 0, 7);
    ctx.fillStyle = "#f3c3a5";
    ctx.fill();
  }

  const panel = 32 * s;
  ctx.fillStyle = C.panel;
  ctx.fillRect(left, -panel, W, panel);
  ctx.fillStyle = C.panelDark;
  for (let i = Math.floor((left / s + inches) / 16); at(i * 16) < right; i++) ctx.fillRect(at(i * 16), -panel, 1.4 * s, panel);
  box(ctx, left - 5, -panel - 3 * s, W + 10, 3.4 * s, C.rail, 0.8);

  // Furniture, people and pets.
  while (at(scene.next) < right + 20) {
    const n = scene.index++;
    const kind = (n * 3 + Math.floor(n / 7) * 2) % THINGS.length;
    scene.things.push({ kind, x: scene.next });
    scene.next += THINGS[kind][0] + height * (0.35 + ((n * 37) % 10) / 22);
  }
  scene.things = scene.things.filter((o) => at(o.x + 100) > left);
  for (const o of scene.things) {
    ctx.save();
    ctx.translate(at(o.x), 0);
    ctx.scale(s, s);
    ctx.lineJoin = ctx.lineCap = "round";
    THINGS[o.kind][1](ctx, 0.85 / s, time);
    ctx.restore();
  }

  // Floor and what's under it.
  ctx.fillStyle = C.earth;
  ctx.fillRect(left, 0, W, bottom);
  box(ctx, left - 5, 0, W + 10, 9, C.floor, 1.3);
  ctx.fillStyle = C.floorDark;
  const plank = 20;
  for (let i = Math.floor((left / s + inches) / plank); at(i * plank) < right; i++) ctx.fillRect(at(i * plank), 1, 0.9, 7.4);

  // Upstairs.
  ctx.fillStyle = C.attic;
  ctx.fillRect(left, topEdge, W, -ceiling - topEdge);
  ctx.fillStyle = C.atticDark;
  for (let i = Math.floor((left / s + inches) / 60); at(i * 60) < right; i++) ctx.fillRect(at(i * 60), topEdge, 9 * s, -ceiling - topEdge);
  box(ctx, left - 5, -ceiling - 6, W + 10, 6, C.slab, 1.3);
}

/** The open door behind him, so the frame reads as a doorway. */
export function drawObstacleBack(ctx, o, x) {
  if (o.kind !== "door") return;
  box(ctx, x + 1.5, -o.gap - 1, o.width - 3, o.gap + 1, "#fff3dc99", 0);
  ctx.beginPath();
  ctx.moveTo(x + o.width - 1, -o.gap);
  ctx.lineTo(x + o.width + 21, -o.gap + 5);
  ctx.lineTo(x + o.width + 21, 0);
  ctx.lineTo(x + o.width - 1, 0);
  ctx.closePath();
  ctx.fillStyle = C.door;
  ctx.fill();
  ink(ctx, 1.1);
  ctx.beginPath();
  ctx.rect(x + o.width + 4, -o.gap + 11, 12, o.gap * 0.34);
  ctx.rect(x + o.width + 4, -o.gap * 0.46, 12, o.gap * 0.34);
  ctx.strokeStyle = C.doorDark;
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x + o.width + 17.5, -o.gap * 0.52, 1.6, 0, 7);
  ctx.fillStyle = C.shade;
  ctx.fill();
  ink(ctx, 0.7);
}

/** The part that can hit him. Its lowest edge is exactly the gap. */
export function drawObstacle(ctx, o, x, ceiling, swing = 0) {
  const w = o.width, h = ceiling - o.gap;
  ctx.lineJoin = "round";
  if (o.kind === "door") {
    const dy = -Math.abs(swing) * 6;
    box(ctx, x + 0.8, -ceiling, w - 1.6, h - 3 + dy, C.door, 1.2);
    ctx.fillStyle = C.doorDark;
    ctx.fillRect(x + w - 3.4, -ceiling + 0.6, 2, h - 5 + dy);
    box(ctx, x + 0.6, -o.gap - 5.4 + dy, w - 1.2, 4.8, C.trim, 1.2, 1);
    return;
  }
  ctx.save();
  ctx.translate(x + w / 2, -ceiling);
  ctx.rotate(swing);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(0, h - 12);
  ink(ctx, 1.5);
  box(ctx, -3, 0, 6, 2.4, C.trim, 1, 1);
  ctx.beginPath();
  ctx.arc(0, h - 3.6, 3, 0, 7);
  ctx.fillStyle = C.bulb;
  ctx.fill();
  ink(ctx, 0.9);
  ctx.beginPath();
  ctx.moveTo(-w * 0.2, h - 13);
  ctx.lineTo(w * 0.2, h - 13);
  ctx.lineTo(w / 2 - 0.6, h - 3.2);
  ctx.lineTo(w / 2 - 0.6, h - 0.6);
  ctx.lineTo(-w / 2 + 0.6, h - 0.6);
  ctx.lineTo(-w / 2 + 0.6, h - 3.2);
  ctx.closePath();
  ctx.fillStyle = C.shade;
  ctx.fill();
  ink(ctx, 1.2);
  ctx.beginPath();
  ctx.moveTo(-w / 2 + 0.6, h - 3.2);
  ctx.lineTo(w / 2 - 0.6, h - 3.2);
  ink(ctx, 0.8);
  ctx.restore();
}

export function drawCoin(ctx, x, y, r, time) {
  const w = r * (0.45 + 0.55 * Math.abs(Math.cos(time * 3.2 + x * 0.02)));
  ctx.beginPath();
  ctx.ellipse(x, -y, w, r, 0, 0, 7);
  ctx.fillStyle = "#ffd23f";
  ctx.fill();
  ink(ctx, 1.1);
  ctx.beginPath();
  ctx.ellipse(x, -y, w * 0.58, r * 0.6, 0, 0, 7);
  ctx.strokeStyle = "#e59f1c";
  ctx.lineWidth = 0.9;
  ctx.stroke();
}
