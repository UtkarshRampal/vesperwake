import * as T from "three";
import { V, PI, seeded } from "../utils/math.ts";
import { gates, items, sidePosts } from "../levels/orra.ts";
import type { Materials, View } from "../rendering/view.ts";
import { Effects } from "../rendering/effects.ts";
export function lathe(pts: number[][], n = 24) {
  return new T.LatheGeometry(
    pts.map(([r, y]) => new T.Vector2(r, y)),
    n,
  );
}
export function coast(view: View, m: Materials, fx: Effects) {
  const { scene } = view,
    rnd = seeded(37);
  const cube = new T.BoxGeometry(),
    spire = new T.ConeGeometry(0.5, 1, 8),
    stick = new T.CylinderGeometry(0.5, 0.5, 1, 12),
    twig = new T.PlaneGeometry();
  const batches = new Map<
    string,
    { g: T.BufferGeometry; m: T.Material; matrices: T.Matrix4[] }
  >();
  const put = (
    g: T.BufferGeometry,
    mat: T.Material,
    x: number,
    y: number,
    z: number,
    w = 1,
    h = w,
    d = w,
    rz = 0,
    ry = 0,
    rx = 0,
  ) => {
    const key = g.uuid + mat.uuid;
    if (!batches.has(key)) batches.set(key, { g, m: mat, matrices: [] });
    batches
      .get(key)!
      .matrices.push(
        new T.Matrix4().compose(
          V(x, y, z),
          new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz, "YXZ")),
          V(w, h, d),
        ),
      );
  };
  const block = (
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    mat: T.Material = m.stone,
    rot = 0,
  ) => put(cube, mat, x, y, z, w, h, d, rot);
  const road = new T.PlaneGeometry(16, 96, 96, 576);
  const uv = road.attributes.uv;
  for (let i = 0; i < uv.count; i++)
    uv.setXY(i, uv.getX(i) * 4, uv.getY(i) * 24);
  road.rotateX(-PI / 2);
  const path = new T.Mesh(road, m.road);
  path.position.z = -42;
  path.receiveShadow = true;
  scene.add(path);
  for (let z = -88; z < 6; z += 4) block(0, -2.12, z, 15.8, 4, 4);
  const rubble = new T.IcosahedronGeometry(0.5, 3);
  const pos = rubble.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const p = V().fromBufferAttribute(pos, i);
    p.multiplyScalar(
      1 + 0.13 * Math.sin(17 * p.z + 5 * p.x) * Math.cos(14 * p.y),
    );
    pos.setXYZ(i, p.x, p.y, p.z);
  }
  rubble.computeVertexNormals();
  const slate = new T.MeshStandardMaterial({
    color: 0x273038,
    roughness: 0.65,
    metalness: 0.35,
    normalMap: m.stone.normalMap,
  });
  function tower(x: number, z: number, size: number, base: number) {
    for (let j = 0; j < 4; j++) {
      put(stick, m.stone, x, base + (j + 0.5) * size, z, size, size, size);
      put(
        stick,
        m.stone,
        x,
        base + j * size,
        z,
        size * 1.13,
        size * 0.13,
        size * 1.13,
      );
    }
    for (let j = 0; j < 8; j++) {
      const a = (j * PI) / 4;
      put(
        cube,
        m.stone,
        x + Math.cos(a) * size * 0.47,
        base + size * 3.4,
        z + Math.sin(a) * size * 0.47,
        size * 0.19,
        size * 1.7,
        size * 0.19,
        0,
        -a,
      );
      put(
        spire,
        slate,
        x + Math.cos(a) * size * 0.47,
        base + size * 4.6,
        z + Math.sin(a) * size * 0.47,
        size * 0.28,
        size * 0.8,
        size * 0.28,
      );
    }
    put(
      spire,
      slate,
      x,
      base + size * 5,
      z,
      size * 1.24,
      size * 2.55,
      size * 1.24,
    );
    put(
      stick,
      m.gold,
      x,
      base + size * 6.25,
      z,
      size * 0.03,
      size * 0.51,
      size * 0.03,
    );
  }
  function arch(x: number, z: number, r: number, y: number, thick: number) {
    for (let j = 0; j < 21; j++) {
      const a = (PI * (j + 0.5)) / 21;
      block(
        x + Math.cos(a) * r,
        y + Math.sin(a) * r,
        z,
        thick,
        r * 0.164,
        thick * 1.35,
        m.stone,
        a,
      );
    }
  }
  const bellGeo = lathe([
    [0.02, 0],
    [0.57, 0],
    [0.59, 0.065],
    [0.48, 0.18],
    [0.36, 0.72],
    [0.35, 0.94],
    [0.28, 1.03],
    [0.07, 1.07],
    [0.07, 1.2],
  ]);
  const ring = new T.TorusGeometry(0.5, 0.028, 7, 32);
  function bell(x: number, y: number, z: number, a: number) {
    put(bellGeo, m.gold, x, y, z, a);
    put(
      ring,
      m.gold,
      x,
      y + 0.1 * a,
      z,
      1.1 * a,
      1.1 * a,
      1.1 * a,
      0,
      0,
      PI / 2,
    );
    put(stick, m.iron, x, y, z, 0.11 * a, 0.48 * a, 0.11 * a);
    put(stick, m.gold, x, y - 0.21 * a, z, 0.19 * a, 0.14 * a, 0.19 * a);
  }

  const bowl = lathe(
    [
      [0.03, 0],
      [0.14, 0.09],
      [0.29, 0.22],
      [0.3, 0.29],
      [0.23, 0.29],
      [0.01, 0.16],
    ],
    12,
  );
  function brazier(x: number, z: number) {
    put(stick, m.iron, x, 0.63, z, 0.115, 1.26, 0.115);
    for (const y of [0.22, 0.92, 1.14])
      put(stick, m.gold, x, y, z, 0.19, 0.055, 0.19);
    put(bowl, m.iron, x, 1.15, z);

    fx.glow(V(x, 1.63, z), 1.7, 0xff7213, true);
  }
  for (const side of [-1, 1]) {
    for (const s of sidePosts) {
      const x = side * 7.35;
      const height = rnd() > 0.51 ? 2.3 + rnd() * 2.5 : 1.3;
      block(x, height / 2, -s, 1, height, 1);
      for (const [h, w] of [
        [0.25, 1.38],
        [0.53, 1.2],
        [height - 0.13, 1.19],
        [height + 0.1, 1.35],
      ])
        block(x, h, -s, w, 0.21, w);
      if (height > 3) put(spire, m.stone, x, height + 0.95, -s, 1, 1.8, 1);
      if (s === 5 || s === 29 || s === 46 || s === 71 || s === 81)
        brazier(side * 6.28, -s);
    }
    for (let i = 0; i < 64; i++) {
      const h = 0.38 + rnd() * 0.55;
      if (rnd() > 0.15) block(7.72 * side, h / 2, 5 - i * 1.5, 0.55, h, 1.49);
      const r = rnd() * 0.7 + 0.15;
      put(
        rubble,
        m.rock,
        side * (6.9 + rnd()),
        0.06,
        5 - i * 1.5,
        r,
        r * 0.72,
        r * 1.3,
        rnd(),
        rnd(),
      );
    }
    for (let i = 0; i < 85; i++) {
      const z = 32 - rnd() * 176,
        x = (30 + rnd() * 64) * side,
        a = 4 + rnd() * 17,
        h = rnd() ** 2 * 19 + 4;
      put(
        rubble,
        m.rock,
        x,
        h * 0.12 - 5,
        z,
        a * 1.6,
        h * 1.6,
        a * 1.7,
        rnd() * 0.48 - 0.24,
        rnd() * 5,
      );
      if (i % 11 === 0) tower(x, z, 1.5 + rnd() * 3, h * 0.42 - 4);
    }
    for (let i = 0; i < 25; i++) {
      const x = side * (13.5 + rnd() * 6),
        z = 3 - rnd() * 99;
      const h = 1 + rnd() * 8;
      put(rubble, m.rock, x, -2, z, 5 + rnd() * 4, h * 1.7, 9, 0.1, rnd());
      if (i % 3 === 0) continue;
      const a = 3 + rnd() * 8;
      put(stick, m.iron, x, a * 0.5, z, 0.29, a, 0.29);
      for (let k = 0; k < 96; k++) {
        const f = k / 96,
          theta = k * 2.4,
          rad = (1 - f) * a * 0.125;
        put(
          twig,
          m.pine,
          x + rad * Math.sin(theta),
          a * (0.21 + f * 0.84),
          z + rad * Math.cos(theta),
          rad * 2 + 0.7,
          rad * 2.38 + 0.7,
          1,
          0,
          theta,
          -0.86,
        );
      }
    }
  }
  for (const s of gates) {
    for (const sign of [-1, 1]) {
      for (let y = 0; y < 7; y += 2)
        for (let i = 0; i < 2; i++)
          block(sign * (3.68 + i * 3), y + 1, -s, 3, 2, 2);
      for (let i = 0; i < 7; i++) block(sign * 2.53, i + 0.5, -s, 0.82, 1, 2.6);
      tower(sign * 7, -s, 2.5, 0);
      brazier(sign * 3.18, -s + 1.64);
      for (let i = 0; i < 4; i++)
        block(sign * 4.2, 7.8 - i * 1.25, -s + 1.06, 1.12, 1.26, 0.08, m.red);
      block(sign * 4.2, 5.4, -s + 1.12, 0.055, 5.6, 0.045, m.gold);
      put(ring, m.gold, sign * 4.2, 5.4, -s + 1.16, 0.75);
    }
    block(0, 7, -s, 5, 2, 2);
    block(0, 8.15, -s, 14, 0.32, 2.35);
    arch(0, -s + 1, 2.53, 3.45, 0.8);
    for (let x = -5; x < 6; x += 1.4) block(x, 8.6, -s, 0.85, 0.86, 1.85);
  }
  const doors = gates.map((s) => {
    const group = new T.Group();
    group.position.set(0, 2.5, -s);
    scene.add(group);
    for (let i = -5; i <= 5; i++) {
      const bar = new T.Mesh(new T.CylinderGeometry(0.06, 0.094, 5, 6), m.iron);
      bar.position.x = i * 0.39;
      group.add(bar);
    }
    for (const i of [-1.7, 0, 1.7]) {
      const tie = new T.Mesh(new T.BoxGeometry(4.4, 0.13, 0.16), m.gold);
      tie.position.y = i;
      group.add(tie);
    }
    return group;
  });
  for (const { x, s, kind } of items) {
    if (kind === "low" || kind === "high") {
      for (const i of [-1, 1]) {
        block(x + i * 0.83, 1.26, -s, 0.27, 2.52, 0.53);
        block(x + i * 0.83, 0.25, -s, 0.55, 0.5, 0.72);
      }
      arch(x, -s, 0.83, 2.42, 0.31);
      bell(x, 1.15, -s, 1.12);
      block(x, 2.54, -s, 2, 0.22, 0.44, m.iron);
      block(x, 0.28, -s, 1.6, 0.56, 1);
      for (const off of kind === "low" ? [0] : [-0.13, 0.13])
        block(x + off, 0.29, -s + 0.512, 0.055, 0.33, 0.04, m.light);
    }
  }
  // The last court is open to the sea beneath a vaulted gallery.
  for (const sign of [-1, 1]) {
    for (let i = 0; i < 7; i++) {
      const x = sign * 7.4,
        z = -62 - i * 4.5;
      put(stick, m.stone, x, 4.5, z, 1.28, 9, 1.28);
      for (const y of [0.4, 1, 7.6, 8])
        put(stick, m.stone, x, y, z, 1.68, 0.46, 1.68);
      if (i < 3) {
        block(x, 8.82, z, 1.7, 1.32, 5);
        block(sign * 3.72, 10.5, z, 8.25, 0.57, 4.5, slate, -sign * 0.4);
      }
    }
    tower(sign * 5, -89, 3.7, 1);
    tower(sign * 9.8, -93, 2.9, -1);
    for (let i = 0; i < 6; i++)
      block(sign * 2.55, i * 3 + 1.5, -87, 1.42, 3, 2);
    for (const i of [0, 1, 2])
      put(spire, slate, sign * (1.45 + i), 19, -87, 1.02, 5 + i, 1.02);
    brazier(sign * 2.6, -84);
  }
  for (let i = 0; i < 3; i++) arch(0, -62 - i * 4.5, 7.4, 3.9, 0.72);
  arch(0, -87, 2.5, 14, 1.3);
  put(spire, slate, 0, 19, -87, 5.6, 7, 5.6);
  block(0, 13.6, -87, 5, 0.55, 1, m.iron);
  bell(0, 9.4, -87, 3.5);
  block(0, 0.55, -86, 1.6, 1.1, 1.4);
  put(stick, m.gold, 0, 5.36, -86, 0.056, 8.55, 0.056);
  for (let i = 0; i < 1150; i++) {
    const z = 5 - rnd() * 94,
      x = (rnd() < 0.5 ? -1 : 1) * (4.8 + 2.75 * rnd()),
      a = rnd() ** 2 * 0.26 + 0.02;
    put(rubble, m.rock, x, 0.016, z, a, a * 0.48, a * 1.4, 0.2, rnd() * 5);
    if (i % 3 === 0)
      for (let j = 0; j < 4; j++)
        put(
          spire,
          slate,
          x,
          0.11,
          z,
          0.065,
          0.12 + rnd() * 0.47,
          0.07,
          rnd() - 0.5,
          rnd() * 4,
        );
  }
  for (const { g, m: mat, matrices } of batches.values()) {
    const mesh = new T.InstancedMesh(g, mat, matrices.length);
    matrices.forEach((a, i) => mesh.setMatrixAt(i, a));
    mesh.castShadow = mat !== m.pine && mat !== m.light && g !== rubble;
    mesh.receiveShadow = true;
    scene.add(mesh);
  }
  return doors;
}
