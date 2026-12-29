// Level 3's look: a marquee reception with ordinary-sized guests underfoot.
// Drawn in units with the floor at y = 0 and up negative.
import { INK, box, ink, sign } from "./paint.js";

const C = {
  night: "#2b2452", wall: "#8a4f86", wallDark: "#7a4377", blush: "#f6b3c6", blushDark: "#e996af",
  roof: "#fff1e6", roofStripe: "#f6b3c6", gold: "#ffcf4d", white: "#fffaf2",
  floorA: "#f3d9c4", floorB: "#b9788f", edge: "#7b4a5f", grass: "#3f7f5b", grassDark: "#34704f",
  teal: "#1f9c96", tealDark: "#177c78", steel: "#dfe8f7",
};
const SKIN = ["#f3c3a5", "#a9714b", "#e0a47c", "#7d4f35", "#f7d3ba"];
const HAIR = ["#4a2f22", "#e0a13c", "#1f1b24", "#b5482f", "#8f8f9d"];
const OUTFIT = ["#5bb0ff", "#ff7f8e", "#5fc48a", "#ffb03b", "#a98be0", "#ff9d4d"];
const pick = (list, n) => list[((n % list.length) + list.length) % list.length];

// ---- Guests, in real inches ------------------------------------------------
function person(c, n, l, t, { outfit = pick(OUTFIT, n), dress = n % 2 === 0, arms = n % 3, veil = false, hair = pick(HAIR, n * 3) } = {}) {
  const hop = Math.abs(Math.sin(t * 5.4 + n * 1.9)) * 4, y = -hop;
  const skin = pick(SKIN, n * 2);
  const limb = (x1, y1, x2, y2) => {
    c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2);
    c.strokeStyle = INK; c.lineWidth = 5 + l * 1.7; c.stroke();
    c.strokeStyle = skin; c.lineWidth = 5; c.stroke();
  };
  const wave = Math.sin(t * 10.8 + n) * 4;
  if (veil) { c.beginPath(); c.moveTo(-6, y - 70); c.lineTo(-19, y - 14); c.lineTo(6, y - 20); c.closePath(); c.fillStyle = "#ffffffcc"; c.fill(); ink(c, l * 0.7); }
  if (arms) { limb(-7, y - 45, -17, y - 62 + wave); limb(7, y - 45, 17, y - 62 - wave); }
  else { limb(-7, y - 45, -15, y - 30); limb(7, y - 45, 15, y - 33 + wave); }
  if (dress) {
    c.beginPath(); c.moveTo(-7, y - 50); c.lineTo(7, y - 50); c.lineTo(veil ? 19 : 13, y - 5); c.lineTo(veil ? -19 : -13, y - 5); c.closePath();
    c.fillStyle = outfit; c.fill(); ink(c, l);
  } else {
    box(c, -7, y - 26, 14, 24, "#3b3a55", l, 2);
    box(c, -9, y - 51, 18, 27, outfit, l, 4);
    c.fillStyle = C.white; c.fillRect(-2.4, y - 50, 4.8, 13);
  }
  c.beginPath(); c.arc(0, y - 60, 9, 0, 7); c.fillStyle = skin; c.fill(); ink(c, l);
  c.beginPath(); c.arc(0, y - 62, 9.2, Math.PI * 1.02, Math.PI * 1.98); c.closePath(); c.fillStyle = hair; c.fill(); ink(c, l);
  c.fillStyle = INK; c.beginPath(); c.arc(-3, y - 59, 1.4, 0, 7); c.arc(3, y - 59, 1.4, 0, 7); c.arc(0, y - 55, 1.9, 0, 7); c.fill();
}
const guest = (c, n, l, t) => { c.translate(21, 0); person(c, n, l, t); };

