import * as T from "three";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { seeded } from "../utils/math.ts";
export function highEffects(
  renderer: T.WebGLRenderer,
  scene: T.Scene,
  camera: T.Camera,
) {
  const composer = new EffectComposer(renderer);
  composer.renderTarget1.samples = 2;
  composer.renderTarget2.samples = 2;
  composer.addPass(new RenderPass(scene, camera));
  composer.addPass(
    new UnrealBloomPass(new T.Vector2(512, 256), 0.27, 0.63, 0.88),
  );
  composer.addPass(new OutputPass());
  return composer;
}
export function embroidery() {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 768;
  const ctx = c.getContext("2d")!,
    r = seeded(81);
  ctx.fillStyle = "#760d16";
  ctx.fillRect(0, 0, 512, 768);
  for (let i = 0; i < 27000; i++) {
    ctx.fillStyle = i % 2 ? "#31030546" : "#e49b7930";
    ctx.fillRect(r() * 512, r() * 768, r() * 2, r() * 5);
  }
  ctx.strokeStyle = "#b77f40";
  ctx.lineWidth = 3;
  for (const x of [13, 33, 479, 499]) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 728);
    ctx.stroke();
  }
  ctx.lineWidth = 2;
  for (const x of [23, 489])
    for (let y = 0; y < 720; y += 24) {
      ctx.beginPath();
      ctx.moveTo(x - 10, y);
      ctx.lineTo(x + 10, y + 24);
      ctx.moveTo(x + 10, y);
      ctx.lineTo(x - 10, y + 24);
      ctx.stroke();
    }
  ctx.translate(256, 238);
  ctx.strokeStyle = "#e6b15f";
  ctx.lineWidth = 6;
  for (const radius of [89, 101]) {
    ctx.beginPath();
    ctx.arc(0, 0, radius, -1.01, 4.15);
    ctx.stroke();
  }
  ctx.stroke(
    new Path2D("M0 -138 L72 0 L0 138 L-72 0Z M-120 0H120 M0 -166V180"),
  );
  ctx.fillStyle = "#48070c";
  const bell = new Path2D(
    "M0 -52 C-44 -51 -22 4 -51 27 Q0 14 51 27 C22 4 44 -51 0 -52Z",
  );
  ctx.fill(bell);
  ctx.stroke(bell);
  const map = new T.CanvasTexture(c);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}
