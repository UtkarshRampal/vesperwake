import { chapters, objective, type Save } from "../quests/progress.ts";
import { items } from "../levels/orra.ts";
import { checks } from "../story/script.ts";
import type { Game } from "../core/game.ts";
export const defaults: Record<string, string> = {
  forward: "KeyW",
  back: "KeyS",
  left: "KeyA",
  right: "KeyD",
  run: "ShiftLeft",
  jump: "Space",
  roll: "KeyC",
  guard: "KeyF",
  light: "KeyJ",
  heavy: "KeyK",
  lock: "KeyQ",
  use: "KeyE",
  heal: "KeyR",
  lookL: "ArrowLeft",
  lookR: "ArrowRight",
  journal: "Tab",
  map: "KeyM",
};
export const labels = [
  "Forward",
  "Back",
  "Left",
  "Right",
  "Sprint",
  "Jump",
  "Dodge",
  "Guard / parry",
  "Light attack",
  "Heavy attack",
  "Lock on",
  "Interact",
  "Use flask",
  "Look left",
  "Look right",
  "Journal",
  "Map",
];
export const keyLabel = (s: string) =>
  s
    .replace("Key", "")
    .replace("Arrow", "")
    .replace("ShiftLeft", "Shift")
    .replace("Digit", "");
export const sigil = `<svg class="sigil" viewBox="0 0 120 108" fill="none" stroke="currentColor" stroke-width="1.3">
<path d="M60 2L68 19 64 22 64 78 60 104 56 78 56 22 52 19Z" fill="currentColor" stroke="none"/>
<path d="M60 14 94 49 60 88 26 49Z M60 22 88 49 60 80 32 49Z"/>
<path d="M39 24A32 32 0 1 0 81 24 M33 23A37 37 0 1 0 87 23 M13 49H107"/>
<path d="M60 33C41 33 52 55 37 61Q60 56 83 61C68 55 79 33 60 33Z" fill="#10191c" stroke-width="2"/>
<circle cx="60" cy="63" r="3" fill="currentColor"/>
<path d="M10 46 13 49 10 52 7 49ZM110 46 113 49 110 52 107 49Z" fill="currentColor"/></svg>`;
export const btn = (id: string, label: string, extra = "") =>
  `<button data-id="${id}" ${extra}>${label}</button>`;
export function home(has: boolean, ended: boolean) {
  return `<div class="title"><div class="embers">${Array.from({ length: 40 }, (_, i) => `<i style="left:${(i * 37) % 100}%;animation-duration:${5 + (i % 8)}s;animation-delay:-${i * 0.42}s"></i>`).join("")}</div>
 <div class="brand">${sigil}<h1>Vesperwake</h1><div class="subtitle"><i></i>The Drowned Choir<i></i></div>
 <nav>${has ? btn("continue", ended ? "Revisit the Bell" : "Continue") : ""}${btn("new", "New Game")}${btn("settings", "Settings")}${btn("controls", "Controls")}${btn("credits", "Credits")}</nav></div>
 <footer><span>Vesperwake &nbsp; / &nbsp; 1.0</span><div>${btn("fullscreen", '<svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M9 4H4V9M15 4H20V9M20 15V20H15M9 20H4V15"/></svg>', 'aria-label="Fullscreen" title="Fullscreen"')}</div></footer></div>`;
}
export const panel = (title: string, content: string, back = "back") =>
  `<div class="veil"><section><div class="sub">Vesperwake</div><h2>${title}</h2>${content}${back ? btn(back, "‹ &nbsp; Back", 'class="back"') : ""}</section></div>`;
