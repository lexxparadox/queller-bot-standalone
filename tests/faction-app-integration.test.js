const fs=require('fs'),assert=require('assert');
const s=fs.readFileSync(__dirname+'/../js/app.js','utf8');
assert(s.includes("function warriorsHTML()"));
assert(s.includes("stage5FactionFlow('recruit')"));
assert(s.includes("stage5FactionFlow('play-event')"));
assert(s.includes("stage5FactionFlow('draw-event')"));
assert(s.includes("factionDieForAction"));
assert(s.includes("data-warriors-faction-status"));
console.log('Warriors app integration tests passed');
