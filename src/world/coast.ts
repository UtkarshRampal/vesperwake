import * as T from 'three'
import {V,PI,seeded} from '../utils/math.ts'
import {gates,items,sidePosts} from '../levels/orra.ts'
import type {Materials,View} from '../rendering/view.ts'
import {Effects} from '../rendering/effects.ts'
export function lathe(pts:number[][],n=24){
 return new T.LatheGeometry(pts.map(([r,y])=>new T.Vector2(r,y)),n)
}
export function coast(view:View,m:Materials,fx:Effects){
 const {scene}=view,rnd=seeded(37)
 const cube=new T.BoxGeometry(),spire=new T.ConeGeometry(.5,1,8),stick=new T.CylinderGeometry(.5,.5,1,12),twig=new T.PlaneGeometry()
 const batches=new Map<string,{g:T.BufferGeometry,m:T.Material,matrices:T.Matrix4[]}>()
 const put=(g:T.BufferGeometry,mat:T.Material,x:number,y:number,z:number,w=1,h=w,d=w,rz=0,ry=0,rx=0)=>{
  const key=g.uuid+mat.uuid
  if(!batches.has(key))batches.set(key,{g,m:mat,matrices:[]})
  batches.get(key)!.matrices.push(new T.Matrix4().compose(V(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz,'YXZ')),V(w,h,d)))
 }
 const block=(x:number,y:number,z:number,w:number,h:number,d:number,mat:T.Material=m.stone,rot=0)=>put(cube,mat,x,y,z,w,h,d,rot)
 const road=new T.PlaneGeometry(16,96,96,576)
 const uv=road.attributes.uv
 for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*4,uv.getY(i)*24)
 road.rotateX(-PI/2)
 const path=new T.Mesh(road,m.road);path.position.z=-42;path.receiveShadow=true;scene.add(path)
 for(let z=-88;z<6;z+=4)block(0,-2.12,z,15.8,4,4)
 const rubble=new T.IcosahedronGeometry(.5,4)
 const pos=rubble.attributes.position
 for(let i=0;i<pos.count;i++){
  const p=V().fromBufferAttribute(pos,i);p.multiplyScalar(1+.13*Math.sin(17*p.z+5*p.x)*Math.cos(14*p.y))
  pos.setXYZ(i,p.x,p.y,p.z)
 }
 rubble.computeVertexNormals()
 const slate=new T.MeshStandardMaterial({color:0x273038,roughness:.65,metalness:.35,normalMap:m.stone.normalMap})
 function tower(x:number,z:number,size:number,base:number){
  for(let j=0;j<4;j++){
   put(stick,m.stone,x,base+(j+.5)*size,z,size,size,size)
   put(stick,m.stone,x,base+j*size,z,size*1.13,size*.13,size*1.13)
  }
  for(let j=0;j<8;j++){
   const a=j*PI/4
   put(cube,m.stone,x+Math.cos(a)*size*.47,base+size*3.4,z+Math.sin(a)*size*.47,size*.19,size*1.7,size*.19,0,-a)
   put(spire,slate,x+Math.cos(a)*size*.47,base+size*4.6,z+Math.sin(a)*size*.47,size*.28,size*.8,size*.28)
  }
  put(spire,slate,x,base+size*5,z,size*1.24,size*2.55,size*1.24)
  put(stick,m.gold,x,base+size*6.25,z,size*.03,size*.51,size*.03)
 }
 function arch(x:number,z:number,r:number,y:number,thick:number){
   for(let j=0;j<21;j++){
    const a=PI*(j+.5)/21
    block(x+Math.cos(a)*r,y+Math.sin(a)*r,z,thick,r*.164,thick*1.35,m.stone,a)
   }
 }
 const bellGeo=lathe([[.02,0],[.57,0],[.59,.065],[.48,.18],[.36,.72],[.35,.94],[.28,1.03],[.07,1.07],[.07,1.2]])
 const ring=new T.TorusGeometry(.5,.028,7,32)
 function bell(x:number,y:number,z:number,a:number){
  put(bellGeo,m.gold,x,y,z,a)
  put(ring,m.gold,x,y+.1*a,z,1.1*a,1.1*a,1.1*a,0,0,PI/2)
  put(stick,m.iron,x,y,z,.11*a,.48*a,.11*a)
  put(stick,m.gold,x,y-.21*a,z,.19*a,.14*a,.19*a)
 }
 const lit=lathe([[.01,0],[.16,.045],[.105,.29],[.001,.55]],9)
 const bowl=lathe([[.03,0],[.14,.09],[.29,.22],[.3,.29],[.23,.29],[.01,.16]],12)
 function brazier(x:number,z:number){
   put(stick,m.iron,x,.63,z,.115,1.26,.115)
   for(const y of [.22,.92,1.14])put(stick,m.gold,x,y,z,.19,.055,.19)
   put(bowl,m.iron,x,1.15,z)
   put(lit,m.light,x,1.4,z,1)
   fx.glow(V(x,1.63,z),1.7,0xff7213,true)
 }
 for(const side of [-1,1]){
  for(const s of sidePosts){
   const x=side*7.35
   const height=rnd()>.51?2.3+rnd()*2.5:1.3
   block(x,height/2,-s,1,height,1)
   for(const [h,w] of [[.25,1.38],[.53,1.2],[height-.13,1.19],[height+.1,1.35]])block(x,h,-s,w,.21,w)
   if(height>3)put(spire,m.stone,x,height+.95,-s,1,1.8,1)
   if(s===5||s===29||s===46||s===71||s===81)brazier(side*6.28,-s)
  }
  for(let i=0;i<64;i++){
   const h=.38+rnd()*.55
   if(rnd()>.15)block(7.72*side,h/2,5-i*1.5,.55,h,1.49)
   const r=rnd()*.7+.15
   put(rubble,m.rock,side*(6.9+rnd()),.06,5-i*1.5,r,r*.72,r*1.3,rnd(),rnd())
  }
  for(let i=0;i<85;i++){
   const z=32-rnd()*176,x=(20+rnd()*74)*side,a=4+rnd()*17,h=rnd()**2*19+4
   put(rubble,m.rock,x,h*.12-5,z,a*1.6,h*1.6,a*1.7,rnd()*.48-.24,rnd()*5)
   if(i%11===0)tower(x,z,1.5+rnd()*3,h*.42-4)
  }
  for(let i=0;i<25;i++){
   const x=side*(10+rnd()*8),z=3-rnd()*99
   const h=1+rnd()*8
   put(rubble,m.rock,x,-2,z,5+rnd()*4,h*1.7,9,.1,rnd())
   if(i%3===0)continue
   const a=3+rnd()*8
   put(stick,m.iron,x,a*.5,z,.29,a,.29)
   for(let k=0;k<96;k++){
    const f=k/96,theta=k*2.4,rad=(1-f)*a*.125
    put(twig,m.pine,x+rad*Math.sin(theta),a*(.21+f*.84),z+rad*Math.cos(theta),rad*2+.7,rad*2.38+.7,1,0,theta,-.86)
   }
  }
 }
 for(const s of gates){
   for(const sign of [-1,1]){
    for(let y=0;y<7;y+=2)for(let i=0;i<2;i++)block(sign*(3.68+i*3),y+1,-s,3,2,2)
    for(let i=0;i<7;i++)block(sign*2.53,i+.5,-s,.82,1,2.6)
    tower(sign*7,-s,2.5,0)
    brazier(sign*3.18,-s+1.64)
    for(let i=0;i<4;i++)block(sign*4.2,7.8-i*1.25,-s+1.06,1.12,1.26,.08,m.red)
    block(sign*4.2,5.4,-s+1.12,.055,5.6,.045,m.gold)
    put(ring,m.gold,sign*4.2,5.4,-s+1.16,.75)
   }
   block(0,7,-s,5,2,2);block(0,8.15,-s,14,.32,2.35)
   arch(0,-s+1,2.53,3.45,.8)
   for(let x=-5;x<6;x+=1.4)block(x,8.6,-s,.85,.86,1.85)
 }
 const doors=gates.map(s=>{
   const group=new T.Group();group.position.set(0,2.5,-s);scene.add(group)
   for(let i=-5;i<=5;i++){
    const bar=new T.Mesh(new T.CylinderGeometry(.06,.094,5,6),m.iron)
    bar.position.x=i*.39;group.add(bar)
   }
   for(const i of [-1.7,0,1.7]){
    const tie=new T.Mesh(new T.BoxGeometry(4.4,.13,.16),m.gold);tie.position.y=i;group.add(tie)
   }
   return group
 })
 for(const {x,s,kind} of items){
  if(kind==='low'||kind==='high'){
    for(const i of [-1,1]){block(x+i*.83,1.26,-s,.27,2.52,.53);block(x+i*.83,.25,-s,.55,.5,.72)}
    arch(x,-s, .83,2.42,.31)
    bell(x,1.15,-s,1.12)
    block(x,2.54,-s,2,.22,.44,m.iron)
    block(x,.28,-s,1.6,.56,1)
    for(const off of kind==='low'?[0]:[-.13,.13])block(x+off,.29,-s+.512,.055,.33,.04,m.light)
  }
 }
 // The last court is open to the sea beneath a vaulted gallery.
 for(const sign of [-1,1]){
  for(let i=0;i<7;i++){
   const x=sign*7.4,z=-62-i*4.5
   put(stick,m.stone,x,4.5,z,1.28,9,1.28)
   for(const y of [.4,1,7.6,8])put(stick,m.stone,x,y,z,1.68,.46,1.68)
   if(i<3){block(x,8.82,z,1.7,1.32,5);block(sign*3.72,10.5,z,8.25,.57,4.5,slate,-sign*.4)}
  }
  tower(sign*5,-89,3.7,1);tower(sign*9.8,-93,2.9,-1)
  for(let i=0;i<6;i++)block(sign*2.55,i*3+1.5,-87,1.42,3,2)
  for(const i of [0,1,2])put(spire,slate,sign*(1.45+i),19,-87,1.02,5+i,1.02)
  brazier(sign*2.6,-84)
 }
 for(let i=0;i<3;i++)arch(0,-62-i*4.5,7.4,3.9,.72)
 arch(0,-87,2.5,14,1.3);put(spire,slate,0,19,-87,5.6,7,5.6)
 block(0,13.6,-87,5,.55,1,m.iron);bell(0,9.4,-87,3.5)
 block(0,.55,-86,1.6,1.1,1.4);put(stick,m.gold,0,5.36,-86,.056,8.55,.056)
 for(let i=0;i<1150;i++){
  const z=5-rnd()*94,x=(rnd()<.5?-1:1)*(4.8+2.75*rnd()),a=rnd()**2*.26+.02
  put(rubble,m.rock,x,.016,z,a,a*.48,a*1.4,.2,rnd()*5)
  if(i%3===0)for(let j=0;j<4;j++)put(spire,slate,x,.11,z,.065,.12+rnd()*.47,.07,rnd()-.5,rnd()*4)
 }
 for(const {g,m:mat,matrices} of batches.values()){
  const mesh=new T.InstancedMesh(g,mat,matrices.length)
  matrices.forEach((a,i)=>mesh.setMatrixAt(i,a))
  mesh.castShadow=mat!==m.pine&&mat!==m.light&&g!==rubble;mesh.receiveShadow=true
  scene.add(mesh)
 }
 return doors
}
