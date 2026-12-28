import * as T from "three";
import { V, seeded } from "../utils/math.ts";
export function haloTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const ctx = c.getContext("2d")!,
    g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  for (const [a, b] of [
    [0, 1],
    [0.07, 0.87],
    [0.25, 0.38],
    [0.5, 0.11],
    [1, 0],
  ])
    g.addColorStop(a, "rgba(255,255,255," + b + ")");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  return new T.CanvasTexture(c);
}
export class Effects {
  tex = haloTexture();
  fire: T.Sprite[] = [];
  sparks = Array.from({ length: 220 }, () => ({ p: V(), v: V(), life: 0 }));
  index = 0;
  pos = new T.BufferAttribute(new Float32Array(this.sparks.length * 3), 3);
  rain = new T.BufferAttribute(new Float32Array(1200 * 6), 3);
  drops: T.LineSegments;
  sea: T.ShaderMaterial;
  lights = [0, 1, 2, 3].map(() => new T.PointLight(0xff7827, 10, 6, 2));
  scene: T.Scene;
  constructor(scene: T.Scene) {
    this.scene = scene;
    const rnd = seeded(12);
    const points = new T.Points(
      new T.BufferGeometry().setAttribute("position", this.pos),
      new T.PointsMaterial({
        color: 0xffb24e,
        size: 0.105,
        map: this.tex,
        blending: T.AdditiveBlending,
        transparent: true,
        depthWrite: false,
      }),
    );
    points.frustumCulled = false;
    for (let i = 0; i < this.rain.count; i += 2)
      this.rain.setXYZ(i, rnd() * 27 - 13, 18 * rnd(), rnd() * 30 - 19);
    this.drops = new T.LineSegments(
      new T.BufferGeometry().setAttribute("position", this.rain),
      new T.LineBasicMaterial({
        color: 0xc7eafa,
        opacity: 0.21,
        transparent: true,
        depthWrite: false,
      }),
    );
    this.drops.frustumCulled = false;
    this.sea = new T.ShaderMaterial({
      uniforms: { time: { value: 0 } },
      vertexShader: `varying vec3 w; uniform float time;
    void main(){w=(modelMatrix*vec4(position,1.)).xyz;w.y+=.26*sin(w.x*.73+time*1.4)+.21*sin(w.z*.54+time);
    gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,
      fragmentShader: `varying vec3 w; uniform float time;
    void main(){
    vec3 d=normalize(cameraPosition-w);
    float n=sin(w.x*.62+time+sin(w.z*1.5))*.24+sin(w.z*3.+time*2.+sin(w.x*4.))*.19+sin(w.z*12.+time*2.+sin(w.x*8.))*.12;
    vec3 normal=normalize(vec3(.25*n,1.,n));
    float f=pow(1.-max(dot(normal,d),0.),4.);
    vec3 col=mix(vec3(.008,.055,.069),vec3(.25,.4,.49),f);
    col+=vec3(2.,1.55,.9)*pow(max(0.,dot(reflect(-d,normal),normalize(vec3(.38,.32,-1.)))),110.);
    gl_FragColor=vec4(mix(col,vec3(.11,.19,.26),smoothstep(20.,115.,distance(w,cameraPosition))),1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    }`,
    });
    const water = new T.Mesh(new T.PlaneGeometry(360, 360, 165, 165), this.sea);
    water.rotation.x = -Math.PI / 2;
    water.position.set(0, -2, -45);
    scene.add(points, this.drops, water, ...this.lights);
  }
  glow(p: T.Vector3, size: number, color = 0xff7818, fire = false) {
    const o = new T.Sprite(
      new T.SpriteMaterial({
        map: this.tex,
        blending: T.AdditiveBlending,
        depthWrite: false,
        color,
        transparent: true,
      }),
    );
    o.position.copy(p);
    o.scale.setScalar(size);
    this.scene.add(o);
    if (fire) this.fire.push(o);
    return o;
  }
  burst(p: T.Vector3, n = 20, speed = 4) {
    for (let i = 0; i < n; i++) {
      const a = this.sparks[this.index++ % this.sparks.length];
      a.p.copy(p);
      a.life = 0.3 + Math.random() * 0.66;
      a.v
        .set(Math.random() - 0.5, Math.random(), Math.random() - 0.5)
        .multiplyScalar(speed);
    }
  }
  update(t: number, dt: number, p: T.Vector3, q: number) {
    this.sea.uniforms.time.value = t;
    this.drops.visible = q > 0;
    this.drops.position.copy(p);
    const r = this.rain;
    for (let i = 0; i < r.count; i += 2) {
      const x = r.getX(i),
        y = (18 + r.getY(i) - dt * 14) % 18,
        z = r.getZ(i);
      r.setY(i, y);
      r.setXYZ(i + 1, x + 0.05, y + 0.32, z);
    }
    r.needsUpdate = true;
    this.fire.sort(
      (a, b) =>
        a.position.distanceToSquared(p) - b.position.distanceToSquared(p),
    );
    this.fire.forEach((o, i) => {
      const f =
        Math.sin(23 * t + o.position.z) + Math.sin(17 * t + o.position.x);
      o.scale.set(1.6 + 0.18 * f, 2.55 + 0.38 * f, 1);
      if (i < 4) {
        const l = this.lights[i];
        l.position.copy(o.position);
        l.intensity = 19 + 2 * f;
        if (Math.random() < dt * 16) this.burst(o.position, 1, 2);
      }
    });
    this.sparks.forEach((s, i) => {
      s.life -= dt;
      s.p.addScaledVector(s.v, dt);
      s.v.y -= dt * 3;
      this.pos.setXYZ(i, s.p.x, s.life > 0 ? s.p.y : -80, s.p.z);
    });
    this.pos.needsUpdate = true;
  }
}
