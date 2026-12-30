// The browser side: input, camera, screens, and drawing what sim.js decides.
import { CONFIG } from "./config.js";
import { drawChet, formatExact, formatHeight, pose, strideOver } from "./chet.js";
import { STEP, afterSpurt, ahead, bodyScale, createRun, gapAt, step } from "./sim.js";
import { findLevel } from "./level.js";
import { createSound } from "./sound.js";
import { INTRO_CUES, INTRO_LENGTH, drawBar } from "./bar.js";
import { fetchScores, online, saveScore, savedName } from "./leaderboard.js";
import * as busSpurt from "./spurt-bus.js";
import * as weddingSpurt from "./spurt-wedding.js";
import * as sfSpurt from "./spurt-sf.js";
import * as moonSpurt from "./spurt-moon.js";
import * as ending from "./ending.js";
import { drawCoin, star, wash, words as lettering } from "./paint.js";
import * as house from "./house.js";
import * as bus from "./bus.js";
import * as wedding from "./wedding.js";
import * as sf from "./sf.js";
import * as moon from "./moon.js";

const $ = (id) => document.getElementById(id);
const canvas = $("stage"), ctx = canvas.getContext("2d");
const calm = matchMedia("(prefers-reduced-motion: reduce)");
const OUCH = ["BONK!", "OW!", "DOINK!", "MY HEAD!", "WHO PUT THAT THERE?"];
const LOOKS = { house, bus, wedding, sf, moon };
const SPURTS = { bus: busSpurt, wedding: weddingSpurt, sf: sfSpurt, moon: moonSpurt }; // the scene before each level
const INK = "#33241f";

// ---- Saved best -----------------------------------------------------------
const KEY = "tall-chet-tallest";
let best = 0;
try { best = Number(localStorage.getItem(KEY)) || 0; } catch { /* storage is off */ }
function saveBest(height) {
  if (!(height > best)) return false;
  best = height;
  try { localStorage.setItem(KEY, String(height)); } catch { /* keep it for this visit */ }
  return true;
}

// ---- Sound ----------------------------------------------------------------
const sound = createSound();
for (const type of ["pointerup", "touchend", "click", "keydown"]) addEventListener(type, () => document.hidden || sound.unlock(), true);
function showMuted() {
  document.body.classList.toggle("muted", sound.muted);
  for (const b of document.querySelectorAll(".mute")) b.setAttribute("aria-label", sound.muted ? "Turn sound on" : "Mute sound");
}
const toggleSound = () => { sound.toggle(); showMuted(); };
for (const b of document.querySelectorAll(".mute")) b.onclick = () => { toggleSound(); b.blur(); };
showMuted();
/** Plays whatever falls between two moments of a scene. */
function cue(cues, before, now) {
  for (const [at, name] of cues) if (at > before && at <= now) name === "stepOut" ? sound.clear() : sound.play(name);
}

// ---- Camera ---------------------------------------------------------------
const view = {};
let sharpness = 2; // pixels per point, turned down if the phone can't keep up
function resize() {
  const w = innerWidth, h = innerHeight, dpr = Math.min(sharpness, devicePixelRatio || 1);
  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round(h * dpr);
  const unit = Math.min(w / 126, h / 190);
  const floor = h * 0.8, chetX = w * 0.29;
  Object.assign(view, {
    dpr, unit, floor, chetX,
    left: -chetX / unit, right: (w - chetX) / unit,
    topEdge: -floor / unit, bottom: (h - floor) / unit,
  });
}
addEventListener("resize", resize);
resize();

