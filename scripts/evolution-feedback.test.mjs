import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {runInNewContext,runInThisContext} from 'node:vm';

const source=readFileSync(new URL('../src/evolution.js',import.meta.url),'utf8');
const Evolution=runInThisContext(source+'\nEvolution');
const day='2026-12-01';
const fresh=(value={})=>Evolution.normalize(value,day);
const gain=(state,action,options={})=>{
 const before=structuredClone(state);
 Evolution.credit(state,action,day,options);
 return Evolution.gainBetween(before,state);
};

test('barra usa estágio confirmado e limita o progresso',()=>{
 for(const [stage,xp,value,max] of [
  ['bebe',59,59,60],['bebe',60,60,60],['bebe',180,60,60],
  ['crianca',60,0,120],['crianca',61,1,120],['crianca',179,119,120],
  ['crianca',180,120,120],['crianca',245,120,120]
 ]){
  assert.deepEqual(Evolution.progress({stage,xp}),{value,max});
 }
 assert.equal(Evolution.progress({stage:'adulto',xp:245}),null);
 assert.deepEqual(Evolution.progress({stage:'bebe',xp:NaN}),{value:0,max:60});
});

test('ganho real, ordem dos símbolos, deduplicação e teto por ação',()=>{
 const state=fresh({xp:59});
 const first=gain(state,'banho',{event:'teste-1'});
 assert.equal(first.xp,1);
 assert.deepEqual(first.affinities.map(item=>item.key),['agua','afeto']);
 assert(first.affinities.every(item=>item.icon&&item.color));
 assert.deepEqual(first.affinities.map(item=>item.points),[2,1]);
 assert.equal(gain(state,'banho',{event:'teste-1'}),null);
 for(let index=2;index<=6;index++)assert.equal(gain(state,'banho',{event:'teste-'+index}).xp,1);
 assert.equal(gain(state,'banho',{event:'teste-7'}),null);
});

test('afinidade com XP zero não anuncia XP fictício nem repete ao restaurar',()=>{
 const state=fresh();
 for(const action of ['fruta','vegetal','beber','carinho']){
  for(let index=0;index<5;index++)gain(state,action);
 }
 assert.equal(state.xp,20);
 const result=gain(state,'banho');
 assert.equal(result.xp,0);
 assert.deepEqual(result.affinities.map(item=>item.key),['agua','afeto']);
 const restored=fresh(JSON.parse(JSON.stringify(state)));
 assert.equal(Evolution.gainBetween(state,restored),null);
 assert.equal(gain(restored,'tratamento'),null);
});

test('novas preferências são opt-in e preservam opções existentes',()=>{
 assert.deepEqual(Evolution.normalizeAccessibility(),{
  reducedMotion:false,softAudio:true,feedbackAudio:false,feedbackHaptics:false
 });
 const prefs=Evolution.normalizeAccessibility({
  reducedMotion:true,softAudio:false,feedbackAudio:true,feedbackHaptics:'true',custom:true
 });
 assert.deepEqual(prefs,{
  reducedMotion:true,softAudio:false,feedbackAudio:true,feedbackHaptics:false,custom:true
 });
 assert.deepEqual(Evolution.normalizeAccessibility(JSON.parse(JSON.stringify(prefs))),prefs);
});

test('efeitos limitados, sem pulso em sessão não salva, reduzida ou sem gesto',()=>{
 const game=readFileSync(new URL('../src/slimepet.js',import.meta.url),'utf8');
 const fixture=game.slice(game.indexOf("const evolutionGain=$('evolution-gain')"),game.indexOf('function renderEvolution(){'));
 const announcements=[];
 const live={set textContent(text){if(text)announcements.push(text);}};
 const classList={toggle:(name,value)=>{classList[name]=value;}};
 const container={hidden:true,classList,replaceChildren(...items){this.items=items;}};
 const timers=new Map(), pulses=[], sounds=[];
 let now=0, nextTimer=0, trustedClick;
 const context={
  $:id=>id==='evolution-gain-announcement'?live:container,
  document:{hidden:false,createElement:()=>({style:{}}),addEventListener:(_,handler)=>{trustedClick=handler;}},
  state:{accessibility:{feedbackAudio:true,feedbackHaptics:true}},
  evolutionDialog:{open:false},
  reducedMotion:{matches:false},
  navigator:{vibrate:ms=>pulses.push(ms)},
  SOUND:{enabled:true,active:true,feedback:()=>sounds.push(now)},
  GAME_CLOCK:{monotonicNow:()=>now},
  setTimeout:callback=>{timers.set(++nextTimer,callback);return nextTimer;},
  clearTimeout:id=>timers.delete(id)
 };
 const {showEvolutionGain:show,clearEvolutionGain:clear}=runInNewContext(
  fixture+'\n({showEvolutionGain,clearEvolutionGain})',context
 );
 const positive={xp:0,affinities:[{icon:'💧',name:'Água',color:'#6bcfee'}]};
 const event={isTrusted:true,eventPhase:2};
 trustedClick(event);
 show(positive,false);
 assert.deepEqual(container.items.map(x=>x.textContent),['💧 Água','Nesta sessão']);
 assert.deepEqual(announcements,['Afinidade: Água. Somente nesta sessão.']);
 show(positive,false);
 assert.equal(announcements.length,1);
 assert.equal(sounds.length+pulses.length,0);
 clear();
 for(let index=1;index<=30;index++){
  now=index*150;
  for(const [id, callback] of timers)if(index%4===0){timers.delete(id);callback();}
  show(positive,true);
  assert(timers.size<=1);
 }
 assert(sounds.length<=3&&pulses.length<=3);
 clear();
 event.eventPhase=0;
 now=7000;
 show(positive,true);
 assert(!container.hidden);
 assert(!sounds.includes(7000));
 clear();
 event.eventPhase=2;
 now=10000;
 context.reducedMotion.matches=true;
 const earlierPulses=pulses.length;
 show(positive,true);
 assert(container.classList.static);
 assert.equal(pulses.length,earlierPulses);
 clear();
 context.document.hidden=true;
 now=15000;
 show(positive,true);
 assert(container.hidden);
 assert(!announcements.some(text=>text.includes('0 XP')));
 context.document.hidden=false;
 context.evolutionDialog.open=true;
 show(positive,true);
 assert(container.hidden);
 const before=announcements.length;
 context.evolutionDialog.open=false;
 show({xp:1,affinities:[]},true);
 assert.equal(announcements.length,before+1);
 assert.equal(announcements.at(-1),'+1 XP.');
});
