import {clamp,mix,PI,approach} from '../utils/math.ts'
import type {Rig} from '../characters/rig.ts'
export type Action='idle'|'light'|'heavy'|'roll'|'guard'|'stun'|'dead'|'use'|'throw'
export class Pose{
 phase=0;speed=0;cloak=0
 update(r:Rig,t:number,dt:number,speed:number,action:Action,u:number,combo:number,vy:number,ground:boolean,land:number){
   this.speed=approach(this.speed,speed,dt*10)
   const run=clamp(this.speed/6,0,1),walk=clamp(this.speed/2,0,1)
   this.phase+=dt*(5+run*7)
   const swing=Math.sin(this.phase),lift=Math.cos(this.phase),breath=Math.sin(3*t)*.012
   const dead=action==='dead'?clamp(u,0,1):0,roll=action==='roll'?u:0,stun=action==='stun'?Math.sin(u*PI):0
   const heavy=action==='heavy',hit=action==='light'||heavy,guard=action==='guard'
   const wind=hit?clamp(u/.33,0,1):0,cut=hit?clamp((u-.33)/.22,0,1):0
   const attack=wind*(1-clamp((u-.62)/.38,0,1))
   const side=combo%2?-1:1,duck=Math.sin(roll*PI),air=ground?0:1
   const ease=1-Math.exp(-dt*22)
   const rot=(b:Rig['hip'],x:number,y=0,z=0)=>b.rotation.set(mix(b.rotation.x,x,ease),mix(b.rotation.y,y,ease),mix(b.rotation.z,z,ease),'YXZ')
   r.hip.position.y=.94+breath-Math.abs(lift)*.057*walk-.16*land/.22-.78*dead-.4*duck-.09*attack
   r.hip.rotation.x=-roll*2*PI+dead*1.57
   rot(r.back,-.22*run-.15*attack+.45*stun-.3*duck, .14*swing*walk+side*attack*(-.9+cut*1.85),stun*.22)
   rot(r.head,.16*run-.25*stun-.23*dead,-r.back.rotation.y*.52)
   for(let i=0;i<2;i++){
    const s=i?1:-1,{thigh,knee,foot}=r.legs[i],{arm,elbow,hand}=r.arms[i]
    const bend=walk*Math.max(0,lift*s)*(.68+.8*run)
    rot(thigh, .1+s*swing*walk*(.44+.34*run)+bend*.48+air*(i?.79:.22)+duck*1.06+land+attack*.29,0,s*.082)
    rot(knee,-.18-bend-air*(i?.7:1.13)-duck*1.25-land*1.65-.35*attack)
    rot(foot,.08+bend*.45-.21*s*swing*walk)
    let a=-.12-s*swing*walk*.56,b=.34+run*.59,z=.12*s,y=0
    if(!i&&guard){a=.91;b=1.55;z=-.34;y=-.87}
    if(i){
      a=-.09-swing*walk*.2;b=.31+run*.32;z=.2
      if(guard){a=.86;b=.42;z=.4;y=.62}
      if(hit){
       a=mix(a,heavy?2.7-cut*1.92:1.16-.25*cut,attack)
       b=mix(b,.38,attack);z+=attack*.36
       y=side*(-1.29+2.48*cut)*attack
      }
      if(action==='throw'||action==='use')a+=Math.sin(PI*u)*2.38
    }
    rot(arm,a+duck*.8-stun*.71,y,z+stun*s*.51);rot(elbow,b+duck*.84);rot(hand,0)
   }
   rot(r.blade,guard?1.08:mix(-2.57,-.15,attack),0,guard?.56:-.25)
   r.metal.emissive.setHex(stun>.2?0x9e2608:hit&&u<.38&&r.role!=='iven'?0x922008:0)
   this.cloak=approach(this.cloak,run+duck+air*.37,dt*6)
   const pos=r.cape.geometry.attributes.position
   for(let i=0;i<pos.count;i++){
    const k=Math.floor(i/17)/18,f=(i%17)/8-1,edge=k*k
    const length=r.role==='watch'?.69:1.23
    pos.setXYZ(i,f*(.205+.215*k)+edge*(.17*Math.sin(3*t+3*f-k*4)-.14),.441-k*length*(1-.33*this.cloak)+edge*(.077*Math.sin(i*34.8)+.051*Math.sin(6*t+f*4)),.148+k*(.24+this.cloak*.94)+.044*Math.cos(f*16+3*k+t*3)+.085*edge*Math.cos(4*t+f*5))
   }
   pos.needsUpdate=true;r.cape.geometry.computeVertexNormals()
 }
}
