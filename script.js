const COLORS = ["#ffffff", "#ffd500", "#b71234", "#ff5800", "#0046ad", "#009b48"]; // puti, dilaw, pula, orange, asul, berde
const SOLVED = [COLORS[4], COLORS[2], COLORS[5], COLORS[3], COLORS[0], COLORS[1]];
const $ = id => document.getElementById(id);
const toast = msg => { const t = $("toast"); t.textContent = msg; t.classList.add("show"); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove("show"), 1800); };
const copy = (text, msg) => { (navigator.clipboard ? navigator.clipboard.writeText(text) : Promise.reject()).then(() => toast(msg), () => toast(text)); };

// ---- Tabs ----
document.querySelectorAll(".tab").forEach(btn => btn.addEventListener("click", () => {
  document.querySelectorAll(".tab").forEach(b => b.classList.toggle("active", b === btn));
  document.querySelectorAll(".panel").forEach(p => p.classList.toggle("active", p.id === btn.dataset.tab));
  window.scrollTo({ top: 0 });
}));

// ---- Totoong Rubik's Cube: 27 cubie, may swipe para sa layer ----
const NORMALS = [[0,0,1],[1,0,0],[0,0,-1],[-1,0,0],[0,-1,0],[0,1,0]];
const FACE_T = ["translateZ(calc(var(--u)/2))", "rotateY(90deg) translateZ(calc(var(--u)/2))", "rotateY(180deg) translateZ(calc(var(--u)/2))", "rotateY(-90deg) translateZ(calc(var(--u)/2))", "rotateX(90deg) translateZ(calc(var(--u)/2))", "rotateX(-90deg) translateZ(calc(var(--u)/2))"];
const IDENT = [1,0,0,0,1,0,0,0,1], AX = ["X", "Y", "Z"];
const mul = (A, B) => { const C = []; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) C.push(A[3*i]*B[j] + A[3*i+1]*B[3+j] + A[3*i+2]*B[6+j]); return C; };
const app = (M, v) => [0, 1, 2].map(i => M[3*i]*v[0] + M[3*i+1]*v[1] + M[3*i+2]*v[2]);
const rot = (axis, deg) => { const t = deg * Math.PI / 180, c = Math.cos(t), s = Math.sin(t); return [[1,0,0,0,c,-s,0,s,c], [c,0,s,0,1,0,-s,0,c], [c,-s,0,s,c,0,0,0,1]][axis]; };

function createCube(root) {
  const cubies = [];
  for (let x = -1; x <= 1; x++) for (let y = -1; y <= 1; y++) for (let z = -1; z <= 1; z++) {
    const el = document.createElement("div"); el.className = "cubie";
    const cols = [z === 1 ? 5 : -1, x === 1 ? 2 : -1, z === -1 ? 4 : -1, x === -1 ? 3 : -1, y === -1 ? 0 : -1, y === 1 ? 1 : -1];
    cols.forEach((col, f) => { const d = document.createElement("div"); d.className = "face"; d.dataset.f = f; d.style.transform = FACE_T[f]; d.style.setProperty("--c", col < 0 ? "#0b0b0b" : COLORS[col]); el.appendChild(d); });
    const cb = { el, p: [x, y, z], R: IDENT.slice(), cols }; el.__c = cb; cubies.push(cb); root.appendChild(el);
  }
  const draw = (cb, axis, deg) => { const [x, y, z] = cb.p, R = cb.R;
    cb.el.style.transform = (deg ? `rotate${AX[axis]}(${deg}deg) ` : "") + `translate3d(calc(var(--u)*${x}),calc(var(--u)*${y}),calc(var(--u)*${z})) matrix3d(${R[0]},${R[3]},${R[6]},0,${R[1]},${R[4]},${R[7]},0,${R[2]},${R[5]},${R[8]},0,0,0,0,1)`; };
  cubies.forEach(cb => draw(cb));
  const turn = (axis, layer, dir, ms) => new Promise(res => {
    const grp = cubies.filter(c => c.p[axis] === layer), t0 = performance.now();
    (function step(now) {
      const k = Math.min(1, (now - t0) / ms), e = k < .5 ? 2*k*k : 1 - 2*(1-k)*(1-k);
      grp.forEach(c => draw(c, axis, dir * 90 * e));
      if (k < 1) return requestAnimationFrame(step);
      const Rm = rot(axis, dir * 90);
      grp.forEach(c => { c.p = app(Rm, c.p).map(Math.round); c.R = mul(Rm, c.R).map(Math.round); draw(c); });
      res();
    })(t0);
  });
  let running = false; const queue = [];
  async function run() { if (running) return; running = true; while (queue.length) { const m = queue.shift(); await turn(m.axis, m.layer, m.dir, m.ms); if (m.done) m.done(); } running = false; }
  return {
    move(axis, layer, dir, ms = 240, done) { queue.push({ axis, layer, dir, ms, done }); run(); },
    busy: () => running || queue.length > 0,
    isSolved() { const seen = {}; for (const c of cubies) c.cols.forEach((col, f) => { if (col < 0) return; const n = app(c.R, NORMALS[f]).map(Math.round).join(); (seen[n] = seen[n] || new Set()).add(col); }); return Object.values(seen).every(s => s.size === 1); }
  };
}