// ---- Input ----------------------------------------------------------------
const held = new Set();
const press = (id) => {
  held.add(id);
  if (mode === "paused") resume();
};
addEventListener("pointerdown", (e) => {
  if (e.target.closest("button, #card") || e.button > 0) return;
  if (mode === "intro" && introTime > 0.6) startGame(); // tap to skip
  if (mode === "spurt" && spurt.time > 0.6) spurt.then();
  press(e.pointerId);
});
for (const type of ["pointerup", "pointercancel"]) addEventListener(type, (e) => held.delete(e.pointerId));
addEventListener("touchstart", (e) => { if (!e.target.closest("button, #card")) e.preventDefault(); }, { passive: false });
addEventListener("contextmenu", (e) => e.preventDefault());
addEventListener("keydown", (e) => {
  if (e.code === "Escape" || e.code === "KeyP") {
    if (!e.repeat) mode === "paused" ? resume() : pause();
    return;
  }
  if (e.code === "KeyM" && !e.repeat && e.target !== $("name")) return toggleSound();
  if (e.code !== "Space" && e.code !== "ArrowDown") return;
  // On a card, let the space bar press the focused button as usual.
  if (!$("card").hidden && mode !== "paused") return;
  e.preventDefault();
  if (e.repeat) return;
  if (mode === "intro") startGame();
  else if (mode === "spurt") spurt.then();
  press("key");
});
addEventListener("keyup", (e) => {
  if (e.code !== "Space" && e.code !== "ArrowDown") return;
  if (held.delete("key")) e.preventDefault();
});
const away = () => { held.clear(); pause(); };
addEventListener("blur", away);
document.addEventListener("visibilitychange", () => {
  if (document.hidden) away();
  sound.hold(document.hidden || mode === "paused");
});

// ---- Screens --------------------------------------------------------------
let mode = "title";
let introTime = 0, clock = 0;
let cleared = []; // seed and presses for each level beaten so far this run
let arrived; // his height on reaching this level, for retries
let practice = false; // started part-way with ?level=, so it can't be saved
let spurt;
let seed, inputs, steps; // enough to replay this run exactly
let run, scene, fx, levelIndex = 0;

function card({ title, line = "", result = "", foot = "", button, action, second, save = false, board = false }) {
  $("title").textContent = title;
  $("line").textContent = line;
  $("result").textContent = result;
  $("best").textContent = foot;
  $("go").textContent = button;
  $("go").onclick = action;
  $("again").hidden = !second;
  $("again").textContent = second?.[0] ?? "";
  $("again").onclick = second?.[1] ?? null;
  $("save").hidden = !(save && online);
  $("board").hidden = !(board && online);
  $("scores").hidden = true;
  $("saved").textContent = "";
  $("name").value = savedName();
  $("send").disabled = false;
  $("card").hidden = false;
  $("hud").hidden = true;
  if (matchMedia("(hover: hover)").matches) $("go").focus({ preventScroll: true });
}
const count = (n, what) => `${n} ${what}${n === 1 ? "" : "s"}`;
const tallest = () => (best ? `Tallest ever: ${formatExact(best)}` : "");

function showTitle() {
  mode = "title";
  introTime = 0;
  card({ title: "Tall Chet", line: "He's 6'5\" and he won't stop growing.", foot: tallest(), button: "Start", action: startIntro, board: true });
}
function startIntro() {
  mode = "intro";
  introTime = 0;
  sound.unlock();
  sound.music("bar", true);
  held.clear();
  $("card").hidden = $("hud").hidden = true;
  $("skip").hidden = false;
  if (!startsAt()) prepare(0);
}
$("skip").onclick = () => (mode === "spurt" ? spurt.then() : startGame());

