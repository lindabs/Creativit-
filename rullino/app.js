import { CONFIG } from "./config.js";

const BUCKET = "rullino";
const MAX_SIDE = 2048;     // lato lungo della foto salvata (ottimo per Instagram)
const QUALITY = 0.86;      // qualità JPEG
const THUMB_SIDE = 640;    // miniatura per galleria e provino a contatto
const THUMB_QUALITY = 0.8;
const MINI_SIDE = 220;     // anteprima salvata sul telefono, per scegliere la candidata
const COUNTDOWN = CONFIG.COUNTDOWN_SECONDI ?? 30;
const fallbackReveal = new Date(CONFIG.SVILUPPO).getTime();

const $ = (id) => document.getElementById(id);
const $$ = (sel) => document.querySelectorAll(sel);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const store = {
  get: (k, d = null) => { try { return localStorage.getItem("rl_" + k) ?? d; } catch { return d; } },
  set: (k, v) => { try { localStorage.setItem("rl_" + k, v); return true; } catch { return false; } },
  json: (k, d) => { try { return JSON.parse(localStorage.getItem("rl_" + k)) ?? d; } catch { return d; } },
  setJson: (k, v) => store.set(k, JSON.stringify(v)),
};

let sb = null;
let offset = 0;               // ora del server − ora del telefono (ms), per un countdown uguale per tutti
let revealMs = fallbackReveal; // momento dello sviluppo, sull'orologio del server
let revealing = false;
let inGallery = false;
let pending = null;           // { full, thumb, mini } dello scatto in anteprima
let mission = { t: "", k: "base" };
let galleryItems = [];
let filter = "all";
let lbList = [];
let lbPos = -1;
let podio = {};               // podio pubblicato
let draft = {};               // podio in preparazione (solo regia, sul telefono di Linda)
let slideTimer = null;
let announcing = false;
let shownRoll = null;          // rullino mostrato in fotocamera (per accorgersi del cambio)

const regia = (() => {
  const q = new URLSearchParams(location.search).get("regia");
  if (q) {
    store.set("regia", q);
    const rest = new URLSearchParams(location.search);
    rest.delete("regia");
    history.replaceState(null, "", location.pathname + (rest.toString() ? "?" + rest : ""));
  }
  return store.get("regia");
})();

/* ---------- utilità ---------- */

function show(screen) {
  $$(".screen").forEach((s) => s.classList.toggle("active", s.id === "s-" + screen));
  window.scrollTo(0, 0);
}
const activeScreen = () => document.querySelector(".screen.active")?.id?.slice(2);

function toast(msg, ms = 2600) {
  const t = $("toast");
  t.textContent = msg;
  t.hidden = false;
  clearTimeout(toast._t);
  toast._t = setTimeout(() => (t.hidden = true), ms);
}

const parseTs = (s) => (typeof s === "string" ? Date.parse(s.replace(/(\.\d{3})\d+/, "$1")) : NaN);
const now = () => Date.now() + offset;
const isRevealed = () => now() >= revealMs;

async function syncState() {
  try {
    const t0 = Date.now();
    const { data, error } = await sb.rpc("stato");
    const t1 = Date.now();
    if (error || !data) return false;
    const srv = parseTs(data.now);
    if (!isNaN(srv)) offset = srv - (t0 + t1) / 2;
    const r = parseTs(data.reveal);
    revealMs = isNaN(r) ? fallbackReveal : r;
    podio = data.podio && typeof data.podio === "object" ? data.podio : {};
    return true;
  } catch {
    return false;
  }
}

function uuid() {
  if (crypto.randomUUID) return crypto.randomUUID();
  const b = crypto.getRandomValues(new Uint8Array(16));
  b[6] = (b[6] & 15) | 64; b[8] = (b[8] & 63) | 128;
  const h = [...b].map((x) => x.toString(16).padStart(2, "0")).join("");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}

function deviceId() {
  let id = store.get("device");
  if (!id) { id = uuid().replace(/-/g, ""); store.set("device", id); }
  return id;
}

/* ---------- rullini della giornata ---------- */

const ROLLS = (CONFIG.RULLINI || []).map((r, idx) => ({
  ...r, idx, missioni: r.missioni || [], oro: r.oro || [],
  endMs: r.fino ? new Date(r.fino).getTime() : Infinity,
}));
const TOTAL_SHOTS = ROLLS.reduce((a, r) => a + r.scatti, 0);
const openMs = CONFIG.APERTURA ? new Date(CONFIG.APERTURA).getTime() : -Infinity;
const rollAt = (t) => ROLLS.find((r) => t < r.endMs) || ROLLS[ROLLS.length - 1];
const currentRoll = () => rollAt(now());
const nextRoll = (r) => ROLLS[r.idx + 1] || null;
const rollById = (id) => ROLLS.find((r) => r.id === id);
const isOpen = () => !!regia || now() >= openMs;
const lcFirst = (s) => s.charAt(0).toLowerCase() + s.slice(1);

