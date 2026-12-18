'use strict';
function rank(symbol){
 const key=String(symbol||'').toLowerCase().replace(/\s+/g,' ');
 if(key==='event')return 1;if(key==='muster')return 2;if(key==='character')return 3;if(key==='army')return 4;
 if(key==='army / muster'||key==='muster / army')return 5;if(key==='character / muster'||key==='muster / character')return 5.5;return 99;
}
function choose(dice){const ruler=dice.find(d=>d.kind==='ruler');const standards=dice.filter(d=>d.kind==='standard'&&d.symbol!=='Eye').sort((a,b)=>rank(a.symbol)-rank(b.symbol));if(ruler?.symbol==='Eye')return ruler;return standards[0]||ruler;}
const assert=require('assert');
assert.equal(choose([{id:'r',kind:'ruler',symbol:'Army'},{id:'a',kind:'standard',symbol:'Army'},{id:'e',kind:'standard',symbol:'Event'}]).id,'e');
assert.equal(choose([{id:'r',kind:'ruler',symbol:'Eye'},{id:'e',kind:'standard',symbol:'Event'}]).id,'r');
assert.equal(choose([{id:'r',kind:'ruler',symbol:'Muster'},{id:'x',kind:'standard',symbol:'Eye'}]).id,'r');
assert.equal(choose([{id:'r',kind:'ruler',symbol:'Character'},{id:'m',kind:'standard',symbol:'Muster'},{id:'a',kind:'standard',symbol:'Army'}]).id,'m');
console.log('Extended Queller Kings Ruler-die discard tests: PASS');
