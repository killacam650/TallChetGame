// Level 5's look: the Moon, where everybody has an opinion about his height.
// Deliberately far too much going on. Everything he can hit has a thick dark
// outline; the background never does.
// Drawn in units with the ground at y = 0 and up negative.
import { makeCrowd, pick, speech } from "./crowd.js";
import { INK, box, ink, sign, star } from "./paint.js";

const NEON = ["#ff5fa2", "#5ff0ff", "#ffe14d", "#8dff6a", "#c08bff", "#ff9d4d"];
const SKINS = ["#8dea6b", "#ff9fd0", "#7fd4ff", "#ffd166", "#c9a5ff"];
const JEERS = ["How's the weather up there?", "Is he a planet?", "TIMBER!", "Do you play basketball?", "Who let the ladder out?", "Your knees have knees!", "Giraffe's escaped!", "Sit down!!!", "Down in front!", "Skyscraper in shorts!", "Nice ankles, stretch!", "He's blocking the stars!", "So when's yours?", "Is your bed a runway?", "Built like a breadstick!", "Can you see my house?", "Tuck him in twice!", "One small step? HIM?!"];
const BOARDS = ["TOO TALL!", "HA HA HA", "SIT DOWN!", "WOW. LEGS.", "LOOK UP!", "BOOOOO!"];
const SIGNS = ["TOO TALL", "SIT!", "LOL", "DUCK!", "HA HA"];
const hash = (n) => { const x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x); };
const fill = (c, color) => { c.fillStyle = color; c.fill(); };

export const twists = {
  blackout: { start: "WHO TURNED THE SUN OFF?", end: "LIGHTS! TOO MANY LIGHTS!", sounds: ["powerCut", "powerUp"] },
  quake: { start: "MOONQUAKE!", end: "NOT DONE YET!", sounds: ["quake", "heckle"] },
  meteors: { start: "METEOR STORM!!!", sounds: ["storm"] },
};
export const heckles = true;

// ---- The hecklers ----------------------------------------------------------
/** kind: 0 pointing, 1 waving a sign, 2 rolling about laughing. */
export function alien(c, n, l, t, kind = n % 3) {
  const skin = pick(SKINS, n * 2), hop = Math.abs(Math.sin(t * 6.3 + n * 1.7)) * 3.4, tall = 9 + (n * 5) % 7;
  const arm = (x1, y1, x2, y2) => { c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.strokeStyle = INK; c.lineWidth = 1.7 + l * 1.6; c.stroke(); c.strokeStyle = skin; c.lineWidth = 1.7; c.stroke(); };
  c.save();
  c.translate(0, -hop);
  if (kind === 2) { c.translate(0, -5); c.rotate(Math.sin(t * 6.3 + n) * 0.5 - 0.25); c.translate(0, 5); }
  if (kind === 1) {
    arm(4, -tall * 0.6, 6, -tall - 9);
    box(c, -6, -tall - 19 , 25, 10.5, "#fff", l, 1);
    sign(c, pick(SIGNS, n), 6.5, -tall - 13.4, 5, INK);
  } else arm(4, -tall * 0.6, 8 + Math.sin(t * 12.6 + n) * 1.2, -tall - 7);
  arm(-4, -tall * 0.6, -8, kind ? -tall * 0.4 : -tall - 5);
  c.beginPath(); c.moveTo(-5.4, 0); c.quadraticCurveTo(-7.4, -tall - 6, 0, -tall - 6); c.quadraticCurveTo(7.4, -tall - 6, 5.4, 0); c.closePath();
  fill(c, skin); ink(c, l);
  const eyes = 1 + (n % 3);
  for (let i = 0; i < eyes; i++) {
    const x = (i - (eyes - 1) / 2) * 4.2, r = eyes === 1 ? 3.2 : 2;
    c.beginPath(); c.arc(x, -tall - 1, r, 0, 7); fill(c, "#fff"); ink(c, l * 0.6);
    c.beginPath(); c.arc(x, -tall - 1.7, r * 0.45, 0, 7); fill(c, INK); // looking up at him
  }
  const laugh = 1.5 + Math.abs(Math.sin(t * 12.6 + n)) * 1.7;
  c.beginPath(); c.ellipse(0, -tall + 4.4, 2.7, laugh, 0, 0, 7); fill(c, INK);
  c.restore();
}
const heckler = [17, (c, n, l, t) => { c.translate(8.5, 0); alien(c, n, l, t); }];
const stall = [44, (c, n, l, t) => {
  c.save(); c.translate(21, -7); alien(c, 4, l, t, 0); c.restore();
  box(c, 3, -12, 37, 12, "#ff5fa2", l, 1);
  box(c, 1, -31, 41, 9, "#ffe14d", l, 1);
  for (const x of [3, 38]) box(c, x, -22, 2, 11, "#fff", l * 0.7);
  sign(c, "LADDERS", 21.5, -26.3, 7, INK);
  sign(c, "$9,000", 21.5, -5.6, 6.6, "#fff");
}];
const telescope = [32, (c, n, l, t) => {
  c.save(); c.translate(8, 0); alien(c, n, l, t, 0); c.restore();
  c.beginPath(); c.moveTo(20, -11); c.lineTo(15, 0); c.moveTo(20, -11); c.lineTo(26, 0); ink(c, 1.2);
  c.save(); c.translate(20, -12); c.rotate(-1.1); box(c, -7, -2.4, 17, 4.8, "#5ff0ff", l, 1); box(c, 9, -3.4, 4, 6.8, "#fff", l, 1); c.restore();
}];
const crowd = makeCrowd([
  heckler, heckler, heckler, telescope, heckler, heckler, heckler, heckler, stall, heckler, heckler, heckler, heckler, telescope, heckler, heckler, heckler,
], { steps: 8, loop: Math.PI / 3.15, tall: 42, under: 1 });

