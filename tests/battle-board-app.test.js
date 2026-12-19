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
const source=fs.readFileSync(__dirname+'/../js/app.js','utf8').replace(/render\(\);\s*\}\)\(\);\s*$/,"globalThis.test={get:()=>state,set:(s,t='turn',m=null)=>{state=s;tab=t;modal=m;render();},fresh,load,render,edit:(id)=>{editId=id;modal='edit-army';tab='board';render();},profile:quellerArmyRecordProfile,openMuster,stage5MusterFlow,setupHTML,phasePanel,shadowCardHandHTML,managedCardFlow,managedPendingLegality,eventCardAssessment,stage5NextRecommendation,stage5ArmyFlow,stage5CharacterFlow,quellerTargetSelection,movementEvaluation,classificationForArmy,warriorsHTML,battleChecklistHTML,charactersHTML,modalHTML,toggleHTML,lesserDieChoice,expansionDicePanelHTML,applyRecommendedShadowMove};render();})();");
vm.runInContext(source,ctx);
const T=ctx.test;assert(T);


const E=ctx.window.CardEngine,EP=ctx.window.EventPlayability;
function game(ids,expansions=[]){const s=T.fresh();s.expansions=expansions;s.setup=true;s.strategy='Corruption';s.phase='shadow-actions';s.quellerActivated=true;s.fpDice=0;s.dice=[{id:'evt',symbol:'Event',kind:'standard',used:false}];E.initialise(s,'physical');for(const id of ids)E.recordPhysical(s,s.cardDecks.catalog.find(c=>c.id===id));T.set(s);return s;}



const click=id=>{assert(nodes[id]?.onclick,'Missing '+id);nodes[id].onclick();};