const main = createCube($("cube"));
let history = [], moves = 0, scrambled = false, timer = null, secs = 0;
const fmt = s => String(Math.floor(s / 60)).padStart(2, "0") + ":" + String(s % 60).padStart(2, "0");
const resetStats = () => { clearInterval(timer); timer = null; secs = 0; moves = 0; $("moves").textContent = 0; $("time").textContent = "00:00"; };
function userMove(axis, layer, dir) {
  history.push({ axis, layer, dir }); $("moves").textContent = ++moves;
  if (scrambled && !timer) timer = setInterval(() => { $("time").textContent = fmt(++secs); }, 1000);
  main.move(axis, layer, dir, 170, () => { if (scrambled && main.isSolved()) { scrambled = false; clearInterval(timer); timer = null; toast("Solved! Ang galing mo!"); } });
}
$("scramble").onclick = () => {
  if (main.busy()) return toast("Sandali lang..."); resetStats(); history = [];
  for (let i = 0; i < 22; i++) { const m = { axis: Math.floor(Math.random() * 3), layer: Math.random() < .5 ? -1 : 1, dir: Math.random() < .5 ? -1 : 1 }; history.push(m); main.move(m.axis, m.layer, m.dir, 90); }
  scrambled = true;
};
$("solveBtn").onclick = () => {
  if (main.busy()) return toast("Sandali lang..."); scrambled = false; resetStats();
  while (history.length) { const m = history.pop(); main.move(m.axis, m.layer, -m.dir, 100); }
};