export function create() {
  return { slid: 0, talk: [], next: 40, said: Math.floor(Math.random() * JEERS.length) };
}

/** Stars, the odd planet, and home, a long way off. */
export function space(ctx, { left, right, topEdge, bottom }, { slid, time, home = true }) {
  const W = right - left, hue = 262 + 26 * Math.sin(time * 0.45);
  const air = ctx.createLinearGradient(0, -210, 0, -10);
  air.addColorStop(0, `hsl(${hue - 14},62%,15%)`);
  air.addColorStop(1, `hsl(${hue + 38},52%,38%)`);
  ctx.fillStyle = air;
  ctx.fillRect(left, topEdge, W, bottom - topEdge);
  ctx.fillStyle = "#fff6d8";
  const wrap = W + 20;
  for (let i = 0; i < 46; i++) {
    const x = left - 10 + ((((hash(i) * wrap - slid * 0.05) % wrap) + wrap) % wrap), r = 0.6 + hash(i + 90) * 0.9;
    ctx.globalAlpha = 0.55 + 0.45 * Math.sin(time * 2 + i * 2.4);
    ctx.fillRect(x, topEdge + hash(i + 40) * (-20 - topEdge), r, r);
  }
  ctx.globalAlpha = 1;
  const planet = (x, y, r, color) => { ctx.beginPath(); ctx.arc(x, y, r, 0, 7); fill(ctx, color); };
  if (home) earth(ctx, left + W * 0.74, Math.max(topEdge + 66, -150), 15, 0);
  const x = left + W * 0.16, y = Math.max(topEdge + 78, -140);
  planet(x, y, 9, "#e8915b");
  ctx.beginPath(); ctx.ellipse(x, y, 17, 4, -0.35, 0, 7); ctx.strokeStyle = "#ffd9a0"; ctx.lineWidth = 2; ctx.stroke();
}

