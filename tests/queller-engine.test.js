const fs = require('fs');
const vm = require('vm');
const code = fs.readFileSync(require('path').join(__dirname, '..', 'js', 'queller-engine.js'), 'utf8');
const context = { window: {} };
vm.createContext(context);
vm.runInContext(code, context);
const { calculateArmyValue, classifyArmy, selectTarget, evaluateMovement, kingsCorruptionChoice, kingsSovereignTarget, lordsLesserMinionChoice } = context.window.QuellerEngine;

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

const mixed = calculateArmyValue({
  regular: 2,
  elite: 1,
  captains: 0,
  nazgul: 1,
  leadershipPieces: 0,
  namedLeadership: 1,
  combatBonus: 0,
  mobileNamedLeadership: 1
});
assert(mixed.hitPoints === 4, '2 regular + 1 elite should have 4 HP');
assert(mixed.combatDice === 3, '2 regular + 1 elite should provide 3 combat dice');
assert(mixed.knownLeadership === 2, '1 named leader + 1 Nazgul should provide 2 leadership');
assert(mixed.base === 9, 'Mixed army base value should be 9');

const cap = calculateArmyValue({
  regular: 1,
  elite: 1,
  captains: 0,
  nazgul: 7,
  leadershipPieces: 0,
  namedLeadership: 0,
  combatBonus: 0,
  mobileNamedLeadership: 0
});
assert(cap.knownLeadership === 2, 'Leadership must be capped by total army units as well as five');

const stronghold = calculateArmyValue({
  regular: 3,
  elite: 4,
  captains: 0,
  nazgul: 0,
  leadershipPieces: 0,
  namedLeadership: 2,
  combatBonus: 0,
  mobileNamedLeadership: 2
});
assert(stronghold.multipliedHp === 9, 'Five strongest units should contribute 9 HP before the 1.5 multiplier');
assert(stronghold.strongholdValue === 22, 'Stronghold value should apply the 1.5 multiplier to the five strongest units');

const combatCap = calculateArmyValue({
  regular: 5,
  elite: 5,
  captains: 2,
  nazgul: 0,
  leadershipPieces: 0,
  namedLeadership: 5,
  combatBonus: 2,
  mobileNamedLeadership: 5
});
assert(combatCap.combatDice === 5, 'Combat dice must be capped at five');

console.log('Queller engine tests: PASS');

// Stage 2 classification tests
{
  const baseProfile={regular:10,elite:0,knownLeadership:5,attached:['Witch-king'],strongholdValue:20,base:20};
  const c=classifyArmy({
    profile:baseProfile,side:'shadow',region:'A',nation:'Sauron',politicalStatus:{status:'active',position:3},
    isStronghold:false,value:20,opposingProfiles:[{value:15}],adjacency:{A:['B'],B:[]},
    target:null,threatRegions:[],enemyArmyRegions:[]
  });
  assert(c.aggressive===true,'stacking-limit army with Witch-king should be aggressive');
  assert(c.stackingLimitReached===true,'10 army units should reach field stacking limit');
  assert(c.passive===false,'aggressive army should not be passive');
}
{
  const c=classifyArmy({
    profile:{regular:3,elite:0,knownLeadership:1,attached:[]},side:'shadow',region:'A',nation:'Sauron',
    politicalStatus:{status:'active',position:3},isStronghold:false,value:4,opposingProfiles:[{value:5}],
    adjacency:{A:['B'],B:[]},target:null,threatRegions:[],enemyArmyRegions:[]
  });
  assert(c.aggressive===false,'lower-value active army should be passive');
  assert(c.passive===true,'non-aggressive army should be passive');
}
{
  const c=classifyArmy({
    profile:{regular:5,elite:0,knownLeadership:1,attached:[]},side:'shadow',region:'A',nation:'Sauron',
    politicalStatus:{status:'active',position:3},isStronghold:true,isGarrison:true,value:10,opposingProfiles:[],
    adjacency:{A:['B'],B:['C'],C:[]},target:'C',targetOccupied:false,threatRegions:[],enemyArmyRegions:[],
  });
  assert(c.garrison===true,'stronghold army should be garrison');
  assert(c.exposed===true,'empty target with clear shortest path should be exposed');
  assert(c.mobile===true,'stacking-limit garrison should satisfy mobile stacking condition');
}
{
  const c=classifyArmy({
    profile:{regular:4,elite:0,knownLeadership:1,attached:[]},side:'shadow',region:'A',nation:'Sauron',
    politicalStatus:{status:'active',position:3},isStronghold:false,value:5,opposingProfiles:[{value:4}],
    adjacency:{A:['B'],B:['C'],C:[]},target:'C',targetOccupied:false,threatRegions:['B'],enemyArmyRegions:[],
  });
  assert(c.aggressive===true,'active army stronger than opposing army should be aggressive');
  assert(c.mobile===false,'route through a threat should prevent mobile classification');
}
console.log('Stage 2 classification tests passed.');

