import {View,materials} from './rendering/view.ts'
import {Effects} from './rendering/effects.ts'
import {coast} from './world/coast.ts'
import {rig} from './characters/rig.ts'
import {Pose} from './animation/pose.ts'
import {V} from './utils/math.ts'
const m=await materials(()=>{})
const v=new View(m),fx=new Effects(v.scene)
coast(v,m,fx)
const a=rig(m,'iven'),b=rig(m,'watch')
b.root.position.z=-9;b.root.rotation.y=Math.PI
v.scene.add(a.root,b.root)
const pose=new Pose(),pose2=new Pose()
v.camera.position.set(.7,2.45,3.95);v.camera.lookAt(.35,1.35,-2)
v.renderer.setAnimationLoop(t=>{pose.update(a,t*.001,1/60,0,'idle',0,0,0,true,0);pose2.update(b,t*.001,1/60,0,'idle',0,0,0,true,0);fx.update(t*.001,1/60,V(),1);v.render(V())})