/** Which level a run begins on: 0, unless ?level= asks for practice. */
function startsAt() {
  const asked = Math.floor(Number(new URLSearchParams(location.search).get("level"))) - 1;
  return asked > 0 && asked < CONFIG.levels.length ? asked : 0;
}
/** A fresh run from the House, or from ?level=2 and so on for practice. */
function startGame() {
  const asked = startsAt();
  practice = asked > 0;
  levelIndex = 0;
  cleared = [];
  arrived = CONFIG.chet.startHeight;
  if (practice)
    for (; levelIndex < asked; levelIndex++)
      arrived = afterSpurt(arrived * 2 ** (CONFIG.levels[levelIndex].length / CONFIG.chet.doubleEvery));
  startLevel();
}
const startSpurt = () => (prepare(levelIndex + 1), play({ scene: SPURTS[CONFIG.levels[levelIndex + 1].id], to: afterSpurt(run.height), then: nextLevel }));
const startEnding = () => play({ scene: ending, to: run.height, lumps: run.lumps, then: finish });
/** A scene with no playing in it. */
function play(scene) {
  mode = "spurt";
  spurt = { time: 0, from: run.height, ...scene };
  held.clear();
  sound.music("");
  $("card").hidden = $("hud").hidden = $("hint").hidden = true;
  $("skip").hidden = false;
  document.activeElement?.blur();
}
function nextLevel() {
  cleared.push({ seed, inputs });
  arrived = afterSpurt(run.height);
  levelIndex++;
  startLevel();
}
// The next layout is worked out a little per frame while a scene is playing,
// so the level can start without a pause.
let coming;
function prepare(index) {
  const seed = Math.floor(Math.random() * 2 ** 32);
  coming = { index, seed, search: findLevel(CONFIG.levels[index], seed), plan: null };
}
function workOnIt() {
  if (!coming || coming.plan) return;
  const { done, value } = coming.search.next();
  if (done) coming.plan = value;
}
/** Starts, or retries, the current level at the height he arrived with. */
function startLevel() {
  const level = CONFIG.levels[levelIndex];
  if (coming?.index !== levelIndex) prepare(levelIndex);
  while (!coming.plan) workOnIt();
  run = createRun({ level, plan: coming.plan, height: arrived });
  seed = coming.seed;
  coming = null;
  inputs = [];
  steps = 0;
  scene = LOOKS[level.id].create(arrived);
  fx = { inches: 0, walk: 0.9, bonk: 0, shake: 0, freeze: 0, lump: 1, streak: 0, lastCoin: -9, lost: 0, twists: {}, heckle: 5, warned: new Set(), caught: false, iris: 0, up: 0, ending: 0, swings: new Map(), pops: [], bits: [], ducked: false, backTip: 0 };
  held.clear();
  mode = "play";
  sound.music(level.id);
  $("card").hidden = $("skip").hidden = true;
  $("hud").hidden = false;
  shown = {};
  document.activeElement?.blur();
}
function pause() {
  if (mode !== "play") return;
  mode = "paused";
  sound.hold(true);
  held.clear();
  card({ title: "Paused", line: "Tap anywhere to carry on.", button: "Carry on", action: resume });
}
function resume() {
  if (mode !== "paused") return;
  mode = "play";
  sound.hold(false);
  $("card").hidden = true;
  $("hud").hidden = false;
  document.activeElement?.blur();
  last = performance.now();
}
$("pause").onclick = pause;

function finish() {
  const record = !practice && (saveBest(run.height) || run.height === best);
  const foot = record ? "Tallest ever!" : tallest();
  const won = run.status === "clear";
  const last = levelIndex === CONFIG.levels.length - 1;
  const { name } = run.level;
  mode = "done";
  if (won && last) spurt.time = ending.length; // hold the last picture behind the card
  $("hint").hidden = $("skip").hidden = true;
  card({
    title: won && last ? "He fits! Nearly." : won ? `${name.replace("The ", "")} done!` : "Game over",
    line: won && last ? "You beat Tall Chet. He ended up" : won ? "Chet is now" : "You made it to",
    result: formatExact(run.height),
    foot: `${foot}\n${count(run.coins, "coin")}, ${count(run.shaves, "close shave")}`.trim(),
    ...(won && !last ? { button: "Carry on", action: startSpurt }
      : won ? { button: "Play again", action: startGame }
      : { button: levelIndex ? `Retry ${name.replace("The ", "")}` : "Play again", action: levelIndex ? startLevel : startGame }),
    second: won && last ? ["Watch the ending again", startEnding] : levelIndex && !won ? ["Start over from the House", startGame] : won ? null : ["Watch the opening", startIntro],
    save: !practice && !(won && !last), board: !(won && !last),
  });
}

