import { clamp, mix, PI, approach } from "../utils/math.ts";
import type { Rig } from "../characters/rig.ts";
export type Action =
  | "idle"
  | "light"
  | "heavy"
  | "roll"
  | "guard"
  | "stun"
  | "dead"
  | "use"
  | "throw";
export class Pose {
  phase = 0;
  speed = 0;
  cloak = 0;
  update(
    r: Rig,
    t: number,
    dt: number,
    speed: number,
    action: Action,
    u: number,
    combo: number,
    vy: number,
    ground: boolean,
    land: number,
  ) {
    this.speed = approach(this.speed, speed, dt * 10);
    const run = clamp(this.speed / 6, 0, 1),
      walk = clamp(this.speed / 2, 0, 1);
    this.phase += dt * (5 + run * 7);
    const swing = Math.sin(this.phase),
      lift = Math.cos(this.phase),
      breath = Math.sin(3 * t) * 0.012;
    const dead = action === "dead" ? clamp(u, 0, 1) : 0,
      roll = action === "roll" ? u : 0,
      stun = action === "stun" ? Math.sin(u * PI) : 0;
    const heavy = action === "heavy",
      hit = action === "light" || heavy,
      guard = action === "guard";
    const wind = hit ? clamp(u / 0.33, 0, 1) : 0,
      cut = hit ? clamp((u - 0.33) / 0.22, 0, 1) : 0;
    const attack = wind * (1 - clamp((u - 0.62) / 0.38, 0, 1));
    const side = combo % 2 ? -1 : 1,
      duck = Math.sin(roll * PI),
      air = ground ? 0 : 1;
    const ease = 1 - Math.exp(-dt * 22);
    const rot = (b: Rig["hip"], x: number, y = 0, z = 0) =>
      b.rotation.set(
        mix(b.rotation.x, x, ease),
        mix(b.rotation.y, y, ease),
        mix(b.rotation.z, z, ease),
        "YXZ",
      );
    r.hip.position.y =
      0.94 +
      breath -
      Math.abs(lift) * 0.057 * walk -
      (0.16 * land) / 0.22 -
      0.78 * dead -
      0.4 * duck -
      0.09 * attack;
    r.hip.rotation.x = -roll * 2 * PI + dead * 1.57;
    rot(
      r.back,
      -0.22 * run - 0.15 * attack + 0.45 * stun - 0.3 * duck,
      0.14 * swing * walk + side * attack * (-0.9 + cut * 1.85),
      stun * 0.22,
    );
    rot(
      r.head,
      0.16 * run - 0.25 * stun - 0.23 * dead,
      -r.back.rotation.y * 0.52,
    );
    for (let i = 0; i < 2; i++) {
      const s = i ? 1 : -1,
        { thigh, knee, foot } = r.legs[i],
        { arm, elbow, hand } = r.arms[i];
      const bend = walk * Math.max(0, lift * s) * (0.68 + 0.8 * run);
      rot(
        thigh,
        0.1 +
          s * swing * walk * (0.44 + 0.34 * run) +
          bend * 0.48 +
          air * (i ? 0.79 : 0.22) +
          duck * 1.06 +
          land +
          attack * 0.29,
        0,
        s * 0.082,
      );
      rot(
        knee,
        -0.18 -
          bend -
          air * (i ? 0.7 : 1.13) -
          duck * 1.25 -
          land * 1.65 -
          0.35 * attack,
      );
      rot(foot, 0.08 + bend * 0.45 - 0.21 * s * swing * walk);
      let a = -0.12 - s * swing * walk * 0.56,
        b = 0.34 + run * 0.59,
        z = 0.12 * s,
        y = 0;
      if (!i && guard) {
        a = 0.91;
        b = 1.55;
        z = -0.34;
        y = -0.87;
      }
      if (i) {
        a = -0.09 - swing * walk * 0.2;
        b = 0.31 + run * 0.32;
        z = 0.2;
        if (guard) {
          a = 0.86;
          b = 0.42;
          z = 0.4;
          y = 0.62;
        }
        if (hit) {
          a = mix(a, heavy ? 2.7 - cut * 1.92 : 1.16 - 0.25 * cut, attack);
          b = mix(b, 0.38, attack);
          z += attack * 0.36;
          y = side * (-1.29 + 2.48 * cut) * attack;
        }
        if (action === "throw" || action === "use")
          a += Math.sin(PI * u) * 2.38;
      }
      rot(arm, a + duck * 0.8 - stun * 0.71, y, z + stun * s * 0.51);
      rot(elbow, b + duck * 0.84);
      rot(hand, 0);
    }
    rot(
      r.blade,
      guard ? 1.08 : mix(-2.57, -0.15, attack),
      0,
      guard ? 0.56 : -0.25,
    );
    r.metal.emissive.setHex(
      stun > 0.2
        ? 0x9e2608
        : hit && u < 0.38 && r.role !== "iven"
          ? 0x922008
          : 0,
    );
    this.cloak = approach(this.cloak, run + duck + air * 0.37, dt * 6);
    const pos = r.cape.geometry.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const k = Math.floor(i / 17) / 18,
        f = (i % 17) / 8 - 1,
        edge = k * k;
      const length = r.role === "watch" ? 0.69 : 1.23;
      pos.setXYZ(
        i,
        f * (0.205 + 0.215 * k) +
          edge * (0.17 * Math.sin(3 * t + 3 * f - k * 4) - 0.14),
        0.441 -
          k * length * (1 - 0.33 * this.cloak) +
          edge * (0.077 * Math.sin(i * 34.8) + 0.051 * Math.sin(6 * t + f * 4)),
        0.211 +
          k * (0.2 + this.cloak * 0.94) +
          0.034 * Math.cos(f * 16 + 3 * k + t * 3) +
          0.085 * edge * Math.cos(4 * t + f * 5),
      );
    }
    pos.needsUpdate = true;
    r.cape.geometry.computeVertexNormals();
  }
}
