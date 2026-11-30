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

// ---- Cube + paint palette ----
let brush = null;
const palette = $("palette");
COLORS.forEach((c, i) => {
  const s = document.createElement("button");
  s.className = "swatch"; s.style.background = c; s.setAttribute("aria-label", "Kulay " + (i + 1));
  s.onclick = () => { brush = brush === i ? null : i; palette.querySelectorAll(".swatch").forEach((x, j) => x.classList.toggle("sel", j === brush)); };
  palette.appendChild(s);
});
const cube = $("cube"), stickers = [];
SOLVED.forEach((color, f) => {
  const face = document.createElement("div"); face.className = "face f" + f;
  for (let i = 0; i < 9; i++) {
    const s = document.createElement("div"); s.className = "sticker"; s.style.background = color; s.dataset.c = COLORS.indexOf(color);
    s.onclick = () => { const n = brush !== null ? brush : (+s.dataset.c + 1) % 6; s.dataset.c = n; s.style.background = COLORS[n]; };
    face.appendChild(s); stickers.push({ el: s, home: color });
  }
  cube.appendChild(face);
});
$("scramble").onclick = () => stickers.forEach(({ el }) => { const c = Math.floor(Math.random() * 6); el.dataset.c = c; el.style.background = COLORS[c]; });
$("solveBtn").onclick = () => stickers.forEach(({ el, home }) => { el.style.background = home; el.dataset.c = COLORS.indexOf(home); });

let rx = -25, ry = 35, spin = true, drag = false, lx = 0, ly = 0;
const render = () => cube.style.transform = `rotateX(${rx}deg) rotateY(${ry}deg)`;
$("scene").addEventListener("pointerdown", e => { drag = true; lx = e.clientX; ly = e.clientY; });
["pointerup", "pointercancel"].forEach(ev => window.addEventListener(ev, () => drag = false));
window.addEventListener("pointermove", e => { if (!drag) return; ry += (e.clientX - lx) * .6; rx -= (e.clientY - ly) * .6; lx = e.clientX; ly = e.clientY; render(); });
$("spin").onclick = e => { spin = !spin; e.target.textContent = "Auto-spin: " + (spin ? "On" : "Off"); };
(function loop() { if (spin && !drag) { ry += .4; render(); } requestAnimationFrame(loop); })();
render();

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
// Ang "photo" ay numero ng larawan sa images/members/ (1-4 likod na hilera mula kaliwa, 5-7 harap na hilera mula kaliwa). Palitan kung mali ang pagkakatugma.
const MEMBERS = [
  { name: "ROEL VELASCO", role: "ANCHOR", email: "roel_velasco@bicoltv", bg: "#b71234", dark: true, photo: 1 },
  { name: "KARLEN IBANITA", role: "ANCHOR", email: "karlen_ibanita@bicoltv", bg: "#ffd500", dark: false, photo: 2 },
  { name: "LEILA LAGATIC", role: "LIVE REPORTER", email: "leila_lagatic@bicoltv", bg: "#ffffff", dark: false, photo: 3 },
  { name: "EVI BARRA", role: "FIELD REPORTER", email: "evi_barra@bicoltv", bg: "#0046ad", dark: true, photo: 4 },
  { name: "CARL CALUNSAG", role: "DEV COM SPECIALIST / REPORTER", email: "carl_calunsag@bicoltv", bg: "#ff5800", dark: false, photo: 5 },
  { name: "ANTONETTE MIRANDA", role: "DIRECTOR", email: "tonet_miranda@bicoltv", bg: "#009b48", dark: true, photo: 6 },
  { name: "SEBASTIAN CEZAR", role: "TECHNICAL DIRECTOR", email: "seb_cezar@bicoltv", bg: "#ffffff", dark: false, photo: 7 }
];
MEMBERS.forEach(m => {
  const c = document.createElement("article"); c.className = "member " + (m.dark ? "m-dark" : "m-light"); c.style.background = m.bg; c.tabIndex = 0;
  c.innerHTML = `<img src="images/members/${m.photo}.png" alt="${m.name}"><h3>${m.name}</h3><p class="role">${m.role}</p><p class="mail">${m.email}</p>`;
  const go = () => copy(m.email, "Nakopya ang email ni " + m.name.split(" ")[0]);
  c.onclick = go; c.onkeydown = e => { if (e.key === "Enter") go(); };
  $("memberGrid").appendChild(c);
});