export function earth(ctx, x, y, r, line = 1.2, face = "") {
  ctx.save();
  ctx.translate(x, y);
  ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); fill(ctx, "#4aa8ea");
  ctx.save(); ctx.clip();
  for (const [ex, ey, a, b, tilt] of [[-0.45, -0.35, 0.42, 0.5, 0.4], [-0.15, 0.62, 0.26, 0.42, -0.3], [0.62, -0.2, 0.42, 0.55, 0.2], [0.5, 0.75, 0.3, 0.2, 0]]) { ctx.beginPath(); ctx.ellipse(ex * r, ey * r, a * r, b * r, tilt, 0, 7); fill(ctx, "#6fcf6a"); }
  ctx.restore();
  ctx.beginPath(); ctx.arc(0, 0, r, 0, 7);
  if (line) ink(ctx, line);
  if (face) {
    for (const s of [-1, 1]) { ctx.beginPath(); ctx.arc(s * r * 0.3 - r * 0.2, -r * 0.1, r * 0.14, 0, 7); fill(ctx, "#fff"); ink(ctx, 0.8); ctx.beginPath(); ctx.arc(s * r * 0.3 - r * 0.24, -r * 0.1, r * 0.06, 0, 7); fill(ctx, INK); }
    ctx.beginPath(); ctx.ellipse(-r * 0.2, r * 0.3, r * 0.1, face === "ow" ? r * 0.15 : r * 0.05, 0, 0, 7); fill(ctx, INK);
  }
  ctx.restore();
}

/**
 * wild: 0 to 1, how much is going on. bare: leave out the sky.
 * quiet: nobody heckling, for the scenes either side of the level.
 */
