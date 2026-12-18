'use strict';
// Executes production app render, binding and handlers in a minimal DOM fixture.
// No browser layout or physical interaction is asserted.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),crypto=require('node:crypto');
let html='',nodes={},stored=null,alerts=[],errors=[];
function node(value='',classes=''){const set=new Set(classes.split(/\s+/));return {value,checked:false,disabled:false,options:[],selectedOptions:[],textContent:'',classList:{add:c=>set.add(c),remove:c=>set.delete(c),contains:c=>set.has(c),toggle:(c,on)=>on?set.add(c):set.delete(c)},dataset:{}};}
const root={set innerHTML(v){html=v;nodes={};for(const m of v.matchAll(/<(?:input|button|div|label|select|span|textarea|p|h3)\b[^>]*\bid="([^"]+)"[^>]*>/g)){const n=node(m[0].match(/\bvalue="([^"]*)"/)?.[1]||'',m[0].match(/\bclass="([^"]*)"/)?.[1]||'');n.checked=/\schecked(?:\s|>)/.test(m[0]);n.disabled=/\sdisabled(?:\s|>)/.test(m[0]);nodes[m[1]]=n;}for(const m of v.matchAll(/<select\b[^>]*\bid="([^"]+)"[^>]*>([\s\S]*?)<\/select>/g)){const n=nodes[m[1]];n.options=[...(m[2]||'').matchAll(/<option\b([^>]*)>(.*?)<\/option>/g)].map(x=>({value:x[1].match(/value="([^"]*)"/)?.[1]??x[2],selected:/\bselected\b/.test(x[1]),disabled:/\bdisabled\b/.test(x[1])}));n.value=(n.options.find(o=>o.selected)||n.options[0])?.value||'';Object.defineProperty(n,'selectedOptions',{get:()=>n.options.filter(o=>o.value===n.value)});}},get innerHTML(){return html;}};
const doc={querySelector:s=>s==='#app'?root:nodes[s.slice(1)]||null,querySelectorAll:s=>{if(/^\[data-fp-[a-z-]+\]$/.test(s)){const key=s.slice(1,-1),re=new RegExp('<button\\b[^>]*\\b'+key+'="([^"]*)"[^>]*>','g');return [...html.matchAll(re)].map(m=>{const x=node();x.disabled=/\sdisabled(?:\s|>)/.test(m[0]);x.getAttribute=k=>k===key?m[1].replace(/&amp;/g,'&').replace(/&#39;/g,"'").replace(/&quot;/g,'"'):null;nodes[key+':'+x.getAttribute(key)]=x;return x;});}if(s==='[data-used]')return [...html.matchAll(/data-used="([^"]+)"/g)].map(m=>{const x=node();x.dataset.used=m[1];nodes['die-'+m[1]]=x;return x;});return [];},getElementById:id=>nodes[id]||null};
const ctx=vm.createContext({window:{},document:doc,localStorage:{getItem:()=>stored,setItem:(_,v)=>{stored=v;}},crypto:crypto.webcrypto,alert:x=>alerts.push(x),confirm:()=>true,console:{...console,error:(...x)=>errors.push(x)}});
for(const n of ['queller-engine.js','muster-engine.js','card-catalog.js','card-engine.js','event-playability.js','event-selection.js'])vm.runInContext(fs.readFileSync(__dirname+'/../js/'+n,'utf8'),ctx);
ctx.QuellerEngine=ctx.window.QuellerEngine;
const source=fs.readFileSync(__dirname+'/../js/app.js','utf8').replace(/render\(\);\s*\}\)\(\);\s*$/,"globalThis.test={get:()=>state,set:(s,t='turn',m=null)=>{state=s;tab=t;modal=m;render();},fresh,load,render,openMuster,stage5MusterFlow,setupHTML,phasePanel,shadowCardHandHTML,managedCardFlow,managedPendingLegality,eventCardAssessment,stage5NextRecommendation,warriorsHTML,battleChecklistHTML,charactersHTML,modalHTML,toggleHTML};render();})();");
vm.runInContext(source,ctx);
const T=ctx.test;assert(T);


const E=ctx.window.CardEngine,EP=ctx.window.EventPlayability;
function game(ids,expansions=[]){const s=T.fresh();s.expansions=expansions;s.setup=true;s.strategy='Corruption';s.phase='shadow-actions';s.quellerActivated=true;s.fpDice=0;s.dice=[{id:'evt',symbol:'Event',kind:'standard',used:false}];E.initialise(s,'physical');for(const id of ids)E.recordPhysical(s,s.cardDecks.catalog.find(c=>c.id===id));T.set(s);return s;}
let s=game(['base:character:12','base:character:2']);T.set(s,'cards');assert.match(html,/Fellowship is hidden/);assert.match(html,/Special Hunt tile placement/);assert.match(html,/Playable/);assert.match(html,/Not playable/);
T.set(s);nodes['die-evt'].onclick();assert(!nodes['managed-legal-yes']);assert.match(html,/Play The Ring is Mine/);assert(nodes['managed-action-yes']);const play=nodes['managed-action-yes'].onclick;play();assert(s.dice[0].used);assert.deepEqual(Array.from(s.cardDecks.discarded),['base:character:2']);assert.equal(s.cards.length,1);assert(E.verify(s));play();assert.equal(s.cards.length,1);
s=game(['base:character:12']);s.fellowship.revealed=true;T.set(s);nodes['die-evt'].onclick();assert.match(html,/Play Morgul Wound/);const stale=nodes['managed-action-yes'].onclick;s.fellowship.revealed=false;stale();assert(!s.dice[0].used);assert.equal(s.cards.length,1);assert(!s.cardDecks.pendingDraw);
s=game(['base:character:14']);s.fellowship.revealed=true;T.set(s);nodes['die-evt'].onclick();assert.match(html,/Confirm the guide, remaining Companions and Hunt tile availability/);assert(!nodes['managed-action-yes']);const answer=nodes['managed-legal-yes'].onclick;answer();assert(nodes['managed-action-yes']);assert.match(html,/Play The Breaking of the Fellowship/);assert(!nodes['managed-legal-yes']);assert.equal(s.cards.length,1);assert(!s.dice[0].used);answer();assert.equal(s.cards.length,1);s.armies[0].units.regular++;assert.equal(EP.effective(s,s.cards[0],s.dice[0]).status,'needs-confirmation');nodes['managed-action-yes'].onclick();assert(!s.dice[0].used);
T.set(s);nodes['die-evt'].onclick();nodes['managed-legal-no'].onclick();assert.match(html,/Draw Character card/);assert(!nodes['managed-legal-yes']);nodes['managed-action-yes'].onclick();assert.equal(s.cardDecks.pendingDraw.deck,'character');assert(!s.dice[0].used);
s=game(['base:character:21']);s.characters.Saruman.status='in-play';s.extraDice.saruman=true;T.set(s);nodes['die-evt'].onclick();assert.match(html,/Play The Palantír of Orthanc/);assert.equal(nodes['managed-destination'].value,'table');nodes['managed-action-yes'].onclick();assert.equal(s.cardDecks.table.length,1);assert.equal(s.cardDecks.table[0].id,'base:character:21');assert(s.dice[0].used);

// The Event 2 branch uses a Character die before the Event die; explicit
// military/corruption entry is not displaced by the ordinary initiative rule.
s=game(['base:character:2','base:character:12']);s.fellowship.revealed=true;s.armies=[];s.dice.unshift({id:'chr',symbol:'Character',kind:'standard',used:false});T.set(s);
const next=T.stage5NextRecommendation();assert.equal(next.action.cardId,'base:character:12');assert.equal(next.die.selectedDieId,'chr');
assert.equal(T.managedCardFlow(s.dice[0]).cardId,'base:character:12');
assert.equal(T.managedCardFlow(s.dice[1]).cardId,'base:character:12');
// Unknown printed criterion is separate from legal/useless checks. No die
// is consumed while recording the fact, and the catalogue remembers it.
s=game(['base:character:2','kings:strategy:3'],['kings']);s.fellowship.revealed=true;s.cards.find(c=>c.id==='kings:strategy:3').onTable=true;T.set(s);nodes['die-evt'].onclick();
assert.match(html,/Check printed Event criterion/);assert(!nodes['managed-action-yes']);nodes['managed-legal-no'].onclick();
assert.equal(s.cards.find(c=>c.id==='kings:strategy:3').eventPriorityFacts.revealed,false);assert.equal(s.cardDecks.catalog.find(c=>c.id==='kings:strategy:3').eventPriorityFacts.revealed,false);assert(!s.dice[0].used);
assert.match(html,/Can the Event effect add Fellowship corruption/);nodes['managed-legal-no'].onclick();assert.equal(s.cards.length,2);assert(!s.dice[0].used);assert.match(html,/Play The Ring is Mine/);
assert.deepEqual(errors,[]);
console.log('Automatic Event playability application integration passed');