// [width, drawing]. The whole line repeats for ever.
const PARTY = [
  [42, guest], [42, guest],
  [96, (c, n, l) => { // dinner table
    c.beginPath(); c.ellipse(46, -29, 42, 7, 0, 0, 7); c.fillStyle = C.white; c.fill(); ink(c, l);
    c.beginPath(); c.moveTo(4, -29); c.lineTo(9, -1); c.lineTo(83, -1); c.lineTo(88, -29); c.quadraticCurveTo(46, -18, 4, -29); c.fillStyle = "#fbe7dc"; c.fill(); ink(c, l);
    box(c, 40, -48, 12, 18, "#9fd8ff", l, 2);
    for (const [x, y, f] of [[38, -54, "#ff8fb0"], [54, -54, "#ff8fb0"], [46, -60, "#ffcf4d"]]) { c.beginPath(); c.arc(x, y, 7, 0, 7); c.fillStyle = f; c.fill(); ink(c, l); }
  }],
  [42, guest],
  [74, (c, n, l, t) => { // the happy couple
    c.save(); c.translate(22, 0); person(c, 4, l, t, { outfit: C.white, dress: true, arms: 1, veil: true, hair: "#b5482f" }); c.restore();
    c.save(); c.translate(56, 0); person(c, 7, l, t, { outfit: "#3b3a55", dress: false, arms: 1, hair: "#1f1b24" }); c.restore();
  }],
  [42, guest], [42, guest],
  [66, (c, n, l) => { // cake
    box(c, 4, -28, 52, 28, "#fbe7dc", l, 2);
    for (const [x, y, w] of [[10, -44, 40], [16, -60, 28], [22, -74, 16]]) { box(c, x, y, w, 16, C.white, l, 3); c.fillStyle = "#ff9fc0"; c.fillRect(x + 2, y + 10, w - 4, 3); }
    c.fillStyle = "#e2593f"; c.beginPath(); c.arc(28, -78, 3.4, 0, 7); c.arc(33, -78, 3.4, 0, 7); c.fill();
  }],
  [42, guest], [42, guest],
  [118, (c, n, l, t) => { // open bar
    for (let i = 0; i < 6; i++) box(c, 12 + i * 15, -88, 7, 17, pick(["#2f8f4e", "#ffcf4d", "#e2593f"], i), l, 2);
    box(c, 4, -72, 104, 5, "#a8653a", l);
    c.save(); c.translate(56, 0); person(c, 3, l, t, { outfit: C.white, dress: false, arms: 0 }); c.restore();
    box(c, 0, -40, 112, 40, "#8d4f33", l, 3);
    box(c, -4, -45, 120, 7, "#c98d52", l, 2);
    c.font = "800 19px system-ui, sans-serif"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillStyle = C.gold; c.fillText("OPEN BAR", 56, -18);
  }],
  [42, guest], [42, guest], [42, guest],
  [84, (c, n, l, t) => { // DJ
    c.save(); c.translate(40, -10); person(c, 11, l, t, { outfit: "#ff7f8e", dress: false, arms: 2 }); c.restore();
    box(c, 6, -40, 68, 40, "#3d3a62", l, 4);
    for (const x of [22, 58]) { c.beginPath(); c.arc(x, -20, 10 + Math.sin(t * 21.6) * 1.2, 0, 7); c.fillStyle = "#ff9fc0"; c.fill(); ink(c, l); }
  }],
];
const LINE = PARTY.reduce((sum, [w]) => sum + w, 0);
const CHAT = ["So when's yours?", "Is that Chet?", "Same shirt again?", "Down in front!", "I love this song!", "Fifth one this year!", "Who's his plus one?", "Mind the cake!"];

// The whole line of guests is painted once per dance step and then reused,
// because redrawing everyone 60 times a second is too much for a phone.
const STEPS = 8, LOOP = Math.PI / 5.4, TALL = 98, UNDER = 4;
function paintStep(step, perInch, line) {
  const canvas = document.createElement("canvas");
  canvas.width = Math.ceil(LINE * perInch);
  canvas.height = Math.ceil((TALL + UNDER) * perInch);
  const c = canvas.getContext("2d");
  let x = 0;
  PARTY.forEach(([w, paint], i) => {
    c.setTransform(perInch, 0, 0, perInch, x * perInch, TALL * perInch);
    c.lineCap = c.lineJoin = "round";
    paint(c, i + 1, line, (step / STEPS) * LOOP);
    x += w;
  });
  return canvas;
}
function crowd(scene, perInch, line) {
  const fresh = () => ({ perInch, line, steps: [] });
  if (!scene.crowd) {
    scene.crowd = fresh();
    while (scene.crowd.steps.length < STEPS) scene.crowd.steps.push(paintStep(scene.crowd.steps.length, perInch, line));
  }
  // As he grows they shrink, so repaint now and then, one step per frame.
  const off = scene.crowd.perInch / perInch;
  if (!scene.nextCrowd && (off > 1.08 || off < 0.93)) scene.nextCrowd = fresh();
  const next = scene.nextCrowd;
  if (next) {
    next.steps.push(paintStep(next.steps.length, next.perInch, next.line));
    if (next.steps.length === STEPS) {
      scene.crowd = next;
      scene.nextCrowd = null;
    }
  }
  return scene.crowd.steps;
}

