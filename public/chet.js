// Chet's rig. pose() is pure geometry, drawChet() paints a pose.
// Rig units: standing height is always 100, the ground is y = 0 and up is
// negative. The caller scales the canvas, so any real height uses the same rig.
import { CONFIG } from "./config.js";

export const LOOK = {
  outline: "#33241f",
  skin: "#f3b998",
  skinShade: "#e39c7c",
  blush: "#ee8d78",
  hair: "#4a2f22",
  stubble: "#9c6a50",
  shirt: "#8b8280",
  shirtShade: "#6f6766",
  patch: "#f1e6d8",
  shorts: "#f7f1e6",
  shortsShade: "#dcd2c2",
  shoe: "#ffffff",
  sole: "#c9c4bd",
  band: "#3b3030",
  bottle: "#2f8f4e",
  label: "#f2c14e",
};

// Leg length his stride is based on. Fixed, so his feet never slide as he grows.
const STEP_LENGTH = 47.7;
/** How far his walk moves on, in radians, over some units of ground. */
export const strideOver = (units) => (units * Math.PI) / (STEP_LENGTH * 0.38 * CONFIG.chet.stride);

const mix = (a, b, t) => a + (b - a) * t;
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const from = (p, angle, len) => ({
  x: p.x + Math.sin(angle) * len,
  y: p.y + Math.cos(angle) * len,
});

// Two equal bones from a to b. The joint always bends forward (+x).
function joint(a, b, len) {
  const dx = b.x - a.x,
    dy = b.y - a.y,
    d = Math.hypot(dx, dy) || 1e-6;
  const out = Math.sqrt(Math.max(0, len * len - (d * d) / 4));
  return { x: (a.x + b.x) / 2 + (dy / d) * out, y: (a.y + b.y) / 2 - (dx / d) * out };
}

export function formatHeight(inches) {
  const whole = Math.floor(inches + 1e-6);
  return `${Math.floor(whole / 12)}'${whole % 12}"`;
}

/** 6'5" with quarter inches while he is small enough for them to matter. */
export function formatExact(inches) {
  if (inches >= 240) return formatHeight(inches);
  const quarters = Math.floor(inches * 4 + 1e-6);
  const base = formatHeight(Math.floor(quarters / 4));
  return base.slice(0, -1) + ["", "¼", "½", "¾"][quarters % 4] + '"';
}

/**
 * duck: 0 standing to 1 fully ducked. height: inches. walk: radians.
 * swig: 0 to 1, bottle to mouth. bonk: 1 at impact, fading to 0.
 * grow: how much longer each part is than usual, for the growth spurt.
 * mood: worry, grit, yell or dazed; otherwise his face follows the duck.
 * lumps: how many, and lumpSize: how grown the newest one is, 0 to 1.
 */
