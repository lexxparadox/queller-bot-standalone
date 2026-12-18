'use strict';
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const ctx=vm.createContext({window:{}});
vm.runInContext(fs.readFileSync(__dirname+'/../js/muster-engine.js','utf8'),ctx);
const E=ctx.window.MusterEngine;
let seq=0;const id=()=>`test-${++seq}`;
const army=(region,nation,regular=0,elite=0,nazgul=0)=>({id:id(),region,side:'shadow',nation,nations:[nation],units:{regular,elite,nazgul},attachedCharacters:[]});
const fixture=()=>({turn:2,phase:'shadow-actions',expansions:['lords','kings','warriors'],extraDice:{},dice:[{id:'m',kind:'standard',symbol:'Muster'},{id:'a',kind:'standard',symbol:'Army'}],armies:[army('Moria','Sauron',2),army('Orthanc','Isengard',4)],politicalStatus:Object.fromEntries([...E.nations,'Elves','Dwarves','Gondor','North','Rohan'].map(n=>[n,{position:E.nations.includes(n)?3:1,status:'active'}])),characters:{},regionStatus:{},lords:{balrog:{status:'not-in-play'},gothmog:{status:'not-in-play'}},kings:{darkChieftains:{'Ugluk':{status:'not-in-play'}}}});
const plan=(mode,fields={})=>({dieId:'m',confirmed:true,mode,...fields});
const execute=(s,p)=>E.execute(s,p,id);
function blocked(s,p){const before=JSON.stringify(s);assert.equal(execute(s,p).ok,false);assert.equal(JSON.stringify(s),before);}
let s=fixture(),old=JSON.stringify(s);
let r=execute(s,plan('recruit',{placements:[{region:'Moria',type:'regular'},{region:'Angmar',type:'regular'}]}));
assert(r.ok);assert.equal(JSON.stringify(s),old);assert.equal(r.state.armies.find(a=>a.region==='Moria').units.regular,3);assert.equal(r.state.armies.find(a=>a.region==='Angmar').units.regular,1);assert.equal(r.state.dice.find(d=>d.id==='m').used,true);assert(!r.state.dice.find(d=>d.id==='a').used);assert.equal(r.state.shadowActions.length,1);blocked(r.state,plan('politics',{nation:'Isengard'}));assert.equal(E.reserve(r.state,'Sauron','regular').max,32);
blocked(s,plan('recruit',{confirmed:false,placements:[{region:'Moria',type:'elite'}]}));
blocked(s,plan('recruit',{placements:[{region:'Moria',type:'regular'},{region:'Moria',type:'nazgul'}]}));
blocked(s,plan('recruit',{placements:[{region:'Moria',type:'elite'},{region:'Angmar',type:'regular'}]}));
blocked(s,plan('recruit',{placements:[{region:'Angmar',type:'nazgul'}]}));
blocked(s,plan('recruit',{placements:[{region:'Gorgoroth',type:'regular'}]}));
blocked(s,plan('recruit',{dieId:'a',placements:[{region:'Moria',type:'elite'}]}));
for(const rs of [{owner:'free-peoples'},{conquered:true},{siege:'fp'}]){s=fixture();s.regionStatus.Moria=rs;blocked(s,plan('recruit',{placements:[{region:'Moria',type:'regular'}]}));}
s=fixture();s.armies[0].units.regular=10;blocked(s,plan('recruit',{placements:[{region:'Moria',type:'elite'}]}));assert(execute(s,plan('recruit',{placements:[{region:'Moria',type:'nazgul'}]})).ok);
s=fixture();s.armies.push(army('Gorgoroth','Sauron',33));blocked(s,plan('recruit',{placements:[{region:'Moria',type:'regular'},{region:'Angmar',type:'regular'}]})); // second figure unavailable; no partial placement
s=fixture();s.armies[0].nations=['Sauron','Isengard'];assert.equal(E.reserve(s,'Sauron','regular').exact,false);assert.equal(E.reserve(s,'Sauron','regular').min,34);assert.equal(E.reserve(s,'Sauron','regular').max,36);
s=fixture();s.politicalStatus.Isengard.position=2;blocked(s,plan('recruit',{placements:[{region:'Orthanc',type:'regular'}]}));r=execute(s,plan('politics',{nation:'Isengard'}));assert(r.ok);assert.equal(r.state.politicalStatus.Isengard.position,3);assert.equal(s.politicalStatus.Isengard.position,2);blocked(s,plan('politics',{nation:'Sauron'}));
s=fixture();s.dice[1].armyMovesUsed=1;blocked(s,plan('recruit',{placements:[{region:'Moria',type:'elite'}]}));s.phase='free-peoples';blocked(s,plan('balrog'));
s=fixture();s.extraDice.saruman=true;r=execute(s,plan('voice-recruit'));assert(r.ok);assert.equal(r.state.armies.length,4);assert.equal(r.state.armies.find(a=>a.region==='Orthanc').units.regular,5);
r=execute(s,plan('voice-upgrade'));assert(r.ok);assert.equal(r.state.armies.find(a=>a.region==='Orthanc').units.regular,2);assert.equal(r.state.armies.find(a=>a.region==='Orthanc').units.elite,2);
s=fixture();s.politicalStatus.Sauron.position=2;r=execute(s,plan('balrog',{bonus:'elite'}));assert(r.ok);assert.equal(r.state.lords.balrog.status,'in-play');assert.equal(r.state.lords.balrog.active,false);assert.equal(r.state.lords.balrog.enteredTurn,2);assert.equal(r.state.politicalStatus.Elves.position,2);assert.equal(r.state.armies[0].units.elite,1);
s=fixture();s.regionStatus.Moria={siege:'fp'};blocked(s,plan('balrog',{bonus:'regular'}));assert(execute(s,plan('balrog')).ok);
s=fixture();r=execute(s,plan('gothmog'));assert(r.ok);assert.equal(r.state.lords.gothmog.location,'Minas Morgul');s.extraDice.witchKing=true;blocked(s,plan('gothmog'));
s=fixture();r=execute(s,plan('minion',{name:'Saruman',region:'Orthanc',minionTimingConfirmed:true}));assert(r.ok);assert(r.state.extraDice.saruman);assert(r.state.armies.find(a=>a.region==='Orthanc').attachedCharacters.includes('Saruman'));
s=fixture();s.politicalStatus.Rohan.position=3;s.dice.push({id:'r',kind:'ruler',symbol:'Character'});r=execute(s,plan('chieftain',{dieId:'r',name:'Ugluk',armyId:s.armies[1].id}));assert(r.ok);assert.equal(r.state.kings.darkChieftains.Ugluk.enteredTurn,2);assert.equal(r.state.dice.find(d=>d.id==='r').used,true);
blocked(s,plan('recruit',{dieId:'r',placements:[{region:'Moria',type:'elite'}]}));
s=fixture();s.dice=[{id:'w',kind:'faction',symbol:'Wild Faction'}];assert(E.validDie(s.dice[0],s));s.dice.push({id:'m',kind:'standard',symbol:'Muster'});assert(!E.validDie(s.dice[0],s));
s=fixture();s.dice=[{id:'m',kind:'lesser-balrog',symbol:'Muster'}];assert(E.validDie(s.dice[0],s));s.dice[0].discarded=true;assert(!E.validDie(s.dice[0],s));
console.log('Muster engine: atomic recruitment, reserves, political and character transactions, constraints and die selection PASS');
