import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {runInNewContext} from 'node:vm';

const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
const game=read('src/slimepet.js');
const evolution=read('src/evolution.js');
const region=(start,end)=>game.slice(game.indexOf(start),game.indexOf(end));
const keys=[
 'slime_pet_liz_v36','slime_pet_liz_v33','slime_pet_virtual_v32',
 'slime_pet_virtual_v31','slime_pet_virtual_v30','slime_pet_virtual_v19','patch_guardiao_mobile_0_4'
];
const recovery=keys[0]+'.recovery';
const flags=['migratedFromV33','migratedFromV32','migratedFromV31','migratedFromV30','migratedFromV19'];
const fixture=(xp=245)=>({
 stats:{fome:56,saude:90,campoExtra:23},
 evolution:{stage:'adulto',form:'adulto_agua',xp},
 healthSystem:{status:'sick',nausea:12},
 fauna:{presentes:{coelho:false}},
 custom:{keep:true}
});
const json=JSON.stringify;

// Execute the storage path and real evolution normalizer without booting the canvas or audio.
function open(storage){
 const localStorage={getItem:key=>storage.get(key)??null,setItem:(key,value)=>storage.set(key,value)};
 return runInNewContext(evolution+'\n'+[
  region('const STORE=','const $='),
  region('const clamp=','const ease='),
  region('const DEFAULT=','// v29 deterministic rules'),
  region('const HEALTH_DEFAULT=','// V41-R3'),
  '({loadSave,writeCurrentSave})'
 ].join('\n'),{
  localStorage, GAME_CLOCK:{wallNow:()=>Date.UTC(2026,10,30,10)},
  FRIEND_REACTIONS:{coelho:{}}, FRIEND_DAILY_LIMIT:10
 });
}

function verifyState(save,xp){
 assert.equal(save.version,36);
 assert.equal(save.evolution.xp,xp);
 assert.equal(save.evolution.stage,'adulto');
 assert.equal(save.stats.saude,90);
 assert.equal(save.stats.campoExtra,23);
 assert.equal(save.healthSystem.status,'sick');
 assert.equal(save.fauna.presentes.coelho,false);
 assert.equal(save.custom.keep,true);
}

test('V33 inválida não oculta V32 e migração é idempotente',()=>{
 const storage=new Map([[keys[1],'{}'],[keys[2],json(fixture())]]);
 const run=open(storage), save=run.loadSave();
 verifyState(save,245);
 assert.deepEqual(flags.filter(flag=>save[flag]),['migratedFromV32']);
 assert.equal(run.writeCurrentSave(save),true);
 const saved=storage.get(keys[0]), next=open(storage), reloaded=next.loadSave();
 verifyState(reloaded,245);
 assert.equal(next.writeCurrentSave(reloaded),true);
 assert.equal(storage.get(keys[0]),saved);
 assert.equal(storage.get(keys[1]),'{}');
 assert.equal(storage.get(keys[2]),json(fixture()));
});

test('JSON malformado, null e stats inválidos não ocultam V31 válida',()=>{
 for(const invalid of ['{invalido','null','{"stats":null}','{"stats":[]}','{"xp":999}']){
  const storage=new Map([[keys[1],invalid],[keys[2],'{}'],[keys[3],json(fixture(255))]]);
  const save=open(storage).loadSave();
  verifyState(save,255);
  assert.deepEqual(flags.filter(flag=>save[flag]),['migratedFromV31']);
  assert.equal(storage.get(keys[1]),invalid);
 }
});

test('precedência V36, V33, V32, V31, V30, V19 e Guardião',()=>{
 for(let index=0;index<keys.length;index++){
  const storage=new Map(keys.slice(index).map((key,offset)=>[key,json(fixture(245+offset))]));
  const save=open(storage).loadSave();
  verifyState(save,245);
  assert.deepEqual(flags.filter(flag=>save[flag]),index===0?[]:[flags[Math.min(index-1,4)]]);
 }
});

test('V36 corrompida recupera V32 e guarda o valor bruto',()=>{
 const storage=new Map([[keys[0],'{invalido'],[keys[1],'{}'],[keys[2],json(fixture())]]);
 const run=open(storage), save=run.loadSave();
 verifyState(save,245);
 assert.equal(run.writeCurrentSave(save),true);
 assert.equal(storage.get(recovery),'{invalido');
 verifyState(open(storage).loadSave(),245);
 assert.equal(storage.get(keys[2]),json(fixture()));
});

test('migração não pisa em gravação concorrente nem em recovery diferente',()=>{
 const original=json(fixture());
 const concurrent=new Map([[keys[1],'{}'],[keys[2],original]]);
 const one=open(concurrent), old=one.loadSave();
 const other=json(fixture(270));
 concurrent.set(keys[0],other);
 assert.equal(one.writeCurrentSave(old),false);
 assert.equal(concurrent.get(keys[0]),other);
 assert.equal(concurrent.has(recovery),false);

 const conflict=new Map([[keys[0],'{inv' ],[keys[2],original],[recovery,'anterior']]);
 const two=open(conflict), backup=two.loadSave();
 assert.equal(two.writeCurrentSave(backup),false);
 assert.equal(conflict.get(recovery),'anterior');
 assert.equal(conflict.get(keys[0]),'{inv');
 assert.equal(conflict.get(keys[2]),original);
});