export function pose({ duck = 0, height = CONFIG.chet.startHeight, walk = 0.9, stride = 1, beer = false, swig = 0, bonk = 0, lumps = 0, lumpSize = 1, strain = 0, mood = "", grow = {} } = {}) {
  const d = clamp(duck, 0, 1);
  // His head doesn't keep up with the rest of him, but stays big enough to see.
  const k = Math.max(0.42, (height / CONFIG.chet.startHeight) ** (CONFIG.chet.headGrowth - 1));
  const head = 14 * k,
    neck = 2.6 * k * (grow.neck ?? 1),
    ankle = 3.4 * k;
  const body = 100 - head - 2.6 * k - ankle;
  const { nearLeg = 1, farLeg = 1, back = 1, arms: armGrow = 1, feet = 1 } = grow;
  const legBase = body * 0.6,
    legSpan = legBase * Math.max(nearLeg, farLeg),
    torso = body * 0.4 * back;
  const bone = (legBase * 1.035) / 2;

  // The top of his hair follows the duck exactly, so what you see is what hits.
  const tall = head + neck + ankle + legSpan + torso;
  const top = -tall * mix(1, CONFIG.chet.duckRatio, d);
  const shoulderY = top + head + neck;
  // Fully ducked, his hips are 40% of the way down and his back leans to fit.
  // On the way there it tilts a little ahead of the duck and his legs take up the rest,
  // so nothing snaps as a duck starts or ends.
  const lowTop = (-tall * CONFIG.chet.duckRatio) + head + neck;
  const lean = d ** 0.7 * Math.acos(clamp((-(ankle + legSpan * 0.4) - lowTop) / torso, 0, 1));
  const hipY = shoulderY + torso * Math.cos(lean);
  const reach = torso * Math.sin(lean), cos = Math.cos(lean);
  const hip = { x: -reach * 0.56, y: hipY };
  const shoulder = { x: reach * 0.44, y: hipY - torso * cos };

  const step = STEP_LENGTH * 0.19 * stride;
  const legs = [farLeg, nearLeg].map((longer, i) => {
    const offset = i * Math.PI, length = bone * longer;
    const a = walk + offset;
    const lift = Math.max(0, Math.sin(a)) * 4.5 * k * stride;
    // The planted foot moves at a steady pace so it doesn't slide on the floor.
    const turn = ((a % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
    const across = turn > Math.PI ? turn / (Math.PI / 2) - 3 : Math.cos(a);
    const foot = { x: across * step, y: -ankle - lift };
    // While one leg is longer than the other, the short one can't reach the floor.
    const short = Math.hypot(foot.x - hip.x, foot.y - hip.y) / (length * 2);
    if (short > 0.995) {
      foot.x = hip.x + ((foot.x - hip.x) / short) * 0.995;
      foot.y = hip.y + ((foot.y - hip.y) / short) * 0.995;
    }
    return { hip, knee: joint(hip, foot, length), foot, tilt: lift / (9 * k) };
  });

  const headAt = { x: shoulder.x + mix(0.9, 3.4, d) * k, y: top + head / 2 };
  const swing = Math.cos(walk) * 0.32 * stride;
  const armLen = body * 0.4 * 0.54 * armGrow;
  const socket = { x: shoulder.x - 0.5 * k, y: shoulder.y + 2.6 * k };
  const arms = [-1, 1].map((side) => {
    const holding = beer && side > 0; // far arm: his left hand, as in the photo
    const up = holding ? 0.3 + swing * 0.15 : mix(swing * side + 0.02, side < 0 ? 0.1 : 0.6, d);
    let elbow = from(socket, up, armLen);
    const bend = holding ? 1.55 : mix(0.22, side < 0 ? 1.3 : 1.05, d);
    let hand = from(elbow, up + bend, armLen);
    if (holding && swig > 0) {
      const mouth = { x: headAt.x + 12.5 * k, y: headAt.y + 0.5 * k };
      hand = { x: mix(hand.x, mouth.x, swig), y: mix(hand.y, mouth.y, swig) };
      const dx = hand.x - socket.x, dy = hand.y - socket.y, l = Math.hypot(dx, dy) || 1;
      const out = Math.sqrt(Math.max(0, armLen * armLen - (l * l) / 4));
      elbow = { x: (socket.x + hand.x) / 2 - (dy / l) * out, y: (socket.y + hand.y) / 2 + (dx / l) * out };
      if (elbow.y < hand.y) elbow = { x: (socket.x + hand.x) / 2 + (dy / l) * out, y: (socket.y + hand.y) / 2 - (dx / l) * out };
    }
    return { shoulder: socket, elbow, hand };
  });

  return {
    duck: d, k, beer, lean, feet, top, hip, shoulder, torso, bone, armLen,
    near: { leg: legs[1], arm: arms[0] },
    far: { leg: legs[0], arm: arms[1] },
    swig, bonk, lumps, lumpSize, strain, mood,
    head: { ...headAt, scale: k, tilt: -0.32 * bonk - 0.1 * swig },
  };
}

export function drawChet(ctx, p, look = LOOK) {
  const k = p.k,
    line = 0.95 * k;
  ctx.save();
  ctx.lineJoin = ctx.lineCap = "round";

  const path = (pts) => {
    ctx.beginPath();
    pts.forEach((q, i) => (i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y)));
  };
  const tube = (pts, width, color, cap = "round") => {
    ctx.lineCap = cap;
    path(pts);
    ctx.strokeStyle = look.outline;
    ctx.lineWidth = width + line * 2;
    ctx.stroke();
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.stroke();
    ctx.lineCap = "round";
  };
  const shape = (color, width = line) => {
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
    ctx.strokeStyle = look.outline;
    ctx.lineWidth = width;
    ctx.stroke();
  };
  const along = (a, b, t) => ({ x: mix(a.x, b.x, t), y: mix(a.y, b.y, t) });

  // Bent pieces of cloth: a thick line that is cut square at its open end.
  const cloth = (a, b, width, color) => {
    const dx = b.x - a.x, dy = b.y - a.y, l = Math.hypot(dx, dy) || 1;
    const nx = -dy / l, ny = dx / l, w = width / 2, e = w * 1.12;
    ctx.beginPath();
    ctx.moveTo(a.x + nx * w, a.y + ny * w);
    ctx.lineTo(b.x + nx * e, b.y + ny * e);
    ctx.lineTo(b.x - nx * e, b.y - ny * e);
    ctx.lineTo(a.x - nx * w, a.y - ny * w);
    const start = Math.atan2(-ny, -nx);
    ctx.arc(a.x, a.y, w, start, start + Math.PI, true);
    shape(color);
  };

  const leg = ({ hip, knee, foot, tilt }, far) => {
    tube([knee, foot], 4 * k, far ? look.skinShade : look.skin);
    tube([hip, knee], 5.2 * k, far ? look.skinShade : look.skin);
    // Hide the seam at the knee.
    ctx.lineWidth = 4 * k;
    ctx.strokeStyle = far ? look.skinShade : look.skin;
    path([along(knee, hip, 0.12), knee, along(knee, foot, 0.12)]);
    ctx.stroke();
    ctx.save();
    // Shoes grow from the sole up.
    ctx.translate(foot.x, foot.y + 2.9 * k);
    ctx.rotate(tilt * 0.6);
    ctx.scale(k * p.feet, k * p.feet);
    ctx.translate(0, -2.9);
    ctx.beginPath();
    ctx.moveTo(-2.9, -1.2);
    ctx.lineTo(2.2, -1.2);
    ctx.quadraticCurveTo(3.4, 0.3, 6, 0.7);
    ctx.quadraticCurveTo(8, 1.2, 7.8, 2.9);
    ctx.lineTo(-3, 2.9);
    ctx.quadraticCurveTo(-3.8, 0.8, -2.9, -1.2);
    shape(look.shoe, 0.95);
    ctx.fillStyle = look.sole;
    ctx.fillRect(-2.7, 1.7, 10, 0.8);
    ctx.strokeStyle = look.sole;
    ctx.lineWidth = 0.55;
    ctx.beginPath();
    ctx.moveTo(2, 0.5); ctx.lineTo(3, -0.4);
    ctx.moveTo(3.4, 1); ctx.lineTo(4.3, 0.2);
    ctx.stroke();
    ctx.restore();
    cloth(hip, along(hip, knee, 0.8), 8.6 * k, far ? look.shortsShade : look.shorts);
  };

  const arm = ({ shoulder, elbow, hand }, far) => {
    const skin = far ? look.skinShade : look.skin;
    tube([shoulder, elbow, hand], 3.3 * k, skin);
    if (far) {
      ctx.lineCap = "butt";
      ctx.strokeStyle = look.band;
      ctx.lineWidth = 4.4 * k;
      path([along(elbow, hand, 1 - 3.2 * k / p.armLen), along(elbow, hand, 1 - 1.9 * k / p.armLen)]);
      ctx.stroke();
      ctx.lineCap = "round";
    }
    if (far && p.beer) {
      ctx.save();
      ctx.translate(hand.x + 1.2 * k * (1 - p.swig), hand.y + 3.2 * k * (1 - p.swig));
      drawBottle(ctx, k, mix(0.12, -1.85, p.swig), look);
      ctx.restore();
    }
    ctx.save();
    ctx.translate(hand.x, hand.y);
    ctx.rotate(-Math.atan2(hand.x - elbow.x, hand.y - elbow.y));
    ctx.scale(k, k);
    ctx.beginPath();
    ctx.ellipse(1.7, 0.5, 0.95, 1.9, -0.55, 0, 7);
    shape(skin, 0.9);
    ctx.beginPath();
    ctx.ellipse(0, 1.1, 2.2, 2.8, 0, 0, 7);
    shape(skin, 0.9);
    ctx.restore();
    const cuff = along(shoulder, elbow, 0.62);
    cloth(shoulder, cuff, 6.8 * k, far ? look.shirtShade : look.shirt);
    if (!far) {
      ctx.save();
      ctx.clip();
      const dx = cuff.x - shoulder.x, dy = cuff.y - shoulder.y, l = Math.hypot(dx, dy);
      const count = Math.max(2, Math.round(l / (4.6 * k)));
      for (let i = 0; i < count; i++) {
        const c = along(shoulder, cuff, (i + 0.35) / count);
        const s = i % 2 ? 1 : -1;
        blob(c.x - (dy / l) * 1.9 * k * s, c.y + (dx / l) * 1.9 * k * s, 2.1 * k, i + 3);
      }
      ctx.restore();
    }
  };

  const blob = (x, y, r, seed) => {
    ctx.beginPath();
    for (let i = 0; i <= 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const q = r * (1 + 0.28 * Math.sin(a * 3 + seed * 2.1) + 0.16 * Math.cos(a * 2 + seed));
      ctx.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q * 1.15);
    }
    ctx.fillStyle = look.patch;
    ctx.fill();
  };

  // Torso space: t runs hip (0) to shoulder (1), u runs back (-1) to front (1).
  // Shirt and chest are drawn in this space, so they all bend with his spine.
  const bulge = Math.sin(p.lean) * p.torso * 0.2;
  const nx = Math.cos(p.lean), ny = Math.sin(p.lean);
  const half = 5.7 * k;
  const at = (t, u) => {
    const c = along(p.hip, p.shoulder, t);
    const arch = Math.sin(clamp(t, 0, 1) * Math.PI) * bulge;
    const w = half * (0.86 + 0.2 * clamp(t, 0, 1));
    return { x: c.x + nx * (u * w - arch), y: c.y + ny * (u * w - arch) };
  };
  const edge = (u0, u1, t0, t1) =>
    Array.from({ length: 13 }, (_, i) => at(mix(t0, t1, i / 12), mix(u0, u1, i / 12)));
  const drop = ((3.6 - 3.4 * p.duck) * k) / p.torso; // shirt hem below the waist
  const row = (4.7 * k) / p.torso;

  const shirtPanel = (outer, inner, color, seed) => {
    path([...outer, ...inner]);
    shape(color);
    ctx.save();
    ctx.clip();
    for (let t = -drop, i = 0; t < 1.05; t += row, i++) {
      const c = at(t, seed ? 1 : [-0.75, 0.05, -0.35, -1, -0.1][i % 5]);
      blob(c.x, c.y, (i % 3 ? 2.1 : 2.7) * k, i + seed);
    }
    ctx.restore();
    path([...outer, ...inner]);
    ctx.closePath();
    ctx.lineWidth = line;
    ctx.strokeStyle = look.outline;
    ctx.stroke();
  };

  arm(p.far.arm, true);
  leg(p.far.leg, true);

  // Neck, then bare torso.
  tube([at(0.97, 0.1), { x: p.head.x - 0.6 * k, y: p.head.y + 3 * k }], 4.6 * k, look.skinShade);
  path([...edge(-0.95, -0.95, 0, 1), ...edge(0.95, 0.95, 1, 0)]);
  shape(look.skin);
  ctx.strokeStyle = look.skinShade;
  ctx.lineWidth = 0.7 * k;
  const chest = 1 - (8.5 * k) / p.torso;
  path([at(chest, 0.32), at(chest - 0.012, 0.6), at(chest + 0.02, 0.86)]);
  ctx.stroke();
  path([at(chest - 0.02, 0.5), at(0.42, 0.5)]);
  ctx.stroke();
  const navel = at((4.5 * k) / p.torso, 0.5);
  ctx.beginPath();
  ctx.ellipse(navel.x, navel.y, 0.5 * k, 0.75 * k, p.lean, 0, 7);
  ctx.fillStyle = look.stubble;
  ctx.fill();

  leg(p.near.leg, false);
  // Waistband joins both short legs.
  path([at(-0.02, -1.02), at((2.4 * k) / p.torso, -1), at((2.4 * k) / p.torso, 1), at(-0.02, 1.02)]);
  shape(look.shorts);
  const button = at((1 * k) / p.torso, 0.5);
  ctx.beginPath();
  ctx.arc(button.x, button.y, 0.55 * k, 0, 7);
  ctx.fillStyle = look.shortsShade;
  ctx.fill();

  shirtPanel(edge(1.3, 1.08, -drop, 1), edge(0.78, 1.0, 1, -drop), look.shirtShade, 5);
  shirtPanel(edge(-1.25, -1.02, -drop, 1), edge(0.12, -0.3, 1, -drop), look.shirt, 0);

  // Camp collar.
  path([at(1.03, -0.75), at(1.04, 0.1), at(1 - (5 * k) / p.torso, 0.24), at(1 - (3.4 * k) / p.torso, -0.45)]);
  shape(look.shirt);
  path([at(1.02, 0.65), at(1.0, 1.05), at(1 - (4 * k) / p.torso, 1.12), at(1 - (4.4 * k) / p.torso, 0.8)]);
  shape(look.shirtShade);

  arm(p.near.arm, false);
  drawHead(ctx, p, look);
  ctx.restore();
}

