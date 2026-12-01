import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';

const profile=resolve('dist','.edge-evolution-'+process.pid);
const executable=process.env.SLIME_CHROMIUM||'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
const edge=spawn(executable,['--headless=new','--disable-gpu','--no-first-run','--disable-background-networking',
 '--remote-debugging-port=0','--user-data-dir='+profile,'about:blank'],{windowsHide:true,stdio:'ignore'});
const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms));
const file=pathToFileURL(resolve('dist/JOGAR_SLIMEPET_LIZ_V41_R9_OFFLINE.html')).href;
const store='slime_pet_liz_v36';
let launchError, ws;
edge.on('error',error=>{launchError=error;});

try{
 let port;
 for(let attempt=0;attempt<100&&!port;attempt++){
  if(launchError)throw launchError;
  try{port=(await readFile(resolve(profile,'DevToolsActivePort'),'utf8')).split(/\s/)[0];}
  catch{await delay(100);}
 }
 assert(port,'Chromium publicou a porta de depuração');
 const pages=await (await fetch('http://127.0.0.1:'+port+'/json/list')).json();
 ws=new WebSocket(pages.find(page=>page.type==='page').webSocketDebuggerUrl);
 await new Promise((ok,fail)=>{ws.onopen=ok;ws.onerror=fail;});
 let nextId=0, loaded;
 const calls=new Map(), errors=[], network=[];
 ws.onmessage=({data})=>{
  const message=JSON.parse(data);
  if(message.id){calls.get(message.id)?.(message);calls.delete(message.id);}
  if(message.method==='Page.loadEventFired')loaded?.();
  if(message.method==='Runtime.exceptionThrown')errors.push(message.params.exceptionDetails);
  if(message.method==='Network.requestWillBeSent'&&/^https?:/.test(message.params.request.url))network.push(message.params.request.url);
 };
 async function send(method,params={}){
  const id=++nextId;
  const message=await new Promise(ok=>{calls.set(id,ok);ws.send(JSON.stringify({id,method,params}));});
  if(message.error)throw Error(JSON.stringify(message.error));
  return message.result;
 }
 async function evaluate(expression){
  const result=await send('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});
  if(result.exceptionDetails)throw Error(result.exceptionDetails.exception?.description||JSON.stringify(result.exceptionDetails));
  return result.result.value;
 }
 async function navigate(method,params={}){
  let timeout;
  const done=new Promise((ok,fail)=>{
   loaded=ok;
   timeout=setTimeout(()=>fail(Error('Tempo excedido ao abrir o jogo')),15000);
  });
  try{await send(method,params);await done;}
  finally{clearTimeout(timeout);loaded=null;}
  for(let attempt=0;attempt<100;attempt++){
   if(await evaluate('Boolean(window.__slimeGameTest?.getState().ready)'))return;
   await delay(100);
  }
  throw Error('Sprites não carregaram');
 }
 async function seed(items){
  const {identifier}=await send('Page.addScriptToEvaluateOnNewDocument',{source:
   'localStorage.clear();for(const [key,value] of Object.entries('+JSON.stringify(items)+'))localStorage.setItem(key,value);'});
  await navigate('Page.reload');
  await send('Page.removeScriptToEvaluateOnNewDocument',{identifier});
 }
 const readEvolution=()=>evaluate('__slimeGameTest.getState().evolution');
 const stats={fome:54,sede:55,energia:95,higiene:45,felicidade:50,saude:98};
 function fixture(evolution={},extra={}){
  return {stats,x:355,time:Date.now(),custom:{keep:1},fauna:{presentes:{coelho:false}},evolution,...extra};
 }
 await send('Page.enable');
 await send('Runtime.enable');
 await send('Network.enable');
 await send('Network.emulateNetworkConditions',{offline:true,latency:0,downloadThroughput:0,uploadThroughput:0});
 await navigate('Page.navigate',{url:file});

 async function expectPersistedForm(id){
  for(let attempt=0;attempt<30;attempt++){
   const persisted=await evaluate('JSON.parse(localStorage.getItem(STORE)||"null")?.evolution?.form');
   if(persisted===id){
    assert.equal((await readEvolution()).form,id);
    return;
   }
   await delay(50);
  }
  assert.fail('Escolha não confirmada por localStorage: '+id);
 }
 async function verifyScrolledGain(width, enlarged){
  await send('Emulation.setDeviceMetricsOverride',{width,height:844,deviceScaleFactor:1,mobile:true});
  await send('Emulation.setTouchEmulationEnabled',{enabled:true});
  await send('Emulation.setSafeAreaInsetsOverride',{insets:enlarged?
   {top:22,left:14,right:16,bottom:24}:{top:0,left:0,right:0,bottom:0}});
  await seed({[store]:JSON.stringify(fixture({stage:'bebe',xp:59}))});
  if(enlarged){
   assert(await evaluate('document.querySelector("header").getBoundingClientRect().top>=22'),'safe area superior');
   await evaluate(`(()=>{
    document.documentElement.style.setProperty('--evolution-gain-size','24px');
    if(innerWidth===320)document.getElementById('evolution-gain').style.fontSize='25px';
    window.concurrentSave=JSON.stringify({...state,fixtureOutraAba:true});
    localStorage.setItem(STORE,concurrentSave);
   })()`);
  }
  await evaluate('setScreen("garden",true)');
  const target=await evaluate(`(()=>{
   const button=document.querySelector('[data-action=pulo]');
   button.scrollIntoView({block:'center',behavior:'instant'});
   button.focus({preventScroll:true});
   window.gainMessages=[];
   const announcement=document.getElementById('evolution-gain-announcement');
   new MutationObserver(()=>{if(announcement.textContent)gainMessages.push(announcement.textContent);})
    .observe(announcement,{childList:true,characterData:true,subtree:true});
   const rect=button.getBoundingClientRect();
   return {x:rect.left+rect.width/2,y:rect.top+rect.height/2,top:rect.top,scroll:document.querySelector('main').scrollTop};
  })()`);
  assert(target.scroll>0,'rolagem no Jardim');
  await send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:target.x,y:target.y}]});
  await send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
  const gain=await evaluate(`(()=>{
   const chip=document.getElementById('evolution-gain').getBoundingClientRect();
   const main=document.querySelector('main'),nav=document.querySelector('nav').getBoundingClientRect();
   const button=document.querySelector('[data-action=pulo]');
   const control=button.getBoundingClientRect(),bounds=main.getBoundingClientRect();
   return {visible:!document.getElementById('evolution-gain').hidden&&chip.top>=bounds.bottom-1&&chip.bottom<=nav.top+1
      &&chip.left>=(concurrentSaveExists()?14:0)&&chip.right<=innerWidth-(concurrentSaveExists()?16:0)
      &&chip.bottom<=innerHeight-(concurrentSaveExists()?24:0),
    bodyScroll:window.scrollY,focused:document.activeElement===button,
    controlVisible:control.top>=bounds.top&&control.bottom<=bounds.bottom,
    top:control.top,horizontal:main.scrollWidth>main.clientWidth||document.documentElement.scrollWidth>innerWidth,
    messages:gainMessages,care:document.getElementById('feedback').textContent,
    session:document.getElementById('saving').textContent,unchanged:localStorage.getItem(STORE)===window.concurrentSave};
   function concurrentSaveExists(){return typeof window.concurrentSave==='string';}
  })()`);
  assert(gain.visible&&gain.focused&&gain.controlVisible&&!gain.horizontal,JSON.stringify(gain));
  assert.equal(gain.bodyScroll,0,'body mantém rolagem zero');
  // Subpixel alignment and Chromium's touch/scroll anchoring can shift the drawing by under 2 CSS px.
  assert(Math.abs(gain.top-target.top)<=2,JSON.stringify({target:target.top,actual:gain.top,width,enlarged}));
  assert.deepEqual(gain.messages,['+1 XP. Afinidade: Afeto e Aventura.'+(enlarged?' Somente nesta sessão.':'')]);
  assert.match(gain.care,/pulou/i);
  assert.equal((await readEvolution()).xp,60);
  if(enlarged){
   assert.match(gain.session,/somente nesta sessão/i);
   assert(gain.unchanged,'save concorrente preservado');
  }
 }
 for(const width of [320,390,430]){
  await verifyScrolledGain(width,false);
  await verifyScrolledGain(width,true);
 }
 await send('Emulation.setSafeAreaInsetsOverride',{insets:{top:0,left:0,right:0,bottom:0}});
 console.log('Feedback padrão/ampliado, foco, insets e um anúncio após toque em 320/390/430 px');

 const legacyKeys=[store,'slime_pet_liz_v33','slime_pet_virtual_v32','slime_pet_virtual_v31',
  'slime_pet_virtual_v30','slime_pet_virtual_v19','patch_guardiao_mobile_0_4'];
 for(const key of legacyKeys){
  const raw=JSON.stringify(fixture({stage:'adulto',xp:245}));
  await seed({[key]:raw});
  assert.equal(await evaluate('state.custom.keep'),1);
  assert.equal(await evaluate('state.fauna.presentes.coelho'),false);
  assert.equal(await evaluate('state.stats.saude'),98);
  assert.equal((await readEvolution()).xp,245);
  assert.equal((await readEvolution()).stage,'adulto');
  await evaluate('evolutionButton.click()');
  assert.equal(await evaluate('document.querySelectorAll("#evolution-options button").length'),6);
  await evaluate('document.querySelector("[data-form=adulto_sonho]").click()');
  await expectPersistedForm('adulto_sonho');
  await navigate('Page.reload');
  assert.equal((await readEvolution()).form,'adulto_sonho');
  assert.equal(await evaluate('evolutionButton.hidden'),true);
  assert.equal(await evaluate('actorForForm("future_action").sprite===assets.actors.idle'),true);
  if(key!==store)assert.equal(await evaluate('localStorage.getItem('+JSON.stringify(key)+')'),raw);
 }
 console.log('Migração, recarga, campos e fauna preservados nas sete chaves');

 const bebe={schemaVersion:1,stage:'bebe',xp:250,affinity:{agua:5,docura:4,natureza:4,afeto:2}};
 await seed({[store]:JSON.stringify(fixture(bebe))});
 assert.equal(await evaluate('currentStage().id'),'bebe');
 await evaluate('evolutionButton.click()');
 const options=()=>evaluate('Array.from(document.querySelectorAll("#evolution-options button"),button=>button.dataset.form)');
 assert.deepEqual(await options(),['crianca_agua','crianca_natureza']);
 for(const width of [320,390,430]){
  await send('Emulation.setDeviceMetricsOverride',{width,height:800,deviceScaleFactor:1,mobile:true});
  const layout=await evaluate('({inner:innerWidth,scroll:document.documentElement.scrollWidth,dialog:evolutionDialog.getBoundingClientRect().width,cards:document.querySelector("#evolution-options").scrollWidth})');
  assert.equal(layout.inner,width);
  assert(layout.scroll<=width&&layout.dialog<=width-20&&layout.cards<=layout.dialog,JSON.stringify(layout));
 }
 await evaluate('evolutionDialog.querySelector("form button").click()');
 await navigate('Page.reload');
 await evaluate('evolutionButton.click()');
 assert.deepEqual(await options(),['crianca_agua','crianca_natureza']);
 await evaluate('(()=>{const button=document.querySelector("[data-form=crianca_agua]");button.click();button.click();})()');
 assert.equal((await readEvolution()).stage,'crianca');
 assert.equal((await readEvolution()).xp,250);
 await evaluate('evolutionButton.click()');
 assert.deepEqual(await options(),['adulto_agua','misto_docura_agua']);
 await evaluate('document.querySelector("[data-form=misto_docura_agua]").click()');
 await expectPersistedForm('misto_docura_agua');
 await navigate('Page.reload');
 assert.equal((await readEvolution()).form,'misto_docura_agua');
 assert.equal(await evaluate('currentScreen'),'care');
 console.log('Escolha offline, adiar, recarga e clique duplo em 320/390/430 px');

 await seed({[store]:'{invalido','slime_pet_virtual_v30':JSON.stringify(fixture({stage:'bebe',xp:11}))});
 await evaluate('save()');
 assert.equal(await evaluate('localStorage.getItem(STORE+".recovery")'),'{invalido');
 assert.equal((await readEvolution()).xp,11);
 await seed({[store]:JSON.stringify(fixture({stage:'bebe',xp:60,affinity:{agua:3}}))});
 await evaluate('evolutionButton.click()');
 await evaluate('localStorage.setItem(STORE,JSON.stringify({...state,otherTab:true}))');
 await evaluate('document.querySelector("[data-form=crianca_agua]").click()');
 assert.equal((await readEvolution()).stage,'bebe');
 assert.equal(await evaluate('evolutionDialog.open&&!document.getElementById("evolution-error").hidden'),true);
 console.log('Recuperação de save corrompido e proteção contra gravação concorrente');

 await seed({[store]:JSON.stringify(fixture())});
 await evaluate('doAction("comer")');
 await navigate('Page.reload');
 await evaluate('for(let i=0;i<12;i++) advanceCareSequence(250)');
 assert.equal((await readEvolution()).xp,1);
 await evaluate('doAction("comer")');
 assert.equal((await readEvolution()).xp,1);
 await evaluate(`(()=>{
  const realNow=Date.now, now=realNow();
  try{
   Date.now=()=>now+3000;doAction("beber");
   Date.now=()=>now+4000;doAction("carinho");doAction("pulo");
  }finally{Date.now=realNow;}
 })()`);
 assert.equal((await readEvolution()).xp,4);
 await evaluate(`(()=>{
  const realNow=Date.now, now=realNow();
  try{Date.now=()=>now+5000;doAction("banho");}
  finally{Date.now=realNow;}
  for(let i=0;i<8;i++)advanceCareSequence(250);save();
 })()`);
 assert.equal((await readEvolution()).xp,4);
 await navigate('Page.reload');
 await evaluate('for(let i=0;i<3;i++)advanceCareSequence(250);save()');
 assert.equal((await readEvolution()).xp,5);
 await navigate('Page.reload');
 await evaluate('advanceCareSequence(250)');
 assert.equal((await readEvolution()).xp,5);
 await evaluate('doAction("dormir");doAction("dormir")');
 assert.equal((await readEvolution()).xp,5);
 await evaluate('doAction("dormir");for(let i=0;i<60&&activeCareSequence;i++)advanceCareSequence(250)');
 assert.equal((await readEvolution()).xp,7);
 console.log('Comida aceita/recusada, beber, carinho, pulo, banho restaurado e sono cancelado/concluído');

 await seed({[store]:JSON.stringify(fixture())});
 await evaluate('setScreen("garden",true).then(()=>true)');
 await evaluate('playAnim("walk_direita",false); pet.frame=4; updateSlimeStride()');
 assert.equal((await readEvolution()).xp,0);
 await evaluate('doAction("walk_direita");pet.frame=4;updateSlimeStride();updateSlimeStride()');
 assert.equal((await readEvolution()).xp,1);
 await evaluate('pet.x=644;doAction("walk_direita");pet.frame=4;updateSlimeStride()');
 assert.equal((await readEvolution()).xp,1);
 await evaluate('doAction("cuidar_saude")');
 assert.equal((await readEvolution()).xp,1);
 await evaluate('pet.x=355;pet.act="idle";task={id:"local",target:355,anim:"curioso",text:"Teste"};continueTask();continueTask()');
 assert.equal((await readEvolution()).xp,2);
 await evaluate('observeScene(100,100,"árvore")');
 assert.equal((await readEvolution()).xp,3);
 await evaluate(`(()=>{
  pet.act='idle';
  const visitor={id:'test-friend',kind:'coelho',visible:true,nextReaction:0,x:200,drawY:280,spec:{label:'coelho'}};
  watchVisitor(visitor);
  pet.act='idle';
  watchVisitor(visitor,true);
  pet.act='idle';
  watchVisitor(visitor,true);
 })()`);
 assert.equal((await readEvolution()).xp,4);
 assert.deepEqual(network,[]);
 assert.deepEqual(errors,[]);
 console.log('Andar manual, limite físico, exploração, visita manual (uma vez), ações automáticas e tratamento');
 console.log('Nenhuma exceção de execução ou requisição externa');
}finally{
 ws?.close();
 edge.kill();
}