const used = (r = currentRoll()) => parseInt(store.get("used_" + r.id, "0"), 10) || 0;
const left = (r = currentRoll()) => Math.max(0, r.scatti - used(r));
const usedTotal = () => ROLLS.reduce((a, r) => a + used(r), 0);
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
// orari e date sempre nell'ora italiana, qualunque sia il fuso del telefono
const TZ = "Europe/Rome";
const hhmm = (ts) => new Date(ts).toLocaleTimeString("it-IT", { hour: "2-digit", minute: "2-digit", timeZone: TZ });
const dayText = (ts, opts) => new Date(ts).toLocaleDateString("it-IT", { ...opts, timeZone: TZ });
const stampText = (ts) => {
  const p = Object.fromEntries(new Intl.DateTimeFormat("it-IT", { day: "numeric", month: "numeric", year: "2-digit", timeZone: TZ })
    .formatToParts(new Date(ts)).map((x) => [x.type, x.value]));
  return `${p.day} ${p.month} '${p.year}`;
};
const normName = (s) => (s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim().replace(/\s+/g, " ");

/* ---------- suono dello scatto ---------- */

let actx = null;
function shutterSound() {
  try {
    actx ||= new (window.AudioContext || window.webkitAudioContext)();
    actx.resume?.();
    const t = actx.currentTime;
    // "clic" dell'otturatore + due scatti della rotella che fa avanzare il rullino
    [[0, 3200, 0.05, 0.7], [0.16, 1500, 0.03, 0.45], [0.24, 1500, 0.03, 0.45]].forEach(([at, freq, len, vol]) => {
      const buf = actx.createBuffer(1, Math.floor(actx.sampleRate * len), actx.sampleRate);
      const ch = buf.getChannelData(0);
      for (let j = 0; j < ch.length; j++) ch[j] = (Math.random() * 2 - 1) * Math.pow(1 - j / ch.length, 3);
      const src = actx.createBufferSource();
      src.buffer = buf;
      const f = actx.createBiquadFilter();
      f.type = "bandpass";
      f.frequency.value = freq;
      const g = actx.createGain();
      g.gain.value = vol;
      src.connect(f).connect(g).connect(actx.destination);
      src.start(t + at);
    });
  } catch {}
  try { navigator.vibrate?.([25, 120, 15, 60, 15]); } catch {}
}

/* ---------- missioni ---------- */

function personalMissions() {
  const n = normName(store.get("name", ""));
  const out = [];
  for (const [k, list] of Object.entries(CONFIG.MISSIONI_PERSONALI || {})) {
    const kk = normName(k);
    if (kk && (n === kk || n.startsWith(kk + " "))) out.push(...list);
  }
  return out;
}

function missionKind(t, r = currentRoll()) {
  if (personalMissions().includes(t)) return "pers";
  if (r.oro.includes(t)) return "oro";
  if (r.missioni.includes(t)) return "base";
  return null;
}

const doneMissions = () => store.json("missions", []);

function pickMission(allowGold = true) {
  const r = currentRoll();
  let done = doneMissions();
  const free = (list) => list.filter((m) => !done.includes(m) && m !== mission.t);
  const pers = free(personalMissions());
  const gold = free(r.oro);
  let base = free(r.missioni);
  if (pers.length && (Math.random() < 0.4 || left() <= pers.length)) {
    mission = { t: pick(pers), k: "pers" };
  } else if (allowGold && gold.length && Math.random() < 1 / (CONFIG.ORO_OGNI || 15)) {
    mission = { t: pick(gold), k: "oro" };
  } else {
    if (!base.length) {
      done = done.filter((m) => !r.missioni.includes(m));
      store.setJson("missions", done);
      base = r.missioni.filter((m) => m !== mission.t);
    }
    mission = { t: pick(base) || r.missioni[0] || "", k: "base" };
  }
  store.setJson("mission", { ...mission, r: r.id });
  renderMission();
}

function renderMission() {
  const labels = { base: "La tua missione", oro: "✨ Missione d'oro ✨", pers: "💌 Missione speciale, solo per te" };
  $("mission-label").textContent = labels[mission.k] || labels.base;
  $("mission-text").textContent = mission.t;
  $("mission-card").classList.toggle("gold", mission.k === "oro");
  $("mission-card").classList.toggle("personal", mission.k === "pers");
}

// 📋 Elenco delle missioni ancora da fare nel rullino attivo (le d'oro restano nascoste)
function renderMissionList() {
  const r = currentRoll();
  const done = doneMissions();
  const pers = personalMissions().filter((m) => !done.includes(m));
  let base = r.missioni.filter((m) => !done.includes(m));
  if (!base.length) base = r.missioni.slice();
  const list = $("mission-list");
  list.replaceChildren();
  const add = (t, k) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "mission-item" + (k === "pers" ? " personal" : "") + (t === mission.t ? " current" : "");
    b.textContent = (k === "pers" ? "💌 " : "") + t;
    b.onclick = () => {
      mission = { t, k };
      store.setJson("mission", { ...mission, r: r.id });
      renderMission();
      closeSheets();
    };
    list.appendChild(b);
  };
  pers.forEach((t) => add(t, "pers"));
  base.forEach((t) => add(t, "base"));
}

function markMissionDone() {
  const done = doneMissions();
  done.push(mission.t);
  store.setJson("missions", done);
}

/* ---------- fotocamera ---------- */

function renderCamera() {
  const r = currentRoll();
  shownRoll = r.id;
  $("left").textContent = left(r);
  $("roll-name").textContent = r.nome;
  $("roll-kicker").textContent = r.fino ? `Fino alle ${hhmm(r.endMs)}` : "Fino allo sviluppo";
  $("consiglio").textContent = r.consiglio || "";
  const film = $("film");
  film.innerHTML = "";
  film.style.setProperty("--per-row", r.scatti <= 12 ? r.scatti : Math.ceil(r.scatti / 2));
  for (let i = 0; i < r.scatti; i++) {
    const f = document.createElement("i");
    if (i < used(r)) f.className = "used";
    film.appendChild(f);
  }
  const saved = store.json("mission", null);
  const kind = saved && saved.r === r.id && missionKind(saved.t, r);
  if (kind) { mission = { t: saved.t, k: kind }; renderMission(); }
  else pickMission();
  renderExtras();
}

function renderExtras() {
  const cand = store.get("cand");
  $$("[data-candidata-label]").forEach((e) => (e.textContent = cand ? "Candidata scelta ✓" : "Candida la tua migliore"));
  $$("[data-open-candidata]").forEach((e) => e.classList.toggle("todo", !cand && usedTotal() > 0));
  const ded = store.get("dedica");
  $$("[data-dedica-label]").forEach((e) => (e.textContent = ded ? "Dedica scritta ✓" : "Dedica a Linda"));
}

function goStart() {
  if (isRevealed()) return triggerReveal();
  if (!isOpen()) return showClosed();
  if (!store.get("name")) return show("welcome");
  goCamera();
}

function showClosed() {
  $("closed-when").textContent = "Si apre " + dayText(openMs, { weekday: "long", day: "numeric", month: "long" }) + ", alle " + hhmm(openMs);
  updateClosed();
  show("closed");
}

function updateClosed() {
  const ms = Math.max(0, openMs - now());
  const d = Math.floor(ms / 864e5), h = Math.floor(ms / 36e5) % 24, m = Math.floor(ms / 6e4) % 60, sec = Math.floor(ms / 1000) % 60;
  const parts = d ? [`${d} ${d === 1 ? "giorno" : "giorni"}`, `${h} ${h === 1 ? "ora" : "ore"}`]
    : h ? [`${h} ${h === 1 ? "ora" : "ore"}`, `${m} min`] : [`${m} min`, `${sec} s`];
  $("closed-left").textContent = "Mancano " + parts.join(" e ");
}

function goCamera() {
  if (isRevealed()) return triggerReveal();
  if (!isOpen()) return showClosed();
  if (left() <= 0) return goDone();
  renderCamera();
  show("camera");
}

function goDone() {
  if (inGallery || revealing) return;
  const r = currentRoll();
  shownRoll = r.id;
  const next = nextRoll(r);
  $$("[data-nome]").forEach((e) => (e.textContent = store.get("name", "")));
  $("done-kicker").textContent = next ? r.nome : "Rullino completo";
  $("done-title").textContent = next ? "Rullino finito!" : "Ultimo scatto!";
  $("done-text").textContent = next
    ? `Alle ${hhmm(r.endMs)} si apre ${lcFirst(next.nome)}: ${next.scatti} nuovi scatti e nuove missioni. Ci vediamo lì!`
    : "Tieni aperta questa pagina: a fine festa Linda svilupperà il rullino e qui compariranno tutte le foto.";
  renderExtras();
  show("done");
}

