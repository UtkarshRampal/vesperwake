import "./ui/style.css";
import type { Game, Signal } from "./core/game.ts";
import type { Stage } from "./rendering/stage.ts";
let dt: number;
import { fresh, key, read, endings, type Save } from "./quests/progress.ts";
import { intro, dialogue, endingText, type Script } from "./story/script.ts";
import { Mixer } from "./audio/mixer.ts";
import {
  defaults,
  labels,
  keyLabel,
  btn,
  chart,
  journal,
  home,
  hud,
  panel,
  updateHud,
} from "./ui/layout.ts";
import { clamp } from "./utils/math.ts";
const ui = document.querySelector("main")!,
  audio = new Mixer();
const configKey = "vesperwake.options.v1";
let settings = {
  quality: 1,
  scale: 0.83,
  sound: 0.76,
  music: 0.58,
  stats: false,
  bindings: { ...defaults },
};
let save: Save | null = null;
try {
  save = read(localStorage.getItem(key));
  settings = {
    ...settings,
    ...JSON.parse(localStorage.getItem(configKey) || "{}"),
  };
} catch {}
let screen = "title",
  game: Game | undefined,
  stage: Stage | undefined,
  lines: Script = [],
  line = 0,
  remap = "",
  drag = false,
  travel = 0;
let note = "",
  noteUntil = 0,
  clock = 0,
  elapsed = 0,
  prev = 0,
  fps = "",
  count = 0,
  since = 0,
  frames = 0;
