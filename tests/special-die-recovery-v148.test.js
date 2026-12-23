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
const source=fs.readFileSync(__dirname+'/../js/app.js','utf8').replace(/render\(\);\s*\}\)\(\);\s*$/,"globalThis.test={get:()=>state,set:(s,t='turn',m=null)=>{state=s;tab=t;modal=m;render();},fresh,load,render,edit:(id)=>{editId=id;modal='edit-army';tab='board';render();},profile:quellerArmyRecordProfile,openMuster,stage5MusterFlow,setupHTML,phasePanel,shadowCardHandHTML,managedCardFlow,managedPendingLegality,eventCardAssessment,stage5NextRecommendation,stage5ArmyFlow,stage5CharacterFlow,quellerTargetSelection,movementEvaluation,classificationForArmy,warriorsHTML,battleChecklistHTML,charactersHTML,modalHTML,toggleHTML,lesserDieChoice,expansionDicePanelHTML,applyRecommendedShadowMove,kingsCorruptionEligibility,rollKingsCorruptionDecision,kingsHTML,shadowCharacterPath,nazgulPlacement,namedPlacement,characterPlanValidation,commitCharacterMoves,kingsRecommendRulerDiscard,applyKingsRulerDiscard,expansionDieFaces,activateQueller,standardDiceCapacity,diceCapacity,balrogRecommendation,startShadowAttack,shadowLocationRepairHTML,musterRecruitRecommendation,selectedLesserResult,applyLesserDieChoice,expectedExpansionKinds,validateRecordedRoll,recoverLordsDiceAtEndTurn,lordsRecoveryDecisions,correctLesserPool,witchKingAtRecovery};render();})();");
vm.runInContext(source,ctx);
const T=ctx.test;assert(T);


const E=ctx.window.CardEngine,EP=ctx.window.EventPlayability;
function game(ids,expansions=[]){const s=T.fresh();s.expansions=expansions;s.setup=true;s.strategy='Corruption';s.phase='shadow-actions';s.quellerActivated=true;s.fpDice=0;s.dice=[{id:'evt',symbol:'Event',kind:'standard',used:false}];E.initialise(s,'physical');for(const id of ids)E.recordPhysical(s,s.cardDecks.catalog.find(c=>c.id===id));T.set(s);return s;}



const click=id=>{assert(nodes[id]?.onclick,'Missing '+id);nodes[id].onclick();};



const die=(id,symbol,kind='standard')=>({id,symbol,kind,used:false});
const army=(id,region,regular=0,elite=0,nazgul=0,nation='Sauron')=>({id,side:'shadow',region,nation,nations:[nation],units:{regular,elite,nazgul,leadership:0,captainsOfWest:0,faction:0},attachedCharacters:[]});

