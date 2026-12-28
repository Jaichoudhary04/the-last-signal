import * as THREE from 'three';
import {ARENA_PLATFORMS,waveState} from './combat-rules.js';
export class ArenaScene {
  constructor(scene){
    this.root=new THREE.Group();scene.add(this.root);this.root.visible=false;this.age=0;
    const mat=(color,em=0,p=0)=>new THREE.MeshStandardMaterial({color,emissive:em,emissiveIntensity:p,metalness:.65,roughness:.35});
    const steel=mat(0x23394e),dark=mat(0x10192c),cyan=mat(0x55eaff,0x13b6ed,2.5),violet=mat(0xb38aff,0x7333ee,2),gold=mat(0xffbd76,0xff7733,1.6);
    const mesh=(geo,m,x,y,z)=>{const o=new THREE.Mesh(geo,m);o.position.set(x,y,z);this.root.add(o);return o;};
    const box=(m,x,y,z,a,b,c)=>mesh(new THREE.BoxGeometry(a,b,c),m,x,y,z);
    const ring=(m,x,y,z,r,t)=>{const o=mesh(new THREE.TorusGeometry(r,t,8,96),m,x,y,z);o.rotation.x=Math.PI/2;return o;};
    for(const p of ARENA_PLATFORMS){
      const x=(p.x0+p.x1)/2,t=(p.t0+p.t1)/2,w=p.x1-p.x0,d=p.t1-p.t0;
      box(steel,x,p.y-.28,-t,w,.55,d);
      box(dark,x,p.y-.59,-t,w+.15,.1,d+.15);
      box(cyan,x,p.y-.1,-t+d/2,w,.045,.035);
      box(violet,x,p.y-.1,-t-d/2,w,.045,.035);
    }
    for(let i=-14;i<=14;i+=2)box(dark,i,.005,-116,.025,.012,31.8);
    for(let t=102;t<=130;t+=2)box(dark,0,.006,-t,31.8,.012,.025);
    for(const r of [3,7,14])ring(r===7?violet:cyan,0,.025,-116,r,.025);
    for(let i=0;i<12;i++){
      const a=i*Math.PI/6,x=Math.sin(a)*17,t=116+Math.cos(a)*17;
      box(dark,x,3.4,-t,.7,7,.7);
      box(i%3===0?gold:cyan,x,3.8,-t,.76,4.8,.76);
      box(steel,x,7.2,-t,1.15,.45,1.15);
    }
    ring(violet,0,7.6,-116,17,.075);
    ring(cyan,0,9,-116,19,.035);
    this.wave=ring(cyan,0,.12,-116,1,.055);
    this.wave.material=new THREE.MeshBasicMaterial({color:0x76eaff,transparent:true,opacity:.65,depthWrite:false});
    this.warn=ring(gold,0,.08,-116,1,.045);
    this.blast=ring(violet,0,.22,-116,1,.1);
    this.sparks=[];
    for(let i=0;i<48;i++){
      const a=i*2.39996;
      this.sparks.push(mesh(new THREE.OctahedronGeometry(.07),i%2?cyan:violet,0,0,0));
      this.sparks[i].userData.a=a;
    }
  }
  update(dt,run,active){
    if(!active){this.root.visible=false;this.age=0;return;}
    this.root.visible=true;this.age+=dt;
    const fight=run.boss?.stage==='fight',w=waveState(run.boss?.clock||0,run.boss?.hp);
    this.wave.visible=fight&&!w.warning;this.warn.visible=fight&&w.warning;
    this.wave.position.set(w.origin.x,.12,-w.origin.t);this.wave.scale.setScalar(Math.max(.01,w.radius));
    this.warn.position.set(w.origin.x,.08,-w.origin.t);this.warn.scale.setScalar(1+(run.boss.clock%3.6)*2);
    this.blast.visible=this.age<2.6;this.blast.scale.setScalar(1+this.age*10);
    this.sparks.forEach(o=>{
      o.visible=this.age<2.6;
      if(o.visible){const a=o.userData.a,d=this.age*7;o.position.set(Math.cos(a)*d,1+Math.sin(a*3)*this.age*2,-116+Math.sin(a)*d);}
    });
  }
}
