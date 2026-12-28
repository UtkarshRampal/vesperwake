import type { Action } from "../animation/pose.ts";
import type { Motor } from "../physics/simulation.ts";
import { V, clamp } from "../utils/math.ts";
import type { Role } from "../characters/rig.ts";
export class Fighter {
  motor: Motor;
  role: Role;
  name: string;
  max: number;
  hp: number;
  yaw = 0;
  state: Action = "idle";
  time = 0;
  duration = 0;
  combo = 0;
  chain = 0;
  cool = 0;
  inv = 0;
  stamina = 100;
  recover = 0;
  alerted = false;
  pattern = 0;
  hit = false;
  dash = V();
  guardTime = 0;
  constructor(motor: Motor, role: Role, name: string, hp: number) {
    this.motor = motor;
    this.role = role;
    this.name = name;
    this.hp = this.max = hp;
  }
  get p() {
    return this.motor.p;
  }
  get phase() {
    return this.hp <= this.max / 2 ? 2 : 1;
  }
  get boss() {
    return this.role === "maud" || this.role === "knocker";
  }
  get u() {
    return clamp(this.time / this.duration || 0, 0, 1);
  }
  get free() {
    return this.state === "idle" || this.state === "guard";
  }
  act(a: Action, d: number) {
    this.state = a;
    this.duration = d;
    this.time = 0;
    this.hit = false;
  }
  spend(n: number) {
    if (this.stamina < n) return false;
    this.stamina -= n;
    this.recover = 0.55;
    return true;
  }
  tick(dt: number) {
    this.time += dt;
    this.cool -= dt;
    this.inv -= dt;
    this.recover -= dt;
    this.chain -= dt;
    if (this.recover <= 0 && this.free)
      this.stamina = Math.min(
        100,
        this.stamina + (this.state === "guard" ? 10 : 29) * dt,
      );
    if (
      this.state !== "dead" &&
      this.state !== "guard" &&
      this.time >= this.duration
    )
      this.act("idle", 0);
  }
}
export function defend(a: Fighter, damage: number) {
  if (a.hp <= 0 || a.inv > 0 || (a.state === "roll" && a.u < 0.79))
    return "miss";
  if (a.state === "guard") {
    if (a.time <= 0.2) {
      a.stamina = Math.min(100, a.stamina + 20);
      return "parry";
    }
    if (a.spend(damage * 1.14)) return "block";
  }
  a.hp = Math.max(0, a.hp - damage);
  if (!a.hp) {
    a.act("dead", 1.15);
    a.motor.col.setEnabled(false);
    return "kill";
  }
  if (!a.boss || (a.free && damage >= 31)) a.act("stun", a.boss ? 0.26 : 0.34);
  a.inv = a.role === "iven" ? 0.58 : 0.16;
  return "hit";
}
