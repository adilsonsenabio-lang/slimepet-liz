import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {runInThisContext} from 'node:vm';

const evolutionSource=readFileSync(new URL('../src/evolution.js',import.meta.url),'utf8');
const {FORMS,normalize,choices,open,select,credit,mixedForm}=runInThisContext(evolutionSource+'\nEvolution');
const today='2026-11-30', tomorrow='2026-12-01';
const wheel=['natureza','docura','agua','afeto','sonho','aventura'];
const saved=(data={})=>normalize({stage:'bebe',...data},today);
const roundTrip=value=>normalize(JSON.parse(JSON.stringify(value)),today);

test('manifesto de 19 formas e IDs mistos canônicos nos dois sentidos',()=>{
 assert.equal(Object.keys(FORMS).length,19);
 assert.equal(Object.values(FORMS).filter(form=>form.stage==='adulto').length,12);
 const mixed=new Set();
 for(const [i,key] of wheel.entries()){
  const next=wheel[(i+1)%6],id=mixedForm(key,next);
  assert.equal(id,mixedForm(next,key));
  assert.equal(mixedForm(key,wheel[(i+2)%6]),undefined);
  mixed.add(id);
  for(const [first,second] of [[key,next],[next,key]]){
   const e=saved({stage:'crianca',form:'crianca_'+first,xp:180,affinity:{[second]:1}});
   assert.deepEqual(choices(e).forms,['adulto_'+first,id]);
  }
 }
 assert.equal(mixed.size,6);
 assert.equal(Object.values(FORMS).filter(form=>form.art==='placeholder').length,18);
});

test('59/60 XP, zero pontos, uma opção e empate na fronteira',()=>{
 const e=saved({xp:59});
 assert.equal(choices(e),null);
 e.xp=60;
 assert.equal(open(e),null);
 e.affinity.agua=4;
 assert.deepEqual(choices(e).forms,['crianca_agua']);
 Object.assign(e.affinity,{natureza:2,docura:2});
 assert.deepEqual(open(e).forms,['crianca_agua','crianca_natureza']);
 e.affinity.docura=50;
 const restored=roundTrip(e);
 assert.deepEqual(open(restored),e.pendingChoice);
 assert(!select(restored,'crianca_docura',today));
 assert(select(restored,'crianca_agua',today));
 assert(!select(restored,'crianca_agua',today));
 assert.equal(restored.stage,'crianca');
 assert.equal(restored.xp,60);
 assert.deepEqual(roundTrip(restored),restored);
});

test('179/180 XP, só vizinhas, empate adulto e XP acima de 180 sem pular estágio',()=>{
 const e=saved({xp:250,affinity:{natureza:4}});
 assert.equal(open(e).stage,'crianca');
 assert(select(e,'crianca_natureza',today));
 assert.equal(e.xp,250);
 e.xp=179;
 assert.equal(choices(e),null);
 e.xp=180;
 e.affinity.agua=99;
 assert.deepEqual(choices(e).forms,['adulto_natureza']);
 Object.assign(e.affinity,{docura:3,aventura:3});
 assert.deepEqual(open(e).forms,['adulto_natureza','misto_natureza_docura']);
 assert(select(e,'misto_natureza_docura',today));
 assert.equal(e.stage,'adulto');
 assert.deepEqual(e.dex,['gotinha','crianca_natureza','misto_natureza_docura']);
 assert.equal(choices(roundTrip(e)),null);
});

test('migração de jovem e adulto preserva XP e oferece seis opções uma vez',()=>{
 for(const [old,stage,prefix] of [['jovem','crianca','crianca_'],['adulto','adulto','adulto_']]){
  const e=normalize({stage:old,xp:270,dailyXp:7,evolutionSeen:['bebe',old],cooldowns:{'garden:flor':123},custom:42},today);
  assert.equal(e.stage,stage);
  assert.equal(e.xp,270);
  assert.equal(e.dailyXp,7);
  assert.equal(e.custom,42);
  assert.equal(e.cooldowns['garden:flor'],123);
  assert.equal(e.form,null);
  assert.deepEqual(open(roundTrip(e)).forms,wheel.map(key=>prefix+key));
  assert.equal(open(e).kind,'migration');
  assert(select(e,prefix+'afeto',today));
  assert.equal(roundTrip(e).legacyChoice,false);
  assert.equal(roundTrip(e).pendingChoice,null);
  assert.equal(e.history.filter(value=>value.form===prefix+'afeto').length,1);
 }
});

test('teto de seis por categoria, teto diário de 20 XP e relógio regressivo',()=>{
 const e=saved({xp:280});
 for(let n=0;n<6;n++)assert(credit(e,'dormir',today));
 assert(!credit(e,'dormir',today));
 for(let n=0;n<6;n++)assert(credit(e,'banho',today));
 assert(credit(e,'dormir','2026-11-29')===false);
 assert(credit(e,'fruta',today));
 assert(credit(e,'carinho',today));
 assert.equal(e.dailyXp,20);
 assert.equal(e.xp,300);
 assert(credit(e,'beber',today));
 assert.equal(e.xp,300);
 assert.equal(e.affinity.agua,14);
 assert(credit(e,'dormir',tomorrow,{event:'sleep'}));
 assert(!credit(roundTrip(e),'dormir',tomorrow,{event:'sleep'}));
 assert.equal(e.dailyXp,2);
 assert.equal(e.actionCounts.banho,0);
 assert.equal(e.lastDay,tomorrow);
 assert(!credit(e,'tratamento',tomorrow));
 assert(!credit(e,'_invalid',tomorrow));
});
