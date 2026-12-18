const fs=require('fs'),vm=require('vm'),assert=require('assert');
const src=fs.readFileSync(__dirname+'/../js/queller-engine.js','utf8');
const ctx={window:{}};vm.createContext(ctx);vm.runInContext(src,ctx);const E=ctx.window.QuellerEngine;
const factions=[
 {name:'Corsairs of Umbar',inPlay:false,eligible:true,preferredCardCount:2,totalCardCount:3},
 {name:'Dunlendings',inPlay:false,eligible:true,preferredCardCount:1,totalCardCount:4},
 {name:'Giant Spiders',inPlay:false,eligible:true,preferredCardCount:0,totalCardCount:2}
];
let r=E.evaluateFactionFlow({mode:'recruit',factions});
assert.equal(r.reasonCode,'bring-faction-into-play');assert.equal(r.faction,'Corsairs of Umbar');
r=E.evaluateFactionFlow({mode:'play-event',factionCards:[
 {id:'m',name:'Move card',playable:true,preferred:false,factionEffect:'move'},
 {id:'p',name:'Preferred card',playable:true,preferred:true,factionEffect:'other'}
]});
assert.equal(r.cardId,'p');assert.equal(r.reasonCode,'play-faction-event');
r=E.evaluateFactionFlow({mode:'play-event',blackSailsOnTable:true,corsairsInPlay:true,corsairsCanMoveToSiege:true,factionCards:[]});
assert.equal(r.reasonCode,'move-corsairs');
r=E.evaluateFactionFlow({mode:'draw-event',usingDrawFactionEvent:true,handCount:5,handLimit:6,factionCards:[]});
assert.equal(r.reasonCode,'draw-faction-event');
r=E.evaluateFactionFlow({mode:'recruit',factions:factions.map(f=>({...f,eligible:false,inPlay:true}))});
assert.equal(r.reasonCode,'muster-faction-figures');
console.log('Warriors Faction flowchart tests passed');