// Stage 3 target selection tests
const targetAdj = {
  A:['B','C'], B:['A','D'], C:['A','E'], D:['B','F'], E:['C','F'], F:['D','E']
};
{
  const result=selectTarget({
    army:{region:'A',side:'shadow',nations:['Sauron']},
    regions:['A','B','C','D','E','F'], adjacency:targetAdj,
    regionStatus:{F:{stronghold:'yes',initialOwner:'shadow',owner:'free-peoples',conquered:true}},
    politicalStatus:{}, strongholds:{F:'shadow'}, settlementTypes:{}, armies:[], armyValues:{}, classify:()=>({threat:false,mobile:false})
  });
  assert(result.target && result.target.region==='F','target selector should choose the closest qualifying target when only one candidate exists');
}
{
  const result=selectTarget({
    army:{region:'A',side:'shadow',nations:['Sauron']},
    regions:['A','B','C','D','E','F'], adjacency:targetAdj,
    regionStatus:{D:{stronghold:'yes',initialOwner:'shadow',owner:'free-peoples',conquered:true},E:{stronghold:'yes',owner:'free-peoples',siege:'none'}},
    politicalStatus:{}, strongholds:{D:'shadow',E:'free-peoples'}, settlementTypes:{},
    armies:[{id:'fp1',side:'free-peoples',region:'E',nations:['Gondor']}], armyValues:{fp1:4},
    classify:(id)=>id==='fp1'?{threat:true}:{mobile:false}
  });
  assert(result.target && result.target.region==='D','conquered Shadow Stronghold must outrank a lower-priority target at the same distance');
}
{
  const result=selectTarget({
    army:{region:'A',side:'shadow',nations:['Sauron']},
    regions:['A','B','C','D','E','F'], adjacency:targetAdj,
    regionStatus:{D:{stronghold:'yes',owner:'free-peoples',siege:'none'},E:{settlementType:'city',owner:'free-peoples',initialOwner:'free-peoples'}},
    politicalStatus:{Gondor:{position:3,status:'active'},Rohan:{position:2,status:'active'}},
    strongholds:{D:'free-peoples'}, settlementTypes:{E:'city'},
    armies:[{id:'fpD',side:'free-peoples',region:'D',nations:['Gondor']}], armyValues:{fpD:5}, classify:()=>({threat:false,mobile:false})
  });
  assert(result.target && result.target.region==='D','Stronghold target priority should outrank City when distance ties');
}
console.log('Stage 3 target selection tests passed.');

// Stage 4A movement evaluation
{
  const adjacency={A:['B','D'],B:['A','C'],C:['B'],D:['A','C']};
  let m=evaluateMovement({army:{side:'shadow',region:'A'},target:'C',adjacency,armies:[],regionStatus:{}});
  assert(m.status==='ready','movement route should be ready');
  assert(m.path[0]==='A'&&m.path[m.path.length-1]==='C','movement path endpoints');
  assert(m.nextRegion==='B'||m.nextRegion==='D','movement next region');
  m=evaluateMovement({army:{side:'shadow',region:'A'},target:'C',adjacency,armies:[{side:'free-peoples',region:'B'}],regionStatus:{}});
  assert(m.path.join('>')==='A>D>C','enemy intermediate army should block route');
  m=evaluateMovement({army:{side:'shadow',region:'B'},target:'C',adjacency,armies:[{side:'free-peoples',region:'C'}],regionStatus:{}});
  assert(m.action==='attack','adjacent enemy target should require attack');
  console.log('Stage 4A movement tests passed.');
}