export function draw(ctx, view, scene, { inches, height, time, ceiling, quake = 0, wild = 0, bare = false, quiet = false, home, detail }) {
  const { left, right, bottom } = view;
  const W = right - left;
  scene.slid += ((inches - (scene.last ?? inches)) * 100) / height;
  scene.last = inches;
  const { slid } = scene;
  const repeat = (period, offset, fn) => {
    for (let i = Math.floor((left + offset) / period) - 1; i * period - offset < right; i++) fn(i * period - offset, i);
  };
  if (!bare) space(ctx, view, { slid, time, home });

  if (!quiet) {
    // Searchlights, all pointed at him.
    for (let i = 0; i < 6; i++) {
      const x = left + ((i + 0.5) / 6) * W, a = Math.sin(time * (0.7 + i * 0.13) + i * 2) * 0.5;
      ctx.beginPath(); ctx.moveTo(x, -8);
      ctx.lineTo(x + Math.sin(a - 0.09) * 230, -8 - Math.cos(a - 0.09) * 230);
      ctx.lineTo(x + Math.sin(a + 0.09) * 230, -8 - Math.cos(a + 0.09) * 230);
      ctx.closePath();
      ctx.globalAlpha = 0.1 + 0.13 * wild;
      fill(ctx, NEON[i]);
    }
    // Fireworks.
    for (let i = 0; i < 2 + wild * 5; i++) {
      const beat = time / 1.5 + i * 0.37, n = Math.floor(beat) * 7 + i * 31, age = beat % 1;
      const x = left + hash(n) * W, y = -50 - hash(n + 1) * 110, r = (1 - (1 - age) ** 3) * (13 + hash(n + 2) * 12);
      ctx.fillStyle = pick(NEON, n);
      ctx.globalAlpha = (1 - age) * 0.8;
      for (let j = 0; j < 12; j++) { const a = (j / 12) * Math.PI * 2; ctx.fillRect(x + Math.cos(a) * r - 0.8, y + Math.sin(a) * r + age * age * 7, 1.8, 1.8); }
    }
    // Sightseers.
    for (let i = 0; i < 3 + wild * 4; i++) {
      const lap = W + 60, way = i % 2 ? 1 : -1;
      const x = left - 30 + ((((hash(i) * lap + way * time * (22 + i * 9)) % lap) + lap) % lap), y = -56 - hash(i + 7) * 92 + Math.sin(time * 3 + i) * 5;
      ctx.globalAlpha = 0.4;
      ctx.beginPath(); ctx.arc(x, y - 1.5, 3, Math.PI, 0); fill(ctx, "#d8f6ff");
      ctx.beginPath(); ctx.ellipse(x, y, 7.5, 2.2, way * 0.15, 0, 7); fill(ctx, pick(NEON, i));
    }
    ctx.globalAlpha = 1;
    // Rude scoreboards.
    repeat(148, slid * 0.45, (x, i) => {
      const color = pick(NEON, i * 5 + Math.floor(time * 1.4));
      ctx.fillStyle = "#1d1240";
      ctx.fillRect(x + 12, -70, 3, 70); ctx.fillRect(x + 49, -70, 3, 70);
      ctx.beginPath(); ctx.roundRect(x, -92, 64, 23, 4); fill(ctx, "#3a2670");
      ctx.globalAlpha = 0.5;
      ctx.strokeStyle = color; ctx.lineWidth = 1.6; ctx.stroke();
      // Dim, so nothing he can hit gets lost in front of one.
      sign(ctx, pick(BOARDS, i + Math.floor(time * 0.7)), x + 32, -80, 9.4, color);
      ctx.globalAlpha = 1;
    });
  }

  // Far craters.
  ctx.beginPath(); ctx.moveTo(left, 4);
  for (let x = left; x <= right + 6; x += 6) ctx.lineTo(x, -15 - Math.sin((x + slid * 0.3) * 0.05) * 6 - Math.sin((x + slid * 0.3) * 0.13) * 2.4);
  ctx.lineTo(right + 6, 4); ctx.closePath();
  fill(ctx, "#8478b8");

  crowd(ctx, scene, view, { inches: slid, s: 1, time, line: 0.8, detail });
  if (!quiet) {
    while (scene.next - slid < right + 10) {
      scene.talk.push({ x: scene.next, y: scene.said % 2 ? -31 : -45, text: JEERS[scene.said++ % JEERS.length] });
      scene.next += 54;
    }
    scene.talk = scene.talk.filter((c) => c.x - slid > left - 120);
    for (const c of scene.talk) speech(ctx, c.x - slid, c.y + Math.sin(time * 7 + c.x) * 0.9 * wild, c.text);
  }

  // The surface, and what it's really made of.
  const jolt = quake * Math.sin(time * 41) * 0.6;
  ctx.fillStyle = "#ffc93c";
  ctx.fillRect(left, 8, W, bottom);
  repeat(24, slid, (x, i) => {
    const r = 2.6 + hash(i) * 4;
    ctx.beginPath(); ctx.ellipse(x + 8, 17 + hash(i + 3) * 24, r * 1.3, r, 0, 0, 7); fill(ctx, "#e5a21d");
  });
  box(ctx, left - 6, jolt, W + 12, 10, "#d6d0ee", 1.2);
  repeat(31, slid, (x, i) => { ctx.beginPath(); ctx.ellipse(x, 4.6 + jolt, 5 + hash(i) * 5, 1.7, 0, 0, 7); fill(ctx, "#aca3d2"); });
  // A mouse, living the dream.
  const mx = left - 12 + ((time * 34) % (W + 24)), my = 25 + Math.sin(time * 17) * 0.8;
  ctx.beginPath(); ctx.moveTo(mx - 5, my); ctx.quadraticCurveTo(mx - 10, my - 4, mx - 13, my); ink(ctx, 0.9);
  ctx.beginPath(); ctx.ellipse(mx, my, 5.4, 3.2, 0, 0, 7); fill(ctx, "#a9a4b8"); ink(ctx, 0.8);
  ctx.beginPath(); ctx.arc(mx + 2.4, my - 3.2, 1.9, 0, 7); fill(ctx, "#ffb6cc"); ink(ctx, 0.7);
  ctx.beginPath(); ctx.arc(mx + 3.8, my - 0.6, 0.6, 0, 7); fill(ctx, INK);
}

/** Rows of eyes, still laughing in the dark. */
export function drawInDark(ctx, { left, right }, scene, { time }) {
  const { slid } = scene;
  for (let i = Math.floor((left + slid) / 13); i * 13 - slid < right; i++) {
    const x = i * 13 - slid, y = -9 - hash(i) * 10 - Math.abs(Math.sin(time * 6.3 + i * 1.7)) * 3;
    if (hash(i + Math.floor(time * 1.3)) < 0.1) continue; // blink
    ctx.fillStyle = pick(NEON, i);
    for (const dx of [-2, 2]) { ctx.beginPath(); ctx.arc(x + dx, y, 1.3, 0, 7); ctx.fill(); }
  }
}

