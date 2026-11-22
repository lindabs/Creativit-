import { CONFIG } from "./config.js";

const BUCKET = "rullino";
const MAX_SIDE = 2048;     // lato lungo della foto salvata (ottimo per Instagram)
const QUALITY = 0.86;      // qualità JPEG
const revealAt = new Date(CONFIG.SVILUPPO);

const $ = (id) => document.getElementById(id);
const store = {
  get: (k, d = null) => { try { return localStorage.getItem("rl_" + k) ?? d; } catch { return d; } },
  set: (k, v) => { try { localStorage.setItem("rl_" + k, v); } catch {} },
};

let sb = null;
let pendingBlob = null;
let currentMission = "";
let galleryItems = [];
let lbIndex = -1;
let revealed = false;
let podio = {};
let slideTimer = null;
const regia = (() => {
  const q = new URLSearchParams(location.search).get("regia");
  if (q) { store.set("regia", q); history.replaceState(null, "", location.pathname); }
  return store.get("regia");
})();

/* ---------- utilità ---------- */

function show(screen) {
  document.querySelectorAll(".screen").forEach((s) => s.classList.toggle("active", s.id === "s-" + screen));
  window.scrollTo(0, 0);
}

function toast(msg, ms = 2600) {
  const t = $("toast");
  t.textContent = msg;
  t.hidden = false;
  clearTimeout(toast._t);
  toast._t = setTimeout(() => (t.hidden = true), ms);
}

const isRevealed = () => revealed || Date.now() >= revealAt.getTime();

async function checkRevealed() {
  try {
    const { data, error } = await sb.rpc("is_revealed");
    if (!error) revealed = data === true;
  } catch {}
  return isRevealed();
}

function deviceId() {
  let id = store.get("device");
  if (!id) {
    id = (crypto.randomUUID?.() || String(Math.random()).slice(2) + Date.now()).replace(/-/g, "");
    store.set("device", id);
  }
  return id;
}

const used = () => parseInt(store.get("used", "0"), 10) || 0;
const left = () => Math.max(0, CONFIG.SCATTI_PER_OSPITE - used());

function countdownText() {
  return isRevealed() ? "Il rullino è sviluppato!" : "Il rullino si sviluppa tutto insieme a fine festa 🎬";
}

/* ---------- missioni ---------- */

function pickMission() {
  const all = CONFIG.MISSIONI;
  let done = [];
  try { done = JSON.parse(store.get("missions", "[]")); } catch {}
  let pool = all.filter((m) => !done.includes(m) && m !== currentMission);
  if (!pool.length) { done = []; store.set("missions", "[]"); pool = all.filter((m) => m !== currentMission); }
  currentMission = pool[Math.floor(Math.random() * pool.length)] || all[0] || "";
  store.set("mission", currentMission);
  $("mission-text").textContent = currentMission;
}

function markMissionDone() {
  let done = [];
  try { done = JSON.parse(store.get("missions", "[]")); } catch {}
  done.push(currentMission);
  store.set("missions", JSON.stringify(done));
}

/* ---------- fotocamera ---------- */

function renderCamera() {
  $("left").textContent = left();
  const film = $("film");
  film.innerHTML = "";
  for (let i = 0; i < CONFIG.SCATTI_PER_OSPITE; i++) {
    const f = document.createElement("i");
    if (i < used()) f.className = "used";
    film.appendChild(f);
  }
  currentMission = store.get("mission") || "";
  if (!currentMission || !CONFIG.MISSIONI.includes(currentMission)) pickMission();
  else $("mission-text").textContent = currentMission;
  $("countdown-cam").textContent = countdownText();
}

function goCamera() {
  if (isRevealed()) return goGallery();
  if (left() <= 0) return goDone();
  renderCamera();
  show("camera");
}

function goDone() {
  document.querySelectorAll("[data-nome]").forEach((e) => (e.textContent = store.get("name", "")));
  $("countdown-done").textContent = countdownText();
  show("done");
}

async function compress(file) {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise((res, rej) => {
      const i = new Image();
      i.onload = () => res(i);
      i.onerror = rej;
      i.src = url;
    });
    const scale = Math.min(1, MAX_SIDE / Math.max(img.naturalWidth, img.naturalHeight));
    const w = Math.round(img.naturalWidth * scale);
    const h = Math.round(img.naturalHeight * scale);
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    canvas.getContext("2d").drawImage(img, 0, 0, w, h);
    return await new Promise((res) => canvas.toBlob(res, "image/jpeg", QUALITY));
  } finally {
    URL.revokeObjectURL(url);
  }
}

async function onFile(e) {
  const file = e.target.files?.[0];
  e.target.value = "";
  if (!file) return;
  try {
    pendingBlob = await compress(file);
    if (!pendingBlob) throw new Error("compress");
  } catch {
    toast("Non riesco a leggere questa foto, riprova");
    return;
  }
  const prev = $("preview-img");
  if (prev.src) URL.revokeObjectURL(prev.src);
  prev.src = URL.createObjectURL(pendingBlob);
  $("preview-mission").textContent = "🎯 " + currentMission;
  show("preview");
}

