const fs=require('fs'),vm=require('vm'),assert=require('assert');
const src=fs.readFileSync(__dirname+'/../js/queller-engine.js','utf8');
const ctx={console,window:{}};vm.createContext(ctx);vm.runInContext(src,ctx);
const E=ctx.window.QuellerEngine;
const die=(id,kind,symbol)=>({id,kind,symbol,used:false});
let r=E.selectNextActionDie({availableDice:[die('a','standard','Army'),die('m','standard','Muster')],requestedFlowchart:'Army'});
assert.equal(r.selectedDieId,'a'); assert.equal(r.reasonCode,'flowchart-match');
r=E.selectNextActionDie({availableDice:[die('m','standard','Muster')],requestedFlowchart:'Army'});
assert.equal(r.selectedDieId,null); // A plain Muster cannot be used as Army. Rule 24 requires a dual result.
r=E.selectNextActionDie({availableDice:[die('am','standard','Army / Muster')],requestedFlowchart:'Army'});
assert.equal(r.selectedDieId,'am'); assert.equal(r.reasonCode,'muster-army-fallback');
r=E.selectNextActionDie({availableDice:[die('a','standard','Army')],requestedFlowchart:'Muster'});assert.equal(r.selectedDieId,null);
r=E.selectNextActionDie({availableDice:[die('c','standard','Character')],threatResponse:{type:'character-attack'}});
assert.equal(r.selectedDieId,'c'); assert.equal(r.reasonCode,'threat-response');
r=E.selectNextActionDie({availableDice:[die('w','faction','Wild Faction')],requestedFlowchart:'Character'});
assert.equal(r.selectedDieId,'w'); assert.equal(r.reasonCode,'faction-wild-fallback');
r=E.selectNextActionDie({availableDice:[die('e','standard','Event')]});
assert.equal(r.selectedDieId,null); assert.equal(r.reasonCode,'no-deterministic-priority');
console.log('action-die-selection tests passed');
