import R from "@dimforge/rapier3d-compat";
import { Motor, Physics, dt } from "../physics/simulation.ts";
import { V, yawTo, turn, forward, PI } from "../utils/math.ts";
import { defend, Fighter } from "../combat/rules.ts";
import { think } from "../ai/brain.ts";
import { enemies, stops, casks, items } from "../levels/orra.ts";
import { ring, type Save } from "../quests/progress.ts";
import * as script from "../story/script.ts";
import type { Vector3 } from "three";
export type Prop = {
  body: R.RigidBody;
  kind: "cask" | "wood" | "ball";
  ttl: number;
};
export type Signal = {
  name: string;
  p?: Vector3;
  text?: string;
  lines?: script.Script;
};
export class Game {
  sim = new Physics();
  hero: Fighter;
  foes: Fighter[];
  props = new Set<Prop>();
  save: Save;
  emit: (s: Signal) => void;
  keys = new Set<string>();
  taps = new Set<string>();
  yaw = 0;
  pitch = 0.25;
  lock = false;
  flasks = 2;
  near = -1;
  lastStep = 0;
  buffer = 0;
  followup = "";
  time = 0;
  seen = new Set<string>();
  stopped = false;
  constructor(save: Save, emit: (s: Signal) => void) {
    this.save = save;
    this.emit = emit;
    this.flasks = save.pell ? 3 : 2;
    const sim = this.sim;
    this.hero = new Fighter(
      new Motor(sim, 0, stops[save.stage]),
      "iven",
      "Iven",
      110,
    );
    this.foes = enemies.map((e, i) => {
      const f = new Fighter(
        new Motor(sim, e.x, e.s, i < 2 ? 1 : i === 2 ? 1.28 : 1.44),
        e.type,
        e.name,
        e.hp,
      );
      f.yaw = PI;
      if (save.stage >= (i < 2 ? 1 : i + 1)) {
        f.hp = 0;
        f.motor.col.setEnabled(false);
        f.act("dead", 1);
        f.time = 20;
      }
      return f;
    });
    for (const [x, s] of casks)
      this.props.add({
        kind: "cask",
        body: sim.dynamic(
          V(x, 0.6, -s),
          R.ColliderDesc.cylinder(0.5, 0.39),
          16,
        ),
        ttl: Infinity,
      });
    sim.doors.forEach((b, i) => {
      if (save.stage >= i + 2) b.setTranslation(V(0, 7.8, -[32, 58][i]), true);
    });
    sim.world.step();
  }
  target(limit = 14) {
    let best: Fighter | undefined;
    for (const f of this.foes) {
      const d = f.p.distanceTo(this.hero.p);
      if (f.hp && d < limit && this.sim.visible(f.p, this.hero.p)) {
        best = f;
        limit = d;
      }
    }
    return best;
  }
  cue(name: string, p?: Vector3, text?: string) {
    this.emit({ name, p, text });
  }
  scene(lines: script.Script) {
    this.stopped = true;
    this.emit({ name: "scene", lines });
  }
  checkpoint(stage: number) {
    this.save.stage = stage;
    this.hero.hp = this.hero.max;
    this.flasks = this.save.pell ? 3 : 2;
    this.cue("save");
    this.cue("bell", this.hero.p, "Checkpoint  ·  Health and flasks restored");
  }
  interact() {
    const i = this.near,
      s = this.save,
      h = this.hero;
    if (i < 0 || !h.free) return;
    h.act("use", 0.59);
    if (i === 0) {
      s.pell = true;
      this.flasks = 3;
      this.scene(script.pell);
    }
    if (i === 1 || i === 2) {
      const msg = ring(s, i === 1);
      if (s.stage === 2) this.checkpoint(2);
      this.cue("bell", h.p, msg);
    }
    if (i >= 3 && i <= 5) {
      s.tokens.push(i);
      this.cue("chime", h.p, script.checks[i - 3]);
    }
    if (i === 6) {
      this.stopped = true;
      this.cue("choice");
    }
    this.cue("save");
  }
  hurt(a: Fighter, b: Fighter, damage: number) {
    const phase = b.phase;
    const result = defend(b, damage);
    if (b.boss && b.hp && b.phase !== phase)
      this.cue("bell", b.p, "The second toll  ·  Jump the shockwave");
    if (result === "miss") return;
    const away = b.p.clone().sub(a.p).setY(0).normalize();
    if (result === "parry") {
      if (a.hp) {
        a.act("stun", 1.34);
        a.motor.force.addScaledVector(away, -4);
      }
      this.cue("parry", b.p, "Perfect guard");
      return;
    }
    b.motor.force.addScaledVector(
      away,
      result === "block" ? 3 : b.boss ? 1.9 : 5.6,
    );
    this.cue(
      result === "block" ? "parry" : b === this.hero ? "pain" : "strike",
      b.p,
    );
    if (result === "kill") {
      if (b === this.hero) {
        this.cue("fall", b.p);
        return;
      }
      this.cue("fall", b.p);
      if (b.role === "watch" && !this.foes.slice(0, 2).some((x) => x.hp))
        this.checkpoint(1);
      if (b.role === "knocker") {
        this.checkpoint(3);
        this.scene(script.glove);
      }
      if (b.role === "maud") {
        this.checkpoint(4);
        this.scene(script.victory);
      }
    }
  }
  strike(a: Fighter) {
    if (a.hit || !["light", "heavy", "throw"].includes(a.state) || a.u < 0.46)
      return;
    a.hit = true;
    const hero = a === this.hero,
      heavy = a.state === "heavy",
      dir = forward(a.yaw);
    if (a.state === "throw") {
      const start = a.p.clone().add(V(0, 1.65)).addScaledVector(dir, 0.95);
      const b = this.sim.dynamic(start, R.ColliderDesc.ball(0.225), 4);
      const diff = this.hero.p.clone().add(V(0, 0.83)).sub(start),
        flight = Math.max(0.23, diff.length() / 14);
      b.setLinvel(diff.divideScalar(flight).add(V(0, 9.5 * flight)), true);
      b.setAngvel(V(9, 5, 3), true);
      this.props.add({ kind: "ball", body: b, ttl: 3 });
      this.cue("throw", a.p);
      return;
    }
    const shock = a.boss && heavy && a.phase === 2;
    this.cue(shock ? "crack" : "slash", a.p);
    const reach = hero
      ? heavy
        ? 2.85
        : 2.38
      : a.boss
        ? heavy
          ? 3.32
          : 2.93
        : 2.42;
    const inside = (p: Vector3) => {
      const v = p.clone().sub(a.p);
      return (
        v.length() < reach &&
        (shock
          ? v.y < 0.53
          : v.normalize().dot(dir) > (heavy ? -0.08 : 0.19)) &&
        this.sim.visible(a.p, p)
      );
    };
    for (const b of hero ? this.foes : [this.hero])
      if (b.hp && inside(b.p)) {
        this.hurt(
          a,
          b,
          hero
            ? heavy
              ? 37
              : a.combo === 2
                ? 26
                : 18
            : a.boss
              ? heavy
                ? 29
                : 19
              : 13,
        );
      }
    for (const obj of this.props)
      if (obj.kind === "cask") {
        const p = V().copy(obj.body.translation());
        if (!inside(p)) continue;
        this.remove(obj);
        this.cue("crack", p);
        for (let i = 0; i < 7; i++) {
          const off = V(Math.sin(i * 0.9), 0, Math.cos(i * 0.9));
          const b = this.sim.dynamic(
            p.clone().addScaledVector(off, 0.32),
            R.ColliderDesc.cuboid(0.076, 0.38, 0.048),
            0.66,
          );
          b.applyImpulse(
            off.multiplyScalar(1.8).add(V(0, 1.36)).addScaledVector(dir, 2.5),
            true,
          );
          b.setAngvel(V(i, 3, 6), true);
          this.props.add({ body: b, kind: "wood", ttl: 4 });
        }
      }
  }
  remove(obj: Prop) {
    this.sim.world.removeRigidBody(obj.body);
    this.props.delete(obj);
  }
  step() {
    if (this.stopped) return;
    this.time += dt;
    const h = this.hero,
      held = (k: string) => this.keys.has(k),
      tap = (k: string) => this.taps.has(k);
    h.tick(dt);
    if (!h.hp) {
      this.sim.step(this.save.stage);
      if (h.time >= 1.45) {
        this.stopped = true;
        this.cue("dead");
      }
      return;
    }
    const target = this.target();
    if (tap("lock")) this.lock = !this.lock;
    if (!target) this.lock = false;
    if (this.lock && target)
      this.yaw = turn(this.yaw, yawTo(h.p, target.p), dt * 6);
    else this.yaw += (+held("lookL") - +held("lookR")) * dt * 2.2;
    const dir = V(
      +held("right") - +held("left"),
      0,
      +held("back") - +held("forward"),
    )
      .normalize()
      .applyAxisAngle(V(0, 1), this.yaw);
    const moving = dir.lengthSq() > 0.1;
    this.near = items.findIndex(
      ({ x, s }, i) =>
        !(
          (i === 0 && this.save.pell) ||
          (i > 0 && i < 3 && this.save.stage >= 2) ||
          (i === 6 && this.save.stage < 4) ||
          this.save.tokens.includes(i)
        ) && h.p.distanceTo(V(x, 0, -s)) < 2.45,
    );
    if (tap("use")) this.interact();
    if (tap("heal") && this.flasks && h.hp < h.max && h.free) {
      this.flasks--;
      h.hp = Math.min(h.max, h.hp + 55);
      h.act("use", 0.56);
      this.cue("chime", h.p, "Flask  ·  Health restored");
    }
    this.buffer -= dt;
    for (const key of ["light", "heavy", "roll"])
      if (tap(key)) {
        this.buffer = 0.26;
        this.followup = key;
      }
    if (h.free) {
      if (h.state === "guard" && !held("guard")) h.act("idle", 0);
      if (held("guard") && h.state === "idle") h.act("guard", Infinity);
      const wanted =
        this.buffer > 0
          ? this.followup
          : held("heavy")
            ? "heavy"
            : held("light")
              ? "light"
              : "";
      if (wanted === "roll" && h.motor.grounded && h.spend(23)) {
        h.dash.copy(moving ? dir : forward(h.yaw));
        h.yaw = yawTo(V(), h.dash);
        h.act("roll", 0.54);
        this.cue("slash", h.p);
        this.buffer = 0;
      } else if (
        (wanted === "heavy" || wanted === "light") &&
        h.state === "idle" &&
        h.spend(wanted === "heavy" ? 26 : 12)
      ) {
        h.combo = h.chain > 0 ? (h.combo + 1) % 3 : 0;
        h.chain = 1.06;
        h.act(wanted, wanted === "light" ? 0.46 : 0.83);
        this.buffer = 0;
        if (target && target.p.distanceTo(h.p) < 4.2)
          h.yaw = yawTo(h.p, target.p);
      } else if (target && (this.lock || h.state === "guard"))
        h.yaw = turn(h.yaw, yawTo(h.p, target.p), 0.31);
      else if (moving) h.yaw = turn(h.yaw, yawTo(V(), dir), 0.31);
    }
    const fast =
      held("run") &&
      moving &&
      h.state === "idle" &&
      h.stamina > 1 &&
      h.spend(9 * dt);
    let motion = dir.multiplyScalar(
      h.state === "guard" ? 1.65 : fast ? 6.7 : 3.86,
    );
    if (h.state === "roll")
      motion = h.dash.clone().multiplyScalar(8 * Math.sin(h.u * PI));
    else if (!h.free)
      motion =
        (h.state === "light" || h.state === "heavy") && h.u < 0.5
          ? forward(h.yaw).multiplyScalar(2.05)
          : V();
    h.motor.move(motion, tap("jump") && h.free, h.state === "roll");
    if (h.motor.grounded && motion.length() > 2 && this.time > this.lastStep) {
      this.lastStep = this.time + (fast ? 0.26 : 0.36);
      this.cue("step", h.p);
    }
    this.strike(h);
    for (const f of this.foes) {
      f.tick(dt);
      if (!f.hp || this.stopped) continue;
      if (
        f.boss &&
        !this.seen.has(f.role) &&
        f.p.distanceTo(h.p) < 11.6 &&
        this.sim.visible(f.p, h.p)
      ) {
        this.seen.add(f.role);
        this.scene(f.role === "maud" ? script.maud : script.knocker);
        break;
      }
      const aim = think(f, h, this.sim, dt);
      if (f.time === 0 && !f.free) this.cue("warn", f.p);
      if (!f.free && f.u < 0.29 && f.state !== "stun")
        f.yaw = turn(f.yaw, yawTo(f.p, h.p), 0.14);
      f.motor.move(aim);
      this.strike(f);
    }
    this.sim.step(this.save.stage);
    h.motor.sync();
    for (const f of this.foes) f.motor.sync();
    for (const o of this.props) {
      o.ttl -= dt;
      if (o.kind === "ball") {
        const contact = this.sim.world.contactPair.bind(this.sim.world);
        let touch = false;
        contact(o.body.collider(0), h.motor.col, () => {
          touch = true;
        });
        if (touch) {
          this.hurt(this.foes[3], h, 16);
          o.ttl = 0;
        }
      }
      if (o.ttl <= 0) this.remove(o);
    }
    this.taps.clear();
  }
}