export const hud = `<div id="hud"><div class="vitals">${sigil}<div><div class="bar"><b id="life"></b></div><div class="bar energy"><b id="energy"></b></div><small id="flasks"></small></div></div><div class="goal"><div id="chapter"></div><span id="objective"></span></div><div id="boss"></div><div id="prompt"></div><div id="note"></div><div id="hint"></div><div id="perf"></div></div>`;
const el = (id: string) => document.getElementById(id)!;
export function updateHud(
  g: Game,
  bind: Record<string, string>,
  msg: string,
  fps: string,
) {
  const h = g.hero,
    s = g.save,
    f = g.target(14);
  const key = (n: string) => keyLabel(bind[n]);
  el("life").style.width = (h.hp / h.max) * 100 + "%";
  el("energy").style.width = h.stamina + "%";
  el("flasks").textContent =
    "✦  " + g.flasks + " flasks   ·   " + key("heal") + "  heal";
  el("chapter").textContent = "◇  " + chapters[s.stage];
  el("objective").textContent = objective(s);
  el("note").textContent = msg;
  el("prompt").textContent =
    g.near >= 0 ? "[ " + key("use") + " ]   " + items[g.near].label : "";
  el("perf").textContent = fps;
  const boss = el("boss");
  if (f && f.alerted) {
    if (boss.dataset.foe !== f.name) {
      boss.dataset.foe = f.name;
      boss.innerHTML = '<span></span><div class="bar"><b></b></div>';
    }
    boss.style.display = "block";
    boss.style.width = f.boss ? "37vw" : "19vw";
    boss.querySelector("span")!.textContent =
      (g.lock ? "◇  " : "") +
      f.name +
      (f.boss && f.phase === 2 ? "   ·   II" : "");
    boss.querySelector("b")!.style.width = (100 * f.hp) / f.max + "%";
  } else boss.style.display = "none";
  el("hint").textContent =
    (f?.alerted
      ? key("light") +
        "  Strike    " +
        key("heavy") +
        "  Heavy    " +
        key("guard") +
        "  Guard    " +
        key("roll") +
        "  Roll    " +
        key("lock") +
        "  Lock"
      : g.time < 14
        ? [key("forward"), key("left"), key("back"), key("right")].join("") +
          "  Move     " +
          key("run") +
          "  Sprint     Drag  Look     " +
          key("journal") +
          "  Journal"
        : key("journal") + "  Journal    " + key("map") + "  Map") +
    "     Esc  Pause";
}
export function journal(s: Save, flasks: number) {
  return panel(
    "Journal",
    `<h3>${chapters[s.stage]}</h3><p>${objective(s)}. The gate code is one mark before two. The west bell stands to the left as you approach the gate.</p>
 <h3>The relief watch &nbsp; ${s.tokens.length} / 3</h3><p>Find the workers’ checks along the sea walls. Their families can take the watch when the dead are free.</p>
 ${s.tokens.map((i) => `<p>◇ &nbsp; ${checks[i - 3]}</p>`).join("")}
 <h3>Inventory</h3><p>Tuning blade &nbsp; · &nbsp; ${flasks} healing flasks ${s.stage >= 3 ? " &nbsp; · &nbsp; Bell clapper" : ""}</p>
 <p>${s.pell ? "Pell gave you an extra flask." : "Optional &nbsp; · &nbsp; Speak to Pell at the landing for a spare flask."}</p>${btn("map", "View map")}`,
  );
}
export function chart(g: Game) {
  const marker = (x: number, s: number, color: string) =>
    `<circle cx="${160 + x * 9}" cy="${385 - s * 4}" r="5" fill="${color}"/>`;
  return panel(
    "Orra Sound",
    `<svg viewBox="0 0 400 421" class="map"><path d="M88 410V22H232V410Z M88 257H232M88 153H232" fill="#95b8b6" fill-opacity=".09" stroke="#ac9569" stroke-width="2"/><path d="M160 385V40" stroke="#e5cd92" stroke-dasharray="2 8"/>${[
      [0, "Landing"],
      [23, "Signal bells"],
      [32, "Iron gate"],
      [49, "Diver’s court"],
      [64, "Gallery"],
      [78, "High court"],
      [86, "Great bell"],
    ]
      .map(
        ([s, n]) =>
          `<text x="246" y="${390 - Number(s) * 4}" fill="#ecdeb7" font-size="14">${n}</text>`,
      )
      .join("")}
 ${items.map((a, i) => (g.save.tokens.includes(i) ? "" : marker(a.x, a.s, "#f1c77e"))).join("")}${g.foes.map((f) => (f.hp ? marker(f.p.x, -f.p.z, "#e8634a") : "")).join("")}${marker(g.hero.p.x, -g.hero.p.z, "#7ffbfb")}</svg>
 <p>Turquoise &nbsp; You &nbsp; · &nbsp; Gold &nbsp; Sites &nbsp; · &nbsp; Red &nbsp; Enemies</p>${btn("journal", "Open journal")}`,
  );
}