// ---- Leaderboard ----------------------------------------------------------
function listScores(scores, mine) {
  $("scores").replaceChildren(...scores.map(({ name, height }, i) => {
    const row = document.createElement("li");
    for (const text of [String(i + 1), name, formatExact(height)]) row.append(Object.assign(document.createElement("span"), { textContent: text }));
    row.classList.toggle("me", name === mine);
    return row;
  }));
  $("scores").hidden = !scores.length;
  $("scores").querySelector(".me")?.scrollIntoView({ block: "nearest" });
}
$("save").addEventListener("submit", async (e) => {
  e.preventDefault();
  const name = $("name").value.trim(), from = run;
  if (!name) return $("name").focus();
  $("name").blur();
  $("send").disabled = true;
  $("saved").textContent = "Saving...";
  try {
    const result = await saveScore(name, from.height, { levels: [...cleared, { seed, inputs }] });
    if (mode !== "done" || run !== from) return;
    $("save").hidden = $("board").hidden = $("again").hidden = true;
    $("saved").textContent = result.improved ? `${result.name}, you're number ${result.rank}!` : `${result.name}, your best is still ${formatExact(result.best)}.`;
    listScores(result.scores, result.name);
  } catch (error) {
    if (mode !== "done" || run !== from) return;
    $("saved").textContent = error.message;
    $("send").disabled = false;
  }
});
$("board").onclick = async () => {
  const back = mode === "title" ? showTitle : finish;
  card({ title: "Tallest Chets", button: "Back", action: back });
  $("saved").textContent = "Loading...";
  const stillHere = () => $("title").textContent === "Tallest Chets";
  try {
    const scores = await fetchScores();
    if (!stillHere()) return;
    $("saved").textContent = scores.length ? "" : "Nobody yet. Be the first!";
    listScores(scores, savedName());
  } catch (error) {
    if (stillHere()) $("saved").textContent = error.message;
  }
};

// ---- Effects from sim events ----------------------------------------------
const gained = (inches) => (inches < 12 ? `+${inches.toFixed(1)} in` : `+${formatHeight(inches)}`);
function burst(x, y, color, count, speed) {
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2 + Math.random();
    fx.bits.push({ x, y, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed - 14, life: 0.55, color, spin: a });
  }
}
/** Coins in a row add up in one label instead of piling on top of each other. */
function popCoin(gain, y) {
  const last = fx.pops.find((p) => p.coin && p.age < 0.55);
  if (last) Object.assign(last, { coin: last.coin + gain, text: gained(last.coin + gain), age: 0.1 });
  else {
    pop(gained(gain), 12, y, "#ffd23f", 8);
    fx.pops.at(-1).coin = gain;
  }
}
function pop(text, x, y, color, size = 8) {
  fx.pops.push({ text, x, y, color, size, age: 0 });
}
function handle(e) {
  const top = -100 * (1 - (1 - CONFIG.chet.duckRatio) * run.duck);
  if (e.type === "coin") {
    fx.streak = clock - fx.lastCoin < 0.6 ? fx.streak + 1 : 0;
    fx.lastCoin = clock;
    sound.play("coin", { streak: fx.streak });
    fx.up = 0.18;
    burst(15, top + 2, "#ffd23f", 5, 24);
    popCoin(e.gain, top - 8);
  } else if (e.type === "clear") {
    sound.music("");
    sound.play("win");
  } else if (e.type === "shave") {
    sound.play("shave", { combo: e.combo });
    fx.up = 0.25;
    pop(e.combo > 1 ? `Close shave x${e.combo}` : "Close shave!", 16, top - 19, "#fff", 8);
    pop(gained(e.gain), 16, top - 10, "#ffd23f", 7);
  } else if (e.type === "backOut") {
    sound.play("backOut");
    pop("MY BACK!", 14, -112, "#ff8f7a", 11);
  } else if (e.type === "bonk") {
    sound.play("bonk", { kind: e.obstacle.kind });
    if (!e.lives) {
      sound.music("");
      fx.lost = 0.75; // the trombone waits for the yelp
    }
    fx.bonk = 1;
    fx.lump = 0;
    fx.freeze = CONFIG.bonk.freeze;
    fx.shake = calm.matches ? 0 : 1;
    fx.swings.set(e.obstacle, 0);
    burst(4, top, e.obstacle.kind === "bouquet" ? "#ff9fc0" : "#fff3a8", 9, 52);
    pop(OUCH[Math.floor(Math.random() * OUCH.length)], 14, top - 12, "#ff6b52", 11);
    navigator.vibrate?.(45);
  }
}

