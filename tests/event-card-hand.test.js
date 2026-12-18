const fs=require('fs'),vm=require('vm'),assert=require('assert');
const src=fs.readFileSync(__dirname+'/../js/queller-engine.js','utf8');const ctx={console};ctx.window=ctx;vm.createContext(ctx);vm.runInContext(src,ctx);const E=ctx.QuellerEngine;
const hand=[
 {id:'a',name:'Army Preferred',type:'army',initiative:4,preferred:true,playable:true},
 {id:'b',name:'Character',type:'character',initiative:1,preferred:false,playable:true},
 {id:'f',name:'Faction',type:'faction',initiative:2,preferred:true,playable:true}
];
let r=E.evaluateEventFlow({hand,handLimit:6,usingEventDie:true,usingWarriors:true});
assert.equal(r.reasonCode,'play-preferred-card');assert.equal(r.cardId,'a');
r=E.evaluateEventFlow({hand:hand.filter(x=>x.id!=='a'&&x.id!=='f'),handLimit:6,usingEventDie:true,usingWarriors:true});
assert.equal(r.reasonCode,'draw-preferred-event');
const full=[...Array(7)].map((_,i)=>({id:'C'+i,name:'C'+i,type:'event',initiative:i,preferred:i===0,playable:false,fellowshipRevealed:i===0,addsHuntTile:i===0}));
r=E.evaluateEventFlow({hand:full,handLimit:6,usingEventDie:true});
assert.equal(r.reasonCode,'discard-full-hand');assert.equal(r.cardId,'C6');
console.log('event-card-hand.test passed');