async function keepPhoto() {
  if (!pendingBlob) return;
  if (isRevealed()) return goGallery();
  show("uploading");
  const dev = deviceId();
  const path = `${dev}/${Date.now()}-${Math.random().toString(36).slice(2, 7)}.jpg`;
  try {
    const up = await sb.storage.from(BUCKET).upload(path, pendingBlob, { contentType: "image/jpeg", upsert: false });
    if (up.error) throw up.error;
    const ins = await sb.from("photos").insert({
      guest_name: store.get("name", "Ospite").slice(0, 40),
      device_id: dev,
      mission: currentMission.slice(0, 200),
      path,
    });
    if (ins.error) throw ins.error;
  } catch (err) {
    console.error(err);
    if (await checkRevealed()) { toast("Il rullino è stato appena sviluppato! 🎞️", 4000); return goGallery(); }
    show("preview");
    toast("Connessione debole: foto non salvata. Riprova tra un attimo 🙏", 4000);
    return;
  }
  pendingBlob = null;
  store.set("used", String(used() + 1));
  markMissionDone();
  pickMission();
  if (left() <= 0) return goDone();
  goCamera();
  toast(`Nel rullino! Ne restano ${left()} 🎞️`);
}

/* ---------- galleria ---------- */

async function goGallery() {
  show("loading");
  try {
    const { data, error } = await sb.from("photos").select("id, guest_name, mission, path, created_at").order("created_at", { ascending: true });
    if (error) throw error;
    const rows = data || [];
    let urls = [];
    if (rows.length) {
      const signed = await sb.storage.from(BUCKET).createSignedUrls(rows.map((r) => r.path), 60 * 60 * 12);
      if (signed.error) throw signed.error;
      urls = signed.data;
    }
    galleryItems = rows.map((r, i) => ({ ...r, url: urls[i]?.signedUrl })).filter((r) => r.url);
  } catch (err) {
    console.error(err);
    $("error-msg").textContent = "Non riesco a caricare il rullino. Ricarica la pagina tra qualche secondo.";
    return show("error");
  }
  const guests = new Set(galleryItems.map((r) => r.guest_name.trim().toLowerCase())).size;
  $("stats").textContent = galleryItems.length
    ? `${galleryItems.length} foto da ${guests} ${guests === 1 ? "ospite" : "ospiti"}`
    : "Ancora nessuna foto nel rullino";
  $("download-all").hidden = !galleryItems.length;
  const grid = $("grid");
  grid.innerHTML = "";
  galleryItems.forEach((item, i) => {
    const b = document.createElement("button");
    const img = document.createElement("img");
    img.loading = "lazy";
    img.src = item.url;
    img.alt = item.mission || "Foto";
    b.appendChild(img);
    b.onclick = () => openLightbox(i);
    grid.appendChild(b);
  });
  $("regia-hint").hidden = !regia;
  await loadPodio();
  show("gallery");
}

async function loadPodio() {
  try {
    const { data } = await sb.from("settings").select("podio").eq("id", 1).maybeSingle();
    podio = data?.podio || {};
  } catch {}
  renderPodio();
}

function renderPodio() {
  const row = $("podium-row");
  row.innerHTML = "";
  const medals = { 1: "🥇", 2: "🥈", 3: "🥉" };
  let any = false;
  for (const pos of ["1", "2", "3"]) {
    const i = galleryItems.findIndex((it) => it.id === podio[pos]);
    if (i < 0) continue;
    any = true;
    const it = galleryItems[i];
    const b = document.createElement("button");
    b.className = "podium-item p" + pos;
    b.innerHTML = `<img alt=""><div class="medal">${medals[pos]}</div><div class="who"></div>`;
    b.querySelector("img").src = it.url;
    b.querySelector(".who").textContent = it.guest_name;
    b.onclick = () => openLightbox(i);
    row.appendChild(b);
  }
  $("podium").hidden = !any;
}

async function assignMedal(pos) {
  const it = galleryItems[lbIndex];
  if (!it || !regia) return;
  const removing = podio[pos] === it.id;
  const { data, error } = await sb.rpc("premia", { codice: regia, posizione: pos, foto: removing ? null : it.id });
  if (error || data !== true) return toast("Codice di regia non valido");
  if (removing) delete podio[pos];
  else {
    for (const k of Object.keys(podio)) if (podio[k] === it.id) delete podio[k];
    podio[pos] = it.id;
  }
  renderPodio();
  updateMedalButtons();
  toast(removing ? "Tolta dal podio" : `Assegnata: ${pos}° posto 🏆`);
}

function updateMedalButtons() {
  const it = galleryItems[lbIndex];
  document.querySelectorAll("#lb-medals button").forEach((b) => b.classList.toggle("on", !!it && podio[b.dataset.pos] === it.id));
}

function startSlideshow() {
  if (!galleryItems.length) return;
  let i = 0;
  const step = () => {
    const it = galleryItems[i % galleryItems.length];
    const img = $("sl-img");
    img.style.animation = "none"; void img.offsetWidth; img.style.animation = "";
    img.src = it.url;
    $("sl-caption").textContent = `📸 ${it.guest_name}${it.mission ? " · " + it.mission : ""}`;
    i++;
  };
  step();
  $("slides").hidden = false;
  slideTimer = setInterval(step, 4000);
  document.documentElement.requestFullscreen?.().catch(() => {});
}

