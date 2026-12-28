import {randomInt,randomUUID} from 'node:crypto';
import {newTeam,applyTeamEvent} from '../src/session-rules.js';
import {LEVELS} from '../src/levels.js';
import {ARENA_SPAWN,applySpar,damagePlayer,waveState,waveTouches} from '../src/combat-rules.js';
const alphabet='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export class RoomService {
  constructor(){this.rooms=new Map();}
  code(){let c;do{c=Array.from({length:5},()=>alphabet[randomInt(alphabet.length)]).join('');}while(this.rooms.has(c));return c;}
  add(room,name) {
    const id=randomUUID(),ticket=randomUUID(),cp=room.state?.checkpoint||0;
    const spawn=room.state?.boss?ARENA_SPAWN:{x:0,t:[4,44,91][cp]||4,y:0};
    const player={id,ticket,name:String(name||'Explorer').replace(/[<>]/g,'').trim().slice(0,18)||'Explorer',...spawn,layer:0,yaw:0,moving:false,health:100,ko:0,online:false,streams:new Set(),seen:Date.now()};
    room.players.set(id,player);return player;
  }
  snapshot(r) {
    const now=Date.now();
    if(r.state) {
      if(!r.state.finished)r.state.elapsed=(now-r.startedAt)/1000;
      if(r.state.boss?.stage==='fight'&&r.bossStartedAt)r.state.boss.clock=Math.max(0,(now-r.bossStartedAt)/1000);
      if(r.syncUntil) {
        r.state.sync=Math.max(0,(r.syncUntil-now)/1000);
        if(!r.state.sync&&!r.state.finished){r.state.nodes.pop();r.syncUntil=0;r.dirty=true;}
      }
    }
    r.pings=r.pings.filter(p=>now-p.at<7000);
    return {code:r.code,host:r.host,status:r.status,friendly:r.friendly!==false,state:r.state?structuredClone(r.state):null,
      players:[...r.players.values()].map(({id,name,x,t,y,layer,yaw,moving,online,health,ko,guard,dodge,punch,hand,armor,flying,pack})=>({id,name,x,t,y,layer,yaw,moving,online,health,ko,guard,dodge,punch,hand,armor,flying,pack})),pings:r.pings};
  }
  recover(r,p){
    const spawn=r.state?.boss?ARENA_SPAWN:{x:0,t:[4,44,91][r.state?.checkpoint||0]||4,y:0};
    Object.assign(p,spawn,{layer:0,health:100,ko:(p.ko||0)+1,guard:false,dodge:false,lastWave:-1});r.dirty=true;
  }
  armored(r){return !!r.state?.boss||r.state?.kits?.includes(2)||r.state?.secrets?.includes('kit-2');}
  request(data) {
    const {op}=data;
    if(op==='host') {
      const code=this.code(),r={code,host:'',status:'lobby',players:new Map(),state:null,pings:[],dirty:true,created:Date.now()};
      const p=this.add(r,data.name);r.host=p.id;this.rooms.set(code,r);
      return {ok:true,session:{code,id:p.id,ticket:p.ticket},room:this.snapshot(r)};
    }
    const r=this.rooms.get(String(data.code||'').toUpperCase());
    if(!r)return {ok:false,message:'Lobby not found. Check the five-character code.'};
    if(op==='join') {
      let p=[...r.players.values()].find(p=>p.ticket===data.ticket&&p.id===data.id);
      if(!p){if(r.players.size>=4)return {ok:false,message:'Lobby is full.'};p=this.add(r,data.name);}
      p.seen=Date.now();r.dirty=true;
      return {ok:true,session:{code:r.code,id:p.id,ticket:p.ticket},room:this.snapshot(r)};
    }
    const p=r.players.get(data.id);
    if(!p||p.ticket!==data.ticket)return {ok:false,message:'Session ended. Join the lobby again.'};
    p.seen=Date.now();
    if(op==='friendly'&&r.status==='lobby'&&p.id===r.host){r.friendly=data.enabled!==false;r.dirty=true;return {ok:true,room:this.snapshot(r)};}
    if(op==='leave') {
      for(const stream of p.streams)stream.end();
      r.players.delete(p.id);
      if(r.host===p.id)r.host=r.players.keys().next().value||'';
      if(!r.players.size)this.rooms.delete(r.code);else r.dirty=true;
      return {ok:true};
    }
    if(op==='move'&&r.status==='playing') {
      for(const k of ['x','t','y','yaw'])if(Number.isFinite(data[k]))p[k]=data[k];
      p.layer=data.layer===1?1:0;p.moving=!!data.moving;
      for(const k of ['guard','dodge','armor','flying','pack'])p[k]=!!data[k];
      p.punch=Math.max(0,Math.min(1,Number(data.punch)||0));p.hand=data.hand===1?1:0;
      r.dirty=true;return {ok:true};
    }
    if(op==='start'||op==='next') {
      if(p.id!==r.host)return {ok:false,message:'Only the host can advance the lobby.'};
      if(op==='start'&&(r.status!=='lobby'||[...r.players.values()].filter(p=>p.online).length<2))return {ok:false,message:'Wait for at least two connected explorers.'};
      if(op==='next'&&(!r.state?.finished||r.state.level>=3))return {ok:false,message:'Finish this district first.'};
      const level=op==='start'?0:r.state.level+1;
      const kits=op==='next'?[...new Set([...(r.state.kits||[]),...r.state.secrets.filter(s=>s.startsWith('kit-')).map(s=>Number(s.slice(4)))])]:[];
      r.state=newTeam(level);r.state.kits=kits;r.status='playing';r.startedAt=Date.now();r.syncUntil=0;r.pings=[];
      let i=0;for(const q of r.players.values()){q.x=(i++-1.5)*.7;q.t=4;q.y=0;q.layer=0;q.yaw=0;q.moving=false;}
      r.dirty=true;return {ok:true,room:this.snapshot(r)};
    }
    if(op==='ping'&&r.status==='playing') {
      r.pings=r.pings.filter(a=>a.id!==p.id);
      r.pings.push({id:p.id,name:p.name,x:p.x,t:p.t,y:p.y,layer:p.layer,at:Date.now()});
      r.dirty=true;return {ok:true};
    }
    if(op==='event'&&r.status==='playing') {
      this.snapshot(r);
      const e=data.event||{};
      if(e.type==='spar'){
        const q=r.players.get(e.id);
        if(r.friendly===false||!q||q===p||!q.online||r.state.finished)return {ok:false,message:'Friendly sparring unavailable'};
        const result=applySpar(p,q,Date.now(),this.armored(r));
        if(result.knocked)this.recover(r,q);
        r.dirty=true;return {...result,room:this.snapshot(r)};
      }
      if(e.type==='recover'){
        this.recover(r,p);return {ok:true,room:this.snapshot(r)};
      }
      if(e.type==='wave'){
        const b=r.state.boss,w=b&&waveState(b.clock,b.hp);
        if(!b||b.stage!=='fight'||!waveTouches(p,b.clock,b.hp,1.6)||p.lastWave===w.index)return {ok:false,message:'Wave already passed'};
        p.lastWave=w.index;
        const knocked=damagePlayer(p,18,this.armored(r),p.guard||p.dodge);
        if(knocked)this.recover(r,p);
        r.dirty=true;return {ok:true,room:this.snapshot(r)};
      }
      const result=applyTeamEvent(r.state,data.event||{},p);
      if(result.ok&&data.event.type==='decision'){
        r.syncUntil=0;r.bossStartedAt=Date.now()+2600;
        let i=0;for(const q of r.players.values()){
          Object.assign(q,ARENA_SPAWN,{x:(i++-1.5)*.8,layer:0,yaw:0,moving:false,lastPunch:-10,lastWave:-1,health:100,guard:false,dodge:false});
        }
      }
      if(result.ok&&data.event.type==='node'&&r.state.level===3&&r.state.nodes.length===LEVELS[3].nodes.length)r.syncUntil=Date.now()+45000;
      if(result.ok&&r.state.finished)r.syncUntil=0;
      r.dirty=true;return {...result,room:this.snapshot(r)};
    }
    return {ok:false,message:'Action unavailable.'};
  }
  connect(code,id,ticket,res) {
    const r=this.rooms.get(code),p=r?.players.get(id);
    if(!p||p.ticket!==ticket)return false;
    res.writeHead(200,{'Content-Type':'text/event-stream','Cache-Control':'no-cache','Connection':'keep-alive'});
    p.streams.add(res);p.online=true;p.seen=Date.now();r.dirty=true;
    res.write('data: '+JSON.stringify(this.snapshot(r))+'\n\n');
    res.on('close',()=>{p.streams.delete(res);p.online=p.streams.size>0;p.seen=Date.now();r.dirty=true;});
    return true;
  }
  tick() {
    const now=Date.now();
    for(const [code,r] of this.rooms) {
      const before=r.state?.nodes.length,snap=this.snapshot(r);
      if(r.state?.boss?.stage==='fight'&&r.bossStartedAt)r.dirty=true;
      if(before!==r.state?.nodes.length)r.dirty=true;
      for(const [id,p] of r.players)if(!p.online&&now-p.seen>30*60*1000){r.players.delete(id);r.dirty=true;}
      if(!r.players.size){this.rooms.delete(code);continue;}
      if(!r.players.has(r.host)){r.host=r.players.keys().next().value;r.dirty=true;}
      if(r.dirty) {
        const msg='data: '+JSON.stringify(snap)+'\n\n';
        for(const p of r.players.values())for(const stream of p.streams)stream.write(msg);
        r.dirty=false;
      }
    }
  }
}

