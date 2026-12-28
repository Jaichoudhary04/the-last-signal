import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {ArenaScene} from '../src/arena-scene.js';
import {OrionScene} from '../src/orion-scene.js';
import {Pilot} from '../src/player.js';
import {freshEncounter,fightPhase,waveState} from '../src/combat-rules.js';

test('arena, boss and equipped pilot update through fight and sealing',()=>{
  const scene=new THREE.Scene(),arena=new ArenaScene(scene),orion=new OrionScene(scene),pilot=new Pilot(scene);
  const run={level:3,boss:freshEncounter(),secrets:[]};
  for(const hp of [300,180,60]){
    run.boss.hp=hp;run.boss.clock+=1;
    arena.update(.016,run,true);orion.update(.016,run,true,'playing');
    pilot.update({x:0,t:110,y:0,grounded:true},0,.016,false,false,'cyan',false,true,true,true,.5,true,1);
    assert.ok(arena.root.visible&&orion.root.visible&&pilot.shield.visible&&pilot.suit.visible&&pilot.pack.visible);
    assert.ok(orion.core.position.toArray().every(Number.isFinite));
  }
  assert.deepEqual([300,180,60].map(fightPhase),[1,2,3]);
  assert.ok(waveState(1,60).radius>waveState(1,300).radius);
  run.boss.stage='seals';run.boss.hp=0;orion.update(.016,run,true,'playing');
  assert.ok(orion.relays.every(r=>r.p.visible));
  arena.update(.016,run,false);assert.equal(arena.root.visible,false);
});
