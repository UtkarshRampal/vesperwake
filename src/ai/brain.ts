import { V, turn, yawTo, forward } from "../utils/math.ts";
import type { Physics } from "../physics/simulation.ts";
import type { Fighter } from "../combat/rules.ts";
export function choose(f: Fighter, distance: number) {
  const angry = f.phase === 2;
  if (f.role === "maud" && distance > 3.1 && f.pattern % 2 === 0)
    return "throw";
  if (distance > (f.boss ? 2.55 : 1.94)) return "pursue";
  return f.boss && (angry || f.pattern % 2 === 1) ? "heavy" : "light";
}
export function think(f: Fighter, hero: Fighter, world: Physics, dt: number) {
  const d = f.p.distanceTo(hero.p),
    toward = yawTo(f.p, hero.p);
  if (d < (f.boss ? 12 : 9) && world.visible(f.p, hero.p)) f.alerted = true;
  if (!f.alerted || !f.free || hero.hp <= 0) return V();
  f.yaw = turn(f.yaw, toward, dt * 8);
  if (f.cool > 0.36) return V();
  const a = choose(f, d);
  if (a !== "pursue" && f.cool <= 0 && world.visible(f.p, hero.p)) {
    f.act(
      a,
      (a === "heavy" ? 1.51 : a === "throw" ? 1.37 : 1.18) *
        (f.phase === 2 ? 0.84 : 1),
    );
    f.combo = f.pattern++ % 2;
    f.cool = f.duration + (f.boss ? 0.51 : 0.88);
    return V();
  }
  if (d < 1.64) return V();
  const dir = forward(toward);
  // Steer through the central gate if a side wall obstructs pursuit.
  if (!world.visible(f.p, hero.p)) {
    const gate = [-32, -58].find((z) => (f.p.z - z) * (hero.p.z - z) < 0);
    if (gate !== undefined)
      dir
        .copy(V(0, 0, gate + Math.sign(f.p.z - gate) * 1.7).sub(f.p))
        .setY(0)
        .normalize();
  }
  return dir.multiplyScalar(f.boss ? 2.2 + f.phase * 0.47 : 2.03);
}
