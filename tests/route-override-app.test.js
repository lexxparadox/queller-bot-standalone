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
const source=fs.readFileSync(__dirname+'/../js/app.js','utf8').replace(/render\(\);\s*\}\)\(\);\s*$/,"globalThis.test={get:()=>state,set:(s,t='turn',m=null)=>{state=s;tab=t;modal=m;render();},fresh,load,render,edit:(id)=>{editId=id;modal='edit-army';tab='board';render();},profile:quellerArmyRecordProfile,openMuster,stage5MusterFlow,setupHTML,phasePanel,shadowCardHandHTML,managedCardFlow,managedPendingLegality,eventCardAssessment,stage5NextRecommendation,overrideContext,stage5ArmyFlow,stage5CharacterFlow,quellerTargetSelection,movementEvaluation,classificationForArmy,warriorsHTML,battleChecklistHTML,charactersHTML,modalHTML,toggleHTML};render();})();");
vm.runInContext(source,ctx);
const T=ctx.test;assert(T);


const E=ctx.window.CardEngine,EP=ctx.window.EventPlayability;
function game(ids,expansions=[]){const s=T.fresh();s.expansions=expansions;s.setup=true;s.strategy='Corruption';s.phase='shadow-actions';s.quellerActivated=true;s.fpDice=0;s.dice=[{id:'evt',symbol:'Event',kind:'standard',used:false}];E.initialise(s,'physical');for(const id of ids)E.recordPhysical(s,s.cardDecks.catalog.find(c=>c.id===id));T.set(s);return s;}



const click=id=>{assert(nodes[id]?.onclick,'Missing '+id);nodes[id].onclick();};

// Recreate the live-test position: Orthanc -> Ford of Isen -> Helm's Deep.
function isen(symbol='Army'){
 const s=game([]);s.strategy='Military';s.dice=[{id:'chosen',symbol,kind:'standard',used:false}];
 const a=s.armies.find(a=>a.side==='shadow'&&a.region==='Orthanc'),ford=s.armies.find(a=>a.side==='free-peoples'&&a.region==='Ford of Isen'),helm=s.armies.find(a=>a.side==='free-peoples'&&a.region==="Helm's Deep");
 a.units={...a.units,regular:4,elite:1,nazgul:1};ford.units.regular=2;ford.units.elite=0;helm.units.regular=1;helm.units.elite=0;s.armies=[a,ford,helm];s.politicalStatus.Isengard.position=3;
 T.set(s);return {s,a,ford,helm};
}
let {s,a,ford,helm}=isen(),t=T.quellerTargetSelection(a),m=T.movementEvaluation(a,t);
assert.equal(t.target.region,"Helm's Deep",JSON.stringify(t.target));assert.equal(m.nextRegion,'Ford of Isen',JSON.stringify(m));assert.equal(m.action,'attack');assert.equal(m.blockingAttack,true);assert(m.distance<m.clearDistance);
let r=T.stage5NextRecommendation();assert.equal(r.action.target,'Ford of Isen',JSON.stringify(r));assert.equal(r.action.strategicTarget,"Helm's Deep");assert.equal(r.action.action,'attack');assert.match(html,/Attack Ford of Isen/);click('do-recommended-action');assert.match(html,/attack Ford of Isen/);click('recommended-confirm');assert.equal(s.activeBattle.shadowAction.target,'Ford of Isen');assert.equal(s.activeBattle.shadowAction.strategicTarget,"Helm's Deep");assert.equal(a.region,'Orthanc');assert(!s.dice[0].used);click('combat-skip-attack');assert(!s.activeBattle);assert(!s.dice[0].used);m=T.movementEvaluation(a,t);assert.equal(m.action,'move');assert.notEqual(m.nextRegion,'Ford of Isen');
// A large defender disqualifies the shortcut. Manual decision is still accessible.
({s,a,ford,helm}=isen());ford.units.regular=10;ford.units.elite=0;T.set(s);m=T.movementEvaluation(a,T.quellerTargetSelection(a));assert.notEqual(m.action,'attack',JSON.stringify(m));
click('override-shadow-move');assert.match(html,/Choose move or attack/);let o=T.overrideContext();assert.equal(o.a.id,a.id);assert(o.options.some(x=>x.name==='Ford of Isen'&&x.attack));let n=o.options.findIndex(x=>x.name==='Ford of Isen');
click('override-dest-'+n);assert(!s.dice[0].used);assert.equal(a.region,'Orthanc');click('override-cancel');assert(!s.activeBattle);assert.equal(a.region,'Orthanc');
// Select manual move, keep the exact die, and prevent a second move of same army.
click('override-shadow-move');o=T.overrideContext();n=o.options.findIndex(x=>x.name==='Gap of Rohan');click('override-map-'+n);const oldYes=nodes['override-confirm'].onclick;oldYes();assert.equal(a.region,'Gap of Rohan');assert.equal(s.dice[0].armyMovesUsed,1);assert(!s.dice[0].used);oldYes();assert.equal(s.dice[0].armyMovesUsed,1);assert(!nodes['override-shadow-move']);assert.equal(T.stage5NextRecommendation().action.action,'end-army-action');
// Character-capable die: manual move uses exactly one die.
({s,a}=isen('Character'));click('override-shadow-move');o=T.overrideContext();assert.equal(o.p.flow,'Character');n=o.options.findIndex(x=>x.name==='Gap of Rohan');click('override-dest-'+n);click('override-confirm');assert.equal(a.region,'Gap of Rohan');assert(s.dice[0].used);
// Manual attack reserves the explicitly selected die, not the recommended move.
({s,a,ford}=isen());s.dice.push({id:'other',symbol:'Character',kind:'standard',used:false});T.set(s);click('override-shadow-move');o=T.overrideContext();n=o.choices.findIndex(x=>x.id==='other');click('override-die-'+n);o=T.overrideContext();n=o.options.findIndex(x=>x.name==='Ford of Isen');click('override-map-'+n);click('override-confirm');assert(s.activeBattle);assert.equal(s.activeBattle.shadowAction.dieId,'other');assert(s.dice.every(d=>!d.used));assert.equal(a.region,'Orthanc');click('combat-cancel');assert(!s.activeBattle);assert(s.dice.every(d=>!d.used));
click('override-shadow-move');o=T.overrideContext();n=o.choices.findIndex(x=>x.id==='other');click('override-die-'+n);o=T.overrideContext();n=o.options.findIndex(x=>x.name==='Ford of Isen');click('override-dest-'+n);click('override-confirm');click('combat-fp-none');if(nodes['combat-witch-no'])click('combat-witch-no');click('combat-no-card');const done=nodes['combat-finish'].onclick;done();assert(s.dice[1].used);assert(!s.dice[0].used);assert.equal(a.region,'Orthanc');assert(!s.activeBattle);done();assert.equal(s.battles.length,1);

// No auto attacks into a siege or when the attacking nation is not at war.
({s,a}=isen());s.politicalStatus.Isengard.position=2;T.set(s);assert(!T.movementEvaluation(a,T.quellerTargetSelection(a)).blockingAttack);s.politicalStatus.Isengard.position=3;s.regionStatus['Orthanc'].siege='fp';T.set(s);assert(!T.movementEvaluation(a,T.quellerTargetSelection(a)).blockingAttack);
assert.deepEqual(errors,[]);console.log('Isen shortcut and manual map movement / attack transactions PASS');
