import * as T from "three";
import test from "node:test";
import assert from "node:assert/strict";
import { rig } from "../src/characters/rig.ts";
import { Pose } from "../src/animation/pose.ts";
test("weighted skeleton poses stay finite and blade moves with wrist", () => {
  const mat = new T.MeshStandardMaterial();
  const r = rig({ red: mat, gold: mat, iron: mat, steel: mat }, "watch"),
    p = new Pose();
  assert(r.mesh.isSkinnedMesh);
  const weights = r.mesh.geometry.attributes.skinWeight;
  assert(weights.count > 2000);
  for (let i = 0; i < weights.count; i++)
    assert(Math.abs(weights.getX(i) + weights.getY(i) - 1) < 0.001);
  const pt = new T.Vector3(0, 1, 0),
    a = r.blade.localToWorld(pt.clone());
  for (const mode of [
    "idle",
    "light",
    "heavy",
    "roll",
    "stun",
    "dead",
    "use",
    "throw",
    "guard",
  ]) {
    for (let i = 0; i < 24; i++)
      p.update(r, i / 30, 1 / 30, 3, mode, i / 24, 0, 0, true, 0);
    r.root.updateMatrixWorld(true);
    assert(r.bones.every((b) => b.matrixWorld.elements.every(Number.isFinite)));
  }
  assert(r.blade.localToWorld(pt.clone()).distanceTo(a) > 0.4);
});