function stopSlideshow() {
  clearInterval(slideTimer);
  $("slides").hidden = true;
  if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {});
}

async function regiaReveal(btn) {
  if (btn.dataset.confirm !== "1") {
    btn.dataset.confirm = "1";
    btn.textContent = "Sicura? Tocca di nuovo per sviluppare";
    setTimeout(() => { btn.dataset.confirm = ""; btn.textContent = "Sviluppa il rullino ora"; }, 4000);
    return;
  }
  btn.disabled = true;
  const { data, error } = await sb.rpc("sviluppa", { codice: regia, stato: true });
  btn.disabled = false;
  btn.dataset.confirm = "";
  btn.textContent = "Sviluppa il rullino ora";
  if (error || data !== true) return toast("Codice di regia non valido");
  revealed = true;
  $("regia-panel").hidden = true;
  toast("🎞️ Rullino sviluppato! Le foto stanno comparendo a tutti");
  goGallery();
}

function openRegia() {
  $("regia-status").textContent = isRevealed()
    ? "Il rullino è già sviluppato. Dalla galleria tocca una foto e assegnale 🥇🥈🥉."
    : "Quando premi, le foto compaiono sui telefoni di tutti gli ospiti (entro pochi secondi) e non si possono più scattare foto.";
  $("regia-reveal").hidden = isRevealed();
  $("regia-panel").hidden = false;
}

function openLightbox(i) {
  lbIndex = i;
  const it = galleryItems[i];
  $("lb-img").src = it.url;
  $("lb-caption").textContent = `📸 ${it.guest_name}${it.mission ? " · " + it.mission : ""}`;
  $("lb-medals").hidden = !regia;
  updateMedalButtons();
  $("lightbox").hidden = false;
}

async function savePhoto() {
  const it = galleryItems[lbIndex];
  if (!it) return;
  try {
    const blob = await (await fetch(it.url)).blob();
    const name = `rullino-${lbIndex + 1}.jpg`;
    const file = new File([blob], name, { type: "image/jpeg" });
    if (navigator.canShare?.({ files: [file] })) {
      await navigator.share({ files: [file] });
    } else {
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = name;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    }
  } catch (err) {
    if (err?.name !== "AbortError") toast("Non riesco a salvarla, tieni premuta la foto");
  }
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
      zip.file(`${String(i + 1).padStart(3, "0")}-${who}.jpg`, blob);
    }
    btn.textContent = "Creo lo zip…";
    const out = await zip.generateAsync({ type: "blob" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(out);
    a.download = "rullino-di-linda.zip";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 10000);
  } catch (err) {
    console.error(err);
    toast("Download non riuscito, riprova");
  }
  btn.disabled = false;
  btn.textContent = "Scarica tutte";
}

/* ---------- avvio ---------- */

async function init() {
  document.title = CONFIG.TITOLO;
  document.querySelectorAll("[data-titolo]").forEach((e) => (e.textContent = CONFIG.TITOLO));
  document.querySelectorAll("[data-sottotitolo]").forEach((e) => (e.textContent = CONFIG.SOTTOTITOLO));
  document.querySelectorAll("[data-scatti]").forEach((e) => (e.textContent = CONFIG.SCATTI_PER_OSPITE));

  if (CONFIG.SUPABASE_URL.includes("INSERISCI") || isNaN(revealAt)) {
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
  $("change-mission").onclick = pickMission;
  $("retake").onclick = () => { pendingBlob = null; goCamera(); $("file").click(); };
  $("keep").onclick = keepPhoto;
  $("download-all").onclick = downloadAll;
  $("lb-close").onclick = () => ($("lightbox").hidden = true);
  $("lb-save").onclick = savePhoto;
  document.querySelectorAll("#lb-medals button").forEach((b) => (b.onclick = () => assignMedal(b.dataset.pos)));
  $("slideshow").onclick = startSlideshow;
  $("slides").onclick = stopSlideshow;
  $("regia-fab").hidden = !regia;
  $("regia-fab").onclick = openRegia;
  $("regia-close").onclick = () => ($("regia-panel").hidden = true);
  $("regia-reveal").onclick = (e) => regiaReveal(e.currentTarget);

  // Controlla ogni 10 secondi se Linda ha sviluppato il rullino (e aggiorna il podio dal vivo)
  setInterval(async () => {
    const active = document.querySelector(".screen.active")?.id;
    if (["s-camera", "s-done", "s-welcome"].includes(active)) {
      if (await checkRevealed()) { toast("🎞️ Il rullino è sviluppato!", 3500); goGallery(); }
    } else if (active === "s-gallery") {
      await loadPodio();
    }
    $("countdown-cam").textContent = countdownText();
    $("countdown-done").textContent = countdownText();
  }, 10000);

  if (await checkRevealed()) return goGallery();
  if (!store.get("name")) return show("welcome");
  goCamera();
}

init();