function setupRoll({wk=null,b='Eye + Remove',g=null,extra=[],focus=false}={}){
 const s=game([],['lords','kings','warriors']);s.turn=2;s.phase='shadow-roll';s.quellerActivated=false;s.eyeActivation=null;s.fpDice=0;s.hunt=2;s.cards=[];
 if(wk){s.characters['Witch-king']={status:'in-play',variant:wk,location:'Barad-dûr'};s.extraDice.witchKing=true;}
 if(b)s.lords.balrog={status:'in-play',location:'Moria',enteredTurn:1,active:true,dieRemoved:false};
 if(g)s.lords.gothmog={status:'in-play',location:'Minas Morgul',enteredTurn:1,dieRemoved:false};
 if(extra.some(x=>x.kind==='ruler'))s.kings.darkChieftains.Ugluk={status:'in-play',location:'Orthanc',enteredTurn:1};
 if(extra.some(x=>x.kind==='faction')){const f=Object.values(s.warriors.factions)[0];f.inPlay=true;f.enteredTurn=1;}
 s.dice=Array.from({length:7+Number(!!wk)-s.hunt},(_,i)=>die('std'+i,'Eye'));
 if(b)s.dice.push(die('b',b,'lesser-balrog'));
 if(g)s.dice.push(die('g',g,'lesser-gothmog'));
 s.dice.push(...extra);T.set(s);return s;
}
const assertKinds=(...kinds)=>assert.deepEqual(Array.from(T.expectedExpansionKinds()),kinds);
const roll=()=>{assert.equal(T.validateRecordedRoll(),'');click('confirm-roll');};
function finish(s){if(s.phase!=='end-turn'){s.dice.forEach(d=>{d.used=true;});s.phase='end-turn';T.set(s);}click('end-turn');return T.get();}
let s=setupRoll({wk:'chief'});assertKinds('lesser-balrog');assert.match(html,/Remove at recovery/);roll();assert.equal(s.phase,'end-turn');assert.equal(s.eyeActivation.moved,7);assert(s.dice.find(d=>d.id==='b').huntTransferred);assert(!s.lords.balrog.dieRemoved);assert.equal(s.lords.chosenLesserResult.symbol,'Eye + Remove');
s=T.load();T.set(s);s=finish(s);assert(s.lords.balrog.dieRemoved);assert.equal(s.lords.balrog.dieRemovedTurn,3);assert.equal(s.lords.balrog.status,'in-play');assertKinds();assert.equal(T.diceCapacity(),8);
s=setupRoll({wk:'black-captain',b:'Character + Remove'});roll();assert.equal(s.phase,'shadow-actions');assert(!s.dice.find(d=>d.id==='b').used);assert(!s.lords.balrog.dieRemoved);s=finish(s);assert(s.lords.balrog.dieRemoved);assertKinds();
// With no in-play Witch-king, the star doesn't permanently remove the die.
s=setupRoll();roll();s=finish(s);assert(!s.lords.balrog.dieRemoved);assertKinds('lesser-balrog');
// A Witch-king who deploys during the turn still qualifies; one eliminated before recovery does not.
s=setupRoll();roll();s.characters['Witch-king']={status:'in-play',variant:'chief',location:'Barad-dûr'};s.extraDice.witchKing=true;s=finish(s);assert(s.lords.balrog.dieRemoved);
s=setupRoll({wk:'chief'});roll();s.characters['Witch-king'].status='removed';s=finish(s);assert(!s.lords.balrog.dieRemoved,'Stale extra die flag must not count as an in-play character');
// Both star: forced Gothmog Eye; only chosen die is permanently removed, including if its record later vanishes.
s=setupRoll({wk:'chief',g:'Eye + Remove'});roll();assert.equal(s.lords.chosenLesserResult.kind,'lesser-gothmog');assert(s.dice.find(d=>d.id==='b').specialNotChosen);assert.equal(s.eyeActivation.moved,7);s.dice=s.dice.filter(d=>d.id!=='g');T.set(s);s=T.load();T.set(s);s=finish(s);assert(!s.lords.balrog.dieRemoved);assert(s.lords.gothmog.dieRemoved);assertKinds('lesser-balrog');
// A selected Balrog Eye beats Gothmog Army+Remove. Gothmog's unchosen star has no effect with Chief.
s=setupRoll({wk:'chief',g:'Army + Remove'});roll();s=finish(s);assert(s.lords.balrog.dieRemoved);assert(!s.lords.gothmog.dieRemoved);assertKinds('lesser-gothmog');
// Black Captain removes Gothmog even without a chosen star; Balrog non-star remains.
s=setupRoll({wk:'black-captain',b:'Use Balrog',g:'Muster'});roll();s=finish(s);assert(!s.lords.balrog.dieRemoved);assert(s.lords.gothmog.dieRemoved);assertKinds('lesser-balrog');
// When a Lesser Minion is eliminated after a roll, its die leaves the pool at recovery.
s=setupRoll({b:'Muster'});roll();s.lords.balrog.status='eliminated';s=finish(s);assert(s.lords.balrog.dieRemoved);assertKinds();
// Legacy recovery with chosen ID missing; only unambiguous non-discarded result may be recovered.
s=setupRoll({wk:'chief'});roll();delete s.lords.chosenLesserResult;delete s.lords.chosenLesserDieId;T.set(s);s=finish(s);assert(s.lords.balrog.dieRemoved);
// A loaded mid-roll save may explicitly correct a die from a previous missed recovery.
s=setupRoll({wk:'chief'});assert(T.correctLesserPool('balrog',true));assert(!s.dice.some(d=>d.kind==='lesser-balrog'));assertKinds();assert.equal(T.validateRecordedRoll(),'');assert(s.lords.balrog.active);assert(T.correctLesserPool('balrog',false));assertKinds('lesser-balrog');assert.match(T.validateRecordedRoll(),/exactly one/);
// Ruler discard happens before Hunt transfer; Faction and Lesser dice cannot be discarded as substitutes.
s=setupRoll({wk:'chief',b:'Muster',extra:[die('r','Eye','ruler'),die('f','Eye','faction')]});
s.dice[0].symbol='Event';s.retainRulerEye=true;T.set(s);assertKinds('ruler','faction','lesser-balrog');roll();assert(s.dice.find(d=>d.id==='std0').discarded);assert(s.dice.find(d=>d.id==='r').huntTransferred);assert(s.dice.find(d=>d.id==='f').huntTransferred);assert(!s.dice.find(d=>d.id==='b').discarded);
s.kings.darkChieftains.Ugluk.status='eliminated';Object.values(s.warriors.factions)[0].inPlay=false;T.set(s);assert(s.kings.rulerDice.shadowInPool);assert(s.warriors.shadowFactionDieInPool);s=finish(s);assertKinds('lesser-balrog');assert(!s.kings.rulerDice.shadowInPool);assert(!s.warriors.shadowFactionDieInPool);
// They can rejoin on the following turn after a new character/faction comes in.
s.kings.darkChieftains['The Black Serpent']={status:'in-play',location:'Far Harad',enteredTurn:s.turn};let f=Object.values(s.warriors.factions)[1];f.inPlay=true;f.enteredTurn=s.turn;T.set(s);assertKinds('lesser-balrog');s.turn++;T.set(s);assertKinds('ruler','faction','lesser-balrog');
// When no eligible non-Eye standard die exists the Ruler itself is discarded, never a Faction or Lesser die.
s=setupRoll({b:'Card Draw',extra:[die('r','Eye','ruler'),die('f','Muster','faction')]});s.dice.find(x=>x.id==='f').symbol='Recruit Faction';T.set(s);roll();assert(s.dice.find(d=>d.id==='r').discarded);assert(!s.dice.find(d=>d.id==='f').discarded);assert(!s.dice.find(d=>d.id==='b').discarded);assert.equal(s.eyeActivation.moved,5);
// Exact kind validation rejects a missing special die with an excess ordinary result, or a duplicate special.
s=setupRoll();s.dice=s.dice.filter(d=>d.kind!=='lesser-balrog');s.dice.push(die('wrong','Muster'));T.set(s);assert(T.validateRecordedRoll());s.dice.pop();s.dice.push(die('b','Muster','lesser-balrog'),die('b2','Muster','lesser-balrog'));T.set(s);assert(T.validateRecordedRoll());
// FP Ruler must also discard one die; the default usable base count must not increase by one.
s=setupRoll();s.kings.sovereigns.Theoden.status='awakened';s.kings.sovereigns.Theoden.awakenedTurn=1;roll();s=finish(s);assert.equal(s.fpDice,4);
assert.deepEqual(errors,[]);assert.deepEqual(alerts,[]);
console.log('Special-die lifecycle: star recovery, exact chosen result, save/reload, Witch-king timing, rejected stars, minion loss, Ruler discard, faction recovery, roll validation, and physical repair passed');
