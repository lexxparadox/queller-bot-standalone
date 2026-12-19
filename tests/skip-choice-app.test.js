'use strict';
// Executes production app render, binding and handlers in a minimal DOM fixture.
// No browser layout or physical interaction is asserted.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),crypto=require('node:crypto');
let html='',nodes={},stored=null,alerts=[],errors=[];
function node(value='',classes=''){const set=new Set(classes.split(/\s+/));return {value,checked:false,disabled:false,options:[],selectedOptions:[],textContent:'',classList:{add:c=>set.add(c),remove:c=>set.delete(c),contains:c=>set.has(c),toggle:(c,on)=>on?set.add(c):set.delete(c)},dataset:{}};}
const root={set innerHTML(v){html=v;nodes={};for(const m of v.matchAll(/<(?:input|button|div|label|select|span|textarea|p|h3)\b[^>]*\bid="([^"]+)"[^>]*>/g)){const n=node(m[0].match(/\bvalue="([^"]*)"/)?.[1]||'',m[0].match(/\bclass="([^"]*)"/)?.[1]||'');n.checked=/\schecked(?:\s|>)/.test(m[0]);n.disabled=/\sdisabled(?:\s|>)/.test(m[0]);nodes[m[1]]=n;}for(const m of v.matchAll(/<select\b[^>]*\bid="([^"]+)"[^>]*>([\s\S]*?)<\/select>/g)){const n=nodes[m[1]];n.options=[...(m[2]||'').matchAll(/<option\b([^>]*)>(.*?)<\/option>/g)].map(x=>({value:x[1].match(/value="([^"]*)"/)?.[1]??x[2],selected:/\bselected\b/.test(x[1]),disabled:/\bdisabled\b/.test(x[1])}));n.value=(n.options.find(o=>o.selected)||n.options[0])?.value||'';Object.defineProperty(n,'selectedOptions',{get:()=>n.options.filter(o=>o.value===n.value)});}},get innerHTML(){return html;}};
const doc={querySelector:s=>s==='#app'?root:nodes[s.slice(1)]||null,querySelectorAll:s=>{if(/^\[data-fp-[a-z-]+\]$/.test(s)){const key=s.slice(1,-1),re=new RegExp('<button\\b[^>]*\\b'+key+'="([^"]*)"[^>]*>','g');return [...html.matchAll(re)].map(m=>{const x=node();x.disabled=/\sdisabled(?:\s|>)/.test(m[0]);x.getAttribute=k=>k===key?m[1].replace(/&amp;/g,'&').replace(/&#39;/g,"'").replace(/&quot;/g,'"'):null;nodes[key+':'+x.getAttribute(key)]=x;return x;});}if(s==='[data-used]')return [...html.matchAll(/data-used="([^"]+)"/g)].map(m=>{const x=node();x.dataset.used=m[1];nodes['die-'+m[1]]=x;return x;});return [];},getElementById:id=>nodes[id]||null};
const ctx=vm.createContext({window:{},document:doc,localStorage:{getItem:()=>stored,setItem:(_,v)=>{stored=v;}},crypto:crypto.webcrypto,alert:x=>alerts.push(x),confirm:()=>true,console:{...console,error:(...x)=>errors.push(x)}});
for(const n of ['queller-engine.js','muster-engine.js','card-catalog.js','card-engine.js','event-playability.js','event-selection.js','table-effects.js','exception-engine.js','event-resolution.js','combat-engine.js'])vm.runInContext(fs.readFileSync(__dirname+'/../js/'+n,'utf8'),ctx);
ctx.QuellerEngine=ctx.window.QuellerEngine;
const source=fs.readFileSync(__dirname+'/../js/app.js','utf8').replace(/render\(\);\s*\}\)\(\);\s*$/,"globalThis.test={get:()=>state,set:(s,t='turn',m=null)=>{state=s;tab=t;modal=m;render();},fresh,load,render,edit:(id)=>{editId=id;modal='edit-army';tab='board';render();},profile:quellerArmyRecordProfile,openMuster,stage5MusterFlow,setupHTML,phasePanel,shadowCardHandHTML,managedCardFlow,managedPendingLegality,eventCardAssessment,choiceIdentity,skippedChoices,stage5NextRecommendation,stage5ArmyFlow,stage5CharacterFlow,quellerTargetSelection,movementEvaluation,classificationForArmy,warriorsHTML,battleChecklistHTML,charactersHTML,modalHTML,toggleHTML};render();})();");
vm.runInContext(source,ctx);
const T=ctx.test;assert(T);


const E=ctx.window.CardEngine,EP=ctx.window.EventPlayability;
function game(ids,expansions=[]){const s=T.fresh();s.expansions=expansions;s.setup=true;s.strategy='Corruption';s.phase='shadow-actions';s.quellerActivated=true;s.fpDice=0;s.dice=[{id:'evt',symbol:'Event',kind:'standard',used:false}];E.initialise(s,'physical');for(const id of ids)E.recordPhysical(s,s.cardDecks.catalog.find(c=>c.id===id));T.set(s);return s;}



const click=id=>{assert(nodes[id]?.onclick,'Missing '+id);nodes[id].onclick();};

// Reject a card without changing its hand membership, die pool, or board.
const key=r=>T.choiceIdentity(r.action,r.flow);
const rec=()=>T.stage5NextRecommendation();
let s=game(['base:character:12','base:character:2']);s.fellowship.revealed=true;s.armies=[];s.dice.unshift({id:'chr',symbol:'Character',kind:'standard',used:false});T.set(s);
const card=rec();assert.equal(card.action.cardId,'base:character:12');
const before=JSON.stringify(s.cards),dice=JSON.stringify(s.dice);
click('do-recommended-action');const stale=nodes['skip-managed-choice'].onclick;stale();assert.equal(JSON.stringify(s.cards),before);assert.equal(JSON.stringify(s.dice),dice);assert.notEqual(key(rec()),key(card));assert.equal(T.skippedChoices().length,1);stale();assert.equal(T.skippedChoices().length,1);assert(E.verify(s));
T.set(T.load());s=T.get();assert.notEqual(key(rec()),key(card));click('reset-skipped-choices');assert.equal(key(rec()),key(card));assert.equal(T.skippedChoices().length,0);
click('skip-recommended-action');assert.notEqual(key(rec()),key(card));assert.equal(s.cards.length,2);assert(s.dice.every(d=>!d.used));assert(E.verify(s));
// A rejected movement does not move an army or consume any of the die.
s=game([]);s.strategy='Military';s.dice=[{id:'army',symbol:'Army',kind:'standard',used:false}];T.set(s);
const firstMove=rec(),armySnapshot=JSON.stringify(s.armies);assert.equal(firstMove.flow,'Army');click('do-recommended-action');click('skip-recommended-modal');assert.equal(JSON.stringify(s.armies),armySnapshot);assert(!s.dice[0].used);assert.notEqual(key(rec()),key(firstMove));click('do-recommended-action');click('recommended-confirm');assert.equal(s.dice[0].armyMovesUsed,1);assert.equal(T.skippedChoices().length,0);assert(!s.dice[0].used);
// Muster: choose a different plan before committing.
s=game([]);s.strategy='Military';s.dice=[{id:'must',symbol:'Muster',kind:'standard',used:false}];T.set(s);const firstMuster=rec();assert.equal(firstMuster.flow,'Muster');const politics=JSON.stringify(s.politicalStatus);
click('do-recommended-action');click('apply-muster');click('skip-muster-confirm');assert.equal(JSON.stringify(s.politicalStatus),politics);assert(!s.dice[0].used);assert.notEqual(key(rec()),key(firstMuster));click('do-recommended-action');click('apply-muster');click('muster-yes');assert(T.get().dice[0].used);assert.equal(T.skippedChoices().length,0);
// A reserved physical draw may be cancelled before any physical change.
s=game([]);s.armies=[];T.set(s);const firstDraw=rec();assert(firstDraw.action.deck);click('do-recommended-action');click('managed-action-yes');assert(s.cardDecks.pendingDraw);click('skip-physical-draw');assert(!s.cardDecks.pendingDraw);assert(!s.dice[0].used);assert.notEqual(key(rec()),key(firstDraw));assert(rec().action.deck);click('skip-recommended-action');assert(!nodes['do-recommended-action']);assert(nodes['reset-skipped-choices']);assert(!s.dice[0].used);click('reset-skipped-choices');assert.equal(key(rec()),key(firstDraw));
// The physical state reconciliation route preserves the die when abandoned.
s=game([]);s.armies=[];s.characters['Witch-king']={location:'Moria',status:'in-play'};s.dice=[{id:'char',symbol:'Character',kind:'standard',used:false}];T.set(s);const wk=rec();assert.equal(wk.action.reasonCode,'witch-king-placement');click('do-recommended-action');click('recommended-reconcile');assert(s.pendingRecommendedPhysical);T.set(T.load());s=T.get();click('skip-recommended-physical');assert(!s.pendingRecommendedPhysical);assert(!s.dice[0].used);assert(T.skippedChoices().includes(key(wk)));assert(!nodes['do-recommended-action']||key(rec())!==key(wk));
// Attack recommendation can be rejected before the first combat round.
s=game([]);s.strategy='Military';s.dice=[{id:'army',symbol:'Army',kind:'standard',used:false}];let a=s.armies.find(x=>x.side==='shadow'&&x.region==='Orthanc'),defender=s.armies.find(x=>x.side==='free-peoples'&&x.region==="Helm's Deep");a.region='Ford of Isen';a.units.regular=8;a.units.elite=2;a.units.nazgul=3;defender.units.regular=1;defender.units.elite=0;s.armies=[a,defender];s.politicalStatus.Isengard.position=3;T.set(s);const attack=rec();assert.equal(attack.action.action,'attack');click('do-recommended-action');click('recommended-confirm');assert(s.activeBattle);click('combat-skip-attack');assert(!s.activeBattle);assert(!s.dice[0].used);assert(!nodes['do-recommended-action']||key(rec())!==key(attack));
// A combat card may be rejected without discarding it.
s=game(['base:strategy:9','base:character:15']);s.phase='free-peoples';s.strategy='Military';s.dice=[{id:'army',symbol:'Army',kind:'standard',used:false}];T.set(s);click('begin-combat');nodes['combat-context'].value='defend-field';nodes['combat-context'].onchange();click('combat-fp-played');click('combat-legal-yes');assert(nodes['combat-skip-choice']);const combatId=s.activeBattle.recommendation.id,hand=JSON.stringify(s.cards);click('combat-skip-choice');assert.equal(JSON.stringify(s.cards),hand);assert(!s.activeBattle.result);assert.notEqual(s.activeBattle.recommendation?.id,combatId);assert(!s.dice[0].used);
assert.deepEqual(errors,[]);console.log('Next choice: cards, movement, Muster, physical draws/reconciliation, attacks, combat, reset, reload and no-spend regression PASS');