export function create(height) {
  return { chat: [], next: height * 0.5, said: 0 };
}

export function draw(ctx, view, scene, { inches, height, time, ceiling }) {
  const { left, right, topEdge, bottom } = view;
  const W = right - left, s = 100 / height;
  const at = (x) => (x - inches) * s;
  const slid = (inches * s) % 1e6;
  const repeat = (period, offset, fn) => {
    for (let i = Math.floor((left + offset) / period) - 1; i * period - offset < right; i++) fn(i * period - offset, i);
  };

  // Night sky over the marquee.
  ctx.fillStyle = C.night;
  ctx.fillRect(left, topEdge, W, bottom - topEdge);
  ctx.fillStyle = "#fff3c9";
  for (let i = 0; i < 26; i++) ctx.fillRect(left + ((i * i * 13.7 + i * 31) % W), topEdge + ((i * i * 7.3 + i * 17) % 66), 1 + (i % 2) * 0.5, 1 + (i % 2) * 0.5);

  // Canvas walls with drapes, and slow spots of light from the disco balls.
  ctx.fillStyle = C.wall;
  ctx.fillRect(left, -ceiling, W, ceiling);
  ctx.fillStyle = C.wallDark;
  repeat(26, slid, (x) => ctx.fillRect(x, -ceiling, 11, ceiling));
  ctx.fillStyle = "#ffffff2b";
  repeat(23, slid * 0.8 + time * 7, (x, i) => {
    ctx.beginPath();
    ctx.ellipse(x, -24 - ((i * i * 31 + 700) % 84), 3.6, 2.5, 0.4, 0, 7);
    ctx.fill();
  });
  repeat(104, slid, (x) => {
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(x, -ceiling);
      ctx.lineTo(x + side * 25, -ceiling);
      ctx.quadraticCurveTo(x + side * 17, -74, x + side * 4, -58);
      ctx.quadraticCurveTo(x + side * 11, -28, x + side * 8, 0);
      ctx.lineTo(x, 0);
      ctx.closePath();
      ctx.fillStyle = side < 0 ? C.blush : C.blushDark;
      ctx.fill();
      ink(ctx, 1);
    }
    box(ctx, x - 6, -61, 12, 5, C.gold, 1, 2);
  });
  // Bunting along the very top, well above his head.
  repeat(15, slid, (x, i) => {
    ctx.beginPath();
    ctx.moveTo(x, -ceiling); ctx.lineTo(x + 13, -ceiling); ctx.lineTo(x + 6.5, -ceiling + 10); ctx.closePath();
    ctx.fillStyle = pick([C.gold, C.white, "#ff8fb0"], i);
    ctx.fill();
    ink(ctx, 0.8);
  });

  // The party.
  const steps = crowd(scene, s * ctx.getTransform().a, Math.min(0.5 / s, 3.4));
  const guests = steps[Math.floor((time / LOOP) * STEPS) % STEPS];
  for (let lap = Math.floor((left / s + inches) / LINE); at(lap * LINE) < right; lap++)
    ctx.drawImage(guests, at(lap * LINE), -TALL * s, LINE * s, (TALL + UNDER) * s);
  // What they're saying about him. Kept low, away from anything he must dodge.
  while (at(scene.next) < right + 10) {
    scene.chat.push({ x: scene.next, text: CHAT[scene.said++ % CHAT.length] });
    scene.next += height * 1.35;
  }
  scene.chat = scene.chat.filter((c) => at(c.x) > left - 90);
  for (const c of scene.chat) {
    const x = at(c.x), y = -74 * s - 13, w = c.text.length * 3.5 + 8;
    ctx.beginPath();
    ctx.moveTo(x + 6, y + 5); ctx.lineTo(x + 7, y + 11); ctx.lineTo(x + 12, y + 5);
    ctx.fillStyle = "#fff";
    ctx.fill();
    ink(ctx, 0.9);
    box(ctx, x, y - 6, w, 12, "#fff", 0.9, 5);
    ctx.fillRect(x + 6.6, y + 4.6, 4.8, 1.6);
    sign(ctx, c.text, x + w / 2, y + 0.4, 6.2, INK);
  }

  // Dance floor, then lawn.
  ctx.fillStyle = C.grass;
  ctx.fillRect(left, 9, W, bottom);
  ctx.fillStyle = C.grassDark;
  repeat(13, slid, (x, i) => ctx.fillRect(x, 17 + ((i * i * 7) % 24), 5, 1.6));
  box(ctx, left - 5, 0, W + 10, 10, C.floorA, 1.2);
  ctx.fillStyle = C.floorB;
  repeat(20, slid, (x) => { ctx.fillRect(x, 0.7, 10, 4.4); ctx.fillRect(x + 10, 5.1, 10, 4.3); });
  box(ctx, left - 5, 9.4, W + 10, 3, C.edge, 1);

  // Striped roof with a scalloped edge.
  ctx.fillStyle = C.roof;
  ctx.fillRect(left, -ceiling - 24, W, 24);
  ctx.fillStyle = C.roofStripe;
  repeat(36, slid, (x) => ctx.fillRect(x, -ceiling - 24, 18, 24));
  repeat(18, slid, (x, i) => {
    ctx.beginPath();
    ctx.arc(x + 9, -ceiling - 2, 9, 0, Math.PI);
    ctx.closePath();
    ctx.fillStyle = i % 2 ? C.roof : C.roofStripe;
    ctx.fill();
    ink(ctx, 1);
  });
  box(ctx, left - 5, -ceiling - 27, W + 10, 4, C.gold, 1.2);
}