const show = (id: string, html: string) => {
  screen = id;
  ui.innerHTML = html;
  remap = "";
  drag = false;
  if (game) {
    game.keys.clear();
    game.taps.clear();
    game.stopped = screen !== "play";
    game.buffer = 0;
  }
};
function persist() {
  if (!game) return;
  save = structuredClone(game.save);
  try {
    localStorage.setItem(key, JSON.stringify(save));
  } catch {
    note = "Storage unavailable. Progress will last this session.";
    noteUntil = clock + 7;
  }
}
function options(write = false) {
  audio.music = settings.music;
  audio.sound = settings.sound;
  audio.levels();
  if (write)
    try {
      localStorage.setItem(configKey, JSON.stringify(settings));
    } catch {}
}
options();
function title() {
  game?.sim.world.free();
  game = undefined;
  show("title", home(!!save, !!save?.ending));
}
function resume() {
  if (game) {
    show("play", hud);
    updateHud(game, settings.bindings, "", fps);
  } else title();
}
function pause() {
  if (!game) return;
  show(
    "pause",
    panel(
      "Paused",
      "<nav>" +
        btn("resume", "Resume") +
        btn("journal", "Journal") +
        btn("map", "Map") +
        btn("settings", "Settings") +
        btn("controls", "Controls") +
        btn("title", "Main Menu") +
        "</nav>",
      "",
    ),
  );
}
function sub() {
  const [who, words] = lines[line];
  audio.speak(dialogue.indexOf(lines[line]));
  show(
    "scene",
    `<div class="scene" data-id="next"><div class="lines"><div class="speaker">${who}</div>${words}</div>${btn("next", "Next &nbsp; ›")}</div>`,
  );
}
function signal(e: Signal) {
  if (!game) return;
  stage?.signal(e);
  audio.play(e.name, e.p, game.hero.p, game.yaw);
  if (e.text) {
    note = e.text;
    noteUntil = clock + 3.4;
  }
  if (e.name === "save") persist();
  if (e.name === "scene" && e.lines) {
    lines = e.lines;
    line = 0;
    sub();
  }
  if (e.name === "choice")
    show(
      "choice",
      panel(
        "The Last Letter",
        "<p>Twelve boats are waiting for a sound. Tom’s name will survive one more stroke.</p><nav>" +
          endings(game.save)
            .map((v, i) => btn("end" + i, v))
            .join("") +
          "</nav>" +
          (game.save.tokens.length < 3
            ? "<p>Find all three wage checks to call a living watch.</p>"
            : "") +
          btn("resume", "Return to the road"),
        "",
      ),
    );
  if (e.name === "dead")
    show(
      "dead",
      panel(
        "Lost at sea",
        btn("continue", "Restart checkpoint") + btn("title", "Main menu"),
        "",
      ),
    );
}
async function begin(s: Save, isNew: boolean) {
  show(
    "load",
    panel("Orra Sound", '<p id="loader">Preparing the coast…</p>', ""),
  );
  try {
    const { Game, Stage, materials, R, step } =
      await import("./core/runtime.ts");
    dt = step;
    if (!stage) {
      const [m] = await Promise.all([
        materials((p) => {
          const l = document.getElementById("loader");
          if (l)
            l.textContent =
              "Loading the coast  ·  " + Math.round(p * 100) + "%";
        }),
        R.init(),
      ]);
      stage = new Stage(m);
    }
    stage.init = true;
    stage.view.setQuality(settings.quality, settings.scale);
    game?.sim.world.free();
    game = new Game(structuredClone(s), signal);
    game.save.ending = "";
    note = "";
    noteUntil = 0;
    clock = 0;
    elapsed = 0;
    prev = 0;
    if (isNew) {
      persist();
      signal({ name: "scene", lines: intro });
    } else resume();
  } catch (err) {
    console.error(err);
    show(
      "error",
      panel(
        "Unable to load",
        "<p>Check your connection and WebGL 2 support, then reload.</p>" +
          btn("reload", "Reload"),
        "",
      ),
    );
  }
}
function preferences() {
  const slider = (n: string, name: string, v: number, min = 0) =>
    `<label class="row">${name}<input data-opt="${n}" type="range" min="${min}" max="100" value="${Math.round(v * 100)}"></label>`;
  show(
    "settings",
    panel(
      "Settings",
      `<label class="row">Graphics<select data-opt="quality">${["Low", "Medium", "High"].map((n, i) => `<option value="${i}" ${i === settings.quality ? "selected" : ""}>${n}</option>`).join("")}</select></label>
 ${slider("scale", "Render scale", settings.scale, 50)}${slider("music", "Music", settings.music)}${slider("sound", "Effects & sea", settings.sound)}
 <label class="row">Show performance<input data-opt="stats" type="checkbox" ${settings.stats ? "checked" : ""}></label>
 <p>Low disables rain and sun shadows. High adds bloom and increases shadow resolution. Render scale adjusts the 3D view.</p>${btn("fullscreen", "Toggle fullscreen")}`,
    ),
  );
}
function controls() {
  const scroll = ui.querySelector("section")?.scrollTop || 0;
  show(
    "controls",
    panel(
      "Controls",
      "<p>Drag to look. Click to strike. Hold right mouse to guard. Tap guard just before impact to parry. Select a key to change it.</p>" +
        Object.entries(settings.bindings)
          .map(
            ([n, k], i) =>
              `<div class="row">${labels[i]}${btn("bind:" + n, keyLabel(k))}</div>`,
          )
          .join("") +
        btn("reset", "Reset keys"),
    ),
  );
  ui.querySelector("section")!.scrollTop = scroll;
}
function back() {
  if (screen === "journal" || screen === "map") resume();
  else if (["settings", "controls", "credits", "confirm"].includes(screen))
    game ? pause() : title();
  else if (screen === "pause") resume();
  else if (screen === "play") pause();
}
function action(id: string) {
  if (id === "fullscreen") {
    (document.fullscreenElement
      ? document.exitFullscreen()
      : document.documentElement.requestFullscreen()
    ).catch(() => {});
    return;
  }
  if (id === "reload") location.reload();
  if (id === "next" && screen === "scene") {
    audio.stopLine();
    if (++line < lines.length) sub();
    else resume();
    return;
  }
  if (id === "new" && save) {
    show(
      "confirm",
      panel(
        "Begin again?",
        "<p>This replaces your saved checkpoint.</p>" +
          btn("start", "Start new game"),
      ),
    );
    return;
  }
  if (id === "start" || id === "new") void begin(fresh(), true);
  if (id === "continue" && save) void begin(save, false);
  if (id === "title") title();
  if (id === "resume") resume();
  if (id === "settings") preferences();
  if (id === "controls") controls();
  if (id === "reset") {
    settings.bindings = { ...defaults };
    options(true);
    controls();
  }
  if (id === "back") back();
  if (id === "journal" && game)
    show("journal", journal(game.save, game.flasks));
  if (id === "map" && game) show("map", chart(game));
  if (id === "credits")
    show(
      "credits",
      panel(
        "Credits",
        '<p>Vesperwake &nbsp; · &nbsp; The Drowned Choir</p><p>Inspired by the Old English poem Beowulf, read in J. Lesslie Hall’s 1892 translation.</p><p>Materials and sky from Poly Haven. Original title illustration and audio made with OpenAI Image and Sound. Cinzel and Manrope type. Built with Three.js and Rapier.</p><p><a href="./notices.txt" target="_blank">Licences & credits</a></p>',
      ),
    );
  if (id.startsWith("end") && game && screen === "choice") {
    const i = Number(id.slice(3)),
      [name, text] = endingText[i];
    game.save.ending = name;
    persist();
    audio.play(i === 1 ? "crack" : "bell");
    show(
      "end",
      panel(
        name,
        "<p>" +
          text +
          "</p><h3>End &nbsp; · &nbsp; " +
          (i + 1) +
          " / 3</h3>" +
          btn("continue", "Revisit the bell") +
          btn("title", "Main menu"),
        "",
      ),
    );
  }
}
ui.addEventListener("input", (e) => {
  const a = e.target as HTMLInputElement,
    n = a.dataset.opt;
  if (n === "stats") settings.stats = a.checked;
  if (n === "quality") {
    settings.quality = +a.value;
    settings.scale = [0.63, 0.83, 1][settings.quality];
    preferences();
  }
  if (n === "music" || n === "sound" || n === "scale")
    settings[n] = +a.value / 100;
  if (n === "scale" || n === "quality")
    stage?.view.setQuality(settings.quality, settings.scale);
  options(true);
});
ui.addEventListener("click", (e) => {
  const el = (e.target as Element).closest<HTMLElement>("[data-id]"),
    id = el?.dataset.id;
  if (!id || !el) return;
  audio.start();
  audio.play("click");
  if (id.startsWith("bind:")) {
    if (remap) controls();
    remap = id.slice(5);
    ui.querySelector('[data-id="' + id + '"]')!.textContent = "Press key…";
    return;
  }
  action(id);
});
const getAction = (code: string) =>
  Object.keys(settings.bindings).find((k) => settings.bindings[k] === code);