async function loadImage(file) {
  const url = URL.createObjectURL(file);
  try {
    return await new Promise((res, rej) => {
      const i = new Image();
      i.onload = () => res(i);
      i.onerror = rej;
      i.src = url;
    });
  } finally {
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
}

function resize(img, side) {
  const scale = Math.min(1, side / Math.max(img.naturalWidth, img.naturalHeight));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(img.naturalWidth * scale);
  canvas.height = Math.round(img.naturalHeight * scale);
  canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
  return canvas;
}
const toJpeg = (canvas, q) => new Promise((res) => canvas.toBlob(res, "image/jpeg", q));

async function onFile(e) {
  const file = e.target.files?.[0];
  e.target.value = "";
  if (!file) return;
  try {
    const img = await loadImage(file);
    const full = await toJpeg(resize(img, MAX_SIDE), QUALITY);
    if (!full) throw new Error("compress");
    const thumb = await toJpeg(resize(img, THUMB_SIDE), THUMB_QUALITY);
    let mini = null;
    try { mini = resize(img, MINI_SIDE).toDataURL("image/jpeg", 0.6); } catch {}
    pending = { full, thumb, mini };
  } catch {
    toast("Non riesco a leggere questa foto, riprova");
    return;
  }
  const prev = $("preview-img");
  if (prev.src) URL.revokeObjectURL(prev.src);
  prev.src = URL.createObjectURL(pending.full);
  $("preview-mission").textContent = (mission.k === "oro" ? "✨ " : mission.k === "pers" ? "💌 " : "🎯 ") + mission.t;
  $("cand-toggle").checked = false;
  $("cand-note").textContent = store.get("cand")
    ? "Prende il posto della candidata che avevi scelto prima"
    : "Candidala al premio (puoi candidarne una sola, e cambiarla quando vuoi)";
  show("preview");
}

async function keepPhoto() {
  if (!pending) return;
  if (isRevealed()) return triggerReveal();
  const roll = currentRoll();
  if (left(roll) <= 0) { pending = null; return goCamera(); }
  shutterSound();
  const candidate = $("cand-toggle").checked;
  show("uploading");
  const dev = deviceId();
  const id = uuid();
  const base = `${dev}/${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  const path = base + ".jpg";
  let thumb = pending.thumb ? base + "-t.jpg" : null;
  try {
    const up = await sb.storage.from(BUCKET).upload(path, pending.full, { contentType: "image/jpeg", upsert: false });
    if (up.error) throw up.error;
    if (thumb) {
      const upT = await sb.storage.from(BUCKET).upload(thumb, pending.thumb, { contentType: "image/jpeg", upsert: false });
      if (upT.error) thumb = null; // la galleria userà la foto grande
    }
    const ins = await sb.from("photos").insert({
      id,
      guest_name: store.get("name", "Ospite").slice(0, 40),
      device_id: dev,
      mission: mission.t.slice(0, 200),
      golden: mission.k === "oro",
      rullino: roll.id,
      path,
      thumb,
    });
    if (ins.error) throw ins.error;
  } catch (err) {
    console.error(err);
    await syncState();
    if (isRevealed()) { toast("Il rullino è stato appena sviluppato! 🎞️", 4000); return triggerReveal(); }
    show("preview");
    toast("Connessione debole: foto non salvata. Riprova tra un attimo 🙏", 4000);
    return;
  }
  // la miniatura resta solo su questo telefono, per poter scegliere la candidata più avanti
  if (pending.mini) {
    const mine = store.json("mine", []);
    mine.push({ id, src: pending.mini, t: mission.t });
    store.setJson("mine", mine);
  }
  pending = null;
  store.set("used_" + roll.id, String(used(roll) + 1));
  markMissionDone();
  if (candidate) await setCandidate(id, true);
  pickMission();
  if (left() <= 0) return goDone();
  goCamera();
  if (left() === 5 && !store.get("cand")) toast("Ne restano 5! ⭐ Ricordati di candidare la tua foto migliore", 4500);
  else toast(`Nel rullino! Ne restano ${left()} 🎞️`);
}

/* ---------- ⭐ candidata e 💌 dedica ---------- */

async function setCandidate(id, quiet = false) {
  if (isRevealed()) return toast("Il rullino è già sviluppato");
  try {
    const { data, error } = await sb.rpc("candida", { dispositivo: deviceId(), foto: id });
    if (error || data !== true) throw error || new Error("candida");
    store.set("cand", id || "");
    if (!quiet) toast(id ? "⭐ Candidata al premio!" : "Candidatura tolta");
  } catch (err) {
    console.error(err);
    toast("Non sono riuscito a candidarla, riprova");
  }
  renderExtras();
  renderMine();
}

function renderMine() {
  const grid = $("mine-grid");
  const mine = store.json("mine", []);
  const cand = store.get("cand");
  grid.innerHTML = "";
  if (!mine.length) {
    const p = document.createElement("p");
    p.className = "hint";
    p.textContent = used() ? "Le anteprime non sono disponibili su questo telefono." : "Scatta la prima foto: poi potrai sceglierla da qui.";
    grid.appendChild(p);
  }
  mine.forEach((m) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = m.id === cand ? "on" : "";
    const img = document.createElement("img");
    img.src = m.src;
    img.alt = m.t || "";
    b.appendChild(img);
    b.onclick = () => setCandidate(m.id);
    grid.appendChild(b);
  });
  $("cand-none").hidden = !cand;
}

function openSheet(id) {
  $$(".sheet-wrap").forEach((s) => (s.hidden = s.id !== id));
}
function closeSheets() {
  $$(".sheet-wrap").forEach((s) => (s.hidden = true));
}

async function saveDedica() {
  const text = $("dedica-text").value.trim().slice(0, 1000);
  if (isRevealed()) return toast("Il rullino è già sviluppato");
  const btn = $("dedica-save");
  btn.disabled = true;
  try {
    const { data, error } = await sb.rpc("scrivi_dedica", {
      dispositivo: deviceId(),
      nome: store.get("name", "Ospite").slice(0, 40),
      messaggio: text,
    });
    if (error || data !== true) throw error || new Error("dedica");
    store.set("dedica", text);
    closeSheets();
    toast(text ? "💌 Dedica lasciata! Linda la leggerà dopo lo sviluppo" : "Dedica cancellata");
  } catch (err) {
    console.error(err);
    toast("Non sono riuscito a salvarla, riprova");
  }
  btn.disabled = false;
  renderExtras();
}

/* ---------- countdown e sviluppo ---------- */

function tick() {
  const scr = activeScreen();
  if (scr === "closed") {
    if (isOpen()) goStart();
    else updateClosed();
  }
  // a fine mattina si apre da solo il rullino della festa
  if (!inGallery && !revealing && shownRoll && (scr === "camera" || scr === "done") && currentRoll().id !== shownRoll && !isRevealed()) {
    const r = currentRoll();
    goCamera();
    toast(`🎞️ Si apre ${lcFirst(r.nome)}: ${r.scatti} nuovi scatti!`, 5000);
  }
  const ms = revealMs - now();
  const counting = !inGallery && !revealing && ms > 0 && ms <= 120000;
  $("cd-banner").hidden = !counting || ms <= 10500;
  $("cd-big").hidden = !counting || ms > 10500;
  if (counting) {
    const s = Math.ceil(ms / 1000);
    $("cd-banner-n").textContent = s >= 60 ? `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}` : `${s} secondi`;
    const big = $("cd-big-n");
    if (big.textContent !== String(s)) {
      big.textContent = s;
      big.style.animation = "none"; void big.offsetWidth; big.style.animation = "";
    }
  }
  if (!inGallery && !revealing && ms <= 0 && sb && activeScreen() !== "loading" && activeScreen() !== "error") triggerReveal();
}

async function triggerReveal() {
  if (revealing || inGallery) return;
  revealing = true;
  $("cd-banner").hidden = true;
  $("cd-big").hidden = true;
  closeSheets();
  $("regia-panel").hidden = true;
  $("darkroom").hidden = false;
  const t0 = Date.now();
  // ci assicuriamo che anche per il server lo sviluppo sia avvenuto (altrimenti la galleria arriverebbe vuota)
  await syncState();
  let lag = revealMs - now();
  if (lag > 3000) { // sviluppo annullato (succede solo nei test)
    $("darkroom").hidden = true;
    revealing = false;
    return goStart();
  }
  if (lag > 0) await sleep(lag + 400);
  let ok = false;
  for (let i = 0; i < 4 && !ok; i++) {
    ok = await loadGallery();
    if (!ok) await sleep(1500);
  }
  const wait = 3400 - (Date.now() - t0);
  if (wait > 0) await sleep(wait);
  $("darkroom").hidden = true;
  revealing = false;
  if (!ok) {
    $("error-msg").textContent = "Non riesco a caricare il rullino. Ricarica la pagina tra qualche secondo.";
    return show("error");
  }
  pending = null;
  showGallery(true);
}

/* ---------- galleria ---------- */

async function loadGallery() {
  try {
    const { data, error } = await sb.from("photos")
      .select("id, guest_name, device_id, mission, golden, candidata, rullino, path, thumb, created_at")
      .order("created_at", { ascending: true });
    if (error) throw error;
    const rows = data || [];
    const map = new Map();
    if (rows.length) {
      const paths = rows.flatMap((r) => (r.thumb ? [r.path, r.thumb] : [r.path]));
      const signed = await sb.storage.from(BUCKET).createSignedUrls(paths, 60 * 60 * 24);
      if (signed.error) throw signed.error;
      (signed.data || []).forEach((s, i) => s?.signedUrl && map.set(s.path || paths[i], s.signedUrl));
    }
    galleryItems = rows
      .map((r) => {
        const ts = parseTs(r.created_at);
        return { ...r, url: map.get(r.path), thumbUrl: map.get(r.thumb) || map.get(r.path), ts, rullino: rollById(r.rullino) ? r.rullino : rollAt(ts).id };
      })
      .filter((r) => r.url);
    return true;
  } catch (err) {
    console.error(err);
    return false;
  }
}

function showGallery(develop = false) {
  inGallery = true;
  const firstTime = !store.get("svelato");
  store.set("svelato", "1");
  const guests = new Set(galleryItems.map((r) => r.device_id)).size;
  $("stats").textContent = galleryItems.length
    ? `${galleryItems.length} foto da ${guests} ${guests === 1 ? "fotografo" : "fotografi"}`
    : "Ancora nessuna foto nel rullino";
  $("download-all").hidden = $("slideshow").hidden = !galleryItems.length;
  $("regia-tools").hidden = !regia;
  if (regia) {
    const saved = store.json("bozza", null) || { ...podio };
    draft = {};
    for (const k of ["1", "2", "3"]) if (itemById(saved[k])) draft[k] = saved[k];
    if (develop && galleryItems.some((r) => r.candidata)) filter = "cand";
  }
  renderFilters();
  renderGrid(develop || firstTime);
  renderPodio();
  renderAwards();
  renderDraft();
  show("gallery");
  checkAnnouncements();
}

function viewItems(f = filter) {
  if (f.startsWith("r:")) return galleryItems.filter((r) => r.rullino === f.slice(2));
  if (f === "cand") return galleryItems.filter((r) => r.candidata);
  if (f === "mine") return galleryItems.filter((r) => r.device_id === store.get("device"));
  return galleryItems;
}

function renderFilters() {
  if (filter !== "all" && !viewItems(filter).length) filter = "all";
  $$("#filters button").forEach((b) => {
    const n = viewItems(b.dataset.filter).length;
    b.querySelector("span").textContent = n;
    b.hidden = b.dataset.filter !== "all" && n === 0;
    b.classList.toggle("on", b.dataset.filter === filter);
  });
  $("filters").hidden = galleryItems.length === 0;
}

function photoEl(tag, it, { thumb = true, stamp = false } = {}) {
  const el = document.createElement(tag);
  el.className = "ph";
  const img = document.createElement("img");
  img.loading = "lazy";
  img.decoding = "async";
  img.src = thumb ? it.thumbUrl : it.url;
  img.alt = it.mission || "Foto";
  el.appendChild(img);
  if (stamp) {
    const s = document.createElement("span");
    s.className = "stamp";
    s.textContent = stampText(it.ts);
    el.appendChild(s);
  }
  return el;
}

const ROMAN = ["I", "II", "III", "IV", "V", "VI"];

function renderGrid(develop = false) {
  const wrap = $("grid");
  const list = viewItems();
  wrap.innerHTML = "";
  // in "Tutte" le foto sono divise in capitoli, uno per rullino
  const groups = filter === "all"
    ? ROLLS.map((r) => ({ r, items: list.filter((it) => it.rullino === r.id) })).filter((g) => g.items.length)
    : [{ r: null, items: list }];
  const chapters = groups.length > 1;
  let n = 0;
  groups.forEach(({ r, items }) => {
    if (chapters) {
      const h = document.createElement("p");
      h.className = "chapter";
      h.innerHTML = `<span></span><b></b>`;
      h.querySelector("span").textContent = `Capitolo ${ROMAN[r.idx] || r.idx + 1}`;
      h.querySelector("b").textContent = r.breve;
      wrap.appendChild(h);
    }
    const grid = document.createElement("div");
    grid.className = "grid" + (develop ? " developing" : "");
    items.forEach((it) => {
      const i = list.indexOf(it);
      const b = photoEl("button", it);
      b.type = "button";
      if (develop) b.style.setProperty("--d", `${Math.min(n++ * 70, 4000)}ms`);
      if (it.candidata) b.insertAdjacentHTML("beforeend", `<span class="badge">⭐</span>`);
      if (it.golden) b.insertAdjacentHTML("beforeend", `<span class="badge gold">✨</span>`);
      b.onclick = () => openLightbox(list, i);
      grid.appendChild(b);
    });
    wrap.appendChild(grid);
  });
  $("grid-empty").hidden = list.length > 0;
  $("grid-empty").textContent = "Nessuna foto qui.";
}

function itemById(id) {
  return galleryItems.find((it) => it.id === id);
}

const MEDALS = { 1: "🥇", 2: "🥈", 3: "🥉" };
const PLACES = { 1: "Primo posto", 2: "Secondo posto", 3: "Terzo posto" };

function renderPodio() {
  const row = $("podium-row");
  row.innerHTML = "";
  let any = false;
  for (const pos of ["1", "2", "3"]) {
    const it = itemById(podio[pos]);
    if (!it) continue;
    any = true;
    const b = document.createElement("button");
    b.type = "button";
    b.className = "podium-item p" + pos;
    b.appendChild(photoEl("div", it));
    b.insertAdjacentHTML("beforeend", `<div class="medal">${MEDALS[pos]}</div><div class="who"></div>`);
    b.querySelector(".who").textContent = it.guest_name;
    b.onclick = () => openLightbox([it], 0);
    row.appendChild(b);
  }
  $("podium").hidden = !any;
}

/* ---------- 🏅 premi automatici ---------- */

function computeAwards(items) {
  if (!items.length) return [];
  const out = [];
  const first = items[0];
  const last = items[items.length - 1];
  out.push({ e: "🌅", t: "Il primo scatto della giornata", who: first.guest_name, d: `alle ${hhmm(first.ts)}`, item: first });
  if (items.length > 1) out.push({ e: "⏱️", t: "L'ultimo scatto prima dello sviluppo", who: last.guest_name, d: `alle ${hhmm(last.ts)}`, item: last });

  const byDev = new Map();
  for (const it of items) {
    const g = byDev.get(it.device_id) || { name: it.guest_name, items: [] };
    g.items.push(it);
    byDev.set(it.device_id, g);
  }
  const groups = [...byDev.values()];
  const max = Math.max(...groups.map((g) => g.items.length));
  const top = groups.filter((g) => g.items.length === max);
  if (max >= TOTAL_SHOTS && groups.length > 1) {
    const fastest = top.sort((a, b) => a.items[a.items.length - 1].ts - b.items[b.items.length - 1].ts)[0];
    const lastShot = fastest.items[fastest.items.length - 1];
    out.push({ e: "⚡", t: "Il grilletto più veloce", who: fastest.name, d: `ha finito tutti i rullini per primo, alle ${hhmm(lastShot.ts)}` });
  } else if (top.length === 1 && groups.length > 1) {
    out.push({ e: "📸", t: "Il più instancabile", who: top[0].name, d: `${max} scatti` });
  }

  const counts = new Map();
  const baseMissions = ROLLS.flatMap((r) => r.missioni);
  for (const it of items) if (baseMissions.includes(it.mission)) counts.set(it.mission, (counts.get(it.mission) || 0) + 1);
  const best = [...counts.entries()].sort((a, b) => b[1] - a[1])[0];
  if (best && best[1] >= 2) out.push({ e: "🎯", t: "La missione più gettonata", who: `«${best[0]}»`, d: `${best[1]} foto` });

  const golds = groups.map((g) => ({ g, n: g.items.filter((it) => it.golden).length })).filter((x) => x.n > 0).sort((a, b) => b.n - a.n);
  if (golds.length) {
    const { g, n } = golds[0];
    out.push({ e: "✨", t: "Il cacciatore d'oro", who: g.name, d: `${n} ${n === 1 ? "missione d'oro" : "missioni d'oro"}`, item: g.items.find((it) => it.golden) });
  }
  return out;
}

function renderAwards() {
  const awards = computeAwards(galleryItems);
  const row = $("awards-row");
  row.innerHTML = "";
  awards.forEach((a) => {
    const c = document.createElement(a.item ? "button" : "div");
    c.className = "award";
    if (a.item) { c.type = "button"; c.onclick = () => openLightbox([a.item], 0); }
    c.innerHTML = `<span class="aw-e"></span><span class="aw-t"></span><b class="aw-who"></b><small class="aw-d"></small>`;
    c.querySelector(".aw-e").textContent = a.e;
    c.querySelector(".aw-t").textContent = a.t;
    c.querySelector(".aw-who").textContent = a.who;
    c.querySelector(".aw-d").textContent = a.d;
    row.appendChild(c);
  });
  $("awards").hidden = !awards.length;
}

/* ---------- 🏆 podio: bozza di Linda e annuncio a tutti ---------- */

function assignMedal(pos) {
  const it = lbList[lbPos];
  if (!it || !regia) return;
  if (draft[pos] === it.id) delete draft[pos];
  else {
    for (const k of Object.keys(draft)) if (draft[k] === it.id) delete draft[k];
    draft[pos] = it.id;
  }
  store.setJson("bozza", draft);
  updateMedalButtons();
  renderDraft();
}

function updateMedalButtons() {
  const it = lbList[lbPos];
  $$("#lb-medals button").forEach((b) => b.classList.toggle("on", !!it && draft[b.dataset.pos] === it.id));
}

const samePodio = (a, b) => ["1", "2", "3"].every((k) => (a[k] || null) === (b[k] || null));

function renderDraft() {
  const bar = $("draft-bar");
  bar.hidden = !(regia && inGallery);
  if (bar.hidden) return;
  const slots = $("draft-slots");
  slots.innerHTML = "";
  for (const pos of ["1", "2", "3"]) {
    const it = itemById(draft[pos]);
    const s = document.createElement("button");
    s.type = "button";
    s.className = "slot" + (it ? " full" : "");
    s.innerHTML = `<span>${MEDALS[pos]}</span>`;
    if (it) {
      const img = document.createElement("img");
      img.src = it.thumbUrl;
      img.alt = "";
      s.appendChild(img);
      s.onclick = () => openLightbox([it], 0);
    }
    slots.appendChild(s);
  }
  const changed = !samePodio(draft, podio);
  const btn = $("draft-publish");
  btn.disabled = !changed || !Object.keys(draft).length;
  btn.textContent = Object.keys(podio).length ? (changed ? "📣 Aggiorna" : "✓ Annunciato") : "📣 Annuncia";
}

async function publishPodio() {
  const btn = $("draft-publish");
  if (btn.dataset.confirm !== "1") {
    btn.dataset.confirm = "1";
    btn.textContent = "Tocca di nuovo";
    setTimeout(() => { btn.dataset.confirm = ""; renderDraft(); }, 4000);
    return;
  }
  btn.dataset.confirm = "";
  btn.disabled = true;
  const { data, error } = await sb.rpc("imposta_podio", { codice: regia, scelta: draft });
  if (error || data !== true) {
    renderDraft();
    return toast("Codice di regia non valido");
  }
  podio = { ...draft };
  $("lightbox").hidden = true;
  renderPodio();
  renderDraft();
  checkAnnouncements();
}

function confetti(n) {
  const box = $("confetti");
  box.innerHTML = "";
  const colors = ["#d8b46a", "#f1dfae", "#7a1730", "#f6efe3", "#c29c52", "#fff"];
  for (let i = 0; i < n; i++) {
    const c = document.createElement("i");
    c.style.left = Math.random() * 100 + "%";
    c.style.background = pick(colors);
    c.style.setProperty("--x", (Math.random() * 2 - 1) * 120 + "px");
    c.style.setProperty("--r", Math.random() * 720 + "deg");
    c.style.animationDelay = Math.random() * 0.6 + "s";
    c.style.animationDuration = 2.4 + Math.random() * 1.8 + "s";
    box.appendChild(c);
  }
}

async function announce(pos, it) {
  const ov = $("announce");
  ov.className = "announce p" + pos;
  $("an-place").textContent = `${MEDALS[pos]} ${PLACES[pos]}`;
  $("an-img").src = it.url;
  ov.querySelector(".stamp").textContent = stampText(it.ts);
  $("an-who").textContent = `📸 di ${it.guest_name}`;
  $("an-mission").textContent = it.mission || "";
  $("confetti").innerHTML = "";
  ov.hidden = false;
  await sleep(1900); // rullo di tamburi
  ov.classList.add("shown");
  confetti(pos === "1" ? 120 : 60);
  try { navigator.vibrate?.(pos === "1" ? [80, 60, 80, 60, 200] : [80]); } catch {}
  await new Promise((res) => {
    const done = () => { clearTimeout(t); ov.onclick = null; res(); };
    const t = setTimeout(done, 9000);
    setTimeout(() => (ov.onclick = done), 800);
  });
  ov.hidden = true;
}

async function checkAnnouncements() {
  if (announcing || !inGallery) return;
  announcing = true;
  const seen = store.json("podio_visto", {});
  for (const pos of ["3", "2", "1"]) {
    const it = itemById(podio[pos]);
    if (!it || seen[pos] === it.id) continue;
    seen[pos] = it.id;
    store.setJson("podio_visto", seen);
    renderPodio();
    await announce(pos, it);
  }
  announcing = false;
}

/* ---------- rivivi la serata, lightbox, download ---------- */

function setFx(on) {
  document.body.classList.toggle("fx", on);
  store.set("fx", on ? "1" : "0");
  $("fx-toggle").checked = on;
}

function startSlideshow() {
  if (!galleryItems.length) return;
  // la giornata in ordine: titolo, poi ogni capitolo con le sue foto
  const guests = new Set(galleryItems.map((r) => r.device_id)).size;
  const seq = [{ card: true, h: CONFIG.TITOLO, p: `${galleryItems.length} scatti · ${guests} fotografi · una giornata sola` }];
  const groups = ROLLS.map((r) => ({ r, items: galleryItems.filter((it) => it.rullino === r.id) })).filter((g) => g.items.length);
  groups.forEach(({ r, items }) => {
    if (groups.length > 1) seq.push({ card: true, k: `Capitolo ${ROMAN[r.idx] || r.idx + 1}`, h: r.breve, p: `${items.length} scatti` });
    seq.push(...items);
  });
  const intro = $("sl-intro");
  $("slides").hidden = false;
  document.documentElement.requestFullscreen?.().catch(() => {});
  let i = 0;
  const preload = (it) => { if (it && !it.card) new Image().src = it.url; };
  const step = () => {
    const it = seq[i % seq.length];
    if (it.card) {
      intro.innerHTML = `<p class="kicker"></p><h2></h2><p class="sl-sub"></p>`;
      intro.querySelector(".kicker").textContent = it.k || "";
      intro.querySelector("h2").textContent = it.h;
      intro.querySelector(".sl-sub").textContent = it.p;
      intro.style.animation = "none"; void intro.offsetWidth; intro.style.animation = "";
      intro.hidden = false;
      $("sl-ph").hidden = true;
      $("sl-caption").textContent = "";
    } else {
      intro.hidden = true;
      $("sl-ph").hidden = false;
      const img = $("sl-img");
      img.style.animation = "none"; void img.offsetWidth; img.style.animation = "";
      img.src = it.url;
      $("sl-stamp").textContent = stampText(it.ts);
      $("sl-caption").textContent = `📸 ${it.guest_name}${it.mission ? " · " + it.mission : ""}`;
    }
    preload(seq[(i + 1) % seq.length]);
    i++;
    slideTimer = setTimeout(step, it.card ? 3000 : 2600);
  };
  step();
}

function stopSlideshow() {
  clearTimeout(slideTimer);
  $("slides").hidden = true;
  if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {});
}

function openLightbox(list, pos) {
  lbList = list;
  showLb(pos);
  $("lb-medals").hidden = !regia;
  $("lightbox").hidden = false;
}

function showLb(pos) {
  if (!lbList.length) return;
  lbPos = (pos + lbList.length) % lbList.length;
  const it = lbList[lbPos];
  $("lb-img").src = it.url;
  $("lb-stamp").textContent = stampText(it.ts);
  const tag = it.candidata ? " ⭐" : "";
  $("lb-caption").textContent = `📸 ${it.guest_name}${tag}${it.mission ? " · " + it.mission : ""}`;
  $("lb-prev").hidden = $("lb-next").hidden = lbList.length < 2;
  updateMedalButtons();
}

async function savePhoto() {
  const it = lbList[lbPos];
  if (!it) return;
  try {
    const blob = await (await fetch(it.url)).blob();
    const name = `rullino-${galleryItems.indexOf(it) + 1}.jpg`;
    const file = new File([blob], name, { type: "image/jpeg" });
    if (navigator.canShare?.({ files: [file] })) {
      await navigator.share({ files: [file] });
    } else {
      downloadBlob(blob, name);
    }
  } catch (err) {
    if (err?.name !== "AbortError") toast("Non riesco a salvarla, tieni premuta la foto");
  }
}

function downloadBlob(blob, name) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 15000);
}

async function fetchDediche() {
  const { data, error } = await sb.rpc("leggi_dediche", { codice: regia });
  if (error) throw error;
  return data || [];
}

async function downloadAll() {
  const btn = $("download-all");
  btn.disabled = true;
  try {
    const { default: JSZip } = await import("https://cdn.jsdelivr.net/npm/jszip@3.10.1/+esm");
    const zip = new JSZip();
    let n = 0;
    for (const [i, it] of galleryItems.entries()) {
      btn.textContent = `Preparo ${++n}/${galleryItems.length}…`;
      const blob = await (await fetch(it.url)).blob();
      const who = it.guest_name.replace(/[^\p{L}\p{N}]+/gu, "-").slice(0, 20);
      zip.file(`${String(i + 1).padStart(3, "0")}-${who}${it.candidata ? "-candidata" : ""}.jpg`, blob);
    }
    if (regia) {
      try {
        const ded = await fetchDediche();
        if (ded.length) zip.file("dediche.txt", ded.map((d) => `${d.guest_name}\n${d.testo}\n`).join("\n— — —\n\n"));
      } catch {}
    }
    btn.textContent = "Creo lo zip…";
    const out = await zip.generateAsync({ type: "blob" });
    downloadBlob(out, "rullino-di-linda.zip");
  } catch (err) {
    console.error(err);
    toast("Download non riuscito, riprova");
  }
  btn.disabled = false;
  btn.textContent = "Scarica tutte";
}

/* ---------- 🎬 regia: dediche e provino a contatto ---------- */

async function openDediche() {
  const list = $("dediche-list");
  list.innerHTML = `<div class="spinner"></div>`;
  openSheet("sheet-dediche");
  try {
    const ded = await fetchDediche();
    list.innerHTML = "";
    if (!ded.length) list.innerHTML = `<p class="hint">Nessuna dedica (o codice di regia non valido).</p>`;
    ded.forEach((d) => {
      const c = document.createElement("article");
      c.className = "dedica";
      c.innerHTML = `<p class="dt"></p><p class="dw"></p>`;
      c.querySelector(".dt").textContent = d.testo;
      c.querySelector(".dw").textContent = `— ${d.guest_name}`;
      list.appendChild(c);
    });
  } catch (err) {
    console.error(err);
    list.innerHTML = `<p class="hint">Non riesco a caricare le dediche, riprova.</p>`;
  }
}

function blobToImage(blob) {
  return new Promise((res, rej) => {
    const url = URL.createObjectURL(blob);
    const i = new Image();
    i.onload = () => { res(i); setTimeout(() => URL.revokeObjectURL(url), 1000); };
    i.onerror = (e) => { URL.revokeObjectURL(url); rej(e); };
    i.src = url;
  });
}

function rrect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  if (ctx.roundRect) ctx.roundRect(x, y, w, h, r);
  else ctx.rect(x, y, w, h);
  ctx.fill();
}

async function contactSheet() {
  const btn = $("contact-sheet");
  const items = galleryItems;
  const n = items.length;
  if (!n) return;
  btn.disabled = true;
  try {
    const FW = 240, FH = 360, GAP = 26, EDGE = 58, PAD = 22, MARGIN = 100, HEADER = 300, FOOTER = 150, ROWGAP = 36, CHAPTER = 90;
    const groups = ROLLS.map((r) => ({ r, items: items.filter((it) => it.rullino === r.id) })).filter((g) => g.items.length);
    const chapters = groups.length > 1;
    const size = (c) => {
      const rows = groups.reduce((a, g) => a + Math.ceil(g.items.length / c), 0);
      return [2 * MARGIN + 2 * PAD + c * FW + (c - 1) * GAP, HEADER + rows * (FH + 2 * EDGE) + (rows - 1) * ROWGAP + (chapters ? groups.length * CHAPTER : 0) + FOOTER];
    };
    let cols = 6;
    let bestDiff = Infinity;
    for (let c = 3; c <= 18; c++) {
      const [w, h] = size(c);
      const diff = Math.abs(w / h - 1 / Math.SQRT2);
      if (diff < bestDiff) { bestDiff = diff; cols = c; }
    }
    const [W, H] = size(cols);
    const ios = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
    const scale = Math.min(2.5, Math.sqrt((ios ? 16e6 : 48e6) / (W * H)));
    const canvas = document.createElement("canvas");
    canvas.width = Math.floor(W * scale);
    canvas.height = Math.floor(H * scale);
    const ctx = canvas.getContext("2d");
    ctx.scale(scale, scale);
    try {
      await Promise.all([document.fonts.load("500 90px 'Bodoni Moda'"), document.fonts.load("italic 400 40px 'Bodoni Moda'"), document.fonts.load("20px 'Cinzel'"), document.fonts.load("20px 'Share Tech Mono'")]);
    } catch {}

    // carta
    ctx.fillStyle = "#f4ede1";
    ctx.fillRect(0, 0, W, H);
    ctx.textAlign = "center";
    ctx.fillStyle = "#7a1730";
    ctx.font = "500 92px 'Bodoni Moda', serif";
    ctx.fillText(CONFIG.TITOLO, W / 2, 150);
    const guests = new Set(items.map((r) => r.device_id)).size;
    const day = dayText(items[0].ts, { day: "numeric", month: "long", year: "numeric" });
    ctx.fillStyle = "#8a6a2c";
    ctx.font = "italic 400 40px 'Bodoni Moda', serif";
    ctx.fillText(`${day} · ${n} scatti di ${guests} fotografi`, W / 2, 220);

    const frames = [];
    const stripW = (k) => 2 * PAD + k * FW + (k - 1) * GAP;
    let y = HEADER;
    let idx = 0;
    for (const g of groups) {
      if (chapters) {
        ctx.textAlign = "left";
        ctx.fillStyle = "#8a6a2c";
        ctx.font = "26px 'Cinzel', serif";
        ctx.fillText(`CAPITOLO ${ROMAN[g.r.idx] || g.r.idx + 1}`, MARGIN, y + 34);
        ctx.fillStyle = "#7a1730";
        ctx.font = "italic 400 44px 'Bodoni Moda', serif";
        ctx.fillText(g.r.breve, MARGIN + 250, y + 36);
        y += CHAPTER;
      }
     for (let r = 0; r * cols < g.items.length; r++) {
      const k = Math.min(cols, g.items.length - r * cols);
      const x = MARGIN;
      ctx.fillStyle = "#1b1511";
      ctx.fillRect(x, y, stripW(k), FH + 2 * EDGE);
      // fori della pellicola
      ctx.fillStyle = "#f4ede1";
      for (let hx = x + 14; hx < x + stripW(k) - 20; hx += 34) {
        rrect(ctx, hx, y + 12, 16, 22, 4);
        rrect(ctx, hx, y + FH + 2 * EDGE - 34, 16, 22, 4);
      }
      for (let j = 0; j < k; j++, idx++) {
        const fx = x + PAD + j * (FW + GAP);
        const fy = y + EDGE;
        ctx.fillStyle = "#2b231d";
        ctx.fillRect(fx, fy, FW, FH);
        ctx.fillStyle = "#e39a3b";
        ctx.font = "20px 'Share Tech Mono', monospace";
        ctx.textAlign = "left";
        ctx.fillText(`${idx + 1}`, fx + 4, fy + FH + 22);
        ctx.fillText(`▸${idx + 1}A`, fx + FW / 2, fy + FH + 22);
        if (j % 3 === 0 && j < k - 1) ctx.fillText(`LINDA 400 · ${g.r.breve.toUpperCase()}`, fx + 4, fy - 8);
        frames.push({ it: g.items[r * cols + j], fx, fy });
      }
      y += FH + 2 * EDGE + ROWGAP;
     }
    }
    ctx.textAlign = "center";
    ctx.fillStyle = "#7a6265";
    ctx.font = "italic 400 34px 'Bodoni Moda', serif";
    ctx.fillText("Grazie a tutti per questi scatti 🌿", W / 2, H - 70);

    let done = 0;
    const draw = async ({ it, fx, fy }) => {
      try {
        const img = await blobToImage(await (await fetch(it.thumbUrl)).blob());
        const ir = img.naturalWidth / img.naturalHeight;
        const fr = FW / FH;
        let sw = img.naturalWidth, sh = img.naturalHeight, sx = 0, sy = 0;
        if (ir > fr) { sw = sh * fr; sx = (img.naturalWidth - sw) / 2; } else { sh = sw / fr; sy = (img.naturalHeight - sh) / 2; }
        ctx.drawImage(img, sx, sy, sw, sh, fx, fy, FW, FH);
      } catch {}
      btn.textContent = `Sviluppo ${++done}/${n}…`;
    };
    const queue = [...frames];
    await Promise.all(Array.from({ length: 6 }, async () => { while (queue.length) await draw(queue.shift()); }));

    btn.textContent = "Creo l'immagine…";
    const blob = await toJpeg(canvas, 0.92);
    if (!blob) throw new Error("canvas troppo grande");
    downloadBlob(blob, "provino-rullino-di-linda.jpg");
    toast("🖨️ Provino pronto: stampalo grande!", 4000);
  } catch (err) {
    console.error(err);
    toast("Non riesco a creare il provino: prova da un computer");
  }
  btn.disabled = false;
  btn.textContent = "🖨️ Provino a contatto";
}

async function regiaReveal(btn) {
  if (btn.dataset.confirm !== "1") {
    btn.dataset.confirm = "1";
    btn.textContent = "Sicura? Tocca di nuovo per sviluppare";
    setTimeout(() => { btn.dataset.confirm = ""; btn.textContent = "Sviluppa il rullino ora"; }, 4000);
    return;
  }
  btn.disabled = true;
  const { data, error } = await sb.rpc("sviluppa", { codice: regia, stato: true, secondi: COUNTDOWN });
  btn.disabled = false;
  btn.dataset.confirm = "";
  btn.textContent = "Sviluppa il rullino ora";
  if (error || data !== true) return toast("Codice di regia non valido");
  await syncState();
  $("regia-panel").hidden = true;
  toast(`🎬 Countdown partito! Tra ${COUNTDOWN} secondi si sviluppa tutto`, 4000);
  tick();
}

function openRegia() {
  const ms = revealMs - now();
  const status = isRevealed()
    ? "Il rullino è sviluppato. Apri le candidate ⭐, tocca una foto e assegnale 🥇🥈🥉, poi premi 📣 Annuncia: il podio comparirà a sorpresa su tutti i telefoni."
    : ms <= 120000
      ? "Il countdown è partito: tra pochi secondi si sviluppa tutto. 🎬"
      : `Quando premi, parte un countdown di ${COUNTDOWN} secondi su tutti i telefoni. Allo zero le foto si sviluppano per tutti e non si può più scattare.`;
  $("regia-status").textContent = status;
  $("regia-reveal").hidden = isRevealed() || ms <= 120000;
  $("regia-panel").hidden = false;
}

/* ---------- avvio ---------- */

async function poll() {
  const before = JSON.stringify(podio);
  if (!(await syncState())) return;
  if (inGallery && JSON.stringify(podio) !== before) {
    renderPodio();
    renderDraft();
    checkAnnouncements();
  }
}

function applyTheme() {
  // ?tema=carta|sentenza nell'URL serve solo per provarli; altrimenti vale config.js
  const q = new URLSearchParams(location.search).get("tema");
  const tema = ["carta", "sentenza"].includes(q) ? q : CONFIG.TEMA === "sentenza" ? "sentenza" : "carta";
  document.documentElement.dataset.tema = tema;
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", tema === "sentenza" ? "#2a0911" : "#f6efe3");
}

async function init() {
  applyTheme();
  document.title = CONFIG.TITOLO;
  $$("[data-titolo]").forEach((e) => (e.textContent = CONFIG.TITOLO));
  $$("[data-sottotitolo]").forEach((e) => (e.textContent = CONFIG.SOTTOTITOLO));
  $$("[data-rullini]").forEach((e) => {
    e.textContent = "";
    if (ROLLS.length === 1) {
      e.append("Hai ");
      e.appendChild(Object.assign(document.createElement("b"), { textContent: ROLLS[0].scatti }));
      e.append(" scatti per tutta la giornata.");
      return;
    }
    e.append(ROLLS.length === 2 ? "Hai due rullini: " : `Hai ${ROLLS.length} rullini: `);
    ROLLS.forEach((r, i) => {
      if (i) e.append(i === ROLLS.length - 1 ? " e " : ", ");
      e.appendChild(Object.assign(document.createElement("b"), { textContent: r.scatti }));
      e.append(` scatti per ${r.per}`);
    });
    e.append(".");
  });
  // filtri della galleria: uno per rullino
  const allBtn = document.querySelector('#filters [data-filter="all"]');
  [...ROLLS].reverse().forEach((r) => {
    const b = document.createElement("button");
    b.type = "button";
    b.dataset.filter = "r:" + r.id;
    b.append(r.breve + " ");
    b.appendChild(document.createElement("span"));
    allBtn.after(b);
  });
  setFx(store.get("fx", "1") === "1");

  if (CONFIG.SUPABASE_URL.includes("INSERISCI") || isNaN(fallbackReveal)) {
    $("error-msg").textContent = "Configurazione mancante: completa config.js (vedi LEGGIMI.md).";
    return show("error");
  }

  try {
    if (window.__mockSupabase) {
      sb = window.__mockSupabase;
    } else {
      const { createClient } = await import("https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm");
      sb = createClient(CONFIG.SUPABASE_URL, CONFIG.SUPABASE_ANON_KEY, { auth: { persistSession: false } });
    }
  } catch (err) {
    console.error(err);
    $("error-msg").textContent = "Connessione assente. Controlla internet e ricarica.";
    return show("error");
  }

  $("name-form").onsubmit = (e) => {
    e.preventDefault();
    const v = $("name-input").value.trim();
    if (!v) return;
    store.set("name", v);
    deviceId();
    goCamera();
  };
  $("shutter").onclick = () => $("file").click();
  $("file").onchange = onFile;
  $("change-mission").onclick = () => pickMission(false);
  $("list-mission").onclick = () => { renderMissionList(); openSheet("sheet-missioni"); };
  $("retake").onclick = () => { pending = null; goCamera(); $("file").click(); };
  $("keep").onclick = keepPhoto;
  $$("[data-open-candidata]").forEach((b) => (b.onclick = () => { renderMine(); openSheet("sheet-cand"); }));
  $$("[data-open-dedica]").forEach((b) => (b.onclick = () => { $("dedica-text").value = store.get("dedica", ""); openSheet("sheet-dedica"); }));
  $$("[data-close-sheet]").forEach((b) => (b.onclick = closeSheets));
  $$(".sheet-wrap").forEach((w) => (w.onclick = (e) => { if (e.target === w) closeSheets(); }));
  $("cand-none").onclick = () => setCandidate(null);
  $("dedica-save").onclick = saveDedica;

  $("download-all").onclick = downloadAll;
  $("fx-toggle").onchange = (e) => setFx(e.target.checked);
  $$("#filters button").forEach((b) => (b.onclick = () => { filter = b.dataset.filter; renderFilters(); renderGrid(); }));
  $("lb-close").onclick = () => ($("lightbox").hidden = true);
  $("lb-prev").onclick = () => showLb(lbPos - 1);
  $("lb-next").onclick = () => showLb(lbPos + 1);
  let touchX = null;
  $("lightbox").addEventListener("touchstart", (e) => (touchX = e.touches[0].clientX), { passive: true });
  $("lightbox").addEventListener("touchend", (e) => {
    if (touchX == null) return;
    const dx = e.changedTouches[0].clientX - touchX;
    touchX = null;
    if (Math.abs(dx) > 50 && lbList.length > 1) showLb(lbPos + (dx < 0 ? 1 : -1));
  });
  document.addEventListener("keydown", (e) => {
    if ($("lightbox").hidden) return;
    if (e.key === "ArrowLeft") showLb(lbPos - 1);
    if (e.key === "ArrowRight") showLb(lbPos + 1);
    if (e.key === "Escape") $("lightbox").hidden = true;
  });
  $("lb-save").onclick = savePhoto;
  $$("#lb-medals button").forEach((b) => (b.onclick = () => assignMedal(b.dataset.pos)));
  $("slideshow").onclick = startSlideshow;
  $("slides").onclick = stopSlideshow;
  $("draft-publish").onclick = publishPodio;
  $("open-dediche").onclick = openDediche;
  $("contact-sheet").onclick = contactSheet;
  $("regia-fab").hidden = !regia;
  $("regia-fab").onclick = openRegia;
  $("regia-close").onclick = () => ($("regia-panel").hidden = true);
  $("regia-reveal").onclick = (e) => regiaReveal(e.currentTarget);

  await syncState();
  if (isRevealed()) {
    const ok = await loadGallery();
    if (!ok) {
      $("error-msg").textContent = "Non riesco a caricare il rullino. Ricarica la pagina tra qualche secondo.";
      return show("error");
    }
    showGallery(false);
  } else goStart();

  // Il countdown gira sul telefono; ogni 10 secondi si chiede al server se Linda ha premuto (e il podio)
  setInterval(tick, 250);
  setInterval(poll, 10000);
  document.addEventListener("visibilitychange", () => { if (!document.hidden) poll(); });
}

init();