// Swipe sa sticker = ikot ng layer; drag sa labas = ikot ng buong cube
let rx = -28, ry = 38, spin = false, mode = null, lx = 0, ly = 0, sx = 0, sy = 0, tgt = null, fired = false;
const render = () => $("cube").style.transform = `rotateX(${rx}deg) rotateY(${ry}deg)`;
function swipe(face, dx, dy) {
  const cb = face.parentElement.__c, n = app(cb.R, NORMALS[+face.dataset.f]).map(Math.round), M = mul(rot(0, rx), rot(1, ry));
  let best = null, bd = -1e9;
  for (let k = 0; k < 3; k++) { if (n[k]) continue; for (const sg of [1, -1]) { const t = [0, 0, 0]; t[k] = sg; const s = app(M, t), d = dx * s[0] + dy * s[1]; if (d > bd) { bd = d; best = t; } } }
  const a = [n[1]*best[2] - n[2]*best[1], n[2]*best[0] - n[0]*best[2], n[0]*best[1] - n[1]*best[0]], axis = a.findIndex(v => v !== 0);
  if (axis < 0 || main.busy()) return;
  userMove(axis, cb.p[axis], Math.sign(a[axis]));
}
$("scene").addEventListener("pointerdown", e => { lx = sx = e.clientX; ly = sy = e.clientY; fired = false; tgt = e.target.closest(".face"); mode = tgt ? "layer" : "view"; });
["pointerup", "pointercancel"].forEach(ev => window.addEventListener(ev, () => mode = null));
window.addEventListener("pointermove", e => {
  if (!mode) return;
  if (mode === "view") { ry += (e.clientX - lx) * .6; rx -= (e.clientY - ly) * .6; lx = e.clientX; ly = e.clientY; render(); return; }
  const dx = e.clientX - sx, dy = e.clientY - sy;
  if (fired || Math.hypot(dx, dy) < 14) return;
  fired = true; swipe(tgt, dx, dy);
});
$("spin").onclick = e => { spin = !spin; e.target.textContent = "Auto-spin: " + (spin ? "On" : "Off"); };
(function loop() { if (spin && !mode) { ry += .4; render(); } requestAnimationFrame(loop); })();
render();

// ---- Mga button: galaw ng layer (U D L R F B) at ikot ng buong cube ----
const MOVES = { U: [1, -1, -1], D: [1, 1, 1], L: [0, -1, -1], R: [0, 1, 1], F: [2, 1, 1], B: [2, -1, -1] }; // [axis, layer, dir] = pihit na pakanan kapag tinitingnan ang face
const FACE_BG = { U: ["#fff", "#111"], D: ["#ffd500", "#111"], L: ["#ff5800", "#111"], R: ["#b71234", "#fff"], F: ["#009b48", "#fff"], B: ["#0046ad", "#fff"] };
["U", "D", "L", "R", "F", "B"].forEach(f => ["", "'"].forEach(p => {
  const b = document.createElement("button"); b.className = "mv"; b.textContent = f + p; b.style.background = FACE_BG[f][0]; b.style.color = FACE_BG[f][1];
  b.onclick = () => { const [axis, layer, dir] = MOVES[f]; userMove(axis, layer, p ? -dir : dir); }; $("movepad").appendChild(b);
}));
function tweenView(drx, dry) { const r0 = rx, y0 = ry, t0 = performance.now(); (function s(now) { const k = Math.min(1, (now - t0) / 300), e = k * (2 - k); rx = r0 + drx * e; ry = y0 + dry * e; render(); if (k < 1) requestAnimationFrame(s); })(t0); }
const wrap = d => ((d + 540) % 360) - 180;
[["◀", () => tweenView(0, -90)], ["▶", () => tweenView(0, 90)], ["▲", () => tweenView(90, 0)], ["▼", () => tweenView(-90, 0)], ["Reset", () => tweenView(wrap(-28 - rx), wrap(38 - ry))]].forEach(([t, fn]) => {
  const b = document.createElement("button"); b.className = "vb"; b.textContent = t; b.onclick = fn; $("viewbtns").appendChild(b);
});

