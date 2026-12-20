'use strict';
// Executes production app render, binding and handlers in a minimal DOM fixture.
// No browser layout or physical interaction is asserted.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),crypto=require('node:crypto');
let html='',nodes={},stored=null,alerts=[],errors=[];
function node(value='',classes=''){const set=new Set(classes.split(/\s+/));return {value,checked:false,disabled:false,options:[],selectedOptions:[],textContent:'',classList:{add:c=>set.add(c),remove:c=>set.delete(c),contains:c=>set.has(c),toggle:(c,on)=>on?set.add(c):set.delete(c)},dataset:{}};}
const root={set innerHTML(v){html=v;nodes={};for(const m of v.matchAll(/<(?:input|button|div|label|select|span|textarea|p|h3)\b[^>]*\bid="([^"]+)"[^>]*>/g)){const n=node(m[0].match(/\bvalue="([^"]*)"/)?.[1]||'',m[0].match(/\bclass="([^"]*)"/)?.[1]||'');n.checked=/\schecked(?:\s|>)/.test(m[0]);n.disabled=/\sdisabled(?:\s|>)/.test(m[0]);nodes[m[1]]=n;}for(const m of v.matchAll(/<select\b[^>]*\bid="([^"]+)"[^>]*>([\s\S]*?)<\/select>/g)){const n=nodes[m[1]];n.options=[...(m[2]||'').matchAll(/<option\b([^>]*)>(.*?)<\/option>/g)].map(x=>({value:x[1].match(/value="([^"]*)"/)?.[1]??x[2],selected:/\bselected\b/.test(x[1]),disabled:/\bdisabled\b/.test(x[1])}));n.value=(n.options.find(o=>o.selected)||n.options[0])?.value||'';Object.defineProperty(n,'selectedOptions',{get:()=>n.options.filter(o=>o.value===n.value)});}},get innerHTML(){return html;}};
const doc={querySelector:s=>s==='#app'?root:nodes[s.slice(1)]||null,querySelectorAll:s=>{if(/^\[data-fp-[a-z-]+\]$/.test(s)){const key=s.slice(1,-1),re=new RegExp('<button\\b[^>]*\\b'+key+'="([^"]*)"[^>]*>','g');return [...html.matchAll(re)].map(m=>{const x=node();x.disabled=/\sdisabled(?:\s|>)/.test(m[0]);x.getAttribute=k=>k===key?m[1].replace(/&amp;/g,'&').replace(/&#39;/g,"'").replace(/&quot;/g,'"'):null;nodes[key+':'+x.getAttribute(key)]=x;return x;});}if(s==='[data-used]')return [...html.matchAll(/data-used="([^"]+)"/g)].map(m=>{const x=node();x.dataset.used=m[1];nodes['die-'+m[1]]=x;return x;});return [];},getElementById:id=>nodes[id]||null};
let exportedBlob,downloaded=false;doc.createElement=()=>({click(){downloaded=true;}});const ctx=vm.createContext({Blob,URL:{createObjectURL:b=>{exportedBlob=b;return 'blob:test';},revokeObjectURL:()=>{}},window:{},document:doc,localStorage:{getItem:()=>stored,setItem:(_,v)=>{stored=v;}},crypto:crypto.webcrypto,alert:x=>alerts.push(x),confirm:()=>true,console:{...console,error:(...x)=>errors.push(x)}});
for(const n of ['queller-engine.js','muster-engine.js','card-catalog.js','card-engine.js','event-playability.js','event-selection.js','table-effects.js','exception-engine.js','event-resolution.js','combat-engine.js'])vm.runInContext(fs.readFileSync(__dirname+'/../js/'+n,'utf8'),ctx);
ctx.QuellerEngine=ctx.window.QuellerEngine;
const source=fs.readFileSync(__dirname+'/../js/app.js','utf8').replace(/render\(\);\s*\}\)\(\);\s*$/,"globalThis.test={get:()=>state,set:(s,t='turn',m=null)=>{state=s;tab=t;modal=m;render();},fresh,load,render,migrateCharacterTracking,fpBaseDice,huntAllocationMaximum,huntAllocationMinimum,setCharacterTrigger,calculateThreatRegions,orthancCheckRequired,recommendHunt,edit:(id)=>{editId=id;modal='edit-army';tab='board';render();},profile:quellerArmyRecordProfile,openMuster,stage5MusterFlow,setupHTML,phasePanel,shadowCardHandHTML,managedCardFlow,managedPendingLegality,eventCardAssessment,stage5NextRecommendation,stage5ArmyFlow,stage5CharacterFlow,quellerTargetSelection,movementEvaluation,classificationForArmy,warriorsHTML,battleChecklistHTML,charactersHTML,modalHTML,toggleHTML,lesserDieChoice,expansionDicePanelHTML,applyRecommendedShadowMove,kingsCorruptionEligibility,rollKingsCorruptionDecision,kingsHTML};render();})();");
vm.runInContext(source,ctx);
const T=ctx.test;assert(T);


const E=ctx.window.CardEngine,EP=ctx.window.EventPlayability;
function game(ids,expansions=[]){const s=T.fresh();s.expansions=expansions;s.setup=true;s.strategy='Corruption';s.phase='shadow-actions';s.quellerActivated=true;s.fpDice=0;s.dice=[{id:'evt',symbol:'Event',kind:'standard',used:false}];E.initialise(s,'physical');for(const id of ids)E.recordPhysical(s,s.cardDecks.catalog.find(c=>c.id===id));T.set(s);return s;}



const click=id=>{assert(nodes[id]?.onclick,'Missing '+id);nodes[id].onclick();};



(async()=>{
// A realistic old v1.45 save: legacy attachment, deployed triggers, two armies,
// an in-progress Event/physical action. Migration preserves its numeric evaluation.
let legacy=game([]);delete legacy.characterTrackingVersion;
legacy.turn=4;legacy.phase='shadow-actions';
const first=legacy.armies.find(x=>x.region==='Minas Tirith'&&x.side==='free-peoples');
const second=legacy.armies.find(x=>x.region==='Osgiliath'&&x.side==='free-peoples');
first.units.leadership=1;first.units.captainsOfWest=1;first.attachedCharacters=['Aragorn','Legolas'];legacy.characters.Aragorn={status:'in-play',attachedTo:first.id,location:first.region};legacy.characters.Legolas={status:'in-play',attachedTo:first.id,location:first.region};
const original=T.profile(first);
legacy.pendingRecommendedPhysical={turn:4,dieId:'evt',dieSymbol:'Event',flow:'Event',action:{label:'Pending physical event',action:'manual'}};
legacy.kings.sovereigns.Theoden.status='awakened';legacy.kings.sovereigns.Theoden.awakenedTurn=2;
stored=JSON.stringify(legacy);const migrated=T.load();T.set(migrated,'characters');
const a=migrated.armies.find(x=>x.id===first.id);
assert.equal(a.units.leadership,4);assert.equal(a.units.combatBonus,1);assert.equal(a.units.captainsOfWest,1);assert.equal(a.attachedCharacters.length,0);assert.equal(migrated.characters.Aragorn.status,'in-play');assert.equal(migrated.characters.Aragorn.location,undefined);
assert.equal(T.profile(a).base,original.base);assert.equal(T.profile(a).strongholdValue,original.strongholdValue);assert.equal(T.profile(a).combatDice,original.combatDice);assert.equal(T.profile(a).knownLeadership,original.knownLeadership);
assert.equal(migrated.pendingRecommendedPhysical.dieId,'evt');assert(!migrated.dice[0].used);assert.equal(migrated.kings.sovereigns.Theoden.status,'awakened');assert(!html.includes('data-character-location'));assert(!html.includes('Legolas'));assert.match(html,/Gandalf the White/);
assert.equal(T.load().armies.find(x=>x.id===a.id).units.leadership,4,'reload migration idempotent');
T.edit(a.id);assert.match(html,/Total leadership/);assert.match(html,/Special combat contribution/);assert(!html.includes('data-army-character'));assert(!html.includes('Legolas'));
// Export the migrated state and import a true old save again through the real handler.
T.set(migrated,'more');click('export');assert(downloaded);const exported=JSON.parse(await exportedBlob.text());assert.equal(exported.characterTrackingVersion,2);assert.equal(exported.pendingRecommendedPhysical.dieId,'evt');assert.equal(exported.armies.find(x=>x.id===a.id).units.leadership,4);
await nodes.file.onchange({target:{files:[{text:async()=>JSON.stringify(legacy)}]}});assert.equal(T.get().armies.find(x=>x.id===first.id).units.leadership,4);assert.equal(T.get().pendingRecommendedPhysical.dieId,'evt');assert(!T.get().dice[0].used);
// Split and merge aggregate values, preserving the mathematical original contribution.
const Q=ctx.QuellerEngine,CB=ctx.window.CombatEngine;
const aa={id:'a',side:'free-peoples',region:'A',nation:'Gondor',units:{regular:4,elite:1,leadership:4,captainsOfWest:1,combatBonus:1},attachedCharacters:[]};
const bb={id:'b',side:'free-peoples',region:'B',nation:'Gondor',units:{regular:1,elite:0,leadership:1,captainsOfWest:0,combatBonus:0},attachedCharacters:[]};
let p=Q.previewFreePeoplesMoves({armies:[aa,bb],adjacency:{A:['B'],B:['A']},plans:[{armyId:'a',from:'A',to:'B',newId:'split',units:{regular:2,elite:1,leadership:2,captainsOfWest:1,combatBonus:1}}],mode:'character'});
assert(p.ok,p.reason);assert.equal(p.armies.find(x=>x.id==='a').units.leadership,2);assert.equal(p.armies.find(x=>x.id==='a').units.combatBonus,0);assert.equal(p.armies.find(x=>x.id==='b').units.leadership,3);assert.equal(p.armies.find(x=>x.id==='b').units.combatBonus,1);assert.equal(p.armies.find(x=>x.id==='b').units.captainsOfWest,1);
// Existing battle snapshot must remain playable; defer conversion of named participants.
let bstate=game([]);delete bstate.characterTrackingVersion;const fp=bstate.armies.find(x=>x.region==='Minas Tirith'&&x.side==='free-peoples'),sh=bstate.armies.find(x=>x.region==='Morannon'&&x.side==='shadow');
fp.attachedCharacters=['Aragorn'];bstate.characters.Aragorn={status:'in-play',location:fp.region,attachedTo:fp.id};sh.region='Osgiliath';
const battle=CB.create('pending-b');bstate.activeBattle=battle;assert(CB.boardLink(bstate,battle,[sh.id],[fp.id]));battle.boardDraft=CB.boardDraft(bstate,battle);battle.boardDraft.units[fp.id].regular=2;
stored=JSON.stringify(bstate);let restored=T.load();assert.equal(restored.activeBattle.id,'pending-b');assert.equal(restored.activeBattle.boardDraft.units[fp.id].regular,2);assert(restored.armies.find(x=>x.id===fp.id).attachedCharacters.includes('Aragorn'));
const plan=restored.activeBattle.boardDraft;const result=CB.boardPreview(restored,restored.activeBattle,plan,{Osgiliath:['Minas Tirith']},{'Minas Tirith':'Gondor'});assert(result.ok,result.reason);CB.boardCommit(restored,restored.activeBattle,result);restored.activeBattle=null;T.set(restored);assert(!restored.armies.find(x=>x.id===fp.id).attachedCharacters.length);assert.equal(restored.armies.find(x=>x.id===fp.id).units.leadership,fp.units.leadership+2);assert.equal(restored.armies.find(x=>x.id===fp.id).units.combatBonus,1);
stored=JSON.stringify(restored);assert.equal(T.load().armies.find(x=>x.id===fp.id).units.leadership,fp.units.leadership+2);
// New battle states directly record aggregate values plus independent trigger loss.
restored.armies=[{...aa,region:'Ford of Isen'},{id:'shadow',region:'Orthanc',side:'shadow',nation:'Isengard',units:{regular:4,elite:0,nazgul:1},attachedCharacters:[]}];
restored.characters.Aragorn.status='in-play';const b2=CB.create('new-b');assert(CB.boardLink(restored,b2,['a'],['shadow']));let draft=CB.boardDraft(restored,b2);draft.units.a.leadership=2;draft.units.a.combatBonus=0;draft.triggerRemoved=['Aragorn'];const results=CB.boardPreview(restored,b2,draft,{'Ford of Isen':['Orthanc']},{});assert(results.ok,results.reason);assert.equal(results.state.characters.Aragorn.status,'removed');assert.equal(results.state.armies[0].units.combatBonus,0);assert.equal(results.state.armies[0].units.leadership,2);
// Correct Hunt allocation with two, one, zero, and seven Companions. No action dice already rolled are affected.
let h=game([]);h.phase='hunt-allocation';h.strategy='Military';h.dice=[];h.quellerActivated=false;h.turn=3;
h.huntContext={onMordor:true,progress:6,companions:2,movedLastTurn:false};T.set(h);click('recommend-hunt');assert.equal(h.hunt,2);assert.equal(h.huntRecommendation.dice,2);
nodes['hunt-companions'].value='0';nodes['hunt-companions'].onchange();click('recommend-hunt');assert.equal(h.hunt,1);
nodes['hunt-companions'].value='7';nodes['hunt-companions'].onchange();click('recommend-hunt');assert.equal(h.hunt,7);assert.equal(h.huntRecommendation.dice,7);
h.huntContext={onMordor:false,atStart:true,progress:0,companions:7,movedLastTurn:true};T.set(h);click('recommend-hunt');assert.equal(h.hunt,1);
h.huntContext={onMordor:false,atStart:true,progress:0,companions:7,movedLastTurn:false};T.set(h);click('recommend-hunt');assert.equal(h.hunt,0);
h.huntContext.companions=2;T.set(h);h.hunt=3;click('confirm-hunt');assert.equal(h.phase,'hunt-allocation');assert.match(alerts.pop(),/between 0 and 2/);h.hunt=2;T.set(h);click('confirm-hunt');assert.equal(h.phase,'shadow-roll');
// Status-only standard dice triggers don't alter already rolled dice.
T.set(h);h.fpDice=3;const diceSnapshot=JSON.stringify(h.dice);T.setCharacterTrigger('Gandalf the White',true);T.setCharacterTrigger('Aragorn',true);assert.equal(T.fpBaseDice(),6);assert.equal(h.fpDice,3);assert.equal(JSON.stringify(h.dice),diceSnapshot);
T.setCharacterTrigger('Aragorn',false);assert.equal(T.fpBaseDice(),5);
// Ask only when Orthanc is vulnerable; answer is persisted and used in threat classification.
let threat=game([]);threat.characters.Saruman.status='in-play';threat.characters['Gandalf the White'].status='in-play';const g=threat.armies.find(x=>x.region==='Orthanc');g.units.regular=1;g.units.elite=1;threat.characterFacts={};T.set(threat);assert(T.orthancCheckRequired());assert(nodes['fangorn-yes']);click('fangorn-yes');assert(!T.orthancCheckRequired());assert(T.calculateThreatRegions().regions.has('Orthanc'));assert.equal(JSON.parse(stored).characterFacts.fangorn,true);threat.characterFacts={};T.set(threat);click('fangorn-no');assert(!T.calculateThreatRegions().regions.has('Orthanc'));
assert.deepEqual(errors,[]);assert.deepEqual(alerts,[]);console.log('Aggregate character migration, export/import, pending battle, movement, bonus-die triggers, Hunt allocation, contextual Orthanc threat passed');
})().catch(e=>{console.error(e);process.exitCode=1;});
