const fs=require('fs');
const path=require('path');
const app=fs.readFileSync(path.join(__dirname,'..','js','app.js'),'utf8');
if(!app.includes('selectNextActionDie({availableDice:available,requestedFlowchart:choice.flow})')){
  throw new Error('Stage 5 selector must pass the available dice array explicitly.');
}
if(app.includes('selectNextActionDie({availableDice,requestedFlowchart:choice.flow})')){
  throw new Error('Regression: undefined availableDice variable would crash the Free Peoples -> Shadow transition.');
}
console.log('Free Peoples -> Shadow transition regression test passed');
