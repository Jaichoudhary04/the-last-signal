import test from 'node:test';
import assert from 'node:assert/strict';
import {freshSeal,sealTarget,sealLayer,applySeal,SEAL_ORDER,SEAL_RELAYS,KIT_SPOTS,hasKit} from '../src/orion-rules.js';
import {freshFlight,toggleFlight,stepFlight} from '../src/flight.js';
import {makePlatforms} from '../src/levels.js';
import {newTeam,applyTeamEvent} from '../src/session-rules.js';
import {freshEncounter,bossPose,applyPunch,applySpar,waveState,waveTouches,BOSS_HP} from '../src/combat-rules.js';

test('seal requires ordered relays and matching realities',()=>{
  const r=newTeam(3);r.boss=freshEncounter();r.boss.stage='seals';r.boss.hp=0;
  assert.equal(applySeal(r.boss,2).ok,false);
  for(const order of SEAL_ORDER)for(const id of order){
    assert.equal(sealTarget(r.boss),id);
    const s=SEAL_RELAYS[id],p={...s,layer:sealLayer(r.boss),id:'test'};
    assert.equal(applyTeamEvent(r,{type:'seal',id},{...p,layer:1-p.layer}).ok,false);
    assert.equal(applyTeamEvent(r,{type:'seal',id},p).ok,true);
  }
  assert.equal(r.finished,true);assert.equal(r.boss.phase,3);
});
test('punches require proximity and cooldown, then unlock seals',()=>{
  const boss=freshEncounter(),p={...bossPose(0),y:0};
  assert.equal(applyPunch(boss,{x:99,t:99,y:0}).ok,false);
  for(let i=0;i<10;i++){
    boss.clock=i*.7;Object.assign(p,bossPose(boss.clock),{y:0});
    assert.equal(applyPunch(boss,p).ok,true);
    assert.equal(applyPunch(boss,p).ok,false);
  }
  assert.equal(boss.hp,0);assert.equal(boss.stage,'seals');
});
test('friendly sparring respects range, shields and knockout',()=>{
  const a={x:0,t:0,y:0,layer:0},b={x:1,t:0,y:0,layer:0,health:100,guard:true};
  assert.equal(applySpar(a,b,1000).ok,true);assert.equal(b.health,100);
  b.guard=false;for(let i=1;i<=4;i++)assert.equal(applySpar(a,b,1000+i*700).ok,true);
  assert.equal(b.health,0);assert.equal(applySpar(a,{...b,x:10},5000).ok,false);
});
test('interference waves are telegraphed and can be flown over',()=>{
  const w=waveState(1),p={x:w.origin.x+w.radius,t:w.origin.t,y:0};
  assert.equal(waveState(.2).warning,true);assert.equal(waveTouches(p,1,BOSS_HP),true);
  assert.equal(waveTouches({...p,y:3},1,BOSS_HP),false);
});
test('equipment and flight require recovery, climb, descend and recharge',()=>{
  const r=newTeam(3),k=KIT_SPOTS[3];
  assert.equal(hasKit(r,3),false);
  assert.equal(applyTeamEvent(r,{type:'kit'},{...k,y:0,id:'test'}).ok,true);
  assert.equal(hasKit(r,3),true);
  const f=freshFlight(),b={x:0,t:110,y:0,vy:0,grounded:true},platforms=makePlatforms(3);
  assert.equal(toggleFlight(f,false),false);assert.equal(toggleFlight(f,true),true);
  for(let i=0;i<25;i++)stepFlight(f,b,b.y,.04,platforms,0,true,false);
  assert.ok(b.y>3);assert.ok(f.fuel<100);
  for(let i=0;i<30;i++)stepFlight(f,b,b.y,.04,platforms,0,false,true);
  assert.equal(f.active,false);assert.equal(b.y,0);
  const fuel=f.fuel;stepFlight(f,b,b.y,1,platforms,0,false,false);assert.ok(f.fuel>fuel);
});
