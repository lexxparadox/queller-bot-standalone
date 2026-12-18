'use strict';
// Executes production app render, binding and handlers in a minimal DOM fixture.
// No browser layout or physical interaction is asserted.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),crypto=require('node:crypto');
let html='',nodes={},stored=null,alerts=[],errors=[];
function node(value='',classes=''){const set=new Set(classes.split(/\s+/));return {value,checked:false,disabled:false,options:[],selectedOptions:[],textContent:'',classList:{add:c=>set.add(c),remove:c=>set.delete(c),contains:c=>set.has(c),toggle:(c,on)=>on?set.add(c):set.delete(c)},dataset:{}};}
const root={set innerHTML(v){html=v;nodes={};for(const m of v.matchAll(/<(?:input|button|div|label|select|span|textarea|p|h3)\b[^>]*\bid="([^"]+)"[^>]*>/g)){const n=node(m[0].match(/\bvalue="([^"]*)"/)?.[1]||'',m[0].match(/\bclass="([^"]*)"/)?.[1]||'');n.checked=/\schecked(?:\s|>)/.test(m[0]);n.disabled=/\sdisabled(?:\s|>)/.test(m[0]);nodes[m[1]]=n;}for(const m of v.matchAll(/<select\b[^>]*\bid="([^"]+)"[^>]*>([\s\S]*?)<\/select>/g)){const n=nodes[m[1]];n.options=[...(m[2]||'').matchAll(/<option\b([^>]*)>(.*?)<\/option>/g)].map(x=>({value:x[1].match(/value="([^"]*)"/)?.[1]??x[2],selected:/\bselected\b/.test(x[1]),disabled:/\bdisabled\b/.test(x[1])}));n.value=(n.options.find(o=>o.selected)||n.options[0])?.value||'';Object.defineProperty(n,'selectedOptions',{get:()=>n.options.filter(o=>o.value===n.value)});}},get innerHTML(){return html;}};
const doc={querySelector:s=>s==='#app'?root:nodes[s.slice(1)]||null,querySelectorAll:s=>{if(/^\[data-fp-[a-z-]+\]$/.test(s)){const key=s.slice(1,-1),re=new RegExp('<button\\b[^>]*\\b'+key+'="([^"]*)"[^>]*>','g');return [...html.matchAll(re)].map(m=>{const x=node();x.disabled=/\sdisabled(?:\s|>)/.test(m[0]);x.getAttribute=k=>k===key?m[1].replace(/&amp;/g,'&').replace(/&#39;/g,"'").replace(/&quot;/g,'"'):null;nodes[key+':'+x.getAttribute(key)]=x;return x;});}if(s==='[data-used]')return [...html.matchAll(/data-used="([^"]+)"/g)].map(m=>{const x=node();x.dataset.used=m[1];nodes['die-'+m[1]]=x;return x;});return [];},getElementById:id=>nodes[id]||null};
const ctx=vm.createContext({window:{},document:doc,localStorage:{getItem:()=>stored,setItem:(_,v)=>{stored=v;}},crypto:crypto.webcrypto,alert:x=>alerts.push(x),confirm:()=>true,console:{...console,error:(...x)=>errors.push(x)}});
for(const n of ['queller-engine.js','muster-engine.js','card-catalog.js','card-engine.js'])vm.runInContext(fs.readFileSync(__dirname+'/../js/'+n,'utf8'),ctx);
ctx.QuellerEngine=ctx.window.QuellerEngine;
const source=fs.readFileSync(__dirname+'/../js/app.js','utf8').replace(/render\(\);\s*\}\)\(\);\s*$/,"globalThis.test={get:()=>state,set:(s,t='turn',m=null)=>{state=s;tab=t;modal=m;render();},fresh,load,render,openMuster,stage5MusterFlow,setupHTML,phasePanel,shadowCardHandHTML,managedCardFlow,warriorsHTML,battleChecklistHTML,charactersHTML,modalHTML,toggleHTML};render();})();");
vm.runInContext(source,ctx);
const T=ctx.test;assert(T);

const E=ctx.window.CardEngine;
let s=T.fresh();T.set(s);assert.match(html,/Virtual decks/);nodes['start'].onclick();s=T.get();assert(s.setup);assert.equal(s.cardDecks.mode,'virtual');assert.equal(s.cards.length,2);assert(E.verify(s));assert.match(html,/2\/6 Event/);assert.equal(JSON.parse(stored).cards.length,2);
// Open a real Event die handler. Close without drawing, then commit once.
s.phase='shadow-actions';s.quellerActivated=true;s.fpDice=0;s.dice=[{id:'evt',symbol:'Event',kind:'standard',used:false}];T.set(s);
nodes['die-evt'].onclick();assert.match(html,/Resolve card action/);const before=JSON.stringify(s);nodes['managed-action-no'].onclick();assert.equal(JSON.stringify(T.get()),before);nodes['die-evt'].onclick();while(nodes['managed-legal-no'])nodes['managed-legal-no'].onclick();const yes=nodes['managed-action-yes'].onclick;yes();assert.equal(s.cards.length,3);assert(s.dice[0].used);assert.equal(s.phase,'end-turn');assert(E.verify(s));const saved=JSON.stringify(s);yes();assert.equal(JSON.stringify(s),saved);
nodes['end-turn'].onclick();assert.equal(s.turn,2);assert.equal(s.cards.length,5);assert.equal(s.cardDecks.lastTurnDraw,2);assert(E.verify(s));
// Loading/rerendering never draws twice.
T.set(JSON.parse(stored));s=T.get();assert.equal(s.cards.length,5);T.render();assert.equal(s.cards.length,5);
// New physical game captures each required draw by unique catalogue ID.
s=T.fresh();T.set(s);nodes['card-mode'].value='physical';nodes['start'].onclick();s=T.get();assert.equal(s.cardDecks.required.length,2);assert.match(html,/Record required draw/);nodes['physical-card'].value=s.cardDecks.catalog.find(c=>c.deck==='character').id;const physical=nodes['physical-record'].onclick;physical();assert.equal(s.cards.length,1);physical();assert.equal(s.cards.length,1);nodes['physical-card'].value=s.cardDecks.catalog.find(c=>c.deck==='strategy').id;nodes['physical-record'].onclick();assert.equal(s.cards.length,2);assert.equal(s.cardDecks.required.length,0);assert(E.verify(s));
// All expansions now start with the complete built-in catalogue.
s=T.fresh();s.expansions=['lords','warriors','kings'];T.set(s);assert(!html.includes('card-manifest'));nodes['start'].onclick();s=T.get();assert.equal(s.cardDecks.catalog.length,78);assert.equal(s.cards.length,3);assert(E.verify(s));assert.match(html,/3 left|1\/4 Faction/);
delete s.cardDecks.catalogRevision;s.cardDecks.version=1;const remaining=JSON.stringify(s.cardDecks.remaining);stored=JSON.stringify(s);s=T.load();assert.equal(s.cardDecks.version,2);assert.equal(JSON.stringify(s.cardDecks.remaining),remaining);assert.equal(s.cards.length,3);assert(E.verify(s));assert.equal(JSON.parse(stored).cardDecks.version,2);
// Physical Faction recycling asks for a shuffle confirmation before another draw.
s=T.fresh();s.expansions=['warriors'];s.setup=true;E.initialise(s,'physical');const fc=E.physicalAvailable(s,'faction')[0];E.recordPhysical(s,fc);E.move(s,fc.id,'discard');for(const c of E.physicalAvailable(s,'faction').slice()){E.recordPhysical(s,c);E.move(s,c.id,'table');}
assert.equal(s.cardDecks.factionCycles,1);T.set(s,'turn');assert.match(html,/Faction deck renewed/);assert(nodes['physical-faction-shuffled']);nodes['physical-faction-shuffled'].onclick();assert.equal(s.cardDecks.factionCycleAcknowledged,1);assert(E.verify(s));T.set(s,'warriors');assert.match(html,/Derived from cards on table/);assert(nodes['warriors-black-sails'].checked);assert(nodes['warriors-black-sails'].disabled);
assert.deepEqual(errors,[]);
console.log('Managed card application integration tests passed');