/** Where a meteor is about to come through, seconds before it does. */
export function drawWarning(ctx, view, o, seconds, inSight, time) {
  const y = -o.gap, on = Math.sin(time * 15) > 0;
  ctx.save();
  ctx.globalAlpha = Math.min(1, (o.warn - seconds) * 6) * 0.85;
  ctx.setLineDash([6, 4]);
  ctx.lineDashOffset = time * 60;
  ctx.beginPath(); ctx.moveTo(view.right, y); ctx.lineTo(12, y);
  ctx.strokeStyle = "#ff3d3d"; ctx.lineWidth = 1.5; ctx.stroke();
  ctx.setLineDash([]);
  if (!inSight) {
    const x = view.right - 11;
    ctx.beginPath(); ctx.moveTo(x, y - 17); ctx.lineTo(x + 9.5, y); ctx.lineTo(x - 9.5, y); ctx.closePath();
    ctx.lineJoin = "round";
    fill(ctx, on ? "#ffe14d" : "#ff7a3d"); ink(ctx, 1.6);
    sign(ctx, "!", x, y - 5.8, 12, INK);
  }
  ctx.restore();
}

export function drawObstacleBack() {}

/** The part that can hit him. Its lowest edge is exactly the gap. */
export function drawObstacle(ctx, o, x, ceiling, swing = 0, time = 0) {
  const w = o.width, half = w / 2;
  ctx.save();
  ctx.lineJoin = ctx.lineCap = "round";
  ctx.translate(x + half, -o.gap - 7);
  ctx.rotate(swing * 1.6);
  const l = 1.2; // the lowest edge is at y = 7 from here
  if (o.kind === "meteor") {
    ctx.translate(0, 7 - half);
    for (const [len, wide, color] of [[38, 1, "#ff4d3d"], [28, 0.74, "#ff9d2e"], [18, 0.46, "#ffe14d"]]) {
      const flick = len + Math.sin(time * 40 + len) * 3;
      ctx.beginPath(); ctx.moveTo(-half * 0.4 * wide, -half * wide);
      ctx.lineTo(flick, -flick * 0.42 - 3); ctx.lineTo(flick * 0.72, -flick * 0.2); ctx.lineTo(flick * 0.86, -flick * 0.08 + 1); ctx.lineTo(half * 0.5, half * 0.8 * wide);
      ctx.closePath(); fill(ctx, color);
      if (len === 38) ink(ctx, l);
    }
    ctx.beginPath(); ctx.arc(0, 0, half - 0.6, 0, 7); fill(ctx, "#7a5a68"); ink(ctx, 1.4);
    for (const [dx, dy, r] of [[-0.3, -0.25, 0.22], [0.25, 0.2, 0.28], [-0.25, 0.42, 0.14]]) { ctx.beginPath(); ctx.arc(dx * half, dy * half, r * half, 0, 7); fill(ctx, "#553c4a"); }
  } else if (o.kind === "satellite") {
    ctx.beginPath(); ctx.moveTo(-half + 1, 0); ctx.lineTo(half - 1, 0); ink(ctx, 1.6);
    for (const s of [-1, 1]) {
      box(ctx, s < 0 ? -half + 0.6 : 3.2, -5, half - 3.8, 10, "#3f7be0", l);
      ctx.beginPath(); ctx.moveTo(s * (half + 3) / 2, -5); ctx.lineTo(s * (half + 3) / 2, 5); ctx.moveTo(s * 3.4, 0); ctx.lineTo(s * (half - 0.6), 0); ctx.strokeStyle = "#bfe0ff"; ctx.lineWidth = 0.7; ctx.stroke();
    }
    box(ctx, -3, -6.4, 6, 12.8, "#ffcf4d", l, 1);
    ctx.beginPath(); ctx.arc(0, -8, 3.6, Math.PI, 0); ctx.closePath(); fill(ctx, "#fff"); ink(ctx, l);
    ctx.beginPath(); ctx.arc(0, 2, 1.2, 0, 7); fill(ctx, Math.sin(time * 9) > 0 ? "#ff3d3d" : "#7a1f1f");
  } else if (o.kind === "station") {
    for (const dx of [-0.36, 0.36]) for (const s of [0, 1]) {
      box(ctx, dx * w - 2, s ? 1.4 : -9, 4, s ? 5 : 8, "#f08a3c", l);
    }
    box(ctx, -half + 0.6, -2.6, w - 1.2, 4, "#dfe8f7", l, 1.5);
    box(ctx, -3.6, -7, 7.2, 13.4, "#fff", l, 2.5);
    for (const y of [-3.6, 1.8]) { ctx.beginPath(); ctx.arc(0, y, 1.7, 0, 7); fill(ctx, "#5ff0ff"); ink(ctx, 0.7); }
  } else if (o.kind === "astronaut") {
    // Upside down, and rather regretting it.
    ctx.beginPath(); ctx.moveTo(0, -11); ctx.bezierCurveTo(9, -20, -7, -26, 5, -36); ctx.strokeStyle = INK; ctx.lineWidth = 1.8; ctx.stroke(); ctx.strokeStyle = "#fff"; ctx.lineWidth = 0.7; ctx.stroke();
    const kick = Math.sin(time * 9) * 1.4;
    for (const s of [-1, 1]) { box(ctx, s * 2 - 1.4, -14 + s * kick, 2.8, 7, "#fff", l, 1.2); box(ctx, s < 0 ? -half + 0.6 : half - 3.4, -6.4 - s * kick, 2.8, 7, "#fff", l, 1.2); }
    box(ctx, -half * 0.66, -8, w * 0.66, 8, "#fff", l, 2);
    box(ctx, -1.8, -6, 3.6, 2.6, "#ff5fa2", 0.6);
    ctx.beginPath(); ctx.arc(0, 2.4, 4, 0, 7); fill(ctx, "#fff"); ink(ctx, l);
    ctx.beginPath(); ctx.ellipse(-0.4, 2.6, 2.8, 2.2, 0, 0, 7); fill(ctx, "#ffb23b"); ink(ctx, 0.7);
  } else if (o.kind === "saucer") {
    ctx.beginPath(); ctx.arc(0, -1, w * 0.3, Math.PI, 0); ctx.closePath(); fill(ctx, "#c9f6ff"); ink(ctx, l);
    ctx.beginPath(); ctx.arc(0, -1.6, w * 0.17, Math.PI, 0); ctx.closePath(); fill(ctx, "#8dea6b"); ink(ctx, 0.8);
    for (const dx of [-1, 1]) { ctx.beginPath(); ctx.arc(dx, -2.8, 0.7, 0, 7); fill(ctx, INK); }
    ctx.beginPath(); ctx.ellipse(0, 2.2, half - 0.6, 4.2, 0, 0, 7); fill(ctx, "#c08bff"); ink(ctx, l);
    for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.arc(i * w * 0.17, 2.8 - Math.abs(i) * 0.5, 1, 0, 7); fill(ctx, pick(NEON, i + Math.floor(time * 5))); }
  } else {
    // His poor car. Still flat, still two stars.
    ctx.translate(0, 6.3);
    ctx.beginPath(); ctx.moveTo(-half + 0.6, -0.4); ctx.quadraticCurveTo(-half + 0.6, -3.6, -half * 0.6, -4); ctx.quadraticCurveTo(0, -7, half * 0.6, -4); ctx.quadraticCurveTo(half - 0.6, -3.4, half - 0.6, -0.4); ctx.closePath(); fill(ctx, "#e23d3d"); ink(ctx, l);
    ctx.beginPath(); ctx.moveTo(-half * 0.42, -3.6); ctx.quadraticCurveTo(0, -5.8, half * 0.42, -3.6); ctx.closePath(); fill(ctx, "#9fe3ff"); ink(ctx, 0.7);
    for (const s of [-1, 1]) { ctx.beginPath(); ctx.ellipse(s * half * 0.6, -1.4, 2, 1.4, 0, 0, 7); fill(ctx, "#3a3346"); ink(ctx, 0.7); }
    star(ctx, -2.7, -12 + Math.sin(time * 4), 2.5, -Math.PI / 2); star(ctx, 2.9, -12 + Math.sin(time * 4 + 1), 2.5, -Math.PI / 2);
  }
  ctx.restore();
}
