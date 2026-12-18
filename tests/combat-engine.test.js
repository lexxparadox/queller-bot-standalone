'use strict';
const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
const ctx=vm.createContext({window:{},console});
for(const n of ['card-catalog.js','card-engine.js','combat-engine.js'])vm.runInContext(fs.readFileSync(__dirname+'/../js/'+n,'utf8'),ctx);
const E=ctx.window.CardEngine,B=ctx.window.CombatEngine;
const copy=x=>JSON.parse(JSON.stringify(x)),rng=()=>0.99;
function setup(ids=[],expansions=[],mode='virtual'){
 const s={turn:2,strategy:'Military',expansions,cards:[],dice:[{id:'battle-die',used:false}],activeBattle:null};
 E.initialise(s,mode,[],()=>0.5);
 for(const id of ids){const c=s.cardDecks.catalog.find(c=>c.id===id);assert(c,id);if(mode==='physical')E.recordPhysical(s,c);else{const a=s.cardDecks.remaining[c.deck];a.splice(a.indexOf(id),1);a.unshift(id);E.draw(s,c.deck);}}
 s.activeBattle=B.create('battle');return s;
}
const c=(n,e='base')=>e+':character:'+n,st=(n,e='base')=>e+':strategy:'+n,f=n=>'warriors:faction:'+n;
function context(s,x,fp='played',wk=false){Object.assign(s.activeBattle,{context:x,fpChoice:fp,witchKing:wk,retreatInto:false});return s.activeBattle;}
function answer(s,legal=()=>true,callIds=[],facts={revealed:false,protect:false,initiative:3}){
 const b=s.activeBattle;let r=B.evaluate(s,b),i=0;
 while(['legal','calls','metadata'].includes(r.status)&&i++<25){
  if(r.status==='legal')r=B.recordLegal(s,b,r.candidate.id,legal(r.candidate),rng);
  else if(r.status==='calls')r=B.recordCalls(s,b,callIds,rng);
  else r=B.recordFact(s,b,r.candidate.id,r.field,facts[r.field],rng);
 }
 assert(i<25,'Question loop did not converge');return B.choose(s,b,rng);
}
// Nothing is considered until the human commits their card or no-card decision.
let s=setup([st(9),c(15)]),b=s.activeBattle;b.context='defend-field';assert.equal(B.evaluate(s,b).status,'fp');b.fpChoice='played';let r=answer(s);assert.equal(r.selected.id,st(9));assert.equal(r.branch,'defense');assert.equal(s.cards.length,2);
const snapshot=JSON.stringify(s.dice);B.commit(s,b,st(9));assert.equal(s.cards.length,1);assert(s.cardDecks.discarded.includes(st(9)));assert(E.verify(s));assert.throws(()=>B.commit(s,b,st(9)));assert.equal(JSON.stringify(s.dice),snapshot);B.sorcerer(s,b,false);B.nextRound(b);assert.equal(b.round,2);assert.equal(b.fpChoice,null);assert.equal(B.evaluate(s,b).retreat,true);B.commit(s,b,null);assert.throws(()=>B.nextRound(b));B.finish(s,b);assert.equal(s.battles[0].rounds.length,2);assert.equal(s.activeBattle,null);
s=setup([st(9),st(3),c(15)]);context(s,'defend-field','none');assert.equal(answer(s).selected.id,c(15));
s=setup([st(9),c(15)]);context(s,'defend-field');assert.equal(answer(s,x=>x.id!==st(9)).selected.id,c(15));
s=setup([st(9),c(15)]);b=context(s,'defend-stronghold');b.retreatInto=null;assert.equal(B.evaluate(s,b).status,'stronghold');b.retreatInto=true;assert.equal(B.evaluate(s,b).retreat,true);
s=setup([st(9),c(17),c(15),c(8)]);context(s,'sortie');r=answer(s);assert.equal(r.selected.id,c(15),'sortie selects character with low initiative and no protected event flags');
s=setup([c(17),st(9),c(15)]);b=context(s,'attack-field','played',true);assert.equal(answer(s).selected.id,st(9));B.commit(s,b,st(9));const before=s.cards.length;assert.equal(b.sorcerer.status,'ask');B.sorcerer(s,b,true);assert.equal(s.cards.length,before+1);assert.equal(s.cards.at(-1).deck,'strategy');assert.throws(()=>B.sorcerer(s,b,true));assert(E.verify(s));B.nextRound(b);assert.equal(b.legal[st(9)],undefined);assert.equal(b.sorcerer,null);assert.equal(b.round,2);
s=setup([c(17),st(9),c(15)]);context(s,'attack-field');assert.equal(answer(s).status,'none');
s=setup([c(17),st(9),c(15)]);b=context(s,'attack-siege');assert.equal(answer(s).selected.id,c(17));B.commit(s,b,c(17));assert.equal(b.sorcerer,null,'Witch-king explicitly not present');
s=setup([st(9),st(3),st(2),st(4),c(15)]);context(s,'attack-field');assert.equal(answer(s).selected.id,st(9),'five ordinary cards permit attack'); 
s=setup([st(9),st(3),st(2),st(4),f(1),f(2),f(3)],['warriors']);context(s,'attack-field');assert.equal(B.evaluate(s,s.activeBattle).status,'calls');assert.equal(answer(s).status,'none','Faction Event cards do not enlarge normal hand');
const ids=['call:corsairs-doom','call:spiders-speed'];s=setup([st(9),c(15)],['warriors']);b=context(s,'attack-field');r=answer(s,()=>true,ids);assert.equal(r.selected.id,'call:spiders-speed','Call to Battle tie selected via injected RNG, not initiative');assert.equal(b.recommendation.tie,2);const chosen=b.recommendation.id,cardCount=s.cards.length,disc=s.cardDecks.discarded.length;const saved=copy(s);assert.equal(B.choose(saved,saved.activeBattle,()=>0).selected.id,chosen,'reload must not reroll');B.resetAssessment(b);r=B.recordCalls(s,b,ids,()=>0);assert.equal(r.selected.id,chosen,'recheck same equal set must not reroll');B.commit(s,b,chosen);assert.equal(s.cards.length,cardCount);assert.equal(s.cardDecks.discarded.length,disc);assert.equal(b.sorcerer,null);B.nextRound(b);b.fpChoice='played';assert.equal(B.evaluate(s,b).status,'calls');assert.equal(answer(s,()=>true,[chosen]).selected.id,chosen,'Call to Battle reusable next round');
s=setup([c(17),st(9),c(15)],['warriors']);context(s,'attack-field');assert.equal(answer(s,()=>true,[ids[0]]).selected.id,c(17),'legal Call opens small-hand attack, Durin first');
s=setup([c(17),st(9),c(15)]);E.move(s,c(17),'table');b=context(s,'attack-field');r=answer(s);assert.equal(r.selected.source,'table');B.commit(s,b,c(17));assert.equal(s.cardDecks.table.length,0);assert(s.cardDecks.discarded.includes(c(17)));assert(E.verify(s));
s=setup([c(9),c(5),c(8),c(1)]);context(s,'sortie');assert.equal(answer(s).selected.id,c(5),'protect corruption, Hunt tile and reveal events');
s=setup([st(25,'kings'),st(26,'kings')],['kings']);b=context(s,'attack-siege');r=B.evaluate(s,b);while(r.status==='legal')r=B.recordLegal(s,b,r.candidate.id,true,rng);assert.equal(r.status,'metadata');r=answer(s,()=>true,[],{revealed:false,protect:false,initiative:3});assert.equal(b.recommendation.tie,2);
s=setup([st(25,'kings')],['kings']);context(s,'attack-siege');assert.equal(answer(s).selected.id,st(25,'kings'),'single legal card never asks unnecessary metadata');
s=setup([st(7),st(2)]);context(s,'attack-siege');assert.equal(answer(s).selected.id,st(7),'multi-phase Mumakil compares first printed initiative');
s=setup([st(9)],[],'physical');b=context(s,'attack-siege','played',true);r=answer(s);B.commit(s,b,r.selected.id);B.sorcerer(s,b,true);assert.equal(b.sorcerer.status,'physical');assert.throws(()=>B.nextRound(b));B.physicalDraw(s,b,st(10));assert.equal(b.sorcerer.status,'drawn');assert.throws(()=>B.physicalDraw(s,b,st(11)));assert(E.verify(s));
s=setup([st(9)],['kings']);b=context(s,'attack-siege');s.kings={darkChieftains:{Ugluk:{status:'in-play'}}};r=answer(s);const originalDice=JSON.stringify(s.dice);assert.throws(()=>B.commit(s,b,r.selected.id,'The Black Serpent'));B.commit(s,b,r.selected.id,'Ugluk');assert.equal(b.result.substitute,'I Command');assert(s.cardDecks.discarded.includes(st(9)));assert.equal(JSON.stringify(s.dice),originalDice);assert.throws(()=>B.commit(s,b,r.selected.id,'Ugluk'));assert(E.verify(s));
assert.equal(B.calls.length,6);assert.equal(new Set(B.calls.map(c=>c.id)).size,6);
console.log('Combat selection: all four priorities, legal gating, retention, ties, repeated rounds, retreat branches, table card, reusable faction cards, Sorcerer, and exact-once commit PASS');
