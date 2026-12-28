import {BOSS_HP,fightPhase} from './combat-rules.js';
export class CombatHUD {
  constructor(){
    this.el=document.createElement('div');this.el.id='combat-hud';this.el.hidden=true;
    this.el.innerHTML='<div class="combat-boss" hidden><div class="combat-caption"><b>ORION</b><span class="boss-value"></span></div><div class="combat-track"><i></i></div></div>'+
      '<div class="combat-status"><div class="combat-caption"><b>SUIT INTEGRITY</b><span class="health-value"></span></div><div class="combat-track"><i></i></div><small class="combat-hint"></small></div>';
    document.body.append(this.el);this.boss=this.el.querySelector('.combat-boss');this.status=this.el.querySelector('.combat-status');
  }
  update(game){
    const ready=game.screen==='playing'&&game.combatAvailable(),c=game.combat,b=game.run.boss;
    this.el.hidden=!ready;if(!ready)return;
    this.boss.hidden=!b;
    if(b){
      const hp=b.hp??0;this.boss.querySelector('.boss-value').textContent=b.stage==='fight'?'PHASE '+fightPhase(hp)+' · '+Math.ceil(hp)+' / '+BOSS_HP:'SEALS '+b.phase+' / 3';
      this.boss.querySelector('i').style.width=(b.stage==='fight'?hp/BOSS_HP*100:b.phase/3*100)+'%';
    }
    this.status.querySelector('.health-value').textContent=Math.ceil(c.health)+'%';
    this.status.querySelector('i').style.width=c.health+'%';
    this.status.querySelector('.combat-hint').textContent=c.guard?'SHIELD ACTIVE':game.touch?.enabled?'PUNCH · SHIELD · DODGE':'K PUNCH · L SHIELD · R DODGE';
  }
}
