import * as T from "three";
import { V } from "../utils/math.ts";
// All fireplace plumes share a single billboard batch. Their phase varies with position.
export function plumes(scene: T.Scene, fires: T.Sprite[]) {
  const shader = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { time: { value: 0 } },
    vertexShader: `varying vec2 st; varying float phase;
  void main(){
    vec4 center=modelViewMatrix*instanceMatrix*vec4(0.,0.,0.,1.);
    st=uv;phase=instanceMatrix[3].z+instanceMatrix[3].x;
    gl_Position=projectionMatrix*(center+vec4(position.x*1.5,position.y*3.,0.,0.));
  }`,
    fragmentShader: `uniform float time;
   varying vec2 st; varying float phase;
   float rand(vec2 p){return fract(43.22*sin(dot(p,vec2(127.1,311.7))));}
   float n(vec2 p){
     vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
     return mix(mix(rand(i),rand(i+vec2(1.,0.)),f.x),mix(rand(i+vec2(0.,1.)),rand(i+1.),f.x),f.y);
   }
   void main(){
    float h=st.y;
    vec2 q=vec2(st.x*6.,h*6.-time*2.6+phase);
    float a=n(q)+.42*n(q*2.5)+.17*n(q*5.);
    float x=abs(st.x-.62+h*.42+(a-.75)*(.09+h*.3));
    float core=1.-x*5.9-h*4.3+a*.53;
    float fire=smoothstep(.04,.48,core);
    float smoke=(1.-smoothstep(.02,.16+h*.23,x))*smoothstep(.03,.38,h)*(1.-h)*a*.52;
    gl_FragColor=vec4(mix(vec3(.087,.091,.097),vec3(4.,.5+core*.81,.045),fire),min(1.,smoke+fire)*smoothstep(0.,.05,h));
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`,
  });
  const batch = new T.InstancedMesh(
    new T.PlaneGeometry(),
    shader,
    fires.length,
  );
  fires.forEach((sprite, i) =>
    batch.setMatrixAt(
      i,
      new T.Matrix4().makeTranslation(
        ...sprite.position
          .clone()
          .add(V(-0.16, 1.11, 0))
          .toArray(),
      ),
    ),
  );
  scene.add(batch);
  return (t: number) => (shader.uniforms.time.value = t);
}
