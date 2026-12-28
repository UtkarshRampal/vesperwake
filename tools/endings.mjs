import { chromium } from "playwright";
import assert from "node:assert/strict";
import { fresh, key } from "../src/quests/progress.ts";
import { endingText } from "../src/story/script.ts";
const url = process.argv[2] || "http://localhost:4173/";
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--force-high-performance-gpu"],
});
try {
  const p = await browser.newPage({ viewport: { width: 1440, height: 810 } });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("response", (r) => {
    if (r.status() >= 400) errors.push(r.url());
  });
  const click = (id) =>
    p
      .locator('[data-id="' + id + '"]')
      .first()
      .click();
  await p.goto(url, { waitUntil: "networkidle" });
  const fixture = async (stage) => {
    await p.evaluate(
      ([key, save]) => localStorage.setItem(key, JSON.stringify(save)),
      [key, { ...fresh(), stage, tokens: [3, 4, 5] }],
    );
    await p.reload();
    await click("continue");
    await p.waitForSelector("#hud");
  };
  await fixture(4);
  for (let i = 0; i < 3; i++) {
    await p.keyboard.down("w");
    await p.waitForFunction(() =>
      document.querySelector("#prompt")?.textContent.includes("bell rope"),
    );
    await p.keyboard.up("w");
    await p.keyboard.press("e");
    await click("end" + i);
    assert.equal(await p.locator("h2").textContent(), endingText[i][0]);
    console.log("Ending", endingText[i][0]);
    await click("continue");
    await p.waitForSelector("#hud");
  }
  await fixture(3);
  await p.keyboard.down("w");
  await p.waitForSelector(".scene");
  await p.keyboard.up("w");
  await p.waitForTimeout(1800);
  await p.screenshot({ path: ".work/maud.jpg", quality: 94 });
  for (let i = 0; i < 3; i++) await p.keyboard.press("Space");
  await p.waitForSelector("#boss");
  await p.waitForTimeout(1900);
  await p.screenshot({ path: ".work/duel.jpg", quality: 94 });
  await p.getByText("Lost at sea").waitFor({ timeout: 45000 });
  await click("continue");
  await p.waitForSelector("#hud");
  await p.waitForFunction(() =>
    document.querySelector("#objective").textContent.includes("Maud"),
  );
  console.log("death and restart verified");
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
