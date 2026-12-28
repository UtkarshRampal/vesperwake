import test from "node:test";
import assert from "node:assert/strict";
import R from "@dimforge/rapier3d-compat";
import { Physics, Motor } from "../src/physics/simulation.ts";
import { V } from "../src/utils/math.ts";
await R.init();
test("ground, ballistic jump, stop at closed gate, raise and cross", () => {
  const sim = new Physics(),
    m = new Motor(sim, 0, 29);
  function run(n, dir = V(), jump = false, stage = 0) {
    for (let i = 0; i < n; i++) {
      m.move(dir, jump && i === 0);
      sim.step(stage);
      m.sync();
    }
  }
  run(20);
  assert(m.grounded);
  run(17, V(), true);
  assert(m.p.y > 1);
  run(90, V(0, 0, -6));
  assert(m.grounded && m.p.z > -32 && m.p.z < -31);
  assert(!sim.visible(m.p, V(0, 0, -39)));
  assert(sim.camera(V(0, 1, -30), V(0, 1, -35)).z > -32);
  run(150, V(0, 0, -5), false, 2);
  assert(m.p.z < -36);
  sim.world.free();
});
