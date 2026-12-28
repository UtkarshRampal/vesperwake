import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { embroidery } from "../rendering/finish.ts";
import { lathe } from "../world/coast.ts";
import { V, PI } from "../utils/math.ts";
import type { Materials } from "../rendering/view.ts";
export type Role = "iven" | "watch" | "knocker" | "maud" | "pell";
export function rig(m: Materials, role: Role) {
  const hero = role === "iven",
    boss = role === "maud" || role === "knocker";
  const root = new T.Group();
  const bones: T.Bone[] = [];
  function joint(
    name: string,
    parent: T.Object3D,
    x: number,
    y: number,
    z = 0,
  ) {
    const b = new T.Bone();
    b.name = name;
    b.position.set(x, y, z);
    parent.add(b);
    bones.push(b);
    return b;
  }
  const hip = joint("hips", root, 0, 0.94),
    back = joint("spine", hip, 0, 0.11),
    head = joint("helm", back, 0, 0.47);
  const legs = [],
    arms = [];
  for (const s of [-1, 1]) {
    const thigh = joint("thigh" + s, hip, s * 0.12, 0);
    const knee = joint("knee" + s, thigh, 0, -0.43, -0.03);
    const foot = joint("foot" + s, knee, 0, -0.4, 0.03);
    const arm = joint("arm" + s, back, 0.287 * s, 0.38);
    const elbow = joint("elbow" + s, arm, 0, -0.32);
    const hand = joint("hand" + s, elbow, 0, -0.32);
    legs.push({ thigh, knee, foot });
    arms.push({ arm, elbow, hand });
  }
  const blade = joint("sword", arms[1].hand, 0, -0.056, -0.022);
  root.updateMatrixWorld(true);
  const skeleton = new T.Skeleton(bones);
  const cloth = m.red.clone(),
    metal = m.steel.clone(),
    trim = m.gold.clone(),
    black = m.iron.clone();
  if (!hero) {
    cloth.color.setHex(
      role === "pell" ? 0x406251 : role === "maud" ? 0x241432 : 0x183f47,
    );
    metal.color.setHex(
      role === "knocker" ? 0xc28b56 : role === "pell" ? 0x98826d : 0x829195,
    );
    trim.color.setHex(boss ? 0xfac175 : 0x9e8872);
  }
  const eye = new T.MeshBasicMaterial({
    color: hero ? 0x0c0a09 : role === "pell" ? 0xa27a3a : 0xff5414,
  });
  const mats: T.Material[] = [cloth, metal, trim, black, eye];
  const parts: T.BufferGeometry[][] = mats.map(() => []);
  function shape(
    b: T.Bone,
    mat: T.Material,
    g: T.BufferGeometry,
    x = 0,
    y = 0,
    z = 0,
    rx = 0,
    ry = 0,
    rz = 0,
    blend = 0,
  ) {
    g = g.index ? g.toNonIndexed() : g;
    g.rotateX(rx);
    g.rotateY(ry);
    g.rotateZ(rz);
    g.translate(x, y, z);
    const idx = [],
      wt = [],
      pos = g.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const w = blend
        ? T.MathUtils.smoothstep(pos.getY(i), -blend, blend) * 0.5
        : 0;
      idx.push(
        bones.indexOf(b),
        Math.max(0, bones.indexOf(b.parent as T.Bone)),
        0,
        0,
      );
      wt.push(1 - w, w, 0, 0);
    }
    g.setAttribute("skinIndex", new T.Uint16BufferAttribute(idx, 4));
    g.setAttribute("skinWeight", new T.Float32BufferAttribute(wt, 4));
    g.applyMatrix4(b.matrixWorld);
    parts[mats.indexOf(mat)].push(g);
  }
  function shell(
    b: T.Bone,
    mat: T.Material,
    pts: number[][],
    d = 1,
    z = 0,
    blend = 0,
  ) {
    shape(b, mat, lathe(pts, 16).scale(1, 1, d), 0, 0, z, 0, 0, 0, blend);
  }
  function orb(
    b: T.Bone,
    mat: T.Material,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
  ) {
    shape(b, mat, new T.SphereGeometry(1, 12, 9).scale(w, h, d), x, y, z);
  }
  function rim(
    b: T.Bone,
    mat: T.Material,
    y: number,
    r: number,
    d = 1,
    w = 0.01,
    z = 0,
  ) {
    shape(
      b,
      mat,
      new T.TorusGeometry(r, w, 6, 20).scale(1, d, 1),
      0,
      y,
      z,
      PI / 2,
    );
  }
  shell(
    hip,
    cloth,
    [
      [0.27, -0.32],
      [0.31, -0.32],
      [0.225, 0.04],
      [0.16, 0.2],
    ],
    0.76,
  );
  for (let i = 0; i < 4; i++) {
    const y = -0.174 + i * 0.061,
      r = 0.272 - i * 0.016;
    shell(
      hip,
      metal,
      [
        [r - 0.018, y],
        [r, y],
        [r - 0.027, y + 0.089],
      ],
      0.73,
    );
    rim(hip, i === 0 ? trim : black, y, r, 0.73, 0.006);
  }
  shell(
    back,
    black,
    [
      [0.215, -0.11],
      [0.195, 0.1],
      [0.28, 0.35],
      [0.22, 0.43],
      [0.08, 0.48],
    ],
    0.7,
    0,
    0.15,
  );
  shell(
    back,
    metal,
    [
      [0.21, 0],
      [0.213, 0.14],
      [0.28, 0.29],
      [0.267, 0.39],
      [0.11, 0.46],
    ],
    0.78,
    -0.015,
  );
  for (const y of [0.025, 0.078]) rim(back, trim, y, 0.216, 0.82, 0.012);
  for (const side of [-1, 1]) {
    shape(
      back,
      trim,
      new T.CylinderGeometry(0.01, 0.006, 0.31, 6),
      side * 0.082,
      0.237,
      -0.203,
      -0.16,
      0,
      -side * 0.49,
    );
    orb(back, trim, side * 0.174, 0.382, -0.14, 0.048, 0.05, 0.02);
  }
  orb(back, trim, 0, 0.134, -0.184, 0.056, 0.065, 0.019);
  shell(
    back,
    cloth,
    [
      [0.21, 0.384],
      [0.235, 0.425],
      [0.18, 0.51],
      [0.105, 0.55],
    ],
    0.95,
  );
  for (let j = 0; j < 3; j++)
    rim(back, cloth, 0.428 + j * 0.024, 0.212 - j * 0.015, 0.93, 0.018);
  // Flared bevor, visor slit, crown rib and rivets.
  shell(
    head,
    metal,
    [
      [0.107, -0.033],
      [0.154, 0.017],
      [0.135, 0.14],
      [0.124, 0.232],
      [0.081, 0.283],
      [0.01, 0.304],
    ],
    1.13,
  );
  shell(
    head,
    black,
    [
      [0.113, 0.007],
      [0.137, 0.095],
      [0.14, 0.16],
      [0.12, 0.18],
    ],
    1.28,
    -0.023,
  );
  shell(
    head,
    metal,
    [
      [0.093, -0.01],
      [0.138, 0.08],
      [0.141, 0.131],
    ],
    1.32,
    -0.032,
  );
  shell(
    head,
    metal,
    [
      [0.152, 0.164],
      [0.145, 0.202],
      [0.104, 0.268],
      [0.054, 0.301],
      [0.001, 0.312],
    ],
    1.26,
    -0.016,
  );
  rim(head, trim, 0.166, 0.151, 1.25, 0.007, -0.016);
  rim(head, trim, 0.012, 0.155, 1.12, 0.007);
  shape(
    head,
    trim,
    new T.TorusGeometry(0.159, 0.009, 6, 24, PI).scale(1.14, 1, 1),
    0,
    0.154,
    0,
    0,
    PI / 2,
  );
  for (let j = -3; j <= 3; j++) {
    orb(
      head,
      trim,
      j * 0.036,
      0.192,
      -0.198 + j * j * 0.0056,
      0.006,
      0.006,
      0.006,
    );
    if (j)
      orb(
        head,
        black,
        j * 0.021,
        0.089,
        -0.216 + j * j * 0.002,
        0.005,
        0.021,
        0.005,
      );
  }
  for (const side of [-1, 1]) {
    orb(head, eye, side * 0.055, 0.148, -0.188, 0.045, 0.004, 0.008);
    orb(head, trim, side * 0.143, 0.15, 0, 0.014, 0.047, 0.047);
  }
  if (boss) {
    for (let j = 0; j < 10; j++) {
      const a = PI * j * 0.2;
      if (role === "maud")
        shape(
          head,
          trim,
          new T.ConeGeometry(0.037, 0.18 + 0.13 * Math.abs(Math.cos(a)), 6),
          0.139 * Math.sin(a),
          0.312,
          0.14 * Math.cos(a),
          Math.cos(a) * 0.4,
          0,
          -Math.sin(a) * 0.4,
        );
      else
        shape(
          head,
          trim,
          new T.TorusGeometry(0.171, 0.012, 6, 18),
          0,
          0.12,
          0.01,
          0,
          a,
          0,
        );
    }
  }
  for (let i = 0; i < 2; i++) {
    const { thigh, knee, foot } = legs[i],
      { arm, elbow, hand } = arms[i],
      s = i ? 1 : -1;
    shell(
      thigh,
      black,
      [
        [0.091, -0.47],
        [0.118, -0.24],
        [0.115, 0.04],
      ],
      0.95,
      0,
      0.09,
    );
    for (let j = 0; j < 3; j++)
      rim(thigh, metal, -0.29 + j * 0.055, 0.114, 1, 0.015);
    shell(
      knee,
      metal,
      [
        [0.073, -0.425],
        [0.068, -0.334],
        [0.103, -0.13],
        [0.09, 0.07],
      ],
      1.07,
      0,
      0.1,
    );
    orb(knee, metal, 0, -0.012, -0.078, 0.109, 0.126, 0.061);
    orb(knee, trim, 0, -0.014, -0.136, 0.035, 0.052, 0.008);
    rim(knee, trim, -0.11, 0.099, 1.11);
    rim(knee, black, -0.323, 0.077, 1.07, 0.02);
    orb(foot, black, 0, -0.044, -0.045, 0.098, 0.077, 0.175);
    orb(foot, metal, 0, -0.047, -0.139, 0.101, 0.057, 0.113);
    for (let j = 0; j < 3; j++)
      rim(foot, metal, j * 0.03 - 0.015, 0.092, 1.14, 0.012);
    shell(
      arm,
      black,
      [
        [0.076, -0.36],
        [0.097, -0.14],
        [0.105, 0.045],
      ],
      0.94,
      0,
      0.085,
    );
    for (let j = 0; j < 4; j++) {
      const y = -0.163 + j * 0.049,
        r = (0.109 + j * 0.012) * (boss ? 1.19 : 1);
      shell(
        arm,
        metal,
        [
          [r - 0.02, y],
          [r, y],
          [r - 0.008, y + 0.058],
          [0.055, y + 0.101],
          [0.003, y + 0.12],
        ],
        1.13,
      );
      rim(arm, trim, y, r, 1.13, 0.006);
    }
    orb(arm, trim, s * 0.145, 0.018, 0, 0.025, 0.046, 0.046);
    orb(elbow, black, 0, 0, 0, 0.088, 0.095, 0.089);
    shell(
      elbow,
      metal,
      [
        [0.065, -0.304],
        [0.079, -0.174],
        [0.098, -0.046],
        [0.065, 0.012],
      ],
      1.05,
      0,
      0.078,
    );
    for (const y of [-0.27, -0.225, -0.061])
      rim(elbow, trim, y, y < -0.1 ? 0.073 : 0.098, 1.05, 0.008);
    orb(hand, black, 0, -0.041, 0, 0.071, 0.091, 0.076);
    for (let j = 0; j < 4; j++)
      orb(
        hand,
        metal,
        -0.02 * s,
        -0.093,
        j * 0.031 - 0.052,
        0.057,
        0.037,
        0.019,
      );
  }
  if (role !== "pell") {
    shell(blade, black, [
      [0.02, -0.21],
      [0.026, 0.23],
    ]);
    for (let j = 0; j < 7; j++)
      rim(blade, trim, 0.04 * j - 0.13, 0.025, 1, 0.004);
    orb(blade, trim, 0, -0.21, 0, 0.046, 0.061, 0.046);
    shape(
      blade,
      trim,
      new T.CylinderGeometry(0.024, 0.024, 0.42, 6),
      0,
      0.17,
      0,
      0,
      0,
      PI / 2,
    );
    orb(blade, trim, 0, 0.176, 0, 0.059, 0.067, 0.052);
    if (role === "knocker") {
      shell(blade, trim, [
        [0.03, 0.2],
        [0.03, 1.02],
      ]);
      shape(
        blade,
        metal,
        new T.CylinderGeometry(0.17, 0.17, 0.56, 8),
        0,
        0.95,
        0,
        PI / 2,
      );
      for (const z of [-0.25, 0.25])
        shape(
          blade,
          trim,
          new T.CylinderGeometry(0.19, 0.19, 0.06, 8),
          0,
          0.95,
          z,
          PI / 2,
        );
    } else {
      shape(
        blade,
        metal,
        lathe(
          [
            [0.04, 0.17],
            [0.061, 0.24],
            [0.046, 1.13],
            [0.001, 1.32],
          ],
          4,
        ).scale(1, 1, 0.48),
      );
      shape(
        blade,
        trim,
        new T.CylinderGeometry(0.004, 0.01, 0.93, 5),
        0,
        0.666,
        0,
      );
    }
  }
  const mesh = new T.SkinnedMesh(
    mergeGeometries(
      parts.map((arr) => mergeGeometries(arr)),
      true,
    ),
    mats,
  );
  root.add(mesh);
  mesh.bind(skeleton);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  const cape = new T.Mesh(new T.PlaneGeometry(1, 1, 16, 18), cloth);
  if (hero) {
    cape.material = cloth.clone();
    cape.material.map = embroidery();
    cape.material.color.setHex(0xffffff);
  }
  cape.castShadow = true;
  back.add(cape);
  return {
    root,
    mesh,
    bones,
    hip,
    head,
    back,
    arms,
    legs,
    blade,
    cape,
    metal,
    role,
  };
}
export type Rig = ReturnType<typeof rig>;
