/* Queller engine: pure calculations and Stage 2 classification. UI/state remain in app.js. */
(function(){
  function num(v){ return Number.isFinite(Number(v)) ? Number(v) : 0; }
  function calculateArmyValue(input){
    const regular=Math.max(0,num(input.regular));
    const elite=Math.max(0,num(input.elite));
    const captains=Math.max(0,num(input.captains));
    const nazgul=Math.max(0,num(input.nazgul));
    const leadershipPieces=Math.max(0,num(input.leadershipPieces));
    const namedLeadership=Math.max(0,num(input.namedLeadership));
    const combatBonus=Math.max(0,num(input.combatBonus));
    const hitPoints=regular+(elite*2);
    const combatDice=Math.min(5,regular+elite+captains+combatBonus);
    const knownLeadership=Math.min(5,regular+elite,namedLeadership+nazgul+leadershipPieces);
    const captainBonus=captains;
    const base=hitPoints+combatDice+knownLeadership+captainBonus;
    const topElite=Math.min(elite,5);
    const topRegular=Math.min(regular,Math.max(0,5-topElite));
    const multipliedHp=(topElite*2)+topRegular;
    const strongholdValue=Math.floor(multipliedHp*1.5)+(hitPoints-multipliedHp)+combatDice+knownLeadership+captainBonus;
    const mobileLeadership=Math.min(5,regular+elite,Math.max(0,num(input.mobileNamedLeadership))+nazgul+leadershipPieces);
    const mobileBase=hitPoints+combatDice+mobileLeadership+captainBonus;
    const mobileStrongholdValue=Math.floor(multipliedHp*1.5)+(hitPoints-multipliedHp)+combatDice+mobileLeadership+captainBonus;
    return {regular,elite,captains,nazgul,leadershipPieces,namedLeadership,combatBonus,hitPoints,combatDice,knownLeadership,captainBonus,base,strongholdValue,mobileLeadership,mobileBase,mobileStrongholdValue,multipliedHp};
  }

  function dataQuality(profile){
    const issues=[];
    if(profile?.unknownLeadershipCharacters?.length) issues.push('Leadership rating missing for: '+profile.unknownLeadershipCharacters.join(', '));
    if(profile?.hasUnassignedLeadership) issues.push('Unassigned leadership figures need identification before final value can be trusted.');
    if(profile?.hasUnmodelledFaction) issues.push('Faction-figure contribution is not modelled by the current Queller specification.');
    if(profile?.pendingDefensiveBonus) issues.push('City/fortification defensive bonus requires the region type to be confirmed.');
    return issues;
  }

  function shortestPath(start,target,adjacency,blocked=new Set()){
    if(!start||!target)return null;
    if(start===target)return [start];
    const q=[start],prev=new Map([[start,null]]);
    while(q.length){
      const cur=q.shift();
      for(const next of (adjacency[cur]||[])){
        if(blocked.has(next)||prev.has(next))continue;
        prev.set(next,cur);
        if(next===target){
          const path=[];let p=next;
          while(p!==null){path.push(p);p=prev.get(p);}
          return path.reverse();
        }
        q.push(next);
      }
    }
    return null;
  }

  function isStackingLimitReached(profile,isStronghold){
    const armyUnits=profile.regular+profile.elite;
    return armyUnits >= (isStronghold ? 5 : 10);
  }

  function classifyArmy(input){
    const profile=input.profile||{};
    const isShadow=input.side==='shadow';
    const isStronghold=!!input.isStronghold;
    const stackingLimitReached=isStackingLimitReached(profile,isStronghold);
    const nation=input.nation||null;
    const political=input.politicalStatus||null;
    const activeNation=!!political && (political.status==='active' || Number(political.position)===3);
    const opposing=(input.opposingProfiles||[]).filter(Boolean);
    const strongestOpposing=opposing.length?Math.max(...opposing.map(x=>Number(x.value)||0)):null;
    const value=Number(input.value ?? (isStronghold?profile.strongholdValue:profile.base));
    const aggressiveByValue=!!nation && activeNation && strongestOpposing!==null && value>=strongestOpposing;
    const hasWitchKing=(profile.attached||[]).includes('Witch-king');
    const leadershipForLimit=Number(profile.knownLeadership)||0;
    const aggressiveByStack=stackingLimitReached && (hasWitchKing || leadershipForLimit>=5);
    const aggressive=aggressiveByValue||aggressiveByStack;

    let aggressiveStatus='known';
    let aggressiveReason='';
    if(aggressive){
      aggressiveReason=aggressiveByStack
        ? 'Stacking limit reached and the army contains the Witch-king or at least 5 leadership.'
        : `Active nation and Queller value ${value} is at least the opposing army value ${strongestOpposing}.`;
    }else if(!nation){
      aggressiveStatus='unknown'; aggressiveReason='Nation is not assigned to this army.';
    }else if(!activeNation){
      aggressiveReason='The army nation is not currently active.';
    }else if(strongestOpposing===null){
      aggressiveStatus='unknown'; aggressiveReason='No opposing army is specified for the value comparison.';
    }else{
      aggressiveReason=`Queller value ${value} is below the opposing army value ${strongestOpposing}.`;
    }

    const target=input.target||null;
    const path=target?shortestPath(input.region,target,input.adjacency||{},new Set(input.blockedRegions||[])):null;
    const routeThreats=path?path.slice(1).some(r=>(input.threatRegions||[]).includes(r)):false;
    const canEvaluateRoute=!!target && !!path;
    const mobileByStack=stackingLimitReached;
    const mobileByAggressive=canEvaluateRoute && !routeThreats && aggressive;
    const mobileBySiege=!!input.turnsPassiveSiegeAggressive;
    const mobile=mobileByStack||mobileByAggressive||mobileBySiege;
    let mobileStatus='unknown',mobileReason='';
    if(mobile){
      mobileStatus='known';
      if(mobileByStack)mobileReason='The army has reached the applicable stacking limit.';
      else if(mobileBySiege)mobileReason='Moving to the specified target would turn a passive siege aggressive.';
      else mobileReason='The army is aggressive along the evaluated route and no threat is created.';
    }else if(!target){
      mobileReason='A Queller target has not yet been selected; mobility cannot be fully evaluated.';
    }else if(!path){
      mobileReason='No route to the specified target exists in the current board adjacency.';
    }else if(routeThreats){
      mobileReason='The evaluated route would pass through a threat.';
    }else{
      mobileReason='The army does not currently satisfy a complete Queller mobility condition.';
    }

    const exposedStatus=target?(!input.targetOccupied && !!path && !path.slice(1).some(r=>(input.enemyArmyRegions||[]).includes(r))):null;
    const exposedReason=target
      ? (exposedStatus?'The target is empty and the shortest path is clear of enemy armies.':'The target is occupied or the shortest path is blocked by an enemy army.')
      : 'A target has not yet been selected.';

    return {
      garrison:!!input.isGarrison,
      stackingLimitReached,
      activeNation,
      aggressive,
      aggressiveStatus,
      aggressiveReason,
      passive:aggressiveStatus==='known' ? !aggressive : null,
      mobile,
      mobileStatus,
      mobileReason,
      exposed:exposedStatus,
      exposedReason,
      threat:!!input.threat,
      threatReason:input.threatReason||'',
      target,
      path,
      strongestOpposing,
      hasWitchKing,
      leadershipForLimit
    };
  }

  function selectTarget(input){const army=input.army||{},adjacency=input.adjacency||{},regionStatus=input.regionStatus||{},political=input.politicalStatus||{},strongholds=input.strongholds||{},armies=input.armies||[],values=input.armyValues||{},classify=typeof input.classify==='function'?input.classify:null,settlementTypes=input.settlementTypes||{},regions=input.regions||Object.keys(adjacency);const distance=(a,b)=>{const path=shortestPath(a,b,adjacency,new Set());return path?path.length-1:Infinity};const fp=armies.filter(a=>a.side==='free-peoples'),shadow=armies.filter(a=>a.side==='shadow'),c=[];const ps=n=>political[n]||null,atWar=n=>!!ps(n)&&Number(ps(n).position)===3,active=n=>!!ps(n)&&(ps(n).status==='active'||Number(ps(n).position)===3);const add=(region,priority,label,extra={})=>{if(region)c.push({region,priority,label,distance:distance(army.region,region),...extra})};const nationFor=r=>regionStatus[r]?.nation||regionStatus[r]?.initialNation||null;for(const r of regions){const rs=regionStatus[r]||{},initial=rs.initialOwner||strongholds[r];if(rs.stronghold==='yes'&&initial==='shadow'&&(rs.conquered===true||rs.owner==='free-peoples'))add(r,1,'Conquered Shadow Stronghold')}const threats=new Set();for(const a of fp){const x=classify?classify(a.id,null):null;if(x?.threat)threats.add(a.region)}for(const r of threats)add(r,2,'Free Peoples army creating a threat',{targetArmyId:fp.find(a=>a.region===r)?.id});for(const r of regions){const rs=regionStatus[r]||{};if(rs.stronghold!=='yes'||rs.owner!=='free-peoples')continue;let mobileBesieger=false;if(rs.siege==='shadow'){for(const sa of shadow.filter(a=>a.region===r)){const x=classify?classify(sa.id,r):null;if(x?.mobile){mobileBesieger=true;break}}}if(mobileBesieger)continue;const ns=[...new Set(fp.filter(a=>a.region===r).flatMap(a=>a.nations||[]))][0]||nationFor(r);const pr=atWar(ns)?3:active(ns)?4:5;add(r,pr,`Free Peoples Stronghold · ${atWar(ns)?'nation at war':active(ns)?'active nation':'passive nation'}`,{nation:ns})}for(const r of regions){const rs=regionStatus[r]||{},type=settlementTypes[r]||rs.settlementType||'unknown';if(type!=='city'||rs.owner!=='free-peoples')continue;if(rs.initialOwner&&rs.initialOwner!=='free-peoples')continue;const ns=[...new Set(fp.filter(a=>a.region===r).flatMap(a=>a.nations||[]))][0]||nationFor(r);if(atWar(ns))add(r,6,'Unconquered Free Peoples City · nation at war',{nation:ns});else if(active(ns))add(r,7,'Unconquered Free Peoples City · active nation',{nation:ns})}for(const r of regions){const rs=regionStatus[r]||{};if(rs.stronghold!=='yes'||rs.owner!=='free-peoples')continue;for(const a of fp.filter(x=>x.region===r))add(r,8,'Lowest-value garrison',{targetArmyId:a.id,garrisonValue:Number(values[a.id])||0})}const usable=c.filter(x=>x.distance!==Infinity);if(!usable.length)return{target:null,reason:'No reachable target matches the implemented Queller target priorities. The engine does not guess unrecorded settlement types.',detail:'Record relevant City/Stronghold settlement types in the board inspector before target selection can use them.',evaluated:c};const min=Math.min(...usable.map(x=>x.distance)),tied=usable.filter(x=>x.distance===min).sort((a,b)=>a.priority-b.priority||(a.garrisonValue??0)-(b.garrisonValue??0)||a.region.localeCompare(b.region)),w=tied[0];return{target:w,reason:`${w.label} has the shortest qualifying distance (${w.distance}). Queller priority ${w.priority} resolves tied target distances.`,detail:`Selected ${w.region} at target priority ${w.priority}. ${w.label}.`,evaluated:c};}



  // Stage 4B: threat-aware movement. Evaluate all first steps that remain on a
  // shortest clear route, reject moves that create a new threat unless that move
  // decreases the distance to that threat, and look for a safe unit split before
  // giving up on the move. Split composition is intentionally limited to Regular
  // and Elite Army Units; attached leaders/characters remain with the moving force.
  function graphDistance(start,target,adjacency){
    const p=shortestPath(start,target,adjacency,new Set());
    return p?p.length-1:Infinity;
  }
  function shortestNextRegions(start,target,adjacency,blocked){
    const base=shortestPath(start,target,adjacency,blocked);
    if(!base||base.length<2)return {distance:base?0:Infinity,next:[]};
    const distance=base.length-1;
    const next=(adjacency[start]||[]).filter(n=>!blocked.has(n)).filter(n=>{
      const p=shortestPath(n,target,adjacency,blocked);
      return !!p && p.length-1===distance-1;
    });
    return {distance,next:next.length?next:[base[1]]};
  }
  function threatOutcome(before,after,start,next,adjacency){
    const beforeSet=new Set(before||[]),afterSet=new Set(after||[]);
    const created=[...afterSet].filter(r=>!beforeSet.has(r));
    const reducing=created.filter(r=>graphDistance(next,r,adjacency)<graphDistance(start,r,adjacency));
    const unsafe=created.filter(r=>!reducing.includes(r));
    return {created,reducing,unsafe};
  }
  function splitPlans(army){
    const regular=Math.max(0,num(army?.units?.regular)),elite=Math.max(0,num(army?.units?.elite));
    const total=regular+elite,plans=[];
    if(total<2)return plans;
    for(let mr=0;mr<=regular;mr++)for(let me=0;me<=elite;me++){
      const moved=mr+me;
      if(moved<1||moved>=total)continue;
      plans.push({
        movingUnits:{regular:mr,elite:me},
        leave:{regular:regular-mr,elite:elite-me},
        movedUnits:moved,
        movedHitPoints:mr+(me*2)
      });
    }
    plans.sort((a,b)=>b.movedUnits-a.movedUnits||b.movedHitPoints-a.movedHitPoints||b.movingUnits.elite-a.movingUnits.elite||b.movingUnits.regular-a.movingUnits.regular);
    return plans;
  }
  function evaluateMovement(input){
    const army=input.army||{}, target=input.target||null, adjacency=input.adjacency||{};
    const armies=input.armies||[], regionStatus=input.regionStatus||{};
    if(!army.region)return {status:'unknown',reason:'The selected army has no recorded region.',path:null};
    if(!target)return {status:'unknown',reason:'No Queller target is available for this army.',path:null};
    const enemySide=army.side==='shadow'?'free-peoples':'shadow';
    const enemyRegions=new Set(armies.filter(a=>a.side===enemySide).map(a=>a.region));
    const blocked=new Set([...enemyRegions].filter(r=>r!==target));
    const route=shortestNextRegions(army.region,target,adjacency,blocked);
    // A blocker is a battle, not a traversable map node. Consider only a
    // first-step attack that shortens the viable route; never predict victory.
    if(army.side==='shadow'&&typeof input.assessBlockingAttack==='function'){
      const alternatives=[];
      for(const nextRegion of adjacency[army.region]||[]){
        if(!blocked.has(nextRegion))continue;
        const rest=new Set([...blocked].filter(r=>r!==nextRegion));rest.add(army.region);
        const tail=shortestPath(nextRegion,target,adjacency,rest);
        if(!tail||tail.length>=route.distance)continue;
        const path=[army.region,...tail];
        if(input.assessBlockingAttack(nextRegion,path)!==true)continue;
        alternatives.push({nextRegion,path,distance:tail.length});
      }
      alternatives.sort((a,b)=>a.distance-b.distance||a.nextRegion.localeCompare(b.nextRegion));
      const best=alternatives[0];
      if(best)return {...best,status:'ready',action:'attack',target,targetOccupied:enemyRegions.has(target),blockingAttack:true,clearDistance:route.distance,
        reason:'Attack '+best.nextRegion+' to open a shorter route toward '+target+(Number.isFinite(route.distance)?' ('+best.distance+' instead of '+route.distance+' regions).':'; no clear alternative route exists.')+' Resolve combat before recalculating the route.',
        warnings:[],blockedRegions:[...blocked],threatAvoidance:'attack-check',splitDecision:{status:'not-applicable'}};
    }
    if(route.distance===Infinity)return {status:'blocked',reason:'No clear shortest route reaches the target without crossing an enemy army.',path:null,blockedRegions:[...blocked]};
    if(route.distance===0)return {status:'at-target',reason:'The selected army is already in the target region.',path:[army.region],nextRegion:null,action:'hold'};
    const targetOccupied=enemyRegions.has(target),adjacent=route.distance===1;
    if(adjacent&&targetOccupied){
      return {status:'ready',reason:`${target} is adjacent on the clear shortest route. Reaching it requires an attack rather than normal army movement.`,path:[army.region,target],nextRegion:target,action:'attack',target,targetOccupied,distance:1,warnings:[],blockedRegions:[...blocked],threatAvoidance:'not-applicable',splitDecision:{status:'not-applicable'}};
    }
    const warnings=[];
    const simulate=typeof input.simulateThreatsAfterMove==='function'?input.simulateThreatsAfterMove:null;
    const before=input.currentThreatRegions||[];
    const candidates=[];
    for(const nextRegion of route.next){
      const tail=shortestPath(nextRegion,target,adjacency,blocked);
      if(!tail)continue;
      const path=[army.region,...tail];
      const nextStatus=regionStatus[nextRegion]||{};
      const localWarnings=[];
      if(nextStatus.stronghold==='yes' && nextStatus.siege && nextStatus.siege!=='none')localWarnings.push('The next region contains a Stronghold with a recorded siege; exact enter/leave legality needs the siege position represented explicitly.');
      if(!simulate){
        candidates.push({nextRegion,path,warnings:localWarnings,outcome:{created:[],reducing:[],unsafe:[]},threatKnown:false});
        continue;
      }
      const sim=simulate({nextRegion,movingUnits:null})||{};
      const outcome=threatOutcome(before,sim.regions||[],army.region,nextRegion,adjacency);
      candidates.push({nextRegion,path,warnings:localWarnings,outcome,threatKnown:true,sim});
    }
    if(!candidates.length)return {status:'blocked',reason:'No legal first step remains on a shortest clear route to the target.',path:null,blockedRegions:[...blocked]};

    const safe=candidates.find(c=>!c.outcome.created.length);
    const exception=candidates.find(c=>c.outcome.created.length && !c.outcome.unsafe.length);
    let chosen=safe||exception;
    if(chosen){
      const reason=chosen.outcome.created.length
        ? `Move one region toward ${target}: ${army.region} → ${chosen.nextRegion}. The move creates ${chosen.outcome.created.length===1?'a threat':'threats'} at ${chosen.outcome.created.join(', ')}, but it is allowed because the move decreases the distance to ${chosen.outcome.created.length===1?'that threat':'each new threat'}.`
        : `Move one region toward ${target}: ${army.region} → ${chosen.nextRegion}. This shortest-route step creates no new threat.`;
      return {status:chosen.warnings.length?'needs-check':'ready',reason,path:chosen.path,nextRegion:chosen.nextRegion,action:'move',target,targetOccupied,distance:route.distance,warnings:chosen.warnings,blockedRegions:[...blocked],threatAvoidance:chosen.outcome.created.length?'distance-exception':'safe',createdThreats:chosen.outcome.created,splitDecision:{status:'not-needed'}};
    }

    // Every full-force shortest step creates an unsafe new threat. Search for a
    // minimal safe garrison split: leave the fewest Army Units necessary while
    // keeping all attached leaders/characters with the moving force. This is an
    // implementation tie-break, not an extra Queller strategic rule.
    if(simulate){
      let best=null;
      for(const c of candidates){
        for(const plan of splitPlans(army)){
          const sim=simulate({nextRegion:c.nextRegion,movingUnits:plan.movingUnits})||{};
          const outcome=threatOutcome(before,sim.regions||[],army.region,c.nextRegion,adjacency);
          if(outcome.created.length)continue; // split rule is used to avoid creating the threat entirely
          const candidate={...c,plan,outcome};
          if(!best || plan.movedUnits>best.plan.movedUnits || (plan.movedUnits===best.plan.movedUnits&&plan.movedHitPoints>best.plan.movedHitPoints))best=candidate;
          break;
        }
      }
      if(best){
        const leaveBits=[];if(best.plan.leave.regular)leaveBits.push(`${best.plan.leave.regular} Regular`);if(best.plan.leave.elite)leaveBits.push(`${best.plan.leave.elite} Elite`);
        const moveBits=[];if(best.plan.movingUnits.regular)moveBits.push(`${best.plan.movingUnits.regular} Regular`);if(best.plan.movingUnits.elite)moveBits.push(`${best.plan.movingUnits.elite} Elite`);
        const reason=`Split the army before moving to ${best.nextRegion}: leave ${leaveBits.join(' + ')} in ${army.region} and move ${moveBits.join(' + ')} toward ${target}. This avoids the new threat that a full-force move would create.`;
        return {status:best.warnings.length?'needs-check':'split-required',reason,path:best.path,nextRegion:best.nextRegion,action:'split-move',target,targetOccupied,distance:route.distance,warnings:best.warnings,blockedRegions:[...blocked],threatAvoidance:'split',createdThreats:[],splitDecision:{status:'recommended',leave:best.plan.leave,movingUnits:best.plan.movingUnits,movedUnits:best.plan.movedUnits,note:'Minimal safe unit split; attached leaders/characters remain with the moving force.'}};
      }
    }

    const created=[...new Set(candidates.flatMap(c=>c.outcome.unsafe))];
    return {status:'threat-blocked',reason:`Do not make the evaluated shortest-route move: it would create ${created.length===1?'a new threat':'new threats'}${created.length?` at ${created.join(', ')}`:''}, and no safe Regular/Elite unit split was found that avoids it.`,path:candidates[0].path,nextRegion:candidates[0].nextRegion,action:'hold',target,targetOccupied,distance:route.distance,warnings:['A different leader/character assignment could change a split calculation; that assignment is not automated.'],blockedRegions:[...blocked],threatAvoidance:'blocked',createdThreats:created,splitDecision:{status:'manual-check'}};
  }


  // Extended Queller · Lords user rulings for selecting between Balrog/Gothmog Lesser Minion dice.
  // Published Lords forces an Eye if present; where a choice remains, Gothmog Eye beats Balrog Eye.
  // For non-Eyes: Use Balrog > Muster > Army > Character > Card Draw.
  function lordsLesserMinionChoice(dice=[]){
    const ds=(dice||[]).filter(d=>['lesser-balrog','lesser-gothmog'].includes(d?.kind));
    if(!ds.length)return {required:false,chosenId:null,reason:'No Lesser Minion dice are in the pool.'};
    if(ds.length===1)return {required:false,chosenId:ds[0].id,reason:'Only one Lesser Minion die is in the pool.'};
    const eyes=ds.filter(d=>String(d.symbol).startsWith('Eye'));
    if(eyes.length){
      const chosen=eyes.find(d=>d.kind==='lesser-gothmog')||eyes[0];
      return {required:true,forced:true,chosenId:chosen.id,reason:eyes.length>1?'Extended Queller: both Lesser Minion dice rolled Eye; choose Gothmog before Balrog.':'Lords rule: an Eye result must be chosen when any Lesser Minion die rolls Eye.'};
    }
    const rank=s=>s==='Use Balrog'?1:s==='Muster'?2:(s==='Army'||s==='Army + Remove')?3:(s==='Character'||s==='Character + Remove')?4:s==='Card Draw'?5:99;
    const ordered=ds.map((d,i)=>({d,i,r:rank(d.symbol)})).sort((a,b)=>a.r-b.r||a.i-b.i);
    const chosen=ordered[0].d;
    return {required:true,forced:true,chosenId:chosen.id,reason:`Extended Queller priority: Use Balrog > Muster > Army > Character > Card Draw. ${chosen.kind==='lesser-balrog'?'Balrog':'Gothmog'} ${chosen.symbol} is preferred.`};
  }


  // Extended Queller · Lords user ruling: always muster an eligible Lesser Minion
  // when a usable Muster result exists; if both are legal, Balrog takes priority.
  function lordsMusterPriority({balrogEligible=false,gothmogEligible=false,musterAvailable=false}={}){
    if(!musterAvailable)return {recommended:null,reason:(balrogEligible||gothmogEligible)?'Eligible Lesser Minion, but no usable Muster result is available.':'No Lesser Minion is currently eligible to muster.'};
    if(balrogEligible)return {recommended:'balrog',reason:'Extended Queller priority: muster Balrog before Gothmog whenever both are legal.'};
    if(gothmogEligible)return {recommended:'gothmog',reason:'Extended Queller priority: muster Gothmog whenever he is legal and Balrog is not.'};
    return {recommended:null,reason:'No Lesser Minion is currently eligible to muster.'};
  }

  function kingsCorruptionChoice(roll){const r=Number(roll);if(!Number.isInteger(r)||r<1||r>6)return {valid:false,useEye:false,roll:r};return {valid:true,useEye:r>=4,roll:r};}

  // Extended Queller · Kings user ruling. Die slots deliberately weight Theoden twice.
  // If a slot is ineligible, advance to the next die face and wrap 6 -> 1.
  function kingsSovereignTarget(roll,eligible=[]){
    const r=Number(roll), slots=['Theoden','Theoden','Denethor','Brand','Dain','Thranduil'];
    if(!Number.isInteger(r)||r<1||r>6)return {valid:false,roll:r,target:null,checked:[]};
    const allowed=new Set(eligible||[]),checked=[];
    for(let offset=0;offset<6;offset++){const face=((r-1+offset)%6)+1,name=slots[face-1];checked.push({face,name});if(allowed.has(name))return {valid:true,roll:r,target:name,selectedFace:face,checked};}
    return {valid:true,roll:r,target:null,selectedFace:null,checked};
  }


  function kingsDarkChieftainEligibility(name,{politicalStatus={},armies=[],status='not-in-play'}={}){
    if(status!=='not-in-play')return {eligible:false,reason:'already in play or eliminated',placements:[]};
    const defs={
      'The Black Serpent':{requires:['Gondor'],armyNation:'Southrons & Easterlings'},
      'The Shadow of Mirkwood':{requires:['Elves','Dwarves','North'],armyNation:'Sauron'},
      'Ugluk':{requires:['Rohan'],armyNation:'Isengard'}
    },def=defs[name];if(!def)return {eligible:false,reason:'unknown Dark Chieftain',placements:[]};
    const atWar=def.requires.some(n=>Number(politicalStatus?.[n]?.position)===3);
    const placements=armies.filter(a=>a.side==='shadow'&&(Array.isArray(a.nations)?a.nations:[a.nation]).includes(def.armyNation)).map(a=>a.region);
    if(!atWar)return {eligible:false,reason:'political prerequisite not met',placements};
    if(!placements.length)return {eligible:false,reason:'no qualifying Shadow army recorded',placements};
    return {eligible:true,reason:'legal deployment prerequisite met',placements};
  }


  // Queller v3.2 General Rule 22: use a die matching the named flowchart unless instructed otherwise.
  // Rule 24: when unable to play an Army or Muster die, use a Muster/Army die; if none, Messenger of the Dark Tower if possible.
  // There is deliberately no global Army > Character > Muster > Event ranking: die selection is situation/flowchart driven.
  function selectNextActionDie({availableDice=[],requestedFlowchart=null,threatResponse=null}={}){
    const pending=(availableDice||[]).find(d=>!d?.used&&!d?.discarded&&Number(d.armyMovesUsed)>0);
    const ds=(availableDice||[]).filter(d=>!d?.used&&!d?.discarded&&(!pending||d.id===pending.id));
    const norm=s=>String(s||'').toLowerCase().replace(/[^a-z]/g,'');
    const match=(flow)=>ds.find(d=>(!pending||flow==='Army')&&(norm(d.symbol)===norm(flow)||norm(d.kind)===norm(flow)||(flow==='Character'&&['charactermuster','mustercharacter','characterremove'].includes(norm(d.symbol)))||(flow==='Army'&&norm(d.symbol)==='armyremove')));
    if(pending&&requestedFlowchart!=='Army'&&!threatResponse)return {selectedDieId:null,reasonCode:'army-action-pending',reason:'Finish the current Army action before using another die.'};
    if(pending&&requestedFlowchart==='Army')return {selectedDieId:pending.id,selectedKind:pending.kind,selectedSymbol:pending.symbol,reasonCode:'army-action-pending',reason:'Finish the current Army action.'};
    if(threatResponse?.type){
      const threatOrder={
        'character-attack':['Character'],
        'army-attack':['Army'],
        'character-move':['Character'],
        'muster':['Muster','Army / Muster','Muster / Army'],
        'character3':['Character'],
        'army-move':['Army']
      }[threatResponse.type]||[];
      for(const wanted of threatOrder){const d=match(wanted);if(d)return{selectedDieId:d.id,selectedKind:d.kind,selectedSymbol:d.symbol,reasonCode:'threat-response',reason:`Queller threat-response flow requires a ${wanted} die at this decision point.`};}
    }
    if(requestedFlowchart){const d=match(requestedFlowchart);if(d)return{selectedDieId:d.id,selectedKind:d.kind,selectedSymbol:d.symbol,reasonCode:'flowchart-match',reason:`Queller General Rule 22: use the die matching the ${requestedFlowchart} flowchart.`};}
    if(requestedFlowchart==='Army'||requestedFlowchart==='Muster'){
      const d=ds.find(x=>['armymuster','musterarmy'].includes(norm(x.symbol))||(requestedFlowchart==='Muster'&&['charactermuster','mustercharacter'].includes(norm(x.symbol))));
      if(d)return{selectedDieId:d.id,selectedKind:d.kind,selectedSymbol:d.symbol,reasonCode:'muster-army-fallback',reason:'Queller General Rule 24: use a Muster/Army die when the required Army/Muster die is unavailable.'};
    }
    const messenger=ds.find(x=>norm(x.symbol).includes('messenger')||norm(x.kind).includes('messenger'));
    if(requestedFlowchart&&(requestedFlowchart==='Army'||requestedFlowchart==='Muster')&&messenger)return{selectedDieId:messenger.id,selectedKind:messenger.kind,selectedSymbol:messenger.symbol,reasonCode:'messenger-fallback',reason:'Queller General Rule 24: use Messenger of the Dark Tower when no Army/Muster option is available.'};
    const wild=ds.find(x=>norm(x.kind)==='faction'&&norm(x.symbol).includes('wildfaction'));
    if(requestedFlowchart&&requestedFlowchart!=='Faction'&&wild)return{selectedDieId:wild.id,selectedKind:wild.kind,selectedSymbol:wild.symbol,reasonCode:'faction-wild-fallback',reason:'Queller General Rule 25: use a Faction die Wild result when the required Shadow Action die is unavailable.'};
    return{selectedDieId:null,selectedKind:null,selectedSymbol:null,reasonCode:'no-deterministic-priority',reason:'Queller v3.2 does not define a universal fixed die order here. The next die must be determined by the applicable flowchart and current board conditions.'};
  }



  // Stage 5B - direct encodings of the Queller v3.2 die-usage flowchart entry order.
  // These functions deliberately accept already-evaluated board/card conditions. They do not
  // invent missing game state; callers must pass null/false when a condition is not known.
  function evaluateArmyFlow(c={}){
    const steps=[
      ['threat',c.threatAction],
      ['exposed',c.exposedAction],
      ['adjacent-target',c.adjacentTargetAction],
      ['fellowship-region',c.fellowshipMoveAction],
      ['empty-settlement',c.emptySettlementAction],
      ['merge',c.mergeAction],
      ['mobile-toward-target',c.mobileAction],
      ['any-army',c.anyArmyAction]
    ];
    for(const [code,a] of steps) if(a) return {...a,flowchart:'Army',reasonCode:code};
    return {flowchart:'Army',reasonCode:'phase5-return',status:'none',reason:'Army flowchart found no eligible Army action; return to Strategy Phase 5.'};
  }

  function evaluateCharacterFlow(c={}){
    const steps=[
      ['aggressive-adjacent-attack',c.aggressiveAttackAction],
      ['mobile-led-movement',c.ledMoveAction],
      ['witch-king-placement',c.witchKingAction],
      ['nazgul-fellowship',c.nazgulFellowshipAction],
      ['nazgul-mobile-army',c.nazgulMobileAction],
      ['mouth-of-sauron',c.mouthAction],
      ['event-with-character-die',c.eventFallback]
    ];
    for(const [code,a] of steps) if(a) return {...a,flowchart:'Character',reasonCode:code};
    return {flowchart:'Character',reasonCode:'event-fallback',status:'needs-data',reason:'Character flowchart reaches Event (use character die), but playable-card state is not recorded.'};
  }

  function evaluateMusterFlow(c={}){
    const steps=[
      ['threat-muster',c.threatMusterAction],
      ['recruit-minion',c.minionAction],
      ['faction-recruit',c.factionRecruitAction],
      ['play-muster-card',c.playableMusterCardAction],
      ['normal-muster',c.normalMusterAction]
    ];
    for(const [code,a] of steps) if(a) return {...a,flowchart:'Muster',reasonCode:code};
    return {flowchart:'Muster',reasonCode:'phase5-return',status:'none',reason:'Muster flowchart found no eligible Muster action; return to Strategy Phase 5.'};
  }

  function evaluateEventFlow(c={}){
    if(c.playablePreferredAction) return {...c.playablePreferredAction,flowchart:'Event',reasonCode:'play-preferred-card'};
    if(c.playableAnyAction) return {...c.playableAnyAction,flowchart:'Event',reasonCode:'play-event-card'};
    if(c.drawPreferredAction) return {...c.drawPreferredAction,flowchart:'Event',reasonCode:'draw-preferred-event'};
    if(c.fullHandDiscardAction) return {...c.fullHandDiscardAction,flowchart:'Event',reasonCode:'discard-full-hand'};
    const hand=Array.isArray(c.hand)?c.hand:[];
    const limit=Number.isFinite(Number(c.handLimit))?Number(c.handLimit):6;
    const eventCards=hand.filter(x=>x.type!=='faction');
    const factionCards=hand.filter(x=>x.type==='faction');
    const preferred=hand.filter(x=>x.preferred);
    const playablePreferred=preferred.filter(x=>x.playable);
    const playablePreferredEvent=playablePreferred.filter(x=>x.type!=='faction');
    const playablePreferredFaction=playablePreferred.filter(x=>x.type==='faction');
    const playableAny=hand.filter(x=>x.playable);
    const preferredSort=(a,b)=>{
      const ai=Number.isFinite(Number(a.initiative))?Number(a.initiative):99;
      const bi=Number.isFinite(Number(b.initiative))?Number(b.initiative):99;
      return ai-bi || String(a.name||'').localeCompare(String(b.name||''));
    };
    const discardSort=(a,b)=>{
      const np=(x)=>x.preferred?1:0;
      const fr=(x)=>x.fellowshipRevealed?1:0;
      const ht=(x)=>x.addsHuntTile?1:0;
      const ai=Number.isFinite(Number(a.initiative))?Number(a.initiative):99;
      const bi=Number.isFinite(Number(b.initiative))?Number(b.initiative):99;
      return np(a)-np(b) || fr(a)-fr(b) || ht(a)-ht(b) || bi-ai || String(a.name||'').localeCompare(String(b.name||''));
    };
    if(playablePreferred.length){
      const pool=playablePreferredEvent.length?playablePreferredEvent:playablePreferredFaction;
      const chosen=pool.slice().sort(preferredSort)[0];
      return {flowchart:'Event',reasonCode:'play-preferred-card',status:'recommended',action:'play-card',cardId:chosen.id,cardName:chosen.name,label:`Play ${chosen.name}`,reason:'Event flowchart: a playable preferred card is held; select by full-hand, preferred Event/Faction Event, then ascending initiative.'};
    }
    if(!hand.length&&!c.usingEventDie) return {flowchart:'Event',reasonCode:'needs-card-state',status:'needs-data',reason:'Event flowchart depends on the recorded Shadow hand and Event die context.'};
    if(c.usingEventDie){
      if(eventCards.length<4){
        return {flowchart:'Event',reasonCode:'draw-preferred-event',status:'recommended',action:'draw-preferred-event',label:'Draw a preferred Event card',reason:`Event flowchart: fewer than 4 Event cards are held (excluding Faction Event cards). Current count ${eventCards.length}.`};
      }
      if(c.usingWarriors&&factionCards.length<3){
        return {flowchart:'Event',reasonCode:'draw-faction-event',status:'recommended',action:'draw-faction-event',label:'Draw a Faction Event card',reason:`WoME Event flowchart: fewer than 3 Faction Event cards are held. Current count ${factionCards.length}.`};
      }
      if(hand.length<limit){
        return {flowchart:'Event',reasonCode:'draw-preferred-event',status:'recommended',action:'draw-preferred-event',label:'Draw a preferred Event card',reason:`Event flowchart: hand is below the full-hand limit (${hand.length}/${limit}).`};
      }
      if(hand.length>limit){
        const discardable=hand.slice().sort(discardSort)[0];
        return {flowchart:'Event',reasonCode:'discard-full-hand',status:'recommended',action:'discard-card',cardId:discardable.id,cardName:discardable.name,label:`Discard ${discardable.name}`,reason:'Event flowchart: hand is above the full-hand limit; discard by not-preferred, Fellowship-revealed, Hunt-tile, then descending initiative priority.'};
      }
    }
    return {flowchart:'Event',reasonCode:'no-event-action',status:'none',reason:'Event flowchart has no currently satisfied branch from the recorded Shadow hand.'};
  }


  // Warriors of Middle-earth - Queller v3.2 page 13 Faction flowchart.
  // The app supplies recorded faction/card state; this function applies only the
  // published Queller priorities and does not invent Warriors legality.
  function evaluateFactionFlow(c={}){
    const mode=c.mode||'auto';
    const cards=Array.isArray(c.factionCards)?c.factionCards:[];
    const effectRank={attack:1,move:2,muster:3,other:4};
    const playable=cards.filter(x=>x.playable);
    const playSorted=playable.slice().sort((a,b)=>{
      if(!!a.preferred!==!!b.preferred)return a.preferred?-1:1;
      const ar=effectRank[a.factionEffect||'other']||4,br=effectRank[b.factionEffect||'other']||4;
      return ar-br || (Number(a.initiative)||99)-(Number(b.initiative)||99) || String(a.name||'').localeCompare(String(b.name||''));
    });
    const corsairMove=!!c.blackSailsOnTable&&!!c.corsairsInPlay&&!!c.corsairsCanMoveToSiege;
    if(mode==='play-event'||mode==='auto'){
      if(playSorted.length){const x=playSorted[0];return {flowchart:'Faction',reasonCode:'play-faction-event',status:'recommended',action:'play-faction-card',cardId:x.id,cardName:x.name,label:`Play ${x.name}`,reason:'Faction flowchart: play a playable Faction Event card, prioritising preferred card, mobile-army attack, mobile-army move, then muster.'};}
      if(corsairMove)return {flowchart:'Faction',reasonCode:'move-corsairs',status:'recommended',action:'move-corsairs',label:'Move Corsairs to a siege',reason:'Faction flowchart: Black Sails is on the table, Corsairs are in play, and one or more Corsairs can move to a siege; choose siege first, then highest-value army.'};
      if(mode==='play-event'&&c.usingPlayFactionEvent)return {flowchart:'Faction',reasonCode:'phase5-return',status:'none',reason:'Faction flowchart: no playable Faction Event card and no Corsair siege move; return to Strategy Phase 5.'};
    }
    if(mode==='draw-event'||mode==='auto'){
      if(corsairMove)return {flowchart:'Faction',reasonCode:'move-corsairs',status:'recommended',action:'move-corsairs',label:'Move Corsairs to a siege',reason:'Faction flowchart: before drawing, move eligible Corsairs to a siege; priority is siege then highest-value army.'};
      if(c.usingPlayFactionEvent&&mode==='auto')return {flowchart:'Faction',reasonCode:'phase5-return',status:'none',reason:'Faction flowchart: this is a Play Faction Event result; return to Strategy Phase 5 when no play/move branch applies.'};
      if(c.usingDrawFactionEvent||mode==='draw-event'){
        if(Number(c.handCount||0)>Number(c.handLimit||6)){
          const inPlay=new Set((c.factions||[]).filter(f=>f.inPlay).map(f=>f.name));
          const discard=cards.slice().sort((a,b)=>{
            const ap=a.faction?1:0,bp=b.faction?1:0;if(ap!==bp)return ap-bp;
            const ai=a.faction&&inPlay.has(a.faction)?1:0,bi=b.faction&&inPlay.has(b.faction)?1:0;if(ai!==bi)return ai-bi;
            if(!!a.preferred!==!!b.preferred)return a.preferred?1:-1;
            if(!!a.fellowshipRevealed!==!!b.fellowshipRevealed)return a.fellowshipRevealed?1:-1;
            if(!!a.addsHuntTile!==!!b.addsHuntTile)return a.addsHuntTile?1:-1;
            return String(a.name||'').localeCompare(String(b.name||''));
          })[0];
          if(discard)return {flowchart:'Faction',reasonCode:'discard-faction-event',status:'recommended',action:'discard-faction-card',cardId:discard.id,cardName:discard.name,label:`Discard ${discard.name}`,reason:'Faction flowchart discard priority: no faction picture, faction not in play, not preferred, does not use “Fellowship revealed”, does not place a tile.'};
        }
        return {flowchart:'Faction',reasonCode:'draw-faction-event',status:'recommended',action:'draw-faction-card',label:'Draw a Faction Event card',reason:'Faction flowchart: use the Draw Faction Event result, then check the full-hand limit.'};
      }
    }
    if(mode==='recruit'||mode==='auto'){
      const fs=(c.factions||[]).slice().sort((a,b)=>Number(b.preferredCardCount||0)-Number(a.preferredCardCount||0)||Number(b.totalCardCount||0)-Number(a.totalCardCount||0)||String(a.name||'').localeCompare(String(b.name||'')));
      const eligible=fs.find(f=>f.eligible&&!f.inPlay);
      if(eligible)return {flowchart:'Faction',reasonCode:'bring-faction-into-play',status:'recommended',action:'bring-faction-into-play',faction:eligible.name,label:`Bring ${eligible.name} into play`,reason:'Recruit Faction flowchart: prioritise the faction with the most preferred Faction Event cards in hand/in play, then the most Faction Event cards in hand/in play.'};
      if(fs.some(f=>f.inPlay))return {flowchart:'Faction',reasonCode:'muster-faction-figures',status:'recommended',action:'muster-faction-figures',label:'Muster faction figures',reason:'Recruit Faction flowchart: no eligible faction can be brought into play, so muster faction figures.'};
    }
    if(mode==='move'&&c.moveFactionAction)return {...c.moveFactionAction,flowchart:'Faction',reasonCode:'move-faction'};
    return {flowchart:'Faction',reasonCode:'phase5-return',status:'none',reason:'Faction flowchart has no currently resolved action from the recorded Warriors state.'};
  }

  // Stage 5C - strategy-aware Phase 5 die selection. This mirrors the published
  // Military/Corruption Phase 5 flowcharts without inventing a universal die ranking.
  // Each candidate is supplied by the app from independently evaluated flowchart branches.
  function selectStrategyPhase5({strategy='Military',c={}}={}){
    const pick=(flow,reasonCode,reason)=>({flow,reasonCode,reason});
    const commonThreat=c.threatAction;
    const exposed=c.exposedAction;
    if(commonThreat)return pick(commonThreat.flowchart||'Army','threat', 'Phase 5: Shadow under threat takes precedence over exposed-target work.');
    if(exposed)return pick(exposed.flowchart||'Army','exposed', 'Phase 5: Free Peoples exposed condition is resolved before ordinary military/corruption actions.');

    if(strategy==='Military'){
      if(c.witchKingAction)return pick('Character','witch-king-placement','Military Strategy Phase 5: Witch-king is in play and not in a mobile army.');
      if(c.musterMinionAction)return pick('Muster','muster-minion','Military Strategy Phase 5: conditions to muster a minion are met.');
      if(c.characterFellowshipAction)return pick('Character','fellowship-character-card','Military Strategy Phase 5: holding a Fellowship-revealed character card while the Fellowship is on Mordor/revealed.');
      if(c.eventFellowshipAction)return pick('Event','fellowship-character-card-event','Military Strategy Phase 5: the Fellowship-revealed character-card condition is met, but the card is selected through the Event die.');
      if(c.mobileAdjacentTargetAction)return pick('Character','mobile-adjacent-target','Military Strategy Phase 5: mobile army is adjacent to a target or blocks the route; character die entry applies.');
      if(c.playableMusterStrategyAction)return pick('Muster','playable-muster-strategy-card','Military Strategy Phase 5: playable Muster strategy cards are available.');
      if(c.mobileAdjacentAfterEventAction)return pick('Character','mobile-adjacent-target-fallback','Military Strategy Phase 5: later mobile-army branch selects Character before Army.');
      if(c.army3Action)return pick('Army','army3','Military Strategy Phase 5: Army 3 entry point.');
      if(c.characterFallbackAction)return pick('Character','character-fallback','Military Strategy Phase 5: Character fallback entry point.');
      if(c.factionRecruitAction)return pick('Faction','faction-recruit','Military Strategy Phase 5: Warriors faction recruitment branch.');
      if(c.eventAction)return pick('Event','event-fallback','Military Strategy Phase 5: Event fallback.');
      if(c.factionPlayAction)return pick('Faction','play-faction-event','Military Strategy Phase 5: Warriors Play Faction Event branch.');
      if(c.musterAction)return pick('Muster','muster-fallback','Military Strategy Phase 5: final Muster fallback.');
      if(c.factionDrawAction)return pick('Faction','draw-faction-event','Military Strategy Phase 5: Warriors Draw Faction Event branch.');
    }else{
      if(c.characterFellowshipAction)return pick('Character','fellowship-character-card','Corruption Strategy Phase 5: character-card branch takes precedence when the Fellowship is relevant.');
      if(c.eventFellowshipAction)return pick('Event','fellowship-character-card-event','Corruption Strategy Phase 5: use Event die for the Fellowship-revealed character-card branch.');
      if(c.witchKingAction)return pick('Character','witch-king-placement','Corruption Strategy Phase 5: Witch-king is in play and not in a mobile army.');
      if(c.musterMinionAction)return pick('Muster','muster-minion','Corruption Strategy Phase 5: conditions to muster a minion are met.');
      if(c.mobileAdjacentTargetAction)return pick('Character','mobile-adjacent-target','Corruption Strategy Phase 5: mobile army adjacent to target and the corruption conditions are met.');
      if(c.playableCharacterAction)return pick('Event','playable-character-card','Corruption Strategy Phase 5: playable character cards remain.');
      if(c.mobileAdjacentNoSiegeAction)return pick('Character','mobile-adjacent-no-siege','Corruption Strategy Phase 5: mobile army adjacent to target not under siege.');
      if(c.factionRecruitAction)return pick('Faction','faction-recruit','Corruption Strategy Phase 5: Warriors faction recruitment branch.');
      if(c.eventAction)return pick('Event','event-fallback','Corruption Strategy Phase 5: Event fallback.');
      if(c.factionPlayAction)return pick('Faction','play-faction-event','Corruption Strategy Phase 5: Warriors Play Faction Event branch.');
      if(c.armyAction)return pick('Army','army-fallback','Corruption Strategy Phase 5: Army fallback.');
      if(c.characterFallbackAction)return pick('Character','character-fallback','Corruption Strategy Phase 5: Character fallback.');
      if(c.musterAction)return pick('Muster','muster-fallback','Corruption Strategy Phase 5: final Muster fallback.');
      if(c.factionDrawAction)return pick('Faction','draw-faction-event','Corruption Strategy Phase 5: Warriors Draw Faction Event branch.');
    }
    return {flow:null,reasonCode:'no-branch',reason:`No Phase 5 ${strategy} branch can currently be proven from the recorded game state.`};
  }


  // Pure validation used by the Free Peoples action modal so failed submissions
  // can never mutate the live turn state.
  // Compare only dice that can still be spent on actions, not rolled Eyes,
  // Hunt allocation, discarded Ruler/Lesser Minion results or action tokens.
  function countUnusedActionDice(dice=[]){
    return (Array.isArray(dice)?dice:[]).filter(d=>{
      if(!d||d.used||d.discarded||d.specialNotChosen)return false;
      const kind=String(d.kind||'').trim().toLowerCase(),symbol=String(d.symbol||'').trim().toLowerCase();
      return !!symbol&&!symbol.startsWith('eye')&&!['eye','hunt','token','action-token'].includes(kind);
    }).length;
  }
  function validateFreePeoplesAction({remainingDice=0,shadowRemainingDice,kind='action',spent=0}={}){
    const remaining=Math.max(0,num(remainingDice));
    if(kind==='pass'){
      const shadow=shadowRemainingDice==null?NaN:Number(shadowRemainingDice);
      if(!Number.isInteger(shadow)||shadow<0)return {valid:false,spent:0,reason:'pass-count-unavailable'};
      if(remaining<=0)return {valid:false,spent:0,reason:'no-fp-dice'};
      if(remaining>=shadow)return {valid:false,spent:0,reason:'pass-not-allowed'};
    }
    const cost=kind==='action'?Number(spent):0;
    if(!Number.isInteger(cost)||cost<0)return {valid:false,spent:0,reason:'invalid-spent'};
    if(cost>remaining)return {valid:false,spent:cost,reason:'exceeds-remaining'};
    return {valid:true,spent:cost,remainingAfter:remaining-cost};
  }

  function validateArmyArrival({army,occupants=[],movingUnits,fromSiege,toSiege,movedIds=[],priorMoves=0}){
    const fail=reason=>({ok:false,reason});
    if(priorMoves&&!movedIds.length)return fail('Previous movement identity is unavailable; end this Army action.');
    if(movedIds.includes(army.id)||occupants.some(a=>movedIds.includes(a.id)))return fail('An army involved in the first movement cannot move or merge again using this die.');
    if(occupants.some(a=>a.side!==army.side&&num(a.units?.regular)+num(a.units?.elite)>0))return fail('Enemy army present: resolve an attack instead.');
    if([fromSiege,toSiege].some(s=>s&&s!=='none'))return fail('Siege movement requires manual resolution; no die spent.');
    if(occupants.length>1)return fail('Multiple friendly army records: reconcile the region before moving.');
    const count=u=>num(u?.regular)+num(u?.elite);
    if(count(movingUnits)<1)return fail('At least one Army unit must move.');
    if(count(movingUnits)+occupants.reduce((n,a)=>n+count(a.units),0)>10)return fail('Combined army exceeds 10 Army units. Resolve the excess manually before confirming movement.');
    return {ok:true};
  }

  // Replay a complete FP movement action against a private snapshot. Only the
  // returned state is eligible to commit; the physical board remains authoritative
  // for national borders, card effects and other unmodelled legal restrictions.
  function previewFreePeoplesMoves({armies=[],characters={},regionStatus={},adjacency={},plans=[],mode='army'}={}){
    const fail=reason=>({ok:false,reason}),clone=x=>JSON.parse(JSON.stringify(x));
    const work=clone(armies),chars=clone(characters),movedIds=[],results=[];
    const keys=['regular','elite','leadership','nazgul','captainsOfWest','faction','combatBonus'];
    const count=u=>Number(u?.regular||0)+Number(u?.elite||0);
    const nations=a=>[...new Set([...(a.nations||[]),a.nation].filter(Boolean))];
    if(!['army','character'].includes(mode)||!Array.isArray(plans)||plans.length>(mode==='character'?1:2))return fail('Too many movements for this action die.');
    for(const plan of plans){
      const a=work.find(x=>x.id===plan.armyId&&x.side==='free-peoples');
      if(!a)return fail('The selected Free Peoples army is no longer available.');
      if(plan.from!==a.region||!(adjacency[a.region]||[]).includes(plan.to))return fail('Select a directly connected destination.');
      const dest=regionStatus[plan.to]||{};
      if(dest.owner==='shadow'&&(dest.stronghold==='yes'||['city','town','stronghold'].includes(dest.settlementType)))return fail('Enemy settlement: resolve control and any battle on the physical board first.');
      const orig=Object.fromEntries(keys.map(k=>[k,Number(a.units?.[k]||0)]));
      if(Object.values(orig).some(v=>!Number.isInteger(v)||v<0))return fail('Reconcile the army’s figure counts first.');
      const attached=[...new Set(a.attachedCharacters||[])];
      const moving=plan.units==null?orig:Object.fromEntries(keys.map(k=>[k,Number(plan.units[k]||0)]));
      if(keys.some(k=>!Number.isInteger(moving[k])||moving[k]<0||moving[k]>orig[k]))return fail('Moving figures cannot exceed the source army.');
      const movingChars=plan.units==null?attached:[...new Set(plan.characters||[])];
      if(movingChars.some(n=>!attached.includes(n)))return fail('Only attached characters may move with this army.');
      const split=count(moving)!==count(orig);
      if(!split&&(keys.some(k=>moving[k]!==orig[k])||movingChars.length!==attached.length))return fail('Use a proper army split or move all figures together.');
      if(split&&nations(a).length>1)return fail('Mixed-nationality split: reconcile national composition manually first.');
      if(mode==='character'&&!(moving.leadership>0||moving.captainsOfWest>0||movingChars.length>0))return fail('A Character die requires a leader or companion with the moving army.');
      const occupants=work.filter(x=>x.id!==a.id&&x.region===plan.to&&(x.side===a.side||count(x.units)>0));
      const check=validateArmyArrival({army:a,occupants,movingUnits:moving,fromSiege:regionStatus[a.region]?.siege,toSiege:dest.siege,movedIds,priorMoves:results.length});
      if(!check.ok)return fail(check.reason);
      const to=plan.to,from=a.region,merge=occupants[0]||null;
      let movingRecord;
      if(split){
        if(typeof plan.newId!=='string'||!plan.newId||work.some(x=>x.id===plan.newId))return fail('Invalid split identity.');
        movingRecord={...a,id:plan.newId,region:to,units:{...moving},attachedCharacters:movingChars,setup:false};
        a.units=Object.fromEntries(keys.map(k=>[k,orig[k]-moving[k]]));
        a.attachedCharacters=attached.filter(n=>!movingChars.includes(n));
        work.push(movingRecord);
      }else{
        movingRecord=a; a.region=to; a.setup=false; a.units={...moving}; a.attachedCharacters=movingChars;
      }
      let result=movingRecord;
      if(merge){
        merge.units=Object.fromEntries(keys.map(k=>[k,Number(merge.units?.[k]||0)+moving[k]]));
        merge.nations=[...new Set([...nations(merge),...nations(movingRecord)])];
        merge.nation=merge.nations.length===1?merge.nations[0]:'';
        merge.attachedCharacters=[...new Set([...(merge.attachedCharacters||[]),...movingChars])];
        merge.setup=false;
        work.splice(work.indexOf(movingRecord),1);result=merge;
      }
      for(const n of result.attachedCharacters||[])chars[n]={...(chars[n]||{}),location:to,attachedTo:result.id,status:'in-play'};
      if(split)for(const n of a.attachedCharacters||[])chars[n]={...(chars[n]||{}),location:from,attachedTo:a.id,status:'in-play'};
      movedIds.push(...new Set([a.id,movingRecord.id,result.id]));
      results.push({armyId:plan.armyId,from,to,split,merged:!!merge,resultId:result.id,movingUnits:{...moving},characters:movingChars});
    }
    return {ok:true,armies:work,characters:chars,movedIds,results};
  }

  window.QuellerEngine={previewFreePeoplesMoves,validateArmyArrival,calculateArmyValue,dataQuality,shortestPath,isStackingLimitReached,classifyArmy,selectTarget,evaluateMovement,kingsCorruptionChoice,kingsSovereignTarget,kingsDarkChieftainEligibility,lordsLesserMinionChoice,lordsMusterPriority,selectNextActionDie,evaluateArmyFlow,evaluateCharacterFlow,evaluateMusterFlow,evaluateEventFlow,evaluateFactionFlow,selectStrategyPhase5,validateFreePeoplesAction,countUnusedActionDice};
})();