let s=game([]);s.strategy='Military';s.dice=[{id:'army',symbol:'Army',kind:'standard',used:false}];
let a=s.armies.find(x=>x.side==='shadow'&&x.region==='Orthanc'),d=s.armies.find(x=>x.side==='free-peoples'&&x.region==="Helm's Deep");
a.region='Ford of Isen';a.units.regular=8;a.units.elite=2;a.units.nazgul=3;d.units.regular=2;d.units.elite=1;s.armies=[a,d];
const aid=a.id,did=d.id; s.politicalStatus.Isengard.position=3;s.politicalStatus.Rohan={position:0,status:'passive'};T.set(s);
assert.equal(T.stage5NextRecommendation().action.action,'attack');click('do-recommended-action');click('recommended-confirm');assert.equal(s.activeBattle.board.target,"Helm's Deep");assert.equal(s.politicalStatus.Rohan.position,0);
if(nodes['combat-context']){nodes['combat-context'].value='attack-field';nodes['combat-context'].onchange();}
function noCard(){click('combat-fp-none');if(nodes['combat-witch-no'])click('combat-witch-no');click('combat-no-card');}
noCard();assert.equal(s.politicalStatus.Rohan.position,1);assert.equal(s.politicalStatus.Rohan.status,'active');
click('battle-minus-0-regular');click('battle-reduce-1');assert.equal(s.activeBattle.boardDraft.units[did].regular,3);
const next=nodes['combat-next'].onclick;next();assert.equal(s.activeBattle.round,2);assert.equal(s.armies.find(x=>x.id===aid).units.regular,7);assert.equal(s.armies.find(x=>x.id===did).units.elite,0);next();assert.equal(s.activeBattle.round,2);
noCard();assert.equal(s.politicalStatus.Rohan.position,1);click('battle-minus-1-regular');click('battle-retreat');nodes['battle-retreat-region'].value='Westemnet';nodes['battle-retreat-region'].onchange();click('battle-advance');const finish=nodes['combat-finish'].onclick;finish();
assert.equal(s.activeBattle,null,alerts.join(';'));assert.equal(s.armies.find(x=>x.id===did).region,'Westemnet');assert.equal(s.armies.find(x=>x.id===did).units.regular,2);assert.equal(s.armies.find(x=>x.id===aid).region,"Helm's Deep");assert.equal(s.politicalStatus.Rohan.position,2);assert.equal(s.shadowVP,2);assert(s.dice[0].used);assert.equal(s.battles[0].board.roundResults.length,2);finish();assert.equal(s.battles.length,1);
// Player starts a tracked battle directly through the Free Peoples action sheet.
s=game([]);s.phase='free-peoples';s.fpDice=2;s.dice=[{id:'shadow-die',kind:'standard',symbol:'Army',used:false}];
a=s.armies.find(x=>x.side==='shadow'&&x.region==='Orthanc');d=s.armies.find(x=>x.side==='free-peoples'&&x.region==="Helm's Deep");d.region='Ford of Isen';d.units.regular=3;d.units.elite=0;s.armies=[a,d];T.set(s);
click('record-fp');click('data-fp-type:Battle');assert(s.activeBattle.fpAttack);assert.equal(s.fpDice,2);
nodes['combat-link-army'].value=d.id;nodes['combat-link-army'].onchange();nodes['combat-link-target'].value='Orthanc';nodes['combat-link-target'].onchange();click('combat-link-confirm');assert.equal(s.activeBattle.board.attackerSide,'free-peoples');assert.equal(s.activeBattle.context,'defend-stronghold');
click('combat-retreat-no');noCard();click('battle-minus-0-regular');click('combat-finish');assert.equal(s.activeBattle,null,alerts.join(';'));assert.equal(s.fpDice,1);assert.equal(s.armies.find(x=>x.id===d.id).units.regular,2);assert(!s.dice[0].used);
s=game([],['kings']);a=s.armies.find(x=>x.region==='Far Harad'&&x.side==='shadow');assert(a);s.armies=[a];s.kings.darkChieftains['The Black Serpent']={status:'in-play',location:a.region,enteredTurn:1};s.turn=2;T.set(s);assert(a.attachedCharacters.includes('The Black Serpent'));assert(T.profile(a).namedCharacterLeadership===2);
s=game([],['kings','lords','warriors']);s.turn=2;s.phase='shadow-roll';s.kings.darkChieftains['The Black Serpent']={status:'in-play',location:'Far Harad',enteredTurn:1};s.lords.balrog.status='in-play';s.lords.balrog.enteredTurn=1;s.lords.gothmog.status='in-play';s.lords.gothmog.enteredTurn=1;Object.values(s.warriors.factions)[0].inPlay=true;Object.values(s.warriors.factions)[0].enteredTurn=1;s.dice=[{id:'faction-test',kind:'faction',symbol:'Recruit Faction'},{id:'ruler-test',kind:'ruler',symbol:'Muster'},{id:'balrog-test',kind:'lesser-balrog',symbol:'Muster'},{id:'gothmog-test',kind:'lesser-gothmog',symbol:'Army'}];T.set(s);
let field=nodes['expansion-face-faction-test'];assert(field?.onchange);field.value='Wild Faction';field.onchange();assert.equal(s.dice.find(x=>x.kind==='faction').symbol,'Wild Faction');field=nodes['expansion-face-ruler-test'];assert(field?.onchange, 'Ruler roll picker missing');field.value='Eye';field.onchange();assert.equal(s.dice.find(x=>x.kind==='ruler').symbol,'Eye');
field=nodes['expansion-face-balrog-test'];assert(field?.onchange,'Balrog roll picker missing');field.value='Use Balrog';field.onchange();assert.equal(s.dice.find(x=>x.kind==='lesser-balrog').symbol,'Use Balrog');assert.equal(T.lesserDieChoice().chosenId,'balrog-test');
field=nodes['expansion-face-gothmog-test'];assert(field?.onchange,'Gothmog roll picker missing');field.value='Eye + Remove';field.onchange();assert.equal(s.dice.find(x=>x.kind==='lesser-gothmog').symbol,'Eye + Remove');
assert.deepEqual(errors,[]);console.log('Tracked combat and expansion roll integration passed');