// ---- HUD ------------------------------------------------------------------
let shown = {};
const set = (key, value, apply) => {
  if (shown[key] === value) return;
  shown[key] = value;
  apply(value);
};
const HEART = (full) => `<svg viewBox="0 0 24 24"><path d="M12 21C3 14 2 9.500 4 6.500 6.500 3 10.500 4 12 7.500 13.500 4 17.500 3 20 6.500 22 9.500 21 14 12 21Z" fill="${full ? "#e2593f" : "#0002"}" stroke="${INK}" stroke-width="2.500" stroke-linejoin="round"/></svg>`;
function hud() {
  set("height", formatExact(run.height), (v) => ($("height").textContent = v));
  set("up", fx.up > 0, (v) => $("height").classList.toggle("up", v));
  set("lives", run.lives, (v) => {
    $("lives").innerHTML = Array.from({ length: CONFIG.bonk.lives }, (_, i) => HEART(i < v)).join("");
    $("lives").setAttribute("aria-label", `${v} lives left`);
  });
  $("meter").firstChild.style.transform = `scaleX(${run.meter})`;
  set("heat", run.lock > 0 || run.meter > 0.75 ? "hot" : run.meter > 0.45 ? "warm" : "", (v) => ($("meter").className = v));
  set("locked", run.lock > 0, (v) => $("meter").parentNode.classList.toggle("locked", v));
  $("progress").firstChild.style.transform = `scaleX(${Math.min(1, run.t / run.level.length)})`;

  // Teach by moment: how to duck, then why not to hold it forever.
  if (run.duck > 0.3) fx.ducked = true;
  if (run.lock > 0) fx.backTip = 2.5;
  const tip = run.status !== "play" ? ""
    : levelIndex && run.t < 2.4 ? `Level ${levelIndex + 1}: ${run.level.name}`
    : !levelIndex && !fx.ducked && run.t < 9 ? "Hold the screen or spacebar to duck"
    : fx.backTip > 0 ? "Let go between ducks to rest his back" : "";
  set("tip", tip, (v) => { $("hint").textContent = v; $("hint").hidden = !v; });
}

// ---- Drawing --------------------------------------------------------------
const toUnits = (shakeX = 0, shakeY = 0) => {
  const { dpr, unit, chetX, floor } = view;
  ctx.setTransform(dpr * unit, 0, 0, dpr * unit, dpr * (chetX + shakeX * unit), dpr * (floor + shakeY * unit));
};
function iris(open) {
  if (open >= 1) return;
  const { left, right, topEdge, bottom } = view;
  const far = Math.hypot(Math.max(-left, right), Math.max(-topEdge, bottom)) + 10;
  ctx.beginPath();
  ctx.rect(left - 5, topEdge - 5, right - left + 10, bottom - topEdge + 10);
  const r = Math.max(0, far * open * open);
  ctx.moveTo(2 + r, -80);
  ctx.arc(2, -80, r, 0, Math.PI * 2);
  ctx.fillStyle = INK;
  ctx.fill("evenodd");
}
const words = (...rest) => lettering(ctx, view, ...rest);

/** 0 lit, 1 dark. Flickers as it goes, unless motion is turned down. */
function darkness() {
  const { blackout } = run.level;
  if (!blackout || run.status !== "play") return 0;
  const age = run.t - blackout.from, left = blackout.to - run.t;
  if (age < 0 || left < 0) return 0;
  const fade = Math.min(1, age / 0.7, left / 0.4);
  const flicker = !calm.matches && !run.level.meteors; // the Moon has enough flashing already
  return fade < 1 && flicker && age < 0.7 ? fade * (Math.floor(age * 14) % 2 ? 0.35 : 1) : fade;
}

/** 0 still, 1 shaking. */
function quaking() {
  const { quake } = run.level;
  if (!quake || run.status !== "play") return 0;
  return Math.max(0, Math.min(1, (run.t - quake.from) * 2, (quake.to - run.t) * 2));
}

/**
 * The rules move in fixed ticks that never quite match the screen's. This is
 * where everything is at the exact moment of drawing, so nothing judders.
 */
