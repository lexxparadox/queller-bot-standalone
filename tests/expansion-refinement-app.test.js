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
const source=fs.readFileSync(__dirname+'/../js/app.js','utf8').replace(/render\(\);\s*\}\)\(\);\s*$/,"globalThis.test={get:()=>state,set:(s,t='turn',m=null)=>{state=s;tab=t;modal=m;render();},fresh,load,render,edit:(id)=>{editId=id;modal='edit-army';tab='board';render();},profile:quellerArmyRecordProfile,openMuster,stage5MusterFlow,setupHTML,phasePanel,shadowCardHandHTML,managedCardFlow,managedPendingLegality,eventCardAssessment,stage5NextRecommendation,stage5ArmyFlow,stage5CharacterFlow,quellerTargetSelection,movementEvaluation,classificationForArmy,warriorsHTML,battleChecklistHTML,charactersHTML,modalHTML,toggleHTML,lesserDieChoice,expansionDicePanelHTML,applyRecommendedShadowMove,kingsCorruptionEligibility,rollKingsCorruptionDecision,kingsHTML};render();})();");
vm.runInContext(source,ctx);
const T=ctx.test;assert(T);


const E=ctx.window.CardEngine,EP=ctx.window.EventPlayability;
function game(ids,expansions=[]){const s=T.fresh();s.expansions=expansions;s.setup=true;s.strategy='Corruption';s.phase='shadow-actions';s.quellerActivated=true;s.fpDice=0;s.dice=[{id:'evt',symbol:'Event',kind:'standard',used:false}];E.initialise(s,'physical');for(const id of ids)E.recordPhysical(s,s.cardDecks.catalog.find(c=>c.id===id));T.set(s);return s;}



const click=id=>{assert(nodes[id]?.onclick,'Missing '+id);nodes[id].onclick();};


