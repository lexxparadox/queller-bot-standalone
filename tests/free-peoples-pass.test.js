'use strict';
const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
const ctx=vm.createContext({window:{}});vm.runInContext(fs.readFileSync(__dirname+'/../js/queller-engine.js','utf8'),ctx);
const E=ctx.window.QuellerEngine;
const die=(symbol,kind='standard',extra={})=>({symbol,kind,used:false,...extra});
const rolls=[die('Army'),die('Muster'),die('Eye'),die('Eye + Remove','lesser-balrog'),die('Muster','lesser-gothmog',{used:true,specialNotChosen:true}),die('Wild Faction','faction'),die('Character','ruler'),die('Event','standard',{discarded:true}),die('Army','standard',{used:true}),die('Political action','action-token')];
assert.equal(E.countUnusedActionDice(rolls),4);
const check=(f,s)=>E.validateFreePeoplesAction({remainingDice:f,shadowRemainingDice:s,kind:'pass',spent:1});
assert.equal(check(3,4).valid,true);assert.equal(check(3,4).remainingAfter,3);assert.equal(check(3,4).spent,0);
for(const [fp,shadow,reason] of [[4,4,'pass-not-allowed'],[5,4,'pass-not-allowed'],[1,0,'pass-not-allowed'],[0,4,'no-fp-dice'],[2,undefined,'pass-count-unavailable']]){
 const p=check(fp,shadow);assert(!p.valid);assert.equal(p.reason,reason);assert.equal(p.spent,0);
}
assert.equal(E.validateFreePeoplesAction({remainingDice:4,shadowRemainingDice:2,kind:'action',spent:1}).remainingAfter,3);
assert.equal(E.countUnusedActionDice([]),0);assert.equal(E.countUnusedActionDice([die('Eye'),die('Eye + Remove','lesser-balrog'),die('Eye','faction')]),0);
console.log('Free Peoples pass: strict inequality, expansion dice, Eyes, discards, tokens and zero-cost validation PASS');