window.addEventListener("keydown", (e) => {
  if (e.ctrlKey || e.altKey || e.metaKey) return;
  const k = getAction(e.code);
  if (remap) {
    e.preventDefault();
    if (e.code !== "Escape") {
      if (k) settings.bindings[k] = settings.bindings[remap];
      settings.bindings[remap] = e.code;
      options(true);
    }
    controls();
    return;
  }
  if (e.code === "Tab" && ["play", "journal", "map"].includes(screen))
    e.preventDefault();
  if (e.repeat) return;
  if (
    screen === "scene" &&
    ["Enter", "Space", "KeyE", "Escape"].includes(e.code)
  ) {
    e.preventDefault();
    action("next");
    return;
  }
  if (e.code === "Escape") {
    back();
    return;
  }
  if (
    (screen === "journal" || screen === "map") &&
    (k === "journal" || k === "map")
  ) {
    screen === k ? resume() : action(k);
    return;
  }
  if (screen !== "play") {
    if (["ArrowDown", "ArrowUp"].includes(e.code)) {
      const all = [...ui.querySelectorAll<HTMLButtonElement>("nav button")];
      if (!all.length) return;
      e.preventDefault();
      const i = all.indexOf(document.activeElement as HTMLButtonElement);
      all[
        ((i < 0 ? 0 : i) + (e.code === "ArrowDown" ? 1 : -1) + all.length) %
          all.length
      ].focus();
    }
    if (e.code === "Enter" && document.activeElement === document.body)
      ui.querySelector<HTMLButtonElement>("nav button,section button")?.click();
    return;
  }
  if (!game || !k) return;
  e.preventDefault();
  if (k === "journal" || k === "map") {
    action(k);
    return;
  }
  game.keys.add(k);
  game.taps.add(k);
});
window.addEventListener("keyup", (e) => {
  const k = getAction(e.code);
  if (k) game?.keys.delete(k);
});
window.addEventListener("contextmenu", (e) => {
  if (screen === "play") e.preventDefault();
});
window.addEventListener("pointerdown", (e) => {
  if (!game || screen !== "play") return;
  if (e.button === 0) {
    drag = true;
    travel = 0;
  }
  if (e.button === 2) game.keys.add("guard");
});
window.addEventListener("pointermove", (e) => {
  if (!game || !drag || screen !== "play") return;
  travel += Math.abs(e.movementX) + Math.abs(e.movementY);
  game.yaw -= e.movementX * 0.005;
  game.pitch = clamp(game.pitch + e.movementY * 0.003, -0.035, 0.78);
  game.lock = false;
});
window.addEventListener("pointerup", (e) => {
  if (drag && travel < 7 && game && screen === "play") game.taps.add("light");
  drag = false;
  if (e.button === 2) game?.keys.delete("guard");
});
window.addEventListener("blur", () => {
  if (screen === "play") pause();
  audio.pause();
});
window.addEventListener("focus", () => {
  if (audio.ctx) {
    audio.start();
    if (
      screen === "scene" &&
      audio.line.src &&
      !audio.line.ended &&
      lines[line][0] !== "The Knocker"
    )
      audio.line.play().catch(() => {});
  }
});
function frame(ms: number) {
  requestAnimationFrame(frame);
  const delta = Math.min(0.09, Math.max(0, (ms - prev) * 0.001));
  prev = ms;
  if (!game || !stage || !["scene", "play"].includes(screen)) return;
  clock += delta;
  frames++;
  if (screen === "play") {
    elapsed += delta;
    while (elapsed >= dt) {
      game.step();
      elapsed -= dt;
    }
  }
  stage.view.profile = settings.stats;
  stage.update(game, delta, clock, screen === "scene" ? lines[line][0] : "");
  count++;
  if (ms - since > 1000) {
    fps =
      Math.round((count * 1000) / (ms - since)) +
      " FPS  ·  " +
      stage.view.renderer.info.render.calls +
      " draws" +
      stage.view.gpuTime;
    since = ms;
    count = 0;
  }
  if (screen === "play" && frames % 3 === 0)
    updateHud(
      game,
      settings.bindings,
      clock < noteUntil ? note : "",
      settings.stats ? fps : "",
    );
}
title();
requestAnimationFrame(frame);
