const fs=require('fs'),path=require('path');
const app=fs.readFileSync(path.join(__dirname,'..','js','app.js'),'utf8');
const required=[
  "function applyRecommendedShadowMove(army,move,requestedDieId=null,flow='Army')",
  "die.armyMovesUsed=Number(die.armyMovesUsed||0)+1",
  "if(die.armyMovesUsed>=2){die.used=true",
  "state.phase==='shadow-actions'&&a.side==='shadow'",
  "moveAttachedCharactersWithArmy(army,to)",
  "data-execute-shadow-move"
];
for(const needle of required)if(!app.includes(needle))throw new Error('Missing Shadow move transaction behavior: '+needle);
if(!app.includes("Number(d.armyMovesUsed||0)>0?'End Army action':"))throw new Error('Partial Army action must be explicitly endable after one move.');
console.log('Shadow move transaction regression test passed');