// ---- Welcome animation: gusot na cube na kusang nabubuo, confetti, WELCOME, at kurtinang kulay ----
const wel = $("welcome"), wc = createCube($("wcube")), WCOLS = ["#b71234", "#ff5800", "#ffd500", "#009b48", "#0046ad", "#ffffff"];
for (let i = 0; i < 26; i++) { const f = document.createElement("i"); f.className = "fl"; f.style.cssText = `--x:${Math.random() * 100}%;--s:${10 + Math.random() * 16}px;--c:${WCOLS[i % 6]};--d:${6 + Math.random() * 6}s;--t:${-Math.random() * 10}s`; $("wbg").appendChild(f); }
const wmoves = [];
for (let i = 0; i < 14; i++) { const m = { axis: Math.floor(Math.random() * 3), layer: Math.random() < .5 ? -1 : 1, dir: Math.random() < .5 ? -1 : 1 }; wmoves.push(m); wc.move(m.axis, m.layer, m.dir, 1); }
function burst() {
  const host = $("wscene"); if (!host) return;
  wel.classList.add("solved");
  for (let i = 0; i < 46; i++) { const p = document.createElement("i"), a = Math.random() * 6.283, d = 90 + Math.random() * 170, s = 6 + Math.random() * 8; p.className = "conf";
    p.style.cssText = `--dx:${Math.cos(a) * d}px;--dy:${Math.sin(a) * d - 30}px;--r:${Math.random() * 720 - 360}deg;background:${WCOLS[i % 6]};width:${s}px;height:${s}px`;
    host.appendChild(p); setTimeout(() => p.remove(), 1500); }
}
setTimeout(() => { for (let i = wmoves.length - 1; i >= 0; i--) { const m = wmoves[i]; wc.move(m.axis, m.layer, -m.dir, 150, i === 0 ? burst : null); } }, 1100);
const wtext = "“Bawat ikot, bagong anggulo; bawat kulay, kuwentong totoo.”";
setTimeout(() => { let i = 0; const t = setInterval(() => { const el = $("wtag"); if (!el || i >= wtext.length) return clearInterval(t); el.textContent = wtext.slice(0, ++i); }, 28); }, 3100);
let closing = false;
const closeWelcome = () => { if (closing) return; closing = true; wel.classList.add("leaving"); setTimeout(() => wel.remove(), 1500); };
wel.onclick = closeWelcome; document.addEventListener("keydown", closeWelcome, { once: true });
setTimeout(closeWelcome, matchMedia("(prefers-reduced-motion: reduce)").matches ? 1200 : 6000);

// ---- Kulay Hamon (memory game) ----
const padOrder = [2, 1, 5, 4, 3, 0]; // pula, dilaw, berde, asul, orange, puti
const pads = padOrder.map(ci => { const p = document.createElement("button"); p.className = "pad"; p.style.background = COLORS[ci]; p.style.color = COLORS[ci]; $("pads").appendChild(p); return p; });
let seq = [], pos = 0, locked = true, best = 0;
const flash = i => { pads[i].classList.add("on"); setTimeout(() => pads[i].classList.remove("on"), 320); };
function nextRound() {
  seq.push(Math.floor(Math.random() * 6)); pos = 0; locked = true; $("gameStatus").textContent = "Panoorin...";
  seq.forEach((v, k) => setTimeout(() => flash(v), 600 + k * 650));
  setTimeout(() => { locked = false; $("gameStatus").textContent = "Ikaw na! Antas " + seq.length; }, 600 + seq.length * 650);
}
pads.forEach((p, i) => p.onclick = () => {
  if (locked) return; flash(i);
  if (i !== seq[pos]) { const sc = seq.length - 1; best = Math.max(best, sc); $("best").textContent = best; $("gameStatus").textContent = "Mali! Score mo: " + sc; locked = true; return; }
  if (++pos === seq.length) { locked = true; $("gameStatus").textContent = "Tama!"; setTimeout(nextRound, 900); }
});
$("startGame").onclick = () => { seq = []; nextRound(); };

