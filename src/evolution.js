'use strict';

const Evolution=(()=>{
 const VERSION=1, XP_DAILY_LIMIT=20, ACTION_DAILY_LIMIT=6;
 const THRESHOLDS=Object.freeze({bebe:0,crianca:60,adulto:180});
 const WHEEL=['natureza','docura','agua','afeto','sonho','aventura'];
 const ICONS=['🌿','🍎','💧','💗','🌙','⚡'];
 const COLORS=['#76d993','#ee9d68','#6bcfee','#f0a5cc','#c0a8ed','#f9d778'];
 const CHILDREN=['Brotinho','Docinho','Marolinha','Coraçãozinho','Lunazinha','Faisquinha'];
 const PURE=['Florestino','Confeitão','Marejante','Amorão','Lunaris','Relâmpago'];
 const MIXED=['Pomarino','Sorvetino','Pérola','Ninho','Cometa','Trilheiro'];
 const forms={};
 function addForm(id,name,stage,affinities){
  const icons=affinities.map(key=>ICONS[WHEEL.indexOf(key)]).join('');
  const color=COLORS[WHEEL.indexOf(affinities[0])]||null;
  forms[id]=Object.freeze({id,name,stage,affinities:Object.freeze(affinities),icons:icons||'🟢',color,
   art:id==='gotinha'?'original':'placeholder',sharedSheets:'gotinha',sheets:Object.freeze({})});
 }
 addForm('gotinha','Gotinha','bebe',[]);
 for(const [index,key] of WHEEL.entries()){
  const next=WHEEL[(index+1)%WHEEL.length];
  addForm('crianca_'+key,CHILDREN[index],'crianca',[key]);
  addForm('adulto_'+key,PURE[index],'adulto',[key]);
  addForm('misto_'+key+'_'+next,MIXED[index],'adulto',[key,next]);
 }
 const FORMS=Object.freeze(forms);
 const AFFINITY_RULES=Object.freeze({
  fruta:{xp:1,points:{docura:2}},
  vegetal:{xp:1,points:{natureza:2}},
  beber:{xp:1,points:{agua:2}},
  banho:{xp:1,points:{agua:2,afeto:1}},
  dormir:{xp:2,points:{sonho:3}},
  carinho:{xp:1,points:{afeto:3}},
  brincar:{xp:1,points:{aventura:2,afeto:1}},
  andar:{xp:1,points:{aventura:1,natureza:1}},
  cenario:{xp:1,points:{natureza:2}},
  visita:{xp:1,points:{afeto:1,natureza:1}},
  // Regras para atividades futuras. M1 não as aciona.
  minigame:{xp:2,points:{},bonus:3},
  passeio:{xp:3,points:{aventura:3}},
  plantar:{xp:2,points:{natureza:3}},
  cozinhar:{xp:2,points:{docura:2},bonus:1},
  tratamento:{xp:0,points:{}}
 });
 const nonnegative=value=>Number.isFinite(value)&&value>=0?value:0;
 const dayKey=value=>typeof value==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(value);
 function ranked(affinity,keys=WHEEL){
  return WHEEL.filter(key=>keys.includes(key)&&affinity[key]>0).sort((a,b)=>affinity[b]-affinity[a]);
 }
 function mixedForm(first,second){
  return Object.values(FORMS).find(form=>form.affinities.length===2&&
   form.affinities.includes(first)&&form.affinities.includes(second))?.id;
 }
 function choices(e){
  if(e.stage!=='bebe'&&!e.form){
   const prefix=e.stage==='adulto'?'adulto_':'crianca_';
   const keys=e.legacyChoice?WHEEL:ranked(e.affinity).slice(0,2);
   return {kind:'migration',stage:e.stage,forms:keys.map(key=>prefix+key)};
  }
  if(e.stage==='bebe'&&e.xp>=THRESHOLDS.crianca){
   return {kind:'evolution',stage:'crianca',forms:ranked(e.affinity).slice(0,2).map(key=>'crianca_'+key)};
  }
  if(e.stage==='crianca'&&e.xp>=THRESHOLDS.adulto){
   const key=FORMS[e.form].affinities[0],index=WHEEL.indexOf(key);
   const neighbors=[WHEEL[(index+5)%6],WHEEL[(index+1)%6]];
   const [neighbor]=ranked(e.affinity,neighbors);
   return {kind:'evolution',stage:'adulto',forms:neighbor?['adulto_'+key,mixedForm(key,neighbor)]:['adulto_'+key]};
  }
  return null;
 }
 function normalize(raw,day){
  if(!raw||typeof raw!=='object'||Array.isArray(raw))raw={};
  const xp=nonnegative(typeof raw.xp==='string'?Number(raw.xp):raw.xp);
  const affinity=Object.fromEntries(WHEEL.map(key=>[key,nonnegative(raw?.affinity?.[key])]));
  const savedStage=raw?.stage==='jovem'?'crianca':raw?.stage;
  const inferred=xp>=THRESHOLDS.adulto?'adulto':xp>=THRESHOLDS.crianca?'crianca':'bebe';
  const stage=Object.hasOwn(THRESHOLDS,savedStage)?savedStage:inferred;
  const form=stage==='bebe'?'gotinha':Object.hasOwn(FORMS,raw?.form)&&FORMS[raw.form].stage===stage?raw.form:null;
  const legacyChoice=stage!=='bebe'&&!form&&(raw?.legacyChoice===true||!ranked(affinity).length);
  const history=Array.isArray(raw?.history)?[...raw.history]:[];
  const dex=Array.isArray(raw?.dex)?[...new Set(raw.dex.filter(id=>Object.hasOwn(FORMS,id)))]:[];
  function record(id){
   if(id&&!history.some(entry=>entry?.form===id))history.push({stage:FORMS[id].stage,form:id});
   if(id&&!dex.includes(id))dex.push(id);
  }
  record('gotinha');
  record(form);
  const actionCounts=Object.fromEntries(Object.keys(AFFINITY_RULES).map(key=>[key,
   Math.min(ACTION_DAILY_LIMIT,Math.floor(nonnegative(raw?.actionCounts?.[key])))]));
  const e={...raw,schemaVersion:VERSION,xp,stage,form,affinity,history,dex,shiny:false,legacyChoice,
   dailyXp:nonnegative(raw?.dailyXp),lastDay:dayKey(raw?.lastDay)?raw.lastDay:day,actionCounts,
   cooldowns:{...raw?.cooldowns},evolutionSeen:[...new Set(['bebe',...(Array.isArray(raw?.evolutionSeen)?
    raw.evolutionSeen.map(id=>id==='jovem'?'crianca':id):[]),stage])],
   pendingChoice:null,lastCareEvent:typeof raw?.lastCareEvent==='string'?raw.lastCareEvent:null};
  const pending=raw?.pendingChoice,target=choices(e);
  if(target&&pending?.kind===target.kind&&pending.stage===target.stage&&Array.isArray(pending.forms)){
   // Valid choices can differ from today's rank because an offer is frozen when opened.
   const max=legacyChoice?6:2;
   const options=pending.forms;
   const pure=stage==='crianca'&&target.kind==='evolution'?'adulto_'+FORMS[form].affinities[0]:null;
   const valid=options.every(id=>Object.hasOwn(FORMS,id)&&FORMS[id].stage===target.stage&&
    (pure?(id===pure||FORMS[id].affinities.length===2&&FORMS[id].affinities.includes(FORMS[form].affinities[0])):
     target.stage!=='adulto'||FORMS[id].affinities.length===1));
   if(options.length>0&&options.length<=max&&new Set(options).size===options.length&&valid&&
     (!pure||options[0]===pure)&&(!legacyChoice||options.length===6)){
    e.pendingChoice={kind:target.kind,stage:target.stage,forms:[...options]};
   }
  }
  return e;
 }
 function credit(e,action,day,{affinity,event}={}){
  const rule=Object.hasOwn(AFFINITY_RULES,action)?AFFINITY_RULES[action]:null;
  if(!rule?.xp||(event&&e.lastCareEvent===event))return false;
  if(day>e.lastDay){
   e.lastDay=day;
   e.dailyXp=0;
   for(const key of Object.keys(e.actionCounts))e.actionCounts[key]=0;
  }
  if(event)e.lastCareEvent=event;
  if(e.actionCounts[action]>=ACTION_DAILY_LIMIT)return false;
  e.actionCounts[action]++;
  const gain=Math.min(rule.xp,Math.max(0,XP_DAILY_LIMIT-e.dailyXp));
  e.dailyXp+=gain;
  e.xp+=gain;
  for(const [key,points] of Object.entries(rule.points))e.affinity[key]+=points;
  if(rule.bonus&&WHEEL.includes(affinity))e.affinity[affinity]+=rule.bonus;
  return true;
 }
 function open(e){
  if(e.pendingChoice)return e.pendingChoice;
  const offer=choices(e);
  if(offer?.forms.length)e.pendingChoice=offer;
  return e.pendingChoice;
 }
 function select(e,id,day){
  const offer=e.pendingChoice;
  if(!offer?.forms.includes(id))return false;
  e.pendingChoice=null;
  e.legacyChoice=false;
  e.stage=offer.stage;
  e.form=id;
  if(!e.history.some(entry=>entry?.form===id))e.history.push({stage:e.stage,form:id,day});
  if(!e.dex.includes(id))e.dex.push(id);
  if(!e.evolutionSeen.includes(e.stage))e.evolutionSeen.push(e.stage);
  return true;
 }
 const FEEDBACK_AFFINITIES=Object.freeze(WHEEL.map((key,index)=>Object.freeze({
  key,icon:ICONS[index],color:COLORS[index],name:['Natureza','Doçura','Água','Afeto','Sonho','Aventura'][index]
 })));
 function progress(e){
  if(e.stage==='adulto')return null;
  const start=e.stage==='crianca'?THRESHOLDS.crianca:THRESHOLDS.bebe;
  const end=e.stage==='crianca'?THRESHOLDS.adulto:THRESHOLDS.crianca;
  return {value:Math.max(0,Math.min(end-start,nonnegative(e.xp)-start)),max:end-start};
 }
 function gainBetween(before,after){
  const xp=Math.max(0,nonnegative(after.xp)-nonnegative(before.xp));
  const affinities=FEEDBACK_AFFINITIES.filter(({key})=>
   nonnegative(after.affinity[key])>nonnegative(before.affinity[key])).slice(0,2).map(item=>({
    ...item,points:nonnegative(after.affinity[item.key])-nonnegative(before.affinity[item.key])
   }));
  return xp||affinities.length?{xp,affinities}:null;
 }
 function normalizeAccessibility(raw){
  return {...(raw&&typeof raw==='object'&&!Array.isArray(raw)?raw:{}),
   reducedMotion:raw?.reducedMotion===true,softAudio:raw?.softAudio!==false,
   feedbackAudio:raw?.feedbackAudio===true,feedbackHaptics:raw?.feedbackHaptics===true};
 }
 return Object.freeze({THRESHOLDS,FORMS,AFFINITY_RULES,XP_DAILY_LIMIT,ACTION_DAILY_LIMIT,
  normalize,credit,choices,open,select,mixedForm,progress,gainBetween,normalizeAccessibility});
})();
