export const BOSS_HP=300;
export const PUNCH_COOLDOWN=.65;
export function fightPhase(hp){return hp>200?1:hp>100?2:3;}
export const ARENA_SPAWN={x:0,t:104,y:0};
export const ARENA_PLATFORMS=[
  {x0:-16,x1:16,t0:100,t1:132,y:0,layer:-1},
  {x0:-12,x1:-6,t0:113,t1:119,y:1.1,layer:-1},
  {x0:6,x1:12,t0:113,t1:119,y:1.1,layer:-1},
  {x0:-3,x1:3,t0:122,t1:126,y:1.1,layer:-1}
];
export function freshEncounter(){return {phase:0,step:0,stage:'fight',hp:BOSS_HP,clock:0};}
export function bossPose(clock){
  const a=clock*.68;
  return {x:Math.sin(a)*7,t:117+Math.cos(a*.83)*4,y:2.1+(Math.sin(a*1.4)+1)*.8};
}
export function punchInRange(p,clock){
  const b=bossPose(clock);
  return Math.hypot(p.x-b.x,p.t-b.t)<2.65&&Math.abs((p.y+1.25)-b.y)<2.6;
}
export function applyPunch(boss,player){
  if(!boss||boss.stage!=='fight')return {ok:false,message:'Fight is over'};
  if(boss.clock-(player.lastPunch??-10)<PUNCH_COOLDOWN)return {ok:false,message:'Punch cooling down'};
  player.lastPunch=boss.clock;
  if(!punchInRange(player,boss.clock))return {ok:false,message:'Out of range'};
  boss.hp=Math.max(0,boss.hp-30);
  if(!boss.hp)boss.stage='seals';
  return {ok:true,message:boss.hp?'ORION hit':'ORION subdued · activate the three seals'};
}
export function freshCombat(){return {health:100,guard:false,punchAge:99,lastPunch:-10,hand:0,wave:-1,invuln:0,dodge:0,dodgeCd:0,ko:0};}
export function waveState(clock,hp=BOSS_HP){
  const period=3.6,index=Math.floor(clock/period),age=clock-index*period;
  const phase=fightPhase(hp),warning=.8-(phase-1)*.1;
  return {index,phase,age,warning:age<warning,radius:Math.max(0,(age-warning)*(5.8+(phase-1))),origin:bossPose(index*period)};
}
export function waveTouches(p,clock,hp,tolerance=.9){
  const w=waveState(clock,hp),d=Math.hypot(p.x-w.origin.x,p.t-w.origin.t);
  return !w.warning&&p.y<1.75&&Math.abs(d-w.radius)<tolerance;
}
export function damagePlayer(p,amount,armored=false,guard=false){
  p.health=Math.max(0,(p.health??100)-(guard?0:Math.round(amount*(armored?.7:1))));
  return p.health===0;
}
export function sparInRange(a,b){
  return a.layer===b.layer&&Math.hypot(a.x-b.x,a.t-b.t)<2.65&&Math.abs(a.y-b.y)<1.8;
}
export function applySpar(a,b,now,armored=false){
  if(!sparInRange(a,b))return {ok:false,message:'Move closer to your teammate'};
  if(now-(a.lastSpar??0)<PUNCH_COOLDOWN*1000)return {ok:false,message:'Punch cooling down'};
  a.lastSpar=now;
  const knocked=damagePlayer(b,25,armored,b.guard||b.dodge);
  return {ok:true,knocked,message:knocked?'Teammate knocked out':b.guard||b.dodge?'Punch blocked':'Sparring hit'};
}