function thisInstant() {
  const lead = run.status === "play" && fx.freeze <= 0 ? spare : 0;
  const moved = lead * run.level.speed;
  return {
    t: run.t + lead, dist: run.dist + moved, inches: fx.inches + (moved * run.height) / 100,
    walk: fx.walk - strideOver(moved),
    duck: Math.min(1, Math.max(0, run.duck + (run.duck - (fx.wasDuck ?? run.duck)) * (lead / STEP))),
  };
}

function drawPlay() {
  const at = thisInstant();
  const quake = quaking();
  const shake = fx.shake * CONFIG.bonk.shake;
  // A bonk rattles the picture. A quake rolls it, slowly enough to follow him.
  const roll = calm.matches ? 0 : quake;
  toUnits(Math.sin(clock * 71) * shake + Math.sin(clock * 7.3) * 0.9 * roll, Math.cos(clock * 57) * shake + Math.sin(clock * 11) * 0.8 * roll);
  const { meteors } = run.level;
  // How overwhelming it should look. Gentle if motion is turned down.
  const wild = !meteors ? 0 : calm.matches ? 0.1 : run.t > meteors.storm ? 1 : 0.35 + (0.5 * run.t) / run.level.length;
  if (meteors && !calm.matches) {
    ctx.rotate(Math.sin(clock * 0.9) * 0.014 * wild);
    ctx.scale(1.03, 1.03);
  }
  const { ceiling } = run.level;
  // Draw a little past the screen so the shake never shows an edge.
  const wide = { left: view.left - 4, right: view.right + 4, topEdge: view.topEdge - 4, bottom: view.bottom + 4 };
  const look = LOOKS[run.level.id];
  look.draw(ctx, wide, scene, { inches: at.inches, height: run.height, time: clock, ceiling, quake, wild });

  const dark = darkness();
  if (dark > 0) {
    ctx.globalAlpha = dark;
    wash(ctx, "dark", "", (c, { left, top, width, height }) => {
      const glow = c.createRadialGradient(0, -50, 24, 0, -50, 92);
      glow.addColorStop(0, "rgba(20,14,44,0.12)");
      glow.addColorStop(1, "rgba(20,14,44,0.93)");
      c.fillStyle = glow;
      c.fillRect(left, top, width, height);
    });
    look.drawInDark(ctx, wide, scene, { inches: at.inches, height: run.height, time: clock });
    ctx.globalAlpha = 1;
  }
  // In the dark, things fade in as they come close.
  const shown = (x) => (dark > 0 ? 1 - dark * Math.min(1, Math.max(0, (x - run.level.blackout.reveal) / 14)) : 1);

  const place = (o) => ahead(o, at.dist);
  const visible = run.obstacles.filter((o) => place(o) < view.right + 5 && place(o) + o.width + 40 > view.left);
  const now = (o) => (o.bob ? { ...o, gap: gapAt(o, at.t, run.level) } : o); // where the quake has it
  for (const o of visible) look.drawObstacleBack(ctx, now(o), place(o));
  for (const i of run.items) {
    const x = i.x - at.dist;
    ctx.globalAlpha = shown(x);
    if (!i.taken && x > view.left - 6 && x < view.right + 6) drawCoin(ctx, x, i.y, CONFIG.coin.radius, clock);
  }

  ctx.globalAlpha = 1;
  const over = run.status === "over";
  ctx.fillStyle = "#33241f33";
  ctx.beginPath();
  ctx.ellipse(0, 1, 17, 1.8, 0, 0, 7);
  ctx.fill();
  const blink = run.invincible > 0 && run.status === "play" && fx.bonk < 0.4 && Math.floor(clock * 12) % 2;
  ctx.save();
  ctx.globalAlpha = blink ? 0.45 : 1;
  const size = bodyScale(run.lumps);
  ctx.scale(size, size);
  const p = pose({
    duck: over ? Math.min(1, fx.ending * 1.1) : at.duck,
    height: run.height, walk: at.walk, stride: over ? 0.5 : CONFIG.chet.stride,
    bonk: over ? 0.5 + 0.2 * Math.sin(clock * 6) : fx.bonk,
    lumps: run.lumps, lumpSize: fx.lump,
    strain: run.lock > 0 ? 1 : Math.max(0, (run.meter - 0.5) * 2),
  });
  drawChet(ctx, p);
  if (over || fx.bonk > 0.05)
    for (let i = 0; i < 4; i++) {
      const a = clock * 5 + (i * Math.PI) / 2;
      star(ctx, p.head.x + Math.cos(a) * 13 * p.k, p.top - 3 * p.k + Math.sin(a) * 3 * p.k, 2.6 * p.k, a);
    }
  ctx.restore();

  for (const o of fx.warned) {
    const seconds = (o.x - at.dist - CONFIG.chet.headFront) / run.level.speed;
    if (seconds > 0 && run.status === "play") look.drawWarning(ctx, view, { ...o, warn: meteors.warn }, seconds, place(o) < view.right - 4, clock);
  }
  // Obstacles pass in front, so it's clear what is about to hit him.
  for (const o of visible) {
    const age = fx.swings.get(o);
    ctx.globalAlpha = o.rush ? 1 : shown(place(o));
    look.drawObstacle(ctx, now(o), place(o), ceiling, age === undefined ? 0 : Math.sin(age * 13) * 0.4 * Math.exp(-age * 2.6), clock);
  }
  ctx.globalAlpha = 1;
  look.drawOver?.(ctx, wide, { inches: at.inches, height: run.height, time: clock, ceiling });
  if (run.status === "clear" && look.finale) {
    const { hand } = p.far.arm;
    look.drawFinale(ctx, view, { x: hand.x * size, y: hand.y * size }, fx.ending, clock);
  }
  for (const b of fx.bits) star(ctx, b.x, b.y, 2.4 * Math.min(1, b.life * 3), b.spin, b.color);
  for (const w of fx.pops) {
    const grow = Math.min(1, w.age / 0.1);
    ctx.globalAlpha = Math.min(1, (1 - w.age) * 4);
    words(w.text, w.x, w.y - w.age * 9, w.size * grow + 0.01, w.color);
  }
  ctx.globalAlpha = 1;
  iris(fx.iris);
}
// ---- Loop -----------------------------------------------------------------
let last = performance.now(), spare = 0;
function advance(dt) {
  if (fx.freeze > 0) {
    fx.freeze -= dt;
    return;
  }
  const before = run.dist;
  spare += dt;
  while (spare >= STEP) {
    spare -= STEP;
    if (run.status !== "play") continue;
    const duck = held.size > 0;
    fx.wasDuck = run.duck;
    if (duck !== (inputs.length % 2 === 1)) inputs.push(steps);
    step(run, { duck });
    steps++;
    fx.inches += (run.level.speed * STEP * run.height) / 100;
    if (run.events.length) run.events.splice(0).forEach(handle);
    if (fx.freeze > 0) { spare = 0; break; }
  }
  if (run.status === "clear") { // stroll on behind the card
    run.dist += run.level.speed * dt;
    run.duck = Math.max(0, run.duck - dt / CONFIG.duck.upTime);
    run.meter = Math.max(0, run.meter - dt * CONFIG.back.drain);
    fx.inches += (run.level.speed * dt * run.height) / 100;
  }
  const { level } = run, look = LOOKS[level.id];
  if (run.status === "play") {
    for (const [kind, { start, end, sounds }] of Object.entries(look.twists ?? {})) {
      const { from, storm = from, to = Infinity } = level[kind];
      const on = run.t >= storm && run.t < to;
      if (on === !!fx.twists[kind]) continue;
      fx.twists[kind] = on;
      if (kind === "blackout") sound.muffle(on);
      if (kind === "meteors") sound.wild(on);
      if (on || end) {
        sound.play(sounds[on ? 0 : 1]);
        pop(on ? start : end, 10, -116, on ? "#8fdcff" : "#ffd23f", 9.5);
      }
    }
    for (const o of run.obstacles)
      if (o.rush && !fx.warned.has(o) && (o.x - run.dist - CONFIG.chet.headFront) / level.speed < level.meteors.warn) {
        fx.warned.add(o);
        sound.play("incoming");
      }
    if (look.heckles && (fx.heckle -= dt) < 0) {
      fx.heckle = 3 + Math.random() * 3;
      sound.play("heckle");
    }
  }
  if (run.status === "clear" && look.finale && !fx.caught && fx.ending > look.finale.catchAt) {
    fx.caught = true;
    sound.play(look.finale.sound);
    pop(look.finale.shout, 12, -108, "#ff9fc0", 11);
  }
  fx.walk -= strideOver(run.dist - before);
  fx.bonk = Math.max(0, fx.bonk - dt / 0.75);
  fx.shake = Math.max(0, fx.shake - dt / 0.3);
  fx.lump = Math.min(1, fx.lump + dt / 0.35);
  fx.iris = Math.min(1, fx.iris + dt / 0.6);
  fx.up -= dt;
  fx.backTip -= dt;
  for (const [o, age] of fx.swings) fx.swings.set(o, age + dt);
  for (const b of fx.bits) { b.x += b.vx * dt; b.y += b.vy * dt; b.vy += 90 * dt; b.life -= dt; b.spin += dt * 6; }
  for (const w of fx.pops) w.age += dt;
  fx.bits = fx.bits.filter((b) => b.life > 0);
  fx.pops = fx.pops.filter((w) => w.age < 1);
  if (fx.lost > 0 && (fx.lost -= dt) <= 0) sound.play("lose");
  if (run.status !== "play") {
    fx.ending += dt;
    if (mode === "play" && fx.ending > (run.status === "over" ? 1.5 : look.finale?.length ?? 0.6)) run.status === "clear" && levelIndex === CONFIG.levels.length - 1 ? startEnding() : finish();
  }
}
/** If the phone can't keep up, draw fewer pixels, as long as that helps. */
const pace = { frames: 0, time: 0, before: 0, settled: false };
function keepUp(ms) {
  if (pace.settled || mode !== "play" || ms > 250) return;
  pace.time += ms;
  if (++pace.frames < 75) return;
  const average = pace.time / pace.frames;
  pace.frames = pace.time = 0;
  if (pace.before && average > pace.before * 0.92) { // no better, so put it back
    sharpness = pace.was;
    pace.settled = true;
  } else if (average > 20 && sharpness > 1) {
    pace.before = average;
    pace.was = sharpness;
    sharpness = Math.max(1, sharpness - 0.5);
  } else return void (pace.before = 0);
  resize();
}
function frame(now) {
  keepUp(now - last);
  const dt = Math.min(0.05, Math.max(0, now - last) / 1000);
  last = now;
  if (mode !== "paused") clock += dt;
  if (mode === "title" || mode === "intro") {
    if (mode === "intro") {
      cue(INTRO_CUES, introTime, introTime + dt);
      introTime += dt;
    }
    toUnits();
    drawBar(ctx, view, introTime, clock);
    if (mode === "intro") iris(Math.max(0, (INTRO_LENGTH - introTime) / 0.7));
    if (introTime >= INTRO_LENGTH) startGame();
  } else if (mode === "spurt") {
    cue(spurt.scene.cues, spurt.time, spurt.time + dt);
    spurt.time += dt;
    toUnits();
    spurt.scene.draw(ctx, view, spurt, clock, calm.matches);
    iris(Math.min(1, spurt.time / 0.5, spurt.scene === ending ? 1 : Math.max(0, (spurt.scene.length - spurt.time) / 0.7)));
    if (spurt.time >= spurt.scene.length) spurt.then();
  } else if (mode === "done" && run.status === "clear" && spurt?.scene === ending) {
    toUnits();
    ending.draw(ctx, view, spurt, clock, calm.matches);
  } else {
    if (mode !== "paused") advance(dt);
    drawPlay();
    hud();
  }
  if (mode === "spurt" || mode === "intro") workOnIt();
  sound.follow(mode === "play" && run.status === "play" ? run : null);
  requestAnimationFrame(frame);
}

// Lets the automated browser test look at the game without changing it.
window.tallChet = { get run() { return run; }, get mode() { return mode; }, get drawn() { return run && thisInstant(); }, held, sound };
showTitle();
requestAnimationFrame(frame);
