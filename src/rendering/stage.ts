import * as T from "three";
import { V, PI, forward, approach } from "../utils/math.ts";
import { View, type Materials } from "./view.ts";
import { Effects } from "./effects.ts";
import { plumes } from "./fire.ts";
import { coast, lathe } from "../world/coast.ts";
import { rig, type Rig } from "../characters/rig.ts";
import { Pose } from "../animation/pose.ts";
import { items } from "../levels/orra.ts";
import type { Game, Prop, Signal } from "../core/game.ts";
export class Stage {
  flames: (t: number) => number;
  view: View;
  fx: Effects;
  doors: T.Group[];
  cast: Rig[];
  poses: Pose[];
  mats: Materials;
  props = new Map<Prop, T.Object3D>();
  tokens: T.Group[] = [];
  protos: Record<string, T.Object3D>;
  shake = 0;
  look = V();
  init = true;
  lastSpeaker = "";
  cut = 0;
  flashes: T.Sprite[] = [];
  pulse = new T.Mesh(
    new T.RingGeometry(0.969, 1, 80),
    new T.MeshBasicMaterial({
      color: 0xff9550,
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
    }),
  );
  constructor(m: Materials) {
    this.mats = m;
    const v = (this.view = new View(m)),
      scene = v.scene,
      fx = (this.fx = new Effects(scene));
    this.doors = coast(v, m, fx);
    this.flames = plumes(scene, fx.fire);
    this.pulse.rotation.x = -PI / 2;
    scene.add(this.pulse);
    this.cast = (
      ["iven", "watch", "watch", "knocker", "maud", "pell"] as const
    ).map((role) => rig(m, role));
    this.poses = this.cast.map(() => new Pose());
    const shadow = new T.MeshBasicMaterial({
      color: 0x020408,
      transparent: true,
      opacity: 0.98,
      map: fx.tex,
      depthWrite: false,
    });
    this.cast.forEach((r, i) => {
      r.root.scale.setScalar(i === 3 ? 1.28 : i === 4 ? 1.44 : 1);
      const blob = new T.Mesh(new T.PlaneGeometry(2.3, 1.56), shadow);
      blob.rotation.x = -PI / 2;
      blob.position.y = 0.039;
      r.root.add(blob);
      scene.add(r.root);
      this.flashes.push(fx.glow(V(), 1.7));
    });
    this.cast[5].root.position.set(-2.7, 0.02, -2);
    this.cast[5].root.rotation.y = -2.27;
    for (const { x, s } of items.slice(3, 6)) {
      const g = new T.Group(),
        coin = new T.Mesh(
          new T.CylinderGeometry(0.207, 0.207, 0.045, 24),
          m.gold,
        );
      coin.rotation.x = PI / 2;
      const sigil = new T.Mesh(
        new T.TorusGeometry(0.135, 0.012, 5, 24),
        m.light,
      );
      sigil.position.z = 0.027;
      const glow = fx.glow(V(), 1.55, 0xffce65);
      g.add(coin, sigil, glow);
      g.position.set(x, 0.87, -s);
      this.tokens.push(g);
      scene.add(g);
    }
    const cask = new T.Group();
    cask.add(
      new T.Mesh(
        lathe(
          [
            [0, -0.5],
            [0.34, -0.5],
            [0.4, 0],
            [0.34, 0.5],
            [0, 0.5],
          ],
          14,
        ),
        m.iron,
      ),
    );
    for (const y of [-0.42, -0.22, 0.22, 0.42]) {
      const tie = new T.Mesh(
        new T.TorusGeometry(0.4 - Math.abs(y) * 0.11, 0.024, 6, 14),
        m.gold,
      );
      tie.rotation.x = PI / 2;
      tie.position.y = y;
      cask.add(tie);
    }
    this.protos = {
      cask,
      wood: new T.Mesh(new T.BoxGeometry(0.15, 0.76, 0.096), m.iron),
      ball: new T.Mesh(new T.IcosahedronGeometry(0.23, 2), m.gold),
    };
  }
  signal(e: Signal) {
    if (
      ["strike", "parry", "pain", "crack", "bell", "chime"].includes(e.name) &&
      e.p
    ) {
      this.fx.burst(e.p.clone().add(V(0, 1)), 38, 5);
      this.shake = e.name === "pain" ? 0.16 : 0.067;
    }
  }
  update(g: Game, dt: number, t: number, speaker = "") {
    const { view: v, fx } = this,
      p = g.hero.p;
    this.tokens.forEach((o, i) => {
      o.visible = !g.save.tokens.includes(i + 3);
      o.rotation.y = t * 2;
      o.position.y = 0.86 + 0.1 * Math.sin(3 * t + i);
    });
    this.doors.forEach(
      (o, i) => (o.position.y = g.sim.doors[i].translation().y),
    );
    for (const [obj, model] of this.props)
      if (!g.props.has(obj)) {
        v.scene.remove(model);
        this.props.delete(obj);
      }
    for (const obj of g.props) {
      if (!this.props.has(obj)) {
        const model = this.protos[obj.kind].clone();
        model.castShadow = true;
        v.scene.add(model);
        this.props.set(obj, model);
      }
      const model = this.props.get(obj)!;
      model.position.copy(obj.body.translation());
      model.quaternion.copy(obj.body.rotation());
    }
    const fighters = [g.hero, ...g.foes];
    this.pulse.visible = false;
    fighters.forEach((a, i) => {
      if (a.boss && a.phase === 2 && a.state === "heavy" && a.u < 0.62) {
        this.pulse.visible = true;
        this.pulse.position.copy(a.p).add(V(0, 0.09));
        this.pulse.scale.setScalar(3.32 * Math.min(1, a.u / 0.46));
        this.pulse.material.opacity =
          a.u < 0.46 ? 0.76 : Math.max(0, (0.62 - a.u) * 6);
      }
      const o = this.cast[i],
        flash = this.flashes[i];
      flash.visible =
        a.role !== "iven" &&
        !a.hit &&
        a.u > 0.12 &&
        ["light", "heavy", "throw"].includes(a.state);
      flash.position
        .copy(a.p)
        .add(V(0, 1.37 * o.root.scale.y))
        .addScaledVector(forward(a.yaw), 0.52);
      const d = p.distanceTo(a.p);
      o.root.visible = d < 49 && (a.hp > 0 || a.time < 6);
      if (!o.root.visible) return;
      o.root.position.copy(a.p);
      o.root.rotation.y = a.yaw;
      if (!a.hp) o.root.position.y -= Math.max(0, a.time - 3) * 0.51;
      const mot = a.motor;
      if (d < 24 || this.init || Math.floor(t * 60) % 5 === 0)
        this.poses[i].update(
          o,
          t,
          dt,
          Math.hypot(mot.v.x, mot.v.z),
          a.state,
          a.u,
          a.combo,
          mot.v.y,
          mot.grounded,
          mot.land,
        );
    });
    this.poses[5].update(this.cast[5], t, dt, 0, "idle", 0, 0, 0, true, 0);
    fx.update(t, dt, p, v.quality);
    this.flames(t);
    const cam = v.camera;
    let focus = p.clone().add(V(0, 1.34)),
      eye: T.Vector3;
    const ahead = forward(g.yaw);
    if (speaker) {
      if (speaker !== this.lastSpeaker) this.cut = 0;
      this.cut += dt;
      const who =
        speaker === "Maud"
          ? 4
          : speaker === "Pell"
            ? 5
            : speaker === "The Knocker"
              ? 3
              : 0;
      const o = this.cast[who].root;
      const yaw = o.rotation.y + 0.54 + 0.15 * Math.sin(this.cut * 0.44);
      focus = o.position.clone().add(V(0, 1.44 * o.scale.y));
      eye = focus
        .clone()
        .addScaledVector(
          forward(yaw),
          o.scale.y * (1.75 - 0.31 * Math.min(1, this.cut / 5)),
        );
      eye.y += who === 4 ? -0.46 : 0.045;
      focus.addScaledVector(forward(yaw + PI / 2), 0.23);
    } else {
      const shoulder = V(Math.cos(g.yaw), 0, -Math.sin(g.yaw)).multiplyScalar(
        0.48,
      );
      const combat = g.target(5);
      const a = combat ? 0.39 : g.pitch;
      const length = combat ? 5.1 : 4.15;
      eye = focus
        .clone()
        .addScaledVector(ahead, -Math.cos(a) * length)
        .add(shoulder);
      eye.y += Math.sin(a) * length;
      focus.addScaledVector(ahead, 1.8).addScaledVector(shoulder, 0.72);
      if (combat) focus.y -= 0.26;
    }
    const anchor = speaker ? focus : p.clone().add(V(0, 1.4));
    const blend =
      this.init || (!!speaker && this.lastSpeaker !== speaker)
        ? 1
        : 1 - Math.exp(-dt * (this.lastSpeaker && !speaker ? 5 : 13));
    const goal = cam.position.clone().lerp(eye, blend);
    cam.position.copy(speaker === "Pell" ? goal : g.sim.camera(anchor, goal));
    this.look.lerp(focus, blend);
    cam.lookAt(this.look);
    cam.position.y += this.shake * (Math.random() - 0.5);
    this.shake = approach(this.shake, 0, dt * 12);
    this.init = false;
    this.lastSpeaker = speaker;
    v.render(p);
  }
}
