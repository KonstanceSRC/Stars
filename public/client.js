import { initRatings, computeRatings } from "./ratings-browser.js";

const BAR_MAX = 10;

const SKILLS = [
  { key: "aim", label: "AIM", cls: "bar-aim" },
  { key: "speed", label: "SPD", cls: "bar-speed" },
  { key: "stamina", label: "STAM", cls: "bar-stam" },
  { key: "precision", label: "PREC", cls: "bar-prec" },
  { key: "tech", label: "TECH", cls: "bar-tech" },
];

const VISIBLE_STATES = new Set(["selectPlay"]);

const TOSU_HOST = new URLSearchParams(location.search).get("tosuHost") || location.host;
const TOSU_WS_URL = `ws://${TOSU_HOST}/websocket/v2`;
const TOSU_FILE_URL = `http://${TOSU_HOST}/files/beatmap/file`;
const DEMO = new URLSearchParams(location.search).has("demo");

const panelEl = document.getElementById("panel");
const barsEl = document.getElementById("bars");
const titleEl = document.getElementById("title");
const subEl = document.getElementById("sub");
const starsEl = document.getElementById("stars");
const connEl = document.getElementById("conn");

function render(state) {
  if (!state.visible) {
    panelEl.style.display = "none";
    return;
  }
  panelEl.style.display = "";

  connEl.textContent = state.connected ? "tosu: connected" : "tosu: disconnected";
  connEl.className = state.connected ? "connected" : "disconnected";

  if (!state.meta || !state.ratings) {
    titleEl.textContent = state.connected ? "Waiting for a beatmap..." : "Waiting for tosu...";
    subEl.textContent = "";
    starsEl.textContent = "";
    barsEl.innerHTML = "";
    return;
  }

  const { meta, ratings } = state;
  titleEl.textContent = `${meta.artist} - ${meta.title}`;
  subEl.textContent = `[${meta.version}]${meta.mods ? " +" + meta.mods : ""}  CS${ratings.cs} AR${ratings.ar} OD${ratings.od}`;
  starsEl.textContent = `${ratings.stars}★`;

  const rows = SKILLS.slice();
  if (ratings.flashlight > 0.5) {
    rows.push({ key: "flashlight", label: "FL", cls: "bar-fl" });
  }

  barsEl.innerHTML = rows
    .map((s) => {
      const value = ratings[s.key] ?? 0;
      const pct = Math.min(100, (value / BAR_MAX) * 100);
      return `
        <div class="bar-row ${s.cls}">
          <div class="bar-label">${s.label}</div>
          <div class="bar-track"><div class="bar-fill" style="width:${pct}%"></div></div>
          <div class="bar-value">${value.toFixed(2)}</div>
        </div>
      `;
    })
    .join("");
}

let lastKey = null;
let lastMeta = null;
let lastRatings = null;
let lastVisible = false;
let connected = false;

function currentState() {
  return { meta: lastMeta, ratings: lastRatings, connected, visible: lastVisible };
}

async function handleMessage(msg) {
  const stateName = msg?.state?.name ?? "";
  const visible = VISIBLE_STATES.has(stateName);
  if (visible !== lastVisible) {
    lastVisible = visible;
    render(currentState());
  }

  const checksum = msg?.beatmap?.checksum;
  const modsNumber = msg?.play?.mods?.number ?? 0;
  if (!checksum) return;

  const key = `${checksum}:${modsNumber}`;
  if (key === lastKey) return;
  lastKey = key;

  lastMeta = {
    title: msg?.beatmap?.title ?? "",
    artist: msg?.beatmap?.artist ?? "",
    version: msg?.beatmap?.version ?? "",
    mods: msg?.play?.mods?.name ?? "",
  };

  try {
    const res = await fetch(TOSU_FILE_URL);
    if (!res.ok) throw new Error(`beatmap file fetch failed: ${res.status}`);
    const osuText = await res.text();
    lastRatings = computeRatings(osuText, modsNumber);
  } catch (err) {
    console.error("[ratings] failed to compute:", err);
    lastRatings = null;
  }

  render(currentState());
}

function connectTosu() {
  const ws = new WebSocket(TOSU_WS_URL);

  ws.onopen = () => {
    connected = true;
    render(currentState());
  };

  ws.onmessage = (ev) => {
    let msg;
    try {
      msg = JSON.parse(ev.data);
    } catch {
      return;
    }
    handleMessage(msg);
  };

  ws.onclose = () => {
    connected = false;
    render(currentState());
    setTimeout(connectTosu, 3000);
  };

  ws.onerror = () => ws.close();
}

function runDemo() {
  connected = true;
  lastVisible = true;
  lastMeta = { title: "Blue Zenith", artist: "xi", version: "FOUR DIMENSIONS", mods: "HDDT" };
  lastRatings = {
    stars: 6.83, aim: 3.42, speed: 3.71, stamina: 2.95,
    precision: 4.1, tech: 2.6, flashlight: 0, cs: 4, ar: 10, od: 9,
  };
  render(currentState());
}

(async () => {
  await initRatings();
  if (DEMO) {
    runDemo();
  } else {
    connectTosu();
  }
})();
