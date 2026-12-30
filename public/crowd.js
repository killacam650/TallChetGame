// The ordinary-sized world at Chet's feet: people, and lines of scenery.
import { INK, box, ink, sign } from "./paint.js";

const SKIN = ["#f3c3a5", "#a9714b", "#e0a47c", "#7d4f35", "#f7d3ba"];
const HAIR = ["#4a2f22", "#e0a13c", "#1f1b24", "#b5482f", "#8f8f9d"];
const OUTFIT = ["#5bb0ff", "#ff7f8e", "#5fc48a", "#ffb03b", "#a98be0", "#ff9d4d"];
export const pick = (list, n) => list[((n % list.length) + list.length) % list.length];


/** Somebody ordinary, dancing, in real inches. */
export function person(c, n, l, t, { outfit = pick(OUTFIT, n), dress = n % 2 === 0, arms = n % 3, veil = false, hair = pick(HAIR, n * 3) } = {}) {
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
    c.fillStyle = "#fffaf2"; c.fillRect(-2.4, y - 50, 4.8, 13);
  }
  c.beginPath(); c.arc(0, y - 60, 9, 0, 7); c.fillStyle = skin; c.fill(); ink(c, l);
  c.beginPath(); c.arc(0, y - 62, 9.2, Math.PI * 1.02, Math.PI * 1.98); c.closePath(); c.fillStyle = hair; c.fill(); ink(c, l);
  c.fillStyle = INK; c.beginPath(); c.arc(-3, y - 59, 1.4, 0, 7); c.arc(3, y - 59, 1.4, 0, 7); c.arc(0, y - 55, 1.9, 0, 7); c.fill();
}

/**
 * A line of [width, drawing] pairs in real inches, repeated for ever. Each step
 * of its animation is painted once and then reused, because redrawing everyone
 * 60 times a second is too much for a phone.
 */
export function makeCrowd(things, { steps, loop, tall, under = 4 }) {
  const length = things.reduce((sum, [w]) => sum + w, 0);
  function paintStep(step, perInch, line) {
    const canvas = document.createElement("canvas");
    canvas.width = Math.ceil(length * perInch);
    canvas.height = Math.ceil((tall + under) * perInch);
    const c = canvas.getContext("2d");
    let x = 0;
    things.forEach(([w, paint], i) => {
      c.setTransform(perInch, 0, 0, perInch, x * perInch, tall * perInch);
      c.lineCap = c.lineJoin = "round";
      paint(c, i + 1, line, (step / steps) * loop);
      x += w;
    });
    return canvas;
  }
  const key = Symbol("crowd");
  function painted(scene, perInch, line) {
    const fresh = () => ({ perInch, line, steps: [] });
    const mine = (scene[key] ??= {});
    if (!mine.now) {
      mine.now = fresh();
      while (mine.now.steps.length < steps) mine.now.steps.push(paintStep(mine.now.steps.length, perInch, line));
    }
    // As he grows they shrink, so repaint now and then, one step per frame.
    const off = mine.now.perInch / perInch;
    if (!mine.next && (off > 1.08 || off < 0.93)) mine.next = fresh();
    const { next } = mine;
    if (next) {
      next.steps.push(paintStep(next.steps.length, next.perInch, next.line));
      if (next.steps.length === steps) {
        for (const old of mine.now.steps) old.width = 0; // phones are slow to reclaim these
        mine.now = next;
        mine.next = null;
      }
    }
    return mine.now.steps;
  }
  /** s is units per inch, line the outline width in inches, detail the pixels per unit. */
  return (ctx, scene, { left, right }, { inches, s, time, line, detail = ctx.getTransform().a }) => {
    const picture = painted(scene, s * detail, line)[Math.floor((time / loop) * steps) % steps];
    for (let lap = Math.floor((left / s + inches) / length); (lap * length - inches) * s < right; lap++)
      ctx.drawImage(picture, (lap * length - inches) * s, -tall * s, length * s, (tall + under) * s);
  };
}

/** One speech bubble, tail at the bottom left. */
export function speech(ctx, x, y, text) {
  const w = text.length * 3.5 + 8;
  ctx.beginPath();
  ctx.moveTo(x + 6, y + 5); ctx.lineTo(x + 7, y + 11); ctx.lineTo(x + 12, y + 5);
  ctx.fillStyle = "#fff";
  ctx.fill();
  ink(ctx, 0.9);
  box(ctx, x, y - 6, w, 12, "#fff", 0.9, 5);
  ctx.fillRect(x + 6.6, y + 4.6, 4.8, 1.6);
  sign(ctx, text, x + w / 2, y + 0.4, 6.2, INK);
}

/** What they're saying about him. Kept low, away from anything he must dodge. */
export function chatter(ctx, scene, { left, right }, lines, { inches, height }) {
  const s = 100 / height;
  const at = (x) => (x - inches) * s;
  while (at(scene.next) < right + 10) {
    scene.chat.push({ x: scene.next, text: lines[scene.said++ % lines.length] });
    scene.next += height * 1.35;
  }
  scene.chat = scene.chat.filter((c) => at(c.x) > left - 90);
  for (const c of scene.chat) {
    speech(ctx, at(c.x), -74 * s - 13, c.text);
  }
}
