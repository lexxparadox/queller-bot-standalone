const fs=require('fs');
const src=fs.readFileSync(require('path').join(__dirname,'..','js','app.js'),'utf8');
function ok(v,msg){if(!v)throw new Error(msg)}
ok(src.includes("const APP_VERSION='1.39'"),'version not updated');
ok(src.includes('function warriorsFactionDieActive()'),'derived Warriors faction-die function missing');
ok(!src.includes('id="warriors-faction-pool"'),'manual Warriors faction-pool checkbox still exposed');
ok(src.includes('Edit exceptional state'),'exception-edit UI missing');
ok(src.includes('STATE OWNERSHIP'),'state ownership summary missing');
console.log('State ownership cleanup tests passed');