/** The bottle, drawn around the hand that holds it. Base is 1.6 units below. */
export function drawBottle(ctx, k, angle = 0, look = LOOK) {
  ctx.save();
  ctx.rotate(angle);
  ctx.scale(k, k);
  ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.moveTo(-2, 1.6);
  ctx.lineTo(-2, -5.2);
  ctx.quadraticCurveTo(-0.9, -6.6, -0.9, -10.6);
  ctx.lineTo(0.9, -10.6);
  ctx.quadraticCurveTo(0.9, -6.6, 2, -5.2);
  ctx.lineTo(2, 1.6);
  ctx.closePath();
  ctx.fillStyle = look.bottle;
  ctx.fill();
  ctx.strokeStyle = look.outline;
  ctx.lineWidth = 0.9;
  ctx.stroke();
  ctx.fillStyle = look.label;
  ctx.fillRect(-0.9, -10, 1.8, 2);
  ctx.fillRect(-1.55, -4.6, 3.1, 2.6);
  ctx.restore();
}

function drawHead(ctx, p, look) {
  const d = { worry: 0.5, grit: 1, yell: 1, dazed: 0.5 }[p.mood] ?? p.duck;
  ctx.save();
  ctx.translate(p.head.x, p.head.y);
  ctx.scale(p.head.scale, p.head.scale);
  // Pivot at the neck, and squash downward on impact.
  ctx.translate(-0.6, 6);
  ctx.rotate(p.head.tilt);
  ctx.scale(1 + 0.18 * p.bonk, 1 - 0.24 * p.bonk);
  ctx.translate(0.6, -6);
  drawLumps(ctx, p, look);
  // Local space: hair top at -7, chin at 7.
  const outline = (w = 0.95) => {
    ctx.strokeStyle = look.outline;
    ctx.lineWidth = w;
    ctx.stroke();
  };
  const face = () => {
    ctx.beginPath();
    ctx.moveTo(-4.5, -3.6);
    ctx.bezierCurveTo(-4.6, -7, 4.9, -7, 4.9, -3.4);
    ctx.bezierCurveTo(5.1, -1, 5.1, 1.6, 4.7, 3.4);
    ctx.bezierCurveTo(4.2, 6.2, 2.6, 6.6, 1, 6.6);
    ctx.bezierCurveTo(-1.6, 6.6, -3.9, 5, -4.4, 2.4);
    ctx.closePath();
  };
  face();
  ctx.fillStyle = look.skin;
  ctx.fill();
  ctx.save();
  ctx.clip();
  // Short beard: jaw, chin and moustache, with the mouth area left clear.
  ctx.globalAlpha = 0.62;
  ctx.fillStyle = look.stubble;
  ctx.beginPath();
  ctx.moveTo(-5.5, -0.6);
  ctx.lineTo(-3.2, -0.6);
  ctx.bezierCurveTo(-2.9, 2.2, -1.6, 2.7, 0, 2.3);
  ctx.quadraticCurveTo(1.6, 1.5, 3.1, 2.1);
  ctx.quadraticCurveTo(4.3, 2.5, 4.5, 0.6);
  ctx.lineTo(6, 0.6);
  ctx.lineTo(6, 8);
  ctx.lineTo(-6, 8);
  ctx.fill();
  ctx.globalAlpha = 0.45;
  ctx.fillStyle = look.blush;
  ctx.beginPath();
  ctx.ellipse(-1.5, 1.1, 1.3, 0.8, 0, 0, 7);
  ctx.ellipse(4.3, 1, 0.8, 0.7, 0, 0, 7);
  ctx.fill();
  ctx.restore();
  face();
  outline();

  // Ear.
  ctx.beginPath();
  ctx.ellipse(-4.2, 0, 1.25, 1.75, -0.15, 0, 7);
  ctx.fillStyle = look.skin;
  ctx.fill();
  outline(0.85);

  // Short crop, a little longer on top, with faded sides.
  ctx.beginPath();
  ctx.moveTo(-3.3, -1.5);
  ctx.lineTo(-4.9, -1.5);
  ctx.bezierCurveTo(-5.7, -5, -3.6, -6.5, -0.8, -6.5);
  ctx.bezierCurveTo(1.6, -6.7, 4.8, -6.5, 5.2, -3.1);
  ctx.quadraticCurveTo(4.6, -4.3, 3.4, -4.3);
  ctx.quadraticCurveTo(0.6, -3.7, -2.1, -4.4);
  ctx.quadraticCurveTo(-3.1, -3.6, -3.3, -1.5);
  ctx.closePath();
  ctx.fillStyle = look.hair;
  ctx.fill();
  outline();

  if (p.strain > 0) {
    face();
    ctx.globalAlpha = 0.45 * p.strain;
    ctx.fillStyle = "#e8402a";
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  if (p.mood === "yell") {
    // Eyes screwed shut, mouth wide open.
    ctx.beginPath();
    ctx.moveTo(-0.9, -1.9); ctx.lineTo(1, -0.8); ctx.lineTo(-0.9, 0.3);
    ctx.moveTo(4.6, -1.9); ctx.lineTo(2.8, -0.8); ctx.lineTo(4.6, 0.3);
    outline(0.8);
    ctx.beginPath();
    ctx.ellipse(2, 3.9, 1.9, 2.1, 0, 0, 7);
    ctx.fillStyle = "#7a2f2a";
    ctx.fill();
    outline(0.6);
    ctx.beginPath();
    ctx.ellipse(2, 5.1, 1.1, 0.7, 0, 0, 7);
    ctx.fillStyle = "#f08a86";
    ctx.fill();
    ctx.restore();
    return;
  }

  if (p.bonk > 0.12 || p.mood === "dazed") {
    // Knocked silly: crossed-out eyes and a big yell.
    ctx.beginPath();
    for (const x of [0.2, 3.5]) {
      ctx.moveTo(x - 1, -1.8); ctx.lineTo(x + 1, 0.2);
      ctx.moveTo(x + 1, -1.8); ctx.lineTo(x - 1, 0.2);
    }
    outline(0.8);
    ctx.beginPath();
    ctx.ellipse(2, 3.9, 1.7, 1.7, 0, 0, 7);
    ctx.fillStyle = "#7a2f2a";
    ctx.fill();
    outline(0.6);
    ctx.beginPath();
    ctx.ellipse(2, 4.9, 1, 0.6, 0, 0, 7);
    ctx.fillStyle = "#f08a86";
    ctx.fill();
    ctx.restore();
    return;
  }

  // Eyes roll up toward whatever is about to hit him.
  const open = 1 + d * 0.35;
  for (const [x, w] of [[0.3, 1.15], [3.5, 0.95]]) {
    ctx.beginPath();
    ctx.ellipse(x, -0.7, w, 1.2 * open, 0, 0, 7);
    ctx.fillStyle = "#fff";
    ctx.fill();
    outline(0.45);
    ctx.beginPath();
    ctx.arc(x + 0.3, -0.55 - d * 0.75, 0.62, 0, 7);
    ctx.fillStyle = look.outline;
    ctx.fill();
  }
  ctx.strokeStyle = look.hair;
  ctx.lineWidth = 0.85;
  const brow = -2.6 - d * 0.55;
  ctx.beginPath();
  ctx.moveTo(-1.1, brow + 0.3 + d * 0.5);
  ctx.quadraticCurveTo(0.2, brow - 0.35, 1.3, brow + 0.1 - d * 0.3);
  ctx.moveTo(2.7, brow + 0.1 - d * 0.3);
  ctx.quadraticCurveTo(3.6, brow - 0.35, 4.4, brow + 0.3 + d * 0.4);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(2.2, -0.2);
  ctx.quadraticCurveTo(3.4, 1.3, 1.9, 1.3);
  ctx.strokeStyle = look.skinShade;
  ctx.lineWidth = 0.75;
  ctx.stroke();

  // Easy smile, then an "uh-oh", then gritted teeth.
  if (d < 0.3) {
    ctx.beginPath();
    ctx.moveTo(0, 3.3);
    ctx.quadraticCurveTo(2, 5, 3.9, 3);
    outline(0.65);
  } else if (d < 0.75) {
    ctx.beginPath();
    ctx.ellipse(2.1, 3.9, 0.95, 1.05, 0, 0, 7);
    ctx.fillStyle = "#7a2f2a";
    ctx.fill();
    outline(0.6);
  } else {
    ctx.beginPath();
    ctx.roundRect(0, 2.9, 4, 1.9, 0.7);
    ctx.fillStyle = "#fff";
    ctx.fill();
    outline(0.6);
    ctx.beginPath();
    ctx.moveTo(0, 3.85); ctx.lineTo(4, 3.85);
    for (const x of [1.3, 2.7]) { ctx.moveTo(x, 2.9); ctx.lineTo(x, 4.8); }
    outline(0.35);
    ctx.beginPath(); // sweat
    ctx.moveTo(-2.6, -3.2);
    ctx.quadraticCurveTo(-3.7, -1.3, -2.6, -1.2);
    ctx.quadraticCurveTo(-1.5, -1.3, -2.6, -3.2);
    ctx.fillStyle = "#8fdcff";
    ctx.fill();
    outline(0.4);
  }
  ctx.restore();
}

// Lumps stack up, exactly as tall as the extra height that can hit things.
function drawLumps(ctx, p, look) {
  const each = CONFIG.bonk.lump / (1 + CONFIG.bonk.grow * p.lumps) / p.head.scale;
  let y = -6.9;
  for (let i = 0; i < p.lumps; i++) {
    const size = i === p.lumps - 1 ? p.lumpSize : 1;
    const h = each * size, w = (3 - i * 0.7) * Math.min(1, 0.3 + size);
    ctx.beginPath();
    ctx.moveTo(0.3 - w, y + 1);
    ctx.bezierCurveTo(0.3 - w, y - h * 1.33, 0.3 + w, y - h * 1.33, 0.3 + w, y + 1);
    ctx.closePath();
    ctx.fillStyle = i % 2 ? "#ff9f8f" : "#f77f77";
    ctx.fill();
    ctx.strokeStyle = look.outline;
    ctx.lineWidth = 0.8;
    ctx.stroke();
    y -= h;
  }
}
