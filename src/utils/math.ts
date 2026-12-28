import * as T from "three";
export const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
export const clamp = T.MathUtils.clamp,
  mix = T.MathUtils.lerp,
  PI = Math.PI;
export const yawTo = (a: T.Vector3, b: T.Vector3) =>
  Math.atan2(a.x - b.x, a.z - b.z);
export const forward = (yaw: number) => V(-Math.sin(yaw), 0, -Math.cos(yaw));
export function seeded(seed: number) {
  return () =>
    (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
}
export function approach(a: number, b: number, k: number) {
  return mix(a, b, 1 - Math.exp(-k));
}
export function turn(a: number, b: number, k: number) {
  return a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * Math.min(1, k);
}