// ---- Mga hakbang sa pag-solve ----
const STEPS = [
  ["Puting krus", "#ffffff", "Hawakan ang cube na nasa itaas ang puting center. Ilagay ang apat na puting edge sa paligid nito, at siguraduhing tugma ang gilid na kulay sa center ng bawat gilid. Walang pormula dito, gamitin ang sariling diskarte.", []],
  ["Puting sulok", "#ffffff", "Ilagay ang puting sulok sa ilalim ng puwestong paglalagyan nito, tapos ulitin ang pormula hanggang pumasok ito nang tama. Gawin ito sa apat na sulok.", ["R' D' R D"]],
  ["Gitnang layer", "#ff5800", "Baliktarin ang cube (puti sa ibaba). Hanapin ang edge sa itaas na walang dilaw. Itapat ito sa center ng harap, tapos gamitin ang pormula para sa kanan o kaliwa.", ["Pakanan: U R U' R' U' F' U F", "Pakaliwa: U' L' U L U F U' F'"]],
  ["Dilaw na krus", "#ffd500", "Sa itaas na dilaw na face, buuin ang krus. Kung tuldok o hugis L ang nakikita, ulitin ang pormula hanggang magkaroon ng linya at pagkatapos ay krus.", ["F R U R' U' F'"]],
  ["Ayusin ang dilaw na edge", "#ffd500", "Paikutin ang U hanggang dalawang edge ang tugma sa center ng gilid. Ilagay ang tugmang edge sa likod at kanan, tapos gamitin ang pormula hanggang tugma ang apat.", ["R U R' U R U2 R' U"]],
  ["Ilagay ang dilaw na sulok", "#009b48", "Hanapin ang sulok na nasa tamang puwesto na (kahit baliktad pa ang kulay). Itapat ito sa kanang-harap-itaas, tapos gamitin ang pormula hanggang nasa tamang puwesto ang lahat ng sulok.", ["U R U' L' U R' U' L"]],
  ["Ikutin ang huling sulok", "#0046ad", "Hawakan ang cube para nasa kanang-harap-itaas ang sulok na baliktad. Ulitin ang pormula hanggang dilaw ang itaas nito. Pagkatapos, pihitin lang ang U sa susunod na sulok at ulitin. Huwag mag-alala kung magulo ito habang ginagawa, maaayos ito sa dulo.", ["R' D' R D"]]
];
const stepsEl = $("steps");
function updateProgress() {
  const n = stepsEl.querySelectorAll("input:checked").length;
  $("bar").style.width = (n / STEPS.length * 100) + "%"; $("progText").textContent = n === STEPS.length ? "Tapos na! Solved mo na ang cube!" : n + " sa " + STEPS.length + " hakbang";
}
STEPS.forEach(([title, color, text, algs], i) => {
  const d = document.createElement("details"); d.className = "step";
  d.innerHTML = `<summary><span class="chip" style="background:${color}"></span><h3>Hakbang ${i + 1}: ${title}</h3><input type="checkbox" aria-label="Tapos na"></summary><div class="body"><p>${text}</p>${algs.map(a => `<span class="alg" title="I-click para kopyahin">${a}</span>`).join("")}</div>`;
  const cb = d.querySelector("input");
  cb.onclick = e => { e.stopPropagation(); d.classList.toggle("done", cb.checked); updateProgress(); };
  d.querySelectorAll(".alg").forEach(el => el.onclick = () => copy(el.textContent.replace(/^[^:]*:\s*/, ""), "Nakopya ang pormula"));
  stepsEl.appendChild(d);
});

// ---- Members ----
// Ang "photo" ay pangalan ng file sa images/members/ (hal. "leila" = images/members/leila.png)
const MEMBERS = [
  { name: "ROEL VELASCO", role: "ANCHOR", email: "roel_velasco@bicoltv", bg: "#b71234", dark: true, photo: "roel" },
  { name: "KARLEN IBANITA", role: "ANCHOR", email: "karlen_ibanita@bicoltv", bg: "#ffd500", dark: false, photo: "karlen" },
  { name: "LEILA LAGATIC", role: "LIVE REPORTER", email: "leila_lagatic@bicoltv", bg: "#ffffff", dark: false, photo: "leila" },
  { name: "EVI BARRA", role: "FIELD REPORTER", email: "evi_barra@bicoltv", bg: "#0046ad", dark: true, photo: "evi" },
  { name: "CARL CALUNSAG", role: "DEV COM SPECIALIST / REPORTER", email: "carl_calunsag@bicoltv", bg: "#ff5800", dark: false, photo: "carl" },
  { name: "ANTONETTE MIRANDA", role: "DIRECTOR", email: "tonet_miranda@bicoltv", bg: "#009b48", dark: true, photo: "antonette" },
  { name: "SEBASTIAN CEZAR", role: "TECHNICAL DIRECTOR", email: "seb_cezar@bicoltv", bg: "#ffffff", dark: false, photo: "sebastian" }
];
MEMBERS.forEach(m => {
  const c = document.createElement("article"); c.className = "member " + (m.dark ? "m-dark" : "m-light"); c.style.background = m.bg; c.tabIndex = 0;
  c.innerHTML = `<img src="images/members/${m.photo}.png" alt="${m.name}"><h3>${m.name}</h3><p class="role">${m.role}</p><p class="mail">${m.email}</p>`;
  const go = () => copy(m.email, "Nakopya ang email ni " + m.name.split(" ")[0]);
  c.onclick = go; c.onkeydown = e => { if (e.key === "Enter") go(); };
  $("memberGrid").appendChild(c);
});