let s=game(['base:character:12']);s.strategy='Military';s.dice=[{id:'army',symbol:'Army',kind:'standard',used:false}];
let a=s.armies.find(x=>x.side==='shadow'&&x.region==='Orthanc'),d=s.armies.find(x=>x.side==='free-peoples'&&x.region==="Helm's Deep");
a.region='Ford of Isen';a.units.regular=8;a.units.elite=2;a.units.nazgul=3;d.units.regular=2;d.units.elite=1;s.armies=[a,d];s.politicalStatus.Isengard.position=3;T.set(s);
click('do-recommended-action');click('recommended-confirm');assert(nodes['withdraw-before-combat']);const saved=s.cards.length;
click('withdraw-before-combat');assert.match(html,/No cards are played/);assert(!nodes['combat-no-card']);const yes=nodes['withdraw-confirm'].onclick;yes();
assert.equal(s.activeBattle,null,alerts.join(';'));assert.equal(s.cards.length,saved);assert.equal(s.battles[0].rounds.length,0);assert.equal(s.battles[0].board.withdrawal.preCombatWithdrawal,true);assert.equal(s.regionStatus["Helm's Deep"].siege,'shadow');assert.equal(s.armies.find(x=>x.id===a.id).region,"Helm's Deep");assert(s.dice[0].used);yes();assert.equal(s.battles.length,1);
// Shadow defends, correctly withdraws before cards. Player may choose not to advance.
s=game([]);s.phase='free-peoples';s.fpDice=2;s.dice=[{id:'s',kind:'standard',symbol:'Army',used:false}];a=s.armies.find(x=>x.side==='shadow'&&x.region==='Orthanc');d=s.armies.find(x=>x.side==='free-peoples'&&x.region==="Helm's Deep");d.region='Ford of Isen';s.armies=[a,d];T.set(s);
click('record-fp');click('data-fp-type:Battle');nodes['combat-link-army'].value=d.id;nodes['combat-link-army'].onchange();nodes['combat-link-target'].value='Orthanc';nodes['combat-link-target'].onchange();click('combat-link-confirm');click('combat-retreat-yes');click('withdraw-stay');click('withdraw-confirm');assert.equal(s.activeBattle,null,alerts.join(';'));assert.equal(s.regionStatus.Orthanc.siege,'none');assert.equal(s.armies.find(x=>x.id===d.id).region,'Ford of Isen');assert.equal(s.fpDice,1);assert.equal(s.battles[0].rounds.length,0);
// Persistent corruption target: do not switch when already attempted this turn.
const X=ctx.window.ExceptionEngine;
s=game([],['kings']);s.fpDice=2;s.eyeActivation={moved:4};s.kings.corruptionDecision={turn:s.turn,actionKey:X.actionKey(s),useEye:true,target:'Theoden'};T.set(s);
nodes['attempt-level'].value='2';nodes['attempt-tiles'].value='1';click('attempt-confirm');assert.equal(s.kings.corruptionFocus,'Theoden');assert.equal(s.eyeActivation.moved,3);assert.equal(s.kings.sovereigns.Theoden.corruptionLevel,2);assert.equal(s.kings.sovereigns.Theoden.corruptionTiles,1);
s.phase='shadow-actions';T.set(s);assert(!T.kingsCorruptionEligibility().eligible);assert(!nodes['attempt-confirm']);
s.turn++;s.eyeActivation={moved:1};T.set(s);assert(!T.kingsCorruptionEligibility().eligible);assert(!nodes['attempt-confirm']);
s.eyeActivation={moved:2};T.set(s);assert.equal(s.kings.corruptionDecision.target,'Theoden');assert.equal(s.kings.corruptionDecision.roll,null);assert(nodes['attempt-confirm']);assert.equal(nodes['attempt-level'].value,'2');nodes['attempt-level'].value='3';nodes['attempt-tiles'].value='2';click('attempt-confirm');assert.equal(s.eyeActivation.moved,1);assert.equal(s.kings.sovereigns.Theoden.status,'corrupted');assert.equal(s.kings.sovereigns.Theoden.corruptionLevel,3);assert.equal(s.kings.sovereigns.Theoden.corruptionTiles,0);assert.equal(s.kings.corruptionFocus,null);
// Awakening spends one FP die and definitively clears the focus; next-turn pool timing.
s=game([],['kings']);s.phase='free-peoples';s.fpDice=2;s.politicalStatus.Rohan.status='active';s.kings.corruptionFocus='Theoden';s.kings.sovereigns.Theoden.corruptionLevel=1;s.kings.sovereigns.Theoden.corruptionTiles=1;T.set(s);
click('record-fp');click('data-fp-type:Awaken Sovereign');click('data-fp-awaken:Theoden');click('fp-review');click('fp-yes');assert.equal(s.fpDice,1);assert.equal(s.kings.sovereigns.Theoden.status,'awakened');assert.equal(s.kings.corruptionFocus,null);assert.equal(s.kings.rulerDice.freePeoplesInPool,false);s.turn++;T.set(s);assert.equal(s.kings.rulerDice.freePeoplesInPool,true);
// Fellowship is default and actual progress/corruption changes only after Yes.
s=game([]);s.phase='free-peoples';s.fpDice=2;T.set(s);click('record-fp');click('data-fp-type:Character movement');assert(nodes['fp-ring-move']);assert(!nodes['fp-led']);click('fp-show-companions');assert(nodes['fp-led']);click('fp-show-fellowship');assert(nodes['fp-ring-move']);click('fp-ring-corruption-plus');click('fp-ring-revealed');click('fp-review');assert.equal(s.fellowship.progress,0);click('fp-yes');assert.equal(s.fellowship.progress,1);assert.equal(s.fellowship.revealed,true);assert.equal(s.corruptionPoints,1);assert.equal(s.fpDice,1);
// Every supported catalogue card has a guidance note and summary.
const ER=ctx.window.EventResolution;for(const c of ctx.window.CardCatalog.known(['kings','lords','warriors'])){assert(ER.guidance(c),c.id);assert(ER.desc(c).instruction.length>15,c.id);}
assert.deepEqual(errors,[]);assert.deepEqual(alerts,[]);console.log('Expansion refinement: pre-combat withdrawal, persistent corruption, awakening, Fellowship-first and card guidance passed');
