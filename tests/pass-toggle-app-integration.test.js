'use strict';
// Executes production app render, binding and handlers in a minimal DOM fixture.
// No browser layout or physical interaction is asserted.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),crypto=require('node:crypto');
let html='',nodes={},stored=null,alerts=[],errors=[];
function node(value='',classes=''){const set=new Set(classes.split(/\s+/));return {value,checked:false,disabled:false,options:[],selectedOptions:[],textContent:'',classList:{add:c=>set.add(c),remove:c=>set.delete(c),contains:c=>set.has(c),toggle:(c,on)=>on?set.add(c):set.delete(c)},dataset:{}};}
const root={set innerHTML(v){html=v;nodes={};for(const m of v.matchAll(/<(?:input|button|div|label|select|span|textarea|p|h3)\b[^>]*\bid="([^"]+)"[^>]*>/g)){const n=node(m[0].match(/\bvalue="([^"]*)"/)?.[1]||'',m[0].match(/\bclass="([^"]*)"/)?.[1]||'');n.checked=/\schecked(?:\s|>)/.test(m[0]);n.disabled=/\sdisabled(?:\s|>)/.test(m[0]);nodes[m[1]]=n;}for(const m of v.matchAll(/<select\b[^>]*\bid="([^"]+)"[^>]*>([\s\S]*?)<\/select>/g)){const n=nodes[m[1]];n.options=[...(m[2]||'').matchAll(/<option\b([^>]*)>(.*?)<\/option>/g)].map(x=>({value:x[1].match(/value="([^"]*)"/)?.[1]??x[2],selected:/\bselected\b/.test(x[1]),disabled:/\bdisabled\b/.test(x[1])}));n.value=(n.options.find(o=>o.selected)||n.options[0])?.value||'';Object.defineProperty(n,'selectedOptions',{get:()=>n.options.filter(o=>o.value===n.value)});}},get innerHTML(){return html;}};
const doc={querySelector:s=>s==='#app'?root:nodes[s.slice(1)]||null,querySelectorAll:s=>{if(/^\[data-fp-[a-z-]+\]$/.test(s)){const key=s.slice(1,-1),re=new RegExp('<button\\b[^>]*\\b'+key+'="([^"]*)"[^>]*>','g');return [...html.matchAll(re)].map(m=>{const x=node();x.disabled=/\sdisabled(?:\s|>)/.test(m[0]);x.getAttribute=k=>k===key?m[1].replace(/&amp;/g,'&').replace(/&#39;/g,"'").replace(/&quot;/g,'"'):null;nodes[key+':'+x.getAttribute(key)]=x;return x;});}if(s==='[data-used]')return [...html.matchAll(/data-used="([^"]+)"/g)].map(m=>{const x=node();x.dataset.used=m[1];nodes['die-'+m[1]]=x;return x;});return [];},getElementById:id=>nodes[id]||null};
const ctx=vm.createContext({window:{},document:doc,localStorage:{getItem:()=>stored,setItem:(_,v)=>{stored=v;}},crypto:crypto.webcrypto,alert:x=>alerts.push(x),confirm:()=>true,console:{...console,error:(...x)=>errors.push(x)}});
for(const n of ['queller-engine.js','muster-engine.js'])vm.runInContext(fs.readFileSync(__dirname+'/../js/'+n,'utf8'),ctx);
ctx.QuellerEngine=ctx.window.QuellerEngine;
const source=fs.readFileSync(__dirname+'/../js/app.js','utf8').replace(/render\(\);\s*\}\)\(\);\s*$/,"globalThis.test={get:()=>state,set:(s,t='turn',m=null)=>{state=s;tab=t;modal=m;render();},fresh,render,openMuster,stage5MusterFlow,setupHTML,phasePanel,shadowCardHandHTML,warriorsHTML,battleChecklistHTML,charactersHTML,modalHTML,toggleHTML};render();})();");
vm.runInContext(source,ctx);
const T=ctx.test;assert(T);

const die=(id,symbol,kind='standard',extra={})=>({id,symbol,kind,used:false,...extra});
let s=T.fresh();s.setup=true;s.phase='free-peoples';s.quellerActivated=true;s.fpDice=3;
s.dice=[die('a','Army'),die('b','Muster'),die('f','Wild Faction','faction'),die('e','Eye'),die('d','Event','standard',{discarded:true})];
T.set(s);assert.match(html,/Passing not allowed/);nodes['record-fp'].onclick();
assert(nodes['data-fp-type:Pass'].disabled);
const before=JSON.stringify(T.get());nodes['data-fp-type:Pass'].onclick();
assert.equal(JSON.stringify(T.get()),before);assert.equal(T.get().phase,'free-peoples');
nodes['close'].onclick();s.fpDice=2;T.set(s);assert.match(html,/Passing allowed/);
nodes['record-fp'].onclick();assert(!nodes['data-fp-type:Pass'].disabled);nodes['data-fp-type:Pass'].onclick();nodes['fp-review'].onclick();assert.match(html,/Yes, pass/);
const save=nodes['fp-yes'].onclick;save();assert.equal(T.get().fpDice,2);assert.equal(T.get().phase,'shadow-actions');assert.equal(T.get().fpActions[0].type,'Passed');assert.equal(T.get().fpActions[0].spent,0);save();assert.equal(T.get().fpActions.length,1);
assert(!html.includes('data-used="e"'));assert(!html.includes('data-used="d"'));
// If all recorded Shadow dice are Eyes, do not force a Shadow action.
s=T.fresh();s.setup=true;s.phase='free-peoples';s.fpDice=2;s.dice=[die('e','Eye')];T.set(s);assert.match(html,/Passing not allowed/);nodes['record-fp'].onclick();nodes['data-fp-type:Event card'].onclick();nodes['fp-review'].onclick();nodes['fp-yes'].onclick();assert.equal(T.get().fpDice,1);assert.equal(T.get().phase,'free-peoples');assert.equal(T.get().eyeActivation.moved,1);
assert.match(html,/Passing not allowed/);

// Map-driven transactional action: one die for two moves, No and Cancel do
// not mutate the real state. Use small state to keep recommendation tests fast.
s=T.fresh();s.setup=true;s.phase='free-peoples';s.quellerActivated=true;s.fpDice=4;s.dice=[die('army','Army')];
const army=(id,region,extra={})=>({id,region,side:'free-peoples',nation:'North',nations:['North'],units:{regular:3,elite:1,leadership:1},attachedCharacters:[],...extra});
s.armies=[army('aa','The Shire',{attachedCharacters:['Merry']}),army('bb','Buckland'),army('cc','Bree')];
s.characters={Merry:{location:'The Shire',attachedTo:'aa',status:'in-play'}};
T.set(s);nodes['record-fp'].onclick();nodes['data-fp-type:Army movement'].onclick();
nodes['data-fp-source:aa'].onclick();assert.match(html,/Choose destination from The Shire/);
nodes['data-fp-dest:Buckland'].onclick();nodes['fp-add-move'].onclick();assert.match(html,/1 \/ 2 movements queued/);
nodes['data-fp-source:cc'].onclick();nodes['data-fp-dest:North Downs'].onclick();nodes['fp-add-move'].onclick();
assert.match(html,/2 \/ 2 movements queued/);assert.equal(T.get().fpDice,4);assert.equal(T.get().armies.length,3);
nodes['fp-review'].onclick();nodes['fp-no'].onclick();assert.match(html,/2 \/ 2 movements queued/);assert.equal(T.get().fpActions.length,0);
nodes['fp-review'].onclick();const commit=nodes['fp-yes'].onclick;commit();assert.equal(T.get().fpDice,3);assert.equal(T.get().fpActions[0].movements.length,2);assert.equal(T.get().armies.find(a=>a.id==='bb').units.regular,6);assert.equal(T.get().characters.Merry.attachedTo,'bb');assert.equal(T.get().armies.find(a=>a.id==='cc').region,'North Downs');commit();assert.equal(T.get().fpDice,3);
s=T.fresh();s.setup=true;s.phase='free-peoples';s.fpDice=4;s.armies=[army('aa','The Shire')];T.set(s);const intact=JSON.stringify(T.get());
nodes['record-fp'].onclick();nodes['data-fp-type:Army movement'].onclick();nodes['data-fp-source:aa'].onclick();nodes['fp-split'].onclick();nodes['data-fp-dest:Buckland'].onclick();nodes['fp-add-move'].onclick();nodes['fp-review'].onclick();nodes['close'].onclick();assert.equal(JSON.stringify(T.get()),intact);
// Political choice advances exactly once only after Yes. Manual state edits
// return to the same action without spending a die.
s=T.fresh();s.setup=true;s.phase='free-peoples';s.fpDice=4;s.armies=[];s.dice=[];T.set(s);
nodes['record-fp'].onclick();
for(const m of html.matchAll(/class="fp-action-tile[^"]*"[^>]*><img src="assets\/toggles\/([^"]+)"/g))assert(fs.existsSync(__dirname+'/../assets/toggles/'+m[1]));
nodes['data-fp-type:Political action'].onclick();nodes['data-fp-nation:Gondor'].onclick();nodes['fp-review'].onclick();assert.equal(T.get().politicalStatus.Gondor.position,1);nodes['fp-yes'].onclick();assert.equal(T.get().politicalStatus.Gondor.position,2);assert.equal(T.get().fpDice,3);
nodes['record-fp'].onclick();nodes['data-fp-type:Muster'].onclick();nodes['fp-edit-board'].onclick();assert.equal(T.get().fpDice,3);T.set(T.get(),'turn');assert.match(html,/Continue Free Peoples action/);nodes['record-fp'].onclick();assert.match(html,/Recruit on your physical board/);nodes['close'].onclick();assert.equal(T.get().fpDice,3);

// Render each checkbox-bearing screen using production HTML. Every checkbox
// remains a native, keyboard-accessible switch under an illustrated label.
s=T.fresh();s.setup=false;T.set(s);
const verify=(h,expected)=>{
 const switches=[...h.matchAll(/<input type="checkbox"[^>]*>/g)];
 assert.equal(switches.length,expected);assert(switches.every(x=>x[0].includes('role="switch"')&&x[0].includes('aria-label=')&&x[0].includes('class="toggle-input"')));
 const pic=[...h.matchAll(/assets\/toggles\/([a-z-]+)\.png/g)].map(x=>x[1]);
 assert.equal(pic.length,expected);
 for(const name of pic)assert(fs.existsSync(__dirname+'/../assets/toggles/'+name+'.png'),name);
};
verify(T.setupHTML(),3);
s.setup=true;s.expansions=['warriors','lords','kings'];s.huntContext.onMordor=true;T.set(s);
verify(T.phasePanel(),4);assert.match(html,/id="hunt-mordor" checked/);
// Change checkbox state using the original property; the existing recommendation
// handler must consume it, without introducing a parallel UI state store.
nodes['hunt-start'].checked=true;nodes['recommend-hunt'].onclick();assert.equal(T.get().huntContext.atStart,true);
verify(T.shadowCardHandHTML(),4);verify(T.warriorsHTML(),6);
T.get().activeBattle={fpCard:true};verify(T.battleChecklistHTML(),5);
verify(T.charactersHTML(),1);
T.set(T.get(),'board','army');verify(T.modalHTML(),12); // Nazgûl tracked as a counted unit, not a unique attached character
const locked=T.toggleHTML({dataKey:'army-character',dataValue:'Saruman',disabled:true,checked:false,label:'Saruman',icon:'character'});
assert.match(locked,/data-army-character="Saruman" disabled/);
assert(!errors.length,errors.map(e=>String(e)).join('; '));
console.log('App integration: pass legality, Eye-only handoff, two moves / one die, split and cancel, No/Yes, stale clicks, politics, manual resume, illustrated controls PASS');
