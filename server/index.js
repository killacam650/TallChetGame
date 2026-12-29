// Serves the friends leaderboard at /api/scores. Everything else is static.
import { DurableObject } from "cloudflare:workers";
import { cleanName, replay, validRun } from "../public/replay.js";

const SHOWN = 50, MAX_PLAYERS = 5000, MAX_BODY = 60000, PER_MINUTE = 30;
const OLD_PAGE = "The game has been updated. Refresh the page and play again.";
const json = (body, status = 200) =>
  Response.json(body, { status, headers: { "Cache-Control": "no-store", "X-Robots-Tag": "noindex, nofollow", "X-Content-Type-Options": "nosniff" } });
const fail = (error, status) => json({ error }, status);

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (!url.pathname.startsWith("/api/")) return env.ASSETS.fetch(request);
    if (url.pathname !== "/api/scores") return fail("Not found.", 404);
    if (request.method !== "GET" && request.method !== "POST") return fail("Not allowed.", 405);
    if (request.method === "POST") {
      const origin = request.headers.get("Origin");
      if (origin && origin !== url.origin) return fail("Not allowed.", 403);
      if (Number(request.headers.get("Content-Length")) > MAX_BODY) return fail("Too big.", 413);
    }
    return env.BOARD.get(env.BOARD.idFromName("friends")).fetch(request);
  },
};

export class Board extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.sql = ctx.storage.sql;
    this.recent = new Map(); // visitor address to recent saves; memory only
    this.sql.exec(`CREATE TABLE IF NOT EXISTS players (
      name_key TEXT PRIMARY KEY, name TEXT NOT NULL, owner TEXT NOT NULL,
      height REAL NOT NULL, saved_at INTEGER NOT NULL)`);
    this.sql.exec("CREATE INDEX IF NOT EXISTS by_height ON players (height DESC, saved_at)");
  }

  async fetch(request) {
    return request.method === "GET" ? json({ scores: this.top() }) : this.save(request);
  }

  top() {
    return this.sql.exec("SELECT name, height FROM players ORDER BY height DESC, saved_at LIMIT ?", SHOWN).toArray();
  }

  tooMany(who) {
    const now = Date.now();
    for (const [key, times] of this.recent) if (times.at(-1) < now - 60000) this.recent.delete(key);
    const times = (this.recent.get(who) ?? []).filter((t) => t > now - 60000);
    times.push(now);
    this.recent.set(who, times.slice(-PER_MINUTE - 1));
    return times.length > PER_MINUTE;
  }

  async save(request) {
    if (this.tooMany(request.headers.get("CF-Connecting-IP") ?? "local")) return fail("Too many saves. Wait a minute.", 429);
    let body;
    try {
      const text = await request.text();
      if (text.length > MAX_BODY) return fail("Too big.", 413);
      body = JSON.parse(text);
    } catch {
      return fail("That score didn't arrive properly.", 400);
    }
    const name = cleanName(body?.name);
    if (!name) return fail("Use 1 to 14 letters or numbers for your name.", 400);
    // Pages opened before the game had more than one level.
    if (Array.isArray(body.run?.inputs)) return fail(OLD_PAGE, 409);
    if (typeof body.device !== "string" || !/^[0-9a-f-]{36}$/.test(body.device) || !validRun(body.run))
      return fail("That score didn't arrive properly.", 400);

    const run = replay(body.run);
    if (!run || !(Math.abs(run.height / body.height - 1) < 0.001)) return fail(OLD_PAGE, 409);
    const { height } = run;

    // Only a scrambled copy of the device's key is kept.
    const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(body.device));
    const owner = [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
    const key = name.toLowerCase();
    const old = this.sql.exec("SELECT owner, height FROM players WHERE name_key = ?", key).toArray()[0];
    if (old && old.owner !== owner) return fail(`Someone else is already ${name}. Pick another name.`, 409);
    if (!old && this.sql.exec("SELECT COUNT(*) AS n FROM players").one().n >= MAX_PLAYERS) return fail("The leaderboard is full.", 507);
    if (!old || height > old.height)
      this.sql.exec(
        `INSERT INTO players VALUES (?, ?, ?, ?, ?)
         ON CONFLICT(name_key) DO UPDATE SET name = excluded.name, height = excluded.height, saved_at = excluded.saved_at`,
        key, name, owner, height, Date.now(),
      );
    const best = Math.max(height, old?.height ?? 0);
    const rank = this.sql.exec("SELECT COUNT(*) AS n FROM players WHERE height > ?", best).one().n + 1;
    return json({ name, best, rank, improved: !old || height > old.height, scores: this.top() });
  }
}
