import * as T from "three";
import { HDRLoader } from "three/addons/loaders/HDRLoader.js";
import { highEffects } from "./finish.ts";
import { V } from "../utils/math.ts";
export type Materials = Awaited<ReturnType<typeof materials>>;
export async function materials(progress: (p: number) => void) {
  const manager = new T.LoadingManager();
  manager.onProgress = (_, n, total) => progress(n / total);
  const loader = new T.TextureLoader(manager);
  async function tex(n: string, color = false) {
    const map = await loader.loadAsync("./textures/" + n + ".webp");
    map.wrapS = map.wrapT = T.RepeatWrapping;
    if (color) map.colorSpace = T.SRGBColorSpace;
    map.anisotropy = 4;
    return map;
  }
  async function surface(n: string, color: number, r: number, metalness = 0) {
    const [map, normalMap, arm] = await Promise.all([
      tex(n + "_Diffuse", true),
      tex(n + "_nor_gl"),
      tex(n + "_arm"),
    ]);
    return new T.MeshStandardMaterial({
      map,
      normalMap,
      roughnessMap: arm,
      aoMap: arm,
      aoMapIntensity: 1.2,
      metalness,
      roughness: r,
      color,
    });
  }
  const [road, rock, stone, steel, disp, twig, mask, sky] = await Promise.all([
    surface("road", 0x9aa8a9, 0.63),
    surface("rock", 0x92a0aa, 1),
    surface("brick", 0xa7abb2, 0.9),
    surface("steel", 0xd2dbe4, 0.68, 0.68),
    tex("road_Displacement"),
    tex("twig_diff", true),
    tex("twig_alpha"),
    new HDRLoader(manager).loadAsync("./textures/dusk.hdr"),
  ]);
  sky.mapping = T.EquirectangularReflectionMapping;
  road.displacementMap = disp;
  road.displacementScale = 0.07;
  road.displacementBias = -0.039;
  const pine = new T.MeshStandardMaterial({
    map: twig,
    alphaMap: mask,
    color: 0x729494,
    side: T.DoubleSide,
    alphaTest: 0.42,
  });
  const gold = new T.MeshStandardMaterial({
    color: 0xe8a654,
    metalness: 0.74,
    roughness: 0.34,
    normalMap: steel.normalMap,
    normalScale: new T.Vector2(0.27, 0.27),
  });
  const iron = steel.clone();
  iron.color.setHex(0x606374);
  const red = new T.MeshStandardMaterial({
    color: 0x72121d,
    side: T.DoubleSide,
    roughness: 0.91,
    normalMap: steel.normalMap,
    normalScale: new T.Vector2(0.23, 0.23),
  });
  const light = new T.MeshBasicMaterial({ color: 0xffdf95, toneMapped: false });
  return { road, rock, stone, steel, pine, gold, iron, red, light, sky };
}
export class View {
  scene = new T.Scene();
  camera = new T.PerspectiveCamera(56, 1, 0.045, 420);
  renderer = new T.WebGLRenderer({
    antialias: true,
    powerPreference: "high-performance",
  });
  sun = new T.DirectionalLight(0xffcc87, 1.66);
  sky: T.Mesh;
  quality = 1;
  scale = 0.83;
  composer?: ReturnType<typeof highEffects>;
  profile = false;
  gpuTime = "";
  private timer = this.renderer
    .getContext()
    .getExtension("EXT_disjoint_timer_query_webgl2");
  private pending: WebGLQuery | null = null;
  constructor(m: Materials) {
    const { scene, sun, renderer: r } = this;
    document.body.prepend(r.domElement);
    r.info.autoReset = false;
    r.shadowMap.type = T.PCFSoftShadowMap;
    r.shadowMap.enabled = true;
    r.toneMapping = T.ACESFilmicToneMapping;
    r.toneMappingExposure = 0.91;
    scene.environment = m.sky;
    scene.environmentIntensity = 0.32;
    scene.fog = new T.FogExp2(0x547385, 0.028);
    const hemi = new T.HemisphereLight(0x94c9ff, 0x394459, 0.94);
    scene.add(hemi, sun, sun.target);
    sun.castShadow = true;
    sun.shadow.mapSize.setScalar(1536);
    Object.assign(sun.shadow.camera, {
      top: 21,
      bottom: -21,
      left: -21,
      right: 21,
      near: 0.1,
      far: 100,
    });
    sun.shadow.camera.updateProjectionMatrix();
    sun.shadow.normalBias = 0.028;
    sun.shadow.bias = -0.00035;
    this.sky = new T.Mesh(
      new T.SphereGeometry(340, 32, 24),
      new T.ShaderMaterial({
        side: T.BackSide,
        depthWrite: false,
        uniforms: { env: { value: m.sky } },
        vertexShader:
          "varying vec3 ray; void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
        fragmentShader: `uniform sampler2D env; varying vec3 ray;
   void main(){
    vec3 d=normalize(ray);
    vec2 uv=vec2(atan(d.z,d.x)*.159155+.5,asin(d.y)*.31831+.5);
    vec3 c=texture2D(env,uv).rgb;
    float a=length(d-normalize(vec3(.39,.245,-1.)));
    float m=(1.-smoothstep(.082,.085,a));
    c=pow(max(c,vec3(.0)),vec3(.84))*vec3(.14,.29,.47);
    c+=vec3(1.,.68,.32)*(.021/(a+.04)+m*(1.8+c.r));
    gl_FragColor=vec4(mix(vec3(.11,.19,.26),c,smoothstep(-.04,.15,d.y)),1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`,
      }),
    );
    scene.add(this.sky);
    window.addEventListener("resize", () => this.resize());
    this.resize();
  }
  resize() {
    this.camera.aspect = innerWidth / innerHeight;
    this.camera.updateProjectionMatrix();
    this.renderer.setPixelRatio(Math.min(1.5, devicePixelRatio) * this.scale);
    this.renderer.setSize(innerWidth, innerHeight);
    this.composer?.setPixelRatio(this.renderer.getPixelRatio());
    this.composer?.setSize(innerWidth, innerHeight);
  }
  setQuality(q: number, scale: number) {
    if (q === 2 && !this.composer)
      this.composer = highEffects(this.renderer, this.scene, this.camera);
    this.quality = q;
    this.scale = scale;
    this.renderer.shadowMap.enabled = q > 0;
    this.sun.shadow.mapSize.setScalar(q === 2 ? 2048 : 1536);
    this.sun.shadow.map?.dispose();
    this.sun.shadow.map = null;
    this.resize();
  }
  render(p: T.Vector3) {
    this.sky.position.copy(this.camera.position);
    const target = V(0, 0, Math.round(p.z / 3) * 3 - 4);
    this.sun.target.position.copy(target);
    this.sun.position.copy(target).add(V(24, 32, -32));
    this.renderer.info.reset();
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const ext = this.timer;
    if (
      ext &&
      this.pending &&
      gl.getQueryParameter(this.pending, gl.QUERY_RESULT_AVAILABLE)
    ) {
      if (!gl.getParameter(ext.GPU_DISJOINT_EXT)) {
        const ms = gl.getQueryParameter(this.pending, gl.QUERY_RESULT) / 1e6;
        this.gpuTime = "  ·  GPU " + ms.toFixed(1) + " ms";
      }
      gl.deleteQuery(this.pending);
      this.pending = null;
    }
    const sample =
      this.profile && ext && !this.pending ? gl.createQuery() : null;
    if (sample) gl.beginQuery(ext.TIME_ELAPSED_EXT, sample);
    if (this.quality === 2) this.composer!.render();
    else this.renderer.render(this.scene, this.camera);
    if (sample) {
      gl.endQuery(ext.TIME_ELAPSED_EXT);
      this.pending = sample;
    }
  }
}
