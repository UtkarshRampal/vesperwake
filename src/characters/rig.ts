import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {lathe} from '../world/coast.ts'
import {V,PI} from '../utils/math.ts'
import type {Materials} from '../rendering/view.ts'
export type Role='iven'|'watch'|'knocker'|'maud'|'pell'
export function rig(m:Materials,role:Role){
 const hero=role==='iven',boss=role==='maud'||role==='knocker'
 const root=new T.Group()
 const bones:T.Bone[]=[]
 function joint(name:string,parent:T.Object3D,x:number,y:number,z=0){
  const b=new T.Bone();b.name=name;b.position.set(x,y,z);parent.add(b);bones.push(b);return b
 }
 const hip=joint('hips',root,0,.94),back=joint('spine',hip,0,.11),head=joint('helm',back,0,.47)
 const legs=[],arms=[]
 for(const s of [-1,1]){
  const thigh=joint('thigh'+s,hip,s*.12,0)
  const knee=joint('knee'+s,thigh,0,-.43,-.03)
  const foot=joint('foot'+s,knee,0,-.4,.03)
  const arm=joint('arm'+s,back,.287*s,.38)
  const elbow=joint('elbow'+s,arm,0,-.32)
  const hand=joint('hand'+s,elbow,0,-.32)
  legs.push({thigh,knee,foot});arms.push({arm,elbow,hand})
 }
 const blade=joint('sword',arms[1].hand,0,-.056,-.022)
 root.updateMatrixWorld(true)
 const skeleton=new T.Skeleton(bones)
 const cloth=m.red.clone(),metal=m.steel.clone(),trim=m.gold.clone(),black=m.iron.clone()
 if(!hero){
  cloth.color.setHex(role==='pell'?0x406251:role==='maud'?0x241432:0x183f47)
  metal.color.setHex(role==='knocker'?0xc28b56:role==='pell'?0x98826d:0x829195)
  trim.color.setHex(boss?0xfac175:0x9e8872)
 }
 const eye=new T.MeshBasicMaterial({color:hero?0x0c0a09:role==='pell'?0xffdd7b:0xff5414})
 const mats:T.Material[]=[cloth,metal,trim,black,eye]
 const parts:T.BufferGeometry[][]=mats.map(()=>[])
 function shape(b:T.Bone,mat:T.Material,g:T.BufferGeometry,x=0,y=0,z=0,rx=0,ry=0,rz=0,blend=0){
  g=g.index?g.toNonIndexed():g
  g.rotateX(rx);g.rotateY(ry);g.rotateZ(rz);g.translate(x,y,z)
  const idx=[],wt=[],pos=g.attributes.position
  for(let i=0;i<pos.count;i++){
    const w=blend?T.MathUtils.smoothstep(pos.getY(i),-blend,blend)*.5:0
    idx.push(bones.indexOf(b),Math.max(0,bones.indexOf(b.parent as T.Bone)),0,0);wt.push(1-w,w,0,0)
  }
  g.setAttribute('skinIndex',new T.Uint16BufferAttribute(idx,4));g.setAttribute('skinWeight',new T.Float32BufferAttribute(wt,4))
  g.applyMatrix4(b.matrixWorld);parts[mats.indexOf(mat)].push(g)
 }
 function shell(b:T.Bone,mat:T.Material,pts:number[][],d=1,z=0,blend=0){
   shape(b,mat,lathe(pts,16).scale(1,1,d),0,0,z,0,0,0,blend)
 }
 function orb(b:T.Bone,mat:T.Material,x:number,y:number,z:number,w:number,h:number,d:number){
  shape(b,mat,new T.SphereGeometry(1,12,9).scale(w,h,d),x,y,z)
 }
 function rim(b:T.Bone,mat:T.Material,y:number,r:number,d=1,w=.01,z=0){
  shape(b,mat,new T.TorusGeometry(r,w,6,20).scale(1,d,1),0,y,z,PI/2)
 }
 shell(hip,cloth,[[.27,-.32],[.31,-.32],[.225,.04],[.16,.2]],.76)
 for(let i=0;i<4;i++){
  const y=-.174+i*.061,r=.272-i*.016
  shell(hip,metal,[[r-.018,y],[r,y],[r-.027,y+.089]],.73)
  rim(hip,i===0?trim:black,y,r,.73,.006)
 }
 shell(back,black,[[.215,-.11],[.195,.1],[.28,.35],[.22,.43],[.08,.48]],.7,0,.15)
 shell(back,metal,[[.21,0],[.213,.14],[.28,.29],[.267,.39],[.11,.46]],.78,-.015)
 for(const y of [.025,.078])rim(back,trim,y,.216,.82,.012)
 for(const side of [-1,1]){
  shape(back,trim,new T.CylinderGeometry(.01,.006,.31,6),side*.082,.237,-.203,-.16,0,-side*.49)
  orb(back,trim,side*.174,.382,-.14,.048,.05,.02)
 }
 orb(back,trim,0,.134,-.184,.056,.065,.019)
 shell(back,cloth,[[.21,.384],[.235,.425],[.18,.51],[.105,.55]],.95)
 for(let j=0;j<3;j++)rim(back,cloth,.428+j*.024,.212-j*.015,.93,.018)
 // Flared bevor, visor slit, crown rib and rivets.
 shell(head,metal,[[.107,-.033],[.154,.017],[.135,.14],[.124,.232],[.081,.283],[.01,.304]],1.13)
 shell(head,black,[[.113,.007],[.137,.095],[.14,.16],[.12,.18]],1.28,-.023)
 shell(head,metal,[[.093,-.01],[.138,.08],[.141,.131]],1.32,-.032)
 shell(head,metal,[[.152,.164],[.145,.202],[.104,.268],[.054,.301],[.001,.312]],1.26,-.016)
 rim(head,trim,.166,.151,1.25,.007,-.016);rim(head,trim,.012,.155,1.12,.007)
 shape(head,trim,new T.TorusGeometry(.159,.009,6,24,PI).scale(1.14,1,1),0,.154,0,0,PI/2)
 for(let j=-3;j<=3;j++){
   orb(head,trim,j*.036,.192,-.198+j*j*.0056,.006,.006,.006)
   if(j)orb(head,black,j*.021,.089,-.216+j*j*.002,.005,.021,.005)
 }
 for(const side of [-1,1]){
   orb(head,eye,side*.055,.148,-.188,.047,.009,.01)
   orb(head,trim,side*.143,.15,0,.014,.047,.047)
 }
 if(boss){
  for(let j=0;j<10;j++){
   const a=PI*j*.2
   if(role==='maud')shape(head,trim,new T.ConeGeometry(.037,.18+.13*Math.abs(Math.cos(a)),6),.139*Math.sin(a),.312,.14*Math.cos(a),Math.cos(a)*.4,0,-Math.sin(a)*.4)
   else shape(head,trim,new T.TorusGeometry(.171,.012,6,18),0,.12,.01,0,a,0)
  }
 }
 for(let i=0;i<2;i++){
   const {thigh,knee,foot}=legs[i],{arm,elbow,hand}=arms[i],s=i?1:-1
   shell(thigh,black,[[.091,-.47],[.118,-.24],[.115,.04]],.95,0,.09)
   for(let j=0;j<3;j++)rim(thigh,metal,-.29+j*.055,.114,1,.015)
   shell(knee,metal,[[.073,-.425],[.068,-.334],[.103,-.13],[.09,.07]],1.07,0,.1)
   orb(knee,metal,0,-.012,-.078,.109,.126,.061);orb(knee,trim,0,-.014,-.136,.035,.052,.008)
   rim(knee,trim,-.11,.099,1.11);rim(knee,black,-.323,.077,1.07,.02)
   orb(foot,black,0,-.044,-.045,.098,.077,.175)
   orb(foot,metal,0,-.047,-.139,.101,.057,.113)
   for(let j=0;j<3;j++)rim(foot,metal,j*.03-.015,.092,1.14,.012)
   shell(arm,black,[[.076,-.36],[.097,-.14],[.105,.045]],.94,0,.085)
   for(let j=0;j<4;j++){
    const y=-.163+j*.049,r=(.109+j*.012)*(boss?1.19:1)
    shell(arm,metal,[[r-.02,y],[r,y],[r-.008,y+.058],[.055,y+.101],[.003,y+.12]],1.13)
    rim(arm,trim,y,r,1.13,.006)
   }
   orb(arm,trim,s*.145,.018,0,.025,.046,.046)
   orb(elbow,black,0,0,0,.088,.095,.089)
   shell(elbow,metal,[[.065,-.304],[.079,-.174],[.098,-.046],[.065,.012]],1.05,0,.078)
   for(const y of [-.27,-.225,-.061])rim(elbow,trim,y,y<-.1?.073:.098,1.05,.008)
   orb(hand,black,0,-.041,0,.071,.091,.076)
   for(let j=0;j<4;j++)orb(hand,metal,-.02*s,-.093,j*.031-.052,.057,.037,.019)
 }
 if(role!=='pell'){
  shell(blade,black,[[.02,-.21],[.026,.23]])
  for(let j=0;j<7;j++)rim(blade,trim,.04*j-.13,.025,1,.004)
  orb(blade,trim,0,-.21,0,.046,.061,.046)
  shape(blade,trim,new T.CylinderGeometry(.024,.024,.42,6),0,.17,0,0,0,PI/2)
  orb(blade,trim,0,.176,0,.059,.067,.052)
  if(role==='knocker'){
    shell(blade,trim,[[.03,.2],[.03,1.02]])
    shape(blade,metal,new T.CylinderGeometry(.17,.17,.56,8),0,.95,0,PI/2)
    for(const z of [-.25,.25])shape(blade,trim,new T.CylinderGeometry(.19,.19,.06,8),0,.95,z,PI/2)
  }else{
    shape(blade,metal,lathe([[.04,.17],[.061,.24],[.046,1.13],[.001,1.32]],4).scale(1,1,.48))
    shape(blade,trim,new T.CylinderGeometry(.004,.01,.93,5),0,.666,0)
  }
 }
 const mesh=new T.SkinnedMesh(mergeGeometries(parts.map(arr=>mergeGeometries(arr)),true),mats)
 root.add(mesh);mesh.bind(skeleton);mesh.castShadow=true;mesh.receiveShadow=true;mesh.frustumCulled=false
 const cape=new T.Mesh(new T.PlaneGeometry(1,1,16,18),cloth)
 cape.castShadow=true;back.add(cape)
 return {root,mesh,bones,hip,head,back,arms,legs,blade,cape,metal,role}
}
export type Rig=ReturnType<typeof rig>

