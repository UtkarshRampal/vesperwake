import R from "@dimforge/rapier3d-compat";
import { V, approach } from "../utils/math.ts";
import { gates, sidePosts } from "../levels/orra.ts";
import type { Vector3 } from "three";
export const dt = 1 / 60;
export class Physics {
  world = new R.World(V(0, -19, 0));
  doors: R.RigidBody[] = [];
  constructor() {
    this.world.timestep = dt;
    this.block(0, -0.55, -42, 16, 1.1, 96);
    for (const side of [-1, 1]) {
      this.block(side * 7.93, 1, -42, 0.45, 4, 96);
      for (const s of sidePosts)
        this.block(side * 7.3, 1.7, -s, 1.2, 3.4, 1.25);
      for (const s of gates) this.block(side * 5.1, 3, -s, 5.9, 6, 2);
      this.block(0, 1, side < 0 ? 5.8 : -89.7, 16, 4, 0.5);
    }
    this.block(-2.7, 0.78, -2, 0.61, 1.56, 0.54);
    for (const [x, s] of [
      [-6, 21],
      [6, 25],
      [0, 86],
    ])
      this.block(x, 1, -s, 1.45, 2, 1.25);
    for (const s of gates) {
      const door = this.world.createRigidBody(
        R.RigidBodyDesc.kinematicPositionBased().setTranslation(0, 2.5, -s),
      );
      this.world.createCollider(R.ColliderDesc.cuboid(2.2, 2.5, 0.24), door);
      this.doors.push(door);
    }
    this.world.step();
  }
  block(x: number, y: number, z: number, w: number, h: number, d: number) {
    this.world.createCollider(
      R.ColliderDesc.cuboid(w / 2, h / 2, d / 2)
        .setTranslation(x, y, z)
        .setFriction(0.85),
    );
  }
  dynamic(p: Vector3, shape: R.ColliderDesc, mass: number) {
    const b = this.world.createRigidBody(
      R.RigidBodyDesc.dynamic()
        .setTranslation(p.x, p.y, p.z)
        .setCcdEnabled(true)
        .setLinearDamping(0.18)
        .setAngularDamping(0.45),
    );
    this.world.createCollider(
      shape.setMass(mass).setFriction(0.72).setRestitution(0.23),
      b,
    );
    return b;
  }
  step(stage: number) {
    this.doors.forEach((d, i) => {
      const p = d.translation();
      p.y = Math.min(p.y + dt * 3, stage >= i + 2 ? 7.8 : 2.5);
      d.setNextKinematicTranslation(p);
    });
    this.world.step();
  }
  wall = (c: R.Collider) =>
    !c.parent() || this.doors.some((d) => d.handle === c.parent()?.handle);
  visible(a: Vector3, b: Vector3) {
    const dir = b.clone().sub(a),
      len = dir.length();
    return (
      len < 0.001 ||
      !this.world.castRay(
        new R.Ray(a.clone().add(V(0, 1)), dir.normalize()),
        len,
        true,
        undefined,
        undefined,
        undefined,
        undefined,
        this.wall,
      )
    );
  }
  camera(a: Vector3, b: Vector3) {
    const dir = b.clone().sub(a),
      len = dir.length();
    if (len < 0.01) return b;
    const hit = this.world.castShape(
      a,
      { x: 0, y: 0, z: 0, w: 1 },
      dir.normalize(),
      new R.Ball(0.18),
      0,
      len,
      true,
      undefined,
      undefined,
      undefined,
      undefined,
      this.wall,
    );
    return hit
      ? a
          .clone()
          .addScaledVector(dir, Math.max(0.06, hit.time_of_impact - 0.08))
      : b;
  }
}
export class Motor {
  body: R.RigidBody;
  col: R.Collider;
  ctrl: R.KinematicCharacterController;
  p = V();
  v = V();
  force = V();
  grounded = false;
  land = 0;
  height: number;
  constructor(sim: Physics, x: number, s: number, scale = 1) {
    this.height = 0.9 * scale;
    this.body = sim.world.createRigidBody(
      R.RigidBodyDesc.kinematicPositionBased().setTranslation(
        x,
        this.height + 0.04,
        -s,
      ),
    );
    this.col = sim.world.createCollider(
      R.ColliderDesc.capsule(0.56 * scale, 0.34 * scale).setMass(75 * scale),
      this.body,
    );
    this.ctrl = sim.world.createCharacterController(0.015);
    this.ctrl.enableSnapToGround(0.22);
    this.ctrl.enableAutostep(0.24, 0.3, false);
    this.ctrl.setMaxSlopeClimbAngle(0.82);
    this.ctrl.setMinSlopeSlideAngle(0.96);
    this.ctrl.setApplyImpulsesToDynamicBodies(true);
    this.ctrl.setCharacterMass(75 * scale);
    this.sync();
  }
  sync() {
    this.p.copy(this.body.translation());
    this.p.y -= this.height;
  }
  move(dir: Vector3, jump = false, instant = false) {
    if (jump && this.grounded) {
      this.v.y = 7;
      this.grounded = false;
    }
    for (const a of ["x", "z"] as const)
      this.v[a] = instant
        ? dir[a]
        : approach(this.v[a], dir[a], dt * (this.grounded ? 17 : 5));
    this.v.y = Math.max(-32, this.v.y - 19 * dt);
    this.ctrl.computeColliderMovement(
      this.col,
      this.v.clone().add(this.force).multiplyScalar(dt),
    );
    this.force.multiplyScalar(0.87);
    const delta = this.ctrl.computedMovement();
    if (this.ctrl.computedGrounded()) {
      if (!this.grounded && this.v.y < -3) this.land = 0.22;
      this.v.y = -0.5;
    }
    this.grounded = this.ctrl.computedGrounded();
    this.land = Math.max(0, this.land - dt);
    this.body.setNextKinematicTranslation(
      V().copy(this.body.translation()).add(delta),
    );
  }
}
