// Talks to the friends leaderboard. The page works fine without it.
const NAME = "tall-chet-name", DEVICE = "tall-chet-device";
const memory = {};
const load = (key) => { try { return localStorage.getItem(key) ?? memory[key] ?? ""; } catch { return memory[key] ?? ""; } };
const store = (key, value) => { memory[key] = value; try { localStorage.setItem(key, value); } catch { /* this visit only */ } };

export const online = location.protocol.startsWith("http");
export const savedName = () => load(NAME);

// A random key made on this device, so nobody else can overwrite your name.
function device() {
  let id = load(DEVICE);
  if (!id) {
    const hex = [...crypto.getRandomValues(new Uint8Array(16))].map((b) => b.toString(16).padStart(2, "0")).join("");
    id = hex.replace(/^(.{8})(.{4})(.{4})(.{4})/, "$1-$2-$3-$4-");
    store(DEVICE, id);
  }
  return id;
}

async function call(options) {
  let response, body;
  try {
    response = await fetch("/api/scores", { ...options, signal: AbortSignal.timeout?.(10000) });
    body = await response.json();
  } catch {
    throw new Error("Can't reach the leaderboard. Try again.");
  }
  if (!response.ok) throw new Error(body.error ?? "Can't reach the leaderboard. Try again.");
  return body;
}

export const fetchScores = async () => (await call()).scores;

export async function saveScore(name, height, run) {
  const result = await call({
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name, height, run, device: device() }),
  });
  store(NAME, result.name);
  return result;
}
