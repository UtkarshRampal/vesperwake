import { chromium } from "playwright";
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
const url = process.argv[2] || "http://localhost:4173/";
const channel = process.argv[3] || "chrome";
const browser = await chromium.launch({
  channel,
  args: ["--force-high-performance-gpu"],
});
const preset = process.argv[4] || "medium";
const dir = ".work/" + channel + "-" + preset;
mkdirSync(dir, { recursive: true });
try {
  const p = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  p.setDefaultTimeout(25000);
  const errors = [];
  p.on("pageerror", (e) => {
    errors.push(e.message);
    console.log("ERROR", e.message);
  });
  p.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
    if (m.type() !== "debug") console.log(m.text().slice(0, 300));
  });
  p.on("response", (r) => {
    if (r.status() >= 400) errors.push(r.url() + ": " + r.status());
  });
  const click = (id) =>
    p
      .locator('[data-id="' + id + '"]')
      .first()
      .click();
  const key = (k) => p.keyboard.press(k);
  const shot = async (n) =>
    p.screenshot({ path: dir + "/" + n + ".jpg", quality: 95 });
  await p.goto(url, { waitUntil: "networkidle" });
  console.log(
    url,
    channel,
    await p.evaluate(() => {
      const gl = document.createElement("canvas").getContext("webgl2");
      return gl?.getParameter(
        gl.getExtension("WEBGL_debug_renderer_info").UNMASKED_RENDERER_WEBGL,
      );
    }),
  );
  await shot("title");
  await click("settings");
  await p.locator("[data-opt=stats]").check();
  if (preset === "native") {
    await p.locator("[data-opt=scale]").focus();
    await key("End");
  }
  if (preset === "high" || preset === "low")
    await p
      .locator("[data-opt=quality]")
      .selectOption(preset === "high" ? "2" : "0");
  await click("back");
  await click("new");
  await p.waitForSelector(".scene");
  await p.waitForTimeout(1600);
  await shot("intro");
  for (let i = 0; i < 3; i++) await key("Space");
  await p.waitForSelector("#hud");
  await p.waitForTimeout(1800);
  await shot("road");
  const measure = (duration) =>
    p.evaluate(async (duration) => {
      const frame = () => new Promise((r) => requestAnimationFrame(r)),
        a = [];
      const start = await frame();
      let prev = start;
      while (prev - start < duration) {
        let t = await frame();
        a.push(t - prev);
        prev = t;
      }
      a.sort((x, y) => x - y);
      return {
        frames: a.length,
        ms: prev - start,
        fps: (a.length * 1000) / (prev - start),
        median: a[a.length >> 1],
        p95: a[Math.floor(a.length * 0.95)],
        stats: document.querySelector("#perf").textContent,
        resolution: [
          document.querySelector("canvas").width,
          document.querySelector("canvas").height,
        ],
      };
    }, duration);
  console.log("MEASURE", await measure(6000));
  await key("Tab");
  await p.waitForSelector("h2");
  await click("map");
  await p.waitForSelector(".map");
  await key("m");
  await p.keyboard.down("w");
  await p.waitForTimeout(1520);
  await p.keyboard.up("w");
  await p.waitForTimeout(700);
  await shot("combat");
  assert.match(await p.locator("#boss").innerText(), /harbour watch/i);
  await p.keyboard.down("j");
  console.log("COMBAT", await measure(4300));
  await p.keyboard.up("j");
  await shot("after");
  assert.equal(await p.locator("#boss").isVisible(), false);
  await key("Escape");
  await click("controls");
  await click("bind:jump");
  await key("x");
  assert.equal(await p.locator('[data-id="bind:jump"]').textContent(), "X");
  await click("back");
  await click("title");
  await p.reload();
  await click("continue");
  await p.waitForSelector("#hud");
  console.log(
    "saved",
    await p.evaluate(() => localStorage.getItem("vesperwake.orra.v1")),
  );
  assert.deepEqual(errors, []);
  console.log("browser smoke passed");
} finally {
  await browser.close();
}
