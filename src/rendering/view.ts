import * as T from 'three'
import {HDRLoader} from 'three/addons/loaders/HDRLoader.js'
import {V} from '../utils/math.ts'
export type Materials=Awaited<ReturnType<typeof materials>>
export async function materials(progress:(p:number)=>void){
 const manager=new T.LoadingManager()
 manager.onProgress=(_,n,total)=>progress(n/total)
 const loader=new T.TextureLoader(manager)
 async function tex(n:string,color=false){
  const map=await loader.loadAsync('./textures/'+n+'.webp')
  map.wrapS=map.wrapT=T.RepeatWrapping
  if(color)map.colorSpace=T.SRGBColorSpace
  map.anisotropy=4
  return map
 }
 async function surface(n:string,color:number,r:number,metalness=0){
  const [map,normalMap,arm]=await Promise.all([tex(n+'_Diffuse',true),tex(n+'_nor_gl'),tex(n+'_arm')])
  return new T.MeshStandardMaterial({map,normalMap,roughnessMap:arm,aoMap:arm,aoMapIntensity:1.2,metalness,roughness:r,color})
 }
 const [road,rock,stone,steel,disp,twig,mask,sky]=await Promise.all([surface('road',0x9aa8a9,.63),surface('rock',0x92a0aa,1),surface('brick',0xa7abb2,.9),surface('steel',0xd2dbe4,.68,.68),tex('road_Displacement'),tex('twig_diff',true),tex('twig_alpha'),new HDRLoader(manager).loadAsync('./textures/dusk.hdr')])
 sky.mapping=T.EquirectangularReflectionMapping
 road.displacementMap=disp;road.displacementScale=.07;road.displacementBias=-.039
 const pine=new T.MeshStandardMaterial({map:twig,alphaMap:mask,color:0x729494,side:T.DoubleSide,alphaTest:.42})
 const gold=new T.MeshStandardMaterial({color:0xe8a654,metalness:.74,roughness:.34,normalMap:steel.normalMap,normalScale:new T.Vector2(.27,.27)})
 const iron=steel.clone();iron.color.setHex(0x606374)
 const red=new T.MeshStandardMaterial({color:0x961120,side:T.DoubleSide,roughness:.91,normalMap:steel.normalMap,normalScale:new T.Vector2(.23,.23)})
 const light=new T.MeshBasicMaterial({color:0xffdf95,toneMapped:false})
 return {road,rock,stone,steel,pine,gold,iron,red,light,sky}
}
export class View{
 scene=new T.Scene()
 camera=new T.PerspectiveCamera(56,1,.045,420)
 renderer=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'})
 sun=new T.DirectionalLight(0xffdcaa,3.25)
 sky:T.Mesh
 quality=1;scale=.83
 constructor(m:Materials){
  const {scene,sun,renderer:r}=this
  document.body.prepend(r.domElement)
  r.shadowMap.type=T.PCFSoftShadowMap;r.shadowMap.enabled=true
  r.toneMapping=T.ACESFilmicToneMapping;r.toneMappingExposure=1.18
  scene.environment=m.sky;scene.environmentIntensity=.43
  scene.fog=new T.FogExp2(0x809aab,.021)
  const hemi=new T.HemisphereLight(0xc8e2ff,0x706071,1.36)
  scene.add(hemi,sun,sun.target)
  sun.castShadow=true;sun.shadow.mapSize.setScalar(1536)
  Object.assign(sun.shadow.camera,{top:21,bottom:-21,left:-21,right:21,near:.1,far:100})
  sun.shadow.camera.updateProjectionMatrix()
  sun.shadow.normalBias=.028;sun.shadow.bias=-.00035
  this.sky=new T.Mesh(new T.SphereGeometry(340,32,24),new T.ShaderMaterial({
   side:T.BackSide,depthWrite:false,uniforms:{env:{value:m.sky}},
   vertexShader:'varying vec3 ray; void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:`uniform sampler2D env; varying vec3 ray;
   void main(){
    vec3 d=normalize(ray);
    vec2 uv=vec2(atan(d.z,d.x)*.159155+.5,asin(d.y)*.31831+.5);
    vec3 c=texture2D(env,uv).rgb;
    float a=length(d-normalize(vec3(.38,.32,-1.)));
    float m=(1.-smoothstep(.082,.085,a));
    c=pow(max(c,vec3(.0)),vec3(.84))*vec3(.48,.74,1.15);
    c+=vec3(1.,.68,.32)*(.038/(a+.04)+m*(1.8+c.r));
    gl_FragColor=vec4(mix(vec3(.24,.34,.42),c,smoothstep(-.04,.15,d.y)),1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`
  }))
  scene.add(this.sky)
  window.addEventListener('resize',()=>this.resize());this.resize()
 }
 resize(){
  this.camera.aspect=innerWidth/innerHeight;this.camera.updateProjectionMatrix()
  this.renderer.setPixelRatio(Math.min(1.5,devicePixelRatio)*this.scale);this.renderer.setSize(innerWidth,innerHeight)
 }
 setQuality(q:number,scale:number){
  this.quality=q;this.scale=scale;this.renderer.shadowMap.enabled=q>0
  this.sun.shadow.mapSize.setScalar(q===2?2048:1536)
  this.sun.shadow.map?.dispose();this.sun.shadow.map=null;this.resize()
 }
 render(p:T.Vector3){
  this.sky.position.copy(this.camera.position)
  const target=V(0,0,Math.round(p.z/3)*3-4)
  this.sun.target.position.copy(target);this.sun.position.copy(target).add(V(24,32,-32))
  this.renderer.render(this.scene,this.camera)
 }
}