// Stage 4B threat-aware movement and split tests
{
  const adjacency={A:['B','C'],B:['A','D'],C:['A','D'],D:['B','C']};
  const m=evaluateMovement({
    army:{side:'shadow',region:'A',units:{regular:3,elite:0}},target:'D',adjacency,armies:[],regionStatus:{},currentThreatRegions:[],
    simulateThreatsAfterMove:({nextRegion})=>({regions:nextRegion==='B'?['T']:[]})
  });
  assert(m.nextRegion==='C','Stage 4B should prefer an equally short first step that creates no new threat');
  assert(m.threatAvoidance==='safe','safe alternate shortest step should be marked threat-safe');
}
{
  const adjacency={A:['B'],B:['A','D','T'],D:['B'],T:['B']};
  const m=evaluateMovement({
    army:{side:'shadow',region:'A',units:{regular:3,elite:0}},target:'D',adjacency,armies:[],regionStatus:{},currentThreatRegions:[],
    simulateThreatsAfterMove:()=>({regions:['T']})
  });
  assert(m.nextRegion==='B','distance-exception test should use the shortest step');
  assert(m.threatAvoidance==='distance-exception','new threat is allowed when the move decreases distance to it');
}
{
  const adjacency={A:['B'],B:['A','D'],D:['B'],T:['A']};
  const m=evaluateMovement({
    army:{side:'shadow',region:'A',units:{regular:3,elite:0}},target:'D',adjacency,armies:[],regionStatus:{},currentThreatRegions:[],
    simulateThreatsAfterMove:({movingUnits})=>({regions:!movingUnits||movingUnits.regular>2?['T']:[]})
  });
  assert(m.status==='split-required','unsafe full move should recommend a safe split when one exists');
  assert(m.splitDecision.status==='recommended','split recommendation should be explicit');
  assert(m.splitDecision.leave.regular===1 && m.splitDecision.movingUnits.regular===2,'split should leave the minimum safe Regular unit and move the maximum safe force');
}
{
  const adjacency={A:['B'],B:['A','D'],D:['B'],T:['A']};
  const m=evaluateMovement({
    army:{side:'shadow',region:'A',units:{regular:2,elite:0}},target:'D',adjacency,armies:[],regionStatus:{},currentThreatRegions:[],
    simulateThreatsAfterMove:()=>({regions:['T']})
  });
  assert(m.status==='threat-blocked','move should be held when every full move and unit-only split creates an unsafe threat');
}
console.log('Stage 4B threat-aware movement tests passed.');

// Extended Queller - Kings sovereign corruption choice
for (let r=1;r<=3;r++) assert(kingsCorruptionChoice(r).useEye===false,`Kings corruption roll ${r} should decline`);
for (let r=4;r<=6;r++) assert(kingsCorruptionChoice(r).useEye===true,`Kings corruption roll ${r} should use an Eye`);
console.log('Extended Queller Kings corruption-choice tests passed.');

// Extended Queller - Kings: lore-weighted Sovereign target roll with wraparound.
assert(kingsSovereignTarget(1,['Theoden','Denethor']).target==='Theoden','roll 1 should select Theoden');
assert(kingsSovereignTarget(2,['Theoden','Denethor']).target==='Theoden','roll 2 should select Theoden');
assert(kingsSovereignTarget(3,['Denethor']).target==='Denethor','roll 3 should select Denethor');
assert(kingsSovereignTarget(4,['Dain','Thranduil']).target==='Dain','Brand ineligible: face 4 should advance to Dain on face 5');
assert(kingsSovereignTarget(6,['Theoden']).target==='Theoden','face 6 should wrap to face 1 and select Theoden');
assert(kingsSovereignTarget(5,['Denethor']).target==='Denethor','selection should continue with wraparound until face 3');
assert(kingsSovereignTarget(4,[]).target===null,'no eligible Sovereign should return null');
console.log('Extended Queller Kings Sovereign-target tests passed.');


// Extended Queller - Lords Lesser Minion die selection.
{
  const pick=(b,g)=>lordsLesserMinionChoice([{id:'b',kind:'lesser-balrog',symbol:b},{id:'g',kind:'lesser-gothmog',symbol:g}]);
  assert(pick('Use Balrog','Muster').chosenId==='b','Use Balrog should outrank Muster');
  assert(pick('Card Draw','Muster').chosenId==='g','Muster should outrank Card Draw');
  assert(pick('Character + Remove','Army').chosenId==='g','Army should outrank Character');
  assert(pick('Character + Remove','Card Draw').chosenId==='b','Character should outrank Card Draw');
  assert(pick('Eye + Remove','Army').chosenId==='b','a single Eye must take precedence');
  const both=pick('Eye + Remove','Eye + Remove');
  assert(both.chosenId==='g','double Eye should choose Gothmog before Balrog');
}
console.log('Extended Queller Lords Lesser Minion-choice tests passed.');


// v1.19 regression: invalid Free Peoples submissions must not imply a deduction.
{
  const before=1;
  const validateFreePeoplesAction=context.window.QuellerEngine.validateFreePeoplesAction;
  const invalid=validateFreePeoplesAction({remainingDice:before,kind:'action',spent:2});
  assert(invalid.valid===false,'overspend must be rejected');
  assert(invalid.reason==='exceeds-remaining','overspend reason must be explicit');
  assert(before===1,'validation must not mutate the source remaining-dice value');
  const valid=validateFreePeoplesAction({remainingDice:before,kind:'action',spent:1});
  assert(valid.valid===true,'valid one-die action must pass');
  assert(valid.remainingAfter===0,'valid action must compute the post-commit count');
  const pass=validateFreePeoplesAction({remainingDice:before,shadowRemainingDice:2,kind:'pass',spent:2});
  assert(pass.valid===true,'pass must validate');
  assert(pass.remainingAfter===1,'pass must not deduct dice');
  console.log('Free Peoples action transaction tests passed.');
}
