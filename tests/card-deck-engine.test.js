'use strict';
const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
const ctx=vm.createContext({window:{},console});
for(const n of ['card-catalog.js','card-engine.js'])vm.runInContext(fs.readFileSync(__dirname+'/../js/'+n,'utf8'),ctx);
const E=ctx.window.CardEngine,C=ctx.window.CardCatalog,copy=x=>JSON.parse(JSON.stringify(x));
const setup=(expansions=[],mode='virtual')=>{const s={turn:1,strategy:'Military',cards:[],expansions};E.initialise(s,mode,[],()=>0.5);return s;};
for(let mask=0;mask<8;mask++){
  const ex=['lords','warriors','kings'].filter((_,i)=>mask&(1<<i)),s=setup(ex),d=s.cardDecks;
  const expected={character:24+4*ex.includes('lords')+2*ex.includes('kings'),strategy:24+2*ex.includes('lords')+2*ex.includes('kings'),faction:20*ex.includes('warriors')};
  assert.equal(d.catalog.length,Object.values(expected).reduce((a,b)=>a+b));
  for(const [k,n] of Object.entries(expected))assert.equal(d.remaining[k].length,n);
  for(const [exp,deck,nums] of [['lords','character',[17]],['warriors','character',[1]],['warriors','strategy',[10,11]],['kings','strategy',[1,3,5,6,18]]]){
    for(const n of nums){assert.equal(d.catalog.some(c=>c.id===exp+':'+deck+':'+n),ex.includes(exp));assert.equal(d.catalog.some(c=>c.id==='base:'+deck+':'+n),!ex.includes(exp));}
  }
  assert.equal(new Set(d.catalog.map(c=>c.id)).size,d.catalog.length);assert(d.catalog.every(c=>c.name&&c.symbol));assert(E.verify(s));E.beginTurn(s);assert.equal(s.cards.length,ex.includes('warriors')?3:2);assert(E.verify(s));assert.equal(E.beginTurn(s).length,0);
}
let s=setup();E.beginTurn(s);s=copy(s);assert.equal(E.beginTurn(s).length,0);const id=s.cards[0].id;E.move(s,id,'table');assert(E.verify(s));E.tableDiscard(s,id);assert.throws(()=>E.move(s,id,'discard'));
for(let i=0;i<23;i++)E.draw(s,'character');assert.equal(E.draw(s,'character'),null);assert.equal(E.canDraw(s,'character'),false);assert(E.verify(s));assert(E.overflow(s)[0].count>0);assert(!s.cardDecks.remaining.character.includes(id));
const ex=['lords','warriors','kings'],cards=C.known(ex);
assert.equal(cards.length,78);const find=id=>cards.find(c=>c.id===id);
assert.equal(find('base:character:5').initiative,3);assert.equal(find('kings:strategy:25').initiative,3);assert.equal(find('kings:strategy:25').combatName,'His Power Waxes');assert.equal(find('base:strategy:2').symbol,'army');
assert.equal(find('base:strategy:7').initiative,null);assert.equal(JSON.stringify(find('base:strategy:7').initiativeRange),'[3,5]');assert.equal(find('lords:strategy:25').combatName,'Mûmakil');
assert.equal(find('warriors:faction:1').name,find('warriors:faction:2').name);assert.notEqual(find('warriors:faction:1').id,find('warriors:faction:2').id);
assert.equal(E.pref(find('warriors:faction:1'),'Military'),true);assert.equal(E.pref(find('warriors:faction:3'),'Corruption'),true);assert.equal(E.pref(find('warriors:faction:3'),'Military'),false);
assert(cards.filter(c=>c.deck==='faction').every(c=>c.initiative===null&&c.combatPlayable===false&&c.type==='faction'));
s=setup(ex);E.beginTurn(s);const ordinary=s.cards.find(c=>c.deck==='character');E.move(s,ordinary.id,'discard');const f1=s.cards.find(c=>c.deck==='faction'),f2=E.draw(s,'faction');E.move(s,f1.id,'discard');E.move(s,f2.id,'table');
for(let i=0;i<18;i++)assert(E.draw(s,'faction','Test',()=>0.5));
assert.equal(s.cardDecks.factionCycles,1);assert.equal(JSON.stringify(s.cardDecks.remaining.faction),JSON.stringify([f1.id]));
assert(s.cardDecks.discarded.includes(ordinary.id));assert(s.cardDecks.table.some(c=>c.id===f2.id));assert(E.verify(s));assert.equal(E.draw(s,'faction').id,f1.id);assert.equal(E.canDraw(s,'faction'),false);assert.equal(E.draw(s,'faction'),null);
E.tableDiscard(s,f2.id);assert.equal(s.cardDecks.factionCycles,2);assert.equal(E.draw(s,'faction').id,f2.id);assert(E.verify(s));assert.equal(E.overflow(s).find(x=>x.deck==='faction').count,16);
s=setup(['warriors'],'physical');E.beginTurn(s);assert.equal(s.cardDecks.required.length,3);for(const k of ['character','strategy','faction'])E.recordPhysical(s,E.physicalAvailable(s,k)[0]);assert.equal(s.cardDecks.required.length,0);assert(E.verify(s));const first=E.hand(s,'faction')[0];assert.throws(()=>E.recordPhysical(s,first));E.move(s,first.id,'discard');assert.throws(()=>E.recordPhysical(s,first));for(const c of E.physicalAvailable(s,'faction').slice())E.recordPhysical(s,c);assert.equal(s.cardDecks.factionCycles,1);assert.equal(E.physicalAvailable(s,'faction').length,1);E.recordPhysical(s,first);assert(E.verify(s));assert.equal(E.canDraw(s,'faction'),false);assert.throws(()=>E.recordPhysical(s,C.make('faction',99,'warriors','unknown')));
s=setup();E.beginTurn(s);const old=copy(s);delete old.cardDecks.catalogRevision;old.cardDecks.version=1;const snapshot=JSON.stringify(old.cardDecks.remaining),hand=JSON.stringify(old.cards.map(c=>c.id)),log=JSON.stringify(old.cardDecks.drawLog);old.cardDecks.catalog.find(c=>c.id==='base:character:5').initiative=4;assert(E.migrate(old));assert.equal(old.cardDecks.catalog.find(c=>c.id==='base:character:5').initiative,3);assert.equal(JSON.stringify(old.cardDecks.remaining),snapshot);assert.equal(JSON.stringify(old.cards.map(c=>c.id)),hand);assert.equal(JSON.stringify(old.cardDecks.drawLog),log);assert(!E.migrate(old));assert(E.verify(old));assert(!old.cardDecks.catalogNotice);
s=setup(ex,'physical');delete s.cardDecks.catalogRevision;s.cardDecks.catalog=s.cardDecks.catalog.filter(c=>c.deck!=='faction');assert(E.migrate(s));assert.equal(s.cardDecks.catalog.length,78);assert(E.verify(s));assert(!s.cardDecks.catalogNotice);
s=setup();delete s.cardDecks.catalogRevision;const custom=C.make('character',99,'base','Legacy custom');s.cardDecks.catalog.push(custom);s.cardDecks.remaining.character.push(custom.id);const remaining=JSON.stringify(s.cardDecks.remaining);assert(E.migrate(s));assert.equal(JSON.stringify(s.cardDecks.remaining),remaining);assert(s.cardDecks.catalogNotice);assert(E.verify(s));
console.log('Card deck engine tests passed (all eight expansion combinations, recycling, migration)');
