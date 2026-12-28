import assert from "node:assert/strict";
import test from "node:test";
import R from "@dimforge/rapier3d-compat";
import { Game } from "../src/core/game.ts";
import { fresh, read, ring, endings } from "../src/quests/progress.ts";
import { choose } from "../src/ai/brain.ts";
import { defend } from "../src/combat/rules.ts";
import { V } from "../src/utils/math.ts";
await R.init();
test("save validation, bell order and endings", () => {
  const s = fresh();
  assert.equal(read("null"), null);
  assert.equal(read("{"), null);
  assert.equal(read(JSON.stringify({ ...s, version: 2 })), null);
  assert.deepEqual(read(JSON.stringify(s)), s);
  ring(s, true);
  assert(!s.low);
  s.stage = 1;
  ring(s, false);
  assert.equal(s.stage, 1);
  ring(s, true);
  ring(s, false);
  assert.equal(s.stage, 2);
  assert.equal(endings(s).length, 2);
  s.tokens.push(3, 4, 5);
  assert.equal(endings(s).length, 3);
});
test("guard timing, dodge and boss phases", () => {
  const g = new Game(fresh(), () => {}),
    h = g.hero,
    m = g.foes[3];
  h.act("guard", Infinity);
  assert.equal(defend(h, 13), "parry");
  h.tick(0.3);
  assert.equal(defend(h, 13), "block");
  assert(h.stamina < 100);
  h.act("roll", 0.5);
  assert.equal(defend(h, 12), "miss");
  assert.equal(choose(m, 8), "throw");
  assert.equal(choose(m, 2), "light");
  m.hp = 100;
  assert.equal(choose(m, 2), "heavy");
  g.sim.world.free();
});
test("approach and defeat the first sentry with actual combat inputs", () => {
  const g = new Game(fresh(), () => {});
  g.keys.add("forward");
  for (let i = 0; i < 250; i++) {
    if (g.foes[0].p.distanceTo(g.hero.p) < 2.1) {
      g.keys.delete("forward");
      g.keys.add("light");
    }
    g.step();
  }
  assert(g.foes[0].alerted);
  assert.equal(g.foes[0].hp, 0);
  assert(g.hero.hp > 0);
  g.sim.world.free();
});
test("walk, solve and fight through both gates without state edits", () => {
  const log = [],
    g = new Game(fresh(), (e) => log.push(e.name));
  function go(x, s, until) {
    for (let i = 0; i < 4200; i++) {
      g.stopped = false;
      g.keys.clear();
      const h = g.hero,
        enemy = g.target(7);
      if (until()) {
        return;
      }
      const v = (enemy?.p || V(x, 0, -s)).clone().sub(h.p);
      if (h.hp < 56 && g.flasks) g.taps.add("heal");
      if (enemy && v.length() < 2.45) {
        if (h.stamina > 26) g.keys.add("heavy");
        else if (enemy.u > 0.34 && enemy.u < 0.56 && !enemy.free)
          g.keys.add("guard");
      } else {
        if (Math.abs(v.x) > 0.25) g.keys.add(v.x > 0 ? "right" : "left");
        if (Math.abs(v.z) > 0.25) g.keys.add(v.z > 0 ? "back" : "forward");
      }
      g.step();
      assert(h.hp > 0, "died at " + h.p.toArray());
    }
    assert.fail(
      "stalled at " +
        g.hero.p.toArray() +
        " going to " +
        [x, s] +
        " foes " +
        g.foes.map((f) => f.hp),
    );
  }
  go(0, 24, () => g.save.stage === 1);
  for (const [x, s, i] of [
    [-6, 21, 1],
    [6, 25, 2],
    [0, 86, 6],
  ]) {
    go(x, s, () => g.near === i && g.hero.free);
    g.keys.clear();
    g.taps.add("use");
    g.step();
  }
  assert.equal(g.save.stage, 4);
  assert(log.includes("choice"));
  assert.equal(log.filter((s) => s === "scene").length, 4);
  g.sim.world.free();
});

test("the second toll passes under an airborne capsule and hits on landing", () => {
  const g = new Game({ ...fresh(), stage: 3 }, () => {});
  const maud = g.foes[3];
  maud.hp = 75;
  maud.yaw = 0;
  g.hero.p.copy(maud.p).add(V(0, 1, 1.5));
  function swing() {
    maud.act("heavy", 1);
    maud.time = 0.47;
    g.strike(maud);
  }
  swing();
  assert.equal(g.hero.hp, 110);
  g.hero.p.y -= 1;
  swing();
  assert.equal(g.hero.hp, 81);
  g.sim.world.free();
});
test("breaking a cask instantiates moving debris then recycles it", () => {
  const g = new Game(fresh(), () => {});
  const cask = Array.from(g.props)[0];
  const p = cask.body.translation();
  g.hero.p.set(p.x, 0, p.z + 1);
  g.hero.act("heavy", 1);
  g.hero.time = 0.47;
  g.strike(g.hero);
  const pieces = Array.from(g.props).filter((o) => o.kind === "wood");
  assert.equal(pieces.length, 7);
  assert(pieces.every((o) => o.body.linvel().y > 0));
  for (let i = 0; i < 260; i++) g.step();
  assert.equal(g.props.size, 5);
  g.sim.world.free();
});
