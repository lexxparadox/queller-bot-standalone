const assert = require('assert');
function isLesserDie(d){return ['lesser-balrog','lesser-gothmog'].includes(d?.kind)}
function lesserDieChoice(dice){
  const ds=dice.filter(isLesserDie);
  if(ds.length<=1)return {required:false,chosenId:ds[0]?.id||null};
  const eyes=ds.filter(d=>String(d.symbol).startsWith('Eye'));
  if(eyes.length===1)return {required:true,forced:true,chosenId:eyes[0].id};
  if(eyes.length>1)return {required:true,unresolved:true,candidates:eyes.map(d=>d.id)};
  return {required:true,unresolved:true,candidates:ds.map(d=>d.id)};
}
let r=lesserDieChoice([{id:'b',kind:'lesser-balrog',symbol:'Muster'}]);
assert.equal(r.required,false); assert.equal(r.chosenId,'b');
r=lesserDieChoice([{id:'b',kind:'lesser-balrog',symbol:'Eye + Remove'},{id:'g',kind:'lesser-gothmog',symbol:'Army'}]);
assert.equal(r.forced,true); assert.equal(r.chosenId,'b');
r=lesserDieChoice([{id:'b',kind:'lesser-balrog',symbol:'Eye + Remove'},{id:'g',kind:'lesser-gothmog',symbol:'Eye + Remove'}]);
assert.equal(r.unresolved,true); assert.deepEqual(r.candidates,['b','g']);
r=lesserDieChoice([{id:'b',kind:'lesser-balrog',symbol:'Use Balrog'},{id:'g',kind:'lesser-gothmog',symbol:'Muster'}]);
assert.equal(r.unresolved,true); assert.deepEqual(r.candidates,['b','g']);
console.log('Lords Lesser Minion dice selection tests: PASS');