// ---- Viewer (para sa Our Work at Photo Collection) ----
const ytId = u => (u.match(/(?:youtu\.be\/|v=|embed\/)([\w-]{11})/) || [])[1];
const driveId = u => (u.match(/drive\.google\.com\/file\/d\/([\w-]+)/) || [])[1];
const kindOf = s => !s ? "none" : driveId(s) ? "drive" : ytId(s) ? "yt" : /\.(mp4|webm|mov)$/i.test(s) ? "video" : "img";
const BOX_COLORS = ["c-red", "c-blue", "c-green", "c-yellow", "c-orange", "c-white"];
function openViewer(title, src, kind, nav = false) {
  $("vprev").hidden = $("vnext").hidden = !nav;
  const body = $("vbody"); body.innerHTML = ""; let el = null;
  if (kind === "img") { el = new Image(); el.src = src; el.alt = title; if (src.startsWith("works/")) el.className = "art"; }
  else if (kind === "video") { el = document.createElement("video"); el.src = src; el.controls = true; el.autoplay = true; el.playsInline = true; }
  else if (kind === "yt") { el = document.createElement("iframe"); el.className = "yt"; el.src = "https://www.youtube.com/embed/" + ytId(src) + "?autoplay=1"; el.allow = "autoplay; fullscreen"; el.allowFullscreen = true; }
  else if (kind === "drive") { el = document.createElement("iframe"); el.className = "yt"; el.src = "https://drive.google.com/file/d/" + driveId(src) + "/preview"; }
  if (el) body.appendChild(el);
  $("vtitle").textContent = title;
  if (kind === "drive") { const a = document.createElement("a"); a.href = src; a.target = "_blank"; a.rel = "noopener"; a.textContent = " · Buksan sa Google Drive"; a.style.color = "var(--yellow)"; $("vtitle").appendChild(a); } $("viewer").hidden = false;
}
const closeViewer = () => { $("viewer").hidden = true; $("vbody").innerHTML = ""; };
$("vclose").onclick = closeViewer; $("viewer").onclick = e => { if (e.target.id === "viewer") closeViewer(); };
document.addEventListener("keydown", e => { if (e.key === "Escape") closeViewer(); });

