'use strict';
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const ctx=vm.createContext({window:{}});
vm.runInContext(fs.readFileSync(__dirname+'/../js/combat-engine.js','utf8'),ctx);
const B=ctx.window.CombatEngine,chief='The Black Serpent';
const units=(regular,elite=0)=>({regular,elite,leadership:0,nazgul:0,captainsOfWest:0,faction:0});
const map={A:['B'],B:['A','C'],C:['B']};
function sample(){return {armies:[{id:'a',side:'shadow',region:'A',nation:'Southrons & Easterlings',units:units(5,1),attachedCharacters:[chief]},{id:'d',side:'free-peoples',region:'B',nation:'Gondor',units:units(4,1),attachedCharacters:[]}],kings:{darkChieftains:{[chief]:{status:'in-play',location:'A',attachedTo:'a'}}},regionStatus:{B:{stronghold:'yes',settlementType:'stronghold',initialOwner:'free-peoples',owner:'free-peoples',siege:'none',nation:'Gondor'}},politicalStatus:{Gondor:{position:1,status:'passive'}},shadowVP:0};}
let s=sample(),b=B.create('x');assert(B.boardLink(s,b,['a'],['d']));B.battlePolitics(s,b);B.battlePolitics(s,b);assert.equal(s.politicalStatus.Gondor.position,2);
let p=B.boardDraft(s,b);p.units.a.regular=8;assert(!B.boardPreview(s,b,p,map,{}).ok);
p=B.boardDraft(s,b);p.outcome='stronghold';p.advance=true;let r=B.boardPreview(s,b,p,map,{});assert(r.ok,r.reason);B.boardCommit(s,b,r);assert.equal(s.regionStatus.B.siege,'shadow');assert.equal(s.armies.find(x=>x.id==='a').region,'B');assert.equal(s.kings.darkChieftains[chief].location,'B');assert.equal(s.shadowVP,0);
b=B.create('siege');assert(B.boardLink(s,b,['a'],['d']));b.context='attack-siege';B.battlePolitics(s,b);p=B.boardDraft(s,b);p.units.d=units(0);r=B.boardPreview(s,b,p,map,{});assert(r.ok,r.reason);B.boardCommit(s,b,r);assert.equal(s.regionStatus.B.siege,'none');assert.equal(s.regionStatus.B.owner,'shadow');assert.equal(s.shadowVP,2);assert(!s.armies.find(x=>x.id==='d'));
s=sample();b=B.create('elimination');B.boardLink(s,b,['a'],['d']);p=B.boardDraft(s,b);p.units.a=units(0);r=B.boardPreview(s,b,p,map,{});assert(r.ok);B.boardCommit(s,b,r);assert.equal(s.kings.darkChieftains[chief].status,'eliminated');assert.equal(s.kings.darkChieftains[chief].location,'');assert(!s.armies.find(x=>x.id==='a'));
console.log('Battle board validation, siege and Chieftain tests passed');
s=sample();s.armies[1].units=units(6,1);b=B.create('before');s.activeBattle=b;B.boardLink(s,b,['a'],['d']);
assert(B.canWithdraw(s,b));assert(!B.withdrawalPreview(s,b,true,{d:units(6,1)},map,{}).ok);
r=B.withdrawalPreview(s,b,false,{},map,{});assert(r.ok,r.reason);B.finishWithdrawal(s,b,r);assert.equal(s.armies.find(a=>a.id==='d').units.regular,6);assert.equal(s.battles[0].rounds.length,0);assert.equal(s.regionStatus.B.siege,'none');
s=sample();s.armies[1].units=units(6,1);b=B.create('before');s.activeBattle=b;B.boardLink(s,b,['a'],['d']);r=B.withdrawalPreview(s,b,true,{d:units(4,1)},map,{});assert(r.ok,r.reason);B.finishWithdrawal(s,b,r);assert.equal(s.armies.find(a=>a.id==='d').units.regular,4);assert.equal(s.regionStatus.B.siege,'shadow');assert.equal(s.battles[0].rounds.length,0);assert.equal(s.politicalStatus.Gondor.position,2);
