// Small drawing helpers shared by every scene.
export const INK = "#33241f";
const FONT = 'ui-rounded, "Arial Rounded MT Bold", system-ui, sans-serif';

export const ink = (ctx, w) => {
  ctx.strokeStyle = INK;
  ctx.lineWidth = w;
  ctx.stroke();
};
export const box = (ctx, x, y, w, h, color, line = 1.2, r = 0) => {
  ctx.beginPath();
  if (r) ctx.roundRect(x, y, w, h, r);
  else ctx.rect(x, y, w, h);
  ctx.fillStyle = color;
  ctx.fill();
  if (line) ink(ctx, line);
};

/** Chunky outlined lettering that stays inside the screen. */
export function words(ctx, view, text, x, y, size, color) {
  ctx.font = `800 ${size}px ${FONT}`;
  ctx.textBaseline = "middle";
  ctx.textAlign = "left";
  const fits = (view.right - view.left - 8) / ctx.measureText(text).width;
  if (fits < 1) {
    size *= fits;
    ctx.font = `800 ${size}px ${FONT}`;
  }
  const room = view.right - 3 - ctx.measureText(text).width;
  x = Math.max(view.left + 3, Math.min(x, room));
  ctx.lineJoin = "round";
  ctx.lineWidth = size * 0.32;
  ctx.strokeStyle = INK;
  ctx.strokeText(text, x, y);
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
}

/** Plain centred lettering, for signs. */
export function sign(ctx, text, x, y, size, color) {
  ctx.font = `800 ${size}px ${FONT}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
}

export function star(ctx, x, y, r, a, color = "#ffd23f") {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const q = i % 2 ? r * 0.48 : r;
    ctx.lineTo(x + Math.cos(a + (i * Math.PI) / 5) * q, y + Math.sin(a + (i * Math.PI) / 5) * q);
  }
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  ink(ctx, 0.7);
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

const washes = new Map();
/**
 * Covers the whole screen with a shaded wash that is slow to paint, so it is
 * painted once and reused until the screen or the look of it changes.
 * paint() draws in units, in the usual place.
 */
export function wash(ctx, name, look, paint) {
  const { canvas } = ctx, { d: scale, e, f } = ctx.getTransform();
  const w = canvas.width, h = canvas.height;
  let old = washes.get(name);
  // A few units of screen shake don't show in something this soft.
  const same = old && old.look === look && old.canvas.width === w && old.canvas.height === h &&
    Math.abs(old.scale / scale - 1) < 0.01 && Math.abs(old.e - e) < scale * 7 && Math.abs(old.f - f) < scale * 7;
  if (!same) {
    old ??= { canvas: document.createElement("canvas") };
    Object.assign(old, { look, scale, e, f });
    if (old.canvas.width !== w) old.canvas.width = w;
    if (old.canvas.height !== h) old.canvas.height = h;
    const c = old.canvas.getContext("2d");
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, w, h);
    c.setTransform(scale, 0, 0, scale, e, f);
    paint(c, { left: -e / scale, top: -f / scale, width: w / scale, height: h / scale });
    washes.set(name, old);
  }
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.drawImage(old.canvas, 0, 0);
  ctx.restore();
}
/** A top-to-bottom shaded sky. */
export const sky = (ctx, name, from, to, top, low) =>
  wash(ctx, name, top + low, (c, { left, top: y, width, height }) => {
    const air = c.createLinearGradient(0, from, 0, to);
    air.addColorStop(0, top);
    air.addColorStop(1, low);
    c.fillStyle = air;
    c.fillRect(left, y, width, height);
  });