// ---- Our Work: bawat kahon ay isang gawa. Ilagay ang title at file/link sa "src" ----
// src: larawan (.jpg/.png), video (.mp4/.webm) sa folder na works/, YouTube link, o Google Drive link ng PDF
const WORKS = [
  { title: "Mula Radyo Patungong Screen: Debut sa Telebisyon ng UNEP High School", by: "Ni Rizzi Karlen E. Ibanita", src: "works/work1.png" },
  { title: "Naglabas ang DepEd ng 3-Term Calendar para sa School Year 2026-2027", by: "Ni Evi Mishaela Barra", src: "works/work2.png" }
];
WORKS.forEach((w, i) => {
  const k = kindOf(w.src), f = document.createElement("figure"), box = document.createElement("button"), cap = document.createElement("figcaption");
  f.className = "work"; box.className = "box " + BOX_COLORS[i % 6]; box.setAttribute("aria-label", w.title);
  if (k === "img") box.innerHTML = `<img src="${w.src}" alt="${w.title}">`;
  if (k === "video") box.innerHTML = `<video src="${w.src}#t=0.5" preload="metadata" muted playsinline></video><span class="play">▶</span>`;
  if (k === "drive") box.innerHTML = `<img src="https://drive.google.com/thumbnail?id=${driveId(w.src)}&sz=w800" alt="${w.title}" onerror="this.remove()"><span class="play pdf">PDF</span>`;
  if (k === "yt") box.innerHTML = `<img src="https://img.youtube.com/vi/${ytId(w.src)}/hqdefault.jpg" alt="${w.title}"><span class="play">▶</span>`;
  box.onclick = () => openViewer(w.title, w.src, k); cap.textContent = w.title; if (w.by) { const s = document.createElement("small"); s.textContent = w.by; cap.appendChild(s); }
  f.append(box, cap); $("workGrid").appendChild(f);
});

// ---- Photo Collection: ilagay ang mga larawan sa images/gallery/ bilang picture1.jpg, picture2.jpg, ... ----
const EXTS = ["jpg", "jpeg", "png", "webp", "JPG", "JPEG", "PNG"];
const NAMES = n => [`picture${n}`, `picture ${n}`, `Picture${n}`, `Picture ${n}`];
const shots = {}; // n -> src ng mga larawang nahanap
function blankShots() { // wala pang larawan: blangkong kahon muna
  for (let n = 1; n <= 6; n++) { const f = document.createElement("figure"), box = document.createElement("div"), cap = document.createElement("figcaption");
    f.className = "shot"; box.className = "box " + BOX_COLORS[(n - 1) % 6]; cap.textContent = "Picture " + n; f.append(box, cap); $("galleryGrid").appendChild(f); }
}
function addShot(n, misses = 0) { // kusang hinahanap ang picture1, picture2, ... hanggang may 3 sunod na wala
  if (n > 200 || misses >= 3) { if (!Object.keys(shots).length) blankShots(); return; }
  const tries = []; NAMES(n).forEach(nm => EXTS.forEach(x => tries.push(encodeURI(`images/gallery/${nm}.${x}`))));
  const img = new Image(); let i = 0; img.alt = "Picture " + n;
  img.onerror = () => { if (++i < tries.length) img.src = tries[i]; else addShot(n + 1, misses + 1); };
  img.onload = () => {
    const f = document.createElement("figure"), box = document.createElement("button"), cap = document.createElement("figcaption");
    f.className = "shot"; box.className = "box filled " + BOX_COLORS[(n - 1) % 6]; box.setAttribute("aria-label", "Buksan ang Picture " + n);
    shots[n] = img.src; box.onclick = () => showShot(n); box.appendChild(img); cap.textContent = "Picture " + n; f.append(box, cap); $("galleryGrid").appendChild(f);
    addShot(n + 1);
  };
  img.src = tries[0];
}
addShot(1);
let shotList = [], shotPos = 0;
function showShot(n) { shotList = Object.keys(shots).map(Number).sort((a, b) => a - b); shotPos = shotList.indexOf(n); openViewer("Picture " + n, shots[n], "img", shotList.length > 1); }
function stepShot(d) { if (!shotList.length || $("viewer").hidden) return; shotPos = (shotPos + d + shotList.length) % shotList.length; const n = shotList[shotPos]; openViewer("Picture " + n, shots[n], "img", true); }
$("vprev").onclick = () => stepShot(-1); $("vnext").onclick = () => stepShot(1);
document.addEventListener("keydown", e => { if (e.key === "ArrowLeft") stepShot(-1); if (e.key === "ArrowRight") stepShot(1); });