export function drawObstacleBack() {}

/** Thrown things cross the screen faster, but are true to size and place near him. */
const thrown = (x, w) => {
  const mid = x + w / 2, near = 24;
  return Math.abs(mid) <= near ? x : x + (Math.abs(mid) - near) * 0.7 * Math.sign(mid);
};

function bouquet(ctx, w, turn) {
  const r = w * 0.23;
  ctx.rotate(turn);
  ctx.beginPath(); ctx.moveTo(1, -1); ctx.lineTo(w * 0.62, -w * 0.36); ctx.lineTo(w * 0.62, w * 0.12); ctx.closePath(); // stems trail behind
  ctx.fillStyle = "#58b368"; ctx.fill(); ink(ctx, 1);
  box(ctx, w * 0.24, -w * 0.24, w * 0.12, w * 0.32, "#8fdcff", 0.8, 1);
  for (const [dx, dy, f] of [[0.04, -0.27, "#fff"], [0.22, -0.08, "#ffcf4d"], [-0.24, -0.14, "#ff8fb0"], [0.08, 0.22, "#ff8fb0"], [-0.2, 0.15, "#fff"], [-0.02, -0.02, "#ff6b8f"]]) {
    ctx.beginPath(); ctx.arc(dx * w, dy * w, r, 0, 7); ctx.fillStyle = f; ctx.fill(); ink(ctx, 0.9);
    ctx.beginPath(); ctx.arc(dx * w, dy * w, r * 0.36, 0, 7); ctx.fillStyle = "#ffcf4d"; ctx.fill();
  }
}

/** Guests holding up their phones, drawn over the dark. */
export function drawInDark(ctx, { left, right }, { inches, height, time }) {
  const s = 100 / height, y = -78 * s - 3;
  const gap = Math.max(1, Math.round(9 / (42 * s))) * 42; // keep them countable as he grows
  for (let i = Math.floor((left / s + inches) / gap); (i * gap - inches) * s < right; i++) {
    const x = (i * gap - inches) * s + Math.sin(time * 2.6 + i) * 1.6, up = ((i * i * 7) % 5) * 1.1;
    ctx.beginPath(); ctx.arc(x, y - up, 3.4, 0, 7); ctx.fillStyle = "#cfe6ff38"; ctx.fill();
    ctx.beginPath(); ctx.arc(x, y - up, 1.1, 0, 7); ctx.fillStyle = "#f4faff"; ctx.fill();
  }
}

/** Afterwards he catches the bouquet, without meaning to. */
export const finale = { length: 2.3, catchAt: 0.75, sound: "aww", shout: "HE CAUGHT IT!" };
export function drawFinale(ctx, view, hand, age, time) {
  const f = Math.min(1, age / finale.catchAt);
  const x = view.right + 12 + (hand.x - view.right - 12) * f, y = -120 + (hand.y - 4 + 120) * f - Math.sin(f * Math.PI) * 16;
  ctx.save();
  ctx.translate(x, y);
  bouquet(ctx, 17, f < 1 ? time * 9 : 1.9);
  ctx.restore();
}

/** The part that can hit him. Its lowest edge is exactly the gap. */
export function drawObstacle(ctx, o, x, ceiling, swing = 0, time = 0) {
  const w = o.width, h = ceiling - o.gap, low = -o.gap;
  ctx.lineJoin = ctx.lineCap = "round";
  if (o.kind === "bouquet") {
    const bx = thrown(x, w) + w / 2, cy = low - w * 0.52;
    ctx.strokeStyle = "#ffffffaa";
    ctx.lineWidth = 1.4;
    for (const dy of [-5, 0, 5]) { ctx.beginPath(); ctx.moveTo(bx + w * 0.75, cy + dy); ctx.lineTo(bx + w * 0.75 + 13 - Math.abs(dy), cy + dy); ctx.stroke(); }
    ctx.save();
    ctx.translate(bx, cy);
    bouquet(ctx, w, swing * 2);
    ctx.restore();
    return;
  }
  if (o.kind === "drape") {
    // A sagging swag of roof canvas with a tasselled hem.
    const dy = -Math.abs(swing) * 7;
    ctx.beginPath();
    ctx.moveTo(x + 0.6, -ceiling); ctx.lineTo(x + w - 0.6, -ceiling);
    ctx.lineTo(x + w - 0.6, low - 8 + dy); ctx.lineTo(x + 0.6, low - 8 + dy); ctx.closePath();
    ctx.fillStyle = C.teal; ctx.fill(); ink(ctx, 1.2);
    ctx.fillStyle = C.tealDark;
    for (let i = 1; i < 4; i++) ctx.fillRect(x + (w * i) / 4 - 1.2, -ceiling + 0.7, 2.4, h - 9 + dy);
    const n = Math.round(w / 5);
    for (let i = 0; i < n; i++) box(ctx, x + 0.6 + (i * (w - 1.2)) / n, low - 6 + dy, (w - 1.2) / n, 5.4, C.gold, 0.9, 1.5);
    box(ctx, x + 0.2, low - 10 + dy, w - 0.4, 4.6, C.white, 1.1, 1);
    return;
  }
  ctx.save();
  ctx.translate(x + w / 2, -ceiling);
  ctx.rotate(swing);
  if (o.kind === "disco") {
    const r = w / 2 - 0.6, y = h - r - 0.6;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, y - r); ink(ctx, 1.5);
    box(ctx, -2.4, y - r - 2.6, 4.8, 3.4, C.gold, 1);
    ctx.beginPath(); ctx.arc(0, y, r, 0, 7); ctx.fillStyle = C.steel; ctx.fill();
    ctx.save();
    ctx.clip();
    const tint = ["#9fb8ff", "#ff9fc0", "#fff", "#8fdcff"], turn = Math.floor(time * 5);
    const cell = r / 2.6;
    for (let i = -3; i < 3; i++) for (let j = -3; j < 3; j++) if ((i * 3 + j * 5 + turn + 90) % 4) { ctx.fillStyle = pick(tint, i * 2 + j + turn); ctx.fillRect(i * cell + 0.3, y + j * cell + 0.3, cell - 0.6, cell - 0.6); }
    ctx.restore();
    ctx.beginPath(); ctx.arc(0, y, r, 0, 7); ink(ctx, 1.3);
  } else {
    // Festoon lights: two cords and a dipping row of bulbs.
    ctx.beginPath();
    ctx.moveTo(-w / 2 + 2, 0); ctx.lineTo(-w / 2 + 2, h - 14);
    ctx.quadraticCurveTo(0, h - 6, w / 2 - 2, h - 14);
    ctx.lineTo(w / 2 - 2, 0);
    ink(ctx, 1.6);
    for (const [f, up] of [[-1, 5.4], [-0.36, 1.1], [0.36, 1.1], [1, 5.4]]) {
      const bx = f * (w / 2 - 3.2), by = h - 4.2 - up;
      const on = Math.sin(time * 9 + f * 5) > -0.5;
      box(ctx, bx - 1.5, by - 5.2, 3, 3, "#3d3a52", 0.7);
      ctx.beginPath(); ctx.arc(bx, by, 3.6, 0, 7); ctx.fillStyle = on ? "#ffe27a" : "#ffb23b"; ctx.fill(); ink(ctx, 1);
    }
  }
  ctx.restore();
}
