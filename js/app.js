
(()=>{'use strict';
const APP_VERSION='1.48';
const KEY='queller-bot-static-v1';
const expansions=[['warriors','Warriors of Middle-earth'],['kings','Kings of Middle-earth'],['lords','Lords of Middle-earth']];
const STATE_OWNERSHIP={PLAYER:'Player-entered',ACTION:'Confirmed action',DERIVED:'Derived automatically',SYSTEM:'System-managed'};
const unitDefs=[['regular','Regular'],['elite','Elite'],['leadership','Leadership'],['nazgul','Nazgûl'],['captainsOfWest','Captains of the West'],['combatBonus','Extra combat strength'],['faction','Faction figures']];
const nations=['Dwarves','Elves','North','Gondor','Rohan','Isengard','Sauron','Southrons & Easterlings'];
const politicalSetup={
 'Dwarves':{position:0,status:'passive'},'North':{position:0,status:'passive'},'Elves':{position:0,status:'active'},'Rohan':{position:0,status:'passive'},
 'Gondor':{position:1,status:'passive'},'Southrons & Easterlings':{position:1,status:'active'},'Isengard':{position:2,status:'active'},'Sauron':{position:2,status:'active'}
};
const politicalPositionNames=['Top box','Second box','Third box','At War'];
function freshPoliticalStatus(){return Object.fromEntries(nations.map(n=>[n,{...politicalSetup[n]}]));}
function migratePoliticalStatus(x){const old=x.politicalStatus||{};const out=freshPoliticalStatus();for(const n of nations){const v=old[n];if(v&&v.status&&v.status!=='not-recorded'){out[n]={...out[n],...v};}}
 const oldSouth=old['Southrons'],oldEast=old['Easterlings'];if(!old['Southrons & Easterlings']){const v=oldSouth?.status&&oldSouth.status!=='not-recorded'?oldSouth:oldEast?.status&&oldEast.status!=='not-recorded'?oldEast:null;if(v)out['Southrons & Easterlings']={...out['Southrons & Easterlings'],...v};}
 return out;}


const kingsSovereignDefs={
 'Brand':{nation:'North',location:'Dale'},
 'Dain':{nation:'Dwarves',location:'Erebor'},
 'Denethor':{nation:'Gondor',location:'Minas Tirith'},
 'Theoden':{nation:'Rohan',location:'Edoras'},
 'Thranduil':{nation:'Elves',location:'Woodland Realm'}
};
const kingsChieftainDefs={
 'The Black Serpent':{nation:'Southrons & Easterlings',requires:['Gondor'],armyNation:'Southrons & Easterlings',label:'Black Serpent'},
 'The Shadow of Mirkwood':{nation:'Sauron',requires:['Elves','Dwarves','North'],armyNation:'Sauron',label:'Shadow of Mirkwood'},
 'Ugluk':{nation:'Isengard',requires:['Rohan'],armyNation:'Isengard',label:'Uglúk'}
};
function freshKingsState(){return {
 sovereigns:Object.fromEntries(Object.entries(kingsSovereignDefs).map(([name,d])=>[name,{status:'unawakened',location:d.location,nation:d.nation,corruptionLevel:0,corruptionTiles:0,lastAttemptTurn:0}])),
 darkChieftains:Object.fromEntries(Object.entries(kingsChieftainDefs).map(([name,d])=>[name,{status:'not-in-play',location:'',nation:d.nation,enteredTurn:null}])),
 rulerDice:{shadowInPool:false,freePeoplesInPool:false},
 corruptionDecision:null,corruptionFocus:null
};}
function migrateKingsState(x){
 const fresh=freshKingsState(),old=x.kings||{};
 for(const [name,v] of Object.entries(old.sovereigns||{}))if(fresh.sovereigns[name])fresh.sovereigns[name]={...fresh.sovereigns[name],...v};
 for(const [name,v] of Object.entries(old.darkChieftains||{}))if(fresh.darkChieftains[name])fresh.darkChieftains[name]={...fresh.darkChieftains[name],...v};
 fresh.rulerDice={...fresh.rulerDice,...(old.rulerDice||{})};fresh.corruptionDecision=old.corruptionDecision||null;fresh.corruptionFocus=Object.prototype.hasOwnProperty.call(old,'corruptionFocus')?old.corruptionFocus:([...x.exceptionHistory||[]].reverse().find(e=>e.type==='corruption'&&fresh.sovereigns[e.target]?.status==='unawakened')?.target||Object.entries(fresh.sovereigns).filter(([n,v])=>v.status==='unawakened'&&(v.corruptionLevel>0||v.corruptionTiles>0)).sort((a,b)=>Number(b[1].lastAttemptTurn)-Number(a[1].lastAttemptTurn))[0]?.[0]||null);return fresh;
}

const characterDefs=['Saruman','Witch-king','Mouth of Sauron','Nazgûl','Gandalf the Grey','Gandalf the White','Strider','Aragorn','Boromir','Legolas','Gimli','Merry','Pippin'];
// Base-game character statistics transcribed from the supplied War of the Ring game tables.
// Leadership is used by Queller's army-value formula. Combat bonus is only recorded
// where the table explicitly says the character adds to an army's combat strength.
const characterStats={
 'Balrog':{leadership:3,combatBonus:2},'Gothmog':{leadership:1,combatBonus:0},
 'The Black Serpent':{leadership:2,combatBonus:0},'The Shadow of Mirkwood':{leadership:1,combatBonus:0},'Ugluk':{leadership:1,combatBonus:0},'Saruman':{leadership:1,combatBonus:0},'Witch-king':{leadership:2,combatBonus:0},
 'Mouth of Sauron':{leadership:2,combatBonus:0},'Nazgûl':{leadership:1,combatBonus:0},
 'Gandalf the Grey':{leadership:1,combatBonus:1},'Gandalf the White':{leadership:1,combatBonus:0},
 'Strider':{leadership:1,combatBonus:1},'Aragorn':{leadership:2,combatBonus:1},'Boromir':{leadership:1,combatBonus:1},
 'Legolas':{leadership:1,combatBonus:0},'Gimli':{leadership:1,combatBonus:0},
 'Merry':{leadership:1,combatBonus:0},'Pippin':{leadership:1,combatBonus:0}
};
const fpTriggerNames=['Gandalf the White','Aragorn'],shadowMinionNames=['Saruman','Witch-king','Mouth of Sauron'],shadowDieKey={'Saruman':'saruman','Witch-king':'witchKing','Mouth of Sauron':'mouth'};
const fpCharacterNames=characterDefs.filter(n=>!shadowMinionNames.includes(n)&&n!=='Nazgûl');
function migrateCharacterTracking(x){
 const linked=x.activeBattle?.combatVersion===1&&x.activeBattle.board;
 const pending=new Set(linked?[...linked.attackerIds,...linked.defenderIds]:[]);
 x.characters=x.characters||{};x.huntContext=x.huntContext||{};x.characterFacts=x.characterFacts||{};
 const deferred=[],owner={};
 for(const name of fpCharacterNames){const candidates=(x.armies||[]).filter(a=>a.side==='free-peoples'&&(a.attachedCharacters||[]).includes(name));owner[name]=candidates.find(a=>a.id===x.characters[name]?.attachedTo)?.id||candidates[0]?.id;}
 for(const a of x.armies||[]){
  if(a.side!=='free-peoples')continue;
  const attached=[...new Set((a.attachedCharacters||[]).filter(n=>fpCharacterNames.includes(n)&&owner[n]===a.id))];
  if(pending.has(a.id)&&attached.length){deferred.push(a.id);continue;}
  a.units=a.units||{};
  for(const name of attached){
   const v=characterStats[name];if(!v)continue;
   // Preserve the exact old score: numeric Captain counter remains separate.
   a.units.leadership=(Number(a.units.leadership)||0)+v.leadership;
   a.units.combatBonus=(Number(a.units.combatBonus)||0)+v.combatBonus;
   const c=x.characters[name]||(x.characters[name]={});
   if(!['removed','captured'].includes(c.status))c.status='in-play';
  }
  a.attachedCharacters=(a.attachedCharacters||[]).filter(n=>!fpCharacterNames.includes(n));
  delete a.valueData;
 }
 for(const name of fpCharacterNames){
  if((x.armies||[]).some(a=>pending.has(a.id)&&(a.attachedCharacters||[]).includes(name)))continue;
  const c=x.characters[name];if(c){delete c.location;delete c.attachedTo;}
 }
 for(const name of shadowMinionNames){
  const k=shadowDieKey[name];if(x.extraDice?.[k]&&(!x.characters[name]||x.characters[name].status==='not-recorded'))x.characters[name]={...(x.characters[name]||{}),status:'in-play'};
 }
 for(const v of Object.values(x.kings?.sovereigns||{}))if(v.status==='awakened')v.location=null;
 if(x.characterTrackingVersion!==2){x.characterFacts={};const n=x.huntContext.companions;if(n==null&&x.turn===1)x.huntContext.companions=7;}
 x.characterTrackingVersion=2;x.deferredCharacterMigration=deferred;
 return x;
}
function fpBaseDice(s=state){return 4+fpTriggerNames.filter(n=>s.characters?.[n]?.status==='in-play').length;}
function setCharacterTrigger(name,enabled){
 const c=state.characters[name]||(state.characters[name]={});
 c.status=enabled?'in-play':'removed';
 if(fpTriggerNames.includes(name)){delete c.location;delete c.attachedTo;state.characterFacts={};}
 if(shadowDieKey[name]){
  state.extraDice[shadowDieKey[name]]=enabled;
  if(!enabled){for(const a of state.armies)a.attachedCharacters=(a.attachedCharacters||[]).filter(n=>n!==name);delete c.attachedTo;delete c.location;}
  else if(name==='Saruman'){const a=state.armies.find(a=>a.side==='shadow'&&a.region==='Orthanc');if(a){a.attachedCharacters=[...new Set([...(a.attachedCharacters||[]),name])];relocateCharacter(name,a);}else c.location='Orthanc';}
 }
}
function huntAllocationMaximum(c=state.huntContext){return c?.companions==null?null:Math.min(standardShadowDice(),Math.max(1,Math.floor(Number(c.companions)||0)));}
function huntAllocationMinimum(c=state.huntContext){return c?.movedLastTurn?1:0;}
function readHuntConditions(){
 const by=id=>document.getElementById(id),n=by('hunt-companions')?.value;
 const prev=state.huntContext||{};
 const count=n==null?prev.companions:n===''?null:Number(n);
 if(count==null||!Number.isInteger(count)||count<0||count>(state.expansions.includes('lords')?8:7)){alert('Enter the remaining Companions, including Sméagol or Gollum when present, excluding the Ring-bearers.');return false;}
 state.huntContext={...prev,companions:count,movedLastTurn:by('hunt-moved-last')?.checked??!!prev.movedLastTurn,onMordor:by('hunt-mordor')?.checked??!!prev.onMordor,atStart:by('hunt-start')?.checked??!!prev.atStart,mobileWinning:by('hunt-mobile')?.checked??!!prev.mobileWinning,shortestViaStronghold:by('hunt-route')?.checked??!!prev.shortestViaStronghold,progress:Math.max(0,Number(by('hunt-progress')?.value??prev.progress)||0)};
 return true;
}
const quellerTargets=[
 ['Rivendell','10','Mount Gundabad; North Dunland; Dol Guldur'],
 ['Lorien','13','Moria; North Dunland; Dol Guldur'],
 ['Woodland Realm','9','Mount Gundabad; North Rhûn'],
 ['Erebor','13','Easterlings; Orthanc'],
 ['Helm’s Deep','3','Orthanc; South Dunland'],
 ['Grey Havens','9','Mordor'],
 ['Minas Tirith','15','Southrons'],
 ['Dol Amroth','9','']
];
const initialMobile=[
 ['Barad-dûr','Gorgoroth','Minas Tirith'],
 ['Núrn','Gorgoroth','Minas Tirith'],
 ['Gorgoroth','Minas Morgul','Minas Tirith'],
 ['Gorgoroth','Morannon','Minas Tirith'],
 ['Far Harad','Near Harad','Minas Tirith (not Pelargir; Gondor is not active)'],
 ['Umbar','Near Harad','Minas Tirith (leave 1 unit behind in Umbar)']
];
const mapRegions=[{"name":"The Shire","x":101.409,"y":95.169},{"name":"Old Forest","x":125.985,"y":115.046},{"name":"Buckland","x":127.709,"y":84.495},{"name":"Bree","x":148.696,"y":72.4},{"name":"North Downs","x":133.284,"y":51.226},{"name":"Evendim","x":88.531,"y":49.229},{"name":"Arnor","x":111.729,"y":28.662},{"name":"Angmar","x":138.203,"y":11.726},{"name":"Mount Gram","x":177.595,"y":16.379},{"name":"Mount Gundabad","x":209.695,"y":19.763},{"name":"Ettenmoors","x":170.628,"y":44.138},{"name":"Weather Hills","x":173.742,"y":69.568},{"name":"Trollshaws","x":197.953,"y":75.441},{"name":"Rivendell","x":224.883,"y":59.684},{"name":"Fords of Bruinen","x":209.599,"y":104.674},{"name":"High Pass","x":228.741,"y":89.128},{"name":"Goblin's Gate","x":249.936,"y":77.856},{"name":"Moria","x":234.333,"y":125.258},{"name":"Hollin","x":198.609,"y":134.434},{"name":"Cardolan","x":148.696,"y":135.933},{"name":"South Ered Luin","x":94.487,"y":131.831},{"name":"Tower Hills","x":77.265,"y":105.844},{"name":"Grey Havens","x":49.26,"y":105.844},{"name":"Ered Luin","x":57.449,"y":72.4},{"name":"North Ered Luin","x":61.813,"y":42.674},{"name":"Forlindon","x":12.222,"y":75.565},{"name":"Harlindon","x":18.55,"y":131.4},{"name":"Minhiriath","x":102.616,"y":176.2},{"name":"Tharbad","x":157.209,"y":185.375},{"name":"North Dunland","x":196.667,"y":166.205},{"name":"South Dunland","x":194.992,"y":194.867},{"name":"Enedwaith","x":136.736,"y":225.763},{"name":"Gap of Rohan","x":173.402,"y":226.88},{"name":"Orthanc","x":205.087,"y":218.633},{"name":"Fangorn","x":241.521,"y":197.101},{"name":"Parth Celebrant","x":266.648,"y":178.302},{"name":"Lorien","x":245.75,"y":152.153},{"name":"Dimrill Dale","x":266.736,"y":130.805},{"name":"Gladden Fields","x":262.11,"y":105.661},{"name":"Old Ford","x":272.603,"y":84.312},{"name":"Eagles' Eyrie","x":250.455,"y":46.158},{"name":"Druwaith Iaur","x":142.506,"y":261.684},{"name":"Andrast","x":123.522,"y":307.283},{"name":"Anfalas","x":185.686,"y":303.189},{"name":"Erech","x":227.562,"y":289.974},{"name":"Helm's Deep","x":221.45,"y":263.281},{"name":"Ford of Isen","x":226.073,"y":237.675},{"name":"Westemnet","x":256.783,"y":235.627},{"name":"Edoras","x":260.175,"y":263.63},{"name":"Lamedon","x":268.136,"y":300.025},{"name":"Dol Amroth","x":240.405,"y":325.709},{"name":"Umbar","x":287.028,"y":408.532},{"name":"West Harondor","x":314.108,"y":368.889},{"name":"Pelargir","x":287.679,"y":339.668},{"name":"Near Harad","x":342.026,"y":408.532},{"name":"Far Harad","x":412.967,"y":388.281},{"name":"Khand","x":412.937,"y":359.025},{"name":"East Harondor","x":353.379,"y":359.211},{"name":"South Ithilien","x":358.032,"y":320.126},{"name":"Osgiliath","x":341.095,"y":294.441},{"name":"Minas Tirith","x":309.663,"y":289.529},{"name":"Lossarnach","x":294.133,"y":311.378},{"name":"Drúadan Forest","x":307.408,"y":260.009},{"name":"Folde","x":281.839,"y":250.161},{"name":"Eastemnet","x":281.351,"y":213.293},{"name":"Western Emyn Muil","x":320.25,"y":221.11},{"name":"Western Brown Lands","x":313.736,"y":188.539},{"name":"South Anduin Vale","x":285.818,"y":151.315},{"name":"North Anduin Vale","x":292.332,"y":122.342},{"name":"Rhosgobel","x":292.332,"y":97.713},{"name":"Carrock","x":283.886,"y":60.591},{"name":"Northern Mirkwood","x":303.871,"y":38.341},{"name":"Western Mirkwood","x":309.702,"y":65.587},{"name":"WitheredHeath","x":334.209,"y":38.341},{"name":"Erebor","x":370.316,"y":43.738},{"name":"Iron Hills","x":403.073,"y":40.574},{"name":"Dale","x":365.663,"y":82.079},{"name":"Woodland Realm","x":333.464,"y":72.587},{"name":"Old Forest Road","x":319.899,"y":94.176},{"name":"Narrows of the Forest","x":314.621,"y":117.119},{"name":"Eastern Mirkwood","x":338.862,"y":118.744},{"name":"Northern Rhovanion","x":364.546,"y":116.697},{"name":"Vale of the Carnen","x":398.234,"y":92.874},{"name":"Vale of the Celduin","x":392.464,"y":118.186},{"name":"North Rhûn","x":435.272,"y":113.161},{"name":"East Rhûn","x":474.729,"y":104.413},{"name":"Northern Dorwinion","x":409.401,"y":143.126},{"name":"Southern Rhovanion","x":374.411,"y":149.64},{"name":"Southern Mirkwood","x":334.953,"y":147.779},{"name":"Dol Guldur","x":309.269,"y":156.899},{"name":"Eastern Brown Lands","x":347.051,"y":182.955},{"name":"Noman-Lands","x":384.089,"y":187.608},{"name":"Southern Dorwinion","x":410.518,"y":181.653},{"name":"South Rhûn","x":460.212,"y":201.754},{"name":"Ash Mountains","x":424.663,"y":219.435},{"name":"Dagorlad","x":393.209,"y":220.366},{"name":"Eastern Emyn Muil","x":360.452,"y":209.198},{"name":"Dead Marshes","x":333.837,"y":243.258},{"name":"North Ithilien","x":358.777,"y":263.545},{"name":"Morannon","x":394.139,"y":260.009},{"name":"Barad-dûr","x":437.691,"y":256.659},{"name":"Gorgoroth","x":419.148,"y":293.883},{"name":"Minas Morgul","x":386.508,"y":293.138},{"name":"Nurn","x":416.68,"y":328.126},{"name":"Old Forest (east node)","x":175.542,"y":110.482}];

// Region connections extracted from the supplied WotRMapAid.svg Edges layer.
// 231 unique undirected links are represented. Each of the 233 black line paths
// in the SVG Edges layer was mapped to its two nearest region nodes; one link is duplicated.
const mapAdjacency={"The Shire":["Buckland","Evendim","Old Forest","South Ered Luin","Tower Hills"],"Old Forest":["Buckland","Cardolan","South Ered Luin","The Shire"],"Buckland":["Bree","Cardolan","Evendim","North Downs","Old Forest","Old Forest (east node)","The Shire"],"Bree":["Buckland","North Downs","Old Forest (east node)","Weather Hills"],"North Downs":["Arnor","Bree","Buckland","Ettenmoors","Evendim","Weather Hills"],"Evendim":["Arnor","Buckland","Ered Luin","North Downs","North Ered Luin","The Shire","Tower Hills"],"Arnor":["Angmar","Ettenmoors","Evendim","North Downs"],"Angmar":["Arnor","Ettenmoors","Mount Gram"],"Mount Gram":["Angmar","Ettenmoors","Mount Gundabad"],"Mount Gundabad":["Eagles' Eyrie","Mount Gram"],"Ettenmoors":["Angmar","Arnor","Mount Gram","North Downs","Trollshaws","Weather Hills"],"Weather Hills":["Bree","Ettenmoors","North Downs","Old Forest (east node)","Trollshaws"],"Trollshaws":["Ettenmoors","Fords of Bruinen","Hollin","Old Forest (east node)","Rivendell","Weather Hills"],"Rivendell":["Fords of Bruinen","Trollshaws"],"Fords of Bruinen":["High Pass","Hollin","Rivendell","Trollshaws"],"High Pass":["Fords of Bruinen","Goblin's Gate"],"Goblin's Gate":["High Pass","Old Ford"],"Moria":["Dimrill Dale","Hollin","North Dunland"],"Hollin":["Fords of Bruinen","Moria","North Dunland","Old Forest (east node)","Trollshaws"],"Cardolan":["Buckland","Minhiriath","North Dunland","Old Forest","Old Forest (east node)","South Ered Luin","Tharbad"],"South Ered Luin":["Cardolan","Harlindon","Minhiriath","Old Forest","The Shire","Tower Hills"],"Tower Hills":["Ered Luin","Evendim","Grey Havens","South Ered Luin","The Shire"],"Grey Havens":["Ered Luin","Forlindon","Harlindon","Tower Hills"],"Ered Luin":["Evendim","Grey Havens","North Ered Luin","Tower Hills"],"North Ered Luin":["Ered Luin","Evendim"],"Forlindon":["Grey Havens"],"Harlindon":["Grey Havens","South Ered Luin"],"Minhiriath":["Cardolan","Enedwaith","South Ered Luin","Tharbad"],"Tharbad":["Cardolan","Enedwaith","Minhiriath","North Dunland","South Dunland"],"North Dunland":["Cardolan","Hollin","Moria","Old Forest (east node)","South Dunland","Tharbad"],"South Dunland":["Enedwaith","Gap of Rohan","North Dunland","Tharbad"],"Enedwaith":["Druwaith Iaur","Gap of Rohan","Minhiriath","South Dunland","Tharbad"],"Gap of Rohan":["Druwaith Iaur","Enedwaith","Ford of Isen","Orthanc","South Dunland"],"Orthanc":["Ford of Isen","Gap of Rohan"],"Fangorn":["Eastemnet","Ford of Isen","Parth Celebrant","Westemnet"],"Parth Celebrant":["Dimrill Dale","Eastemnet","Fangorn","Lorien","South Anduin Vale","Western Brown Lands"],"Lorien":["Dimrill Dale","Parth Celebrant"],"Dimrill Dale":["Gladden Fields","Lorien","Moria","North Anduin Vale","Parth Celebrant","South Anduin Vale"],"Gladden Fields":["Dimrill Dale","North Anduin Vale","Old Ford","Rhosgobel"],"Old Ford":["Carrock","Eagles' Eyrie","Gladden Fields","Goblin's Gate","Rhosgobel"],"Eagles' Eyrie":["Carrock","Mount Gundabad","Old Ford"],"Druwaith Iaur":["Andrast","Enedwaith","Ford of Isen","Gap of Rohan"],"Andrast":["Anfalas","Druwaith Iaur"],"Anfalas":["Andrast","Dol Amroth","Erech"],"Erech":["Anfalas","Dol Amroth","Lamedon"],"Helm's Deep":["Ford of Isen","Westemnet"],"Ford of Isen":["Druwaith Iaur","Fangorn","Gap of Rohan","Helm's Deep","Orthanc","Westemnet"],"Westemnet":["Eastemnet","Edoras","Fangorn","Folde","Ford of Isen","Helm's Deep"],"Edoras":["Folde","Westemnet"],"Lamedon":["Dol Amroth","Erech","Pelargir"],"Dol Amroth":["Anfalas","Erech","Lamedon"],"Umbar":["Near Harad","West Harondor"],"West Harondor":["East Harondor","Near Harad","Osgiliath","Pelargir","South Ithilien","Umbar"],"Pelargir":["Lamedon","Lossarnach","Osgiliath","West Harondor"],"Near Harad":["East Harondor","Far Harad","Khand","Umbar","West Harondor"],"Far Harad":["Khand","Near Harad"],"Khand":["Far Harad","Near Harad"],"East Harondor":["Near Harad","South Ithilien","West Harondor"],"South Ithilien":["East Harondor","Minas Morgul","North Ithilien","Osgiliath","West Harondor"],"Osgiliath":["Dead Marshes","Drúadan Forest","Lossarnach","Minas Tirith","North Ithilien","Pelargir","South Ithilien","West Harondor"],"Minas Tirith":["Drúadan Forest","Lossarnach","Osgiliath"],"Lossarnach":["Minas Tirith","Osgiliath","Pelargir"],"Drúadan Forest":["Dead Marshes","Eastemnet","Folde","Minas Tirith","Osgiliath","Western Emyn Muil"],"Folde":["Drúadan Forest","Eastemnet","Edoras","Westemnet"],"Eastemnet":["Drúadan Forest","Fangorn","Folde","Parth Celebrant","Westemnet","Western Brown Lands","Western Emyn Muil"],"Western Emyn Muil":["Dead Marshes","Drúadan Forest","Eastemnet","Eastern Brown Lands","Eastern Emyn Muil","Western Brown Lands"],"Western Brown Lands":["Dol Guldur","Eastemnet","Eastern Brown Lands","Parth Celebrant","South Anduin Vale","Western Emyn Muil"],"South Anduin Vale":["Dimrill Dale","Dol Guldur","North Anduin Vale","Parth Celebrant","Western Brown Lands"],"North Anduin Vale":["Dimrill Dale","Dol Guldur","Gladden Fields","Narrows of the Forest","Rhosgobel","South Anduin Vale"],"Rhosgobel":["Carrock","Gladden Fields","Narrows of the Forest","North Anduin Vale","Old Ford","Old Forest Road"],"Carrock":["Eagles' Eyrie","Northern Mirkwood","Old Ford","Old Forest Road","Rhosgobel","Western Mirkwood"],"Northern Mirkwood":["Carrock","Western Mirkwood","WitheredHeath","Woodland Realm"],"Western Mirkwood":["Carrock","Northern Mirkwood","Old Forest Road","Woodland Realm"],"WitheredHeath":["Dale","Erebor","Northern Mirkwood","Woodland Realm"],"Erebor":["Dale","Iron Hills","WitheredHeath"],"Iron Hills":["Dale","East Rhûn","Erebor","Vale of the Carnen"],"Dale":["Erebor","Iron Hills","Northern Rhovanion","Old Forest Road","Vale of the Carnen","WitheredHeath","Woodland Realm"],"Woodland Realm":["Dale","Northern Mirkwood","Old Forest Road","Western Mirkwood","WitheredHeath"],"Old Forest Road":["Carrock","Dale","Eastern Mirkwood","Narrows of the Forest","Northern Rhovanion","Rhosgobel","Western Mirkwood","Woodland Realm"],"Narrows of the Forest":["Dol Guldur","Eastern Mirkwood","North Anduin Vale","Old Forest Road","Rhosgobel"],"Eastern Mirkwood":["Dol Guldur","Narrows of the Forest","Northern Rhovanion","Old Forest Road","Southern Mirkwood"],"Northern Rhovanion":["Dale","Eastern Mirkwood","Old Forest Road","Southern Mirkwood","Southern Rhovanion","Vale of the Carnen","Vale of the Celduin"],"Vale of the Carnen":["Dale","East Rhûn","Iron Hills","North Rhûn","Northern Rhovanion","Vale of the Celduin"],"Vale of the Celduin":["North Rhûn","Northern Dorwinion","Northern Rhovanion","Southern Rhovanion","Vale of the Carnen"],"North Rhûn":["East Rhûn","Northern Dorwinion","Vale of the Carnen","Vale of the Celduin"],"East Rhûn":["Iron Hills","North Rhûn","South Rhûn","Vale of the Carnen"],"Northern Dorwinion":["North Rhûn","Southern Dorwinion","Southern Rhovanion","Vale of the Celduin"],"Southern Rhovanion":["Eastern Brown Lands","Noman-Lands","Northern Dorwinion","Northern Rhovanion","Southern Dorwinion","Southern Mirkwood","Vale of the Celduin"],"Southern Mirkwood":["Dol Guldur","Eastern Brown Lands","Eastern Mirkwood","Northern Rhovanion","Southern Rhovanion"],"Dol Guldur":["Eastern Brown Lands","Eastern Mirkwood","Narrows of the Forest","North Anduin Vale","South Anduin Vale","Southern Mirkwood","Western Brown Lands"],"Eastern Brown Lands":["Dol Guldur","Eastern Emyn Muil","Noman-Lands","Southern Mirkwood","Southern Rhovanion","Western Brown Lands","Western Emyn Muil"],"Noman-Lands":["Ash Mountains","Dagorlad","Eastern Brown Lands","Eastern Emyn Muil","Southern Dorwinion","Southern Rhovanion"],"Southern Dorwinion":["Ash Mountains","Noman-Lands","Northern Dorwinion","Southern Rhovanion"],"South Rhûn":["Ash Mountains","East Rhûn"],"Ash Mountains":["Dagorlad","Noman-Lands","South Rhûn","Southern Dorwinion"],"Dagorlad":["Ash Mountains","Eastern Emyn Muil","Morannon","Noman-Lands","North Ithilien"],"Eastern Emyn Muil":["Dagorlad","Dead Marshes","Eastern Brown Lands","Noman-Lands","North Ithilien","Western Emyn Muil"],"Dead Marshes":["Drúadan Forest","Eastern Emyn Muil","North Ithilien","Osgiliath","Western Emyn Muil"],"North Ithilien":["Dagorlad","Dead Marshes","Eastern Emyn Muil","Minas Morgul","Osgiliath","South Ithilien"],"Morannon":["Dagorlad","Gorgoroth"],"Barad-dûr":["Gorgoroth"],"Gorgoroth":["Barad-dûr","Minas Morgul","Morannon","Nurn"],"Minas Morgul":["Gorgoroth","North Ithilien","South Ithilien"],"Nurn":["Gorgoroth"],"Old Forest (east node)":["Bree","Buckland","Cardolan","Hollin","North Dunland","Trollshaws","Weather Hills"]};
function areAdjacentRegions(a,b){return !!mapAdjacency[a]?.includes(b);}
const emptyUnits=()=>({regular:0,elite:0,leadership:0,nazgul:0,captainsOfWest:0,combatBonus:0,faction:0});
const startingNationByRegion={
 'Erebor':'Dwarves','Ered Luin':'Dwarves','Iron Hills':'Dwarves',
 'Grey Havens':'Elves','Rivendell':'Elves','Woodland Realm':'Elves','Lorien':'Elves',
 'Minas Tirith':'Gondor','Dol Amroth':'Gondor','Osgiliath':'Gondor','Pelargir':'Gondor',
 'Bree':'North','Carrock':'North','Dale':'North','North Downs':'North','The Shire':'North',
 'Edoras':'Rohan','Ford of Isen':'Rohan',"Helm's Deep":'Rohan',
 'Orthanc':'Isengard','North Dunland':'Isengard','South Dunland':'Isengard',
 'Barad-dûr':'Sauron','Dol Guldur':'Sauron','Gorgoroth':'Sauron','Minas Morgul':'Sauron','Moria':'Sauron','Mount Gundabad':'Sauron','Nurn':'Sauron','Morannon':'Sauron',
 'Far Harad':'Southrons & Easterlings','Near Harad':'Southrons & Easterlings','North Rhûn':'Southrons & Easterlings','South Rhûn':'Southrons & Easterlings','Umbar':'Southrons & Easterlings'
};
const startingArmies=[
 // Free Peoples — official Second Edition Army Setup, rulebook pp.16–17
 ['free-peoples','Erebor',1,2,1,0],['free-peoples','Ered Luin',1,0,0,0],['free-peoples','Iron Hills',1,0,0,0],
 ['free-peoples','Grey Havens',1,1,1,0],['free-peoples','Rivendell',0,2,1,0],['free-peoples','Woodland Realm',1,1,1,0],['free-peoples','Lorien',1,2,1,0],
 ['free-peoples','Minas Tirith',3,1,1,0],['free-peoples','Dol Amroth',3,0,0,0],['free-peoples','Osgiliath',2,0,0,0],['free-peoples','Pelargir',1,0,0,0],
 ['free-peoples','Bree',1,0,0,0],['free-peoples','Carrock',1,0,0,0],['free-peoples','Dale',1,0,1,0],['free-peoples','North Downs',0,1,0,0],['free-peoples','The Shire',1,0,0,0],
 [ 'free-peoples', 'Edoras',1,1,0,0],['free-peoples','Ford of Isen',2,0,1,0],['free-peoples',"Helm's Deep",1,0,0,0],
 // Shadow — official Second Edition Army Setup, rulebook p.17
 ['shadow','Orthanc',4,1,0,0],['shadow','North Dunland',1,0,0,0],['shadow','South Dunland',1,0,0,0],
 ['shadow','Barad-dûr',4,1,0,1],['shadow','Dol Guldur',5,1,0,1],['shadow','Gorgoroth',3,0,0,0],['shadow','Minas Morgul',5,0,0,1],['shadow','Moria',2,0,0,0],['shadow','Mount Gundabad',2,0,0,0],['shadow','Nurn',2,0,0,0],['shadow','Morannon',5,0,0,1],
 ['shadow','Far Harad',3,1,0,0],['shadow','Near Harad',3,1,0,0],['shadow','North Rhûn',2,0,0,0],['shadow','South Rhûn',3,1,0,0],['shadow','Umbar',3,0,0,0]
].map(([side,region,regular,elite,leadership,nazgul])=>({id:crypto.randomUUID(),side,region,nation:startingNationByRegion[region]||'',nations:startingNationByRegion[region]?[startingNationByRegion[region]]:[],units:{regular,elite,leadership,nazgul,captainsOfWest:0,faction:0},setup:true}));
const startingStrongholds={
 'Grey Havens':'free-peoples','Rivendell':'free-peoples','Woodland Realm':'free-peoples','Lorien':'free-peoples','Erebor':'free-peoples',
 "Helm's Deep":"free-peoples",'Minas Tirith':'free-peoples','Dol Amroth':'free-peoples',
 'Mount Gundabad':'shadow','Moria':'shadow','Dol Guldur':'shadow','Orthanc':'shadow','Barad-dûr':'shadow','Minas Morgul':'shadow','Morannon':'shadow','Umbar':'shadow'
};
function makeStartingRegionStatus(existing={}){const out={...existing};for(const [region,owner] of Object.entries(startingStrongholds)){if(!out[region]||out[region].stronghold!=='yes')out[region]={...(out[region]||{}),stronghold:'yes',settlementType:'stronghold',owner,siege:'none',initialOwner:owner,conquered:false};else{out[region].owner=out[region].owner||owner;out[region].initialOwner=out[region].initialOwner||owner;out[region].siege=out[region].siege||'none';}}return out;}
const warriorsFactionDefs=['Corsairs of Umbar','Dunlendings','Giant Spiders'];
function freshWarriorsState(){return {shadowFactionDieInPool:false,blackSailsOnTable:false,corsairsCanMoveToSiege:false,fellowshipOutToSea:false,factions:Object.fromEntries(warriorsFactionDefs.map(name=>[name,{inPlay:false,eligible:false,enteredTurn:null,cardsInPlay:0,preferredCardsInPlay:0}]))};}
function migrateWarriorsState(old){const f=freshWarriorsState(),w=old||{};Object.assign(f,{...w,factions:f.factions});for(const n of warriorsFactionDefs)f.factions[n]={...f.factions[n],...(w.factions?.[n]||{})};return f;}
function warriorsFactionDieActive(){return !!(state?.expansions?.includes('warriors')&&Object.values(state?.warriors?.factions||{}).some(f=>f.inPlay&&Number(f.enteredTurn)<Number(state.turn)));}
function chiefRecord(n){return state.kings?.darkChieftains?.[n]||null;}
function characterRecord(n){return chiefRecord(n)||state.characters?.[n]||(n==='Balrog'?state.lords?.balrog:n==='Gothmog'?state.lords?.gothmog:null);}
function trackedShadowNames(){return [...shadowMinionNames,...(state.expansions.includes('lords')?['Balrog','Gothmog']:[]),...(state.expansions.includes('kings')?Object.keys(kingsChieftainDefs):[])];}
function fixedShadowMinion(name){return name==='Saruman'||name==='Balrog'&&!state.lords?.balrog?.active;}
function syncChiefAttachments(){
 if(!state||state.activeBattle?.combatVersion===1)return;
 let changed=false;
 for(const n of trackedShadowNames()){
  const c=characterRecord(n);if(!c)continue;
  const records=state.armies.filter(a=>a.side==='shadow'&&(a.attachedCharacters||[]).includes(n));
  const inPlay=c.status==='in-play';
  if(inPlay&&fixedShadowMinion(n)){const r=n==='Saruman'?'Orthanc':'Moria';if(c.location!==r){c.location=r;changed=true;}}
  const legal=a=>a?.side==='shadow'&&fpArmyUnits(a)>0&&(!fixedShadowMinion(n)||a.region===c.location);
  const byId=state.armies.find(a=>a.id===c.attachedTo&&legal(a));
  const candidates=state.armies.filter(a=>legal(a)&&a.region===c.location);
  const a=inPlay?(byId||records.find(x=>legal(x))||(candidates.length===1?candidates[0]:null)):null;
  for(const x of records)if(x!==a){x.attachedCharacters=x.attachedCharacters.filter(k=>k!==n);delete x.valueData;changed=true;}
  if(a){
   if(!(a.attachedCharacters||[]).includes(n)){a.attachedCharacters=[...(a.attachedCharacters||[]),n];delete a.valueData;changed=true;}
   if(c.attachedTo!==a.id||c.location!==a.region){c.attachedTo=a.id;c.location=a.region;changed=true;}
  }else if(c.attachedTo){delete c.attachedTo;changed=true;}
 }
 if(changed)save();
}
function relocateCharacter(n,a){const c=characterRecord(n)||(state.characters[n]={});c.location=a.region;c.attachedTo=a.id;}
function syncDerivedState(){if(!state)return;if(state.deferredCharacterMigration?.length&&!state.activeBattle){migrateCharacterTracking(state);save();}if(window.EventResolution?.syncTiles(state))save();syncChiefAttachments();preserveLesserResult();if(state.quellerActivated&&state.eyeActivation?.excess>0){const eyes=state.dice.filter(d=>!d.used&&!d.discarded&&!d.specialNotChosen&&String(d.symbol).startsWith('Eye'));state.eyeActivation.moved=(Number(state.eyeActivation.moved)||0)+eyes.length;state.eyeActivation.excess=0;for(const d of eyes)if(['ruler','faction','lesser-balrog','lesser-gothmog'].includes(d.kind)){d.used=true;d.huntTransferred=true;}state.dice=state.dice.filter(d=>!eyes.includes(d)||['ruler','faction','lesser-balrog','lesser-gothmog'].includes(d.kind));save();}syncMusterSettlements();if(state.kings){state.kings.rulerDice.shadowInPool=expansionInCurrentPool('ruler',Object.values(state.kings.darkChieftains||{}).some(c=>c.status==='in-play'&&Number(c.enteredTurn)<state.turn));state.kings.rulerDice.freePeoplesInPool=Object.values(state.kings.sovereigns||{}).some(v=>v.status==='awakened'&&(v.awakenedTurn==null||Number(v.awakenedTurn)<state.turn));}if(state.warriors)state.warriors.shadowFactionDieInPool=expansionInCurrentPool('faction',warriorsFactionDieActive());if(state.kings?.corruptionFocus&&!XE()?.corruptionFocus(state)){state.kings.corruptionFocus=null;save();}if(state.expansions.includes('kings')&&state.kings&&!state.kings.corruptionFocus){const partial=Object.entries(state.kings.sovereigns).filter(([n,v])=>v.status==='unawakened'&&(Number(v.corruptionLevel)>0||Number(v.corruptionTiles)>0)).sort((a,b)=>Number(b[1].lastAttemptTurn||0)-Number(a[1].lastAttemptTurn||0)||Number(b[1].corruptionLevel||0)-Number(a[1].corruptionLevel||0))[0];if(partial){state.kings.corruptionFocus=partial[0];save();}}if(state.setup&&state.phase==='shadow-actions'&&XE()?.corruptionFocus(state)&&XE().corruptionAvailable(state)&&!state.activeBattle&&!state.pendingRecommendedPhysical&&!managedCardsBlocked()&&!M().partial(state))rollKingsCorruptionDecision();}

const fresh=()=>({version:1,flowVersion:2,characterTrackingVersion:2,characterFacts:{},setup:false,expansions:[],fpDice:4,fpStartingDice:4,armies:startingArmies.map(a=>({...a,id:crypto.randomUUID(),units:{...a.units}})),startingSetupLoaded:true,strongholds:[],politics:[],fpActions:[],dice:[],turn:1,phase:'hunt-allocation',hunt:0,huntSeparate:true,huntContext:{onMordor:false,progress:0,atStart:false,mobileWinning:false,shortestViaStronghold:false,companions:7,movedLastTurn:false},huntRecommendation:null,quellerActivated:false,eyeActivation:null,extraDice:{saruman:false,witchKing:false,mouth:false,other:false},history:[],battles:[],activeBattle:null,strategy:null,strategyRoll:null,rollHistory:[],shadowVP:0,corruptionPoints:0,gameLog:[],regionStatus:makeStartingRegionStatus(),politicalStatus:freshPoliticalStatus(),characters:Object.fromEntries(characterDefs.map(n=>[n,{location:'',status:'not-recorded'}])),fellowship:{location:'The Shire',progress:0,revealed:false},startingSetupLoaded:true,cards:[],cardHandLimit:6,ui:{mapSheetClosed:false},warriors:freshWarriorsState(),lords:{balrog:{status:'not-in-play',enteredTurn:null,dieRemoved:false,active:false,location:'Moria'},gothmog:{status:'not-in-play',enteredTurn:null,dieRemoved:false,location:'Minas Morgul'},chosenLesserDieId:null},kings:freshKingsState()});
const baseShadowDice=7;
const dieFaces=['Army','Muster','Character','Event','Army / Muster','Eye'];
const rulerFaces=[...dieFaces];
function rollD6(){const a=new Uint32Array(1);crypto.getRandomValues(a);return (a[0]%6)+1}
function logRoll(entry){state.rollHistory=state.rollHistory||[];state.rollHistory.unshift({...entry,turn:state.turn,at:new Date().toISOString()});save()}
function dieGlyph(face){return ({'Army':'⚔','Muster':'♜','Character':'♟','Event':'✦','Army / Muster':'⚔♜','Character / Muster':'♟♜','Eye':'◉','Wild / Faction':'✹','Special':'★','Character + Remove':'♟★','Use Balrog':'♨','Card Draw':'✦','Eye + Remove':'◉★','Army + Remove':'⚔★','Recruit Faction':'✹♜','Play / Draw Faction Event':'✹✦','Recruit / Play Faction Event':'♜✦','Recruit / Draw Faction Event':'♜✦','Wild Faction':'✹'})[face]||'?' }
function standardShadowDice(){const e=state.extraDice||{};return baseShadowDice+['saruman','witchKing','mouth','other'].filter(k=>e[k]).length}
function lordsDieActive(name){const x=state.lords?.[name];return !!(state.expansions?.includes('lords')&&x?.status==='in-play'&&!x?.dieRemoved&&Number(x.enteredTurn)<state.turn)}
function expansionInCurrentPool(kind,eligible){
 const roll=state.rolledExpansionKinds;
 if(roll?.turn===state.turn&&!['hunt-allocation','shadow-roll'].includes(state.phase))return roll.kinds.includes(kind);
 return eligible;
}
function expectedExpansionKinds(){return [
 ...(state.expansions?.includes('kings')&&Object.values(state.kings?.darkChieftains||{}).some(c=>c.status==='in-play'&&Number(c.enteredTurn)<state.turn)?['ruler']:[]),
 ...(warriorsFactionDieActive()?['faction']:[]),
 ...(lordsDieActive('balrog')?['lesser-balrog']:[]),
 ...(lordsDieActive('gothmog')?['lesser-gothmog']:[])
];}
function expansionDiceExpected(){return expectedExpansionKinds().length;}
function validateRecordedRoll(){
 const expected=expectedExpansionKinds();
 if(recordedStandardDice()!==standardDiceCapacity())return 'Record the correct number of Standard Shadow dice.';
 for(const kind of expected)if(state.dice.filter(d=>d.kind===kind).length!==1)return 'Record exactly one result for '+kind.replace('lesser-','')+' die.';
 if(state.dice.some(d=>d.kind&&d.kind!=='standard'&&!expected.includes(d.kind)))return 'Remove the recorded special die that is not in the current pool.';
 if(state.dice.some(d=>!expansionDieFaces(d.kind||'standard').includes(d.symbol)))return 'Select the actual rolled face for each die.';
 if(state.dice.some(d=>d.used||d.discarded||d.specialNotChosen))return 'Clear and re-enter the unconfirmed roll; a die is already marked spent or discarded.';
 return '';
}
function maxShadowDice(){return standardShadowDice()+expansionDiceExpected()}
function standardDiceCapacity(){return Math.max(0,standardShadowDice()-Math.max(0,Number(state.hunt)||0))}
function diceCapacity(){return standardDiceCapacity()+expansionDiceExpected()}
function recordedStandardDice(){return (state.dice||[]).filter(d=>!['ruler','faction','keeper','lesser-minion','lesser-balrog','lesser-gothmog'].includes(d.kind)).length}
function expansionDieFaces(kind){if(kind==='faction')return ['Recruit Faction','Play / Draw Faction Event','Recruit / Play Faction Event','Recruit / Draw Faction Event','Eye','Wild Faction'];if(kind==='lesser-balrog')return ['Character + Remove','Use Balrog','Use Balrog','Muster','Card Draw','Eye + Remove'];if(kind==='lesser-gothmog')return ['Army + Remove','Army','Muster','Muster','Card Draw','Eye + Remove'];return kind==='ruler'?rulerFaces:dieFaces}
function isLesserDie(d){return ['lesser-balrog','lesser-gothmog'].includes(d?.kind)}
function lesserDieChoice(dice=state.dice){return window.QuellerEngine.lordsLesserMinionChoice(dice)}
function witchKingAtRecovery(){
 const w=state.characters?.['Witch-king'];
 return w?.status==='in-play'||(!w?.status||w.status==='not-recorded')&&!!state.extraDice?.witchKing;
}
function selectedLesserResult(){
 const l=state.lords;if(!l)return null;
 const r=l.chosenLesserResult;
 if(r?.turn===state.turn&&isLesserDie(r))return r;
 const ds=state.dice.filter(d=>isLesserDie(d)&&!d.specialNotChosen&&!d.discarded);
 const d=ds.find(x=>x.id===l.chosenLesserDieId)||(ds.length===1?ds[0]:null);
 // Older saves may not have a selected-result record; infer only an unambiguous surviving die.
 return d?{turn:state.turn,id:d.id,kind:d.kind,symbol:d.symbol}:null;
}
function preserveLesserResult(){
 if(!state.expansions?.includes('lords')||!state.lords||['hunt-allocation','shadow-roll'].includes(state.phase))return;
 const r=selectedLesserResult();if(r&&!state.lords.chosenLesserResult){state.lords.chosenLesserResult=r;save();}
}
function applyLesserDieChoice(){
 if(!state.expansions?.includes('lords')||!state.lords)return {required:false};
 const r=lesserDieChoice(),die=state.dice.find(d=>d.id===r.chosenId&&isLesserDie(d));
 state.lords.chosenLesserDieId=die?.id||null;
 state.lords.chosenLesserResult=die?{turn:state.turn,id:die.id,kind:die.kind,symbol:die.symbol}:null;
 if(!die)return r;
 for(const d of state.dice.filter(isLesserDie)){if(d.id!==die.id){d.discarded=true;d.used=true;d.specialNotChosen=true;}}
 logRoll({purpose:'Lords - Lesser Minion die selection',result:die.symbol,message:'Selected '+(die.kind==='lesser-balrog'?'Balrog':'Gothmog')+': '+die.symbol+'. '+r.reason});
 return {...r,chosenId:die.id};
}
function lordsRecoveryDecisions(){
 if(!state.expansions?.includes('lords')||!state.lords)return [];
 const wk=witchKingAtRecovery(),blackCaptain=wk&&state.characters?.['Witch-king']?.variant!=='chief',r=selectedLesserResult();
 const out=[];
 for(const key of ['balrog','gothmog']){
  const m=state.lords[key];if(!m||m.dieRemoved)continue;
  const name=key==='balrog'?'Balrog':'Gothmog';
  const removed=['eliminated','removed'].includes(m.status);
  const star=!!r&&r.kind==='lesser-'+key&&String(r.symbol).includes('Remove');
  if(removed)out.push({key,name,reason:name+' is no longer in play.',result:'Recover'});
  else if(key==='gothmog'&&blackCaptain&&m.status==='in-play')out.push({key,name,reason:'The Witch-king, the Black Captain, is in play.',result:'Recover'});
  else if(star&&wk)out.push({key,name,reason:r.symbol+' was the chosen result and the Witch-king is in play.',result:r.symbol});
 }
 return out;
}
function lordsRecoveryNotice(preview=false){
 if(!state.expansions?.includes('lords'))return '';
 const r=preview?state.dice.find(d=>d.id===lesserDieChoice().chosenId):selectedLesserResult();
 if(!r||!String(r.symbol).includes('Remove'))return '';
 const name=r.kind==='lesser-balrog'?'Balrog':'Gothmog';
 if(state.lords?.[r.kind==='lesser-balrog'?'balrog':'gothmog']?.dieRemoved)return '';
 return '<div class="notice"><strong>★ '+name+' · Remove at recovery</strong><br>'+ (witchKingAtRecovery()?'Use this result this turn. Remove the die at the start of the next turn if the Witch-king is still in play.':'Use this result this turn. The die is only removed for its star if the Witch-king is in play at the next recovery.')+'</div>';
}
function otherDiceEndTurnNotice(){
 const rolled=state.rolledExpansionKinds?.turn===state.turn?state.rolledExpansionKinds.kinds:state.dice.map(d=>d.conversion?.kind||d.kind);
 const removed=['ruler','faction'].filter(k=>rolled.includes(k)&&!expectedExpansionKinds().includes(k)&&!(k==='ruler'&&Object.values(state.kings?.darkChieftains||{}).some(c=>c.status==='in-play'))&&!(k==='faction'&&Object.values(state.warriors?.factions||{}).some(c=>c.inPlay)));
 return removed.length?'<div class="notice"><strong>Next turn · remove from pool</strong><br>'+removed.map(k=>k==='ruler'?'Ruler die — no Dark Chieftains remain.':'Faction die — no Shadow factions remain.').join('<br>')+'</div>':'';
}
function lordsEndTurnNotice(){
 const rows=lordsRecoveryDecisions();
 return rows.length?'<div class="notice"><strong>Remove at next recovery</strong>'+rows.map(r=>'<p>'+esc(r.name)+' die — '+esc(r.reason)+'</p>').join('')+'</div>':lordsRecoveryNotice();
}
function resetLesserRollChoice(){if(state.lords){state.lords.chosenLesserDieId=null;state.lords.chosenLesserResult=null;}}
function expansionDicePanelHTML(){
 const enabled=state.expansions?.filter(x=>['warriors','kings','lords'].includes(x))||[];if(!enabled.length)return '';
 const rulerActive=state.expansions.includes('kings')&&state.kings?.rulerDice?.shadowInPool;
 const factionActive=warriorsFactionDieActive();
 const ruler=state.dice.find(d=>d.kind==='ruler'),faction=state.dice.find(d=>d.kind==='faction');
 const card=(kind,title,subtitle,active,die)=>`<div class="expansion-die-card ${active?'active':'inactive'}"><div class="expansion-die-icon ${kind}">${kind==='ruler'?'♛':kind==='faction'?'✹':'◆'}</div><div class="expansion-die-copy"><strong>${title}</strong><small>${subtitle}</small>${active?(die?`<span class="expansion-result">${dieGlyph(die.symbol)} ${esc(die.symbol)}</span><div class="expansion-face-picker"><label class="field">Rolled face<select id="expansion-face-${die.id}" data-expansion-face="${die.id}">${!expansionDieFaces(die.kind).includes(die.symbol)?'<option value="" selected disabled>Choose the rolled face</option>':''}${[...new Set(expansionDieFaces(die.kind))].map(face=>`<option value="${esc(face)}" ${face===die.symbol?'selected':''}>${esc(face)}</option>`).join('')}</select></label></div>`:'<span class="expansion-status">In pool · result not entered</span>'):'<span class="expansion-status">Not currently in pool</span>'}</div>${active&&!die?`<button class="secondary" data-add-expansion-die="${kind}">Add result</button>`:die?`<button class="quiet" data-delete-die="${die.id}">Remove</button>`:''}</div>`;
 let html='<section class="expansion-dice-box"><div class="expansion-dice-head"><div><p class="eyebrow">EXPANSION DICE</p><h3>Special dice</h3></div></div>';
 if(state.expansions.includes('warriors'))html+=`<div class="expansion-pool-toggle"><strong>Warriors Faction die:</strong> ${factionActive?'in pool':'not in pool'} <span class="muted">· derived from Shadow factions in play</span></div>${card('faction','Warriors · Faction die','Orange Shadow Faction die',factionActive,faction)}`;
 if(state.expansions.includes('kings'))html+=card('ruler','Kings · Ruler die','Brown Shadow Ruler die',rulerActive,ruler);
 if(state.expansions.includes('lords')){
  const balrogActive=lordsDieActive('balrog'),gothmogActive=lordsDieActive('gothmog');
  const balrog=state.dice.find(d=>d.kind==='lesser-balrog'),gothmog=state.dice.find(d=>d.kind==='lesser-gothmog');
  html+=`<div class="expansion-pool-toggle"><strong>Balrog:</strong> ${state.lords?.balrog?.status==='in-play'?(state.lords.balrog.active?'in play · active':'in play · inactive'):'not in play'}${state.lords?.balrog?.dieRemoved?' · die removed':''}</div>${card('lords','Lords · Balrog die','Lesser Minion die',balrogActive,balrog).replace('data-add-expansion-die="lords"','data-add-expansion-die="lesser-balrog"')}`;
  html+=`<div class="expansion-pool-toggle"><strong>Gothmog:</strong> ${state.lords?.gothmog?.status==='in-play'?'in play':'not in play'}${state.lords?.gothmog?.dieRemoved?' · die removed':''}</div>${card('lords','Lords · Gothmog die','Lesser Minion die',gothmogActive,gothmog).replace('data-add-expansion-die="lords"','data-add-expansion-die="lesser-gothmog"')}`;
  const lc=lesserDieChoice();
  if(lc.required){const chosen=state.dice.find(d=>d.id===lc.chosenId);html+=`<div class="notice"><strong>Extended Queller · Lesser Minion choice</strong><br>${esc(lc.reason)}${chosen?`<br><b>Use: ${esc(chosen.kind==='lesser-gothmog'?'Gothmog':'Balrog')} · ${esc(chosen.symbol)}</b>`:''}</div>`;}
 }
 return html+lordsRecoveryNotice(true)+'</section>';
}

function kingsRulerDiscardRank(symbol){
 const key=String(symbol||'').toLowerCase().replace(/\s+/g,' ');
 // User-approved Extended Queller ranking. Character / Muster is treated as a dual-use die
 // and therefore preserved ahead of Army / Muster until the owner supplies a specific ranking.
 if(key==='event')return 1;
 if(key==='muster')return 2;
 if(key==='character')return 3;
 if(key==='army')return 4;
 if(key==='army / muster'||key==='muster / army')return 5;
 if(key==='character / muster'||key==='muster / character')return 5.5;
 return 99;
}
function kingsRecommendRulerDiscard(dice=state.dice){
 if(!state.expansions?.includes('kings')||!state.kings?.rulerDice?.shadowInPool)return {required:false};
 const ruler=dice.find(d=>d.kind==='ruler');
 if(!ruler)return {required:false,warning:'Shadow Ruler die is in the pool but no Ruler die was recorded.'};
 const standards=dice.filter(d=>(d.kind||'standard')==='standard'&&!d.used&&!d.discarded&&!String(d.symbol).startsWith('Eye'));
 const ranked=standards.map(d=>({die:d,rank:kingsRulerDiscardRank(d.symbol)})).sort((a,b)=>a.rank-b.rank);
 let chosen=ranked[0]?.die||ruler;
 let reason=chosen===ruler?'No eligible non-Eye Standard Action die is available; discard the Ruler die.':`Discard the lowest-ranked eligible Standard die (${chosen.symbol}).`;
 if(String(ruler.symbol)==='Eye'){
   // Approved baseline: discard the Ruler Eye. A future Hunt-value hook may override this when
   // the published Queller Hunt evaluation can explicitly establish that retaining it is superior.
   const otherEyes=dice.filter(d=>d!==ruler&&!d.used&&!d.discarded&&(!d.specialNotChosen)&&String(d.symbol).startsWith('Eye')&&(!isLesserDie(d)||lesserDieChoice(dice).chosenId===d.id)).length+(state.keeperEye?1:0);
   const f=state.huntContext||{},focus=state.kings?.corruptionFocus;
   const valuable=!f.mobileWinning&&(f.onMordor||state.fellowship?.location==='Mordor Track'||(state.strategy==='Corruption'&&Number(f.progress||state.fellowship?.progress||0)>4&&ranked[0]?.rank<=2)||(focus&&otherEyes===1&&state.kings.sovereigns?.[focus]?.status==='unawakened'));
   chosen=(state.retainRulerEye??valuable)&&ranked.length?ranked[0].die:ruler;reason=chosen===ruler?'Discard the Ruler Eye and keep the Standard action.':'Retain the Ruler Eye; discard '+chosen.symbol+'.';
 }
 return {required:true,dieId:chosen.id,symbol:chosen.symbol,kind:chosen.kind,reason};
}
function applyKingsRulerDiscard(){
 const r=kingsRecommendRulerDiscard();
 if(!r.required)return r;
 const d=state.dice.find(x=>x.id===r.dieId);if(!d)return {...r,error:'Recommended discard die was not found.'};
 d.discarded=true;d.used=true;state.kings.rulerDice.lastDiscard={turn:state.turn,dieId:d.id,symbol:d.symbol,kind:d.kind,reason:r.reason};
 logRoll({purpose:'Extended Queller - Shadow Ruler die discard',result:d.symbol,message:r.reason});
 return r;
}

function lordsMusterDiceAvailable(){return M().availableDice(state);}
function lordsEntryEligibility(name){
 if(!state.expansions?.includes('lords'))return {eligible:false,reason:'Lords of Middle-earth is not enabled.'};
 const x=state.lords?.[name];
 if(!x||x.status!=='not-in-play')return {eligible:false,reason:name==='balrog'?'The Balrog is already in play or has been removed.':'Gothmog is already in play or has been removed.'};
 const dice=lordsMusterDiceAvailable();
 if(name==='balrog')return {eligible:true,actionAvailable:dice.length>0,dice,reason:dice.length?'The Balrog may enter in Moria using an available Muster result.':'The Balrog may enter in Moria, but no unused Muster result is currently recorded.'};
 if(name==='gothmog'){
  const sauronAtWar=Number(state.politicalStatus?.Sauron?.position)===3;
  const mm=state.regionStatus?.['Minas Morgul']||{};
  const unconquered=!(mm.owner==='free-peoples'||mm.conquered===true);
  const blackCaptain=witchKingAtRecovery()&&state.characters?.['Witch-king']?.variant!=='chief';
  if(!sauronAtWar)return {eligible:false,actionAvailable:false,dice,reason:'Gothmog requires Sauron to be At War.'};
  if(!unconquered)return {eligible:false,actionAvailable:false,dice,reason:'Gothmog requires Minas Morgul to be unconquered.'};
  if(blackCaptain)return {eligible:false,actionAvailable:false,dice,reason:'Gothmog cannot enter while the Witch-king, the Black Captain, is in play.'};
  return {eligible:true,actionAvailable:dice.length>0,dice,reason:dice.length?'Gothmog may enter in Minas Morgul using an available Muster result.':'Gothmog meets his board prerequisites, but no unused Muster result is currently recorded.'};
 }
 return {eligible:false,reason:'Unknown Lords character.'};
}
function playLordsCharacter(name){
 const e=lordsEntryEligibility(name);
 if(!e.eligible||!e.actionAvailable)return e;
 openMuster(e.dice[0].id,name);return {eligible:true,played:false};
}
function lordsMusterRecommendation(){
 if(!state.expansions?.includes('lords'))return {status:'none',reason:'Lords of Middle-earth is not enabled.'};
 if(state.phase!=='shadow-actions')return {status:'none',reason:'Lesser Minion deployment is evaluated during Shadow action resolution.'};
 const balrog=lordsEntryEligibility('balrog');
 const gothmog=lordsEntryEligibility('gothmog');
 const musterAvailable=lordsMusterDiceAvailable().length>0;
 const pick=window.QuellerEngine?.lordsMusterPriority?.({balrogEligible:balrog.eligible,gothmogEligible:gothmog.eligible,musterAvailable})||null;
 if(pick?.recommended==='balrog')return {status:'recommended',name:'balrog',display:'Balrog of Moria',region:'Moria',reason:'Extended Queller priority: always muster a legal Lesser Minion when a usable Muster result is available; if both are legal, Balrog takes priority over Gothmog.',eligibility:balrog};
 if(pick?.recommended==='gothmog')return {status:'recommended',name:'gothmog',display:'Gothmog',region:'Minas Morgul',reason:'Extended Queller priority: always muster a legal Lesser Minion when a usable Muster result is available. Balrog is not currently legal, so muster Gothmog.',eligibility:gothmog};
 const anyLegal=balrog.eligible||gothmog.eligible;
 if(anyLegal)return {status:'waiting-die',reason:'A Lesser Minion is legally available, but no unused Muster-capable Standard or Ruler result is currently recorded.',balrog,gothmog};
 return {status:'none',reason:'Neither Balrog nor Gothmog is currently legal to muster.',balrog,gothmog};
}
function lordsMusterRecommendationHTML(){
 const r=lordsMusterRecommendation();
 if(r.status==='none')return '';
 if(r.status==='recommended'&&stage5MusterFlow().reasonCode==='threat-muster')return '';
 if(r.status==='waiting-die')return `<div class="notice"><strong>Extended Queller · Lords Muster</strong><br><b>Eligible, awaiting Muster result</b><br><span>${esc(r.reason)}</span></div>`;
 return `<div class="notice"><strong>Extended Queller · Lords Muster</strong><br><b>Priority action: Muster ${esc(r.display)}</b> → ${esc(r.region)}<br><span>${esc(r.reason)}</span><br><button class="primary" id="lords-follow-muster">Muster ${esc(r.display)} now</button></div>`;
}
function canCorrectLesserPool(){return ['hunt-allocation','shadow-roll','end-turn'].includes(state.phase)&&!state.activeBattle&&!state.pendingRecommendedPhysical;}
function lesserDieCorrectionHTML(key){
 const m=state.lords[key];
 if(m.status!=='in-play')return '';
 return toggleHTML({id:'lords-'+key+'-die-removed',label:'Special die permanently removed',icon:'hunt-tile',checked:!!m.dieRemoved,disabled:!canCorrectLesserPool()});
}
function correctLesserPool(key,removed){
 if(!canCorrectLesserPool()||state.lords?.[key]?.status!=='in-play')return false;
 const m=state.lords[key];
 if(m.dieRemoved===removed)return false;
 if(!confirm((removed?'Mark removed':'Restore')+' the '+(key==='balrog'?'Balrog':'Gothmog')+' die to match the physical game?'))return false;
 m.dieRemoved=removed;
 if(removed){m.dieRemovedTurn=state.turn;m.dieRemovalReason='Physical pool correction.';if(state.phase==='shadow-roll'){state.dice=state.dice.filter(d=>d.kind!=='lesser-'+key);resetLesserRollChoice();}}
 else{delete m.dieRemovedTurn;delete m.dieRemovalReason;}
 save();render();return true;
}
function lordsHTML(){
 if(!state.expansions.includes('lords'))return `<section class="panel"><p class="eyebrow">EXTENDED QUELLER</p><h2>Lords of Middle-earth</h2><p class="muted">Lords is not enabled for this game.</p></section>`;
 const b=state.lords.balrog,g=state.lords.gothmog,be=lordsEntryEligibility('balrog'),ge=lordsEntryEligibility('gothmog');
 const bDie=b.dieRemoved?'removed':expansionInCurrentPool('lesser-balrog',lordsDieActive('balrog'))?'in pool':b.status==='in-play'?'joins next turn':'not in pool';
 const gDie=g.dieRemoved?'removed':expansionInCurrentPool('lesser-gothmog',lordsDieActive('gothmog'))?'in pool':g.status==='in-play'?'joins next turn':'not in pool';
 const status=(name,x,die,extra='')=>`<div class="kings-card status-card"><div><strong>${name}</strong><small>${x.status==='in-play'?'In play':x.status==='eliminated'?'Eliminated':'Not in play'}${extra}</small></div><div class="counterline"><span>Special die</span><strong>${die}</strong></div>${x.dieRemoved&&x.dieRemovalReason?'<small>'+esc(x.dieRemovalReason)+'</small>':''}</div>`;
 return `<section class="panel"><p class="eyebrow">EXTENDED QUELLER · LORDS</p><h2>Lords status</h2><p class="muted">Normal play updates these states automatically. Use Exception edit only when a physical-game effect changed something the app could not infer.</p><div class="kings-grid">${status('Balrog of Moria',b,bDie,b.status==='in-play'?` · ${b.active?'Active':'Inactive'} · ${esc(b.location||'Moria')}`:'')}${status('Gothmog',g,gDie,g.status==='in-play'?` · ${esc(g.location||'Minas Morgul')}`:'')}</div><div class="notice"><strong>Balrog entry:</strong> ${esc(be.reason)}<br><strong>Gothmog entry:</strong> ${esc(ge.reason)}</div>${be.eligible&&be.actionAvailable?'<button class="primary" id="lords-play-balrog">Play Balrog with Muster</button>':''}${ge.eligible&&ge.actionAvailable?'<button class="primary" id="lords-play-gothmog">Play Gothmog with Muster</button>':''}<details class="exception-edit"><summary>Edit exceptional state</summary><p class="muted">Only use these controls to repair state after an external card/effect or imported save. Correct a permanently removed die before confirming a roll or at turn end.</p><div class="kings-grid"><div class="kings-card"><strong>Balrog</strong><label>Status<select id="lords-balrog-status"><option value="not-in-play" ${b.status==='not-in-play'?'selected':''}>Not in play</option><option value="in-play" ${b.status==='in-play'?'selected':''}>In play</option><option value="eliminated" ${b.status==='eliminated'?'selected':''}>Eliminated</option></select></label><label>Activity<select id="lords-balrog-active" ${b.status!=='in-play'?'disabled':''}><option value="inactive" ${!b.active?'selected':''}>Inactive</option><option value="active" ${b.active?'selected':''}>Active</option></select></label>${lesserDieCorrectionHTML('balrog')}</div><div class="kings-card"><strong>Gothmog</strong><label>Status<select id="lords-gothmog-status"><option value="not-in-play" ${g.status==='not-in-play'?'selected':''}>Not in play</option><option value="in-play" ${g.status==='in-play'?'selected':''}>In play</option><option value="eliminated" ${g.status==='eliminated'?'selected':''}>Eliminated</option></select></label>${lesserDieCorrectionHTML('gothmog')}</div></div></details></section>`;
}
function recoverLordsDiceAtEndTurn(){
 const rows=lordsRecoveryDecisions();
 for(const r of rows){
  const minion=state.lords[r.key];minion.dieRemoved=true;minion.dieRemovedTurn=state.turn+1;minion.dieRemovalReason=r.reason;
  logRoll({purpose:'Lords - Lesser Minion die removal',result:r.result,message:r.name+' die removed at recovery. '+r.reason});
 }
 return rows;
}
function huntPoolTotal(){return XE()?.huntTotal(state)??(Math.max(0,Number(state.hunt)||0)+Math.max(0,Number(state.eyeActivation?.moved)||0))}
let state=load(),tab='turn',modal=null,editId=null,mapSelectedRegion='The Shire',mapSelectedArmy=null,mapMoveArmyId=null,mapSheetClosed=false;
function load(){try{const x=JSON.parse(localStorage.getItem(KEY));if(x&&x.version===1){x.extraDice=x.extraDice||{saruman:false,witchKing:false,mouth:false,other:false};x.hunt=Number(x.hunt)||0;if(!x.huntSeparate){if(x.quellerActivated&&x.eyeActivation?.moved)x.hunt=Math.max(0,x.hunt-Number(x.eyeActivation.moved));x.huntSeparate=true;}x.quellerActivated=!!x.quellerActivated;x.eyeActivation=x.eyeActivation||null;x.huntContext=x.huntContext||{onMordor:false,progress:0,atStart:false,mobileWinning:false,shortestViaStronghold:false};x.dice=x.dice||[];x.cards=Array.isArray(x.cards)?x.cards:[];x.cardHandLimit=Number.isFinite(Number(x.cardHandLimit))?Number(x.cardHandLimit):6;x.fpStartingDice=Number.isFinite(Number(x.fpStartingDice))?Number(x.fpStartingDice):4;x.turnHistory=x.turnHistory||[];x.battles=x.battles||[];x.activeBattle=x.activeBattle||null;x.rollHistory=x.rollHistory||[];x.strategy=x.strategy||null;x.strategyRoll=x.strategyRoll||null;x.shadowVP=Number(x.shadowVP)||0;x.corruptionPoints=Number(x.corruptionPoints)||0;x.gameLog=x.gameLog||[];x.regionStatus=x.regionStatus||{};x.politicalStatus=migratePoliticalStatus(x);x.characters=x.characters||Object.fromEntries(characterDefs.map(n=>[n,{location:'',status:'not-recorded'}]));x.armies=(x.armies||[]).map(a=>{const inferred=a.nation||startingNationByRegion[a.region]||'';return {...a,nation:inferred,nations:Array.isArray(a.nations)&&a.nations.length?a.nations:(inferred?[inferred]:[]),attachedCharacters:Array.isArray(a.attachedCharacters)?a.attachedCharacters:[]};});for(const n of characterDefs){x.characters[n]=x.characters[n]||{location:'',status:'not-recorded'};}x.fellowship=x.fellowship||{location:'The Shire',progress:0,revealed:false};if(!x.startingSetupLoaded){if(!Array.isArray(x.armies)||x.armies.length===0)x.armies=startingArmies.map(a=>({...a,id:crypto.randomUUID(),units:{...a.units}}));x.regionStatus=makeStartingRegionStatus(x.regionStatus);x.startingSetupLoaded=true;}if(x.flowVersion!==2){x.turnHistory=x.turnHistory||[];if((x.fpActions?.length||0)||(x.dice?.length||0)){x.turnHistory.push({turn:x.turn,fpActions:x.fpActions.length,fpDiceRemaining:x.fpDice,shadowRolled:x.dice.length,shadowUsed:x.dice.filter(d=>d.used).length,hunt:Math.min(5,(Number(x.hunt)||0)+Number(x.eyeActivation?.moved||0)),migrationNote:'Previous in-progress turn archived during guided-flow update.'});}x.phase='hunt-allocation';x.dice=[];x.fpActions=[];x.hunt=0;x.huntSeparate=true;x.quellerActivated=false;x.eyeActivation=null;x.fpDice=x.fpStartingDice;x.flowVersion=2;}x.regionStatus=x.regionStatus||{};for(const [r,v] of Object.entries(x.regionStatus)){if(!v.settlementType)v.settlementType=v.stronghold==='yes'?'stronghold':'unknown';}x.ui=x.ui||{mapSheetClosed:false};x.warriors=migrateWarriorsState(x.warriors);x.lords=x.lords||{balrog:{status:'not-in-play',enteredTurn:null,dieRemoved:false,active:false,location:'Moria'},gothmog:{status:'not-in-play',enteredTurn:null,dieRemoved:false,location:'Minas Morgul'},chosenLesserDieId:null};x.lords.balrog={status:'not-in-play',enteredTurn:null,dieRemoved:false,active:false,location:'Moria',...(x.lords.balrog||{})};x.lords.gothmog={status:'not-in-play',enteredTurn:null,dieRemoved:false,location:'Minas Morgul',...(x.lords.gothmog||{})};x.kings=migrateKingsState(x);if(window.CardEngine?.migrate(x)){try{localStorage.setItem(KEY,JSON.stringify(x))}catch(e){}}migrateCharacterTracking(x);try{localStorage.setItem(KEY,JSON.stringify(x))}catch(e){}return x}}catch(e){}return fresh()}
function save(){try{localStorage.setItem(KEY,JSON.stringify(state));const s=document.querySelector('#saved');if(s)s.textContent='Saved locally'}catch(e){const s=document.querySelector('#saved');if(s)s.textContent='Storage unavailable'}}
function esc(x){return String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function set(p){state={...state,...p};save();render()}
// v1.31: one universal choice-card bridge. The native select remains the
// canonical value consumed by the existing action/validation handlers. It is
// hidden only after the card UI has been built; no duplicated rules or state.
let choiceControls=[],choiceObserver=null;
function choiceText(value){return String(value||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();}
function choicePresentation(select,option){
 const id=select.id||'',v=String(option.value||''),label=String(option.textContent||'');
 if(id==='die-symbol'||id.startsWith('expansion-face-'))return {glyph:dieGlyph(v||label)};
 if(id==='muster-mode'){
  const icons={recruit:'recruit',politics:'kings',balrog:'lords',gothmog:'lords','voice-recruit':'recruit','voice-upgrade':'recruit',minion:'character',chieftain:'kings',manual:'fp-card'};
  return {icon:icons[v]};
 }
 if(id==='army-side'||id==='region-owner')return {glyph:['shadow','free-peoples'].includes(v)?(v==='shadow'?'●':'●'):null,side:v};
 if(id==='card-type')return {icon:({army:'warriors',muster:'recruit',character:'character',faction:'faction'})[choiceText(v)]};
 return {};
}
function choiceFieldLabel(select){
 const explicit=select.getAttribute('aria-label');if(explicit)return explicit;
 const label=select.closest('label')||select.labels?.[0];
 if(label){const copy=label.cloneNode(true);copy.querySelectorAll('select,input,button,textarea').forEach(n=>n.remove());const t=copy.textContent.trim();if(t)return t;}
 return String(select.id||'Options').replace(/[-_]/g,' ');
}
function syncChoiceControls(){
 for(const c of choiceControls){
  const {select,grid,search,empty}=c;
  if(!select.isConnected)continue;
  const selected=select.selectedIndex,query=choiceText(search?.value||'').trim();
  let visible=0;
  for(const [i,card] of c.cards.entries()){
   const option=select.options[i];
   if(!option){card.hidden=true;continue;}
   const on=i===selected;
   const disabled=!!(select.disabled||option.disabled||(option.parentElement?.tagName==='OPTGROUP'&&option.parentElement.disabled));
   card.disabled=disabled;
   card.setAttribute('aria-pressed',String(on));
   card.classList.toggle('selected',on);
   const match=!query||choiceText(option.textContent).includes(query)||choiceText(option.value).includes(query);
   // Keep the selected choice visible even while filtering; a filtered
   // list must not disguise the value that will be committed.
   card.hidden=!match&&!on;
   if(!card.hidden&&match)visible++;
   if(search)card.style.order=on?'-1':'0';
  }
  if(search)search.disabled=select.disabled;
  empty.hidden=visible>0;
  grid.setAttribute('aria-disabled',String(!!select.disabled));
 }
}
function enhanceChoiceSelects(){
 if(choiceObserver){choiceObserver.disconnect();choiceObserver=null;}
 choiceControls=[];
 const selects=[...document.querySelectorAll('select')];
 if(!selects.length)return;
 const make=(tag,cls)=>{const e=document.createElement(tag);if(cls)e.className=cls;return e;};
 for(const select of selects){
  // No multi-select widgets currently exist. For future additions, preserve
  // a native multi-selection control rather than silently alter its semantics.
  if(select.multiple)continue;
  const label=choiceFieldLabel(select),options=[...select.options];
  const control=make('div','choice-control'),grid=make('div','choice-grid'),empty=make('p','choice-empty');
  if(select.id==='die-symbol'||select.id.startsWith('expansion-face-')){control.classList.add('choice-dice');grid.classList.add('choice-dice-grid');}
  control.setAttribute('role','group');control.setAttribute('aria-label',label);
  grid.setAttribute('role','group');grid.setAttribute('aria-label',label+' choices');
  empty.textContent=options.length?'No matching choices.':'No choices available.';empty.hidden=options.length>0;
  let search=null;
  if(options.length>9){
   control.classList.add('choice-searchable');
   search=make('input','choice-search');search.type='search';search.placeholder='Find '+(/region|location|placement|destination/i.test(label+' '+select.id)?'region':'choice')+'…';
   search.setAttribute('aria-label','Search '+label+' choices');search.autocomplete='off';
   search.addEventListener('input',()=>{syncChoiceControls();grid.scrollTop=0;});
   control.append(search);
  }
  const cards=options.map((option,i)=>{
   const b=make('button','choice-card'),p=choicePresentation(select,option);
   b.type='button';b.setAttribute('aria-pressed','false');b.title=option.textContent.trim();
   if(p.icon){const img=make('img','choice-icon');img.src='assets/toggles/'+p.icon+'.png';img.alt='';b.append(img);}
   else if(p.glyph){const icon=make('span','choice-glyph');icon.textContent=p.glyph;icon.setAttribute('aria-hidden','true');if(p.side)icon.classList.add(p.side==='shadow'?'side-shadow':'side-fp');b.append(icon);}
   const text=make('span','choice-label');text.textContent=option.textContent.trim()||option.value;b.append(text);
   const indicator=make('span','choice-indicator');indicator.textContent='✓';indicator.setAttribute('aria-hidden','true');b.append(indicator);
   b.addEventListener('click',()=>{
    // Do not allow a detached button or a newly-disabled option to act.
    if(!b.isConnected||!select.isConnected||b.disabled||select.disabled||select.options[i]?.disabled||!select.options[i])return;
    if(select.options[i].parentElement?.tagName==='OPTGROUP'&&select.options[i].parentElement.disabled)return;
    if(select.selectedIndex===i)return;
    const scroll=grid.scrollTop;
    select.selectedIndex=i;
    // All existing application handlers are bound to the original select.
    // Use the real change event exactly once. Handlers may fully rerender.
    select.dispatchEvent(new Event('change',{bubbles:true}));
    if(select.isConnected){syncChoiceControls();grid.scrollTop=search?0:scroll;}
   });
   grid.append(b);return b;
  });
  control.append(grid,empty);
  // A wrapping label cannot legally contain multiple interactive buttons.
  // Replace that label with a non-interactive field container, preserving
  // its ID, classes, visibility and text. The original select retains its
  // identity, listeners, option state and existing app bindings.
  const parent=select.parentElement;
  if(parent?.tagName==='LABEL'){
   const field=make('div','choice-field');
   for(const a of [...parent.attributes])if(a.name!=='for')field.setAttribute(a.name,a.value);
   field.classList.add('choice-field');parent.before(field);
   while(parent.firstChild)field.append(parent.firstChild);
   parent.remove();
  }
  select.after(control);
  select.hidden=true;select.classList.add('choice-native');select.tabIndex=-1;select.setAttribute('aria-hidden','true');
  choiceControls.push({select,control,grid,search,empty,cards});
 }
 syncChoiceControls();
 // Muster updates the second placement's disabled options and value after
 // selecting the first. Synchronous refresh above handles that immediately;
 // observe attribute changes as well for other dynamic form updates.
 if(typeof MutationObserver!=='undefined'){
  choiceObserver=new MutationObserver(()=>syncChoiceControls());
  for(const {select} of choiceControls)choiceObserver.observe(select,{attributes:true,subtree:true,attributeFilter:['disabled','selected']});
 }
}

function render(){musterFlowCache=null;syncDerivedState();document.querySelector('#app').innerHTML=!state.setup?setupHTML():appHTML();bind();enhanceChoiceSelects();}
// Native checkbox semantics and existing change handlers are retained, but
// every checkbox is presented as a full-width, illustrated touch switch.
function toggleHTML({id='',dataKey='',dataValue='',checked=false,disabled=false,icon='character',label='',detail=''}) {
 const attrs=(id?' id="'+esc(id)+'"':'')+(dataKey?' data-'+dataKey+'="'+esc(dataValue)+'"':'');
 const name=label+(detail?' · '+detail:'');
 return '<label class="toggle-control"><input type="checkbox" role="switch" class="toggle-input" aria-label="'+esc(name)+'"'+attrs+(checked?' checked':'')+(disabled?' disabled':'')+'><span class="toggle-face"><span class="toggle-icon"><img src="assets/toggles/'+esc(icon)+'.png" alt="" width="44" height="44" draggable="false"></span><span class="toggle-copy"><strong>'+esc(label)+'</strong>'+(detail?'<small>'+esc(detail)+'</small>':'')+'</span><span class="toggle-indicator" aria-hidden="true"><span class="toggle-track"><span class="toggle-knob"></span></span><span class="toggle-off">OFF</span><span class="toggle-on">ON</span></span></span></label>';
}
function setupHTML(){return `<main class="setup"><div class="mark">Q</div><p class="eyebrow setup-kicker">SHADOW DECISION ASSISTANT · v${APP_VERSION}</p><h1>Queller Bot</h1><p class="intro">A clean, mobile-friendly assistant for running the Shadow player in War of the Ring.</p><section class="panel"><h2>New game</h2><p class="muted">Base game is always included. Published Queller v3.2 remains the authority for Base + Warriors. Kings and Lords use the <strong>Extended Queller</strong> layer where published Queller has no expansion decision rule.</p><div class="support-grid"><div class="support-item supported"><b>✓ Queller v3.2</b><span>Base Game</span></div><div class="support-item supported"><b>✓ Queller v3.2</b><span>Warriors of Middle-earth</span></div><div class="support-item supported"><b>◆ Extended Queller</b><span>Kings of Middle-earth</span></div><div class="support-item supported"><b>◆ Extended Queller</b><span>Lords of Middle-earth</span></div></div><div class="checks">${expansions.map(([id,n])=>toggleHTML({dataKey:'exp',dataValue:id,checked:state.expansions.includes(id),icon:id,label:n,detail:['kings','lords'].includes(id)?'Extended Queller':''})).join('')}</div>${window.CardEngine?cardSetupHTML():''}<button class="primary full" id="start">Start game and roll strategy →</button><p class="muted setup-note">The app will preserve the existing board, save/resume workflow and guided turn sequence.</p></section><p class="muted setup-footer">Game data is saved in this browser. Export a backup to move it to another device.</p></main>`}

function phaseName(){if(state.activeBattle?.combatVersion===1)return 'Battle card selection';return ({'hunt-allocation':'Hunt allocation','shadow-roll':'Action Roll','free-peoples':'Free Peoples action','shadow-actions':'Shadow action','end-turn':'Turn complete'})[state.phase]||'Turn'}
function phaseProgressHTML(){const names=['hunt-allocation','shadow-roll','free-peoples','shadow-actions','end-turn'];const idx=names.indexOf(state.phase);return `<div class="progress-steps" aria-label="Turn progress">${names.map((n,i)=>`<span class="progress-dot ${i<idx?'done':''} ${i===idx?'current':''}" title="${esc(phaseNameFor(n))}"></span>`).join('<i></i>')}</div>`}
function phaseNameFor(p){return ({'hunt-allocation':'Hunt allocation','shadow-roll':'Action Roll','free-peoples':'Free Peoples action','shadow-actions':'Shadow action','end-turn':'Turn complete'})[p]||'Turn'}
function bottomNavHTML(){const items=[['turn','Turn','↻'],['board','Board','⌂'],['politics','State','◈'],['more','More','⋯']];return `<nav class="bottom-nav" aria-label="Primary navigation">${items.map(([id,label,icon])=>`<button class="${tab===id?'active':''}" data-tab="${id}"><span>${icon}</span><small>${label}</small></button>`).join('')}</nav>`}
function dataQualityHTML(){if(state.activeBattle?.combatVersion===1)return '';const issues=[];for(const a of state.armies){const p=quellerArmyRecordProfile(a);if(!p)continue;for(const n of p.unknownLeadershipCharacters)issues.push(a.region+': check leadership for '+n);if(p.hasUnassignedLeadership)issues.push(a.region+': '+p.leadershipPieces+' unidentified Shadow leader(s). Record Nazgûl or named characters separately.');}for(const n of trackedShadowNames()){const c=characterRecord(n);if(c?.status==='in-play'&&!mapRegion(c.location))issues.push(n+': confirm current region under Triggers & Fellowship.');}if(!issues.length)return '';return '<details class="quality-card warning"><summary>⚠ Check '+issues.length+' board detail'+(issues.length===1?'':'s')+'</summary><ul>'+issues.map(x=>'<li>'+esc(x)+'</li>').join('')+'</ul><button class="secondary" data-tab="board">Open board</button></details>';}

function locatorMapHTML(origin,target,path=[]){const tr=mapRegion(target),or=mapRegion(origin);if(!tr)return '';const pts=(path||[]).map(mapRegion).filter(Boolean);const poly=pts.length>1?`<svg class="locator-route" viewBox="0 0 525.82562 420.50781" preserveAspectRatio="none"><polyline points="${pts.map(r=>r.x+','+r.y).join(' ')}"/></svg>`:'';return `<button class="locator-map" data-focus-region="${esc(target)}" aria-label="Open board at ${esc(target)}"><img src="board-map.jpg" alt="Middle-earth locator map showing ${esc(target)}"><span class="locator-shade"></span>${poly}${or?`<span class="locator-origin" style="left:${or.x/525.82562*100}%;top:${or.y/420.50781*100}%" title="Origin: ${esc(origin)}"></span>`:''}<span class="locator-target" style="left:${tr.x/525.82562*100}%;top:${tr.y/420.50781*100}%" title="Target: ${esc(target)}"></span><span class="locator-caption">${pts.length>1?esc(origin)+' → ':''}${esc(target)}</span></button>`}
function simulatedThreatsAfterMove(army,nextRegion,movingUnits=null){
 const armies=state.armies.map(a=>({...a,units:{...(a.units||{})},attachedCharacters:[...(a.attachedCharacters||[])],nations:[...(a.nations||[])]}));
 const idx=armies.findIndex(a=>a.id===army.id);if(idx<0)return {regions:[...calculateThreatRegions().regions]};
 const source=armies[idx];
 if(!movingUnits){source.region=nextRegion;}
 else{
  const mr=Math.max(0,Number(movingUnits.regular)||0),me=Math.max(0,Number(movingUnits.elite)||0);
  const lr=Math.max(0,(Number(source.units.regular)||0)-mr),le=Math.max(0,(Number(source.units.elite)||0)-me);
  if(lr+le<1)return {regions:[...calculateThreatRegions(armies).regions]};
  const moving={...source,id:source.id+'__sim',region:nextRegion,units:{...source.units,regular:mr,elite:me},attachedCharacters:[...(source.attachedCharacters||[])]};
  source.units={...source.units,regular:lr,elite:le,leadership:0,nazgul:0,captainsOfWest:0,combatBonus:0,faction:0};
  source.attachedCharacters=[];
  armies.push(moving);
 }
 const threat=calculateThreatRegions(armies);
 return {regions:[...threat.regions],reasons:Object.fromEntries(threat.reasons)};
}
// For a non-target blocking battle, use attacking/mobile value, not the
// defensive stronghold multiplier at the attacker's origin.
function blockingAttackEligible(army,blocker,path){
 if(M().partial(state)||choiceRejected({action:'attack',armyId:army.id,origin:army.region,target:blocker},'Army'))return false;
 const nations=armyNationList(army),p=quellerArmyRecordProfile(army);
 if(!p||!nations.length||nations.some(n=>Number(nationPoliticalStatus(n)?.position)!==3)||p.regular+p.elite<1||p.unknownLeadershipCharacters.length||p.hasUnassignedLeadership||p.hasUnmodelledFaction)return false;
 if([army.region,blocker].some(r=>state.regionStatus?.[r]?.siege&&state.regionStatus[r].siege!=='none'))return false;
 // Aggressive against the blocker AND any recorded defender on the shorter path.
 for(const region of path.slice(1)){
  const op=quellerArmyProfile(region,'free-peoples');if(!op)continue;
  if(op.unknownLeadershipCharacters.length||op.hasUnmodelledFaction||op.regular+op.elite<1)return false;
  const bonus=['city','fortification'].includes(state.regionStatus?.[region]?.settlementType)?1:0;
  if(p.mobileBase<(op.isGarrison?op.strongholdAdjusted:op.base+bonus))return false;
 }
 // Conservatively test exposure if the army advances, without deleting defenders.
 const prior=calculateThreatRegions().regions,after=simulatedThreatsAfterMove(army,blocker).regions;
 return !after.some(r=>!prior.has(r)&&regionDistance(blocker,r)>=regionDistance(army.region,r));
}
function motionAction(a,t,m){
 const destination=m.nextRegion||t.target.region;
 return {status:'recommended',armyId:a.id,origin:a.region,target:m.action==='attack'?destination:t.target.region,strategicTarget:t.target.region,nextRegion:destination,action:m.action,blockingAttack:!!m.blockingAttack,label:m.action==='attack'?'Attack '+destination+' from '+a.region:'Move '+a.region+' → '+destination,reason:m.reason||t.reason};
}
function movementEvaluation(shadowArmy,targetResult){
 if(!shadowArmy||!targetResult?.target)return null;
 const currentThreat=calculateThreatRegions();
 return QuellerEngine.evaluateMovement({
  army:{id:shadowArmy.id,side:shadowArmy.side,region:shadowArmy.region,nations:armyNationList(shadowArmy),units:{...(shadowArmy.units||{})},attachedCharacters:[...(shadowArmy.attachedCharacters||[])]},
  target:targetResult.target.region,adjacency:mapAdjacency,
  armies:state.armies.filter(a=>fpArmyUnits(a)>0).map(a=>({id:a.id,side:a.side,region:a.region})),regionStatus:state.regionStatus||{},
  currentThreatRegions:[...currentThreat.regions],
  assessBlockingAttack:(blocker,path)=>blockingAttackEligible(shadowArmy,blocker,path),
  simulateThreatsAfterMove:plan=>simulatedThreatsAfterMove(shadowArmy,plan.nextRegion,plan.movingUnits||null)
 });
}
function boardStateFeedbackHTML(region,army,moving){
 if(moving){
  return `<div class="board-state-strip move-state"><div><span class="board-state-label">BOARD STATE</span><strong>Move mode · ${moving.side==='shadow'?'Shadow':'Free Peoples'} army at ${esc(moving.region)}</strong></div><small>Tap one of the highlighted adjacent regions, or cancel the move.${state.phase==='shadow-actions'&&moving.side==='shadow'?' This will spend one Army movement from an appropriate die.':''}</small></div>`;
 }
 if(!army){
  const here=state.armies.filter(a=>String(a.region).toLowerCase()===String(region?.name||'').toLowerCase());
  if(!here.length)return `<div class="board-state-strip neutral-state"><div><span class="board-state-label">BOARD STATE</span><strong>Region selected · ${esc(region?.name||'Unknown')}</strong></div><small>No army selected. Select a Shadow army to show Queller target and movement arrows.</small></div>`;
  const shadow=here.filter(a=>a.side==='shadow');
  if(shadow.length>1)return `<div class="board-state-strip neutral-state"><div><span class="board-state-label">BOARD STATE</span><strong>${esc(region?.name||'Unknown')} · ${shadow.length} Shadow armies</strong></div><small>Select the specific Shadow army counter you want Queller to evaluate.</small></div>`;
  return `<div class="board-state-strip neutral-state"><div><span class="board-state-label">BOARD STATE</span><strong>Region selected · ${esc(region?.name||'Unknown')}</strong></div><small>Select an army counter to inspect its Queller status.</small></div>`;
 }
 if(army.side!=='shadow')return `<div class="board-state-strip fp-state"><div><span class="board-state-label">BOARD STATE</span><strong>Free Peoples army selected · ${esc(army.region)}</strong></div><small>Queller movement arrows are shown only for a selected Shadow army.</small></div>`;
 const target=quellerTargetSelection(army);
 if(!target?.target)return `<div class="board-state-strip warning-state"><div><span class="board-state-label">QUELLER ROUTE</span><strong>Shadow army selected · ${esc(army.region)}</strong></div><small>No route shown — ${esc(target?.reason||'the current board state does not provide enough information to select a target.')}</small></div>`;
 const move=movementEvaluation(army,target);
 if(!move)return `<div class="board-state-strip warning-state"><div><span class="board-state-label">QUELLER ROUTE</span><strong>Target · ${esc(target.target.region)}</strong></div><small>No route shown — movement evaluation is not available for this selection.</small></div>`;
 if(move.status==='blocked')return `<div class="board-state-strip blocked-state"><div><span class="board-state-label">QUELLER ROUTE</span><strong>${esc(army.region)} → ${esc(target.target.region)} · blocked</strong></div><small>${esc(move.reason)}</small></div>`;
 if(move.status==='threat-blocked')return `<div class="board-state-strip blocked-state"><div><span class="board-state-label">THREAT-AWARE MOVE</span><strong>Hold · ${esc(army.region)}</strong></div><small>${esc(move.reason)}</small></div>`;
 if(move.status==='at-target')return `<div class="board-state-strip ready-state"><div><span class="board-state-label">QUELLER ROUTE</span><strong>${esc(army.region)} · already at target</strong></div><small>${esc(move.reason)}</small></div>`;
 if(move.status==='split-required')return `<div class="board-state-strip warning-state"><div><span class="board-state-label">THREAT-AWARE MOVE</span><strong>Split at ${esc(army.region)} → ${esc(move.nextRegion)}</strong></div><small>${esc(move.reason)}</small></div>`;
 if(move.path?.length>=2){
  const routeLabel=move.action==='attack'?`Attack ${move.nextRegion}`:`${army.region} → ${move.nextRegion}`;
  const threatNote=move.threatAvoidance==='distance-exception'?` · allowed because the move closes on the new threat`:'';
  return `<div class="board-state-strip ready-state"><div><span class="board-state-label">QUELLER ROUTE</span><strong>${esc(routeLabel)}</strong></div><small>${move.blockingAttack?'If successful, recalculate the route toward '+esc(target.target.region)+'.':'Target: '+esc(target.target.region)+' · route available · '+move.distance+' region'+(move.distance===1?'':'s')+' to target'+threatNote+'.'}</small></div>`;
 }
 return `<div class="board-state-strip warning-state"><div><span class="board-state-label">QUELLER ROUTE</span><strong>Target · ${esc(target.target.region)}</strong></div><small>No arrows shown — ${esc(move.reason||'no drawable route is available.')}</small></div>`;
}

function boardRouteOverlayHTML(army){
 if(!army||army.side!=='shadow')return '';
 const target=quellerTargetSelection(army);
 if(!target?.target)return '';
 const move=movementEvaluation(army,target);
 if(!move?.path||move.path.length<2)return '';
 const points=(move.blockingAttack?move.path.slice(0,2):move.path).map(mapRegion).filter(Boolean);
 if(points.length<2)return '';
 const allPts=points.map(r=>`${r.x},${r.y}`).join(' ');
 const firstPts=points.slice(0,2).map(r=>`${r.x},${r.y}`).join(' ');
 const origin=points[0],next=points[1],dest=points[points.length-1];
 const midDots=points.slice(1,-1).map((r,i)=>`<circle class="board-route-waypoint ${i===0?'next':''}" cx="${r.x}" cy="${r.y}" r="${i===0?5.6:3.2}"/>`).join('');
 return `<svg class="board-route-overlay" viewBox="0 0 525.82562 420.50781" preserveAspectRatio="none" aria-hidden="true">
   <defs><marker id="board-route-arrow" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto" markerUnits="strokeWidth"><path d="M0,0 L8,4 L0,8 z"/></marker></defs>
   <polyline class="board-route-halo" points="${allPts}"/>
   <polyline class="board-route-line" points="${allPts}" marker-end="url(#board-route-arrow)"/>
   <polyline class="board-route-next" points="${firstPts}"/>
   <circle class="board-route-origin" cx="${origin.x}" cy="${origin.y}" r="7"/>
   ${midDots}
   <circle class="board-route-target" cx="${dest.x}" cy="${dest.y}" r="8.5"/>
  </svg><div class="board-route-key"><span><i class="origin"></i>${esc(army.region)}</span><strong>${move.action==='split-move'?'Split + ':move.action==='attack'?'Attack ':''}→ ${esc(move.nextRegion||target.target.region)}</strong><span><i class="target"></i>${esc(move.blockingAttack?move.nextRegion:target.target.region)}</span></div>`;
}

// A rejected physical option is local to the current action opportunity.
// Identity deliberately ignores the chosen die and the strategy entry branch.
function choiceScope(){
 return JSON.stringify([state.turn,state.phase,state.fpActions?.length||0,state.dice.map(d=>[d.id,!!d.used,!!d.discarded,Number(d.armyMovesUsed||0)])]);
}
function skippedChoices(){
 const x=state.skippedChoices;return x?.scope===choiceScope()&&Array.isArray(x.keys)?x.keys:[];
}
function choiceIdentity(a,flow=''){
 if(!a)return '';
 const p=a.musterPlan||(flow==='Muster'&&a.mode?a:null),card=a.cardId||p?.cardId;
 if(card)return 'card:'+card;
 const deck=a.deck||(a.action==='draw-faction-card'||a.action==='draw-faction-event'?'faction':null);
 if(deck)return 'draw:'+deck;
 if(p){const fields=p.mode==='recruit'?(p.placements||[]).map(x=>[x.region,x.type]).sort():p.mode==='politics'?[p.nation]:p.mode==='minion'?[p.name,p.region]:p.mode==='chieftain'?[p.name,p.armyId]:[];return 'muster:'+JSON.stringify([p.mode,fields]);}
 if(a.action==='end-army-action')return '';
 if(a.action==='reposition-characters')return 'character:'+JSON.stringify(a.characterMoves);
 if(a.characterName==='Witch-king'||a.reasonCode==='witch-king-placement')return 'character:witch-king-placement';
 if(a.armyId&&['move','split-move','attack'].includes(a.action))return 'army:'+JSON.stringify([a.armyId,a.origin,a.nextRegion||a.target,a.action]);
 if(a.action)return 'action:'+JSON.stringify([a.action,a.faction||null,a.armyId||null,a.target||null]);
 return a.label?'option:'+flow+':'+a.label:'';
}
function choiceRejected(a,flow=''){const key=choiceIdentity(a,flow);return !!key&&skippedChoices().includes(key);}
function rejectChoice(a,flow=''){
 const key=choiceIdentity(a,flow);if(!key)return false;
 if(skippedChoices().includes(key))return false;
 state.skippedChoices={scope:choiceScope(),keys:[...skippedChoices(),key]};
 return true;
}
function clearSkippedChoice(key){const keys=skippedChoices().filter(x=>x!==key);if(keys.length)state.skippedChoices={scope:choiceScope(),keys};else delete state.skippedChoices;}
function nextChoice(a,flow=''){
 if(!rejectChoice(a,flow))return false;
 modal=null;recommendedDraft=null;musterDraft=null;cardDieId=null;recommendedCardMode=null;tab='turn';save();render();return true;
}
function skipButton(id){return '<button class="secondary full next-choice" id="'+id+'">Cannot do this — next choice</button>';}
function resetSkippedHTML(){const n=skippedChoices().length;return n?'<div class="skip-status"><small>'+n+' choice'+(n===1?'':'s')+' skipped for this action.</small><button class="quiet" id="reset-skipped-choices">Reconsider skipped choices</button></div>':'';}

function stage5ArmyFlow(){
 const partial=state.dice.find(d=>!d.used&&Number(d.armyMovesUsed||0)>0);
 const shadows=state.armies.filter(a=>a.side==='shadow'&&fpArmyUnits(a)>0&&(!partial||((partial.movedArmyIds||[]).length&& !partial.movedArmyIds.includes(a.id))));
 let threatAction=null,exposedAction=null,adjacentTargetAction=null,mobileAction=null,anyArmyAction=null;
 for(const a of shadows){
  const t=quellerTargetSelection(a); if(!t?.target)continue;
  const m=movementEvaluation(a,t); if(!m||!['ready','needs-check','split-required'].includes(m.status))continue;
  if(m.action!=='attack'&&!QuellerEngine.validateArmyArrival({army:a,occupants:state.armies.filter(x=>x.id!==a.id&&x.region===m.nextRegion),movingUnits:m.action==='split-move'?m.splitDecision?.movingUnits:a.units,fromSiege:state.regionStatus?.[a.region]?.siege,toSiege:state.regionStatus?.[m.nextRegion]?.siege,movedIds:partial?.movedArmyIds||[],priorMoves:partial?.armyMovesUsed}).ok)continue;
  if(m.action==='attack'&&(partial||(!m.blockingAttack&&!classificationForArmy(a,m.nextRegion)?.aggressive)))continue;
  const action=motionAction(a,t,m);
  if(choiceRejected(action,'Army'))continue;
  if(t.target.priority===2&&!m.blockingAttack&&!threatAction)threatAction=action;
  const targetOccupied=state.armies.some(x=>x.side==='free-peoples'&&x.region===t.target.region);
  if(!targetOccupied&&m.action!=='attack'&&m.path?.length&&m.distance===t.target.distance&&!exposedAction)exposedAction={...action,reason:`${t.target.region} is an empty Queller target with a clear route; Army flowchart checks exposed targets before ordinary target movement.`};
  if(m.action==='attack'&&m.distance===1&&!adjacentTargetAction)adjacentTargetAction=action;
  const c=classificationForArmy(a,t.target.region);
  if((c?.mobile||m.blockingAttack)&&!mobileAction)mobileAction=action;
  if(m.action!=='attack'&&!anyArmyAction)anyArmyAction=action;
 }
 return QuellerEngine.evaluateArmyFlow({threatAction,exposedAction,adjacentTargetAction,mobileAction,anyArmyAction});
}
// Shadow character movements are proposed and validated as one die transaction.
// Ordinary Nazgul use army-record counts; named figures use the existing attachment/location records.
function shadowCharacterLevel(name){
 if(name==='Nazgûl'||name==='Witch-king')return Infinity;
 if(name==='Saruman')return 0;
 if(name==='Balrog')return state.lords?.balrog?.active?2:0;
 return ({'Mouth of Sauron':3,Gothmog:3,'The Black Serpent':2,'The Shadow of Mirkwood':3,Ugluk:2})[name]||0;
}
function shadowCharacterPath(name,from,to){
 if(!mapRegion(from)||!mapRegion(to)||from===to)return null;
 const level=shadowCharacterLevel(name);if(!level)return null;
 const rs=r=>state.regionStatus?.[r]||{};
 const strong=r=>rs(r).settlementType==='stronghold'||rs(r).stronghold==='yes';
 const enemyStrong=r=>strong(r)&&rs(r).owner==='free-peoples'&&rs(r).siege!=='shadow';
 const friendlySieged=r=>strong(r)&&rs(r).owner==='shadow'&&['fp','free-peoples'].includes(rs(r).siege);
 if(enemyStrong(to))return null;
 if(level===Infinity)return [from,to]; // Flying minions are not limited to connected map steps.
 if(friendlySieged(from)||friendlySieged(to))return null;
 const blocked=new Set(mapRegions.map(r=>r.name).filter(r=>r!==from&&(friendlySieged(r)||enemyStrong(r))));
 const path=QuellerEngine.shortestPath(from,to,mapAdjacency,blocked);
 return path&&path.length-1<=level?path:null;
}
function shadowArmyCandidates(priorMoves=[]){
 const threats=calculateThreatRegions().regions;
 return state.armies.filter(a=>a.side==='shadow'&&fpArmyUnits(a)>0).map(a=>{
  const simArmy={...a,units:{...a.units},attachedCharacters:[...(a.attachedCharacters||[])]};
  for(const m of priorMoves){
   if(m.name==='Nazgûl'){if(m.sourceId===a.id)simArmy.units.nazgul=Math.max(0,Number(simArmy.units.nazgul||0)-m.count);if(m.armyId===a.id)simArmy.units.nazgul=Number(simArmy.units.nazgul||0)+m.count;}
   else{if(simArmy.attachedCharacters.includes(m.name))simArmy.attachedCharacters=simArmy.attachedCharacters.filter(n=>n!==m.name);if(m.armyId===a.id)simArmy.attachedCharacters.push(m.name);}
  }
  const target=quellerTargetSelection(a)?.target,profile=quellerArmyRecordProfile(simArmy),c=classificationForArmy(simArmy,target?.region),rs=state.regionStatus?.[a.region]||{};
  const adjThreat=(mapAdjacency[a.region]||[]).some(r=>threats.has(r));
  const sieging=rs.siege==='shadow',besieged=['fp','free-peoples'].includes(rs.siege),adjSiege=(mapAdjacency[a.region]||[]).some(r=>['fp','free-peoples'].includes(state.regionStatus?.[r]?.siege));
  const targetNation=target?.nation||state.regionStatus?.[target?.region]?.nation||startingNationByRegion[target?.region],polit=nationPoliticalStatus(targetNation);
  const cap=Math.min(5,fpArmyUnits(a)),raw=profile.rawLeadership||0;
  return {a,simArmy,target,profile,c,cap,raw,adjThreat,adjSiege,sieging,besieged,adjTarget:!!target&&areAdjacentRegions(a.region,target.region),atWar:Number(polit?.position)===3,active:polit?.status==='active'||Number(polit?.position)===3};
 });
}
function rankTuple(a,b){for(let i=0;i<Math.max(a.length,b.length);i++){const diff=Number(b[i]||0)-Number(a[i]||0);if(diff)return diff;}return 0;}
function canCreateMobile(row,name){
 if(row.c?.mobile)return true;
 const base=row.simArmy||row.a,a={...base,units:{...base.units},attachedCharacters:[...(base.attachedCharacters||[])]};
 if(name==='Nazgûl')a.units.nazgul=Number(a.units.nazgul||0)+1;
 else a.attachedCharacters.push(name);
 return !!classificationForArmy(a,row.target?.region)?.mobile;
}
function characterPlanDescription(moves=[]){
 return moves.map(m=>(m.name==='Nazgûl'?m.count+' Nazgûl':m.name)+': '+m.from+' → '+m.to).join(' · ');
}
function charAction(moves,reason,extra={}){
 if(!moves?.length)return null;
 const action={status:'recommended',action:'reposition-characters',characterMoves:moves,origin:moves[0].from,target:moves[0].to,label:moves.length===1?'Move '+(moves[0].name==='Nazgûl'?moves[0].count+' Nazgûl':moves[0].name)+' to '+moves[0].to:'Reposition Shadow leadership',reason,...extra};
 return choiceRejected(action,'Character')?null:action;
}
function namedPlacement(name,{witchKing=false,force=false,priorMoves=[]}={}){
 if(!trackedShadowNames().includes(name))return null;
 const c=characterRecord(name),from=c?.location;if(c?.status!=='in-play'||!mapRegion(from)||!shadowCharacterLevel(name))return null;
 const rows=shadowArmyCandidates(priorMoves),current=rows.find(r=>r.a.id===c.attachedTo||(r.a.attachedCharacters||[]).includes(name));
 if(current?.c?.mobile&&!force)return null;
 const fellowship=state.fellowship?.location;
 const candidates=rows.filter(r=>r.a.region!==from&&r.a.id!==current?.a.id&&(r.raw<r.cap||witchKing||name==='Ugluk'&&state.fellowship?.revealed&&regionDistance(r.a.region,fellowship,1)<=1)&&(!witchKing||r.c?.mobile||canCreateMobile(r,name)));
 const rank=r=>witchKing?[r.adjSiege,r.c?.mobile,r.atWar,canCreateMobile(r,name),r.adjThreat,r.sieging,r.adjTarget,r.profile.base]:[name==='Ugluk'&&state.fellowship?.revealed&&regionDistance(r.a.region,fellowship,1)<=1,r.raw<r.cap,r.c?.mobile,r.adjTarget,!!shadowCharacterPath(name,from,r.a.region),-regionDistance(from,r.a.region),r.profile.base];
 candidates.sort((a,b)=>rankTuple(rank(a),rank(b))||a.a.region.localeCompare(b.a.region));
 for(const r of candidates){
  let to=r.a.region,path=shadowCharacterPath(name,from,to),dest=r.a.id;
  if(!path&&shadowCharacterLevel(name)!==Infinity){
   const options=mapRegions.map(x=>({to:x.name,path:shadowCharacterPath(name,from,x.name)})).filter(x=>x.path&&regionDistance(x.to,r.a.region)<regionDistance(from,r.a.region)).sort((a,b)=>regionDistance(a.to,r.a.region)-regionDistance(b.to,r.a.region)||b.path.length-a.path.length||a.to.localeCompare(b.to));
   if(options.length){to=options[0].to;path=options[0].path;dest=state.armies.find(a=>a.side==='shadow'&&fpArmyUnits(a)>0&&a.region===to)?.id||null;}
  }
  if(!path)continue;
  const action=charAction([{name,from,to,armyId:dest,path}],witchKing?'Witch-king placement: join or create a mobile army.':'Support an under-led army; prioritise mobile armies close to their target.',{characterName:name});
  if(action)return action;
 }
 return null;
}
function nazgulPlacement({force=false,priorMoves=[]}={}){
 const sources=state.armies.filter(a=>a.side==='shadow'&&Number(a.units?.nazgul)>0&&mapRegion(a.region)),rows=shadowArmyCandidates(priorMoves);
 if(!sources.length)return null;
 const f=state.fellowship?.location,fs=mapRegion(f)&&!state.huntContext?.onMordor&&f!=='Mordor Track';
 const fHere=fs&&sources.some(a=>a.region===f);
 const fCan=fs&&!fHere&&sources.some(a=>shadowCharacterPath('Nazgûl',a.region,f));
 const fromNonmobile=sources.some(a=>!rows.find(r=>r.a.id===a.id)?.c?.mobile);
 if(!force&&!fCan&&!fromNonmobile)return null;
 const available=new Map(sources.map(a=>[a.id,Number(a.units.nazgul)])),moves=[],assigned=new Map();
 const countAt=(id,n)=>assigned.set(id,(assigned.get(id)||0)+n);
 function allocate(to,armyId,needed){
  if(needed<=0)return;
  const legal=sources.filter(a=>(available.get(a.id)||0)>0&&(a.region===to||shadowCharacterPath('Nazgûl',a.region,to))).sort((a,b)=>Number(b.id===armyId)-Number(a.id===armyId)||Number(b.region===to)-Number(a.region===to)||a.region.localeCompare(b.region));
  for(const a of legal){
   const count=Math.min(needed,available.get(a.id)||0);if(!count)continue;
   available.set(a.id,available.get(a.id)-count);needed-=count;
   if(a.id!==armyId&&a.region!==to)moves.push({name:'Nazgûl',from:a.region,to,sourceId:a.id,armyId,count,path:[a.region,to]});
   else if(a.id!==armyId&&armyId)moves.push({name:'Nazgûl',from:a.region,to,sourceId:a.id,armyId,count,path:[a.region]});
   countAt(armyId||'region:'+to,count);
   if(needed<=0)break;
  }
 }
 if(fs&&(fCan||fHere)){const a=rows.find(r=>r.a.region===f)?.a||sources.find(a=>a.region===f);allocate(f,a?.id||null,1);}
 const rank=r=>[r.adjSiege,r.cap>Math.max(0,r.raw-Number(r.a.units?.nazgul||0)),(r.simArmy.attachedCharacters||[]).includes('Witch-king'),r.besieged,r.c?.mobile,r.adjThreat,r.active,canCreateMobile(r,'Nazgûl'),!r.sieging,r.adjTarget,r.profile.base];
 const ranked=rows.filter(r=>r.c?.mobile||canCreateMobile(r,'Nazgûl')||r.adjSiege||r.besieged||r.adjThreat).sort((a,b)=>rankTuple(rank(a),rank(b))||a.a.region.localeCompare(b.a.region));
 for(const r of ranked){const nonNazgul=Math.max(0,r.raw-Number(r.a.units?.nazgul||0)),want=Math.max(0,r.cap-nonNazgul-(assigned.get(r.a.id)||0));allocate(r.a.region,r.a.id,want);}
 // Unallocated figures stay where they are. Never create or destroy a Nazgul.
 return charAction(moves,'Gather eligible Nazgûl, place one with the Fellowship where legal, then fill useful leadership in priority armies. Unneeded figures remain in place.',{fellowship:!!fCan});
}
function isBalrogArmyDie(d,army=null){
 return !!d&&!d.used&&!d.discarded&&!d.specialNotChosen&&!d.committedAction&&d.kind==='lesser-balrog'&&d.symbol==='Use Balrog'&&state.lords?.balrog?.status==='in-play'&&state.lords.balrog.active&&(!army||(army.attachedCharacters||[]).includes('Balrog'));
}
function balrogRecommendation(){
 const c=state.lords?.balrog;if(!c?.active||c.status!=='in-play')return null;
 const a=state.armies.find(x=>x.side==='shadow'&&fpArmyUnits(x)>0&&(x.attachedCharacters||[]).includes('Balrog'));
 if(a){
  const t=quellerTargetSelection(a),m=movementEvaluation(a,t);
  if(m&&['ready','needs-check','split-required'].includes(m.status)&&['move','split-move','attack'].includes(m.action)&&areAdjacentRegions(a.region,m.nextRegion)&&(!m.action.includes('attack')||classificationForArmy(a,m.nextRegion)?.aggressive)){
   const action={...motionAction(a,t,m),balrogArmy:true};
   if(!choiceRejected(action,'Balrog')&&(m.action==='attack'||QuellerEngine.validateArmyArrival({army:a,occupants:state.armies.filter(x=>x.id!==a.id&&x.region===m.nextRegion),movingUnits:m.action==='split-move'?m.splitDecision?.movingUnits:a.units,fromSiege:state.regionStatus?.[a.region]?.siege,toSiege:state.regionStatus?.[m.nextRegion]?.siege}).ok))return action;
  }
 }
 return namedPlacement('Balrog',{force:true});
}
function characterPlanValidation(moves,d){
 const fail=reason=>({ok:false,reason});
 if(!d||!state.dice.includes(d)||!primaryActionAllowed()||!moves?.length||M().partial(state)||(!isCharacterMoveDie(d)&&!isBalrogArmyDie(d)))return fail('No compatible unused Character or active Balrog result.');
 if(isBalrogArmyDie(d)&&(moves.length!==1||moves[0].name!=='Balrog'))return fail('Use Balrog permits only the Balrog itself or its led army.');
 const named=new Set(),out=new Map();
 for(const m of moves){
  const destination=m.armyId?state.armies.find(a=>a.id===m.armyId&&a.side==='shadow'&&a.region===m.to):null;
  if(m.armyId&&!destination)return fail('Destination army changed. Select the action again.');
  if(m.name==='Nazgûl'){
   const a=state.armies.find(a=>a.id===m.sourceId&&a.side==='shadow'&&a.region===m.from);
   if(!a||!Number.isInteger(m.count)||m.count<1||m.armyId===a.id)return fail('Invalid Nazgûl source or quantity.');
   if(m.from!==m.to&&!shadowCharacterPath(m.name,m.from,m.to))return fail('That Nazgûl destination is not legal.');
   const sum=(out.get(a.id)||0)+m.count;if(sum>Number(a.units?.nazgul||0))return fail('Too many Nazgûl selected.');out.set(a.id,sum);
  }else{
   const c=characterRecord(m.name);
   if(named.has(m.name)||!trackedShadowNames().includes(m.name)||c?.status!=='in-play'||c.location!==m.from||!shadowCharacterPath(m.name,m.from,m.to))return fail('The minion or its route is no longer legal.');
   named.add(m.name);
  }
 }
 return {ok:true};
}
function commitCharacterMoves(moves,d){
 const legal=characterPlanValidation(moves,d);if(!legal.ok)return legal;
 // Withdraw all selected figures, then place them. A single die pays for the entire sequence.
 for(const m of moves)if(m.name==='Nazgûl')state.armies.find(a=>a.id===m.sourceId).units.nazgul-=m.count;
 else for(const a of state.armies){if(a.attachedCharacters?.includes(m.name)){a.attachedCharacters=a.attachedCharacters.filter(n=>n!==m.name);delete a.valueData;}}
 for(const m of moves){
  let a=m.armyId?state.armies.find(a=>a.id===m.armyId):state.armies.filter(a=>a.side==='shadow'&&a.region===m.to).find(a=>fpArmyUnits(a)>0)||state.armies.find(a=>a.side==='shadow'&&a.region===m.to&&!fpArmyUnits(a));
  if(m.name==='Nazgûl'){
   if(!a){a={id:crypto.randomUUID(),side:'shadow',region:m.to,nation:'Sauron',nations:['Sauron'],units:emptyUnits(),attachedCharacters:[]};state.armies.push(a);}
   a.units.nazgul=Number(a.units.nazgul||0)+m.count;delete a.valueData;
  }else{
   const c=characterRecord(m.name);c.location=m.to;delete c.attachedTo;
   if(a&&fpArmyUnits(a)>0){a.attachedCharacters=[...new Set([...(a.attachedCharacters||[]),m.name])];relocateCharacter(m.name,a);delete a.valueData;}
  }
 }
 const withdrawn=new Set(moves.filter(m=>m.name==='Nazgûl').map(m=>m.sourceId));state.armies=state.armies.filter(a=>!withdrawn.has(a.id)||fpArmyUnits(a)>0||Object.values(a.units||{}).some(v=>Number(v)>0)||(a.attachedCharacters||[]).length);
 mapSelectedRegion=moves[0].to;mapSelectedArmy=state.armies.find(a=>a.side==='shadow'&&a.region===mapSelectedRegion)?.id||null;mapSheetClosed=false;
 return {ok:true};
}
let shadowCharDraft=null,shadowRepairName=null;
function characterOverrideButton(){return primaryActionAllowed()&&state.dice.some(d=>isCharacterMoveDie(d)||isBalrogArmyDie(d))?'<button class="secondary full" id="override-shadow-character">Reposition minions / Nazgûl</button>'+ (trackedShadowNames().some(n=>characterRecord(n)?.status==='in-play'&&!mapRegion(characterRecord(n).location))?'<button class="secondary full" data-tab="characters">Confirm missing minion locations</button>':''):'';}
function shadowLocationRepairHTML(){
 const names=trackedShadowNames().filter(n=>characterRecord(n)?.status==='in-play');
 if(!names.length)return '';
 return '<details class="panel inset" '+(names.some(n=>!mapRegion(characterRecord(n).location))?'open':'')+'><summary>Shadow character positions</summary>'+names.map((n,i)=>'<div class="counterline"><span>'+esc(n)+' · '+esc(characterRecord(n).location||'Location needed')+'</span><button class="secondary" id="repair-shadow-location-'+i+'" '+(fixedShadowMinion(n)?'disabled':'')+'>Correct</button></div>').join('')+'</details>';
}
function shadowLocationRepairModalHTML(){
 const n=shadowRepairName,c=characterRecord(n);if(!c)return '';
 return '<div class="modal-bg"><section class="modal"><div class="modal-head"><h2>Locate '+esc(n)+'</h2><button class="quiet" id="close">Close</button></div><p>Record the actual physical position; this does not spend an action die.</p><label class="field">Region<select id="repair-shadow-region"><option value="">Select region</option>'+mapRegions.map(r=>'<option value="'+esc(r.name)+'" '+(r.name===c.location?'selected':'')+'>'+esc(r.name)+'</option>').join('')+'</select></label><button class="primary full" id="repair-shadow-confirm">Save location</button></section></div>';
}
function characterManualOptions(){
 const d=shadowCharDraft;if(!d)return {};
 const dice=state.dice.filter(x=>isCharacterMoveDie(x)||isBalrogArmyDie(x)),die=dice.find(x=>x.id===d.dieId)||dice[0];
 const names=trackedShadowNames().filter(n=>characterRecord(n)?.status==='in-play'&&mapRegion(characterRecord(n).location)&&shadowCharacterLevel(n)>0&&(!isBalrogArmyDie(die)||n==='Balrog'));
 const naz= !isBalrogArmyDie(die)?state.armies.filter(a=>a.side==='shadow'&&Number(a.units?.nazgul)>0):[];
 const sources=[...names.map(n=>({key:n,name:n,from:characterRecord(n).location,count:1})),...naz.map(a=>({key:a.id,name:'Nazgûl',sourceId:a.id,from:a.region,count:Number(a.units.nazgul)}))];
 const src=sources.find(x=>x.key===d.source);
 const targets=src?mapRegions.filter(r=>shadowCharacterPath(src.name,src.from,r.name)):[];
 return {dice,die,sources,src,targets};
}
function shadowCharacterOverrideHTML(){
 const d=shadowCharDraft;if(!d)return '';
 const {dice,die,sources,src,targets}=characterManualOptions();
 const select=(id,list,selected)=>'<select id="'+id+'"><option value="">Choose</option>'+list.map(x=>'<option value="'+esc(x.key)+'" '+(selected===x.key?'selected':'')+'>'+esc(x.label)+'</option>').join('')+'</select>';
 const map=src&&d.to?locatorMapHTML(src.from,d.to,[src.from,d.to]).replace(/^<button[^>]*>/,'<div class="locator-map">').replace(/<\/button>$/,'</div>'):'';
 const proposed=d.moves||[];
 return '<div class="modal-bg"><section class="modal"><div class="modal-head"><h2>Reposition Shadow leadership</h2><button id="close" class="quiet">Close</button></div><label class="field">Action die'+select('manual-character-die',dice.map(x=>({key:x.id,label:x.symbol+' · '+x.kind})),die?.id)+'</label><label class="field">Figure / region'+select('manual-character-source',sources.map(x=>({key:x.key,label:x.name+' · '+x.from+(x.name==='Nazgûl'?' ('+x.count+')':'')})),d.source)+'</label>'+(src?'<label class="field">Destination'+select('manual-character-target',targets.map(r=>({key:r.name,label:r.name})),d.to)+'</label>'+(src.name==='Nazgûl'?'<label class="field">Nazgûl to move<input type="number" min="1" max="'+src.count+'" id="manual-character-count" value="'+(d.count||1)+'"></label>':'')+map+'<button class="secondary full" id="manual-character-add" '+(!d.to?'disabled':'')+'>Add movement</button>':'')+(proposed.length?'<div class="notice">'+proposed.map((m,i)=>'<div class="counterline"><span>'+esc(characterPlanDescription([m]))+'</span><button class="quiet" id="manual-character-remove-'+i+'">Remove</button></div>').join('')+'</div>':'')+'<button class="primary full" id="manual-character-confirm" '+(!proposed.length?'disabled':'')+'>Confirm physical moves &amp; spend one die</button></section></div>';
}
function bindShadowCharacters(){
 const by=id=>document.getElementById(id),on=(id,fn)=>{const el=by(id);if(el)el.onclick=()=>{if(by(id)===el)fn();};};
 on('override-shadow-character',()=>{if(!primaryActionAllowed())return;shadowCharDraft={dieId:state.dice.find(d=>isCharacterMoveDie(d)||isBalrogArmyDie(d))?.id,moves:[],source:null,to:null,count:1};modal='shadow-character-override';render();});
 const names=trackedShadowNames().filter(n=>characterRecord(n)?.status==='in-play');
 names.forEach((n,i)=>on('repair-shadow-location-'+i,()=>{if(fixedShadowMinion(n)||state.activeBattle?.combatVersion===1)return;shadowRepairName=n;modal='shadow-location-repair';render();}));
 on('repair-shadow-confirm',()=>{if(modal!=='shadow-location-repair'||!mapRegion(by('repair-shadow-region')?.value))return;const n=shadowRepairName,c=characterRecord(n),r=by('repair-shadow-region').value;if(!c||fixedShadowMinion(n))return;for(const a of state.armies)if(a.attachedCharacters?.includes(n)){a.attachedCharacters=a.attachedCharacters.filter(x=>x!==n);delete a.valueData;}c.location=r;delete c.attachedTo;modal=null;shadowRepairName=null;save();render();});
 const d=shadowCharDraft;if(modal!=='shadow-character-override'||!d)return;
 const live=()=>modal==='shadow-character-override'&&shadowCharDraft===d&&primaryActionAllowed();
 for(const [id,key] of [['manual-character-die','dieId'],['manual-character-source','source'],['manual-character-target','to']])if(by(id))by(id).onchange=()=>{if(!live())return;d[key]=by(id).value;if(key==='dieId'){d.moves=[];d.source=null;}if(key!=='to'){d.to=null;d.count=1;}render();};
 if(by('manual-character-count'))by('manual-character-count').onchange=()=>{d.count=Number(by('manual-character-count').value);};
 on('manual-character-add',()=>{if(!live())return;const {die,src,targets}=characterManualOptions(),to=d.to;if(!src||!targets.some(x=>x.name===to))return;const dest=state.armies.filter(a=>a.side==='shadow'&&a.region===to&&fpArmyUnits(a)>0);if(dest.length>1)return alert('More than one army in that region. Reconcile the army records first.');const move={name:src.name,from:src.from,to,sourceId:src.sourceId,armyId:dest[0]?.id||null,count:src.name==='Nazgûl'?Number(by('manual-character-count')?.value||d.count):1};const proposed=[...d.moves,move],v=characterPlanValidation(proposed,die);if(!v.ok)return alert(v.reason);d.moves=proposed;d.source=null;d.to=null;d.count=1;render();});
 d.moves.forEach((_,i)=>on('manual-character-remove-'+i,()=>{if(live()){d.moves.splice(i,1);render();}}));
 on('manual-character-confirm',()=>{if(!live()||!confirm('Confirm all listed movements have been made on the physical board?'))return;const {die}=characterManualOptions(),v=commitCharacterMoves(d.moves,die);if(!v.ok)return alert(v.reason);die.used=true;die.committedAction='character-move';recordPrimaryAction({label:characterPlanDescription(d.moves)},die,'Character');shadowCharDraft=null;modal=null;routeAfterShadowAction();});
}

function combineCharacterPlacement(first,includeNazgul=false){
 if(!first)return null;
 const moves=[...first.characterMoves];
 if(includeNazgul){const nz=nazgulPlacement({force:true,priorMoves:moves});if(nz)moves.push(...nz.characterMoves);}
 const mouth=!moves.some(m=>m.name==='Mouth of Sauron')?namedPlacement('Mouth of Sauron',{priorMoves:moves}):null;
 if(mouth)moves.push(...mouth.characterMoves);
 return charAction(moves,first.reason+(moves.length>first.characterMoves.length?' · Resolve additional eligible leadership placements using the same Character die.':''),{characterName:first.characterName,fellowship:first.fellowship})||first;
}
function stage5CharacterFlow(){
 let aggressiveAttackAction=null;
 for(const a of state.armies.filter(a=>a.side==='shadow'&&fpArmyUnits(a)>0)){
  const t=quellerTargetSelection(a);if(!t?.target)continue;const m=movementEvaluation(a,t);if(m?.action!=='attack'||m.distance!==1||m.blockingAttack)continue;
  const p=quellerArmyRecordProfile(a),c=classificationForArmy(a,t.target.region),units=(p?.regular||0)+(p?.elite||0),maxLeadership=Math.min(5,units),hasWK=(a.attachedCharacters||[]).includes('Witch-king');
  if(c?.aggressive&&(hasWK||Number(p?.knownLeadership)>=maxLeadership)){const candidate={status:'recommended',action:'attack',armyId:a.id,origin:a.region,target:t.target.region,label:`Attack ${t.target.region} with the aggressive army at ${a.region}`,reason:'Character flowchart: an aggressive army is adjacent and contains the Witch-king or maximum usable leadership.'};if(!choiceRejected(candidate,'Character')){aggressiveAttackAction=candidate;break;}}
 }
 let ledMoveAction=null;
 if(!aggressiveAttackAction)for(const a of state.armies.filter(a=>a.side==='shadow'&&fpArmyUnits(a)>0)){
  const t=quellerTargetSelection(a);if(!t?.target)continue;
  const p=quellerArmyRecordProfile(a),c=classificationForArmy(a,t.target.region),m=movementEvaluation(a,t);
  if(!(c?.mobile||m?.blockingAttack)||!(p?.knownLeadership>0)||!m||!['ready','needs-check','split-required'].includes(m.status))continue;
  if(m.action==='attack'&&!m.blockingAttack&&!c.aggressive)continue;
  if(!['move','split-move','attack'].includes(m.action)||m.action!=='attack'&&!(p.mobileLeadership>0))continue;
  if(m.action!=='attack'&&!QuellerEngine.validateArmyArrival({army:a,occupants:state.armies.filter(x=>x.id!==a.id&&x.region===m.nextRegion),movingUnits:m.action==='split-move'?m.splitDecision?.movingUnits:a.units,fromSiege:state.regionStatus?.[a.region]?.siege,toSiege:state.regionStatus?.[m.nextRegion]?.siege}).ok)continue;
  const candidate=motionAction(a,t,m);if(!choiceRejected(candidate,'Character')){ledMoveAction=candidate;break;}
 }
 const witchKingAction=stage5WitchKingPlacement();
 const nazgul=aggressiveAttackAction||ledMoveAction||witchKingAction?null:combineCharacterPlacement(nazgulPlacement());
 const mouth=aggressiveAttackAction||ledMoveAction||witchKingAction||nazgul?null:namedPlacement('Mouth of Sauron');
 const extended=aggressiveAttackAction||ledMoveAction||witchKingAction||nazgul||mouth?null:['Balrog','Gothmog',...Object.keys(kingsChieftainDefs)].map(n=>namedPlacement(n)).find(Boolean);
 return QuellerEngine.evaluateCharacterFlow({aggressiveAttackAction,ledMoveAction,witchKingAction,nazgulFellowshipAction:nazgul?.fellowship? nazgul:null,nazgulMobileAction:nazgul&&!nazgul.fellowship?nazgul:null,mouthAction:mouth||extended});
}
function stage5WitchKingPlacement(){
 if(choiceRejected({characterName:'Witch-king'},'Character'))return null;
 const wk=state.characters?.['Witch-king'];if(wk?.status!=='in-play')return null;
 const attached=state.armies.find(a=>(a.attachedCharacters||[]).includes('Witch-king'));
 if(attached&&classificationForArmy(attached,quellerTargetSelection(attached)?.target?.region)?.mobile)return null;
 if(!mapRegion(wk.location))return null;
 return combineCharacterPlacement(namedPlacement('Witch-king',{witchKing:true}),true);
}

// v1.27: recommendation and confirmation share the same legality engine.
const M=()=>window.MusterEngine;
function syncMusterSettlements(){
 state.regionStatus=state.regionStatus||{};
 for(const [r,[nation,kind]] of Object.entries(M().settlements)){
  const rs=state.regionStatus[r]||(state.regionStatus[r]={});
  if(!rs.settlementType||rs.settlementType==='unknown')rs.settlementType=kind;
  if(!rs.initialOwner)rs.initialOwner='shadow';
  if(!rs.owner)rs.owner='shadow';
  if(!rs.siege)rs.siege='none';
 }
}

let musterDraft=null,musterFlowCache=null;
function musterDieDecision(mode='normal'){
 const d=M().availableDice(state,mode)[0];
 return d?{selectedDieId:d.id,selectedKind:d.kind,selectedSymbol:d.symbol,reasonCode:'muster-legal-result',reason:'Unused Muster-compatible result; dedicated faces before dual-use and Wild fallback.'}:{selectedDieId:null};
}
function musterThreatened(region){
 const g=shadowGarrisonProfile(region),gv=g?.value||0;
 if(region==='Orthanc'&&calculateThreatRegions().regions.has('Orthanc'))return true;
 return state.armies.some(a=>{
  if(a.side!=='free-peoples'||regionDistance(a.region,region,2)>2||!armyNationList(a).some(n=>{const p=nationPoliticalStatus(n);return p?.status==='active'||Number(p?.position)===3;}))return false;
  const p=quellerArmyRecordProfile(a);return p&&!p.isGarrison&&p.base>gv;
 });
}
function musterPickPlacements(primary,firstType='elite',secondType='regular',seed='',allowedFirst=null){
 const order=(t)=>{const a=['elite','regular','nazgul'],i=a.indexOf(t);return [...a.slice(i),...a.slice(0,i)];};
 const tie=r=>[...(seed+r)].reduce((h,c)=>(Math.imul(h,31)+c.charCodeAt(0))>>>0,0);
 const choose=(origin,wanted,exclude=[],second=false,used=null)=>{
  const choices=order(wanted).filter(t=>!second||t!=='elite').flatMap((t,rank)=>M().legalPlacements(state,t).filter(p=>!exclude.includes(p.region)&&(!used||used.nation!==p.nation||used.type!==p.type||p.reserve.max>=2)).map(p=>({...p,rank})));
  choices.sort((a,b)=>regionDistance(origin,a.region)-regionDistance(origin,b.region)||a.rank-b.rank||tie(a.region)-tie(b.region)||a.region.localeCompare(b.region));
  return choices;
 };
 for(const first of choose(primary,firstType)){
  if(allowedFirst&&!allowedFirst.includes(first.region))continue;
  const seconds=first.type==='elite'?[null]:[...choose(first.region,secondType,[first.region],true,first),null];
  for(const second of seconds){const placements=[first,second].filter(Boolean).map(p=>({type:p.type,region:p.region}));if(!choiceRejected({mode:'recruit',placements},'Muster'))return placements;}
 }
 return [];
}

function musterRecruitRecommendation(die,threatOnly=false){
 const legal=Object.keys(M().settlements).filter(r=>M().types.some(t=>M().placement(state,r,t).ok));
 if(!legal.length)return null;
 const threatened=legal.filter(r=>M().settlements[r][1]==='stronghold'&&musterThreatened(r));
 if(threatOnly&&!threatened.length)return null;
 let primary=threatened[0],reason=primary?'Reinforce a threatened Shadow stronghold.':'',first='elite',second='regular';
 if(!primary){
  const f=state.fellowship;
  // A declared/revealed known position is usable; an unknown Fellowship route is not guessed.
  if(f?.revealed&&f.location!=='Mordor Track'&&!state.armies.some(a=>a.side==='shadow'&&fpArmyUnits(a)>0&&regionDistance(a.region,f.location,1)<=1)){
   primary=legal.find(r=>regionDistance(r,f.location,1)===1);
   if(primary){first='regular';second='nazgul';reason='Fellowship adjacent to a recruiting settlement; confirm its progress is outside Mordor.';}
  }
 }
 if(!primary){
  const ranked=state.armies.filter(a=>a.side==='shadow'&&legal.includes(a.region)&&Number(a.units?.regular||0)+Number(a.units?.elite||0)>0).map(a=>{
   const t=quellerTargetSelection(a)?.target,c=classificationForArmy(a,t?.region),p=quellerArmyRecordProfile(a);
   return {region:a.region,score:c?.mobile?3:0,saruman:(a.attachedCharacters||[]).includes('Saruman')||a.region==='Orthanc'&&state.extraDice?.saruman?1:0,value:p?.base||0};
  }).sort((a,b)=>b.score-a.score||b.saruman-a.saruman||b.value-a.value);
  if(ranked.length){primary=ranked[0].region;reason='Reinforce a recorded Shadow army, prioritising mobile armies, Saruman and army value.';}
  else{
   const candidates=state.armies.filter(a=>a.side==='shadow').map(a=>quellerTargetSelection(a)?.target).filter(Boolean).sort((a,b)=>a.priority-b.priority||a.distance-b.distance);
   const target=candidates[0]?.region;
   first=(state.armies.filter(a=>a.side==='shadow').reduce((sum,a)=>sum+Number(a.units?.nazgul||0),0)<6)?'nazgul':'elite';second='nazgul';
   const suitable=legal.filter(r=>M().placement(state,r,first).ok);const sources=suitable.length?suitable:legal;
   primary=target?[...sources].sort((a,b)=>regionDistance(a,target)-regionDistance(b,target))[0]:sources[0];
   reason=target?'Recruit near the recorded target '+target+'.':'No reliable target recorded; confirm suggested settlement.';
  }
 }
 const placements=musterPickPlacements(primary,first,second,die?.id||'',threatOnly?threatened:null);
 if(!placements.length)return null;
 const v=M().voiceOptions(state);
 if(M().settlements[placements[0].region]?.[0]==='Isengard'){
  const voice=musterThreatened('Orthanc')?'voice-upgrade':'voice-recruit';
  if(v.includes(voice)&&!choiceRejected({mode:voice},'Muster'))return {mode:voice,reason:'Queller Rule 27: Voice of Saruman at the Isengard primary.',threat:!!threatened.length};
 }
 return {mode:'recruit',placements,reason,threat:!!threatened.length};
}
function recommendedMuster(die){
 if(!die)return null;
 const ok=p=>p&&!choiceRejected(p,'Muster');
 const threat=M().validDie(die,state)?musterRecruitRecommendation(die,true):null;
 if(threat?.threat&&ok(threat))return threat;
 // Published minion ordering and the previously approved expansion extension.
 if(M().lordsEligible(state,'balrog')&&M().validDie(die,state,'balrog')){
  const bonus=['elite','regular'].find(t=>M().placement(state,'Moria',t,{bonus:true}).ok)||'';
  const p={mode:'balrog',bonus,reason:'Extended Queller: deploy legal Balrog before Gothmog.'};if(ok(p))return p;
 }
 if(M().lordsEligible(state,'gothmog')&&M().validDie(die,state,'gothmog')){const p={mode:'gothmog',reason:'Extended Queller: deploy eligible Gothmog.'};if(ok(p))return p;}
 if(M().validDie(die,state,'minion'))for(const b of M().baseMinions(state))for(const region of b.regions){
  const p={mode:'minion',name:b.name,region,reason:'Muster flowchart: eligible base minion. Check timing and version before deploying.'};if(ok(p))return p;
 }
 const kc=kingsRecommendChieftain();
 if(kc.status==='recommended'&&M().validDie(die,state,'chieftain')){const p={mode:'chieftain',name:kc.name,armyId:kc.armyId,reason:kc.reason};if(ok(p))return p;}
 if(!M().validDie(die,state))return null;
 if(!M().atWar(state,'Isengard')){const p={mode:'politics',nation:'Isengard',reason:'Muster political priority: Isengard first.'};if(ok(p))return p;}
 if(state.expansions.includes('warriors')&&!Object.values(state.warriors?.factions||{}).some(f=>f.inPlay)&&Object.values(state.warriors?.factions||{}).some(f=>f.eligible)){
  const p={mode:'manual',note:'',reason:'Muster flowchart: eligible faction before remaining political advances. Figure-level faction recruitment is manual.'};if(ok(p))return p;
 }
 for(const nation of ['Sauron','Southrons & Easterlings'])if(!M().atWar(state,nation)){const p={mode:'politics',nation,reason:'Muster political priority: mobilise remaining Shadow nations.'};if(ok(p))return p;}
 const card=(state.cards||[]).find(c=>c.type==='muster'&&eventCardPlayable(c,die));
 if(card)return {mode:'manual',cardId:card.id,note:'Resolve '+card.name+' and reconcile the physical board.',reason:'Muster flowchart: playable Muster card before normal recruitment.'};
 const recruit=musterRecruitRecommendation(die);if(ok(recruit))return recruit;
 const manual={mode:'manual',note:'',reason:'No validated recruitment found; return to the action flowchart or record a legal physical effect.'};return ok(manual)?manual:null;
}

function musterTitle(p){
 if(!p)return 'No eligible Muster action';
 if(p.mode==='recruit')return p.placements.map(x=>x.type[0].toUpperCase()+x.type.slice(1)+' in '+x.region).join(' + ');
 if(p.mode==='politics')return 'Advance '+p.nation+' on the Political Track';
 if(p.mode==='voice-recruit')return 'Voice of Saruman · recruit three Regulars';
 if(p.mode==='voice-upgrade')return 'Voice of Saruman · upgrade two Regulars';
 if(p.mode==='balrog')return 'Muster Balrog'+(p.bonus?' + '+p.bonus+' in Moria':'');
 if(p.mode==='gothmog')return 'Muster Gothmog in Minas Morgul';
 if(p.mode==='minion'||p.mode==='chieftain')return 'Deploy '+p.name;
 return p.cardId?'Play Muster card':'Resolve physical Muster effect';
}
function openMuster(dieId,forcedMode=null){if(state.pendingRecommendedPhysical||XE()?.pendingAttempt(state))return;
 if(state.activeBattle?.combatVersion===1)return alert('Finish the active battle before using another die.');
 if(managedCardsBlocked())return alert('Resolve the required Shadow card draw/discard first.');
 const die=state.dice.find(d=>d.id===dieId);
 if(!M().validDie(die,state,forcedMode==='chieftain'?'chieftain':'normal')&&!(kingsRecommendChieftain().status==='recommended'&&M().validDie(die,state,'chieftain')))return alert('No usable Muster result, or an Army action is still in progress.');
 const rec=recommendedMuster(die);
 musterDraft={...(rec||{mode:'manual'}),dieId,reason:rec?.reason||'',recommended:rec};
 if(forcedMode&&forcedMode!==musterDraft.mode){
  if(forcedMode==='balrog')Object.assign(musterDraft,{mode:forcedMode,bonus:['elite','regular'].find(t=>M().placement(state,'Moria',t,{bonus:true}).ok)||''});
  else if(forcedMode==='chieftain'){const k=kingsRecommendChieftain();Object.assign(musterDraft,{mode:forcedMode,name:k.name,armyId:k.armyId});}
  else musterDraft.mode=forcedMode;
 }
 modal='muster';render();
}
function musterModes(die){
 const m=[];
 if(M().validDie(die,state)){
  if(M().types.some(t=>M().legalPlacements(state,t).length))m.push(['recruit','Recruit figures']);
  if(M().nations.some(n=>!M().atWar(state,n)))m.push(['politics','Advance political track']);
  for(const v of M().voiceOptions(state))m.push([v,v==='voice-recruit'?'Voice of Saruman · recruit':'Voice of Saruman · upgrade']);
  if(M().lordsEligible(state,'balrog'))m.push(['balrog','Deploy Balrog']);
  if(M().lordsEligible(state,'gothmog'))m.push(['gothmog','Deploy Gothmog']);
  if(M().baseMinions(state).length)m.push(['minion','Deploy base-game minion']);
  m.push(['manual','Card / other physical effect']);
 }
 if(M().validDie(die,state,'chieftain')&&kingsRecommendChieftain().status==='recommended')m.push(['chieftain','Deploy Dark Chieftain']);
 return m;
}
function musterSelect(id,items,value){return '<select id="'+id+'">'+items.map(([v,label])=>'<option value="'+esc(v)+'" '+(v===value?'selected':'')+'>'+esc(label)+'</option>').join('')+'</select>';}
function musterFigureOptions(secondary=false){
 return M().types.filter(t=>!secondary||t!=='elite').flatMap(t=>M().legalPlacements(state,t).map(p=>[p.region+'|'+t,p.region+' — '+(t==='nazgul'?'Nazgûl':t)+' ('+(p.reserve.exact?p.reserve.max:p.reserve.min+'–'+p.reserve.max)+' in reserve'+(p.army?' · reinforce':' · new record')+')']));
}
function musterModalHTML(){
 const p=musterDraft||{},d=state.dice.find(d=>d.id===p.dieId),modes=musterModes(d);
 const opts=modes.map(x=>x[0]);if(!opts.includes(p.mode))p.mode=opts[0]||'';
 let body='';
 if(p.mode==='recruit'){
  const rec=p.placements?.length?p.placements:musterRecruitRecommendation(d)?.placements||[];
  const key=x=>x?x.region+'|'+x.type:'';
  const f=musterFigureOptions(),a=key(rec[0])||f[0]?.[0],second=key(rec[1]);
  body='<label class="field">Primary figure'+musterSelect('muster-first',f,a)+'</label><label class="field" id="muster-second-wrap">Secondary figure'+musterSelect('muster-second',[['','No second figure'],...musterFigureOptions(true)],second)+'</label><small class="muted">One Elite, or up to two Regular/Nazgûl in separate legal settlements. If a recommended figure is unavailable, select the next legal type.</small>';
 }else if(p.mode==='politics'){
  body='<label class="field">Nation'+musterSelect('muster-nation',M().nations.filter(n=>!M().atWar(state,n)).map(n=>[n,n+' · '+politicalPositionNames[state.politicalStatus[n].position]]),p.nation)+'</label>';
 }else if(p.mode==='balrog'){
  body='<p>Place inactive Balrog in Moria. Elves and Dwarves advance one step; the special die joins next turn.</p><label class="field">Optional extra Sauron figure in Moria'+musterSelect('muster-bonus',[['','No extra figure'],...['elite','regular'].filter(t=>M().placement(state,'Moria',t,{bonus:true}).ok).map(t=>[t,t])],p.bonus||'')+'</label>';
 }else if(p.mode==='gothmog')body='<p>Place Gothmog in Minas Morgul; his Lesser Minion die joins next turn. Confirm the Witch-king Black Captain is not in play.</p>';
 else if(p.mode==='voice-recruit')body='<p>Recruit one Isengard Regular in Orthanc, North Dunland and South Dunland.</p>';
 else if(p.mode==='voice-upgrade')body='<p>Replace two Isengard Regulars in Orthanc with two Isengard Elites. Confirm both Regulars are Isengard figures.</p>';
 else if(p.mode==='minion'){
  const bs=M().baseMinions(state),b=bs.find(b=>b.name===p.name)||bs[0];p.name=b.name;
  body='<label class="field">Base-game minion'+musterSelect('muster-minion',bs.map(b=>[b.name,b.name]),b.name)+'</label><label class="field">Placement'+musterSelect('muster-minion-region',b.regions.map(r=>[r,r]),p.region)+'</label><p class="muted">Check the base character version, legal placement and Queller timing before confirming deployment.</p>';
 }else if(p.mode==='chieftain'){
  const kc=kingsRecommendChieftain();p.name=kc.name;p.armyId=kc.armyId;body='<p>'+esc(kc.display)+' → '+esc(kc.region)+'</p><p class="muted">Confirm the selected army contains a unit of the required nation; the Ruler die joins next turn.</p>';
 }else if(p.mode==='manual'){
  body='<div class="notice warning">Resolve the effect and update the board before confirming.</div><label class="field">Playable Muster card (optional)'+musterSelect('muster-card',[['','No tracked card'],...(state.cards||[]).filter(c=>c.type==='muster'&&eventCardPlayable(c,d)&&(!state.cardDecks||c.onTable!==null)).map(c=>[c.id,c.name])],p.cardId||'')+'</label><label class="field">What happened?<input id="muster-note" value="'+esc(p.note||'')+'" placeholder="Record physical effect"></label>';
 }
 if(p.mode==='manual'&&state.cardDecks&&ER())body='<div class="notice">For a tracked Event card, use card resolution to see its instructions and apply the effect.</div><button class="secondary full" id="muster-open-card">Resolve Muster Event card</button><label class="field">Other physical effect<input id="muster-note" value="'+esc(p.note||'')+'"></label>';
 const reserves=Object.entries(M().caps).map(([N,types])=>'<div class="counterline"><span>'+esc(N)+'</span><strong>'+Object.keys(types).map(t=>{const r=M().reserve(state,N,t);return (r.exact?r.max:r.min+'–'+r.max)+' '+(t==='nazgul'?'N':t==='elite'?'E':'R');}).join(' · ')+'</strong></div>').join('');
 return '<div class="modal-bg" id="modal-bg"><section class="modal muster-modal"><div class="modal-head"><div><p class="eyebrow">SHADOW ACTION</p><h2>Resolve Muster</h2></div><button class="quiet" id="close">Close</button></div><div class="notice"><strong>'+esc(d?.symbol||'Unavailable')+' · '+esc(d?.kindLabel||d?.kind||'')+'</strong><br>'+esc(musterTitle(p.recommended))+'<br><small>'+esc(p.reason||'')+'</small></div><div id="muster-form"><div id="muster-error" class="notice warning hidden" role="alert"></div><label class="field">Action'+musterSelect('muster-mode',modes,p.mode)+'</label>'+body+'<details><summary>Available reinforcements</summary>'+reserves+'<small class="muted">Ranges mean mixed or unidentified national units. Verify the physical reserve; no separate counter to maintain.</small></details><div class="modal-actions"><button class="secondary" id="cancel-muster">Cancel</button><button class="primary" id="apply-muster" '+(!modes.length?'disabled':'')+'>Apply &amp; spend die</button></div>'+skipButton('skip-muster-form')+'</div><div id="muster-confirm-panel" class="muster-confirm-panel hidden" role="group" aria-labelledby="muster-confirm-title"><h3 id="muster-confirm-title">Confirm Muster action</h3><p id="muster-confirm-summary" class="notice"></p><p>Does the physical board state match this action, is it legal, and are any required figures available?</p><p id="muster-confirm-timing" class="notice hidden">For this minion, also confirm the base character version, legal placement and Queller timing: if FP has Will of the West, no minion has entered and Gandalf the White has not entered, save Muster until the last die.</p><div class="muster-confirm-actions"><button type="button" class="secondary" id="muster-no">No</button><button type="button" class="primary" id="muster-yes">Yes</button></div>'+skipButton('skip-muster-confirm')+'<small class="muted">Yes applies the action and spends the die. No returns to your selections.</small></div></section></div>';
}
function bindMuster(){
 const by=id=>document.getElementById(id);
 if(modal!=='muster')return;
 if(by('muster-open-card'))by('muster-open-card').onclick=()=>{recommendedCardMode=null;cardDieId=musterDraft.dieId;modal='card-action';musterDraft=null;render();};
 const first=by('muster-first'),second=by('muster-second');
 const adjust=()=>{
  if(!first||!second)return;
  const [r,t]=first.value.split('|');by('muster-second-wrap').classList.toggle('hidden',t==='elite');
  for(const o of second.options)o.disabled=!!o.value&&o.value.split('|')[0]===r;
  if(t==='elite'||second.selectedOptions[0]?.disabled)second.value='';
 };
 if(first){first.onchange=adjust;adjust();}
 if(by('muster-mode'))by('muster-mode').onchange=()=>{musterDraft.mode=by('muster-mode').value;render();};
 if(by('muster-minion'))by('muster-minion').onchange=()=>{musterDraft.name=by('muster-minion').value;musterDraft.region='';render();};
 if(by('cancel-muster'))by('cancel-muster').onclick=()=>{modal=null;musterDraft=null;render();};
 // Keep the current form in the DOM so No preserves every selection.
 // The pending plan is local to this rendered prompt and only Yes can commit it.
 const draft=musterDraft;
 const form=by('muster-form'),panel=by('muster-confirm-panel'),applyButton=by('apply-muster');
 let pending=null;
 const current=()=>modal==='muster'&&musterDraft===draft&&by('muster-form')===form;
 const showForm=()=>{pending=null;panel.classList.add('hidden');form.classList.remove('hidden');applyButton.focus?.();};
 const readPlan=()=>{
  const value=id=>by(id)?.value||'',p={...draft,mode:value('muster-mode'),confirmed:false};
  if(p.mode==='recruit')p.placements=[value('muster-first'),value('muster-second')].filter(Boolean).map(s=>{const [region,type]=s.split('|');return {region,type};});
  if(p.mode==='politics')p.nation=value('muster-nation');
  if(p.mode==='balrog')p.bonus=value('muster-bonus');
  if(p.mode==='minion'){p.name=value('muster-minion');p.region=value('muster-minion-region');p.minionTimingConfirmed=false;}
  if(p.mode==='manual'){p.note=value('muster-note');p.cardId=value('muster-card');}
  return p;
 };
 if(applyButton)applyButton.onclick=()=>{
  if(!current()||!draft||pending)return;
  const p=readPlan();pending=p;
  by('muster-error').classList.add('hidden');
  by('muster-confirm-summary').textContent=musterTitle(p)+(p.mode==='minion'?' in '+p.region:'');
  by('muster-confirm-timing').classList.toggle('hidden',p.mode!=='minion');
  form.classList.add('hidden');panel.classList.remove('hidden');panel.scrollIntoView?.({block:'nearest'});by('muster-no').focus?.();
 };
 const skipForm=by('skip-muster-form'),skipConfirm=by('skip-muster-confirm');
 if(skipForm)skipForm.onclick=()=>{if(by('skip-muster-form')===skipForm&&current()&&!pending){const p=readPlan();if(p.mode==='manual'&&!p.cardId&&draft.recommended?.cardId)p.cardId=draft.recommended.cardId;nextChoice(p,'Muster');}};
 if(skipConfirm)skipConfirm.onclick=()=>{if(by('skip-muster-confirm')===skipConfirm&&current()&&pending){const p={...pending};if(p.mode==='manual'&&!p.cardId&&draft.recommended?.cardId)p.cardId=draft.recommended.cardId;nextChoice(p,'Muster');}};
 if(by('muster-no'))by('muster-no').onclick=()=>{if(current()&&pending)showForm();};
 if(by('muster-yes'))by('muster-yes').onclick=()=>{
  if(!current()||!pending)return;
  const p={...pending,confirmed:true,minionTimingConfirmed:pending.mode==='minion'};
  pending=null;
  const r=M().execute(state,p,()=>crypto.randomUUID());
  if(!r.ok){showForm();const e=by('muster-error');e.textContent=r.reason;e.classList.remove('hidden');return;}
  // One atomic state replacement; close before transitioning, preventing duplicate taps.
  state=r.state;syncDerivedState();modal=null;musterDraft=null;if(r.region){mapSelectedRegion=r.region;mapSelectedArmy=r.armyId;mapSheetClosed=false;}
  routeAfterShadowAction();
 };
}

function stage5MusterFlow(){
 if(musterFlowCache)return musterFlowCache;
 const candidates=[...M().availableDice(state),...(kingsRecommendChieftain().status==='recommended'?M().availableDice(state,'chieftain'):[])];
 let entry=null;for(const die of candidates){const p= recommendedMuster(die);if(p){entry={d:die,p};break;}}const d=entry?.d;
 if(!d)return {flowchart:'Muster',status:'none',reasonCode:'no-die',reason:'No usable Muster result or an Army action is unfinished.'};
 const p=entry.p;
 if(!p)return {flowchart:'Muster',status:'none',reasonCode:'phase5-return',reason:'No legal Muster branch resolved.'};
 return musterFlowCache={flowchart:'Muster',status:'recommended',label:p.cardId?'Play '+(state.cards.find(c=>c.id===p.cardId)?.name||'Muster card'):musterTitle(p),reason:p.reason,reasonCode:p.threat?'threat-muster':['minion','balrog','gothmog','chieftain'].includes(p.mode)?'recruit-minion':p.mode==='politics'?'politics':'normal-muster',musterMode:p.mode,musterPlan:p,dieId:d.id};
}
function stage5EventFlow(){if(state.cardDecks){
 const available=state.dice.filter(d=>QuellerEngine.countUnusedActionDice([d])>0),match=QuellerEngine.selectNextActionDie({availableDice:available,requestedFlowchart:'Event'});
 const dice=available.filter(d=>cardActionAvailable(d)&&(d.symbol==='Event'||d.symbol==='Card Draw')).sort((a,b)=>Number(b.id===match.selectedDieId)-Number(a.id===match.selectedDieId));
 for(const die of dice){const r=managedEventPreview(die);if(r?.status==='recommended'&&!choiceRejected(r,'Event'))return r;}
 return {status:'none',reason:'No eligible Event or Card Draw choice for the remaining dice.'};
 }return QuellerEngine.evaluateEventFlow({hand:state.cards||[],handLimit:state.cardHandLimit||6,usingEventDie:state.dice.some(d=>!d.used&&['Event','Card Draw'].includes(d.symbol)),usingWarriors:state.expansions.includes('warriors')});}
function warriorsFactionCounts(){const cards=(state.cards||[]).filter(c=>c.type==='faction');return warriorsFactionDefs.map(name=>{const inHand=cards.filter(c=>c.faction===name),onTable=state.cardDecks?.table?.filter(c=>c.faction===name)||[],w=state.warriors?.factions?.[name]||{};return {name,inPlay:!!w.inPlay,eligible:!!w.eligible,preferredCardCount:inHand.filter(c=>c.preferred).length+(state.cardDecks?onTable.filter(c=>CE().pref(c,state.strategy)===true).length:Number(w.preferredCardsInPlay||0)),totalCardCount:inHand.length+(state.cardDecks?onTable.length:Number(w.cardsInPlay||0))};});}
function warriorsFactionContext(die=null){return {factionCards:(state.cards||[]).filter(c=>c.type==='faction').map(c=>({...c,playable:eventCardPlayable(c,die),preferred:state.cardDecks?cardPriority(c):c.preferred})),blackSailsOnTable:state.cardDecks?state.cardDecks.table.some(c=>c.id==='warriors:faction:3'):!!state.warriors?.blackSailsOnTable,corsairsInPlay:!!state.warriors?.factions?.['Corsairs of Umbar']?.inPlay,corsairsCanMoveToSiege:!!state.warriors?.corsairsCanMoveToSiege&&!choiceRejected({action:'move-corsairs'},'Faction'),handCount:state.cardDecks?CE().hand(state,'faction').length:(state.cards||[]).length,handLimit:state.cardDecks?4:Number(state.cardHandLimit)||6,factions:warriorsFactionCounts().map(f=>({...f,eligible:f.eligible&&!choiceRejected({action:'bring-faction-into-play',faction:f.name},'Faction')}))};}
function stage5FactionFlow(modeOverride=null,selectedDie=null){
 if(!state.expansions.includes('warriors'))return {flowchart:'Faction',reasonCode:'not-enabled',status:'none',reason:'Warriors of Middle-earth is not enabled.'};
 const die=selectedDie||state.dice.find(d=>!d.used&&!d.discarded&&d.kind==='faction'),sym=String(die?.symbol||'');
 if(modeOverride&&state.cardDecks&&ES()&&(!die||!sym.includes({'play-event':'Play','draw-event':'Draw',recruit:'Recruit'}[modeOverride]||'__none__')))return {flowchart:'Faction',status:'none',reason:'No matching Faction die result.'};
 if(modeOverride&&state.cardDecks&&ES()&&die&&((modeOverride==='play-event'&&sym.includes('Play'))||(modeOverride==='draw-event'&&sym.includes('Draw')))){const r=managedSelection(die);if(r?.status==='recommended'){if((modeOverride==='play-event'&&r.action==='draw-faction-event')||(modeOverride==='draw-event'&&r.action!=='draw-faction-event'))return {status:'none',reason:'Resolve the Play Faction Event branch first.'};return {...r,flowchart:'Faction',action:r.action==='draw-faction-event'?'draw-faction-card':r.action};}if(r&&!r.reason?.startsWith('Faction flowchart: move Corsairs'))return {...r,flowchart:'Faction'};}
 if(modeOverride)return QuellerEngine.evaluateFactionFlow({...warriorsFactionContext(die),mode:modeOverride,usingPlayFactionEvent:modeOverride==='play-event',usingDrawFactionEvent:modeOverride==='draw-event'});
 if(sym.includes('Wild'))return {flowchart:'Faction',reasonCode:'wild-faction',status:'needs-data',reason:'Wild Faction is reserved by Queller General Rule 25 as a substitute when the required Shadow Action die is unavailable.'};
 const options=[];if(sym.includes('Recruit'))options.push(stage5FactionFlow('recruit'));if(sym.includes('Play'))options.push(stage5FactionFlow('play-event'));if(sym.includes('Draw'))options.push(stage5FactionFlow('draw-event'));
 const ranked=options.filter(x=>x&&x.status==='recommended');return ranked[0]||options[0]||QuellerEngine.evaluateFactionFlow({...warriorsFactionContext(die),mode:'auto'});
}
function factionDieForAction(action){const d=state.dice.find(x=>!x.used&&!x.discarded&&x.kind==='faction');if(!d)return null;const s=String(d.symbol||'');if(['bring-faction-into-play','muster-faction-figures'].includes(action)&&s.includes('Recruit'))return d;if(['play-faction-card'].includes(action)&&s.includes('Play'))return d;if(['draw-faction-event','draw-faction-card','discard-faction-card'].includes(action)&&s.includes('Draw'))return d;if(action==='move-corsairs'&&(s.includes('Play')||s.includes('Draw')))return d;return null;}
function stage5FlowResults(available=state.dice.filter(d=>QuellerEngine.countUnusedActionDice([d])>0)){
 const none={status:'none',reason:'No compatible unused die.'},partial=available.some(d=>Number(d.armyMovesUsed||0)>0);
 return {Army:available.some(isArmyMoveDie)?stage5ArmyFlow():none,Character:!partial&&available.some(isCharacterMoveDie)?stage5CharacterFlow():none,Muster:partial?none:stage5MusterFlow(),Event:partial?none:stage5EventFlow(),Faction:partial?none:stage5FactionFlow()};
}
function stage5NextRecommendation(){
 const available=state.dice.filter(d=>QuellerEngine.countUnusedActionDice([d])>0),flows=stage5FlowResults(available);
 const partial=available.find(d=>Number(d.armyMovesUsed||0)>0);
 if(partial){const a=flows.Army.status==='recommended'?flows.Army:{status:'recommended',action:'end-army-action',label:'Finish Army action',reason:'No second eligible army movement found.'};return {flow:'Army',action:a,die:{selectedDieId:partial.id,selectedSymbol:partial.symbol,selectedKind:partial.kind},basis:'Complete this Army action before using another die.',reasonCode:'army-action-pending'};}
 const fellowship=state.fellowship||{};
 const cards=Array.isArray(state.cards)?state.cards:[];
 const characterCards=cards.filter(c=>c.type==='character');
 const playableCharacterCards=characterCards.filter(c=>eventCardPlayable(c));
 const fellowshipCharacterCards=characterCards.filter(c=>c.fellowshipRevealed);
 const holdingFellowshipCharacter=!!(fellowship.revealed||fellowship.location==='Mordor Track')&&fellowshipCharacterCards.length>0;
 const musterDie=available.find(d=>d.id===musterDieDecision().selectedDieId);
 const playableMusterStrategy=cards.some(c=>c.type==='muster'&&eventCardPlayable(c,musterDie)&&(state.cardDecks?cardPriority(c):c.preferred));
 const playableCharacter=playableCharacterCards.length>0;
 const eventAction=flows.Event?.status==='recommended'?flows.Event:null;
 const mobileAdjacent=!!flows.Character?.armyId&&areAdjacentRegions(flows.Character.origin,flows.Character.strategicTarget||flows.Character.target);
 const musterMinion=flows.Muster?.reasonCode==='recruit-minion';
 const witchKingAction=available.some(isCharacterMoveDie)?stage5WitchKingPlacement():null;
 const army3Action=flows.Army?.status==='recommended'&&['mobile-toward-target','any-army','adjacent-target'].includes(flows.Army.reasonCode)?flows.Army:null;
 const managed=!!(state.cardDecks&&ES()),specialMode=state.strategy==='Corruption'?'event2':'revealed';
 const charDie=managed?available.find(d=>ES().dieKind(d)==='matching'&&String(d.symbol).toLowerCase().includes('character')):null;
 const eventDie=managed?available.find(d=>ES().dieKind(d)==='event'):null;
 const special=die=>managed&&die&&ES().relevant(state)&&ES().characterHeld(state)?managedSelection(die,specialMode):null;
 const charSpecial=special(charDie),eventSpecial=special(eventDie);
 const normalChar=managed&&state.strategy==='Corruption'&&charDie?managedSelection(charDie,'normal'):null;
 const actionable=r=>r?.status==='recommended'?r:null;
 const candidates={
   threatAction:flows.Army?.reasonCode==='threat'?flows.Army:null,
   exposedAction:flows.Army?.reasonCode==='exposed'?flows.Army:null,
   witchKingAction,
   musterMinionAction:musterMinion?flows.Muster:null,
   characterFellowshipAction:managed?actionable(charSpecial):holdingFellowshipCharacter&&available.some(d=>String(d.symbol).toLowerCase().includes('character'))?flows.Character:null,
   eventFellowshipAction:managed?actionable(eventSpecial):holdingFellowshipCharacter&&available.some(d=>['event','carddraw'].includes(String(d.symbol).toLowerCase().replace(/[^a-z]/g,'')))?eventAction:null,
   mobileAdjacentTargetAction:mobileAdjacent?flows.Character:null,
   playableMusterStrategyAction:playableMusterStrategy?flows.Muster:null,
   mobileAdjacentAfterEventAction:mobileAdjacent?flows.Character:null,
   army3Action,
   characterFallbackAction:flows.Character?.status==='recommended'?flows.Character:managed&&charDie?actionable(managedSelection(charDie)):null,
   factionRecruitAction:stage5FactionFlow('recruit')?.status==='recommended'?stage5FactionFlow('recruit'):null,
   factionPlayAction:stage5FactionFlow('play-event')?.status==='recommended'?stage5FactionFlow('play-event'):null,
   factionDrawAction:stage5FactionFlow('draw-event')?.status==='recommended'?stage5FactionFlow('draw-event'):null,
   eventAction,
   musterAction:flows.Muster?.status==='recommended'?flows.Muster:null,
   playableCharacterAction:managed?(actionable(normalChar)|| (playableCharacter?eventAction:null)):playableCharacter?eventAction:null,
   mobileAdjacentNoSiegeAction:mobileAdjacent?flows.Character:null,
   armyAction:flows.Army?.status==='recommended'?flows.Army:null
 };
 const strategy=state.strategy||'Military';
 const branches={
  threat:'threatAction',exposed:'exposedAction','witch-king-placement':'witchKingAction','muster-minion':'musterMinionAction',
  'fellowship-character-card':'characterFellowshipAction','fellowship-character-card-event':'eventFellowshipAction',
  'mobile-adjacent-target':'mobileAdjacentTargetAction','playable-muster-strategy-card':'playableMusterStrategyAction',
  'mobile-adjacent-target-fallback':'mobileAdjacentAfterEventAction',army3:'army3Action','character-fallback':'characterFallbackAction',
  'faction-recruit':'factionRecruitAction','event-fallback':'eventAction','play-faction-event':'factionPlayAction',
  'muster-fallback':'musterAction','draw-faction-event':'factionDrawAction','playable-character-card':'playableCharacterAction',
  'mobile-adjacent-no-siege':'mobileAdjacentNoSiegeAction','army-fallback':'armyAction'
 };
 // Re-enter the priority list when a branch has no suitable die or executable action.
 for(let i=0;i<Object.keys(branches).length;i++){
  const choice=QuellerEngine.selectStrategyPhase5({strategy,c:candidates});
  if(!choice.flow){
   const balrog=available.find(d=>d.kind==='lesser-balrog'&&d.symbol==='Use Balrog');
   if(balrog&&state.lords?.balrog?.status==='in-play'&&!state.lords.balrog.active&&!choiceRejected({action:'activate-balrog'},'Character'))return {flow:'Character',die:{selectedDieId:balrog.id,selectedSymbol:balrog.symbol,selectedKind:balrog.kind},action:{status:'recommended',action:'activate-balrog',label:'Activate the Balrog',reason:'Turn the Balrog to its active side; it can now move as a Level 2 non-flying Minion.'},basis:'Resolve the recorded Use Balrog result.',reasonCode:'balrog-activation'};
   if(balrog&&state.lords?.balrog?.active){const action=balrogRecommendation();if(action)return {flow:'Balrog',die:{selectedDieId:balrog.id,selectedKind:balrog.kind,selectedSymbol:balrog.symbol},action,basis:'Extended Queller: use active Balrog to support the target or lead a legal army action.',reasonCode:'balrog-action'};}
   return {flow:null,die:null,action:null,basis:choice.reason};
  }
  const key=branches[choice.reasonCode],action=candidates[key];
  if(!action||choiceRejected(action,choice.flow)||!['recommended','needs-check'].includes(action.status)){if(!key)break;candidates[key]=null;continue;}
  const chosen=action.dieId&&available.find(d=>d.id===action.dieId);
  const fd=choice.flow==='Faction'&&!chosen?factionDieForAction(action.action):null;
  const die=chosen||fd?{selectedDieId:(chosen||fd).id,selectedSymbol:(chosen||fd).symbol,selectedKind:(chosen||fd).kind}:choice.flow==='Muster'?musterDieDecision(action.musterMode==='chieftain'?'chieftain':'normal'):choice.flow==='Faction'?{selectedDieId:null}:QuellerEngine.selectNextActionDie({availableDice:available,requestedFlowchart:choice.flow});
  const exact=available.find(d=>d.id===die.selectedDieId);
  if(exact&&(choice.flow!=='Army'||isArmyMoveDie(exact))&&(choice.flow!=='Character'||action.cardSelection||isCharacterMoveDie(exact)))return {flow:choice.flow,die,action,basis:choice.reason,reasonCode:choice.reasonCode};
  candidates[key]=null;
 }
 return {flow:null,die:null,action:null,basis:'No eligible action can be selected from the recorded dice.'};
}

function safeStage5FlowchartHTML(){try{return stage5FlowchartHTML();}catch(err){console.error('Stage 5 render failed:',err);return `<section class="panel stage5-panel"><p class="eyebrow">QUELLER v3.2</p><h3>Recommendation unavailable</h3><div class="notice warning">Recommendation unavailable. Check your board and dice, then retry.</div></section>`;}}
function stage5FlowchartHTML(){return recommendedActionHTML(primaryActionAllowed()?stage5NextRecommendation():null);}
let recommendedDraft=null, shownPrimaryAction=null, shadowOverride=null;
function primaryActionAllowed(){
 return state.phase==='shadow-actions'&&!state.activeBattle&&!state.pendingRecommendedPhysical&&!managedCardsBlocked()&&!XE()?.pendingAttempt(state)&&!orthancCheckRequired();
}
function primaryActionKey(r){
 if(!r?.die||!r.action)return '';
 const a=r.action,d=state.dice.find(x=>x.id===r.die.selectedDieId),army=state.armies.find(x=>x.id===a.armyId);
 return JSON.stringify([state.turn,state.phase,r.flow,r.reasonCode,d?.id,d?.symbol,d?.kind,d?.armyMovesUsed||0,a.action,a.characterMoves,a.balrogArmy,a.armyId,a.placementArmyId,a.cardId,a.deck,a.field,a.selectionMode,a.musterMode,a.musterPlan,a.faction,a.origin,a.target,a.strategicTarget,a.nextRegion,a.label,army?.units,army?.attachedCharacters]);
}
function primaryActionType(r){
 const a=r.action;
 if(a.cardSelection)return 'card';
 if(r.flow==='Muster')return 'muster';
 if(a.action==='end-army-action')return 'end';
 if(a.armyId&&(a.action==='attack'))return 'attack';
 if(a.armyId&&['move','split-move'].includes(a.action))return 'move';
 return 'physical';
}
function primaryActionDescription(r){
 const a=r.action,army=state.armies.find(x=>x.id===a.armyId),kind=primaryActionType(r);
 if(kind==='move'){
  const m=movementEvaluation(army,quellerTargetSelection(army));
  if(m?.action==='split-move')return 'Leave '+(m.splitDecision?.leave?.regular||0)+' Regular / '+(m.splitDecision?.leave?.elite||0)+' Elite; move '+(m.splitDecision?.movingUnits?.regular||0)+' Regular / '+(m.splitDecision?.movingUnits?.elite||0)+' Elite with attached leadership.';
  return 'Move the selected army, including attached leadership, to '+a.nextRegion+'.';
 }
 if(kind==='attack')return 'Use the army at '+a.origin+' to attack '+a.target+'. '+(a.blockingAttack?'This opens a shorter route toward '+a.strategicTarget+' if the battle succeeds. ':'')+'Resolve combat physically; Queller assists with card selection.';
 if(kind==='end')return 'The first movement is recorded. End this action without making another move.';
 if(a.action==='activate-balrog')return a.reason;
 if(a.action==='reposition-characters')return characterPlanDescription(a.characterMoves);
 if(kind==='physical'&&a.reasonCode==='witch-king-placement')return a.placementArmyId?'Move the Witch-king to the selected army at '+a.target+'. Verify placement priority and travel legality. Record any further Nazgûl movements physically; Queller will attach the Witch-king automatically.':'Choose the Witch-king’s legal placement using his placement priorities, then record him and any repositioned Nazgûl. The destination still needs a physical decision.';
 if(kind==='physical')return 'Resolve this specific action on the physical board and reconcile any changes before confirming the die.';
 return a.reason||'';
}
function overrideDice(army=null){
 const partial=state.dice.find(d=>!d.used&&!d.discarded&&Number(d.armyMovesUsed||0)>0);
 const result=[];
 for(const d of state.dice){
  if(!QuellerEngine.countUnusedActionDice([d])||partial&&d!==partial||d.committedAction&&!Number(d.armyMovesUsed||0))continue;
  if(isArmyMoveDie(d)&&(!army||!(d.movedArmyIds||[]).includes(army.id)&&(!d.armyMovesUsed||d.movedArmyIds?.length)))result.push({id:d.id,flow:'Army',d});
  if(!partial&&isBalrogArmyDie(d,army))result.push({id:d.id,flow:'Balrog',d});
  if(!partial&&isCharacterMoveDie(d)&&(!army||quellerArmyRecordProfile(army)?.knownLeadership>0))result.push({id:d.id,flow:'Character',d});
 }
 return result;
}
function overrideAvailable(){return primaryActionAllowed()&&overrideDice().length>0&&state.armies.some(a=>a.side==='shadow'&&fpArmyUnits(a)>0&&overrideDice(a).length);}
function overrideButton(id='override-shadow-move'){return overrideAvailable()?'<button class="secondary full override-move" id="'+id+'">Choose a different move / attack</button>':'';}
function openShadowOverride(armyId=null,dieId=null,flow=null){
 if(!overrideAvailable())return;
 const a=state.armies.find(x=>x.id===armyId&&x.side==='shadow'&&fpArmyUnits(x)>0&&overrideDice(x).length);
 const choices=overrideDice(a||null),selected=choices.find(x=>x.id===dieId&&(!flow||x.flow===flow))||choices[0];
 shadowOverride={armyId:a?.id||null,destination:null,dieId:selected?.id,flow:selected?.flow,turn:state.turn,scope:choiceScope()};mapMoveArmyId=null;recommendedDraft=null;modal='shadow-movement-override';render();
}
function overrideDestination(a,d,flow,to){
 if(!a||!d||!areAdjacentRegions(a.region,to))return {ok:false,reason:'Choose an adjacent destination.'};
 const occupants=state.armies.filter(x=>x.id!==a.id&&x.region===to);
 if(occupants.some(x=>x.side==='free-peoples'&&fpArmyUnits(x)>0)){
  if(d.armyMovesUsed||d.committedAction)return {ok:false,attack:true,reason:'An attack needs a fresh die.'};
  return {ok:true,attack:true};
 }
 if((flow==='Character'||flow==='Balrog')&&!(quellerArmyRecordProfile(a)?.mobileLeadership>0))return {ok:false,reason:'No leadership able to travel with this army.'};
 return QuellerEngine.validateArmyArrival({army:a,occupants,movingUnits:a.units,fromSiege:state.regionStatus?.[a.region]?.siege,toSiege:state.regionStatus?.[to]?.siege,movedIds:d.movedArmyIds||[],priorMoves:d.armyMovesUsed});
}
function overrideMap(a,options,selected){
 // The supplied board artwork is reused; zoom to the selected source and neighbours.
 const W=525.82562,H=420.50781,rs=[a.region,...options.map(x=>x.name)].map(mapRegion).filter(Boolean);
 const xs=rs.map(r=>r.x),ys=rs.map(r=>r.y),w=Math.min(W,Math.max(155,Math.max(...xs)-Math.min(...xs)+55)),h=Math.min(H,Math.max(125,Math.max(...ys)-Math.min(...ys)+55)),x=Math.max(0,Math.min(W-w,(Math.min(...xs)+Math.max(...xs)-w)/2)),y=Math.max(0,Math.min(H-h,(Math.min(...ys)+Math.max(...ys)-h)/2));
 const style=r=>'left:'+((r.x-x)/w*100)+'%;top:'+((r.y-y)/h*100)+'%';
 return '<div class="fp-map-view" style="aspect-ratio:'+w+'/'+h+'"><img src="board-map.jpg" alt="Adjacent regions" style="position:absolute;max-width:none;width:'+(W/w*100)+'%;height:'+(H/h*100)+'%;left:'+(-x/w*100)+'%;top:'+(-y/h*100)+'%"><span class="fp-map-army enemy origin" style="'+style(mapRegion(a.region))+'">'+fpArmyUnits(a)+'</span>'+options.map((t,i)=>'<button type="button" id="override-map-'+i+'" class="fp-map-target '+(selected===t.name?'picked ':'')+(t.attack?'attack-destination':'')+'" style="'+style(mapRegion(t.name))+'" aria-label="'+esc((t.attack?'Attack ':'Move to ')+t.name)+'" '+(!t.ok?'disabled':'')+'>'+(t.ok?'<span class="locator-target fp-destination-pulse" aria-hidden="true">'+(t.attack?'⚔':'')+'</span>':'<span class="fp-destination-blocked">×</span>')+'</button>').join('')+'</div>';
}
function overrideContext(){
 const p=shadowOverride;if(!p)return {};
 const armies=state.armies.filter(x=>x.side==='shadow'&&fpArmyUnits(x)>0&&overrideDice(x).length),a=armies.find(x=>x.id===p.armyId),choices=overrideDice(a||null),selected=choices.find(x=>x.id===p.dieId&&x.flow===p.flow),d=selected?.d;
 const options=a&&d?(mapAdjacency[a.region]||[]).map(name=>({name,...overrideDestination(a,d,p.flow,name)})):[];
 return {p,armies,a,choices,d,options,choice:options.find(x=>x.name===p.destination&&x.ok)};
}
function shadowOverrideHTML(){
 const {p,armies,a,choices,d,options,choice}=overrideContext();if(!p)return '';
 const tile=(id,selected,body,disabled=false)=>'<button type="button" id="'+id+'" class="override-tile '+(selected?'selected':'')+'" '+(disabled?'disabled':'')+'>'+body+'</button>';
 const sourceTiles=armies.map((b,i)=>tile('override-army-'+i,b.id===p.armyId,'<strong>'+esc(b.region)+'</strong><small>'+fpArmyUnits(b)+' Army units</small>')).join('');
 const diceTiles=choices.map((c,i)=>tile('override-die-'+i,c.id===p.dieId&&c.flow===p.flow,'<strong>'+dieGlyph(c.d.symbol)+' '+esc(c.d.symbol)+'</strong><small>'+c.flow+' action'+(c.d.armyMovesUsed?' · second movement':'')+'</small>')).join('');
 const destTiles=options.map((o,i)=>tile('override-dest-'+i,o.name===p.destination,'<strong>'+(o.attack?'⚔ Attack ':'↗ ')+esc(o.name)+'</strong>'+(!o.ok?'<small>'+esc(o.reason)+'</small>':''),!o.ok)).join('');
 return '<div class="modal-bg" id="modal-bg"><section class="modal override-modal"><div class="modal-head"><div><p class="eyebrow">SHADOW ACTION</p><h2>Choose move or attack</h2></div><button class="quiet" id="close">Close</button></div>'+
 (a?'<div class="notice"><strong>'+esc(a.region)+'</strong> · '+fpArmyUnits(a)+' Army units <button class="secondary" id="override-change-army">Change army</button></div>':'<p>Select a Shadow army.</p><div class="override-grid">'+sourceTiles+'</div>')+
 (a?'<div class="field"><span>Action die</span><div class="override-grid">'+diceTiles+'</div></div>':'')+
 (a&&d?'<div class="field"><span>Adjacent destination</span><small>Gold rings: move · crossed swords: attack</small>'+overrideMap(a,options,p.destination)+'<div class="override-grid">'+destTiles+'</div></div>':'')+
 (choice?'<div class="notice"><strong>'+esc(a.region)+' → '+esc(choice.name)+'</strong><p>'+(choice.attack?'Confirm the physical attack is legal and the army is aggressive. Resolve combat physically; the die is reserved until battle finishes.':'Confirm the physical movement is legal. The selected army and attached figures will be updated automatically.')+'</p></div>':'')+
 '<button class="primary full" id="override-confirm" '+(!choice?'disabled':'')+'>'+(choice?.attack?'Yes — start battle':'Yes — apply move')+'</button><button class="quiet full" id="override-cancel">Cancel</button></section></div>';
}
function bindShadowOverride(){
 const by=id=>document.getElementById(id),{p,armies,a,choices,d,options,choice}=overrideContext();
 if(!p||modal!=='shadow-movement-override')return;
 const on=(id,fn)=>{const el=by(id);if(el)el.onclick=()=>{if(by(id)!==el||modal!=='shadow-movement-override'||shadowOverride!==p||p.turn!==state.turn||p.scope!==choiceScope()||!primaryActionAllowed())return;fn();};};
 on('override-change-army',()=>{p.armyId=null;p.destination=null;render();});
 armies?.forEach((b,i)=>on('override-army-'+i,()=>{p.armyId=b.id;p.destination=null;const ds=overrideDice(b),select=ds.find(x=>x.id===p.dieId&&x.flow===p.flow)||ds[0];p.dieId=select?.id;p.flow=select?.flow;render();}));
 choices?.forEach((c,i)=>on('override-die-'+i,()=>{p.dieId=c.id;p.flow=c.flow;p.destination=null;render();}));
 options?.forEach((o,i)=>{const choose=()=>{if(!o.ok)return;p.destination=o.name;render();};on('override-dest-'+i,choose);on('override-map-'+i,choose);});
 on('override-cancel',()=>{shadowOverride=null;modal=null;render();});
 on('override-confirm',()=>{
  const now=overrideContext();if(!now.choice||now.a?.id!==a?.id||now.d?.id!==d?.id||now.choice.name!==choice?.name||now.choice.attack!==choice.attack)return alert('The board or dice changed. Select the action again.');
  if(now.choice.attack){const r=startShadowAttack(now.a,now.d,p.flow,now.choice.name,{label:'Manual attack '+now.choice.name,manualOverride:true});if(!r.ok)alert(r.reason);return;}
  shadowOverride=null;modal=null;const r=applyRecommendedShadowMove(now.a,{action:'move',nextRegion:now.choice.name,manualOverride:true},now.d.id,p.flow);if(!r.ok){alert(r.reason);render();}
 });
}
function recommendedActionHTML(r){
 shownPrimaryAction=null;
 if(!r?.die||!r.action||!primaryActionAllowed())return '<div class="notice"><strong>No automatic action available</strong><p>'+esc(r?.basis||'Finish the pending action first.')+'</p><small>Use an available die below only for a legal physical action.</small>'+resetSkippedHTML()+overrideButton()+characterOverrideButton()+'</div>';
 const d=state.dice.find(x=>x.id===r.die.selectedDieId),a=r.action,kind=primaryActionType(r),army=state.armies.find(x=>x.id===a.armyId);
 if(!d||!QuellerEngine.countUnusedActionDice([d]))return '';
 shownPrimaryAction={recommendation:r,key:primaryActionKey(r)};
 const label=a.label||a.reason||r.flow+' action',target=a.nextRegion||a.target;
 const detail=a.action==='reposition-characters'?'<div class="notice">'+a.characterMoves.map(m=>'<p>'+esc(characterPlanDescription([m]))+'</p>').join('')+'</div>':kind==='move'||kind==='attack'?'<div class="recommended-army"><span>'+esc(army?.region||a.origin)+'</span><b>→</b><span>'+esc(target)+'</span></div><small>'+esc(primaryActionDescription(r))+'</small>':'';
 const dieLabel=d.symbol+(Number(d.armyMovesUsed||0)>0?' · second movement / finish':'');
 return '<div class="recommended-action"><div class="recommended-heading"><span class="eyebrow">RECOMMENDED ACTION</span><span class="recommended-die">'+dieGlyph(d.symbol)+' '+esc(dieLabel)+'</span></div><h3>'+esc(label)+'</h3>'+detail+'<button class="primary full recommended-go" id="do-recommended-action">Do recommended action</button>'+(choiceIdentity(a,r.flow)?skipButton('skip-recommended-action'):'')+resetSkippedHTML()+overrideButton()+characterOverrideButton()+(army?'<button class="secondary full" id="recommended-show-army">Show selected army on board</button>':'')+'<details><summary>Why this action?</summary><p>'+esc(r.basis)+'</p><p>'+esc(a.reason||'')+'</p></details></div>';
}
function recordPrimaryAction(a,d,type){
 (state.shadowActions||(state.shadowActions=[])).unshift({id:crypto.randomUUID(),turn:state.turn,type,dieId:d.id,dieSymbol:d.symbol,armyId:a.armyId,from:a.origin,to:a.nextRegion||a.target,summary:a.label||a.reason});
}
function focusPrimaryArmy(a){
 const army=state.armies.find(x=>x.id===a.armyId);
 if(army){mapSelectedArmy=army.id;mapSelectedRegion=army.region;mapMoveArmyId=null;mapSheetClosed=false;}
 return army;
}
function recommendedActionModalHTML(){
 const r=recommendedDraft?.recommendation;if(!r)return '';
 const a=r.action,kind=primaryActionType(r),d=state.dice.find(x=>x.id===r.die.selectedDieId);
 const army=state.armies.find(x=>x.id===a.armyId),target=a.nextRegion||a.target;
 const route=(army||a.origin)&&target?locatorMapHTML(a.origin||army.region,target,a.characterMoves?.[0]?.path||[a.origin||army.region,target]).replace(/^<button[^>]*>/,'<div class="locator-map">').replace(/<\/button>$/,'</div>'):'';
 const confirmLabel=kind==='attack'?'Yes — start battle':kind==='move'?'Yes — apply move':kind==='end'?'Yes — finish &amp; spend die':'Yes — resolved, spend die';
 return '<div class="modal-bg" id="modal-bg"><section class="modal"><div class="modal-head"><div><p class="eyebrow">SHADOW ACTION</p><h2>'+esc(a.label||r.flow+' action')+'</h2></div><button class="quiet" id="close">Close</button></div><div class="notice"><strong>'+esc(d?.symbol||r.die.selectedSymbol)+'</strong><p>'+esc(primaryActionDescription(r))+'</p></div>'+ (route?'<div class="recommended-route">'+route+'</div>':'')+(a.action==='reposition-characters'?a.characterMoves.slice(1).map(m=>'<div class="notice"><p>'+esc(characterPlanDescription([m]))+'</p>'+locatorMapHTML(m.from,m.to,m.path||[m.from,m.to]).replace(/^<button[^>]*>/,'<div class="locator-map">').replace(/<\/button>$/,'</div>')+'</div>').join(''):'')+(kind==='move'?'<p>Confirm that the physical move is legal and matches the board. The app will update the army automatically.</p>':kind==='attack'?'<p>Confirm the attack is legal. The die is reserved until the battle is finished.</p>':'')+(kind==='physical'?'<button class="secondary full" id="recommended-reconcile">Update recorded board / characters</button>':'')+'<button class="primary full" id="recommended-confirm">'+confirmLabel+'</button>'+(choiceIdentity(a,r.flow)?skipButton('skip-recommended-modal'):'')+((kind==='move'||kind==='attack'||kind==='end')?overrideButton('override-shadow-modal'):'')+'<button class="quiet full" id="recommended-cancel">No / return</button></section></div>';
}
function bindRecommendedAction(){
 const by=id=>document.getElementById(id),go=by('do-recommended-action'),shown=shownPrimaryAction;
 const current=r=>primaryActionAllowed()&&primaryActionKey(stage5NextRecommendation())===primaryActionKey(r);
 if(go&&shown)go.onclick=()=>{
  if(by('do-recommended-action')!==go||modal||!primaryActionAllowed())return;
  const r=stage5NextRecommendation();if(primaryActionKey(r)!==shown.key){render();return;}
  const a=r.action,d=state.dice.find(x=>x.id===r.die.selectedDieId),kind=primaryActionType(r);
  focusPrimaryArmy(a);
  if(kind==='muster'){
   const p=recommendedMuster(d),card=p?.cardId&&managedSelection(d,'normal');
   if(card?.cardSelection&&card.cardId===p.cardId&&cardActionAvailable(d)){recommendedCardMode={dieId:d.id,mode:'normal'};cardDieId=d.id;modal='card-action';render();return;}
   openMuster(d.id,a.musterMode);if(modal==='muster'&&musterDraft?.mode!=='manual')document.getElementById('apply-muster')?.onclick?.();return;
  }
  if(kind==='card'){
   if(!cardActionAvailable(d))return alert('The selected card die is no longer available.');
   const mode=a.selectionMode||(r.reasonCode==='playable-character-card'&&ES()?.dieKind(d)==='matching'?'normal':'auto');
   recommendedCardMode={dieId:d.id,mode};
   if(a.deck&&!a.cardId&&state.cardDecks.mode==='virtual'){
    const next=managedSelection(d,mode);
    if(next?.status==='recommended'&&next.action===a.action&&next.deck===a.deck){if(!CE().draw(state,a.deck,'Recommended action die'))return alert('That deck is exhausted.');finishCardDie(d);return;}
   }
   cardDieId=d.id;modal='card-action';render();return;
  }
  recommendedDraft={recommendation:r,key:shown.key};modal='recommended-action';render();
 };
 const openOverride=by('override-shadow-move');if(openOverride)openOverride.onclick=()=>{if(by('override-shadow-move')!==openOverride||modal)return;const r=shown?.recommendation;openShadowOverride(r?.action?.armyId,r?.die?.selectedDieId,r?.flow);};
 const modalOverride=by('override-shadow-modal');if(modalOverride)modalOverride.onclick=()=>{if(by('override-shadow-modal')!==modalOverride||modal!=='recommended-action'||!recommendedDraft)return;const r=recommendedDraft.recommendation;openShadowOverride(r.action.armyId,r.die.selectedDieId,r.flow);};
 const show=by('recommended-show-army');if(show&&shown)show.onclick=()=>{if(by('recommended-show-army')!==show||!current(shown.recommendation))return;focusPrimaryArmy(shown.recommendation.action);tab='board';render();};
 const skip=by('skip-recommended-action');if(skip&&shown)skip.onclick=()=>{if(by('skip-recommended-action')!==skip||modal||!current(shown.recommendation))return;nextChoice(shown.recommendation.action,shown.recommendation.flow);};
 const reset=by('reset-skipped-choices');if(reset)reset.onclick=()=>{if(by('reset-skipped-choices')!==reset||modal||!primaryActionAllowed())return;delete state.skippedChoices;save();render();};
 const skipModal=by('skip-recommended-modal'),skipDraft=recommendedDraft;if(skipModal&&skipDraft)skipModal.onclick=()=>{if(by('skip-recommended-modal')!==skipModal||modal!=='recommended-action'||recommendedDraft!==skipDraft||!current(skipDraft.recommendation))return;nextChoice(skipDraft.recommendation.action,skipDraft.recommendation.flow);};
 const cancel=by('recommended-cancel');if(cancel)cancel.onclick=()=>{if(by('recommended-cancel')!==cancel)return;recommendedDraft=null;modal=null;render();};
 const reconcile=by('recommended-reconcile');if(reconcile)reconcile.onclick=()=>{if(by('recommended-reconcile')!==reconcile||!recommendedDraft||!primaryActionAllowed())return;
  const r=recommendedDraft.recommendation;if(!current(r))return;
  state.pendingRecommendedPhysical={turn:state.turn,dieId:r.die.selectedDieId,dieSymbol:r.die.selectedSymbol,flow:r.flow,action:r.action};
  modal=null;recommendedDraft=null;tab=r.action.reasonCode==='witch-king-placement'?'turn':'board';save();render();
 };
 const pending=state.pendingRecommendedPhysical,finish=by('recommended-physical-finish'),abort=by('recommended-physical-cancel');if(by('wk-placement-army')&&pending)by('wk-placement-army').onchange=()=>{pending.placement=by('wk-placement-army').value;save();render()};
 if(finish&&pending)finish.onclick=()=>{if(by('recommended-physical-finish')!==finish||state.pendingRecommendedPhysical!==pending||state.phase!=='shadow-actions'||state.turn!==pending.turn)return;const die=state.dice.find(d=>d.id===pending.dieId&&d.symbol===pending.dieSymbol&&QuellerEngine.countUnusedActionDice([d])>0);if(!die)return alert('The reserved die is no longer available. Check the board and dice.');if(!confirm('Confirm the physical action is complete and all relevant army contributions and triggers are recorded?'))return;if(pending.action.characterName==='Witch-king'&&!pending.action.placementArmyId){if(!pending.placement)return alert('Choose the Witch-king’s actual army, or No army.');const a=state.armies.find(x=>x.id===pending.placement&&x.side==='shadow');if(pending.placement!=='none'&&!a)return alert('That army no longer exists.');for(const army of state.armies){army.attachedCharacters=(army.attachedCharacters||[]).filter(n=>n!=='Witch-king');delete army.valueData;}const c=state.characters['Witch-king'];if(a){a.attachedCharacters=[...new Set([...(a.attachedCharacters||[]),'Witch-king'])];relocateCharacter('Witch-king',a);}else{const r=by('wk-placement-region')?.value;if(!mapRegion(r))return alert('Select the actual Witch-king region.');delete c.attachedTo;c.location=r;}}commitPhysicalRecommended(pending.action,die,pending.flow);};
 const skipPhysical=by('skip-recommended-physical');if(skipPhysical&&pending)skipPhysical.onclick=()=>{if(by('skip-recommended-physical')!==skipPhysical||state.pendingRecommendedPhysical!==pending||pending.turn!==state.turn||state.phase!=='shadow-actions')return;if(!confirm('Confirm this action has not been performed, or undo all physical and recorded changes first. Continue without spending the reserved die?'))return;delete state.pendingRecommendedPhysical;if(!nextChoice(pending.action,pending.flow)){save();render();}};
 if(abort&&pending)abort.onclick=()=>{if(by('recommended-physical-cancel')!==abort||state.pendingRecommendedPhysical!==pending)return;if(!confirm('Cancel this action without spending the die? Undo any physical changes first.'))return;delete state.pendingRecommendedPhysical;save();render();};
 const yes=by('recommended-confirm'),draft=recommendedDraft;
 if(yes&&draft)yes.onclick=()=>{
  if(by('recommended-confirm')!==yes||modal!=='recommended-action'||recommendedDraft!==draft||!primaryActionAllowed())return;
  const r=stage5NextRecommendation();if(primaryActionKey(r)!==draft.key){recommendedDraft=null;modal=null;render();return alert('The recommended action changed. Review the new recommendation.');}
  const a=r.action,kind=primaryActionType(r),d=state.dice.find(x=>x.id===r.die.selectedDieId),army=focusPrimaryArmy(a);
  if(kind==='move'){
   const m=army&&movementEvaluation(army,quellerTargetSelection(army));
   if(!m||m.action!==a.action||m.nextRegion!==a.nextRegion)return alert('The move changed. Close and review the updated recommendation.');
   modal=null;recommendedDraft=null;const result=applyRecommendedShadowMove(army,m,d.id,r.flow);if(!result.ok){alert(result.reason);render();}return;
  }
  if(kind==='attack'){
   const result=startShadowAttack(army,d,r.flow,a.target,a);if(!result.ok)alert(result.reason);return;
  }
  if(kind==='physical'){commitPhysicalRecommended(a,d,r.flow);return;}
  d.used=true;d.committedAction=kind==='end'?'army-move':r.flow.toLowerCase();recordPrimaryAction(a,d,kind==='end'?'Finish Army action':r.flow);modal=null;recommendedDraft=null;routeAfterShadowAction();
 };
}

function startShadowAttack(army,d,flow,destination,action={}){
 if(!primaryActionAllowed()||!army||army.side!=='shadow'||!d||!QuellerEngine.countUnusedActionDice([d])||d.committedAction||M().partial(state)||!(flow==='Balrog'?isBalrogArmyDie(d,army):flow==='Character'?isCharacterMoveDie(d):isArmyMoveDie(d))||!areAdjacentRegions(army.region,destination)||!state.armies.some(x=>x.side==='free-peoples'&&x.region===destination&&fpArmyUnits(x)>0))return {ok:false,reason:'Attack requires an adjacent enemy army and one unused compatible die.'};
 if(fpArmyUnits(army)<1||(flow==='Character'||flow==='Balrog')&&!(quellerArmyRecordProfile(army)?.knownLeadership>0))return {ok:false,reason:'Attack requires Army units and, for a Character die, leadership.'};
 if(!state.cardDecks||!CB())return {ok:false,reason:'The combat assistant is not available.'};
 const b=CB().create(crypto.randomUUID());
 b.shadowAction={...action,action:'attack',armyId:army.id,origin:army.region,target:destination,nextRegion:destination,dieId:d.id,dieSymbol:d.symbol};
 CB().boardLink(state,b,[army.id],state.armies.filter(x=>x.side==='free-peoples'&&x.region===destination&&fpArmyUnits(x)>0).map(x=>x.id));
 const rs=state.regionStatus?.[destination],origin=state.regionStatus?.[army.region];
 if((!rs?.siege||rs.siege==='none')&&(!origin?.siege||origin.siege==='none')&&rs?.settlementType!=='stronghold'&&rs?.stronghold!=='yes')b.context='attack-field';
 state.activeBattle=b;modal=null;recommendedDraft=null;shadowOverride=null;tab='turn';save();render();return {ok:true};
}
function commitPhysicalRecommended(a,d,flow){
 if(a.action==='reposition-characters'){const result=commitCharacterMoves(a.characterMoves,d);if(!result.ok)return alert(result.reason);d.used=true;d.committedAction='character-move';recordPrimaryAction(a,d,flow);modal=null;recommendedDraft=null;routeAfterShadowAction();return;}
 if(a.characterName==='Witch-king'&&!a.placementArmyId&&!state.pendingRecommendedPhysical){state.pendingRecommendedPhysical={turn:state.turn,dieId:d.id,dieSymbol:d.symbol,flow,action:a};modal=null;recommendedDraft=null;tab='turn';save();render();return;}
 if(a.placementArmyId&&a.characterName==='Witch-king'){
  const destination=state.armies.find(x=>x.id===a.placementArmyId&&x.side==='shadow'&&x.region===a.target),c=state.characters?.['Witch-king'];
  if(!destination||c?.status!=='in-play'||c.location!==a.origin&&c.location!==a.target)return alert('The proposed Witch-king placement changed. Cancel this action and review the board.');
  for(const army of state.armies){if((army.attachedCharacters||[]).includes('Witch-king')){army.attachedCharacters=army.attachedCharacters.filter(n=>n!=='Witch-king');delete army.valueData;}}
  destination.attachedCharacters=[...new Set([...(destination.attachedCharacters||[]),'Witch-king'])];delete destination.valueData;c.location=destination.region;c.attachedTo=destination.id;
 }
 if(a.action==='activate-balrog'){if(state.lords?.balrog?.status!=='in-play'||state.lords.balrog.active)return alert('Balrog activation is no longer available.');state.lords.balrog.active=true;logRoll({purpose:'Lords - activate Balrog',result:'Use Balrog',message:'Balrog activated; it is now Level 2.'});}
 if(flow==='Faction'&&a.action==='bring-faction-into-play'&&a.faction){
  const f=state.warriors?.factions?.[a.faction];if(!f)return alert('The selected faction is unavailable.');f.inPlay=true;f.enteredTurn=state.turn;
 }
 d.used=true;d.committedAction=flow.toLowerCase();recordPrimaryAction(a,d,flow);delete state.pendingRecommendedPhysical;modal=null;recommendedDraft=null;routeAfterShadowAction();
}
function pendingRecommendedPhysicalHTML(){
 const p=state.pendingRecommendedPhysical;
 const wk=p.action.characterName==='Witch-king'&&!p.action.placementArmyId;const placements=wk?'<label class="field">Which army did the Witch-king join?<select id="wk-placement-army"><option value="">Choose army, or none</option><option value="none" '+(p.placement==='none'?'selected':'')+'>No army</option>'+state.armies.filter(a=>a.side==='shadow'&&fpArmyUnits(a)>0).map(a=>'<option value="'+esc(a.id)+'" '+(p.placement===a.id?'selected':'')+'>'+esc(a.region)+'</option>').join('')+'</select></label>'+(p.placement==='none'?'<label class="field">Actual region<select id="wk-placement-region"><option value="">Choose region</option>'+mapRegions.map(r=>'<option value="'+esc(r.name)+'">'+esc(r.name)+'</option>').join('')+'</select></label>':''):'';
 return '<section class="panel recommended-action"><p class="eyebrow">ACTION IN PROGRESS</p><h2>'+esc(p.action.label||p.flow+' action')+'</h2><p>'+esc(p.dieSymbol)+' die reserved. Update the physical and recorded board, then finish.</p>'+placements+'<button class="secondary full" data-tab="board">Open board</button><button class="secondary full" data-tab="characters">Update triggers</button><button class="primary full" id="recommended-physical-finish">Yes — resolved, spend die</button>'+skipButton('skip-recommended-physical')+'<button class="quiet full" id="recommended-physical-cancel">Cancel action</button></section>';
}
function decisionCardHTML(){if(state.activeBattle?.combatVersion===1||state.phase!=='shadow-actions'||managedCardsBlocked()||XE()?.pendingAttempt(state))return '';const available=state.dice.filter(d=>!d.used);const selectedArmy=mapSelectedArmy?state.armies.find(a=>a.id===mapSelectedArmy):null;const pending=available.length>0;const target=selectedArmy&&selectedArmy.side==='shadow'?quellerTargetSelection(selectedArmy):null;const move=target?.target?movementEvaluation(selectedArmy,target):null;const locator=target?.target?locatorMapHTML(selectedArmy?.region,target.target.region,move?.path||[]):'';const moveLine=(move?.status==='ready'||move?.status==='needs-check'||move?.status==='split-required')?`<div class="movement-summary"><span>${move.action==='attack'?'NEXT ACTION':move.action==='split-move'?'SPLIT + MOVE':'NEXT MOVE'}</span><b>${move.action==='attack'?`Attack ${esc(move.nextRegion)}`:move.action==='split-move'?`Split at ${esc(selectedArmy.region)}, then → ${esc(move.nextRegion)}`:`${esc(selectedArmy.region)} → ${esc(move.nextRegion)}`}</b><small>${(move.action==='split-move'||move.blockingAttack)?esc(move.reason):`${move.distance} region${move.distance===1?'':'s'} to target · shortest clear route`}</small></div>`:move?.status==='threat-blocked'?`<div class="movement-summary"><span>HOLD</span><b>Do not make this move</b><small>${esc(move.reason)}</small></div>`:'';return `<section class="decision-card"><div class="decision-badge">SELECTED ARMY ROUTE</div><div class="decision-hero"><div class="decision-copy"><div class="decision-title">${pending?(target?.target?`Target: ${esc(target.target.region)}`:'Target selection ready'):'No Shadow action remaining'}</div><p>${pending?(target?.target?esc(target.reason):esc(target?.reason||'Select a Shadow army with sufficient board-state information to evaluate Queller target priorities.')):'The current Shadow action sequence is complete.'}</p>${moveLine}</div>${locator}</div>${selectedArmy?`<div class="decision-context"><span>Selected army</span><b>${esc(selectedArmy.region)} · Shadow</b></div>`:''}${target?.target?`<div class="target-summary"><div><span>Priority</span><b>#${target.target.priority}</b></div><div><span>Distance</span><b>${target.target.distance}</b></div><div><span>Type</span><b>${esc(target.target.label)}</b></div></div>`:''}<div class="decision-actions">${selectedArmy&&move&&armyMoveDie()&&['move','split-move'].includes(move.action)&&['ready','needs-check','split-required'].includes(move.status)?`<button class="primary" data-execute-shadow-move="${selectedArmy.id}">${move.action==='split-move'?'Apply split + move':'Spend Army die & move'}</button>`:''}<button class="secondary" data-focus-region="${target?.target?esc(target.target.region):''}">Open board</button>${selectedArmy?`<button class="quiet" data-edit-army="${selectedArmy.id}">Inspect army</button>`:''}</div>${move?`<details><summary>Movement evaluation</summary><p>${esc(move.reason)}</p>${move.path?`<p><strong>Route:</strong> ${move.path.map(esc).join(' → ')}</p>`:''}${move.warnings?.length?move.warnings.map(w=>`<p class="muted">⚠ ${esc(w)}</p>`).join(''):''}${move.splitDecision?.status==='recommended'?`<p><strong>Split:</strong> leave ${move.splitDecision.leave.regular||0} Regular / ${move.splitDecision.leave.elite||0} Elite; move ${move.splitDecision.movingUnits.regular||0} Regular / ${move.splitDecision.movingUnits.elite||0} Elite. Attached leaders and characters stay with the moving force.</p>`:''}</details>`:''}<details><summary>Why this target?</summary><p>${esc(target?.detail||'Target selection requires a Shadow army and the relevant settlement/board-state information. The engine uses Queller priority order before shortest-distance tie breaking.')}</p></details></section>`}


function kingsCorruptionEligibility(){
 if(!state.expansions.includes('kings'))return {eligible:false,reason:'Kings of Middle-earth is not enabled.'};
 const eyes=Math.max(0,Number(state.eyeActivation?.moved||0));
 if(state.phase!=='shadow-actions')return {eligible:false,reason:'Sovereign corruption is evaluated during Shadow action resolution.'};
 if(Number(state.fpDice||0)<1)return {eligible:false,reason:'The Free Peoples has no unused Action die.'};
 if(eyes<=1)return {eligible:false,reason:`Only ${eyes} rolled Eye ${eyes===1?'die is':'dice are'} currently recorded in the Hunt Box; more than one is required.`};
 const eligible=XE()?.corruptionTargets(state)||[];
 if(!eligible.length)return {eligible:false,reason:XE()?.corruptionFocus(state)?'Focus already attempted this turn. Continue next turn.':'No eligible Sovereign for another corruption attempt this turn.',eyes,targets:[]};
 return {eligible:true,reason:'Corruption attempt is legal.',eyes,targets:eligible};
}
function rollKingsCorruptionDecision(){
 const e=kingsCorruptionEligibility();if(!e.eligible)return {status:'illegal',...e};const key=XE()?.actionKey(state);const prev=state.kings.corruptionDecision;if(key&&prev?.actionKey===key&&prev.turn===state.turn&&(!focusCandidate()||prev.target===focusCandidate())&&(!prev.useEye||e.targets.includes(prev.target)))return prev;
 function focusCandidate(){return XE()?.corruptionFocus(state);}
 const focus=XE()?.corruptionFocus(state),roll=focus?null:rollD6(),useEye=focus?true:(window.QuellerEngine?.kingsCorruptionChoice?.(roll)?.useEye ?? (roll>=4));
 let targetRoll=null,target=null,targetSelection=null;
 if(useEye&&focus){target=focus;}else if(useEye){targetRoll=rollD6();targetSelection=window.QuellerEngine?.kingsSovereignTarget?.(targetRoll,e.targets)||null;target=targetSelection?.target||null;}
 const targetText=useEye&&!focus?(target?` Target roll ${targetRoll} selects ${target}${targetSelection?.selectedFace!==targetRoll?` after advancing to die face ${targetSelection.selectedFace} because earlier result(s) were ineligible`:''}.`:` Target roll ${targetRoll} found no eligible Sovereign.`):'';
 const result={turn:state.turn,actionKey:key,roll,useEye,status:useEye?'corrupt':'decline',eligibleTargets:e.targets,eyes:e.eyes,targetRoll,target,targetSelection,message:focus?`Continue corruption of ${focus}; no new target roll.`:useEye?`Rolled ${roll}: use an Eye to attempt Sovereign corruption.${targetText}`:`Rolled ${roll}: do not attempt Sovereign corruption; continue with the normal Queller action.`};
 state.kings.corruptionDecision=result;if(!focus)logRoll({purpose:'Extended Queller - Sovereign corruption decision',result:roll,message:result.message});if(useEye&&!focus)logRoll({purpose:'Extended Queller - Sovereign target selection',result:targetRoll,message:target?`Target ${target}; weighted lore roll ${targetRoll}.`:'No eligible Sovereign found.'});save();return result;
}

function kingsChieftainActionAvailable(){
 if(state.phase!=='shadow-actions')return {available:false,reason:'Dark Chieftain deployment is evaluated during Shadow action resolution.'};
 const dice=(state.dice||[]).filter(d=>M().validDie(d,state,'chieftain'));
 const muster=dice.filter(d=>d.kind==='standard'&&['Muster','Army / Muster','Muster / Army','Character / Muster','Muster / Character'].includes(d.symbol));
 const ruler=dice.filter(d=>d.kind==='ruler'&&d.symbol!=='Eye');
 const eligible=[...muster,...ruler];
 return eligible.length?{available:true,dice:eligible,reason:'An eligible Muster or non-Eye Shadow Ruler result is available.'}:{available:false,dice:[],reason:'No unused Muster-capable Standard die or non-Eye Shadow Ruler die is available.'};
}
function kingsChieftainEligibility(){
 if(!state.expansions.includes('kings'))return {eligible:false,candidates:[],reason:'Kings of Middle-earth is not enabled.'};
 const action=kingsChieftainActionAvailable(),candidates=[];
 for(const [name,def] of Object.entries(kingsChieftainDefs)){
  const v=state.kings?.darkChieftains?.[name];
  if(!v||v.status!=='not-in-play')continue;
  const atWar=def.requires.some(n=>Number(nationPoliticalStatus(n)?.position)===3)||(name==='Ugluk'&&state.fellowship?.revealed===true);
  if(!atWar)continue;
  const armies=state.armies.filter(a=>a.side==='shadow'&&armyNationList(a).includes(def.armyNation));
  if(!armies.length)continue;
  candidates.push({name,def,armies});
 }
 return {eligible:candidates.length>0&&action.available,candidates,action,reason:!candidates.length?'No Dark Chieftain currently meets both its political prerequisite and placement-army requirement.':action.reason};
}
function kingsMilitaryPlacementScore(army){
 const t=quellerTargetSelection(army),p=quellerArmyRecordProfile(army);const value=p?(p.isGarrison?p.strongholdAdjusted:p.base):0;
 if(!t?.target)return {army,target:null,priority:99,distance:99,value,score:-9999};
 const priority=Number(t.target.priority)||99,distance=Number(t.target.distance)||99;
 return {army,target:t.target,priority,distance,value,score:10000-priority*500-distance*25+value};
}
function kingsRecommendChieftain(){
 const e=kingsChieftainEligibility();if(!e.candidates.length)return {status:'none',reason:e.reason,action:e.action,candidates:[]};
 const fellowshipKnown=state.fellowship?.revealed&&state.fellowship.location&&state.fellowship.location!=='Mordor Track';
 const ugluk=e.candidates.find(c=>c.name==='Ugluk');
 if(ugluk&&fellowshipKnown){
  const adjacent=ugluk.armies.filter(a=>(mapAdjacency[a.region]||[]).includes(state.fellowship.location)&&!choiceRejected({mode:'chieftain',name:'Ugluk',armyId:a.id},'Muster'));
  if(adjacent.length){
   const ranked=adjacent.map(kingsMilitaryPlacementScore).sort((a,b)=>b.score-a.score);
   return {status:e.action.available?'recommended':'waiting-die',name:'Ugluk',display:'Uglúk',region:ranked[0].army.region,armyId:ranked[0].army.id,reason:`Uglúk takes priority because an eligible Isengard army in ${ranked[0].army.region} is adjacent to the revealed Fellowship in ${state.fellowship.location}, making his Hunt ability immediately relevant.`,basis:'hunt',action:e.action,candidates:e.candidates};
  }
 }
 const ranked=[];
 for(const c of e.candidates)for(const a of c.armies){if(choiceRejected({mode:'chieftain',name:c.name,armyId:a.id},'Muster'))continue;const m=kingsMilitaryPlacementScore(a);ranked.push({...m,name:c.name,display:c.def.label});}
 ranked.sort((a,b)=>b.score-a.score||a.name.localeCompare(b.name));
 if(!ranked.length)return {status:'none',reason:'Eligible Dark Chieftains have no legal placement army recorded.',action:e.action,candidates:e.candidates};
 const b=ranked[0],target=b.target?` Its army's current Queller target is ${b.target.region} (priority #${b.priority}, distance ${b.distance}).`:'';
 return {status:e.action.available?'recommended':'waiting-die',name:b.name,display:b.display,region:b.army.region,armyId:b.army.id,reason:`Deploy ${b.display} with the Shadow army in ${b.army.region}; among currently eligible placements, that army best supports the existing Queller military target evaluation.${target}`,basis:'military',action:e.action,candidates:e.candidates};
}
function kingsChieftainRecommendationHTML(){
 if(!state.expansions.includes('kings'))return '';
 const r=kingsRecommendChieftain();
 if(r.status==='none')return '';
 const status=r.status==='recommended'?'Deployment opportunity':'Eligible, awaiting die';
 return `<div class="notice kings-deploy"><strong>Extended Queller · Dark Chieftain</strong><br><b>${esc(status)}: ${esc(r.display)}</b> → ${esc(r.region)}<br><span>${esc(r.reason)}</span>${r.status==='waiting-die'?`<br><small>${esc(r.action?.reason||'An eligible action result is required.')}</small>`:`<br><button class="primary" data-muster-chief="${esc(r.action.dice[0].id)}">Resolve deployment</button>`}</div>`;
}
function kingsHTML(){
 if(!state.expansions.includes('kings'))return `<section class="panel"><p class="eyebrow">EXTENDED QUELLER</p><h2>Kings of Middle-earth</h2><p class="muted">Kings is not enabled for this game.</p></section>`;
 const e=kingsCorruptionEligibility(),d=state.kings.corruptionDecision;
 const chiefStatus=Object.entries(state.kings.darkChieftains).map(([name,v])=>`<div class="kings-card status-card"><div><strong>${esc(name)}</strong><small>${esc(v.nation)}</small></div><div class="counterline"><span>Status</span><strong>${v.status==='in-play'?'In play':v.status==='eliminated'?'Eliminated':'Not in play'}</strong></div>${v.status==='in-play'?`<small>${esc(v.location||'Location not recorded')}</small>`:''}</div>`).join('');
 const sovEdit=Object.entries(state.kings.sovereigns).map(([name,v])=>`<div class="kings-card"><strong>${esc(name)}</strong><small>Resistance ${XE()?.resistance[name]||'—'}</small>${v.status==='unawakened'&&Number(v.corruptionLevel)>=XE()?.resistance[name]?'<p class="notice warning">Resistance reached — confirm the corrupted status.</p>':''}<label>Status<select data-kings-sovereign-status="${esc(name)}"><option value="unawakened" ${v.status==='unawakened'?'selected':''}>Unawakened</option><option value="awakened" ${v.status==='awakened'?'selected':''}>Awakened</option><option value="corrupted" ${v.status==='corrupted'?'selected':''}>Corrupted</option><option value="eliminated" ${v.status==='eliminated'?'selected':''}>Eliminated</option></select></label><label>Corruption level<input type="number" min="0" data-kings-corruption-level="${esc(name)}" value="${Number(v.corruptionLevel)||0}"></label><label>Tiles<input type="number" min="0" data-kings-corruption-tiles="${esc(name)}" value="${Number(v.corruptionTiles)||0}"></label></div>`).join('');
 const chiefEdit=Object.entries(state.kings.darkChieftains).map(([name,v])=>`<div class="kings-card"><strong>${esc(name)}</strong><label>Status<select data-kings-chief-status="${esc(name)}"><option value="not-in-play" ${v.status==='not-in-play'?'selected':''}>Not in play</option><option value="in-play" ${v.status==='in-play'?'selected':''}>In play</option><option value="eliminated" ${v.status==='eliminated'?'selected':''}>Eliminated</option></select></label>${v.status==='in-play'?'<label>Assign to army<select data-kings-chief-army="'+esc(name)+'"><option value="">Not assigned</option>'+state.armies.filter(a=>a.side==='shadow'&&fpArmyUnits(a)>0).map(a=>'<option value="'+esc(a.id)+'" '+(v.attachedTo===a.id?'selected':'')+'>'+esc(a.region)+'</option>').join('')+'</select></label>':''}</div>`).join('');
 return `<section class="panel"><p class="eyebrow">EXTENDED QUELLER · KINGS</p><h2>Kings status</h2><div class="notice"><strong>Shadow Ruler die:</strong> ${state.kings.rulerDice.shadowInPool?'in Action Dice Pool':'not currently in pool'} · <strong>FP Ruler die:</strong> ${state.kings.rulerDice.freePeoplesInPool?'in Action Dice Pool':'not currently in pool'}</div><h3>Sovereigns</h3>${XE()?.corruptionFocus(state)?'<p class="notice">Queller focus: '+esc(XE().corruptionFocus(state))+'</p>':''}<div class="kings-grid">${sovEdit}</div><h3>Dark Chieftains</h3><div class="kings-grid">${chiefStatus}</div>${kingsChieftainRecommendationHTML()}${XE()?kingsAttemptHTML():''}<details class="exception-edit"><summary>Edit exceptional state</summary><p class="muted">Reconcile the physical board.</p><h3>Dark Chieftains</h3><div class="kings-grid">${chiefEdit}</div></details></section>`;
}


// v1.33 managed Shadow cards. Old saves retain the original physical hand.
const CE=()=>window.CardEngine, CC=()=>window.CardCatalog, TE=()=>window.TableEffects, XE=()=>window.ExceptionEngine;
let exceptionDraft=null;
let tableDraft=null;
let cardDieId=null, cardEditId=null, cardPhysicalDeck='character', recommendedCardMode=null;
function managedCardsBlocked(){return !!state.cardDecks&&(state.cardDecks.required.length>0||!!TE()?.pending(state)||!!state.cardDecks.pendingEffect||!!state.cardDecks.pendingDraw||CE().overflow(state).length>0||state.cardDecks.mode==='physical'&&state.cardDecks.factionCycles>(state.cardDecks.factionCycleAcknowledged||0));}
const cardDeckLabel=d=>({character:'Character',strategy:'Strategy',faction:'Faction',ordinary:'Ordinary Event'})[d]||d;
const cardExpLabel=e=>({base:'Base',lords:'Lords',kings:'Kings',warriors:'Warriors'})[e]||e;
function cardDisplay(c){return cardDeckLabel(c.deck)+' #'+c.number+' · '+cardExpLabel(c.expansion)+' — '+c.name;}
function cardSetupHTML(){return '<h3>Shadow card decks</h3><label class="field">Card tracking<select id="card-mode"><option value="virtual">Virtual decks — shuffle and draw automatically</option><option value="physical">Physical decks — enter drawn card IDs</option></select></label><p class="muted">The complete standard Shadow catalogue is built in. The selected expansions determine which cards are included. All three expansions: 30 Character, 28 Strategy and 20 Faction cards. No manual catalogue entry required.</p>';}
function initManagedCards(mode){if(!CE())return;CE().initialise(state,mode);}
function cardInitiativeLabel(c){return c.deck==='faction'?'No Combat half':Number.isFinite(c.initiative)?'Initiative '+c.initiative:Array.isArray(c.initiativeRange)?'Initiative '+c.initiativeRange.join('–')+' (conditional)':'Initiative unknown';}
function cardPriority(c){return CE().pref(c,state.strategy);}
const EP=()=>window.EventPlayability;
const ES=()=>window.EventSelection;
function managedSelection(die,mode='auto'){return ES()?.evaluate(state,die,{mode,assess:c=>eventCardAssessment(c,die),allowDraw:deck=>!choiceRejected({deck}),allowCorsairs:!choiceRejected({action:'move-corsairs'},'Faction')})||null;}
function cardModalSelection(die){return managedSelection(die,recommendedCardMode?.dieId===die?.id&&modal==='card-action'?recommendedCardMode.mode:'auto');}
function cardQuestion(die){const r=cardModalSelection(die);return r&&['check-card','check-priority','check-initiative','check-symbol'].includes(r.action)?r:null;}
function eventCardAssessment(c,die=null){if(choiceRejected({cardId:c.id}))return {status:'blocked',reason:'Skipped for this action. Still in hand; reconsider after the next action or manually.',verified:[],manual:true};if(state.cardDecks&&EP())return EP().effective(state,c,die);return {status:c.playable===true?'ready':c.playable===false?'blocked':'needs-confirmation',reason:'Confirm all prerequisites and that the effect is useful.',verified:[]};}
function eventCardPlayable(c,die=null){const a=eventCardAssessment(c,die);return a.status==='ready'?true:a.status==='blocked'?false:null;}
function answerEventCard(c,die,value){if(state.cardDecks&&EP())return EP().answer(state,c,die,value);c.playable=value;return true;}
function managedEventPreview(die){if(ES())return managedSelection(die);const pending=managedPendingLegality(die);return pending?{flowchart:'Event',status:'recommended',action:'check-card',label:'Check '+pending.name,reason:eventCardAssessment(pending,die).reason,cardId:pending.id}:managedCardFlow(die);}
function eventAssessmentHTML(c){const a=eventCardAssessment(c),label=a.status==='ready'?'Playable':a.status==='blocked'?'Not playable':'Check required';return '<div class="event-assessment '+a.status+'"><strong>'+label+'</strong>'+(a.manual?' · confirmed':' · board assessment')+'<small>'+esc(a.reason)+'</small>'+ (a.verified?.length?'<small>'+esc(a.verified.join(' · '))+'</small>':'')+'</div>'+(ER()?'<details class="card-quick-guide"><summary>Card effect &amp; prerequisites</summary>'+cardEffectGuide(c,null,false)+'</details>':'');}
function eventHandChoices(c){const a=eventCardAssessment(c);const button=(value,caption)=>'<button class="secondary" data-card-legal="'+esc(c.id)+'" data-legal-value="'+value+'">'+caption+'</button>';if(a.manual)return button('clear','Recheck');if(a.status==='blocked')return '';if(a.status==='ready')return button('no','No useful effect');return button('yes','Yes, playable')+button('no','No');}

function managedCardSort(pool){const ordinary=CE().hand(state,'ordinary'),faction=CE().hand(state,'faction');const full=c=>c.deck==='faction'?faction.length>=4:ordinary.length>=6;return pool.slice().sort((a,b)=>Number(full(b))-Number(full(a))||Number(a.deck==='faction')-Number(b.deck==='faction')||(Number.isFinite(a.initiative)?a.initiative:Infinity)-(Number.isFinite(b.initiative)?b.initiative:Infinity));}
function managedCardFlow(die=null){const d=state.cardDecks;if(!d)return null;if(ES())return cardModalSelection(die);const ordinary=CE().hand(state,'ordinary'),faction=CE().hand(state,'faction');const regularEvent=die?die.symbol==='Event'&&die.kind!=='faction':state.dice.some(x=>!x.used&&!x.discarded&&x.symbol==='Event');const cardDraw=die?die.symbol==='Card Draw':state.dice.some(x=>!x.used&&!x.discarded&&x.symbol==='Card Draw');const factionDraw=die?.kind==='faction'&&String(die.symbol).includes('Draw');const factionPlay=die?.kind==='faction'&&String(die.symbol).includes('Play');let allowed=die?(factionPlay?faction:regularEvent?state.cards:die.symbol==='Card Draw'||factionDraw?[]:ordinary.filter(c=>c.type&&String(die.symbol).toLowerCase().includes(c.type))):state.cards;
 const sorted=managedCardSort;
 const play=c=>({flowchart:'Event',status:'recommended',action:c.deck==='faction'?'play-faction-card':'play-card',cardId:c.id,cardName:c.name,label:'Play '+c.name,reason:'Queller Event priority; confirm the physical card is legal and has an effect.'});
 const draw=deck=>deck&&!choiceRejected({deck})&&CE().canDraw(state,deck)?{flowchart:'Event',status:'recommended',action:deck==='faction'?'draw-faction-event':'draw-preferred-event',deck,label:'Draw '+cardDeckLabel(deck)+' card',reason:'Queller card-draw priority.'}:null;
 if(die?.kind==='faction'){const fr=stage5FactionFlow(factionPlay?'play-event':'draw-event',die);if(fr?.action==='move-corsairs')return {status:'none',reason:fr.reason};if(factionPlay&&fr?.action==='play-faction-card'){const card=state.cards.find(x=>x.id===fr.cardId);if(card&&eventCardPlayable(card,die)===true)return play(card);}}
 const preferred=sorted(allowed.filter(c=>eventCardPlayable(c,die)===true&&cardPriority(c)===true))[0];if(preferred)return play(preferred);
 if(factionPlay){const c=allowed.find(c=>eventCardPlayable(c,die)===true);if(c)return play(c);}
 if(factionDraw)return draw('faction')||{status:'none',reason:'Faction deck exhausted.'};
 if(!regularEvent&&!cardDraw)return {status:'none',reason:'No confirmed playable preferred card for this die.'};
 if(ordinary.length<4||cardDraw)return draw(CE().preferredDeck(state))||{status:'none',reason:'Ordinary decks exhausted.'};
 if(state.expansions.includes('warriors')&&faction.length<3){const r=draw('faction');if(r)return r;}
 const any=sorted(allowed.filter(c=>eventCardPlayable(c,die)===true))[0];if(any)return play(any);
 return draw(CE().preferredDeck(state))||{status:'none',reason:'Ordinary decks exhausted.'};
}
function managedCardStatusHTML(){const d=state.cardDecks;if(!d)return '';const ordinary=CE().hand(state,'ordinary'),faction=CE().hand(state,'faction'),over=CE().overflow(state);return '<div class="notice"><strong>Shadow hand · '+ordinary.length+'/6 Event'+(state.expansions.includes('warriors')?' · '+faction.length+'/4 Faction':'')+'</strong><br><span>'+ (d.mode==='virtual'?'Virtual decks · '+CE().decks.filter(k=>k!=='faction'||state.expansions.includes('warriors')).map(k=>cardDeckLabel(k)+' '+d.remaining[k].length+' left').join(' · '):'Physical deck tracking')+'</span>'+(d.factionCycles?'<br>Faction deck renewals: '+d.factionCycles:'')+(d.catalogNotice?'<br><span class="muted">'+esc(d.catalogNotice)+'</span>':'')+(over.length?'<br><strong>Discard required: '+over.map(o=>o.count+' '+cardDeckLabel(o.deck)).join(', ')+'</strong>':'')+(d.pendingEffect?'<br><strong>Resolve '+esc(d.pendingEffect.name)+' before continuing.</strong>':'')+(d.table.length?'<br><strong>Cards in play: '+d.table.length+(TE()?.attention(state).length?' · '+TE().attention(state).length+' need removal check':'')+'</strong>':'')+'<br><button class="quiet" id="open-managed-hand">View Shadow hand &amp; cards in play</button></div>';}
function exceptionPanelHTML(){
 const x=XE();if(!x||state.pendingRecommendedPhysical||managedCardsBlocked()||state.activeBattle?.combatVersion===1)return '';if(x.pendingAttempt(state))return kingsAttemptHTML();
 const parts=[];
 if(state.phase==='shadow-roll'&&state.expansions.includes('lords')){
  parts.push('<div class="panel inset"><h3>Free Peoples Keeper die</h3>'+toggleHTML({id:'keeper-eye',icon:'hunt-tile',label:'Selected Keeper result is Eye',checked:!!state.keeperEye})+(state.keeperEye&&x.active(state,'lords:character:26')&&!x.has(state,'lore')?'<p> Lore of the Elven Rings: change one rolled Shadow result.</p><label class="field">Die to change<select id="lore-die">'+state.dice.filter(d=>!d.used&&!d.discarded).map(d=>'<option value="'+esc(d.id)+'">'+esc(d.kindLabel||d.kind)+' · '+esc(d.symbol)+'</option>').join('')+'</select></label><button class="secondary full" id="lore-select">Choose new face</button>':'')+'</div>');
 }
 if(state.phase==='shadow-actions'){
  const options=x.options(state),converted=state.dice.filter(d=>!d.used&&!d.discarded&&d.conversion&&!d.armyMovesUsed);
  if(options.length||converted.length)parts.push('<section class="panel inset"><h3>Special actions</h3>'+options.map(o=>'<button class="secondary full" data-exception-convert="'+esc(o.dieId)+'" data-exception-type="'+o.type+'" data-exception-face="'+(o.face||'')+'">'+esc(o.label)+'</button>').join('')+converted.map(d=>'<button class="quiet full" data-exception-undo="'+esc(d.id)+'">Restore '+esc(d.conversion.original)+'</button>').join('')+'</section>');
  if(state.expansions.includes('kings')){
   parts.push(kingsAttemptHTML());
   if(state.fellowship?.revealed&&state.kings.darkChieftains.Ugluk?.status==='not-in-play'){
    const rs=state.fellowship.location,regions=[rs,...mapRegions.filter(r=>areAdjacentRegions(rs,r.name)).map(r=>r.name)].filter((r,i,a)=>r&&a.indexOf(r)===i&&!state.armies.some(a=>a.side==='free-peoples'&&a.region===r)&&!(state.regionStatus[r]?.owner==='free-peoples'&&state.regionStatus[r]?.stronghold==='yes'&&!state.regionStatus[r]?.conquered));
    const dice=M().availableDice(state,'chieftain');if(regions.length&&dice.length)parts.push('<details class="panel inset"><summary>Recruit Uglúk near revealed Fellowship</summary><label class="field">Placement<select id="ugluk-placement">'+regions.map(r=>'<option>'+esc(r)+'</option>').join('')+'</select></label><label class="field">Die<select id="ugluk-die">'+dice.map(d=>'<option value="'+esc(d.id)+'">'+esc(d.symbol)+'</option>').join('')+'</select></label><button class="primary full" id="ugluk-recruit">Confirm recruitment</button></details>');
   }
  }
  const wk=state.characters?.['Witch-king'];if(state.expansions.includes('lords')&&wk?.status==='in-play'&&wk.variant&&!wk.switchedVersion){const dice=M().availableDice(state).filter(d=>['standard','ruler'].includes(d.kind));if(dice.length)parts.push('<details class="panel inset"><summary>Replace Witch-king version (once per game)</summary><label class="field">Muster die<select id="switch-die">'+dice.map(d=>'<option value="'+esc(d.id)+'">'+esc(d.symbol)+'</option>').join('')+'</select></label><button class="secondary full" id="switch-witch">Confirm replacement</button></details>');}
  if(state.dice.some(d=>!d.used&&!d.discarded&&!String(d.symbol).startsWith('Eye')))parts.push('<details class="panel inset"><summary>Free Peoples card blocks an action</summary><p>Only remove a card if it prevents the action Queller is trying to perform.</p><label class="field">Blocking card<input id="block-card" placeholder="Card name or number"></label><label class="field">Blocked action<input id="block-action" placeholder="Intended Queller action"></label><label class="field">Removal die<select id="block-die">'+state.dice.filter(d=>!d.used&&!d.discarded&&!d.armyMovesUsed&&!String(d.symbol).startsWith('Eye')).map(d=>'<option value="'+esc(d.id)+'">'+esc(d.symbol)+'</option>').join('')+'</select></label><button class="secondary full" id="block-confirm">Confirm removal</button></details>');
 }
 const reg=state.regionStatus?.[state.fellowship?.location];if(state.cardDecks?.table.some(c=>['base:character:15','base:character:16','lords:character:25','lords:character:28'].includes(c.id))&&reg?.owner==='free-peoples'&&!reg.conquered&&['city','stronghold'].includes(reg.settlementType)&&!x.has(state,'fellowship-declare'))parts.push('<div class="notice"><strong>Fellowship declaration</strong><p>Only if the Fellowship actually declared here.</p><button class="secondary full" id="declaration-confirm">Confirm declaration at '+esc(state.fellowship.location)+'</button></div>');
 if(state.expansions.includes('warriors')&&state.phase==='free-peoples'){const fly=state.exceptionHistory?.find(h=>h.type==='fly');parts.push('<details class="panel inset"><summary>Fly, You Fools! (if played)</summary>'+(fly?'<p>Roll '+fly.roll+' · '+(fly.roll===1?'Queller loses':'Queller wins')+'</p>':'<button class="secondary full" id="fly-roll">Resolve the card · D6</button>')+'</details>');}
 const u=state.kings?.darkChieftains?.Ugluk;if(state.expansions.includes('kings')&&state.phase==='free-peoples'&&u?.status==='in-play'&&u.location&&(u.location===state.fellowship.location||areAdjacentRegions(u.location,state.fellowship.location)))parts.push('<div class="notice"><strong>Uglúk · Hunt re-roll</strong><p>Apply the printed We March Day and Night ability when resolving the Hunt.</p></div>');
 const captain=x.captainCandidates(state);if(captain.length)parts.push('<div class="notice"><strong>Captain of Despair</strong><p>After resolving the action, confirm the card stayed in play. These dice count for Hunts, not Sovereign corruption.</p>'+captain.map(d=>'<div class="table-effect-actions"><button class="primary" data-captain-yes="'+esc(d.id)+'">Add '+esc(d.symbol)+' to Hunt Box</button><button class="secondary" data-captain-no="'+esc(d.id)+'">Did not qualify</button></div>').join('')+'</div>');
 return parts.join('');
}
function kingsAttemptHTML(){
 const x=XE(),e=kingsCorruptionEligibility(),d=state.kings.corruptionDecision,focus=x?.corruptionFocus(state),current=x&&d?.actionKey===x.actionKey(state)&&d.turn===state.turn&&!d.resolved;
 if(!e.eligible&&!current)return focus&&state.phase==='shadow-actions'?'<div class="notice"><strong>Corruption focus: '+esc(focus)+'</strong><p>'+esc(e.reason)+'</p></div>':'';
 if(current&&!d.useEye)return '<div class="notice"><strong>Sovereign corruption: not this action</strong><p>Continue with Queller’s action.</p>'+(unusedShadowDiceCount()===0?'<button class="primary full" id="kings-decline">Continue to Free Peoples</button>':'')+'</div>';
 if(current&&d.useEye&&d.target&&e.eligible&&e.targets.includes(d.target)){
  const v=state.kings.sovereigns[d.target],limit=x.resistance[d.target];
  return '<section class="panel inset corruption-attempt"><h3>Corrupt '+esc(d.target)+'</h3><div class="counterline"><span>Corruption / resistance</span><strong>'+Number(v.corruptionLevel||0)+' / '+limit+'</strong></div><div class="counterline"><span>Tiles on Sovereign</span><strong>'+Number(v.corruptionTiles||0)+'</strong></div><div class="counterline"><span>Eyes after this action</span><strong>'+e.eyes+' → '+(e.eyes-1)+'</strong></div><ol><li>Remove one Eye result from the physical Hunt Box.</li><li>Draw '+Math.min(3,e.eyes-1)+' eligible tiles; replace excluded Eye, special and Sméagol tiles. Place any Kings zero-value tile as required.</li><li>Choose the corruption tile and return the others. Enter the total on this Sovereign after the draw.</li></ol><label class="field">New total corruption<input id="attempt-level" type="number" inputmode="numeric" min="'+(v.corruptionLevel||0)+'" value="'+(v.corruptionLevel||0)+'"></label><label class="field">Total tiles before resolving corruption threshold<input id="attempt-tiles" type="number" inputmode="numeric" min="0" value="'+(v.corruptionTiles||0)+'"></label><input id="attempt-status" type="hidden" value="unawakened"><p id="attempt-result">Resistance '+limit+': at or above this total, replace the Sovereign with its corrupted figure at home, discard the highest tile and return the rest. Otherwise Queller will target this Sovereign again next turn.</p><button class="primary full" id="attempt-confirm">Confirm physical result &amp; spend 1 Eye</button></section>';
 }
 return e.eligible?'<section class="panel inset"><h3>Sovereign corruption</h3><p>'+e.eyes+' Eyes available · '+e.targets.map(esc).join(', ')+'</p><button class="primary full" id="kings-corruption-roll">'+(focus?'Continue corruption of '+esc(focus):'Roll corruption decision')+'</button></section>':'';
}
function exceptionModalHTML(){
 const d=state.dice.find(a=>a.id===exceptionDraft?.dieId),x=XE();if(!d||!x)return '';
 return '<div class="modal-bg" id="modal-bg"><section class="modal"><div class="modal-head"><h2>Change rolled result</h2><button class="quiet" id="close">Close</button></div><p>'+esc(d.symbol)+' →</p><div class="table-effect-actions">'+(x.faces[d.kind||'standard']||[]).filter(f=>f!==d.symbol).map(f=>'<button class="secondary" data-lore-face="'+esc(f)+'">'+esc(f)+'</button>').join('')+'</div></section></div>';
}
function bindExceptions(){
 const x=XE();if(!x)return;const by=id=>document.getElementById(id),on=(id,f)=>{if(by(id))by(id).onclick=f;};
 if(by('fp-roll-count'))by('fp-roll-count').oninput=()=>{state.fpDice=Math.max(0,Math.min(20,Number(by('fp-roll-count').value)||0));save();};
 if(by('retain-ruler-eye'))by('retain-ruler-eye').onchange=()=>{state.retainRulerEye=by('retain-ruler-eye').checked;save();render();};
 if(by('keeper-eye'))by('keeper-eye').onchange=()=>{if(state.phase!=='shadow-roll'||x.has(state,'lore'))return;state.keeperEye=by('keeper-eye').checked;save();render();};
 on('lore-select',()=>{const id=by('lore-die').value;if(!id)return;exceptionDraft={dieId:id};modal='exception-lore';render();});
 document.querySelectorAll('[data-lore-face]').forEach(b=>b.onclick=()=>{if(modal!=='exception-lore'||!confirm('Confirm you changed this rolled die using Lore of the Elven Rings?'))return;if(x.lore(state,exceptionDraft.dieId,b.dataset.loreFace)){modal=null;exceptionDraft=null;save();render();}});
 document.querySelectorAll('[data-exception-convert]').forEach(b=>b.onclick=()=>{if(managedCardsBlocked()||M().partial(state))return;const {exceptionConvert:id,exceptionType:type,exceptionFace:face}=b.dataset;if(type==='sorcery'){if(confirm('Confirm the Mouth of Sauron used Great Sorcery with his own army, and you updated the board?')&&x.sorcery(state,id))routeAfterShadowAction();return;}if(confirm('Use this result as '+face+'? No die is spent until the action is resolved.')&&x.convert(state,id,type,face)){save();render();}});
 document.querySelectorAll('[data-exception-undo]').forEach(b=>b.onclick=()=>{if(x.undo(state,b.dataset.exceptionUndo)){save();render();}});
 for(const [attr,yes] of [['captainYes',true],['captainNo',false]])document.querySelectorAll(yes?'[data-captain-yes]':'[data-captain-no]').forEach(b=>b.onclick=()=>{if(x.captain(state,b.dataset[attr],yes)){save();render();}});
 const btn=by('attempt-confirm'),decision=state.kings?.corruptionDecision;const level=by('attempt-level');if(level)level.oninput=()=>{const r=by('attempt-result');if(r)r.textContent=Number(level.value)>=x.resistance[decision.target]?'Resistance reached — replace the Sovereign at its home region and resolve returned tiles.':'Resistance not reached — Queller will continue targeting this Sovereign next turn.';};
 on('attempt-confirm',()=>{if(by('attempt-confirm')!==btn||managedCardsBlocked()||M().partial(state)||!confirm('Confirm the physical corruption attempt and Eye expenditure?'))return;if(x.corruption(state,decision,{status:Number(by('attempt-level').value)>=x.resistance[decision.target]?'corrupted':'unawakened',level:Number(by('attempt-level').value),tiles:Number(by('attempt-tiles').value)}))routeAfterShadowAction();else alert('This attempt is no longer eligible.');});
 on('kings-decline',()=>{if(unusedShadowDiceCount()===0&&state.kings.corruptionDecision?.actionKey===x.actionKey(state)&&!state.kings.corruptionDecision.useEye)routeAfterShadowAction();});
 on('fly-roll',()=>{if(state.exceptionHistory?.some(e=>e.type==='fly')||!confirm('Confirm the Free Peoples played Fly, You Fools!'))return;const roll=rollD6();x.record(state,{type:'fly',roll});save();render();});
 on('declaration-confirm',()=>{if(confirm('Confirm that the Fellowship actually declared at this settlement, not merely moved or was revealed?')&&x.declare(state,state.fellowship.location)){cardAfterChange();}});
 on('switch-witch',()=>{if(!confirm('Confirm the alternate Witch-king meets all printed prerequisites and the figure/card has been replaced?'))return;if(x.switchWitch(state,by('switch-die').value))routeAfterShadowAction();else alert('Replacement is not eligible.');});
 on('ugluk-recruit',()=>{const region=by('ugluk-placement').value;if(confirm('Confirm this is an eligible free region adjacent to or containing the revealed Fellowship, and place Uglúk there?')&&x.recruitUgluk(state,by('ugluk-die').value,region,region===state.fellowship.location||areAdjacentRegions(region,state.fellowship.location)))routeAfterShadowAction();});
 on('block-confirm',()=>{if(managedCardsBlocked()||!confirm('Confirm the card actually blocked Queller’s intended action, all printed removal costs (including any Ring) were paid, and the physical card was removed?'))return;if(x.blocking(state,by('block-die').value,by('block-card').value,by('block-action').value))routeAfterShadowAction();else alert('Choose the blocking card, intended action and an eligible unused die.');});
 for(const n of ['Mouth of Sauron','Witch-king']){const field=by('variant-'+n.replaceAll(' ','-'));if(field)field.onchange=()=>{if(state.characters[n].status==='in-play'&&state.characters[n].variant&&state.characters[n].variant!==field.value){alert('Use the Muster replacement action for the Witch-king. The Mouth cannot change version during play.');render();return;}state.characters[n].variant=field.value;save();render();};}
}
function variantHTML(){
 if(!state.expansions.includes('lords'))return '';
 return '<div class="panel inset"><h3>Character versions</h3><label class="field">Witch-king<select id="variant-Witch-king" '+(state.characters['Witch-king']?.status==='in-play'&&state.characters['Witch-king']?.variant?'disabled':'')+'><option value="">Not specified</option>'+[['black-captain','Black Captain'],['chief','Chief of the Ringwraiths']].map(([v,l])=>'<option value="'+v+'" '+(state.characters['Witch-king']?.variant===v?'selected':'')+'>'+l+'</option>').join('')+'</select></label><label class="field">Mouth of Sauron<select id="variant-Mouth-of-Sauron" '+(state.characters['Mouth of Sauron']?.status==='in-play'&&state.characters['Mouth of Sauron']?.variant?'disabled':'')+'><option value="">Not specified</option>'+[['messenger','Messenger of the Dark Tower'],['sorcery','Black Númenórean']].map(([v,l])=>'<option value="'+v+'" '+(state.characters['Mouth of Sauron']?.variant===v?'selected':'')+'>'+l+'</option>').join('')+'</select></label></div>';
}
function tableTurnNoticeHTML(){
 const d=state.cardDecks,engine=TE();if(!d?.table.length||!engine||managedCardsBlocked()||state.activeBattle?.combatVersion===1)return '';
 const due=engine.attention(state);const relevant=d.table.filter(c=>{const a=engine.assess(state,c);if(!a.canTrigger)return false;
  if(['base:character:15','base:character:16','base:character:17','lords:character:25','lords:character:27','warriors:faction:3'].includes(c.id))return state.phase==='free-peoples';
  if(XE()&&['lords:character:26','lords:character:28','kings:strategy:25'].includes(c.id))return false;if(c.id==='lords:character:26')return state.phase==='shadow-roll';
  if(c.id==='lords:character:28')return ['free-peoples','shadow-actions','end-turn'].includes(state.phase)&&state.dice.some(d=>d.used&&d.symbol==='Character');
  return c.id==='kings:strategy:25'&&state.phase==='shadow-actions';
 });
 if(!due.length&&!relevant.length)return '';
 return '<div class="notice '+(due.length?'warning':'')+'"><strong>'+(due.length?'Table card removal check':'Ongoing Shadow effects')+'</strong>'+due.map(c=>'<p>'+esc(c.name)+' — '+esc(engine.assess(state,c).expiryDue)+'</p><button class="primary full" data-table-expiry="'+esc(c.id)+'">Confirm removal</button>').join('')+relevant.filter(c=>!due.includes(c)).map(c=>'<p>'+esc(c.name)+' — '+esc(engine.assess(state,c).summary)+'</p><button class="secondary full" data-table-trigger="'+esc(c.id)+'">Check effect</button>').join('')+'</div>';
}
function tableHistoryHTML(){
 const d=state.cardDecks,h=d.tableEffectLog||[];if(!h.length)return '';
 return '<details><summary>Table effect history · '+h.length+'</summary>'+h.slice(-12).reverse().map(r=>'<div class="item"><div><strong>'+esc(d.catalog.find(c=>c.id===r.cardId)?.name||(r.cardId==='chief-spear-of-terror'?'Spear of Terror':r.cardId))+'</strong><small>Turn '+r.turn+' · '+esc(r.kind==='bonus-draw'?'Bonus draw: '+(d.catalog.find(c=>c.id===r.drawnId)?.name||r.drawnId):r.kind==='bonus-exhausted'?'No deck available':r.kind==='bonus-not-applied'?'Bonus not applicable':r.disposition==='discard'?'Card discarded':'Effect recorded')+'</small></div></div>').join('')+'</details>';
}
function tableEffectsHTML(){
 const d=state.cardDecks,engine=TE();if(!d.table.length)return '<details><summary>Cards in play · 0</summary></details>';
 if(!engine)return '<details><summary>Cards in play · '+d.table.length+'</summary>'+d.table.map(c=>'<div class="item"><strong>'+esc(cardDisplay(c))+'</strong><button class="quiet" data-card-table-discard="'+esc(c.id)+'">Discard from table</button></div>').join('')+'</details>';
 return '<section class="panel inset table-effects"><div class="section-head"><h3>Cards in play</h3><span class="pill">'+d.table.length+'</span></div>'+d.table.map(c=>{const a=engine.assess(state,c);if(XE()&&['lords:character:26','lords:character:28','kings:strategy:25'].includes(c.id))a.canTrigger=false;return '<div class="managed-card"><strong>'+esc(cardDisplay(c))+'</strong><p class="muted">'+esc(a.summary)+'</p>'+(a.expiryDue?'<div class="notice warning"><strong>Removal due</strong><p>'+esc(a.expiryDue)+'</p></div>':a.used?'<small>Effect recorded this turn</small>':'')+'<div class="table-effect-actions">'+(a.canTrigger?'<button class="primary" data-table-trigger="'+esc(c.id)+'">Resolve effect</button>':'')+'<button class="'+(a.expiryDue?'primary':'secondary')+'" data-table-expiry="'+esc(c.id)+'">'+(a.expiryDue?'Confirm removal':'Card leaves play')+'</button></div></div>';}).join('')+'</section>';
}
function tableEffectModalHTML(){
 const c=state.cardDecks?.table.find(x=>x.id===tableDraft?.cardId);if(!c||!TE())return '';
 const a=TE().assess(state,c),trigger=tableDraft.kind==='trigger',prompt=trigger?a.trigger:(a.expiryDue?a.expiryDue+' Confirm this card has left play.':a.expiry||'Has the card left play according to its printed effect?');
 return '<div class="modal-bg" id="modal-bg"><section class="modal"><div class="modal-head"><div><p class="eyebrow">ONGOING SHADOW EFFECT</p><h2>'+esc(c.name)+'</h2></div><button class="quiet" id="close">Close</button></div><div class="notice"><strong>'+esc(prompt)+'</strong><p>Confirm the physical effect and any corresponding board updates. No die spent.</p></div>'+(trigger&&c.id==='lords:character:25'?'<div class="table-effect-actions">'+state.cards.filter(h=>h.deck==='character').map(h=>'<button class="secondary" data-table-cost="'+esc(h.id)+'">Discard '+esc(cardDisplay(h))+'</button>').join('')+'<button class="primary" id="table-yes-discard">Discard this card</button></div>':trigger&&a.choice?'<div class="table-effect-actions"><button class="primary" id="table-yes">Yes, keep in play</button><button class="secondary" id="table-yes-discard">Yes, discard card</button></div>':'<button class="primary full" id="table-yes">'+(trigger?'Yes, effect resolved':'Yes, card removed')+'</button>')+'<button class="secondary full" id="table-no">No / return</button></section></div>';
}
function tableBonusHTML(){
 const p=TE()?.pending(state),effect=state.cardDecks?.pendingEffect;if(!p){if(!effect)return '';const c=state.cardDecks.catalog.find(c=>c.id===effect.cardId),die=state.dice.find(d=>state.turn+':'+d.id===effect.origin);return '<div class="notice"><strong>Resolve '+esc(effect.name)+' now</strong>'+ (ER()&&c?cardEffectGuide(c,die,!effect.manual,effect.manual):'<p>Resolve the Event physically, then confirm.</p>')+(effect.manual?'<p>Update all affected regions or counters before finishing. The card’s die has already been spent.</p>':'')+((effect.manual||ER()&&!['tile','table','wound'].includes(ER().model(state,c,die).kind))?'<button class="secondary full" id="effect-open-board">Open board to reconcile</button>':'')+(state.expansions.includes('kings')&&effect.manual?'<button class="secondary full" id="effect-open-kings">Update Sovereigns</button>':'')+'<button class="primary full" id="spear-effect-done">'+(effect.manual?'Yes, board reconciled':'Confirm Event resolved')+'</button></div>';}
 return '<div class="notice warning"><strong>'+(p.source==='chief-spear-of-terror'?'Spear of Terror':'Palantír of Orthanc')+' · bonus draw</strong><p>'+(p.question?esc(p.question):'Draw one '+esc(cardDeckLabel(p.deck))+' card. No additional die is spent.')+'</p>'+(p.question?'<div class="table-effect-actions"><button class="primary" id="table-bonus-yes">Yes, draw</button><button class="secondary" id="table-bonus-no">No, not applicable</button></div>':state.cardDecks.mode==='virtual'?'<button class="primary full" id="table-bonus-draw">Draw bonus card</button>':'')+'</div>';
}
function managedHandHTML(){const d=state.cardDecks,over=CE().overflow(state),bonus=TE()?.pending(state),required=d.pendingDraw?[d.pendingDraw.deck]:d.required.length?d.required:bonus&&!bonus.question?[bonus.deck]:[],deck=required[0]||cardPhysicalDeck;
 const group=(key,limit)=>{const cards=CE().hand(state,key),rank=CE().rank(state,key),recommended=over.some(x=>x.deck===key)?rank.cards[0]:null;return '<div class="section-head"><h3>'+cardDeckLabel(key)+' hand</h3><span class="pill">'+cards.length+'/'+limit+'</span></div>'+(recommended?'<div class="notice warning">'+(rank.complete?'Queller discard recommendation: ':'Provisional discard suggestion (some attributes unknown): ')+esc(recommended.name)+'</div>':'')+(cards.length?cards.map(c=>'<div class="managed-card"><button class="secondary managed-card-title" data-managed-card="'+esc(c.id)+'"><span>'+esc(cardDisplay(c))+'</span><small>'+esc(c.symbol||c.type||'Symbol unverified')+' · '+esc(cardInitiativeLabel(c))+(c.combatName?' · '+esc(c.combatName):'')+(c.faction?' · '+esc(c.faction):'')+' · '+(cardPriority(c)===true?'Preferred':cardPriority(c)===false?'Not preferred':'Preference unknown')+'</small></button>'+eventAssessmentHTML(c)+'<div class="managed-options">'+eventHandChoices(c)+'<button class="quiet" data-card-discard="'+esc(c.id)+'">'+(recommended?.id===c.id?'Discard suggested':'Discard')+'</button></div></div>').join(''):'<p class="muted">No cards in hand.</p>');};
 const options=d.catalog.filter(c=>c.deck===deck&&!state.cards.some(x=>x.id===c.id)&&!d.discarded.includes(c.id)&&!d.table.some(x=>x.id===c.id));
 const physical=d.mode==='physical'&&!bonus?.question?'<div class="panel inset"><h3>'+(bonus?'Record bonus draw':required.length?'Record required draw':'Record physical draw')+'</h3>'+(required.length?'<p class="notice">Next: '+cardDeckLabel(deck)+' deck. '+(bonus?'No additional action die is spent.':d.pendingDraw?'Action die will be spent only when recorded.':'Start-of-turn draw.')+'</p>':'<label class="field">Deck<select id="physical-deck">'+CE().decks.filter(k=>k!=='faction'||state.expansions.includes('warriors')).map(k=>'<option value="'+k+'" '+(k===deck?'selected':'')+'>'+cardDeckLabel(k)+'</option>').join('')+'</select></label>')+'<label class="field">Card identifier<select id="physical-card"><option value="">Select card</option>'+options.map(c=>'<option value="'+esc(c.id)+'">'+esc(cardDisplay(c))+'</option>').join('')+'</select></label><button class="primary full" id="physical-record">Confirm recorded draw</button>'+(d.pendingDraw?skipButton('skip-physical-draw')+'<button class="quiet full" id="physical-cancel">Cancel pending action</button>':'')+(required.length?'<button class="quiet full" id="physical-empty">Deck is exhausted</button>':'')+'</div>':'';
 return '<section class="panel"><div class="section-head"><div><p class="eyebrow">SHADOW DECKS</p><h2>Cards</h2></div><button class="quiet" id="back-to-turn">Turn</button></div>'+managedCardStatusHTML()+(d.mode==='physical'&&d.factionCycles>(d.factionCycleAcknowledged||0)?'<div class="notice"><strong>Faction deck renewed</strong><p>Shuffle the physical Faction discards to create the new deck before drawing again.</p><button class="primary full" id="physical-faction-shuffled">Yes, Faction discards shuffled</button></div>':'')+tableBonusHTML()+huntTileStatusHTML()+physical+tableEffectsHTML()+group('ordinary',6)+(state.expansions.includes('warriors')?group('faction',4):'')+'<details><summary>Discard pile · '+d.discarded.length+'</summary>'+d.discarded.map(id=>'<div class="item">'+esc(cardDisplay(d.catalog.find(c=>c.id===id)||{name:id}))+'</div>').join('')+'</details>'+tableHistoryHTML()+(d.mode==='virtual'?'<details><summary>Record an extra draw from a physical card effect</summary><p class="muted">Only if a resolved effect explicitly grants an extra draw. No action die spent here.</p><label class="field">Deck<select id="extra-card-deck">'+CE().decks.filter(k=>k!=='faction'||state.expansions.includes('warriors')).map(k=>'<option value="'+k+'">'+cardDeckLabel(k)+'</option>').join('')+'</select></label><button class="secondary full" id="extra-card-draw">Confirm extra draw</button></details>':'')+'</section>';
}
function managedPendingLegality(die){
 if(ES()){const q=cardQuestion(die);return q?state.cards.find(c=>c.id===q.cardId):null;}
 if(!die||die.symbol==='Card Draw')return null;
 const isFaction=die.kind==='faction',event=die.symbol==='Event'&&!isFaction;
 if(isFaction&&!String(die.symbol).includes('Play'))return null;
 const pool=state.cards.filter(c=>isFaction?c.deck==='faction':event?true:c.deck!=='faction'&&c.type&&String(die.symbol).toLowerCase().includes(c.type));
 const preferred=pool.filter(c=>cardPriority(c)!==false);
 // Resolve unknown preferred candidates before treating a draw as Queller's choice.
 const unknownPreferred=isFaction?preferred.find(c=>eventCardPlayable(c,die)==null):(()=>{const top=managedCardSort(preferred.filter(c=>eventCardPlayable(c,die)!==false))[0];return top&&eventCardPlayable(top,die)==null?top:null;})();
 if(unknownPreferred)return unknownPreferred;
 if(preferred.some(c=>eventCardPlayable(c,die)===true&&cardPriority(c)===true))return null;
 if(isFaction||event&&CE().hand(state,'ordinary').length>=4&&(!state.expansions.includes('warriors')||CE().hand(state,'faction').length>=3))return pool.find(c=>eventCardPlayable(c,die)==null)||null;
 return null;
}
const ER=()=>window.EventResolution;
function effectSelect(id,options,selected=''){return '<select id="'+id+'">'+options.map(([v,l])=>'<option value="'+esc(v)+'" '+(String(v)===String(selected)?'selected':'')+'>'+esc(l)+'</option>').join('')+'</select>';}
function cardEffectGuide(c,die,fields=true,manual=false){
 if(!ER()||!c)return '';
 const m=ER().model(state,c,die),kind=m.kind;let form='';
 const count=(id,label,max,value)=>'<label class="field">'+esc(label)+'<input type="number" inputmode="numeric" id="'+id+'" min="0" max="'+max+'" value="'+value+'"></label>';
 const select=(id,label,options,selected='')=>'<label class="field">'+esc(label)+effectSelect(id,options,selected)+'</label>';
 if(fields&&!manual){
  if(kind==='tile')form='<p><strong>'+ (state.fellowship.location==='Mordor Track'?'Add the tile to the physical Hunt Pool now.':'Set the physical tile aside; add it when the Fellowship enters Mordor.')+'</strong> The app records its status automatically.</p>';
  else if(kind==='wound')form='<p>Corruption: <strong>'+state.corruptionPoints+' → '+Math.min(12,Number(state.corruptionPoints||0)+(Number(state.corruptionPoints||0)<=3?2:1))+'</strong></p>';
  else if(kind==='candles'||kind==='hunt')form=select('effect-gain','Corruption actually gained',[['','Select result'],...Array.from({length:kind==='candles'?4:13},(_,i)=>[String(i),String(i)])])+(kind==='hunt'?select('effect-reveal','Fellowship after resolving',[['','Unchanged'],['yes','Revealed'],['no','Hidden']]):'')+(kind==='hunt'?'<p class="muted">For casualties, movement or other changes, use Resolve on board instead.</p>':'');
  else if(kind==='weather')form=select('effect-region','Adjacent Fellowship region',[['','Choose destination'],...(mapAdjacency[state.fellowship.location]||[]).map(r=>[r,r])]);
  else if(kind==='denethor'){const a=state.armies.filter(a=>a.region==='Minas Tirith'&&a.side==='free-peoples'&&a.units.leadership>0);form=a.length?select('effect-army','Remove one ordinary Leader',a.map(x=>[x.id,armyNationList(x).join(' · ')||'Free Peoples']),a[0].id):'<p>No ordinary Leader recorded in Minas Tirith. Check the physical board before confirming.</p>';}
  else if(kind==='will')form=select('effect-count','Unused Will of the West dice discarded',[['','Choose number'],...Array.from({length:state.fpDice+1},(_,i)=>[String(i),String(i)])]);
  else if(kind==='eyes')form=[0,1,2].map(i=>select('effect-eye-'+i,'Die '+(i+1),[['','None'],...m.eyes.map(d=>[d.id,d.symbol+' · '+(d.kindLabel||d.kind||'Standard')])])).join('');
  else if(kind==='upgrade')form=[0,1].map(i=>select('effect-upgrade-'+i,'Upgrade '+(i+1),[['','None'],...m.upgrade.map(a=>[a.id,a.region+' · '+a.units.regular+' Regular'])])).join('');
  else if(kind==='winged')form='<p>Each selected army receives one Nazgûl. Check the physical reserve.</p><div class="checks">'+m.winged.map(a=>toggleHTML({dataKey:'effect-winged',dataValue:a.id,checked:true,icon:'character',label:a.region})).join('')+'</div>';
  else if(kind==='activate-balrog')form='<p>Activate Balrog now; the app updates his active status. If a different printed option is needed, use Resolve on board.</p>';
  else if(kind==='recruit')form='<p>Confirm actual figures available and legal placements. Adjust counts for shortages or stacking.</p>'+m.slots.map((slot,i)=>{
    const prefix='effect-slot-'+i,region=slot.regions.length===1?slot.regions[0]:'';
    return '<div class="effect-recruit-row"><h4>'+esc(slot.nation)+' · '+(i+1)+'</h4>'+(region?'<strong>'+esc(region)+'</strong><input type="hidden" id="'+prefix+'-region" value="'+esc(region)+'">':select(prefix+'-region','Placement region',[['','Choose region'],...slot.regions.map(r=>[r,r])]))+
    '<div class="effect-counts">'+(slot.type!=='elite'?count(prefix+'-regular','Regular',slot.count,slot.count):'<input type="hidden" id="'+prefix+'-regular" value="0">')+(slot.type!=='regular'?count(prefix+'-elite','Elite',slot.count,slot.type==='elite'?slot.count:0):'<input type="hidden" id="'+prefix+'-elite" value="0">')+(slot.nazgul?count(prefix+'-nazgul','Nazgûl',slot.nazgul,slot.nazgul):'<input type="hidden" id="'+prefix+'-nazgul" value="0">')+'</div></div>';
   }).join('');
  else if(kind==='table')form='<p>Keep this card in play; the app records the ongoing effect.</p>';
  else form='<p>After following the instructions, record the actual affected regions, armies and other state on the board. No additional action die is spent.</p>';
 }
 return '<div class="card-effect-guide"><h3>'+esc(cardDisplay(c))+'</h3><strong>Can this be played?</strong><p>'+esc(ER().guidance?.(c)||'Check legal targets and prerequisites.')+'</p><strong>What to do on the board</strong><p>'+esc(m.instruction)+'</p><small>'+esc(c.onTable===true?'Remains in play':c.onTable===false?'Discard after resolving':'Check disposition on physical card')+'</small>'+(fields?'<div class="card-effect-fields">'+form+'</div>':'')+'</div>';
}
function cardEffectAnswer(c,die,manual=false){
 const read=id=>document.getElementById(id)?.value??'',m=ER().model(state,c,die),r=read('effect-region');
 return {manual,gain:read('effect-gain'),revealed:read('effect-reveal'),region:r,adjacent:!!r&&areAdjacentRegions(state.fellowship.location,r),army:read('effect-army'),count:read('effect-count'),eyes:[0,1,2].map(i=>read('effect-eye-'+i)).filter(Boolean),upgrade:[0,1].map(i=>read('effect-upgrade-'+i)).filter(Boolean),winged:[...document.querySelectorAll('[data-effect-winged]:checked')].map(x=>x.dataset.effectWinged),slots:m.slots.map((slot,i)=>({region:read('effect-slot-'+i+'-region'),regular:read('effect-slot-'+i+'-regular'),elite:read('effect-slot-'+i+'-elite'),nazgul:read('effect-slot-'+i+'-nazgul')}))};
}
function effectDisposition(c){return c.onTable===true?'table':c.onTable===false?'discard':document.getElementById('managed-destination')?.value==='table'?'table':'discard';}
function huntTileStatusHTML(){const ts=Object.entries(state.specialHuntTiles||{});return !ts.length?'':'<details class="panel inset"><summary>Special Hunt tiles · '+ts.length+'</summary>'+ts.map(([id,t])=>'<div class="item"><div><strong>'+esc(t.name)+'</strong><small>'+esc(t.icons)+' · '+(t.status==='set-aside'?'Set aside for Mordor':t.status==='in-pool'?'In Hunt Pool':'Removed')+'</small></div>'+(t.status==='in-pool'?'<button class="quiet" data-tile-removed="'+esc(id)+'">Remove tile</button>':'')+'</div>').join('')+'</details>';}
function cardModalHTML(){const c=state.cards.find(x=>x.id===cardEditId),die=state.dice.find(x=>x.id===cardDieId);let body='';
 if(modal==='card-edit'&&c){
 body='<p class="notice">'+esc(cardDisplay(c))+'</p><label class="field">Printed action symbol<select id="managed-type">'+['','character','army','muster'].map(x=>'<option value="'+x+'" '+((c.symbol||(c.type==='faction'?'':c.type)||'')===x?'selected':'')+'>'+(x||'Unknown')+'</option>').join('')+'</select></label>'+
 (c.deck==='faction'?'<p class="muted">Faction Event cards do not have a Combat card half.</p>':'<p class="muted">'+esc(cardInitiativeLabel(c))+(c.combatName?' · '+esc(c.combatName):'')+'</p><label class="field">Combat initiative (fixed value, if verified)<input type="number" inputmode="numeric" min="0" max="99" id="managed-initiative" value="'+(Number.isFinite(c.initiative)?c.initiative:'')+'"></label>')+
 [['fellowshipRevealed','Fellowship revealed condition'],['addsHuntTile','Adds a Hunt tile'],['onTable','Stays on the table when played']].map(([k,label])=>'<label class="field">'+label+'<select id="managed-'+k+'"><option value="" '+(c[k]==null?'selected':'')+'>Unknown</option><option value="true" '+(c[k]===true?'selected':'')+'>Yes</option><option value="false" '+(c[k]===false?'selected':'')+'>No</option></select></label>').join('')+
 (c.deck==='faction'?'<label class="field">Faction role<select id="managed-role">'+['other','attack','move','muster'].map(x=>'<option value="'+x+'" '+(x===c.factionEffect?'selected':'')+'>'+x+'</option>').join('')+'</select></label><label class="field">Faction picture<select id="managed-faction"><option value="">None / unknown</option>'+warriorsFactionDefs.map(n=>'<option '+(n===c.faction?'selected':'')+'>'+esc(n)+'</option>').join('')+'</select></label>':'')+
 '<button class="primary full" id="managed-save">Save details</button>';
}
 else if(die){const r=managedCardFlow(die),card=state.cards.find(x=>x.id===r?.cardId),pending=managedPendingLegality(die),priorityQuestion=r?.action==='check-priority',detailsQuestion=['check-initiative','check-symbol'].includes(r?.action);body='<p class="notice"><strong>'+esc(die.symbol)+'</strong><br>'+esc(pending?'Check '+pending.name:r?.label||r?.reason||'No card action recommended')+'</p><button class="secondary full" id="check-managed-hand">View Shadow hand</button>'+(detailsQuestion?'<div class="notice">'+esc(r.reason)+'</div>'+(card&&ER()?cardEffectGuide(card,die,false):'')+'<button class="primary full" id="managed-priority-details">Card details</button>':pending?'<div class="notice"><strong>'+(priorityQuestion?'Check printed Event criterion':'Can Queller play '+esc(pending.name)+' now?')+'</strong><p>'+esc(ES()?r.reason:eventCardAssessment(pending,die).reason)+'</p>'+ (!priorityQuestion&&eventCardAssessment(pending,die).verified?.length?'<small>Verified: '+esc(eventCardAssessment(pending,die).verified.join(' · '))+'</small>':'')+(priorityQuestion?'':'<small>Confirm each effect is legal and useful, not equivalent to ordinary use of this die, and never a passive-army attack.</small>')+(ER()?cardEffectGuide(pending,die,false):'')+'<div class="managed-options"><button class="primary" id="managed-legal-yes">Yes</button><button class="secondary" id="managed-legal-no">No</button></div></div>':r?.status==='recommended'?(ER()&&card?'':'<p>'+esc(r.reason||'')+'</p>')+(card?(ER()?cardEffectGuide(card,die,!TE()?.spearEligible?.(state,die,card))+(card.onTable==null?'<label class="field">Printed disposition<select id="managed-destination"><option value="discard">Discard</option><option value="table">Keep on table</option></select></label>':'<input type="hidden" id="managed-destination" value="'+(card.onTable?'table':'discard')+'"><p class="muted">'+(card.onTable?'Keep card in play':'Discard after playing')+'</p>')+(TE()?.spearEligible?.(state,die,card)?'<p>Draw the Spear of Terror bonus first.</p>':''):'<label class="field">After playing the card<select id="managed-destination"><option value="discard" '+(card.onTable!==true?'selected':'')+'>Discard</option><option value="table" '+(card.onTable===true?'selected':'')+'>Keep on table</option></select></label><p class="muted">'+(TE()?.spearEligible?.(state,die,card)?'Draw the Spear of Terror bonus before resolving this card.':'Resolve the effect and update the board.')+'</p>'):'')+'<button class="primary full" id="managed-action-yes">'+(card?(TE()?.spearEligible?.(state,die,card)?'Commit card & draw bonus first':(ER()&&ER().model(state,card,die).kind==='manual'?'Commit card & resolve on board':'Confirm effect & spend die')):'Yes, draw — spend die')+'</button>'+(card&&ER()&&!TE()?.spearEligible?.(state,die,card)&&!['manual','tile','table','wound'].includes(ER().model(state,card,die).kind)?'<button class="secondary full" id="managed-resolve-board">Resolve on board instead</button>':''):'')+(r?.status==='recommended'&&choiceIdentity(r,'Event')?skipButton('skip-managed-choice'):'')+'<button class="quiet full" id="managed-action-no">No / return</button>';}
 return '<div class="modal-bg" id="modal-bg"><section class="modal"><div class="modal-head"><div><p class="eyebrow">SHADOW CARDS</p><h2>'+ (modal==='card-edit'?'Card details':'Resolve card action')+'</h2></div><button class="quiet" id="close">Close</button></div>'+body+'</section></div>';
}
function cardActionAvailable(d){if(!d||state.pendingRecommendedPhysical||XE()?.pendingAttempt(state))return false;if(ES()&&ES().dieKind(d)==='none')return false;return state.activeBattle?.combatVersion!==1&&state.cardDecks&&!d.used&&!d.discarded&&!Number(d.armyMovesUsed||0)&&(d.symbol==='Event'||d.symbol==='Card Draw'||d.kind==='faction'&&/Draw|Play/.test(d.symbol)||['Army','Muster','Character','Army / Muster','Character / Muster','Army/Muster','Character/Muster','Muster/Army','Muster/Character'].includes(d.symbol));}
function cardAfterChange(){if(state.cardDecks?.pendingRoute&&!CE().overflow(state).length&&!TE()?.pending(state)&&!state.cardDecks.pendingEffect&&!state.cardDecks.pendingDraw&&!state.cardDecks.required.length&&!(state.cardDecks.mode==='physical'&&state.cardDecks.factionCycles>(state.cardDecks.factionCycleAcknowledged||0))){state.cardDecks.pendingRoute=false;routeAfterShadowAction();}else {save();render();}}
function finishCardDie(d){d.used=true;modal=null;cardDieId=null;recommendedCardMode=null;state.cards.forEach(c=>{c.playable=null;if(EP())EP().clear(c);});if(CE().overflow(state).length||TE()?.pending(state)||state.cardDecks.pendingEffect||state.cardDecks.mode==='physical'&&state.cardDecks.factionCycles>(state.cardDecks.factionCycleAcknowledged||0)){state.cardDecks.pendingRoute=true;tab='cards';save();render();}else routeAfterShadowAction();}
function bindManagedCards(){const by=id=>document.getElementById(id),d=state.cardDecks;if(!d)return;
 const on=(id,fn)=>{if(by(id))by(id).onclick=fn;};
 for(const [attr,kind] of [['tableTrigger','trigger'],['tableExpiry','expiry']])document.querySelectorAll(kind==='trigger'?'[data-table-trigger]':'[data-table-expiry]').forEach(b=>b.onclick=()=>{const request=TE()?.open(state,b.dataset[attr],kind);if(request){tableDraft=request;modal='table-effect';render();}});
 on('table-no',()=>{if(modal==='table-effect'){tableDraft=null;modal=null;render();}});
 document.querySelectorAll('[data-table-cost]').forEach(b=>{const request=tableDraft;b.onclick=()=>{if(modal!=='table-effect'||tableDraft!==request)return;if(!TE()?.confirmEffect(state,request,'hand:'+b.dataset.tableCost))return;modal=null;tableDraft=null;cardAfterChange();};});
 for(const [id,disposition] of [['table-yes','keep'],['table-yes-discard','discard']]){const button=by(id),request=tableDraft;on(id,()=>{if(by(id)!==button||modal!=='table-effect'||tableDraft!==request)return;if(!TE()?.confirmEffect(state,request,disposition)){modal=null;tableDraft=null;render();return;}modal=null;tableDraft=null;cardAfterChange();});}
 const shownEffect=d.pendingEffect,effectButton=by('spear-effect-done');
 on('effect-open-kings',()=>{if(!d.pendingEffect||TE()?.pending(state))return;d.pendingEffect.manual=true;tab='kings';modal=null;save();render();});
 on('effect-open-board',()=>{if(!d.pendingEffect||TE()?.pending(state))return;d.pendingEffect.manual=true;tab='board';modal=null;save();render();});
 on('spear-effect-done',()=>{if(by('spear-effect-done')!==effectButton||d.pendingEffect!==shownEffect||TE()?.pending(state))return;
  const c=d.catalog.find(c=>c.id===shownEffect.cardId),die=state.dice.find(d=>state.turn+':'+d.id===shownEffect.origin);
  let result=null;if(ER()&&c&&!shownEffect.manual){result=ER().prepare(state,c,die,cardEffectAnswer(c,die),()=>crypto.randomUUID());if(!result.ok)return alert(result.reason);if(result.manual){shownEffect.manual=true;save();render();return;}}
  if(!confirm('Confirm the Event effect has been physically resolved and any board changes match?'))return;
  if(result)ER().apply(state,result);d.pendingEffect=null;if(shownEffect.deferredBonus&&c&&die)TE()?.eventPlayed(state,{...die,used:false},c,true,true);cardAfterChange();
 });
 document.querySelectorAll('[data-tile-removed]').forEach(b=>b.onclick=()=>{const t=state.specialHuntTiles?.[b.dataset.tileRemoved];if(t?.status==='in-pool'&&confirm('Confirm this special tile has permanently left the Hunt Pool?')){t.status='removed';save();render();}});

 const shownBonus=TE()?.pending(state);
 for(const [id,yes] of [['table-bonus-yes',true],['table-bonus-no',false]]){const button=by(id);on(id,()=>{if(by(id)!==button||TE()?.pending(state)!==shownBonus)return;if(TE().answerBonus(state,shownBonus.origin,yes))cardAfterChange();});}
 const bonusDraw=by('table-bonus-draw');on('table-bonus-draw',()=>{if(by('table-bonus-draw')!==bonusDraw||TE()?.pending(state)!==shownBonus)return;if(TE().performVirtual(state))cardAfterChange();});
 on('open-managed-hand',()=>{tab='cards';render();});on('back-to-turn',()=>{tab='turn';render();});on('check-managed-hand',()=>{modal=null;tab='cards';render();});on('managed-action-no',()=>{modal=null;render();});
 document.querySelectorAll('[data-managed-card]').forEach(b=>b.onclick=()=>{cardEditId=b.dataset.managedCard;modal='card-edit';render();});
 document.querySelectorAll('[data-card-legal]').forEach(b=>b.onclick=()=>{const c=state.cards.find(x=>x.id===b.dataset.cardLegal);if(c){if(b.dataset.legalValue==='clear'&&EP()){clearSkippedChoice('card:'+c.id);EP().clear(c);}else answerEventCard(c,null,b.dataset.legalValue==='yes');save();render();}});
 document.querySelectorAll('[data-card-discard]').forEach(b=>b.onclick=()=>{const c=state.cards.find(x=>x.id===b.dataset.cardDiscard);if(c&&confirm('Discard '+c.name+'? '+(c.deck==='faction'?'Faction discards recycle when the deck is exhausted.':'This is permanent.'))){CE().move(state,c.id,'discard');cardAfterChange();}});
 document.querySelectorAll('[data-card-table-discard]').forEach(b=>b.onclick=()=>{if(d.table.some(x=>x.id===b.dataset.cardTableDiscard)&&confirm('Confirm the physical card has left play?')){CE().tableDiscard(state,b.dataset.cardTableDiscard);save();render();}});
 document.querySelectorAll('[data-managed-die]').forEach(b=>b.onclick=()=>{const die=state.dice.find(x=>x.id===b.dataset.managedDie);if(state.phase==='shadow-actions'&&die&&cardActionAvailable(die)&&!M().partial(state)&&!CE().overflow(state).length&&!d.pendingDraw){recommendedCardMode=null;cardDieId=die.id;modal='card-action';render();}});
 on('managed-save',()=>{const c=state.cards.find(x=>x.id===cardEditId);if(!c||modal!=='card-edit')return;const read=k=>by('managed-'+k)?.value;const bool=k=>read(k)===''||read(k)==null?null:read(k)==='true';c.symbol=read('type')||null;c.type=c.deck==='faction'?'faction':c.symbol;if(c.deck!=='faction'){c.initiative=read('initiative')===''?null:Number(read('initiative'));if(Number.isFinite(c.initiative))c.initiativeRange=null;}else c.initiative=null;for(const k of ['fellowshipRevealed','addsHuntTile','onTable'])c[k]=bool(k);if(c.deck==='faction'){c.faction=read('faction');c.factionEffect=read('role')||'other';}c.preferred=cardPriority(c);if(c.eventPriorityFacts){delete c.eventPriorityFacts.revealed;}if(EP())EP().clear(c);Object.assign(d.catalog.find(x=>x.id===c.id)||{},c,{playable:null,eventAssessment:null,combatPlayable:c.deck==='faction'?false:null});modal=null;save();render();});
 on('managed-priority-details',()=>{const die=state.dice.find(x=>x.id===cardDieId),q=cardQuestion(die);if(modal==='card-action'&&['check-initiative','check-symbol'].includes(q?.action)){cardEditId=q.cardId;modal='card-edit';render();}});
 const skipCard=by('skip-managed-choice'),skipDie=state.dice.find(x=>x.id===cardDieId),skipAction=skipCard&&skipDie?managedCardFlow(skipDie):null;
 on('skip-managed-choice',()=>{if(by('skip-managed-choice')!==skipCard||modal!=='card-action'||!primaryActionAllowed()||!skipDie||cardDieId!==skipDie.id||!cardActionAvailable(skipDie))return;const r=managedCardFlow(skipDie);if(choiceIdentity(r,'Event')!==choiceIdentity(skipAction,'Event')){render();return;}nextChoice(r,'Event');});
 const questionDie=state.dice.find(x=>x.id===cardDieId),shownQuestion=modal==='card-action'?managedPendingLegality(questionDie):null,questionSnapshot=shownQuestion&&EP()?EP().fingerprint(state,shownQuestion):null,shownQuestionDecision=shownQuestion&&ES()?cardQuestion(questionDie):null;
 for(const [id,value] of [['managed-legal-yes',true],['managed-legal-no',false]]){const button=by(id);on(id,()=>{if(by(id)!==button||modal!=='card-action')return;const die=state.dice.find(x=>x.id===cardDieId),card=managedPendingLegality(die);if(card){if(card.id!==shownQuestion?.id||die?.id!==questionDie?.id||EP()&&EP().fingerprint(state,card)!==questionSnapshot){render();return;}const q=ES()?cardQuestion(die):null;if(ES()&&(q?.action!==shownQuestionDecision?.action||q?.field!==shownQuestionDecision?.field)){render();return;}if(q?.action==='check-priority'){ES().recordFact(card,q.field,value);const master=d.catalog.find(x=>x.id===card.id);if(master)ES().recordFact(master,q.field,value);}else if(value)answerEventCard(card,die,true);else rejectChoice({cardId:card.id});save();render();}});}
 const actionButton=by('managed-action-yes'),shownDie=state.dice.find(x=>x.id===cardDieId),shownAction=actionButton&&shownDie?managedCardFlow(shownDie):null;
 const commitCardAction=(manual=false)=>{if(by('managed-action-yes')!==actionButton)return;const die=state.dice.find(x=>x.id===cardDieId);if(modal!=='card-action'||state.phase!=='shadow-actions'||!die||!cardActionAvailable(die)||M().partial(state)||managedCardsBlocked()||managedPendingLegality(die))return;const r=managedCardFlow(die);if(r?.status!=='recommended'||r.action!==shownAction?.action||r.cardId!==shownAction?.cardId||r.deck!==shownAction?.deck||die.id!==shownDie?.id){render();return;}if(r.cardId){const c=state.cards.find(x=>x.id===r.cardId);if(!c||eventCardPlayable(c,die)!==true)return;const spear=!!TE()?.spearEligible?.(state,die,c);let result=null;if(ER()&&!spear){result=ER().prepare(state,c,die,cardEffectAnswer(c,die,manual),()=>crypto.randomUUID());if(!result.ok)return alert(result.reason);}
 const hadPalantir=d.table.some(x=>x.id==='base:character:21');CE().move(state,c.id,ER()?effectDisposition(c):by('managed-destination')?.value==='table'?'table':'discard');if(c.id==='lords:character:28'){const t=d.table.find(t=>t.id===c.id);if(t)t.preEntryDice=state.dice.filter(x=>x.used).map(x=>x.id);}if(!result?.manual)TE()?.eventPlayed(state,die,c,hadPalantir);
 if(result?.manual){d.pendingEffect={origin:state.turn+':'+die.id,cardId:c.id,name:c.name,manual:true,deferredBonus:hadPalantir};}
 else if(result)ER().apply(state,result);
 finishCardDie(die);}else if(r.deck){if(d.mode==='virtual'){if(!CE().draw(state,r.deck,'Action die'))return alert('That deck is exhausted.');finishCardDie(die);}else{d.pendingDraw={deck:r.deck,dieId:die.id};modal=null;tab='cards';save();render();}}};on('managed-action-yes',()=>commitCardAction(false));on('managed-resolve-board',()=>commitCardAction(true));
 if(by('physical-deck'))by('physical-deck').onchange=()=>{cardPhysicalDeck=by('physical-deck').value;render();};
 const physicalRecord=by('physical-record');on('physical-record',()=>{if(by('physical-record')!==physicalRecord)return;const bonus=TE()?.pending(state),deck=d.pendingDraw?.deck||d.required[0]||bonus?.deck||cardPhysicalDeck,id=by('physical-card').value;const card=d.catalog.find(c=>c.id===id);if(!card||card.deck!==deck)return alert('Select a card from the required deck.');if(deck==='faction'&&d.factionCycles>(d.factionCycleAcknowledged||0))return alert('Confirm that the physical Faction discards have been shuffled first.');const die=d.pendingDraw&&state.dice.find(x=>x.id===d.pendingDraw.dieId);if(d.pendingDraw&&(!die||!cardActionAvailable(die)||state.phase!=='shadow-actions'))return alert('Pending die is no longer available.');if(!confirm('Confirm physical draw of '+card.name+'?'))return;try{if(bonus&&!die&&!d.required.length){if(!TE().recordBonus(state,bonus.origin,card))return alert('Resolve the bonus question first.');cardAfterChange();return;}CE().recordPhysical(state,card,d.pendingDraw?'Action die':d.required.length?'Start of turn':'Extra physical effect');}catch(e){return alert(e.message);}if(die){d.pendingDraw=null;finishCardDie(die);}else{save();render();}});
 on('physical-faction-shuffled',()=>{if(d.mode!=='physical')return;d.factionCycleAcknowledged=d.factionCycles;cardAfterChange();});
 on('physical-empty',()=>{const bonus=TE()?.pending(state),deck=d.pendingDraw?.deck||d.required[0]||bonus?.deck;if(!deck)return;if(deck==='faction'&&CE().canDraw(state,deck))return alert('Faction Event discards must be shuffled into a new deck when exhausted. Check the tracked hand and cards in play.');if(!confirm('Confirm '+cardDeckLabel(deck)+' deck has no available card?'))return;if(bonus&&!d.pendingDraw&&!d.required.length){if(TE().exhausted(state,bonus.origin))cardAfterChange();return;}if(deck!=='faction')d.physicalExhausted=[...new Set([...(d.physicalExhausted||[]),deck])];d.required=d.required.filter(x=>x!==deck);d.pendingDraw=null;save();render();});
 on('physical-cancel',()=>{if(d.pendingDraw&&confirm('Cancel the pending action without spending the die?')){d.pendingDraw=null;tab='turn';save();render();}});
 const skipDraw=by('skip-physical-draw'),shownDraw=d.pendingDraw;on('skip-physical-draw',()=>{if(by('skip-physical-draw')!==skipDraw||!shownDraw||d.pendingDraw!==shownDraw||state.phase!=='shadow-actions')return;if(!confirm('Confirm no physical card was drawn. Continue without spending the die?'))return;d.pendingDraw=null;if(!nextChoice({deck:shownDraw.deck},'Event')){tab='turn';save();render();}});
 on('extra-card-draw',()=>{if(managedCardsBlocked()&&!state.cardDecks?.pendingEffect?.manual)return alert('Resolve the pending hand action first.');const deck=by('extra-card-deck').value;if(!CE().canDraw(state,deck))return alert('Deck exhausted.');if(confirm('Confirm a resolved effect grants this extra draw?')){CE().draw(state,deck,'Confirmed extra card effect');save();render();}});
}

function shadowCardHandHTML(){
 if(state.cardDecks)return managedHandHTML();
 const cards=state.cards||[];
 const limit=Number(state.cardHandLimit)||6;
 const icon=c=>c.type==='faction'?'◆':c.type==='character'?'♟':c.type==='army'?'⚔':c.type==='muster'?'♜':'✦';
 const rows=cards.map(c=>`<div class="item card-hand-row"><div class="grow"><strong>${esc(c.name||'Unnamed card')}</strong><small>${icon(c)} ${esc(c.type||'event')} · initiative ${Number.isFinite(Number(c.initiative))?c.initiative:'—'}${c.preferred?' · preferred':''}${c.playable?' · playable':''}${c.fellowshipRevealed?' · FSP revealed':''}${c.addsHuntTile?' · Hunt tile':''}${c.type==='faction'&&c.faction?' · '+esc(c.faction):''}${c.type==='faction'&&c.factionEffect?' · '+esc(c.factionEffect):''}</small></div><button class="quiet danger-lite" data-remove-card="${c.id}">Remove</button></div>`).join('');
 return `<section class="panel inset"><div class="section-head"><div><p class="eyebrow">SHADOW HAND</p><h3>Event cards</h3></div><span class="pill">${cards.length}/${limit}</span></div><p class="muted"> Mark whether each card is preferred/playable; the app does not invent card effects.</p><div class="card-add-grid"><label class="field">Card name<input id="card-name" placeholder="e.g. The Nazgûl Strike"></label><label class="field">Type<select id="card-type"><option value="event">Event</option><option value="character">Character Event</option><option value="army">Army Event</option><option value="muster">Muster Event</option><option value="faction">Faction Event</option></select></label><label class="field">Initiative<input id="card-initiative" type="number" min="0" max="99" value="0"></label>${toggleHTML({id:'card-preferred',icon:'card-preferred',label:'Preferred'})}${toggleHTML({id:'card-playable',icon:'card-playable',label:'Playable now'})}${toggleHTML({id:'card-fellowship',icon:'card-fellowship',label:'Uses “Fellowship revealed”'})}${toggleHTML({id:'card-hunt',icon:'hunt-tile',label:'Adds a Hunt tile'})}<label class="field">Faction picture<select id="card-faction"><option value="">None / not applicable</option>${warriorsFactionDefs.map(n=>`<option value="${esc(n)}">${esc(n)}</option>`).join('')}</select></label><label class="field">Faction card role<select id="card-faction-effect"><option value="other">Other</option><option value="attack">Mobile army attacks target</option><option value="move">Moves mobile army</option><option value="muster">Muster</option></select></label><button class="secondary full" id="add-card">＋ Add card to hand</button></div>${cards.length?`<div class="list">${rows}</div>`:'<div class="empty compact-empty">No cards recorded. Event flowchart recommendations will remain limited until the relevant hand information is entered.</div>'}<div class="card-hand-settings"><label class="field">Full hand limit<input id="card-hand-limit" type="number" min="1" max="10" value="${limit}"></label></div></section>`;
}

function warriorsHTML(){
 if(!state.expansions.includes('warriors'))return `<section class="panel"><p class="eyebrow">QUELLER v3.2</p><h2>Warriors of Middle-earth</h2><p class="muted">Warriors is not enabled for this game.</p></section>`;
 const w=state.warriors=migrateWarriorsState(state.warriors),r=stage5FactionFlow();
 const rows=warriorsFactionDefs.map(name=>{const f=w.factions[name],onTable=state.cardDecks?.table.filter(c=>c.deck==='faction'&&c.faction===name),count=onTable?onTable.length:Number(f.cardsInPlay),preferred=onTable?onTable.filter(c=>CE().pref(c,state.strategy)===true).length:Number(f.preferredCardsInPlay);return `<div class="kings-card status-card"><div><strong>${esc(name)}</strong><small>${f.inPlay?'In play':'Not in play'}${f.enteredTurn?' · entered turn '+f.enteredTurn:''}</small></div><div class="counterline"><span>Eligibility</span><strong>${f.inPlay?'—':f.eligible?'Eligible':'Not marked eligible'}</strong></div>${count?`<small>Faction Event cards in play: ${count}${preferred?` · preferred ${preferred}`:''}</small>`:''}</div>`}).join('');
 const editRows=warriorsFactionDefs.map(name=>{const f=w.factions[name];return `<div class="kings-card"><strong>${esc(name)}</strong><label>Status<select data-warriors-faction-status="${esc(name)}"><option value="not-in-play" ${!f.inPlay?'selected':''}>Not in play</option><option value="in-play" ${f.inPlay?'selected':''}>In play</option></select></label>${toggleHTML({dataKey:'warriors-faction-eligible',dataValue:name,checked:f.eligible,icon:'faction',label:'Eligible to enter play'})}${state.cardDecks?'':`<label>Faction Event cards in play<input type="number" min="0" data-warriors-cards-in-play="${esc(name)}" value="${Number(f.cardsInPlay)||0}"></label><label>Preferred cards in play<input type="number" min="0" data-warriors-preferred-in-play="${esc(name)}" value="${Number(f.preferredCardsInPlay)||0}"></label>`}</div>`}).join('');
 return `<section class="panel"><p class="eyebrow">QUELLER v3.2 · WARRIORS</p><h2>Warriors status</h2><p class="muted">The Shadow Faction die pool is derived automatically from factions already in play. Only contextual conditions that the physical board can reveal remain player-entered.</p><div class="notice"><strong>Shadow Faction die:</strong>  ${expansionInCurrentPool('faction',warriorsFactionDieActive())?'in Action Dice Pool':'not currently in pool'}</div><div class="checks">${toggleHTML({id:'warriors-black-sails',icon:'black-sails',label:'Black Sails is on the table',checked:warriorsFactionContext().blackSailsOnTable,disabled:!!state.cardDecks,detail:state.cardDecks?'Derived from cards on table':''})}${toggleHTML({id:'warriors-corsairs-siege',icon:'corsair-siege',label:'One or more Corsairs can move to a siege',checked:w.corsairsCanMoveToSiege})}${toggleHTML({id:'warriors-fsp-sea',icon:'fellowship-sea',label:'Fellowship is out to sea',checked:w.fellowshipOutToSea})}</div><h3>Shadow factions</h3><div class="kings-grid">${rows}</div><div class="notice"><strong>Current Faction flow:</strong><br><b>${esc(r.label||r.reason||'No action')}</b><br><span>${esc(r.reason||'')}</span></div><details class="exception-edit"><summary>Edit exceptional state</summary><p class="muted">Use only when a faction/card effect changed the physical game outside an action already confirmed in the app.</p><div class="kings-grid">${editRows}</div></details></section>`;
}

function moreHTML(){return `<section class="panel"><p class="eyebrow">MORE</p><h2>Game tools</h2><div class="tool-grid"><button class="secondary" id="export">Export save</button><button class="secondary" id="import">Import save</button><button class="secondary" id="new">New game</button><button class="secondary" data-tab="characters">Triggers & Fellowship</button><button class="secondary" data-tab="cards">Shadow hand</button>${state.expansions.includes('warriors')?'<button class="secondary" data-tab="warriors">Warriors state</button>':''}${state.expansions.includes('kings')?'<button class="secondary" data-tab="kings">Kings state</button>':''}${state.expansions.includes('lords')?'<button class="secondary" data-tab="lords">Lords state</button>':''}</div><input id="file" type="file" accept="application/json" class="hidden"><div class="panel inset"><p class="eyebrow">SUPPORT</p><h3>Queller v3.2 scope</h3><p class="muted">Published Queller v3.2: Base Game + Warriors. Kings of Middle-earth: Extended Queller foundation enabled. Lords of Middle-earth: Lesser Minion dice plus Balrog/Gothmog state and entry mechanics enabled.</p></div><div class="panel inset"><p class="eyebrow">STATE OWNERSHIP</p><h3>Who owns each fact?</h3><div class="ownership-grid"><span><b>PLAYER</b> Physical-board facts the app cannot infer</span><span><b>ACTION</b> Updated by confirmed actions</span><span><b>DERIVED</b> Calculated automatically</span><span><b>SYSTEM</b> Hidden turn/UI bookkeeping</span></div></div><div class="panel inset"><p class="eyebrow">VERSION</p><p class="muted">Application v${APP_VERSION}. State Ownership Cleanup: status-first expansion screens, derived special-die pools, and exception-only repair controls.</p></div></section>`}
function appHTML(){const idx=['hunt-allocation','shadow-roll','free-peoples','shadow-actions','end-turn'].indexOf(state.phase);const earlyException=state.phase!=='shadow-actions'||XE()?.pendingAttempt(state)||kingsCorruptionEligibility().eligible;return `<div class="shell ${tab==='board'?'map-expanded':''}"><header class="top"><div class="brand"><div class="mark">Q</div><div><strong>Queller Bot</strong><small>War of the Ring · Shadow · v${APP_VERSION}</small></div></div><div class="top-actions"><span class="pill desktop-only">${esc(state.strategy||'Strategy pending')}</span>${state.phase==='hunt-allocation'?'':`<button class="quiet desktop-only" id="new">New game</button>`}</div></header>${tab==='turn'?`<div class="heading"><div><p class="eyebrow">TURN ${state.turn} · STEP ${Math.max(1,idx+1)} OF 5</p><h1>${phaseName()}</h1></div><span class="saved" id="saved">Saved locally</span></div>${phaseProgressHTML()}${earlyException?exceptionPanelHTML():''}${tableTurnNoticeHTML()}${phasePanel()}${earlyException?'':exceptionPanelHTML()}${lastMusterHTML()}${dataQualityHTML()}`:tab==='board'?mapHTML():tab==='politics'?politicsHTML():tab==='characters'?charactersHTML():tab==='cards'?shadowCardHandHTML():tab==='warriors'?warriorsHTML():tab==='kings'?kingsHTML():tab==='lords'?lordsHTML():moreHTML()}${bottomNavHTML()}</div>${modalHTML()}`}

function lastMusterHTML(){
 if(state.activeBattle?.combatVersion===1)return '';
 const a=state.shadowActions?.[0];
 if(a?.type!=='Muster'||a.turn!==state.turn)return '';
 return '<div class="notice"><strong>Last Shadow action · '+esc(a.dieSymbol)+'</strong><br>'+esc(a.summary||'Muster recorded')+(a.region?'<br><button class="quiet" data-focus-region="'+esc(a.region)+'">View '+esc(a.region)+' on board</button>':'')+'</div>';
}
function turnHTML(){return phasePanel()}
function unusedShadowDiceCount(){return QuellerEngine.countUnusedActionDice(state.dice);}
function canFreePeoplesPass(){return QuellerEngine.validateFreePeoplesAction({remainingDice:state.fpDice,shadowRemainingDice:unusedShadowDiceCount(),kind:'pass'}).valid;}
function fpPassStatusHTML(){
 const shadow=unusedShadowDiceCount(),allowed=canFreePeoplesPass();
 return `<div class="notice pass-status ${allowed?'pass-allowed':'pass-blocked'}"><strong>${allowed?'Passing allowed':'Passing not allowed'}</strong><br>Free Peoples: ${state.fpDice} · Shadow: ${shadow} unused action dice. ${allowed?'You have fewer dice than the Shadow.':'You may pass only when you have fewer unused dice than the Shadow.'}</div>`;
}
function phasePanel(){
 if(state.phase==='shadow-actions'&&!state.activeBattle&&!state.pendingRecommendedPhysical&&!managedCardsBlocked()&&!XE()?.pendingAttempt(state)&&orthancCheckRequired())return orthancCheckHTML();
 if(state.pendingRecommendedPhysical)return pendingRecommendedPhysicalHTML();
 if(XE()?.pendingAttempt(state))return '';
 if(state.activeBattle?.combatVersion===1&&window.CombatEngine)return combatHTML();
 if(managedCardsBlocked())return managedHandHTML();
 if(state.phase==='hunt-allocation')return `<section class="panel"><p class="eyebrow">PHASE 1</p><h2>Allocate Hunt dice</h2>${managedCardStatusHTML()}<p class="muted">Set the current Fellowship conditions.</p><div class="checks">${toggleHTML({id:'hunt-mordor',icon:'mordor',label:'Fellowship is on the Mordor Track',checked:state.huntContext?.onMordor})}${toggleHTML({id:'hunt-start',icon:'starting-location',label:'Fellowship is at its starting location',checked:state.huntContext?.atStart})}${toggleHTML({id:'hunt-mobile',icon:'winning-army',label:'Mobile Shadow army adjacent to a winning target (or Shadow has only 7 dice)',checked:state.huntContext?.mobileWinning})}${toggleHTML({id:'hunt-route',icon:'stronghold-route',label:'Shortest Fellowship route passes via a Shadow Stronghold within 2 Progress, or has passed it',checked:state.huntContext?.shortestViaStronghold})}</div><label class="field">Remaining Companions (include Sméagol/Gollum; exclude Ring-bearers)<input id="hunt-companions" type="number" inputmode="numeric" min="0" max="${state.expansions.includes('lords')?8:7}" value="${state.huntContext?.companions??''}"></label><div class="checks">${toggleHTML({id:'hunt-moved-last',icon:'hunt-tile',label:'At least one Fellowship action die was in the Hunt Box last turn',checked:state.huntContext?.movedLastTurn})}</div><label class="field">Fellowship Progress counter<input id="hunt-progress" type="number" min="0" max="20" value="${Number(state.huntContext?.progress)||0}"></label><button class="primary full" id="recommend-hunt">Recommend Hunt allocation</button>${state.huntRecommendation?`<div class="notice"><strong>Queller recommends ${state.huntRecommendation.dice} Hunt dice.</strong><br>${esc(state.huntRecommendation.reason)}</div>`:''}<label class="field">Hunt dice allocated<input id="hunt" type="number" min="${huntAllocationMinimum()}" max="${huntAllocationMaximum()??standardShadowDice()}" value="${state.hunt}"></label><div class="counterline"><span>Voluntary allocation limit</span><strong>${huntAllocationMaximum()??'Confirm Companions'}</strong></div><div class="counterline"><span>Action dice available after allocation</span><strong id="hunt-capacity">${diceCapacity()}</strong></div><p class="muted" id="hunt-save-status">Allocation saves automatically.</p><button class="primary full" id="confirm-hunt" ${state.hunt<0?'disabled':''}>Confirm allocation and continue →</button></section>`;
 if(state.phase==='shadow-roll')return `<section class="panel"><p class="eyebrow">PHASE 2</p><h2>Record the Action Roll</h2><p class="muted">Record the rolled dice.</p><label class="field">Free Peoples usable action dice<input id="fp-roll-count" type="number" min="0" max="20" value="${state.fpDice}"><small class="muted">Standard dice indicated by deployed characters: ${fpBaseDice()}. Include usable expansion dice after discards or Eyes; the physical roll is authoritative.</small></label><div class="counterline"><span>Standard Shadow dice after Hunt</span><strong>${standardDiceCapacity()}</strong></div><div class="counterline"><span>Standard dice recorded</span><strong>${recordedStandardDice()} / ${standardDiceCapacity()}</strong></div><div class="field"><label>Rolled face</label><select id="die-symbol">${dieFaces.map(x=>`<option>${x}</option>`).join('')}</select></div><button class="primary" id="add-die" ${recordedStandardDice()>=standardDiceCapacity()?'disabled':''}>＋ Add rolled die</button>${state.dice.filter(d=>!['ruler','faction','keeper','lesser-minion','lesser-balrog','lesser-gothmog'].includes(d.kind)).length?`<div class="die-grid">${state.dice.filter(d=>!['ruler','faction','keeper','lesser-minion','lesser-balrog','lesser-gothmog'].includes(d.kind)).map(d=>`<div class="die-card"><div class="die-face" role="button" tabindex="0" data-cycle-die="${d.id}">${dieGlyph(d.symbol)}</div><strong>${esc(d.symbol)}</strong><small>Standard Shadow action die</small><button class="quiet" data-delete-die="${d.id}">Remove</button></div>`).join('')}</div>`:`<div class="empty">No dice entered.</div>`}${expansionDicePanelHTML()}${state.expansions.includes('kings')&&state.dice.some(d=>d.kind==='ruler'&&d.symbol==='Eye')&&state.dice.some(d=>d.kind==='standard'&&d.symbol!=='Eye')?toggleHTML({id:'retain-ruler-eye',icon:'hunt-tile',label:'Retain Ruler Eye if the extra Hunt die is more useful',checked:kingsRecommendRulerDiscard().kind==='standard'}):''}${(()=>{const rd=kingsRecommendRulerDiscard();return rd.required?`<div class="notice"><strong>Extended Queller · Ruler discard</strong><br>${esc(rd.reason)}<br><small>The recommended die will be discarded when you confirm the Action Roll.</small></div>`:rd.warning?`<div class="notice warning">${esc(rd.warning)}</div>`:''})()}<button class="primary full" id="confirm-roll" ${state.dice.length!==diceCapacity()?'disabled':''}>Confirm roll and begin actions →</button></section>`;
 if(state.phase==='free-peoples')return `<section class="panel"><p class="eyebrow">PHASE 3 · FREE PEOPLES</p><h2>What did the Free Peoples do?</h2><div class="stats"><div class="stat"><span>FP dice remaining</span><strong>${state.fpDice}</strong></div><div class="stat"><span>Shadow dice remaining</span><strong>${unusedShadowDiceCount()}</strong></div></div>${fpPassStatusHTML()}<p class="muted">Choose your action${canFreePeoplesPass()?' or pass':''}.</p><button class="primary full" id="record-fp">${fpResume?.turn===state.turn?'Continue Free Peoples action':'Record Free Peoples action'+(canFreePeoplesPass()?' / pass':'')}</button>${combatStartHTML()}${state.fpActions.length?`<div class="list">${state.fpActions.slice(0,5).map(a=>`<div class="item"><div class="grow"><strong>${esc(a.type)}</strong><small>${a.spent} dice spent${a.movements?.length?' · '+a.movements.map(m=>esc(m.from)+' → '+esc(m.to)).join(' · '):''}${a.note?' · '+esc(a.note):''}</small></div></div>`).join('')}</div>`:''}</section>`;
 if(state.phase==='shadow-actions')return `<section class="panel"><p class="eyebrow">PHASE 4 · SHADOW / QUELLER</p><h2>Queller action</h2>${safeStage5FlowchartHTML()}<div class="stats"><div class="stat"><span>Shadow dice remaining</span><strong>${unusedShadowDiceCount()}</strong></div><div class="stat"><span>Free Peoples dice remaining</span><strong>${state.fpDice}</strong></div></div><div class="notice">${state.eyeActivation?.moved||0} Eye dice transferred to the Hunt pool on Queller's first activation. Hunt Box: ${huntPoolTotal()} dice (up to 5 Hunt-roll dice).</div>${lordsRecoveryNotice()}<h3 style="font-size:15px">Available dice</h3><div class="die-grid">${state.dice.filter(d=>QuellerEngine.countUnusedActionDice([d])>0).map(d=>`<div class="die-card"><div class="die-face">${dieGlyph(d.symbol)}</div><strong>${esc(d.symbol)}</strong><small>${esc(d.kindLabel||d.kind)}${Number(d.armyMovesUsed||0)>0?` · ${armyMoveUsesRemaining(d)} army move remaining`:''}</small><button class="primary" data-used="${d.id}" ${M().partial(state)&&!Number(d.armyMovesUsed||0)?'disabled':''}>${Number(d.armyMovesUsed||0)>0?'End Army action':M().validDie(d,state)?'Resolve Muster':'Confirm used'}</button>${cardActionAvailable(d)?`<button class="secondary" data-managed-die="${esc(d.id)}" ${M().partial(state)?'disabled':''}>Resolve card action</button>`:''}${M().validDie(d,state)&&d.symbol!=='Muster'?`<button class="quiet" data-other-die="${d.id}">Other legal use</button>`:''}</div>`).join('')||'<div class="empty">No Shadow dice remain.</div>'}</div><details class="secondary-actions"><summary>Other actions &amp; target selection</summary>${managedCardStatusHTML()}${lordsMusterRecommendationHTML()}${kingsChieftainRecommendationHTML()}${decisionCardHTML()}</details>${state.activeBattle?battleChecklistHTML():state.cardDecks&&window.CombatEngine?combatStartHTML():`<button class="secondary full" id="begin-battle">＋ Battle checklist</button>`}<div class="notice">Battle rolls, casualties, retreats and physical board reconciliation remain manual.</div></section>`;
 if(state.phase==='end-turn')return `<section class="panel"><p class="eyebrow">PHASE 5</p><h2>Turn complete</h2><p class="muted">Review the board before advancing.</p><div class="stats"><div class="stat"><span>Hunt pool</span><strong>${huntPoolTotal()}</strong></div><div class="stat"><span>Shadow dice used</span><strong>${state.dice.filter(d=>d.used).length}</strong></div></div><div class="counterline"><span>Free Peoples actions recorded</span><strong>${state.fpActions.length}</strong></div>${lordsEndTurnNotice()}${otherDiceEndTurnNotice()}${combatStartHTML()}<button class="primary full" id="end-turn">Begin turn ${state.turn+1} — Hunt allocation →</button></section>`;
 return '';
}
function battleChecklistHTML(){if(state.activeBattle?.combatVersion===1&&window.CombatEngine)return combatHTML();const b=state.activeBattle;const steps=[['fpCard','Free Peoples player has selected and played their combat card'],['quellerCard','Queller combat-card decision has been followed using the relevant Queller flowchart'],['unitRemoval','Considered Shadow unit removal to support card play, stopping before the army would become passive'],['battleResolved','Battle has been resolved manually using the game rules'],['boardUpdated','Board state and army records have been updated']];return `<div class="panel" style="background:#202b23;margin-top:14px"><div class="section-head"><h2>Battle checklist</h2><span class="pill">Turn ${state.turn}</span></div><label class="field">Shadow army<select id="battle-army"><option value="">Select army</option>${state.armies.filter(a=>a.side==='shadow').map(a=>`<option value="${esc(a.id)}" ${b.armyId===a.id?'selected':''}>${esc(a.region)}</option>`).join('')}</select></label><label class="field">Defending region / target<input id="battle-target" value="${esc(b.target||'')}" placeholder="e.g. Minas Tirith"></label><div class="notice">This checklist does not choose cards, remove units, roll combat dice, determine casualties or decide retreats. Those remain your responsibility.</div><div class="checks">${steps.map(([k,label])=>toggleHTML({dataKey:'battle-step',dataValue:k,checked:b[k],label,icon:({fpCard:'fp-card',quellerCard:'queller-card',unitRemoval:'unit-removal',battleResolved:'battle-resolved',boardUpdated:'board-updated'})[k]})).join('')}</div><label class="field">Notes (optional)<textarea id="battle-notes" rows="2" placeholder="Card, retreat, casualties, or other reminder">${esc(b.notes||'')}</textarea></label><button class="primary full" id="complete-battle">Complete battle checklist</button><button class="quiet full" id="cancel-battle">Cancel checklist</button></div>`}

function combatStartHTML(){return state.cardDecks&&window.CombatEngine?'<button class="secondary full" id="begin-combat">⚔ Combat card selection</button>':'';}
const CB=()=>window.CombatEngine;
function combatCardTitle(c){
 return c.source==='call'?esc(c.faction):esc(cardDisplay(c))+(c.source==='table'?' · on table':'');
}
function combatInitiative(c){return c.source==='call'?'Initiative '+c.initiative:Array.isArray(c.initiativeRange)?'Initiatives '+c.initiativeRange.join(' and '):cardInitiativeLabel(c);}
function trackedBattleSetupHTML(b){
 if(b.board){
  const names=CB().boardParticipants(state,b).map(a=>a.region+' · '+(a.side==='shadow'?'Shadow':'Free Peoples')+' '+fpArmyUnits(a)+' units');
  return '<div class="notice"><strong>Tracked forces</strong><p>'+names.map(esc).join(' / ')+'</p>'+(b.board.politicalChanges?.length?'<small>'+b.board.politicalChanges.map(c=>esc(c.nation+' activated · '+politicalPositionNames[c.to])).join(' · ')+'</small>':'')+'</div>';
 }
 if(b.result||b.history.length)return '<div class="notice">Card-only battle. Board tracking is not connected for this battle.</div>';
 const side=b.fpAttack?'free-peoples':b.context?.startsWith('defend')?'free-peoples':b.context?'shadow':state.phase==='free-peoples'?'free-peoples':'shadow';
 const eligible=state.armies.filter(a=>a.side===side&&fpArmyUnits(a)>0),source=eligible.find(a=>a.id===b.linkArmyId);
 const targets=source?[...new Set(state.armies.filter(a=>a.side!==side&&fpArmyUnits(a)>0&&(areAdjacentRegions(source.region,a.region)||source.region===a.region)).map(a=>a.region))]:[];
 return '<details class="panel inset" open><summary>Track battle on board</summary><p>Select the attacking army and defending region to record losses and retreats automatically.</p><label class="field">Attacking army<select id="combat-link-army"><option value="">Choose army</option>'+eligible.map(a=>'<option value="'+esc(a.id)+'" '+(a.id===source?.id?'selected':'')+'>'+esc(a.region)+' · '+fpArmyUnits(a)+' units</option>').join('')+'</select></label><label class="field">Defending region<select id="combat-link-target"><option value="">Choose region</option>'+targets.map(r=>'<option '+(b.linkTarget===r?'selected':'')+'>'+esc(r)+'</option>').join('')+'</select></label><button class="primary full" id="combat-link-confirm" '+(!source||!targets.includes(b.linkTarget)?'disabled':'')+'>Track these forces</button></details>';
}
function trackedBattleRoundHTML(b){
 const d=b.boardDraft||(b.boardDraft=CB().boardDraft(state,b)),forces=CB().boardParticipants(state,b),atk=b.board.attackerIds,df=b.board.defenderIds;
 const cards=forces.map((a,i)=>{
  const u=d.units[a.id]||a.units;
  return '<div class="panel inset battle-force"><h3>'+esc(a.side==='shadow'?'Shadow':'Free Peoples')+' · '+esc(a.region)+'</h3><small>Remaining figures after all combat effects</small><div class="battle-counts">'+unitDefs.filter(([k])=>k==='regular'||k==='elite'||Number(a.units[k]||0)>0).map(([k,l])=>'<div class="battle-count"><span>'+esc(l)+'</span><div><button class="secondary" id="battle-minus-'+i+'-'+k+'" '+(!u[k]?'disabled':'')+'>−</button><strong>'+Number(u[k]||0)+'</strong><button class="secondary" id="battle-plus-'+i+'-'+k+'">+</button></div></div>').join('')+'</div>'+(u.elite?'<button class="secondary full" id="battle-reduce-'+i+'">Reduce 1 Elite to Regular</button>':'')+(Number(u.regular)+Number(u.elite)===0?'<p>Army eliminated: remaining leaders and attached characters will be removed.</p>':'')+(a.attachedCharacters||[]).map((n,j)=>'<button class="secondary full '+((d.removed[a.id]||[]).includes(n)?'battle-removed':'')+'" id="battle-char-'+i+'-'+j+'">'+esc(n)+' · '+((d.removed[a.id]||[]).includes(n)?'removed':'survives')+'</button>').join('')+'</div>';
 }).join('');
 const target=b.board.target,def=forces.filter(a=>df.includes(a.id)),att=forces.filter(a=>atk.includes(a.id)),count=xs=>xs.reduce((n,a)=>n+fpArmyUnits({units:d.units[a.id]||a.units}),0),defAlive=count(def)>0,attAlive=count(att)>0;
 const retreatOptions=(mapAdjacency[target]||[]).filter(r=>r!==b.board.origin&&!state.armies.some(a=>a.region===r&&a.side===b.board.attackerSide)&&!(state.regionStatus[r]?.siege&&state.regionStatus[r]?.siege!=='none')&&(!['stronghold','city','town'].includes(state.regionStatus[r]?.settlementType)||!state.regionStatus[r]?.owner||state.regionStatus[r].owner===def[0]?.side||state.regionStatus[r].owner==='neutral'));
 const allowRetreat=defAlive&&attAlive&&!b.context?.includes('siege')&&retreatOptions.length;
 const allowStronghold=defAlive&&attAlive&&b.board.origin!==target&&state.regionStatus[target]?.stronghold==='yes'&&(!state.regionStatus[target]?.siege||state.regionStatus[target].siege==='none');
 const tile=(id,label,selected,disabled=false)=>'<button class="override-tile '+(selected?'selected':'')+'" id="'+id+'" '+(disabled?'disabled':'')+'>'+esc(label)+'</button>';
 const triggerLosses=forces.some(a=>a.side==='free-peoples')?fpTriggerNames.filter(n=>state.characters?.[n]?.status==='in-play'):[];
 const triggerUI=triggerLosses.length?'<details class="fp-exception"><summary>Free Peoples bonus-die character eliminated?</summary><div class="override-grid">'+triggerLosses.map(n=>tile('battle-trigger-'+n.replaceAll(' ','-'),n+((d.triggerRemoved||[]).includes(n)?' · eliminated':' · survives'),(d.triggerRemoved||[]).includes(n))).join('')+'</div></details>':'';
 const outcome='<h3>Round outcome</h3><div class="override-grid">'+tile('battle-stop',!attAlive||!defAlive?'Army eliminated':'Attacker stops',d.outcome==='stop')+tile('battle-retreat','Defender retreats',d.outcome==='retreat',!allowRetreat)+tile('battle-stronghold','Withdraw into stronghold',d.outcome==='stronghold',!allowStronghold)+'</div>'+(d.outcome==='retreat'?'<label class="field">Retreat destination<select id="battle-retreat-region"><option value="">Choose destination</option>'+retreatOptions.map(r=>'<option '+(r===d.retreat?'selected':'')+'>'+esc(r)+'</option>').join('')+'</select></label>':'')+
 ((attAlive&&(!defAlive||d.outcome==='retreat'||d.outcome==='stronghold'))?'<div class="override-grid">'+tile('battle-advance','Advance surviving attackers',d.advance)+tile('battle-stay','Remain at origin',!d.advance,d.outcome==='stronghold')+'</div>':'');
 return '<section class="battle-resolution"><h3>Record actual battle results</h3><p>Adjust the remaining figures. No rolls are simulated.</p>'+cards+triggerUI+outcome+'<p class="muted">Confirm after applying all physical effects. Changes are saved once per confirmed round.</p></section>';
}
function commitTrackedRound(b,continuing){
 if(!b.board)return true;
 const p=b.boardDraft||CB().boardDraft(state,b);if(continuing&&p.outcome!=='stop')throw Error('A withdrawal ends the current battle. Confirm the outcome and finish.');const plan={...p,outcome:continuing?'continue':p.outcome,advance:continuing?false:p.advance};
 const preview=CB().boardPreview(state,b,plan,mapAdjacency,startingNationByRegion);
 if(!preview.ok)throw Error(preview.reason);
 CB().boardCommit(state,b,preview);state.characterFacts={};return true;
}
function preWithdrawalHTML(b){
 const attackers=b.board.attackerIds,forces=CB().boardParticipants(state,b).filter(a=>!attackers.includes(a.id));
 const w=b.preWithdrawal,capacity=forces.reduce((n,a)=>n+fpArmyUnits(a),0);
 const counts=w.advance&&capacity>5?forces.map((a,i)=>'<div class="panel inset battle-force"><h3>'+esc(a.region)+' · '+esc(a.side==='shadow'?'Shadow':'Free Peoples')+'</h3>'+['regular','elite'].map(k=>'<div class="battle-count"><span>'+esc(k==='regular'?'Regulars':'Elites')+'</span><div><button class="secondary" id="withdraw-minus-'+i+'-'+k+'">−</button><strong>'+Number(w.units[a.id][k]||0)+'</strong><button class="secondary" id="withdraw-plus-'+i+'-'+k+'">+</button></div></div>').join('')+'</div>').join(''):'';
 return '<section class="panel inset"><h3>Withdraw before combat</h3><p>No cards are played or combat dice rolled. The defender withdraws only if the attacker advances.</p><div class="override-grid"><button class="override-tile '+(w.advance?'selected':'')+'" id="withdraw-advance">Attacker advances · establish siege</button><button class="override-tile '+(!w.advance?'selected':'')+'" id="withdraw-stay">Attacker stops · no siege</button></div>'+(w.advance&&capacity>5?'<p>Choose the five defending Army units that enter the stronghold. Return excess units to reinforcement reserves; leaders remain.</p>'+counts:'')+'<button class="primary full" id="withdraw-confirm">Confirm withdrawal &amp; finish action</button><button class="quiet full" id="withdraw-back">Back before committing</button></section>';
}
function combatHTML(){
 const b=state.activeBattle,r=CB().evaluate(state,b),rCard=r.candidate;
 const btn=(id,label,cls='primary')=>'<button class="'+cls+' full" id="'+id+'">'+esc(label)+'</button>';
 const yn=(yes,no,y='Yes',n='No')=>'<div class="combat-answers">'+btn(yes,y)+btn(no,n,'secondary')+'</div>';
 const head=(b.shadowAction?'<div class="notice"><strong>'+esc(b.shadowAction.origin+' → '+b.shadowAction.target)+'</strong><br>Attack · '+esc(b.shadowAction.dieSymbol)+' die reserved. Resolve the physical battle and record the result here.</div>':'')+'<div class="section-head"><div><p class="eyebrow">BATTLE · ROUND '+b.round+'</p><h2>Combat card selection &amp; battle results</h2></div><span class="pill">'+(b.history.length?b.history.length+' recorded':'Manual battle')+'</span></div>';
 const ctx=CB().contexts[b.context];
 let body='';
 if(b.preWithdrawal&&CB().canWithdraw(state,b))return '<section class="panel combat-panel">'+head+trackedBattleSetupHTML(b)+preWithdrawalHTML(b)+'</section>';
 if(b.requireBoard&&!b.board)return '<section class="panel combat-panel">'+head+trackedBattleSetupHTML(b)+btn('combat-cancel','Cancel attack','quiet')+'</section>';
 if(r.status==='context'){
  body='<label class="field">Battle situation<select id="combat-context"><option value="">Select situation</option>'+Object.entries(CB().contexts).filter(([k])=>!b.board||(b.board.attackerSide==='free-peoples')===k.startsWith('defend')).map(([k,l])=>'<option value="'+k+'">'+esc(l)+'</option>').join('')+'</select></label>';
 } else {
  body='<div class="combat-context"><strong>'+esc(ctx)+'</strong>'+(!b.result?btn('combat-change','Change situation','quiet'):'')+'</div>';
  if(r.status==='stronghold')body+='<div class="notice"><strong>Should Shadow withdraw into the stronghold?</strong><p>Is the Shadow army’s Queller value at most the enemy army’s value, and does it contain fewer than eight Army units?</p>'+yn('combat-retreat-yes','combat-retreat-no')+'</div>';
  else if(r.status==='fp')body+='<div class="notice"><strong>Free Peoples chooses first</strong><p>Select and commit your own physical combat card, or decide not to use one, before revealing Queller’s choice.</p>'+yn('combat-fp-played','combat-fp-none','I played a card','I played no card')+'</div>';
  else if(r.status==='witch')body+='<div class="notice"><strong>Is the Witch-king participating in this battle?</strong>'+yn('combat-witch-yes','combat-witch-no')+'</div>';
  else if(r.status==='legal')body+='<p class="eyebrow">'+esc(CB().label[r.branch])+'</p><div class="combat-card-preview"><p class="eyebrow">'+(rCard.source==='table'?'Card already in play':'Check combat effect')+'</p><h3>'+esc(rCard.combatName||rCard.name)+'</h3><p>'+combatCardTitle(rCard)+'</p><p>'+esc(combatInitiative(rCard))+'</p><p>'+esc(rCard.hint)+'</p><p>Can this effect be used legally and usefully in this round? Check all prerequisites and any required sacrifices against the physical board.</p>'+yn('combat-legal-yes','combat-legal-no','Yes, eligible','Cannot do this — next choice')+'</div>';
  else if(r.status==='calls'){
   const draft=b.callDraft||[];
   body+='<div class="notice"><strong>Call to Battle</strong><p>Tap every card that is legal and useful for this round. Check actual faction figures, range and costs; these are reusable cards, not Faction Event cards.</p></div><div class="combat-call-grid">'+r.candidates.map(c=>'<button class="combat-call '+(draft.includes(c.id)?'primary':'secondary')+'" data-combat-call="'+esc(c.id)+'" aria-pressed="'+draft.includes(c.id)+'"><strong>'+esc(c.combatName)+'</strong><small>'+esc(c.faction)+'</small><small>'+esc(c.hint)+'</small>'+(draft.includes(c.id)?'<span aria-hidden="true">✓</span>':'')+'</button>').join('')+'</div>'+btn('combat-calls-confirm',draft.length?'Confirm '+draft.length+' eligible':'None are eligible');
  }else if(r.status==='metadata'){
   const prompt=r.field==='revealed'?'Does the Event half use the Fellowship-revealed condition or wording?':r.field==='protect'?'Does the Event half place a tile or directly add corruption?':'What is the first printed combat initiative?';
   body+='<div class="notice"><strong>Resolve a card-priority tie</strong><p>'+combatCardTitle(rCard)+'</p><p>'+esc(prompt)+'</p>'+(r.field==='initiative'?'<label class="field">Initiative<input id="combat-init" type="number" inputmode="numeric" min="0" max="99" value=""></label>'+btn('combat-meta-number','Confirm initiative'):yn('combat-meta-yes','combat-meta-no'))+btn('combat-skip-metadata','Cannot do this — next choice','secondary')+'</div>';
  }else if(r.status==='choice'){
   const c=r.candidates.find(c=>c.id===b.recommendation?.id);
   if(!c)body+=btn('combat-pick','Select Queller’s card');
   else body+='<div class="combat-card-preview recommended"><p class="eyebrow">QUELLER PLAYS · '+esc(CB().label[r.branch])+'</p><h3>'+esc(c.combatName||c.name)+'</h3><p>'+combatCardTitle(c)+'</p><p>'+esc(combatInitiative(c))+(b.recommendation.tie>1?' · randomly selected from '+b.recommendation.tie+' equal choices':'')+'</p><p>'+esc(c.hint)+'</p><p>'+(c.source==='call'?'Reusable Call to Battle; it returns after the round.':'Confirm playing the Combat half. The Event card will leave '+(c.source==='table'?'the table':'Queller’s hand')+'.')+'</p>'+(c.source==='hand'&&state.expansions.includes('kings')&&Object.values(state.kings.darkChieftains).some(v=>v.status==='in-play')?'<label class="field">Optional pre-reveal Chieftain effect<select id="combat-forfeit"><option value="">Use normal Combat card</option>'+Object.entries(state.kings.darkChieftains).filter(([n,v])=>v.status==='in-play').map(([n])=>'<option value="'+esc(n)+'">'+esc(n==='Ugluk'?'Uglúk':n)+' · '+esc(({'The Shadow of Mirkwood':'Lord of the Bats','The Black Serpent':'Red Wrath','Ugluk':'I Command'})[n])+'</option>').join('')+'</select></label>':'')+btn('combat-commit','Confirm played card')+btn('combat-skip-choice','Cannot do this — next choice','secondary')+btn('combat-recheck','Recheck round conditions','quiet')+'</div>';
  }else if(r.status==='none')body+='<div class="notice"><strong>'+ (r.retreat?'Queller recommends retreat':'Queller plays no card')+'</strong><p>'+esc(r.reason)+'</p>'+btn('combat-no-card',r.retreat?'Record no card — resolve retreat physically':'Confirm no combat card')+'</div>';
  else if(r.status==='resolved'){
   const x=b.result,q=b.sorcerer;
   body+='<div class="notice"><strong>'+esc(x.kind==='none'?'No card played':x.substitute||x.combatName||x.name)+'</strong><p>'+esc(x.kind==='call'?'Call to Battle remains available for later rounds.':x.kind==='event'?'Event card removed from '+(x.source==='table'?'table':'hand')+'.':x.reason)+'</p></div>';
   if(q?.status==='ask')body+='<div class="notice"><strong>Witch-king — Sorcerer</strong><p>Is the Black Captain actually in this battle, and does his first-round replacement draw apply to the card just played?</p>'+yn('combat-draw-yes','combat-draw-no','Yes, draw matching card','No draw')+'</div>';
   else if(q?.status==='physical'){
    const choices=CE().physicalAvailable(state,q.deck);
    body+='<div class="notice"><strong>Record Sorcerer draw</strong><p>Draw from the '+esc(cardDeckLabel(q.deck))+' deck.</p><label class="field">Card identifier<select id="combat-physical-card"><option value="">Select drawn card</option>'+choices.map(c=>'<option value="'+esc(c.id)+'">'+esc(cardDisplay(c))+'</option>').join('')+'</select></label>'+btn('combat-physical-confirm','Confirm physical draw')+btn('combat-physical-back','Back — no card recorded','quiet')+'</div>';
   }else{
    if(q?.status==='drawn'){const c=state.cards.find(c=>c.id===q.cardId);body+='<div class="notice"><strong>Sorcerer drew '+esc(c?cardDisplay(c):'a matching Event card')+'</strong></div>';}
    if(q?.status==='exhausted')body+='<div class="notice">The matching deck is exhausted; no card was drawn.</div>';
    body+=b.board?trackedBattleRoundHTML(b):'<p>Resolve physical rolls and effects; link the forces at the start of a battle to track outcomes.</p>';
    if(x.kind!=='none')body+='<p class="muted">If supporting a card requires sacrificing Shadow units, stop before making the army passive.</p>';
    if(CE().overflow(state).length)body+='<div class="notice"><strong>Resolve the hand limit before continuing.</strong><button class="secondary full" data-tab="cards">Open Shadow hand</button></div>';
    else {if(!x.retreat)body+=btn('combat-next','Round resolved · continue to next round');body+=btn('combat-finish',b.board?'Confirm result & finish battle':'Battle finished · board updated','secondary');}
   }
  }
 }
 if(b.history.length)body+='<details><summary>Earlier rounds · '+b.history.length+'</summary>'+b.history.map(x=>'<div class="item">Round '+x.round+' · '+esc(x.combatName||'No card')+'</div>').join('')+'</details>';
 const passive=state.cardDecks?.table.filter(c=>['base:strategy:3','kings:strategy:3','warriors:character:1','warriors:strategy:10','warriors:faction:10','warriors:faction:14'].includes(c.id))||[];
 const reminder=TE()&&passive.length?'<details open><summary>Ongoing card restrictions / modifiers</summary>'+passive.map(c=>'<p><strong>'+esc(c.name)+'</strong> — '+esc(TE().assess(state,c).summary)+'</p>').join('')+'</details>':'';
 return '<section class="panel combat-panel">'+head+trackedBattleSetupHTML(b)+(CB().canWithdraw(state,b)&&b.board.attackerSide==='shadow'?btn('withdraw-before-combat','Defender withdraws into stronghold — no combat','secondary'):'')+reminder+body+'<button class="quiet full" data-tab="board">Open board</button>'+(!b.history.length&&!b.result?(b.shadowAction?btn('combat-skip-attack','Cannot attack — next choice','secondary'):'')+btn('combat-cancel','Cancel selection','quiet'):'')+'</section>';
}
function bindCombat(){
 if(!window.CombatEngine)return;
 const by=id=>document.getElementById(id);
 const start=by('begin-combat');
 if(start)start.onclick=()=>{if(state.activeBattle||!state.cardDecks||managedCardsBlocked()||!['free-peoples','shadow-actions','end-turn'].includes(state.phase))return;state.activeBattle=CB().create(crypto.randomUUID());tab='turn';save();render();};
 const b=state.activeBattle;if(b?.combatVersion!==1)return;
 const on=(id,fn,event='onclick')=>{const node=by(id);if(node)node[event]=()=>{if(by(id)!==node||state.activeBattle!==b)return;try{fn(node);if(state.activeBattle===b&&!b.result)CB().choose(state,b);save();render();}catch(e){alert(e.message);}};};
 const startWithdraw=()=>{if(!CB().canWithdraw(state,b))return;b.preWithdrawal={advance:true,units:Object.fromEntries(CB().boardParticipants(state,b).filter(a=>b.board.defenderIds.includes(a.id)).map(a=>[a.id,{...a.units}]))};};
 on('withdraw-before-combat',startWithdraw);
 if(b.preWithdrawal){
  const w=b.preWithdrawal,forces=CB().boardParticipants(state,b).filter(a=>b.board.defenderIds.includes(a.id));
  on('withdraw-advance',()=>{w.advance=true;});on('withdraw-stay',()=>{w.advance=false;});
  for(const [i,a] of forces.entries())for(const k of ['regular','elite']){
   on('withdraw-minus-'+i+'-'+k,()=>{w.units[a.id][k]=Math.max(0,Number(w.units[a.id][k]||0)-1);});
   on('withdraw-plus-'+i+'-'+k,()=>{w.units[a.id][k]=Math.min(Number(a.units[k]||0),Number(w.units[a.id][k]||0)+1);});
  }
  on('withdraw-back',()=>{delete b.preWithdrawal;if(b.board.attackerSide==='free-peoples')b.retreatInto=null;});
  on('withdraw-confirm',()=>{
   const a=b.shadowAction,d=a&&state.dice.find(x=>x.id===a.dieId&&!x.used&&!x.discarded);
   if(a&&!d||b.fpAttack&&state.fpDice<1)throw Error('The reserved attack die is no longer available.');
   const result=CB().withdrawalPreview(state,b,w.advance,w.units,mapAdjacency,startingNationByRegion);
   if(!result.ok)throw Error(result.reason);
   if(!confirm('Confirm this matches the physical withdrawal. No combat cards or rolls?'))return;
   CB().finishWithdrawal(state,b,result);
   if(d){d.used=true;d.committedAction='attack';recordPrimaryAction(a,d,'Attack — withdrawal');routeAfterShadowAction();}
   else if(b.fpAttack){state.fpDice--;state.fpActions.unshift({id:crypto.randomUUID(),type:'Battle — withdrawal',spent:1,note:b.board.origin+' → '+b.board.target});routeAfterFreePeopleAction();}
  });
 }
 on('combat-link-army',node=>{if(b.board||b.result||b.history.length)return;b.linkArmyId=node.value;b.linkTarget='';},'onchange');
 on('combat-link-target',node=>{if(!b.board&&!b.result&&!b.history.length)b.linkTarget=node.value;},'onchange');
 on('combat-link-confirm',()=>{
  if(b.board||b.result||b.history.length)return;
  const a=state.armies.find(a=>a.id===b.linkArmyId),target=b.linkTarget;
  if(!a||b.fpAttack&&a.side!=='free-peoples'||!target||a.region!==target&&!areAdjacentRegions(a.region,target))throw Error('Choose adjacent opposing forces.');
  const defenders=state.armies.filter(x=>x.region===target&&x.side!==a.side&&fpArmyUnits(x)>0);
  if(!CB().boardLink(state,b,[a.id],defenders.map(x=>x.id)))throw Error('Select two opposing armies.');
  if(!b.context&&a.region!==target){const rs=state.regionStatus[target];b.context=a.side==='shadow'?'attack-field':rs?.stronghold==='yes'?'defend-stronghold':'defend-field';}
 });
 if(b.board&&b.result&&!['ask','physical'].includes(b.sorcerer?.status)){
  const draft=b.boardDraft||(b.boardDraft=CB().boardDraft(state,b)),forces=CB().boardParticipants(state,b);
  for(const [i,a] of forces.entries()){
   for(const [k] of unitDefs){
    on('battle-minus-'+i+'-'+k,()=>{draft.units[a.id][k]=Math.max(0,Number(draft.units[a.id][k]||0)-1);});
    on('battle-plus-'+i+'-'+k,()=>{const u=draft.units[a.id],limit=Number(a.units[k]||0)+(k==='regular'?Math.max(0,Number(a.units.elite||0)-Number(u.elite||0)):0);u[k]=Math.min(limit,Number(u[k]||0)+1);if(k==='elite')u.regular=Math.min(u.regular,Number(a.units.regular||0)+Number(a.units.elite||0)-u.elite);});
   }
   on('battle-reduce-'+i,()=>{const u=draft.units[a.id];if(u.elite>0){u.elite--;u.regular=Number(u.regular||0)+1;}});
   for(const [j,n] of (a.attachedCharacters||[]).entries())on('battle-char-'+i+'-'+j,()=>{const old=draft.removed[a.id]||[];draft.removed[a.id]=old.includes(n)?old.filter(x=>x!==n):[...old,n];});
  }
  for(const n of fpTriggerNames)on('battle-trigger-'+n.replaceAll(' ','-'),()=>{const old=draft.triggerRemoved||[];draft.triggerRemoved=old.includes(n)?old.filter(x=>x!==n):[...old,n];});
  on('battle-stop',()=>{draft.outcome='stop';draft.advance=false;draft.retreat='';});
  on('battle-retreat',()=>{draft.outcome='retreat';draft.advance=false;});
  on('battle-stronghold',()=>{draft.outcome='stronghold';draft.advance=true;});
  on('battle-retreat-region',node=>{draft.retreat=node.value;},'onchange');
  on('battle-advance',()=>{draft.advance=true;});on('battle-stay',()=>{draft.advance=false;});
 }
 const reset=()=>{b.context=null;b.fpChoice=null;b.witchKing=null;b.retreatInto=null;b.callDraft=[];CB().resetAssessment(b);};
 on('combat-context',node=>{if(b.result||!CB().contexts[node.value]||b.board&&(b.board.attackerSide==='free-peoples')!==node.value.startsWith('defend'))return;reset();b.context=node.value;},'onchange');
 on('combat-change',()=>{if(!b.result)reset();});
 on('combat-retreat-yes',()=>{if(CB().evaluate(state,b).status==='stronghold'){b.retreatInto=true;if(CB().canWithdraw(state,b))startWithdraw();}});on('combat-retreat-no',()=>{if(CB().evaluate(state,b).status==='stronghold')b.retreatInto=false;});
 on('combat-fp-played',()=>{if(CB().evaluate(state,b).status==='fp')b.fpChoice='played';});on('combat-fp-none',()=>{if(CB().evaluate(state,b).status==='fp')b.fpChoice='none';});
 on('combat-witch-yes',()=>{if(CB().evaluate(state,b).status==='witch')b.witchKing=true;});on('combat-witch-no',()=>{if(CB().evaluate(state,b).status==='witch')b.witchKing=false;});
 for(const [id,val] of [['combat-legal-yes',true],['combat-legal-no',false]])on(id,()=>{const r=CB().evaluate(state,b);CB().recordLegal(state,b,r.candidate?.id,val);});
 document.querySelectorAll('[data-combat-call]').forEach(node=>{node.onclick=()=>{if(state.activeBattle!==b)return;const id=node.dataset.combatCall,r=CB().evaluate(state,b);if(r.status!=='calls'||!r.candidates.some(c=>c.id===id))return;const draft=new Set(b.callDraft||[]);if(draft.has(id))draft.delete(id);else draft.add(id);b.callDraft=[...draft];save();render();};});
 on('combat-calls-confirm',()=>{CB().recordCalls(state,b,b.callDraft||[]);b.callDraft=[];});
 for(const [id,val] of [['combat-meta-yes',true],['combat-meta-no',false]])on(id,()=>{const r=CB().evaluate(state,b);CB().recordFact(state,b,r.candidate?.id,r.field,val);});
 on('combat-meta-number',()=>{const r=CB().evaluate(state,b),v=by('combat-init')?.value;if(v===''||v==null)throw Error('Enter the printed initiative.');CB().recordFact(state,b,r.candidate?.id,r.field,Number(v));});
 on('combat-pick',()=>CB().choose(state,b));
 const shownCombat=CB().evaluate(state,b),shownCombatId=b.recommendation?.id;
 on('combat-skip-choice',()=>{if(!b.result&&shownCombat.status==='choice'&&b.recommendation?.id===shownCombatId)CB().reject(state,b,shownCombatId);});
 on('combat-skip-metadata',()=>{if(!b.result&&shownCombat.status==='metadata')CB().reject(state,b,shownCombat.candidate?.id);});
 on('combat-recheck',()=>{if(!b.result){b.callDraft=[];CB().resetAssessment(b);}});
 on('combat-commit',()=>{const f=by('combat-forfeit')?.value||null;if(f&&!confirm('Confirm this Chieftain participates, the Combat card is eligible, the alternative is useful, and you have paid the printed cost without making the army passive?'))return;CB().commit(state,b,b.recommendation?.id,f);CB().battlePolitics(state,b);});
 on('combat-no-card',()=>{CB().commit(state,b,null);CB().battlePolitics(state,b);});
 on('combat-draw-yes',()=>CB().sorcerer(state,b,true));on('combat-draw-no',()=>CB().sorcerer(state,b,false));
 on('combat-physical-confirm',()=>CB().physicalDraw(state,b,by('combat-physical-card')?.value));
 on('combat-physical-back',()=>{if(b.sorcerer?.status==='physical')b.sorcerer.status='ask';});
 on('combat-next',()=>{if(CE().overflow(state).length)throw Error('Resolve hand limit first.');if(b.board){if(!CB().roundComplete(b)||b.result?.retreat)throw Error('Finish the current combat round.');commitTrackedRound(b,true);}CB().nextRound(b);b.callDraft=[];});
 on('combat-finish',()=>{if(!confirm(b.board?'Confirm the recorded casualties, retreat and advance match the physical battle?':'Confirm battle completed and all physical board changes reconciled?'))return;const a=b.shadowAction,d=a&&state.dice.find(x=>x.id===a.dieId&&!x.used&&!x.discarded);if(a&&!d)throw Error('The reserved attack die is no longer available. Check the recorded dice.');if(b.fpAttack&&state.fpDice<1)throw Error('No Free Peoples die remains.');if(!CB().roundComplete(b)||CE().overflow(state).length)throw Error('Finish the combat decision first.');if(b.board)commitTrackedRound(b,false);CB().finish(state,b);if(d){d.used=true;d.committedAction='attack';recordPrimaryAction(a,d,'Attack');routeAfterShadowAction();}else if(b.fpAttack){state.fpDice--;state.fpActions.unshift({id:crypto.randomUUID(),type:'Battle',spent:1,note:b.board.origin+' → '+b.board.target});routeAfterFreePeopleAction();}});
 on('combat-cancel',()=>{if(!b.history.length&&!b.result&&confirm('Cancel this selection without playing a card?'))state.activeBattle=null;});
 on('combat-skip-attack',()=>{if(!b.shadowAction||b.history.length||b.result||!confirm('Confirm the attack has not begun and no physical combat card or board change has been committed. Choose another Shadow action?'))return;rejectChoice(b.shadowAction,'Army');state.activeBattle=null;});
}

function mapRegion(name){return mapRegions.find(r=>r.name.toLowerCase()===String(name||'').toLowerCase())}
function armyCount(a){return fpArmyUnits(a)||Number(a.units?.nazgul||0)+Number(a.units?.faction||0)}
// Queller v3.2 glossary: calculate only components supported by the current
// army records. Leadership ratings and special character modifiers are kept
// separate until those are represented explicitly in the game state.
function armyNationList(a){
 const list=Array.isArray(a?.nations)?a.nations.filter(Boolean):[];
 if(!list.length&&a?.nation)list.push(a.nation);
 return [...new Set(list)];
}
function nationPoliticalStatus(nation){return nation?state.politicalStatus?.[nation]||politicalSetup[nation]||null:null;}
function regionDistance(start,target,max=99){
 if(start===target)return 0;
 const q=[[start,0]],seen=new Set([start]);
 while(q.length){const [cur,d]=q.shift();if(d>=max)continue;for(const n of (mapAdjacency[cur]||[])){if(seen.has(n))continue;if(n===target)return d+1;seen.add(n);q.push([n,d+1]);}}
 return Infinity;
}
function isUnconqueredShadowStronghold(region){
 const rs=state.regionStatus?.[region];
 return rs?.stronghold==='yes' && (rs.owner==='shadow' || rs.owner==='unknown' || rs.owner==null) && !rs.conquered;
}
function shadowGarrisonProfile(region,armyList=state.armies){
 const p=quellerArmyProfile(region,'shadow',armyList);
 if(!p)return null;
 const value=p.isGarrison?p.strongholdAdjusted:p.base;
 return {...p,value};
}
function orthancCheckRequired(){
 const g=shadowGarrisonProfile('Orthanc');
 return state.characterTrackingVersion===2&&!state.expansions.includes('warriors')&&state.characters?.Saruman?.status==='in-play'&&state.characters?.['Gandalf the White']?.status==='in-play'&&g&&g.hitPoints<4&&state.characterFacts?.fangorn==null;
}
function orthancCheckHTML(){return '<section class="panel"><h2>Check the Ent threat</h2><p>Saruman has a vulnerable garrison in Orthanc and Gandalf the White is in play. Is a Companion in Fangorn?</p><div class="override-grid"><button class="override-tile" id="fangorn-yes">Yes</button><button class="override-tile" id="fangorn-no">No</button></div></section>';}
function calculateThreatRegions(armyList=state.armies){
 const threatRegions=new Set();
 const reasons=new Map();
 const strongholds=Object.keys(state.regionStatus||{}).filter(isUnconqueredShadowStronghold);
 for(const stronghold of strongholds){
  const g=shadowGarrisonProfile(stronghold);
  if(!g)continue;
  for(const a of armyList.filter(x=>x.side==='free-peoples')){
   const nations=armyNationList(a);
   const active=nations.some(n=>{const p=nationPoliticalStatus(n);return !!p&&(p.status==='active'||Number(p.position)===3);});
   if(!active)continue;
   const fp=quellerArmyProfile(a.region,'free-peoples',armyList);
   if(!fp||fp.isGarrison)continue;
   if(regionDistance(a.region,stronghold,2)<=2){
    const fpValue=fp.isGarrison?fp.strongholdAdjusted:fp.base;
    if(fpValue>g.value){
     threatRegions.add(a.region);
     reasons.set(a.region,`${a.region} is within 2 regions of unconquered Shadow Stronghold ${stronghold}; Free Peoples value ${fpValue} exceeds Shadow garrison value ${g.value}.`);
    }
   }
  }
 }
 // Orthanc special case from the project handover. The Warriors-of-Middle-earth
 // Ent branch is deliberately not inferred from a generic faction counter.
 const orth=state.regionStatus?.['Orthanc'];
 const orthG=shadowGarrisonProfile('Orthanc',armyList);
 const sarumanElsewhere=armyList.some(a=>a.side==='shadow'&&a.region!=='Orthanc'&&(a.attachedCharacters||[]).includes('Saruman'));
 const sarumanInOrth=armyList.some(a=>a.region==='Orthanc'&&a.side==='shadow'&&(a.attachedCharacters||[]).includes('Saruman')) || (!sarumanElsewhere&&(state.characters?.['Saruman']?.location==='Orthanc'||state.characters?.['Saruman']?.status==='in-play'));
 const gandalfWhiteInPlay=state.characters?.['Gandalf the White']?.status==='in-play';
 const companionInFangorn=state.characterFacts?.fangorn===true||state.characterFacts?.fangorn==null&&state.characterTrackingVersion!==2&&Object.entries(state.characters||{}).some(([name,c])=>fpCharacterNames.includes(name)&&c?.location==='Fangorn'&&c?.status==='in-play');
 if(orthG&&sarumanInOrth&&orthG.hitPoints<4 && !state.expansions.includes('warriors') && gandalfWhiteInPlay && companionInFangorn){
  reasons.set('Orthanc','Orthanc special threat condition: fewer than 4 Shadow hit points in the Orthanc garrison with Saruman, Gandalf the White is in play, and a Companion is in Fangorn.');
  threatRegions.add('Orthanc');
 }
 return {regions:threatRegions,reasons};
}
function classificationForArmy(a, target=null){
 const p=quellerArmyRecordProfile(a); if(!p)return null;
 const nations=armyNationList(a);
 const political=nations.length===1?nationPoliticalStatus(nations[0]):null;
 const regionStatus=state.regionStatus?.[a.region]||{};
 const isGarrison=p.isGarrison;
 const opposing=state.armies.filter(x=>x.side!==a.side&&fpArmyUnits(x)>0&&(x.region===a.region||target&&x.region===target&&areAdjacentRegions(a.region,target))).map(x=>{const op=quellerArmyProfile(x.region,x.side);return op?{value:op.isGarrison?op.strongholdAdjusted:op.base,profile:op}:null;}).filter(Boolean);
 const threat=calculateThreatRegions();
 const threatHere=threat.regions.has(a.region);
 const enemyArmyRegions=state.armies.filter(x=>x.side!==a.side&&fpArmyUnits(x)>0).map(x=>x.region);
 const targetOccupied=target?state.armies.some(x=>x.region===target&&x.side==='free-peoples'&&fpArmyUnits(x)>0):false;
 const input={profile:p,side:a.side,region:a.region,nation:nations.length===1?nations[0]:null,politicalStatus:political,isStronghold:isGarrison,value:isGarrison?p.strongholdAdjusted:p.base,opposingProfiles:opposing,adjacency:mapAdjacency,target,threatRegions:[...threat.regions],enemyArmyRegions,targetOccupied,threat:threatHere,threatReason:threat.reasons.get(a.region)||''};
 const result=QuellerEngine.classifyArmy(input);
 result.nations=nations;
 result.mixedNation=nations.length>1;
 result.nationStatus=nations.length===1?(political?.status||'unknown'):'mixed';
 result.threatReason=threat.reasons.get(a.region)||'';
 return result;
}
function quellerArmyRecordProfile(a){
 if(!a)return null;
 const regular=Math.max(0,Number(a.units?.regular)||0),elite=Math.max(0,Number(a.units?.elite)||0),captains=Math.max(0,Number(a.units?.captainsOfWest)||0),leadershipPieces=Math.max(0,Number(a.units?.leadership)||0),nazgul=Math.max(0,Number(a.units?.nazgul)||0),faction=Math.max(0,Number(a.units?.faction)||0);
 const attached=[...new Set(Array.isArray(a.attachedCharacters)?a.attachedCharacters:[])];
 const attachedStats=attached.filter(name=>name!=='Nazgûl').map(name=>({name,...(name==='Witch-king'&&state.characters?.[name]?.variant==='chief'?{leadership:1,combatBonus:0}:characterStats[name]||{leadership:null,combatBonus:0})}));
 const sarumanElites=a.side==='shadow'&&state.characters?.Saruman?.status==='in-play'&&armyNationList(a).length===1&&armyNationList(a)[0]==='Isengard'?elite:0;
 const namedCharacterLeadership=attachedStats.filter(c=>Number.isFinite(c.leadership)).reduce((n,c)=>n+c.leadership,0)+sarumanElites;
 const rawLeadership=namedCharacterLeadership+nazgul+(a.side==='free-peoples'?leadershipPieces:0);

 const nazgulLeadership=nazgul;
 const knownCharacterLeadership=namedCharacterLeadership+nazgulLeadership;
 const unknownLeadershipCharacters=attachedStats.filter(c=>!Number.isFinite(c.leadership)).map(c=>c.name);
 const characterCombatBonus=attachedStats.reduce((n,c)=>n+(Number(c.combatBonus)||0),0)+(Number(a.units?.combatBonus)||0);
 const isGarrison=Object.prototype.hasOwnProperty.call(startingStrongholds,a.region)||(state.regionStatus?.[a.region]?.stronghold==='yes');
 const value=QuellerEngine.calculateArmyValue({regular,elite,captains,nazgul,leadershipPieces:a.side==='free-peoples'?leadershipPieces:0,namedLeadership:namedCharacterLeadership,combatBonus:characterCombatBonus,mobileNamedLeadership:sarumanElites+attachedStats.filter(c=>!fixedShadowMinion(c.name)&&Number.isFinite(c.leadership)).reduce((n,c)=>n+c.leadership,0)});
 return {...value,rawLeadership,regular,elite,captains,leadershipPieces,nazgul,nazgulLeadership,faction,namedCharacterLeadership,knownCharacterLeadership,characterCombatBonus,attached,unknownLeadershipCharacters,isGarrison,knownSubtotal:value.base,mobileSubtotal:value.mobileBase,strongholdAdjusted:value.strongholdValue,mobileStrongholdAdjusted:value.mobileStrongholdValue,hasUnmodelledFaction:faction>0,hasUnassignedLeadership:a.side==='shadow'&&leadershipPieces>0,pendingDefensiveBonus:!isGarrison&&['city','fortification'].includes(state.regionStatus?.[a.region]?.settlementType||'unknown')===false};
}
function quellerArmyProfile(region,side,armyList=state.armies){
 const group=armyList.filter(a=>a.side===side&&String(a.region).toLowerCase()===String(region).toLowerCase());
 if(!group.length)return null;
 const sum=k=>group.reduce((n,a)=>n+Math.max(0,Number(a.units?.[k])||0),0);
 const regular=sum('regular'),elite=sum('elite'),captains=sum('captainsOfWest'),leadershipPieces=sum('leadership'),nazgul=sum('nazgul'),faction=sum('faction');
 const attached=[...new Set(group.flatMap(a=>Array.isArray(a.attachedCharacters)?a.attachedCharacters:[]))];
 const attachedStats=attached.filter(name=>name!=='Nazgûl').map(name=>({name,...(name==='Witch-king'&&state.characters?.[name]?.variant==='chief'?{leadership:1,combatBonus:0}:characterStats[name]||{leadership:null,combatBonus:0})}));
 const sarumanElites=side==='shadow'&&state.characters?.Saruman?.status==='in-play'?group.filter(a=>armyNationList(a).length===1&&armyNationList(a)[0]==='Isengard').reduce((n,a)=>n+Number(a.units?.elite||0),0):0;
 const namedCharacterLeadership=attachedStats.filter(c=>Number.isFinite(c.leadership)).reduce((n,c)=>n+c.leadership,0)+sarumanElites;
 const rawLeadership=namedCharacterLeadership+nazgul+(side==='free-peoples'?leadershipPieces:0);

 const nazgulLeadership=nazgul;
 const knownCharacterLeadership=namedCharacterLeadership+nazgulLeadership;
 const unknownLeadershipCharacters=attachedStats.filter(c=>!Number.isFinite(c.leadership)).map(c=>c.name);
 const characterCombatBonus=attachedStats.reduce((n,c)=>n+(Number(c.combatBonus)||0),0)+sum("combatBonus");
 const isGarrison=Object.prototype.hasOwnProperty.call(startingStrongholds,region)||(state.regionStatus?.[region]?.stronghold==='yes');
 const value=QuellerEngine.calculateArmyValue({regular,elite,captains,nazgul,leadershipPieces:side==='free-peoples'?leadershipPieces:0,namedLeadership:namedCharacterLeadership,combatBonus:characterCombatBonus,mobileNamedLeadership:sarumanElites+attachedStats.filter(c=>!fixedShadowMinion(c.name)&&Number.isFinite(c.leadership)).reduce((n,c)=>n+c.leadership,0)});
 return {...value,rawLeadership,regular,elite,captains,leadershipPieces,nazgul,nazgulLeadership,faction,namedCharacterLeadership,knownCharacterLeadership,characterCombatBonus,attached,unknownLeadershipCharacters,isGarrison,knownSubtotal:value.base,mobileSubtotal:value.mobileBase,strongholdAdjusted:value.strongholdValue,mobileStrongholdAdjusted:value.mobileStrongholdValue,hasUnmodelledFaction:faction>0,hasUnassignedLeadership:side==='shadow'&&leadershipPieces>0,pendingDefensiveBonus:!isGarrison&&['city','fortification'].includes(state.regionStatus?.[region]?.settlementType||'unknown')===false};
}
function classificationBadge(value,status='known'){
 if(status==='unknown')return `<b class="status-pending">Needs data</b>`;
 return `<b class="status-${value?'yes':'no'}">${value?'Yes':'No'}</b>`;
}
function classificationBadge(value,status='known'){
 if(status==='unknown')return `<b class="status-pending">Needs data</b>`;
 return `<b class="status-${value?'yes':'no'}">${value?'Yes':'No'}</b>`;
}
function quellerTargetSelection(shadowArmy){const values=Object.fromEntries(state.armies.map(a=>{const p=quellerArmyRecordProfile(a);return [a.id,p?(p.isGarrison?p.strongholdAdjusted:p.base):0]}));return QuellerEngine.selectTarget({army:{region:shadowArmy.region,side:shadowArmy.side,nations:armyNationList(shadowArmy)},regions:mapRegions.map(r=>r.name),adjacency:mapAdjacency,armies:state.armies.filter(a=>fpArmyUnits(a)>0).map(a=>({id:a.id,side:a.side,region:a.region,nations:armyNationList(a)})),regionStatus:state.regionStatus||{},politicalStatus:state.politicalStatus||{},strongholds:startingStrongholds,settlementTypes:Object.fromEntries(mapRegions.map(r=>[r.name,state.regionStatus?.[r.name]?.settlementType||'unknown'])),armyValues:values,classify:(id,target)=>{const a=state.armies.find(x=>x.id===id);return a?classificationForArmy(a,target):null}})}
function targetSelectionHTML(region){
 const armies=state.armies.filter(a=>a.side==='shadow'&&a.region===region);if(!armies.length)return '';
 return armies.map(a=>{const t=quellerTargetSelection(a);return `<div class="queller-target-compact"><div class="compact-label">QUELLER TARGET</div>${t?.target?`<div class="target-line"><strong>→ ${esc(t.target.region)}</strong><span class="pill">Priority #${t.target.priority}</span></div><div class="compact-meta">${esc(t.target.label)} · Distance ${t.target.distance}</div><details><summary>Why this target?</summary><p>${esc(t.reason)}</p><div class="reason-list">${t.evaluated.map(x=>`<p><strong>${esc(x.region)}</strong> · ${esc(x.label)} · ${x.distance===Infinity?'unreachable':x.distance+' region'+(x.distance===1?'':'s')} · priority ${x.priority}</p>`).join('')}</div></details>`:`<div class="target-line"><strong>Needs data</strong></div><div class="compact-meta">${esc(t?.reason||'No target can be determined from the current board state.')}</div>`}</div>`}).join('');
}
function quellerArmyProfileHTML(region){
 const armies=state.armies.filter(a=>String(a.region).toLowerCase()===region.toLowerCase());if(!armies.length)return '';
 return `<section class="board-analysis-compact">${armies.map(a=>{const p=quellerArmyRecordProfile(a),c=classificationForArmy(a),side=a.side==='shadow'?'Shadow':'Free Peoples',value=p.isGarrison?p.strongholdAdjusted:p.base;const stateBits=[c?.garrison?'Garrison':null,c?.aggressiveStatus==='unknown'?'Aggressive: needs data':(c?.aggressive?'Aggressive':'Passive'),c?.threat?'Threat':null].filter(Boolean);return `<article class="compact-army-analysis ${a.side}"><div class="compact-army-head"><div><span class="compact-label">QUELLER ANALYSIS</span><strong>${side} army</strong><small>${stateBits.join(' · ')}</small></div><div class="compact-value"><span>VALUE</span><b>${value}</b></div></div><div class="compact-equation">${p.hitPoints} HP + ${p.combatDice} combat + ${p.knownLeadership} leadership${p.captainBonus?' + '+p.captainBonus+' Captain':''}</div><details><summary>Calculation & classification</summary><div class="profile-grid"><span>Hit points <b>${p.hitPoints}</b></span><span>Combat dice <b>${p.combatDice}/5</b></span><span>Total leadership <b>${p.rawLeadership}</b></span><span>Leadership used <b>${p.knownLeadership}</b></span><span>Mobile value <b>${p.mobileBase}</b></span>${p.isGarrison?`<span>Stronghold value <b>${p.strongholdValue}</b></span><span>Mobile SH value <b>${p.mobileStrongholdValue}</b></span>`:''}</div><div class="classification-grid"><span>Garrison ${classificationBadge(c?.garrison)}</span><span>Aggressive ${c?.aggressiveStatus==='unknown'?classificationBadge(false,'unknown'):classificationBadge(c?.aggressive)}</span><span>Mobile ${classificationBadge(c?.mobile,c?.mobileStatus)}</span><span>Threat ${classificationBadge(c?.threat)}</span><span>Exposed ${c?.exposed===null?classificationBadge(false,'unknown'):classificationBadge(c.exposed)}</span><span>Stacking ${classificationBadge(c?.stackingLimitReached)}</span></div><div class="reason-list"><p><strong>Aggressive:</strong> ${esc(c?.aggressiveReason||'Not evaluated.')}</p><p><strong>Mobile:</strong> ${esc(c?.mobileReason||'Not evaluated.')}</p><p><strong>Exposed:</strong> ${esc(c?.exposedReason||'Not evaluated.')}</p><p><strong>Threat:</strong> ${c?.threat?esc(c.threatReason):'No current core threat condition detected.'}</p></div></details>${a.side==='shadow'?targetSelectionHTML(region):''}</article>`}).join('')}</section>`;
}

function mapHTML(){
 const selected=mapRegion(mapSelectedRegion)||mapRegions[0];
 const armiesHere=state.armies.filter(a=>String(a.region).toLowerCase()===selected.name.toLowerCase());
 const strongholdMarkers=Object.entries(startingStrongholds).map(([name,owner])=>{const r=mapRegion(name);if(!r)return '';const current=state.regionStatus?.[name]?.owner||owner;return `<span class="stronghold-marker ${current==='free-peoples'?'fp':'shadow'}" style="left:${r.x/525.82562*100}%;top:${(r.y/420.50781*100)-3.2}%" title="${esc(name)} · ${current==='free-peoples'?'Free Peoples':'Shadow'} Stronghold (initially ${owner==='free-peoples'?'Free Peoples':'Shadow'})">◆</span>`}).join('');
 const markers=state.armies.map((a,i)=>{const r=mapRegion(a.region);if(!r)return '';const same=state.armies.filter(x=>String(x.region).toLowerCase()===String(a.region).toLowerCase());const ix=same.findIndex(x=>x.id===a.id);const offset=(ix-(same.length-1)/2)*2.3;const x=(r.x/525.82562*100)+offset;const y=r.y/420.50781*100;return `<button class="army-token ${a.side==='free-peoples'?'fp':'shadow'} ${mapSelectedArmy===a.id?'active':''}" style="left:${x}%;top:${y}%" data-map-army="${a.id}" title="${a.side==='free-peoples'?'Free Peoples':'Shadow'} · ${esc(a.region)} · ${armyCount(a)} pieces">${armyCount(a)}</button>`}).join('');
 const moving=mapMoveArmyId?state.armies.find(a=>a.id===mapMoveArmyId):null;
 const selectedArmyForRoute=mapSelectedArmy?state.armies.find(a=>a.id===mapSelectedArmy):null;
 const routeOverlay=boardRouteOverlayHTML(selectedArmyForRoute);
 const boardStateFeedback=boardStateFeedbackHTML(selected,selectedArmyForRoute,moving);
 const moveDestinations=new Set(moving?(mapAdjacency[moving.region]||[]):[]);
 return `<section class="panel">${state.cardDecks?.pendingEffect?.manual?'<div class="notice"><strong>Resolve '+esc(state.cardDecks.pendingEffect.name)+'</strong><p>'+esc(ER()?.desc(state.cardDecks.catalog.find(c=>c.id===state.cardDecks.pendingEffect.cardId)).instruction||'')+'</p><p>Record card effects on the board. No additional die is spent.</p><button class="primary full" data-tab="cards">Return to card resolution</button></div>':''}<div class="section-head"><div><p class="eyebrow">BOARD MAP</p><h2>Game board</h2></div><div class="board-head-actions"><button class="secondary" data-tab="turn">← Back to turn</button><span class="pill">${state.armies.length} armies · ${Object.keys(startingStrongholds).length} Strongholds</span></div></div><p class="muted">The standard Second Edition setup is preloaded. Blue and red counters show Free Peoples and Shadow units; ◆ marks a Stronghold. Select a counter to edit, move, split or merge an army.</p>${moving?`<div class="notice">Choose a highlighted adjacent destination for the ${moving.side==='free-peoples'?'Free Peoples':'Shadow'} army in ${esc(moving.region)}. Only direct connections shown in the supplied map-aid SVG are enabled. <button class="quiet" id="cancel-map-move">Cancel</button></div>`:''}${boardStateFeedback}<div class="map-legend"><span class="fp">Free Peoples</span><span class="shadow">Shadow</span><span>Number = total pieces</span><span style="color:#e7cf83">◆ Stronghold</span></div><div class="map-layout"><div class="map-wrap" id="board-map"><img class="map-image" src="board-map.jpg" alt="War of the Ring board map">${routeOverlay}${strongholdMarkers}${trackedShadowNames().map(n=>[n,characterRecord(n)]).filter(([n,c])=>c?.status==='in-play'&&c.location&&c.location!=='off-board').map(([n,c],i)=>{const r=mapRegion(c.location);return r?`<span class="stronghold-marker" style="left:${r.x/525.82562*100}%;top:${(r.y/420.50781*100)+3+(i%3)*2}%" title="${esc(n)}">♟</span>`:'';}).join('')}${state.fellowship?.location&&state.fellowship.location!=='Mordor Track'?(()=>{const r=mapRegion(state.fellowship.location);return r?`<span class="stronghold-marker" style="left:${r.x/525.82562*100}%;top:${(r.y/420.50781*100)+5}%" title="Fellowship">◎</span>`:'';})():''}${mapRegions.map(r=>{const isAvailable=!!moving&&moveDestinations.has(r.name);const isUnavailable=!!moving&&!isAvailable;return `<button class="map-hit ${r.name===selected.name?'selected':''} ${isAvailable?'available':isUnavailable?'unavailable':''}" style="left:${r.x/525.82562*100}%;top:${r.y/420.50781*100}%" data-region="${esc(r.name)}" ${isUnavailable?'disabled':''} aria-label="${moving?(isAvailable?'Move to ':'Not adjacent: '):'Select '}${esc(r.name)}" title="${esc(r.name)}${isAvailable?' — adjacent destination':''}"></button>`}).join('')}${markers}</div><aside class="map-side ${mapSheetClosed?'sheet-closed':''}"><div class="mobile-sheet-grip"></div><div class="sheet-head"><div><p class="eyebrow">${moving?'MOVE ARMY':'SELECTED REGION'}</p><h3>${esc(selected.name)}</h3></div><button class="quiet mobile-only" id="close-map-sheet">Hide</button></div>${moving?`<p class="muted">Tap a highlighted destination on the map.</p>`:''}${armiesHere.length?armiesHere.map(a=>`<div class="region-army-summary"><div><strong>${a.side==='free-peoples'?'Free Peoples':'Shadow'} · ${armyCount(a)} pieces</strong><small>${esc(armyNationList(a).join(' · ')||'Nation not assigned')} · ${unitDefs.filter(([k])=>Number(a.units?.[k])>0).map(([k,n])=>`${a.units[k]} ${n}`).join(' · ')}</small></div><div class="map-actions"><button class="quiet" data-edit-army="${a.id}">Edit</button><button class="quiet" data-move-army="${a.id}">Move</button><button class="quiet" data-split-army="${a.id}">Split</button><button class="quiet" data-merge-army="${a.id}">Merge</button><button class="quiet danger-lite" data-remove-army="${a.id}">Remove</button></div></div>`).join(''):'<div class="empty compact-empty">No armies recorded here.</div>'}${trackedShadowNames().filter(n=>characterRecord(n)?.status==='in-play'&&characterRecord(n).location===selected.name).length?'<div class="notice"><strong>Shadow minions</strong><p>'+trackedShadowNames().filter(n=>characterRecord(n)?.status==='in-play'&&characterRecord(n).location===selected.name).map(esc).join(', ')+'</p></div>':''}${quellerArmyProfileHTML(selected.name)}<details class="region-details"><summary>Region details & settlement</summary><div class="region-detail-grid"><label class="field">Settlement type<select id="region-stronghold"><option value="unknown" ${(state.regionStatus?.[selected.name]?.settlementType||'unknown')==='unknown'?'selected':''}>Not recorded</option><option value="stronghold" ${state.regionStatus?.[selected.name]?.settlementType==='stronghold'?'selected':''}>Stronghold</option><option value="city" ${state.regionStatus?.[selected.name]?.settlementType==='city'?'selected':''}>City</option><option value="town" ${state.regionStatus?.[selected.name]?.settlementType==='town'?'selected':''}>Town</option><option value="fortification" ${state.regionStatus?.[selected.name]?.settlementType==='fortification'?'selected':''}>Fortification</option><option value="none" ${state.regionStatus?.[selected.name]?.settlementType==='none'?'selected':''}>No settlement</option></select></label><label class="field">Stronghold owner<select id="region-owner"><option value="unknown" ${(state.regionStatus?.[selected.name]?.owner||'unknown')==='unknown'?'selected':''}>Not recorded</option><option value="free-peoples" ${state.regionStatus?.[selected.name]?.owner==='free-peoples'?'selected':''}>Free Peoples</option><option value="shadow" ${state.regionStatus?.[selected.name]?.owner==='shadow'?'selected':''}>Shadow</option><option value="neutral" ${state.regionStatus?.[selected.name]?.owner==='neutral'?'selected':''}>Unconquered / neutral</option></select></label><label class="field">Siege status<select id="region-siege"><option value="none" ${(state.regionStatus?.[selected.name]?.siege||'none')==='none'?'selected':''}>No siege recorded</option><option value="shadow" ${state.regionStatus?.[selected.name]?.siege==='shadow'?'selected':''}>Shadow army besieging</option><option value="fp" ${state.regionStatus?.[selected.name]?.siege==='fp'?'selected':''}>Free Peoples army besieging</option></select></label><label class="field">Notes<textarea id="region-notes" rows="2" placeholder="Optional notes">${esc(state.regionStatus?.[selected.name]?.notes||'')}</textarea></label></div></details><button class="secondary add-army-compact" id="add-army">＋ Add army</button></aside></div></section>
 <section class="panel"><p class="eyebrow">STRATEGY & GAME STATUS</p><h2>Queller strategy</h2><p class="muted">Keep these totals synchronized with the physical board. Strategy is recalculated at the start of each turn.</p><div class="stats"><div class="stat"><span>Shadow victory points</span><strong>${Number(state.shadowVP)||0}</strong></div><div class="stat"><span>Fellowship corruption</span><strong>${Number(state.corruptionPoints)||0}</strong></div></div><label class="field">Shadow victory points<input id="shadow-vp" type="number" min="0" max="10" value="${Number(state.shadowVP)||0}"></label><label class="field">Fellowship corruption points<input id="corruption-points" type="number" min="0" max="12" value="${Number(state.corruptionPoints)||0}"></label>${state.lastStrategyCheck?`<div class="notice">${esc(state.lastStrategyCheck.message)}</div>`:''}${state.gameLog?.length?`<div class="list">${state.gameLog.slice(0,5).map(x=>`<div class="item"><div class="grow"><strong>Turn ${x.turn}: strategy check</strong><small>${esc(x.message)}</small></div></div>`).join('')}</div>`:''}<div class="field"><strong>Expansions in use</strong><span class="muted">${state.expansions.length?state.expansions.map(x=>expansions.find(e=>e[0]===x)?.[1]||x).join(' · '):'Base game only'}</span></div></section>`
}
function politicsHTML(){return `<section class="panel"><div class="section-head"><div><p class="eyebrow">STATE</p><h2>Nation status</h2></div><button class="secondary" data-tab="characters">Triggers & Fellowship</button><button class="secondary" data-tab="cards">Shadow hand</button>${state.expansions.includes('warriors')?'<button class="secondary" data-tab="warriors">Warriors state</button>':''}${state.expansions.includes('kings')?'<button class="secondary" data-tab="kings">Kings state</button>':''}${state.expansions.includes('lords')?'<button class="secondary" data-tab="lords">Lords state</button>':''}</div><p class="muted">Starting positions are preloaded from the standard Second Edition setup. Update a nation's position and (for Free Peoples nations) its passive/active side as the game progresses.</p><div class="list">${nations.map(n=>{const v=state.politicalStatus?.[n]||politicalSetup[n];const isFP=['Dwarves','Elves','North','Gondor','Rohan'].includes(n);return `<div class="item"><div class="grow"><strong>${esc(n)}</strong><small>${politicalPositionNames[v.position]||'Position not set'} · ${v.status==='active'?'Active':'Passive'}</small></div><div class="unit-grid" style="max-width:360px;flex:1"><label>Track position<select data-politics-position="${esc(n)}">${politicalPositionNames.map((p,i)=>`<option value="${i}" ${Number(v.position)===i?'selected':''}>${p}</option>`).join('')}</select></label>${isFP?`<label>Political side<select data-politics-status="${esc(n)}"><option value="passive" ${v.status==='passive'?'selected':''}>Passive</option><option value="active" ${v.status==='active'?'selected':''}>Active</option></select></label>`:`<label>Political side<input value="Active" disabled></label>`}</div></div>`}).join('')}</div><div class="notice">Setup: Dwarves, North, Elves and Rohan start in the top box; Gondor and Southrons & Easterlings in the second; Isengard and Sauron in the third (immediately above At War). All Shadow nations and the Elves start Active. The other Free Peoples nations start Passive.</div></section>`}
function triggerTiles(names){return '<div class="checks">'+names.map(n=>toggleHTML({dataKey:'trigger-character',dataValue:n,checked:state.characters?.[n]?.status==='in-play'||!!state.extraDice?.[shadowDieKey[n]],icon:'character',label:n,detail:n==='Aragorn'||n==='Gandalf the White'?'Adds a Free Peoples die next roll':'Enables Shadow abilities and additional die'})).join('')+'</div>';}
function charactersHTML(){
 const f=state.fellowship||{location:'The Shire',progress:0,revealed:false};
 return `<section class="panel"><h2>Fellowship</h2><div class="unit-grid"><label>Last known location<select id="fellowship-location">${['Mordor Track','Other / off-board',...mapRegions.map(r=>r.name)].map(x=>`<option ${f.location===x?'selected':''}>${esc(x)}</option>`).join('')}</select></label><label>Progress<input id="fellowship-progress" type="number" min="0" max="20" value="${Number(f.progress)||0}"></label></div><div class="checks">${toggleHTML({id:'fellowship-revealed',icon:'revealed',label:'Fellowship revealed',checked:f.revealed})}</div><button class="secondary full" id="save-fellowship">Save Fellowship status</button><h2 style="margin-top:20px">Free Peoples bonus dice</h2><p class="muted">Switch on when deployed; switch off when eliminated. Individual Companion positions stay on the physical board.</p>${triggerTiles(fpTriggerNames)}<div class="counterline"><span>Expected standard dice next roll</span><strong>${fpBaseDice()}</strong></div><h2 style="margin-top:20px">Shadow minions</h2>${triggerTiles(shadowMinionNames)}${variantHTML()}${shadowLocationRepairHTML()}<p class="muted">Queller automatically associates its recruited minions with armies. Adjust an army's Shadow attachments only when a physical effect changes them.</p>${state.expansions.includes('kings')?'<button class="secondary full" data-tab="kings">Sovereigns &amp; Chieftains</button>':''}${state.expansions.includes('lords')?'<button class="secondary full" data-tab="lords">Lesser Minions</button>':''}</section>`;
}
const fpActionChoices=[
 ['Army movement','warriors','Army','Move up to two armies'],
 ['Muster','recruit','Muster','Recruit figures'],
 ['Character movement','character','Character','Move companions or a led army'],
 ['Event card','fp-card','Event','Draw or play a card'],
 ['Battle','battle-resolved','Attack','Fight a Shadow army'],
 ['Hunt-related action','hunt-tile','Fellowship','Move, hide or resolve Hunt'],
 ['Political action','kings','Political','Advance a nation'],
 ['Awaken Sovereign','kings','Awaken ruler','Kings expansion'],
 ['Pass','pass-action','Pass','Spend no die'],
 ['Other','card-playable','Other','Exceptional die use or effect']
];
let fpDraft=null,fpResume=null;
function openFreePeoplesAction(type=null){
 if(state.activeBattle?.combatVersion===1||state.phase!=='free-peoples')return;
 if(!type&&fpResume&&fpResume.turn===state.turn){fpDraft=fpResume.draft;fpResume=null;modal='fp';render();return;}
 fpResume=null;fpDraft={type:null,mode:'army',plans:[],source:null,split:false,units:null,characters:[],destination:null,confirm:false,note:'',error:'',manual:false,special:false,nation:null,fullMap:false};
 modal='fp';if(type)chooseFpType(type);else render();
}
function chooseFpType(type){
 if(!fpDraft||modal!=='fp'||!fpActionChoices.some(c=>c[0]===type)||type==='Awaken Sovereign'&&!state.expansions.includes('kings'))return;
 if(type==='Pass'&&!canFreePeoplesPass())return;
 if(type==='Battle'){if(!state.cardDecks||state.fpDice<1)return;const b=CB().create(crypto.randomUUID());b.requireBoard=true;b.fpAttack=true;state.activeBattle=b;modal=null;fpDraft=null;fpResume=null;tab='turn';save();render();return;}
 Object.assign(fpDraft,{type,mode:'army',led:false,plans:[],source:null,split:false,units:null,characters:[],destination:null,confirm:false,note:'',error:'',manual:false,special:false,nation:null,fullMap:false});
 if(type==='Character movement'||type==='Hunt-related action'){fpDraft.mode='character';fpDraft.characterMode='fellowship';fpDraft.fellowship={...state.fellowship,progress:Math.min(20,Number(state.fellowship.progress||0)+(state.fellowship.revealed?0:1)),revealed:false};fpDraft.fellowshipKind=state.fellowship.revealed?'hide':'move';fpDraft.ringCorruption=Number(state.corruptionPoints||0);}
 if(type==='Awaken Sovereign'){fpDraft.sovereign=null;fpDraft.sovereignRegion='';}
 render();
}
function fpIsMovement(d=fpDraft){return !!d&&!d.manual&&(d.type==='Army movement'||(d.type==='Character movement'&&d.mode==='character'&&d.led));}
function fpPreview(plans=fpDraft?.plans||[],mode=fpDraft?.mode||'army'){
 return QuellerEngine.previewFreePeoplesMoves({armies:state.armies,characters:state.characters,regionStatus:state.regionStatus,adjacency:mapAdjacency,plans,mode});
}
function fpPlan(to){
 const d=fpDraft;const preview=fpPreview();const a=preview.ok?preview.armies.find(x=>x.id===d.source):null;
 if(!a)return null;
 return {armyId:a.id,from:a.region,to,units:d.split?{...d.units}:null,characters:d.split?[...d.characters]:null,newId:d.splitId};
}
function fpDestinationCheck(to){const p=fpPlan(to);return p?fpPreview([...fpDraft.plans,p]):{ok:false,reason:'Choose an army first.'};}
function fpArmyUnits(a){return Number(a?.units?.regular||0)+Number(a?.units?.elite||0);}
function fpSourceEligible(a,p){return a.side==='free-peoples'&&fpArmyUnits(a)>0&&!p.movedIds.includes(a.id);}
function fpArmyLabel(a){return [a.units?.regular? a.units.regular+' regular':null,a.units?.elite?a.units.elite+' elite':null,a.units?.leadership?a.units.leadership+' leadership':null,a.units?.captainsOfWest?a.units.captainsOfWest+' captain':null,a.units?.combatBonus?a.units.combatBonus+' bonus combat':null,...(a.attachedCharacters||[])].filter(Boolean).join(' · ');}
function fpMovementMap(p,a,destinations){
 // Show the whole board to choose an army; zoom to the selected army and
 // its neighbouring regions once selected. No new map assets are needed.
 const W=525.82562,H=420.50781,regionPoints=a?[a.region,...(mapAdjacency[a.region]||[])].map(mapRegion).filter(Boolean):[];
 let x=0,y=0,w=W,h=H;
 if(a&&regionPoints.length&&!fpDraft.fullMap){
  const rx=regionPoints.map(r=>r.x),ry=regionPoints.map(r=>r.y);
  w=Math.min(W,Math.max(160,Math.max(...rx)-Math.min(...rx)+58));h=Math.min(H,Math.max(135,Math.max(...ry)-Math.min(...ry)+58));
  x=Math.max(0,Math.min(W-w,(Math.min(...rx)+Math.max(...rx)-w)/2));y=Math.max(0,Math.min(H-h,(Math.min(...ry)+Math.max(...ry)-h)/2));
 }
 const loc=r=>r&&r.x>=x&&r.x<=x+w&&r.y>=y&&r.y<=y+h;
 const style=r=>'left:'+((r.x-x)/w*100)+'%;top:'+((r.y-y)/h*100)+'%';
 const chosen=fpDraft.destination;
 const points=p.armies.filter(b=>loc(mapRegion(b.region))).map(b=>{
  const r=mapRegion(b.region),isSource=b.id===a?.id,selectable=!a&&fpSourceEligible(b,p);
  return selectable?'<button type="button" class="fp-map-army fp" style="'+style(r)+'" data-fp-source="'+esc(b.id)+'" aria-label="'+esc('Select army in '+b.region)+'" title="'+esc(b.region)+'">'+fpArmyUnits(b)+'</button>':'<span class="fp-map-army '+(b.side==='shadow'?'enemy':'fp')+(isSource?' origin':' dim')+'" style="'+style(r)+'" title="'+esc(b.region)+'">'+fpArmyUnits(b)+'</span>';
 }).join('');
 const targets=destinations.filter(t=>loc(mapRegion(t.name))).map(t=>'<button type="button" class="fp-map-target '+(chosen===t.name?'picked':'')+'" style="'+style(mapRegion(t.name))+'" data-fp-dest="'+esc(t.name)+'" aria-label="'+esc('Move to '+t.name)+'" title="'+esc(t.name)+'" '+(!t.ok?'disabled':'')+'>'+ (t.ok?'<span class="locator-target fp-destination-pulse" aria-hidden="true"></span>':'<span class="fp-destination-blocked" aria-hidden="true">×</span>')+'</button>').join('');
 return '<div class="fp-map-controls"><span class="muted">'+(a?'Pulsing rings: selectable destinations':'Blue counters: select your army')+'</span>'+(a?'<button type="button" class="quiet" id="fp-map-zoom">'+(fpDraft.fullMap?'Focus region':'Full map')+'</button>':'')+'</div><div class="fp-map-view" style="aspect-ratio:'+w+'/'+h+'"><img src="board-map.jpg" alt="Game board" style="position:absolute;max-width:none;width:'+(W/w*100)+'%;height:'+(H/h*100)+'%;left:'+(-x/w*100)+'%;top:'+(-y/h*100)+'%">'+points+targets+'</div>';
}
function fpMovementHTML(){
 const d=fpDraft,p=fpPreview();if(!p.ok)return '<div class="notice warning">'+esc(p.reason)+'</div>';
 const limit=d.mode==='character'?1:2,a=p.armies.find(x=>x.id===d.source&&fpSourceEligible(x,p));
 const summary=p.results.map((m,i)=>'<div class="fp-move-line"><div><strong>'+esc(m.from)+' → '+esc(m.to)+'</strong><small>'+ (m.split?'Split · ':'')+(m.merged?'Merge · ':'')+fpArmyUnits({units:m.movingUnits})+' Army units</small></div><button class="quiet" type="button" data-fp-undo="'+i+'">Undo</button></div>').join('');
 let body='<div class="fp-step-head"><strong>'+ (d.mode==='character'?'Character die · 1 led army':'Army die · up to 2 different armies')+'</strong><small>'+p.results.length+' / '+limit+' movements queued · 1 die total</small></div>'+summary;
 if(p.results.length<limit){
  const dests=a?(mapAdjacency[a.region]||[]).map(name=>({name,...fpDestinationCheck(name)})):[];
  body+= '<h3 class="fp-step-title">'+(a?'Choose destination from '+esc(a.region):p.results.length?'Move another army (optional)':'Choose your army')+'</h3>'+fpMovementMap(p,a,dests);
  if(!a){
   const sources=p.armies.filter(b=>fpSourceEligible(b,p)).sort((a,b)=>a.region.localeCompare(b.region));
   body+='<details class="fp-source-list"><summary>Find army by region ('+sources.length+')</summary><div class="fp-list">'+sources.map(b=>'<button type="button" class="fp-choice-list" data-fp-source="'+esc(b.id)+'"><strong>'+esc(b.region)+'</strong><small>'+esc(fpArmyLabel(b))+'</small></button>').join('')+'</div></details>';
  }else{
   body+='<div class="fp-current"><div><strong>'+esc(a.region)+'</strong><small>'+esc(fpArmyLabel(a))+'</small></div><button class="quiet" id="fp-change-source">Change</button></div><div class="fp-segment"><button type="button" id="fp-whole" class="'+(!d.split?'selected':'')+'">Whole army</button><button type="button" id="fp-split" class="'+(d.split?'selected':'')+'" '+(fpArmyUnits(a)<2||armyNationList(a).length>1?'disabled':'')+'>Split army</button></div>';
   if(d.split){
    body+='<p class="muted">Figures moving (the rest remain behind).</p><div class="fp-count-grid">'+unitDefs.filter(([k])=>Number(a.units?.[k]||0)>0).map(([k,label])=>'<div class="fp-count"><span>'+esc(label)+'</span><div><button type="button" data-fp-count="'+k+'|-1" aria-label="Fewer '+esc(label)+'" '+(d.units[k]<=0?'disabled':'')+'>−</button><strong>'+d.units[k]+'</strong><button type="button" data-fp-count="'+k+'|1" aria-label="More '+esc(label)+'" '+(d.units[k]>=a.units[k]?'disabled':'')+'>+</button></div></div>').join('')+'</div>'+((a.attachedCharacters||[]).length?'<p class="muted">Characters moving</p><div class="fp-segment fp-character-segment">'+(a.attachedCharacters||[]).map(n=>'<button type="button" data-fp-char="'+esc(n)+'" class="'+(d.characters.includes(n)?'selected':'')+'" aria-pressed="'+d.characters.includes(n)+'">'+esc(n)+'</button>').join('')+'</div>':'');
   }
   body+='<div class="fp-dest-grid">'+dests.map(t=>'<button type="button" class="fp-destination '+(d.destination===t.name?'selected':'')+'" data-fp-dest="'+esc(t.name)+'" '+(!t.ok?'disabled':'')+'><strong>'+esc(t.name)+'</strong><small>'+esc(t.ok?(t.results.at(-1)?.merged?'Merge with friendly army':'Move here'):t.reason)+'</small></button>').join('')+'</div>';
   if(d.destination)body+='<button type="button" id="fp-add-move" class="primary full">Queue '+esc(a.region)+' → '+esc(d.destination)+'</button>';
  }
 }
 if(!p.results.length)body+='<details class="fp-exception"><summary>Battle, siege or exceptional movement?</summary><p>Resolve the physical board, reconcile the army records, then record the action. No die is spent while editing the map.</p><button type="button" class="secondary full" id="fp-open-manual">Resolve manually</button></details>';
 return body;
}
function fpConfirmText(d,p){
 if(fpFellowshipMode(d))return 'Confirm Fellowship: '+d.fellowship.location+' · progress '+d.fellowship.progress+' · '+(d.fellowship.revealed?'revealed':'hidden')+' · ring Corruption '+d.ringCorruption+'.';
 if(d.type==='Awaken Sovereign')return 'Confirm '+d.sovereign+' was legally awakened on the physical board and the die was spent.';
 if(d.type==='Pass')return 'Pass without spending a die and hand control to Queller?';
 if(fpIsMovement(d))return 'Confirm that these movements match the physical board, the selected die and all national, political, siege and stacking rules.';
 if(d.type==='Political action'&&d.nation)return 'Confirm '+d.nation+' advanced one box on the physical political track and the action is legal.';
 return 'Confirm this action has been resolved legally on the physical board and all affected tracked state is up to date.';
}
function fpFellowshipMode(d){return ['Character movement','Hunt-related action'].includes(d.type)&&d.characterMode==='fellowship'&&!d.manual;}
function fpFellowshipHTML(d){
 const f=d.fellowship,original=state.fellowship;
 return '<div class="panel inset fp-fellowship"><h3>Fellowship</h3><p>'+esc(f.location)+' · progress '+Number(original.progress||0)+' · '+(original.revealed?'Revealed':'Hidden')+'</p><div class="override-grid"><button id="fp-ring-move" class="override-tile '+(d.fellowshipKind==='move'?'selected':'')+'" '+(original.revealed?'disabled':'')+'>Move Fellowship</button><button id="fp-ring-hide" class="override-tile '+(d.fellowshipKind==='hide'?'selected':'')+'" '+(!original.revealed?'disabled':'')+'>Hide Fellowship</button><button id="fp-ring-adjust" class="override-tile '+(d.fellowshipKind==='adjust'?'selected':'')+'">Other Hunt effect</button></div><p>After resolving the physical Hunt, record the actual result:</p><div class="battle-count"><span>Fellowship progress</span><div><button class="secondary" id="fp-ring-progress-minus">−</button><strong>'+Number(f.progress||0)+'</strong><button class="secondary" id="fp-ring-progress-plus">+</button></div></div><div class="battle-count"><span>Ring Corruption</span><div><button class="secondary" id="fp-ring-corruption-minus">−</button><strong>'+d.ringCorruption+'</strong><button class="secondary" id="fp-ring-corruption-plus">+</button></div></div><div class="override-grid"><button class="override-tile '+(!f.revealed?'selected':'')+'" id="fp-ring-hidden">Hidden</button><button class="override-tile '+(f.revealed?'selected':'')+'" id="fp-ring-revealed">Revealed</button></div><details class="fp-exception"><summary>Change recorded Fellowship location</summary><label class="field">Location<select id="fp-ring-location">'+['Mordor Track','Other / off-board',...mapRegions.map(r=>r.name)].map(r=>'<option value="'+esc(r)+'" '+(r===f.location?'selected':'')+'>'+esc(r)+'</option>').join('')+'</select></label></details></div><button class="secondary full" id="fp-show-companions">Other character actions / led army</button>';
}
function sovereignAwakeningEligible(name){
 const v=state.kings?.sovereigns?.[name],p=state.politicalStatus[v?.nation],blocked=state.cardDecks?.table.some(c=>c.id==='kings:character:25');
 return !!(v?.status==='unawakened'&&p&&((name==='Thranduil')?Number(p.position)===3:p.status==='active'||Number(p.position)===3)&&!blocked);
}
function fpAwakeningHTML(d){
 const v=state.kings.sovereigns[d.sovereign];
 return '<h3>Choose the Sovereign awakened</h3><p>Resolve the legal Muster or Ruler result and placement on the physical board first.</p>'+(state.cardDecks?.table.some(c=>c.id==='kings:strategy:5')?'<p class="notice">Threats and Promises is in play: check the Ruler die option; ordinary Muster awakening is restricted.</p>':'')+'<div class="fp-list">'+Object.entries(state.kings.sovereigns).map(([n,x])=>'<button class="fp-choice-list '+(d.sovereign===n?'selected':'')+'" data-fp-awaken="'+esc(n)+'" '+(!sovereignAwakeningEligible(n)?'disabled':'')+'><strong>'+esc(n)+'</strong><small>'+esc(x.status)+' · '+esc(x.nation)+'</small></button>').join('')+'</div>'+(v?'<p>Confirm legal physical awakening and placement. The Ruler die joins the pool next turn. Any army leadership change is recorded in the army totals.</p>':'')+'<details><summary>Awakened by an exceptional card or other effect?</summary><p>Update the Sovereign status directly instead of recording another die action.</p><button class="secondary full" id="fp-edit-kings">Update Sovereigns</button></details>';
}
function fpModalHTML(){
 if(!fpDraft)fpDraft={type:null,plans:[],mode:'army'};
 const d=fpDraft,pass=d.type==='Pass',movement=fpIsMovement(d),p=movement?fpPreview():null,spent=pass||d.special?0:1;
 let body='<div id="fp-error" class="notice warning '+(d.error?'':'hidden')+'" role="alert">'+esc(d.error||'')+'</div>';
 if(!d.type){
  body+=fpPassStatusHTML()+'<details class="fp-exception"><summary>Character deployment / loss</summary>'+triggerTiles(fpTriggerNames)+'</details>'+(state.expansions.includes('kings')?'<button type="button" class="secondary full" id="fp-edit-kings">Update Sovereign status / corruption</button>':'')+'<div class="fp-action-grid">'+fpActionChoices.filter(c=>c[0]!=='Awaken Sovereign'||state.expansions.includes('kings')).map(([type,icon,name,desc])=>'<button type="button" data-fp-type="'+esc(type)+'" class="fp-action-tile '+(type==='Pass'&&canFreePeoplesPass()?'pass-tile':'')+'" '+(type==='Pass'&&!canFreePeoplesPass()?'disabled':'')+'><img src="assets/toggles/'+icon+'.png" alt=""><strong>'+name+'</strong><small>'+esc(type==='Pass'&&!canFreePeoplesPass()?'Not permitted':desc)+'</small></button>').join('')+'</div>';
 }else if(d.confirm){
  body+='<div class="fp-confirm"><h3>'+esc(pass?'Pass':d.type)+'</h3><p>'+esc(fpConfirmText(d,p))+'</p>'+(movement&&p?.ok?p.results.map(m=>'<div class="fp-move-line"><strong>'+esc(m.from)+' → '+esc(m.to)+'</strong><small>'+fpArmyUnits({units:m.movingUnits})+' units'+(m.merged?' · merge':'')+(m.split?' · split':'')+'</small></div>').join(''):'')+'<div class="counterline"><span>Dice spent</span><strong>'+spent+'</strong></div></div><div class="modal-actions"><button type="button" class="secondary" id="fp-no">No</button><button type="button" class="primary" id="fp-yes">Yes, '+(pass?'pass':spent?'spend 1 die':'confirm effect')+'</button></div>';
 }else{
  body+='<div class="fp-type-header"><button type="button" id="fp-back" class="quiet">← Actions</button><strong>'+esc(d.type)+'</strong><span class="pill">'+spent+' die'+(spent===1?'':'s')+'</span></div>';
  if(pass)body+=fpPassStatusHTML()+'<p>Pass without spending a die.</p>';
  else if(d.type==='Character movement'&&!d.manual&&!fpFellowshipMode(d))body+='<button class="quiet full" id="fp-show-fellowship">← Fellowship</button><div class="fp-segment"><button type="button" class="'+(d.led?'selected':'')+'" id="fp-led">Led army</button><button type="button" class="'+(!d.led?'selected':'')+'" id="fp-companions">Companions / other</button></div>';
  if(fpFellowshipMode(d))body+=fpFellowshipHTML(d);
  else if(movement)body+=fpMovementHTML();
  else if(d.type==='Awaken Sovereign')body+=fpAwakeningHTML(d);
  else if(d.type==='Political action'&&!d.manual){
   body+='<p>Choose the nation advanced one box.</p><div class="fp-list">'+['Dwarves','Elves','North','Gondor','Rohan'].map(n=>{const status=nationPoliticalStatus(n)||{};return '<button type="button" data-fp-nation="'+esc(n)+'" class="fp-choice-list '+(d.nation===n?'selected':'')+'" '+(Number(status.position)>=3?'disabled':'')+'><strong>'+esc(n)+'</strong><small>'+esc(politicalPositionNames[status.position]||'Unknown')+' → '+esc(politicalPositionNames[Number(status.position)+1]||'At War')+'</small></button>';}).join('')+'</div>';
  }else if(!pass){
   const hints={'Muster':'Recruit on your physical board. Update the relevant army counts before confirming.','Character movement':'Move individual Companions on the physical board. If they join or leave an army, update its total leadership and combat bonus. Record only actual trigger or political changes.','Event card':'If you only drew or played a card with no tracked effects, confirm directly. Otherwise record its board or state changes first.','Hunt-related action':'Update Fellowship progress, revelation, location and other Hunt effects as applicable.','Other':'Choose whether this is a die action or a zero-cost special effect.'};
   body+='<p>'+esc(d.manual?'Exceptional movement: confirm only after the physical outcome and map records agree.':hints[d.type]||'Record the effects on the physical board first.')+'</p>';
   if(d.type==='Other')body+='<div class="fp-segment"><button type="button" id="fp-die-cost" class="'+(!d.special?'selected':'')+'">1 action die</button><button type="button" id="fp-no-cost" class="'+(d.special?'selected':'')+'">No die spent</button></div>';
   body+='<div class="fp-manual-actions">'+(d.type!=='Hunt-related action'?'<button class="secondary" type="button" id="fp-edit-board">Update board</button>':'')+(!d.manual?'<button class="secondary" type="button" id="fp-edit-characters">Triggers / Fellowship</button>':'')+(['Event card','Other'].includes(d.type)||d.manual?'<button class="secondary" type="button" id="fp-edit-politics">Nation status</button>':'')+'</div><small class="muted">Return to Turn → Continue Free Peoples action when finished.</small>';
  }
  if(!pass&&!movement)body+='<details class="fp-exception"><summary>Add note (optional)</summary><input id="fp-note" placeholder="Relevant card or effect" value="'+esc(d.note||'')+'"></details>';
  const canReview=pass?canFreePeoplesPass():movement?p?.ok&&p.results.length>0&&!d.destination:d.type==='Political action'&&!d.manual?!!d.nation:d.type==='Awaken Sovereign'?!!d.sovereign:true;
  body+='<div class="modal-actions"><button type="button" class="secondary" id="cancel-fp">Cancel</button><button type="button" class="primary" id="fp-review" '+(!canReview?'disabled':'')+'>'+(pass?'Review pass':movement?'Finish · 1 die':'Review action')+'</button></div>';
 }
 return '<div class="modal-bg" id="modal-bg"><section class="modal fp-modal" aria-label="Free Peoples action"><div class="modal-head"><div><p class="eyebrow">FREE PEOPLES · '+state.fpDice+' DICE LEFT</p><h2>'+(d.confirm?'Confirm action':'Choose your action')+'</h2></div><button type="button" class="quiet" id="close">Close</button></div>'+body+'</section></div>';
}
function bindFreePeoples(){
 if(modal!=='fp'||!fpDraft)return;
 const d=fpDraft,by=id=>document.getElementById(id),live=()=>modal==='fp'&&fpDraft===d&&state.phase==='free-peoples';
 const click=(id,fn)=>{if(by(id))by(id).onclick=()=>{if(live())fn();};};
 const each=(key,fn)=>document.querySelectorAll('[data-fp-'+key+']').forEach(b=>b.onclick=()=>{if(live()&&!b.disabled)fn(b.getAttribute('data-fp-'+key));});
 const refresh=(top=false,focus=null)=>{d.error='';const old=document.querySelector('.fp-modal')?.scrollTop||0;render();const next=document.querySelector('.fp-modal');if(next)next.scrollTop=top?0:old;if(focus)by(focus)?.scrollIntoView?.({block:'nearest'});};
 const fail=reason=>{d.error=reason;const err=by('fp-error');if(err){err.textContent=reason;err.classList.remove('hidden');}};
 const clearSource=()=>{Object.assign(d,{source:null,split:false,units:null,characters:[],destination:null,fullMap:false});};
 each('type',chooseFpType);
 click('fp-back',()=>chooseFpPage());function chooseFpPage(){openFreePeoplesAction();}
 click('fp-show-companions',()=>{d.characterMode='companions';d.type='Character movement';d.led=false;refresh(true);});
 click('fp-show-fellowship',()=>{d.characterMode='fellowship';d.plans=[];clearSource();refresh(true);});
 click('fp-ring-move',()=>{if(state.fellowship.revealed)return;d.fellowshipKind='move';d.fellowship.progress=Math.min(20,Number(state.fellowship.progress||0)+1);d.fellowship.revealed=false;refresh();});
 click('fp-ring-hide',()=>{if(!state.fellowship.revealed)return;d.fellowshipKind='hide';d.fellowship.progress=Number(state.fellowship.progress||0);d.fellowship.revealed=false;refresh();});
 click('fp-ring-adjust',()=>{d.fellowshipKind='adjust';d.fellowship={...state.fellowship};d.ringCorruption=Number(state.corruptionPoints||0);refresh();});
 for(const [id,field,delta] of [['fp-ring-progress-minus','progress',-1],['fp-ring-progress-plus','progress',1],['fp-ring-corruption-minus','corruption',-1],['fp-ring-corruption-plus','corruption',1]])click(id,()=>{if(field==='progress')d.fellowship.progress=Math.max(0,Math.min(20,Number(d.fellowship.progress||0)+delta));else d.ringCorruption=Math.max(0,Math.min(12,Number(d.ringCorruption||0)+delta));refresh();});
 click('fp-ring-hidden',()=>{d.fellowship.revealed=false;refresh();});click('fp-ring-revealed',()=>{d.fellowship.revealed=true;refresh();});
 if(by('fp-ring-location'))by('fp-ring-location').onchange=()=>{if(live()){d.fellowship.location=by('fp-ring-location').value;refresh();}};
 each('awaken',n=>{if(sovereignAwakeningEligible(n)){d.sovereign=n;d.sovereignRegion=null;refresh();}});
 if(by('fp-awaken-location'))by('fp-awaken-location').onchange=()=>{if(live())d.sovereignRegion=by('fp-awaken-location').value;};
 click('fp-led',()=>{d.led=true;d.plans=[];clearSource();refresh();});
 click('fp-companions',()=>{d.led=false;d.plans=[];clearSource();refresh();});
 each('source',id=>{const p=fpPreview(),a=p.ok&&p.armies.find(x=>x.id===id&&fpSourceEligible(x,p));if(!a)return;clearSource();d.source=id;d.splitId=crypto.randomUUID();refresh(true);});
 click('fp-change-source',()=>{clearSource();refresh();});
 click('fp-map-zoom',()=>{d.fullMap=!d.fullMap;refresh();});
 click('fp-whole',()=>{d.split=false;d.destination=null;refresh();});
 click('fp-split',()=>{const a=fpPreview().armies?.find(x=>x.id===d.source);if(!a||fpArmyUnits(a)<2||armyNationList(a).length>1)return;d.split=true;d.units={...a.units};if(d.units.regular>0)d.units.regular--;else d.units.elite--;d.characters=[...(a.attachedCharacters||[])];d.destination=null;refresh();});
 each('count',value=>{const [key,delta]=value.split('|'),a=fpPreview().armies?.find(x=>x.id===d.source);if(!a||!d.split||!unitDefs.some(([k])=>k===key))return;d.units[key]=Math.max(0,Math.min(a.units[key]||0,Number(d.units[key]||0)+Number(delta)));d.destination=null;refresh();});
 each('char',name=>{d.characters=d.characters.includes(name)?d.characters.filter(n=>n!==name):[...d.characters,name];d.destination=null;refresh();});
 each('dest',to=>{const check=fpDestinationCheck(to);if(!check.ok)return fail(check.reason);d.destination=to;refresh(false,'fp-add-move');});
 click('fp-add-move',()=>{const plan=fpPlan(d.destination),check=plan&&fpPreview([...d.plans,plan]);if(!check?.ok)return fail(check?.reason||'Choose a destination.');d.plans.push(plan);clearSource();refresh(true);});
 each('undo',idx=>{d.plans=d.plans.slice(0,Number(idx));clearSource();refresh();});
 each('nation',n=>{if(['Dwarves','Elves','North','Gondor','Rohan'].includes(n)&&Number(nationPoliticalStatus(n)?.position)<3){d.nation=n;refresh();}});
 click('fp-open-manual',()=>{d.manual=true;d.plans=[];clearSource();refresh();});
 click('fp-die-cost',()=>{d.special=false;refresh();});click('fp-no-cost',()=>{d.special=true;refresh();});
 if(by('fp-note'))by('fp-note').oninput=()=>{d.note=by('fp-note').value;};
 // Manual repairs are deliberately separate from staged movement. Return to
 // the turn and record the action after reconciling physical state.
 const edit=t=>{fpResume={turn:state.turn,draft:d};modal=null;fpDraft=null;tab=t;if(t==='board')mapSheetClosed=false;render();};
 click('fp-edit-board',()=>edit('board'));click('fp-edit-characters',()=>edit('characters'));click('fp-edit-politics',()=>edit('politics'));click('fp-edit-kings',()=>edit('kings'));
 click('fp-review',()=>{
  if(d.type==='Pass'&&!canFreePeoplesPass())return fail('Passing requires fewer unused dice than the Shadow.');
  if(fpIsMovement(d)){const p=fpPreview();if(!p.ok||!p.results.length||d.destination)return fail(p.reason||'Queue or clear the selected movement first.');}
  if(d.type==='Political action'&&!d.nation)return fail('Choose a nation.');
  if(d.type==='Awaken Sovereign'&&(!sovereignAwakeningEligible(d.sovereign)))return fail('Select an eligible Sovereign and location.');
  d.confirm=true;refresh(true);
 });
 click('fp-no',()=>{d.confirm=false;refresh(true);});
 click('fp-yes',()=>{
  if(!d.confirm||!d.type)return;
  const kind=d.type==='Pass'?'pass':d.special?'special':'action',spent=kind==='action'?1:0;
  const v=QuellerEngine.validateFreePeoplesAction({remainingDice:state.fpDice,shadowRemainingDice:unusedShadowDiceCount(),kind,spent});
  if(!v.valid)return fail(v.reason==='pass-not-allowed'?'Passing requires fewer unused dice than the Shadow. No changes made.':'Insufficient available dice. No changes made.');
  const movement=fpIsMovement(d),p=movement?fpPreview():null;
  if(movement&&(!p.ok||!p.results.length))return fail(p.reason||'No movements queued.');
  const politics=d.type==='Political action'&&d.nation?nationPoliticalStatus(d.nation):null;
  if(d.type==='Awaken Sovereign'&&(!sovereignAwakeningEligible(d.sovereign)))return fail('The selected awakening is not eligible.');
  if(d.type==='Political action'&&(!politics||Number(politics.position)>=3))return fail('This nation cannot advance further.');
  const record={id:crypto.randomUUID(),type:kind==='pass'?'Passed':kind==='special'?'Special effect':d.type,spent:v.spent,note:d.note||'',movement:p?.results[0]||null,movements:p?.results||[],manual:!!d.manual};
  if(fpFellowshipMode(d)){state.fellowship={...d.fellowship};state.corruptionPoints=d.ringCorruption;state.huntContext={...state.huntContext,onMordor:state.fellowship.location==='Mordor Track',progress:state.fellowship.progress};record.fellowship={...state.fellowship};}
  if(d.type==='Awaken Sovereign'){const v=state.kings.sovereigns[d.sovereign];Object.assign(v,{status:'awakened',location:null,awakenedTurn:state.turn,corruptionLevel:0,corruptionTiles:0});if(state.kings.corruptionFocus===d.sovereign)state.kings.corruptionFocus=null;if(state.kings.corruptionDecision?.target===d.sovereign)state.kings.corruptionDecision.resolved=true;record.sovereign=d.sovereign;}
  if(p){state.armies=p.armies;state.characters=p.characters;for(const m of p.results)applyEntryPolitics('free-peoples',m.to);}
  if(politics){state.politicalStatus[d.nation]={...politics,position:Number(politics.position)+1};record.nation=d.nation;}
  state.fpDice=v.remainingAfter;if(fpFellowshipMode(d))record.fellowshipKind=d.fellowshipKind;state.characterFacts={};state.fpActions.unshift(record);modal=null;fpDraft=null;fpResume=null;routeAfterFreePeopleAction();
 });
}

function armyEditHTML(){
 const a=modal==='edit-army'?state.armies.find(x=>x.id===editId):null,region=a?.region||mapSelectedRegion;
 if(modal==='edit-army'&&!a)return '';
 const side=a?.side||((state.regionStatus?.[region]?.owner==='shadow'||['Isengard','Sauron','Southrons & Easterlings'].includes(startingNationByRegion[region]))?'shadow':'free-peoples');
 const nation=a?(a.nation||''):(startingNationByRegion[region]||''),allN=a?.nations?.length?a.nations:[nation].filter(Boolean);
 const pieces=unitDefs.filter(([k])=>k==='regular'||k==='elite'||side==='free-peoples'&&(['leadership','captainsOfWest'].includes(k)||k==='combatBonus')||side==='shadow'&&k==='nazgul'||k==='faction'&&state.expansions.includes('warriors')||Number(a?.units?.[k])>0);
 const availableNames=side==='shadow'?[...trackedShadowNames().filter(n=>characterRecord(n)?.status==='in-play'&&(!fixedShadowMinion(n)||characterRecord(n)?.location===region))]:[];
 const names=availableNames.filter(n=>{const c=characterRecord(n);return (a?.attachedCharacters||[]).includes(n)||c?.location===region&&c.status==='in-play';});
 const rest=availableNames.filter(n=>!names.includes(n)&&n!=='Nazgûl');
 const chars=list=>list.map(n=>{const assigned=state.armies.find(x=>x.id!==a?.id&&(x.attachedCharacters||[]).includes(n));return toggleHTML({dataKey:'army-character',dataValue:n,checked:(a?.attachedCharacters||[]).includes(n),disabled:false,icon:'character',label:n,detail:assigned?'Transfer from '+assigned.region:''});}).join('');
 const sideControl=a?'<input type="hidden" id="army-side" value="'+esc(side)+'">':'<label class="field">Side<select id="army-side"><option value="shadow" '+(side==='shadow'?'selected':'')+'>Shadow</option><option value="free-peoples" '+(side==='free-peoples'?'selected':'')+'>Free Peoples</option></select></label>';
 return '<div class="modal-bg" id="modal-bg"><section class="modal army-edit-modal"><div class="modal-head"><div><p class="eyebrow">'+(side==='shadow'?'SHADOW':'FREE PEOPLES')+'</p><h2>'+esc(region)+'</h2></div><button class="quiet" id="close">Close</button></div><div class="army-context"><span class="army-context-dot '+(side==='shadow'?'shadow':'fp')+'"></span><strong>'+(a?'Edit army':'Add army')+'</strong><span>'+esc(allN.join(' · ')||'Nation not assigned')+'</span></div><input type="hidden" id="army-region" value="'+esc(region)+'">'+sideControl+
 '<h3>Units &amp; leadership</h3><div class="army-edit-units">'+unitDefs.filter(([k])=>!['captainsOfWest','combatBonus'].includes(k)).map(([k,n])=>{const visible=pieces.some(x=>x[0]===k)||!a&&['leadership','nazgul','captainsOfWest','combatBonus'].includes(k);return '<div class="stepper-field army-unit" '+(!visible?'hidden':'')+'><span>'+esc(k==='leadership'?(side==='free-peoples'?'Total leadership':'Other leadership'):n)+'</span><div class="stepper"><button type="button" aria-label="Remove '+esc(n)+'" data-step-target="u-'+k+'" data-step="-1">−</button><input type="number" inputmode="numeric" min="0" value="'+(a?.units?.[k]||0)+'" id="u-'+k+'"><button type="button" aria-label="Add '+esc(n)+'" data-step-target="u-'+k+'" data-step="1">+</button></div></div>';}).join('')+'</div>'+(side==='free-peoples'||!a?'<details class="army-edit-details" '+(Number(a?.units?.captainsOfWest||0)||Number(a?.units?.combatBonus||0)?'open':'')+'><summary>Special combat contribution (optional)</summary><p class="muted">Captains of the West already add a combat die and a Queller value bonus. Extra combat strength is only for other effects; do not count Captains twice.</p><div class="army-edit-units">'+['captainsOfWest','combatBonus'].map(k=>{const n=unitDefs.find(x=>x[0]===k)[1];return '<div class="stepper-field army-unit"><span>'+esc(n)+'</span><div class="stepper"><button type="button" data-step-target="u-'+k+'" data-step="-1">−</button><input type="number" inputmode="numeric" min="0" value="'+Number(a?.units?.[k]||0)+'" id="u-'+k+'"><button type="button" data-step-target="u-'+k+'" data-step="1">+</button></div></div>';}).join('')+'</div></details>':'')+
 '<details class="army-edit-details"><summary>'+(side==='shadow'?'Nation &amp; minion assignments':'Nation')+'</summary><label class="field">Nation<select id="army-nation"><option value="">'+(allN.length>1?'Keep mixed nations':'Not assigned')+'</option>'+nations.map(n=>'<option value="'+esc(n)+'" '+(n===nation?'selected':'')+'>'+esc(n)+'</option>').join('')+'</select></label>'+(names.length?'<div class="checks">'+chars(names)+'</div>':'')+(rest.length?'<details><summary>Assign other deployed minions</summary><div class="checks">'+chars(rest)+'</div></details>':'')+'</details><div class="army-edit-footer"><button class="secondary" id="cancel-army-edit">Cancel</button><button class="primary" id="save-army">'+(a?'Save units':'Add army')+'</button></div></section></div>';
}
function modalHTML(){if(modal==='shadow-character-override')return shadowCharacterOverrideHTML();if(modal==='shadow-location-repair')return shadowLocationRepairModalHTML();if(modal==='shadow-movement-override')return shadowOverrideHTML();if(modal==='recommended-action')return recommendedActionModalHTML();if(modal==='exception-lore')return exceptionModalHTML();if(modal==='table-effect')return tableEffectModalHTML();if(modal==='card-action'||modal==='card-edit')return cardModalHTML();if(modal==='muster')return musterModalHTML();if(!modal)return '';let body='';if(modal==='fp')return fpModalHTML();if(modal==='army'||modal==='edit-army') {return armyEditHTML();}
if(modal==='move'||modal==='split') {const a=state.armies.find(x=>x.id===editId);body=modal==='move'?`<label class="field">Destination region<select id="destination">${mapRegions.map(r=>`<option ${r.name===a?.region?"selected":""}>${esc(r.name)}</option>`).join("")}</select></label><button class="primary full" id="do-move">Move army</button>`:`<p class="muted">Enter the units to move into a new army record. Counts cannot exceed the current army.</p><label class="field">Destination region<select id="destination">${mapRegions.map(r=>`<option>${esc(r.name)}</option>`).join("")}</select></label><div class="unit-grid">${unitDefs.map(([k,n])=>`<label>${n} (max ${a?.units[k]||0})<input type="number" min="0" max="${a?.units[k]||0}" value="0" id="u-${k}"></label>`).join('')}</div><button class="primary full" id="do-split">Split army</button>`}if(modal==='merge'){const a=state.armies.find(x=>x.id===editId),opts=state.armies.filter(x=>x.id!==editId&&x.side===a?.side&&x.region===a?.region);body=opts.length?`<label class="field">Merge into<select id="merge-target">${opts.map(x=>`<option value="${x.id}">${esc(x.region)} — ${unitDefs.map(([k,n])=>x.units[k]?x.units[k]+' '+n:null).filter(Boolean).join(', ')}</option>`).join('')}</select></label><button class="primary full" id="do-merge">Merge armies</button>`:`<div class="empty">No friendly army in the same region to merge with.</div>`}return `<div class="modal-bg" id="modal-bg"><section class="modal"><div class="modal-head"><div><p class="eyebrow">QUELLER BOT</p><h2>${({fp:'Record Free Peoples action',army:'Add army', 'edit-army':'Edit army',move:'Move army',split:'Split army',merge:'Merge armies'})[modal]}</h2></div><button class="quiet" id="close">Close</button></div>${body}</section></div>`}
function evaluateStrategy(reason='Phase 1'){
 if(!state.strategy) return;
 const vp=Math.max(0,Number(state.shadowVP)||0), corruption=Math.max(0,Number(state.corruptionPoints)||0);
 let next=state.strategy;
 if(state.strategy==='Corruption' && vp>corruption) next='Military';
 else if(state.strategy==='Military' && corruption>vp) next='Corruption';
 const message=next!==state.strategy
  ? `${reason}: ${next} Strategy now applies because ${next==='Military'?'Shadow victory points':'Fellowship corruption points'} (${next==='Military'?vp:corruption}) exceed ${next==='Military'?'Fellowship corruption points':'Shadow victory points'} (${next==='Military'?corruption:vp}).`
  : `${reason}: retain ${state.strategy} Strategy (Shadow VP ${vp}; corruption ${corruption}).`;
 if(next!==state.strategy){state.strategy=next;state.gameLog=state.gameLog||[];state.gameLog.unshift({turn:state.turn,message});}
 if(state.cardDecks)[...state.cards,...state.cardDecks.table].forEach(c=>c.preferred=CE().pref(c,state.strategy));state.lastStrategyCheck={turn:state.turn,message};
 save();
}
function recommendHunt(){
 evaluateStrategy('Phase 1');
 const c=state.huntContext||{}, progress=Math.max(0,Number(c.progress)||0);
 let n=1,reason='',roll=null;
 if(state.strategy==='Military'){
  if(c.onMordor){n=huntAllocationMaximum(c)??1;reason='Fellowship is on the Mordor Track: allocate the maximum permitted by the remaining Companions.'}
  else if(progress>5){n=2;reason='Fellowship Progress is greater than 5: assign 2 dice.'}
  else if(c.atStart&&progress===0){n=0;reason='Fellowship is at its starting location and Progress is 0: assign 0 dice.'}
  else {n=1;reason='No earlier Military Strategy condition applies: assign 1 die.'}
 } else {
  if(c.atStart&&progress===0){roll=rollD6();n=roll<=3?0:1;reason=`Fellowship is at its starting location and Progress is 0: automatic D6 roll ${roll}; ${roll<=3?'assign 0':'assign 1'} die.`;logRoll({purpose:'Corruption Strategy Hunt allocation',result:roll,message:reason});}
  else if(c.onMordor){n=huntAllocationMaximum(c)??1;reason='Fellowship is on the Mordor Track: allocate the maximum permitted by the remaining Companions.'}
  else if(c.mobileWinning||maxShadowDice()===7){n=1;reason=c.mobileWinning?'A mobile Shadow army is adjacent to a target and would win the game: assign 1 die.':'Shadow has only 7 dice: assign 1 die.'}
  else if(progress>4){n=2;reason='Fellowship Progress is greater than 4: assign 2 dice.'}
  else if(c.shortestViaStronghold){n=2;reason='The shortest Fellowship route passes via a Shadow Stronghold within 2 Progress, or has passed it: assign 2 dice.'}
  else {n=1;reason='No earlier Corruption Strategy condition applies: assign 1 die.'}
 }
 const max=huntAllocationMaximum(c);if(max==null){alert('Confirm the remaining Companion count first.');return;}const raw=n;n=Math.max(huntAllocationMinimum(c),Math.min(n,max));if(n!==raw)reason+=' Adjusted to '+n+' by the Companion limit or mandatory minimum.';state.hunt=n;state.huntRecommendation={dice:n,reason,roll,turn:state.turn};save();render();
}
function activateQueller(){if(state.quellerActivated)return;const eyes=state.dice.filter(x=>!x.used&&!x.discarded&&!x.specialNotChosen&&(String(x.symbol).startsWith('Eye')||x.kind==='eye'));const moved=eyes.length+(state.keeperEye?1:0);const ids=new Set(eyes.map(x=>x.id));state.dice=state.dice.filter(x=>!ids.has(x.id)||['ruler','faction','lesser-balrog','lesser-gothmog'].includes(x.kind));for(const d of state.dice.filter(x=>ids.has(x.id))){d.used=true;d.huntTransferred=true;}state.eyeActivation={moved,excess:0,keeper:state.keeperEye?1:0,turn:state.turn,at:new Date().toISOString()};state.quellerActivated=true;if(moved)logRoll({purpose:'Hunt Box — rolled Eyes',result:moved,message:moved+' Eyes added to the Hunt Box.'});}

function isCharacterMoveDie(d){return !!d&&QuellerEngine.countUnusedActionDice([d])>0&&!d.committedAction&&['Character','Character / Muster','Muster / Character','Character/Muster','Muster/Character','Character + Remove','Wild Faction'].includes(d.symbol);}
function isArmyMoveDie(d){
 if(!d||d.used||d.discarded||d.specialNotChosen)return false;
 if(Number(d.armyMovesUsed||0)>0)return true;
 return ['Army','Army / Muster','Muster / Army','Army/Muster','Muster/Army','Army + Remove','Wild Faction'].includes(String(d.symbol||''));
}
function armyMoveDie(){
 if(state.pendingRecommendedPhysical||state.activeBattle?.combatVersion===1)return null;
 const available=state.dice.filter(isArmyMoveDie);
 return available.find(d=>Number(d.armyMovesUsed||0)>0) || available[0] || null;
}
function armyMoveUsesRemaining(d){return d&&isArmyMoveDie(d)?Math.max(0,2-Number(d.armyMovesUsed||0)):0;}
function moveAttachedCharactersWithArmy(army,destination){
 for(const n of army?.attachedCharacters||[]){
  if(!fixedShadowMinion(n))relocateCharacter(n,{...army,region:destination});
 }
}
function applyRecommendedShadowMove(army,move,requestedDieId=null,flow='Army'){
 if(state.activeBattle?.combatVersion===1)return {ok:false,reason:'Finish battle card selection before spending another die. Edit the army record to reconcile the physical battle.'};
 if(state.pendingRecommendedPhysical||managedCardsBlocked()||XE()?.pendingAttempt(state))return {ok:false,reason:'Resolve the pending action before moving.'};
 if(!army||army.side!=='shadow'||!move||!['move','split-move'].includes(move.action))return {ok:false,reason:'No executable Shadow army move is selected.'};
 const character=flow==='Character'||flow==='Balrog';
 const die=requestedDieId?state.dice.find(d=>d.id===requestedDieId&&(flow==='Balrog'?isBalrogArmyDie(d,army):character?isCharacterMoveDie(d):isArmyMoveDie(d))):armyMoveDie();
 if(state.phase!=='shadow-actions'||!die||M().partial(state)&&!Number(die.armyMovesUsed||0))return {ok:false,reason:'No unused Army-capable die is available for this move.'};
 if(character&&(!(quellerArmyRecordProfile(army)?.mobileLeadership>0)||M().partial(state)))return {ok:false,reason:'Character movement requires a led army and an unused Character-capable die.'};
 const from=army.region,to=move.nextRegion;
 if(!to||!areAdjacentRegions(from,to))return {ok:false,reason:`${to||'The destination'} is not a legal adjacent map step from ${from}.`};
 const occupants=state.armies.filter(a=>a.id!==army.id&&a.region===to);
 const movingUnits=move.action==='split-move'?move.splitDecision?.movingUnits:army.units;
 const check=QuellerEngine.validateArmyArrival({army,occupants,movingUnits,fromSiege:state.regionStatus?.[from]?.siege,toSiege:state.regionStatus?.[to]?.siege,movedIds:die.movedArmyIds||[],priorMoves:die.armyMovesUsed});
 if(!check.ok)return check;
 if(move.action==='split-move'&&(move.splitDecision?.status!=='recommended'||!move.splitDecision?.movingUnits||Number(move.splitDecision.movingUnits.regular||0)>Number(army.units.regular||0)||Number(move.splitDecision.movingUnits.elite||0)>Number(army.units.elite||0)))return {ok:false,reason:'The recommended split changed.'};
 const originalId=army.id;
 const stationary=(army.attachedCharacters||[]).filter(fixedShadowMinion);
 for(const n of stationary){const c=characterRecord(n);c.location=from;delete c.attachedTo;}
 army.attachedCharacters=(army.attachedCharacters||[]).filter(n=>!stationary.includes(n));
 let movedArmy=army;
 if(move.action==='split-move'){
  const plan=move.splitDecision;
  if(plan?.status!=='recommended'||!plan.movingUnits)return {ok:false,reason:'The recommended split is no longer available.'};
  const moving={regular:Number(plan.movingUnits.regular)||0,elite:Number(plan.movingUnits.elite)||0};
  if(moving.regular>(Number(army.units?.regular)||0)||moving.elite>(Number(army.units?.elite)||0))return {ok:false,reason:'The army composition changed, so the recommended split must be recalculated.'};
  army.units.regular=(Number(army.units?.regular)||0)-moving.regular;
  army.units.elite=(Number(army.units?.elite)||0)-moving.elite;
  const movingUnits={...emptyUnits(),regular:moving.regular,elite:moving.elite,leadership:Number(army.units?.leadership)||0,nazgul:Number(army.units?.nazgul)||0,captainsOfWest:Number(army.units?.captainsOfWest)||0,combatBonus:Number(army.units?.combatBonus)||0,faction:Number(army.units?.faction)||0};
  army.units.leadership=0;army.units.nazgul=0;army.units.captainsOfWest=0;army.units.combatBonus=0;army.units.faction=0;
  const newId=crypto.randomUUID();
  movedArmy={id:newId,side:army.side,region:to,nation:army.nation||'',nations:Array.isArray(army.nations)?[...army.nations]:(army.nation?[army.nation]:[]),units:movingUnits,attachedCharacters:[...(army.attachedCharacters||[])]};
  army.attachedCharacters=stationary;
  state.armies.push(movedArmy);
  for(const n of movedArmy.attachedCharacters){relocateCharacter(n,movedArmy);}
  mapSelectedArmy=newId;
 }else{
  army.region=to;
  moveAttachedCharactersWithArmy(army,to);
  mapSelectedArmy=army.id;
 }
 const target=occupants[0];
 if(target){
  for(const [k] of unitDefs)target.units[k]=(Number(target.units[k])||0)+(Number(movedArmy.units[k])||0);
  target.nations=[...new Set([...armyNationList(target),...armyNationList(movedArmy)])];
  target.nation=target.nations.length===1?target.nations[0]:'';
  target.attachedCharacters=[...new Set([...(target.attachedCharacters||[]),...(movedArmy.attachedCharacters||[])])];
  for(const n of target.attachedCharacters){relocateCharacter(n,target);}
  delete target.valueData;
  state.armies=state.armies.filter(a=>a.id!==movedArmy.id);
  movedArmy=target;mapSelectedArmy=target.id;
 }
 die.movedArmyIds=[...new Set([...(die.movedArmyIds||[]),originalId,movedArmy.id])];
 mapMoveArmyId=null;
 mapSelectedRegion=to;mapSheetClosed=false;
 applyEntryPolitics('shadow',to);
 die.committedAction=character?'character-move':'army-move';
 if(!character)die.armyMovesUsed=Number(die.armyMovesUsed||0)+1;
 state.shadowActions=state.shadowActions||[];
 state.shadowActions.unshift({id:crypto.randomUUID(),turn:state.turn,type:move.manualOverride?'Manual army move':move.action==='split-move'?'Split + army move':'Army move',dieId:die.id,dieSymbol:die.symbol,armyId:movedArmy.id,from,to});
 if(character){die.used=true;save();routeAfterShadowAction();return {ok:true,complete:true,die};}
 if(die.armyMovesUsed>=2){die.used=true;save();routeAfterShadowAction();return {ok:true,complete:true,die};}
 state.phase='shadow-actions';tab='turn';save();render();return {ok:true,complete:false,die};
}
function applyEntryPolitics(side,region){
 const rs=state.regionStatus?.[region]||{},nation=rs.nation||startingNationByRegion[region],opposing=side==='shadow'?['Dwarves','Elves','North','Gondor','Rohan']:['Isengard','Sauron','Southrons & Easterlings'];
 if(nation&&opposing.includes(nation))CB()?.advanceNation(state,nation,0);
 const settlement=['town','city','stronghold'].includes(rs.settlementType)||rs.stronghold==='yes';
 if(settlement&&rs.owner&&rs.owner!==side&&rs.owner!=='neutral'&&!state.armies.some(a=>a.region===region&&a.side!==side&&fpArmyUnits(a)>0)&&(!rs.siege||rs.siege==='none')){
  const value=rs.stronghold==='yes'||rs.settlementType==='stronghold'?2:rs.settlementType==='city'?1:0;
  if((rs.initialOwner||rs.owner)==='free-peoples')state.shadowVP=Math.max(0,Number(state.shadowVP||0)+(side==='shadow'?value:rs.owner==='shadow'?-value:0));
  state.regionStatus[region]={...rs,owner:side,conquered:side!==(rs.initialOwner||rs.owner),siege:'none'};
  if(nation)CB()?.advanceNation(state,nation,1);
 }
}
function routeAfterShadowAction(){delete state.skippedChoices;XE()?.spendConversions(state);if(state.cardDecks)state.cards.forEach(c=>{c.playable=null;if(EP())EP().clear(c);});const shadowLeft=unusedShadowDiceCount();if(shadowLeft>0&&state.fpDice>0)state.phase='free-peoples';else if(shadowLeft>0)state.phase='shadow-actions';else if(state.fpDice>0)state.phase='free-peoples';else state.phase='end-turn';if(state.phase==='shadow-actions')activateQueller();tab='turn';save();render()}
function routeAfterFreePeopleAction(){state.characterFacts={};delete state.skippedChoices;if(state.cardDecks)state.cards.forEach(c=>{c.playable=null;if(EP())EP().clear(c);});activateQueller();const shadowLeft=unusedShadowDiceCount();if(shadowLeft>0||XE()?.corruptionAvailable(state)){state.phase='shadow-actions'}else if(state.fpDice>0)state.phase='free-peoples';else state.phase='end-turn';tab='turn';save();render()}
function bind(){bindShadowCharacters();bindRecommendedAction();bindShadowOverride();bindMuster();bindManagedCards();bindCombat();bindExceptions();document.querySelectorAll('[data-muster-die]').forEach(b=>b.onclick=()=>openMuster(b.dataset.musterDie));document.querySelectorAll('[data-muster-chief]').forEach(b=>b.onclick=()=>openMuster(b.dataset.musterChief,'chieftain'));document.querySelectorAll('[data-other-die]').forEach(b=>b.onclick=()=>{const d=state.dice.find(x=>x.id===b.dataset.otherDie);if(!d||d.used||state.phase!=='shadow-actions'||M().partial(state)||managedCardsBlocked())return;if(confirm('Confirm the other legal use was resolved on the physical board and state reconciled?')){d.used=true;routeAfterShadowAction();}});document.querySelectorAll('[data-exp]').forEach(x=>x.onchange=()=>{let id=x.dataset.exp;state.expansions=x.checked?[...state.expansions,id]:state.expansions.filter(e=>e!==id);save()});document.querySelectorAll('[data-extra]').forEach(x=>x.onchange=()=>{state.extraDice=state.extraDice||{};state.extraDice[x.dataset.extra]=x.checked;const name=Object.keys(shadowDieKey).find(n=>shadowDieKey[n]===x.dataset.extra);if(name)setCharacterTrigger(name,x.checked);if(state.hunt>maxShadowDice())state.hunt=maxShadowDice();if(state.dice.length>diceCapacity()){alert('Your recorded dice exceed the new Action Roll capacity. Remove excess dice or adjust the Hunt allocation.')}save();render()});const by=id=>document.getElementById(id);for(const [id,value] of [['fangorn-yes',true],['fangorn-no',false]])if(by(id))by(id).onclick=()=>{state.characterFacts={...(state.characterFacts||{}),fangorn:value};save();render()};document.querySelectorAll('[data-trigger-character]').forEach(x=>x.onchange=()=>{setCharacterTrigger(x.dataset.triggerCharacter,x.checked);save();render()});if(modal){document.onkeydown=e=>{if(e.key==='Escape'){modal=null;render()}}}else document.onkeydown=null;const startStrategyRoll=()=>{const r=rollD6(),strategy=r<=3?'Corruption':'Military';state.strategy=strategy;state.strategyRoll=r;if(state.cardDecks)CE().beginTurn(state);logRoll({purpose:'Starting strategy selection',result:r,message:`Roll ${r}: ${strategy} Strategy selected (1–3 Corruption; 4–6 Military).`});save();render();alert(`Queller strategy roll: ${r} — ${strategy} Strategy.`)};if(by('shadow-vp'))by('shadow-vp').onchange=()=>{state.shadowVP=Math.max(0,Number(by('shadow-vp').value)||0);save()};if(by('corruption-points'))by('corruption-points').onchange=()=>{state.corruptionPoints=Math.max(0,Number(by('corruption-points').value)||0);save()};if(by('start'))by('start').onclick=()=>{try{if(window.CardEngine)initManagedCards(by('card-mode')?.value||'virtual');}catch(e){return alert('Deck setup failed. '+e.message);}state.setup=true;state.phase='hunt-allocation';save();startStrategyRoll()};if(by('new'))by('new').onclick=()=>{if(confirm('Start a new game? This replaces the current game on this browser.')){state=fresh();fpResume=null;fpDraft=null;tab='turn';save();render()}};document.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>{tab=b.dataset.tab;render()});document.querySelectorAll('[data-focus-army-flow]').forEach(b=>b.onclick=()=>{const a=state.armies.find(x=>x.id===b.dataset.focusArmyFlow);if(a){mapSelectedRegion=a.region;mapSelectedArmy=a.id;mapSheetClosed=false;tab='board';render();}});document.querySelectorAll('[data-focus-region]').forEach(b=>b.onclick=()=>{const region=b.dataset.focusRegion;if(region){mapSelectedRegion=region;const armiesAtRegion=state.armies.filter(x=>String(x.region).toLowerCase()===String(region).toLowerCase());const shadowAtRegion=armiesAtRegion.filter(x=>x.side==='shadow');mapSelectedArmy=shadowAtRegion.length===1?shadowAtRegion[0].id:(armiesAtRegion.length===1?armiesAtRegion[0].id:null);mapSheetClosed=false;}tab='board';render()});document.querySelectorAll('[data-politics-position]').forEach(x=>x.onchange=()=>{const n=x.dataset.politicsPosition;state.politicalStatus[n]=state.politicalStatus[n]||{...politicalSetup[n]};state.politicalStatus[n].position=Number(x.value);save();render()});document.querySelectorAll('[data-politics-status]').forEach(x=>x.onchange=()=>{const n=x.dataset.politicsStatus;state.politicalStatus[n]=state.politicalStatus[n]||{...politicalSetup[n]};state.politicalStatus[n].status=x.value;save();render()});document.querySelectorAll('[data-character-location]').forEach(x=>x.onchange=()=>{state.characters=state.characters||{};state.characters[x.dataset.characterLocation]=state.characters[x.dataset.characterLocation]||{};state.characters[x.dataset.characterLocation].location=x.value;save()});document.querySelectorAll('[data-character-status]').forEach(x=>x.onchange=()=>{state.characters=state.characters||{};state.characters[x.dataset.characterStatus]=state.characters[x.dataset.characterStatus]||{};state.characters[x.dataset.characterStatus].status=x.value;save()});document.querySelectorAll('[data-kings-sovereign-status]').forEach(x=>x.onchange=()=>{const k=x.dataset.kingsSovereignStatus;if(x.value==='awakened'&&state.kings.sovereigns[k].status!=='awakened')state.kings.sovereigns[k].awakenedTurn=state.turn;state.kings.sovereigns[k].status=x.value;if(x.value!=='unawakened'){if(x.value!=='corrupted')state.kings.sovereigns[k].corruptionLevel=0;else state.kings.sovereigns[k].location=kingsSovereignDefs[k].location;state.kings.sovereigns[k].corruptionTiles=0;}if(state.kings.corruptionFocus===k&&x.value!=='unawakened')state.kings.corruptionFocus=null;if(state.kings.corruptionDecision?.target===k&&x.value!=='unawakened')state.kings.corruptionDecision.resolved=true;save();render()});document.querySelectorAll('[data-kings-sovereign-location]').forEach(x=>x.onchange=()=>{const v=state.kings.sovereigns[x.dataset.kingsSovereignLocation];if(v&&v.status!=='corrupted'){v.location=x.value;save();render();}});document.querySelectorAll('[data-kings-corruption-level]').forEach(x=>x.onchange=()=>{state.kings.sovereigns[x.dataset.kingsCorruptionLevel].corruptionLevel=Math.max(0,Math.floor(Number(x.value)||0));save();render()});document.querySelectorAll('[data-kings-corruption-tiles]').forEach(x=>x.onchange=()=>{state.kings.sovereigns[x.dataset.kingsCorruptionTiles].corruptionTiles=Math.max(0,Math.floor(Number(x.value)||0));save();render()});document.querySelectorAll('[data-kings-chief-status]').forEach(x=>x.onchange=()=>{const k=x.dataset.kingsChiefStatus,v=state.kings.darkChieftains[k];if(x.value==='in-play'&&v.status!=='in-play')v.enteredTurn=state.turn;v.status=x.value;if(x.value!=='in-play')v.location='';state.kings.rulerDice.shadowInPool=Object.values(state.kings.darkChieftains).some(c=>c.status==='in-play'&&Number(c.enteredTurn)<state.turn);save();render()});document.querySelectorAll('[data-kings-chief-army]').forEach(x=>x.onchange=()=>{const n=x.dataset.kingsChiefArmy,c=chiefRecord(n),a=state.armies.find(a=>a.id===x.value&&a.side==='shadow');for(const army of state.armies)army.attachedCharacters=(army.attachedCharacters||[]).filter(k=>k!==n);if(a){a.attachedCharacters=[...new Set([...(a.attachedCharacters||[]),n])];relocateCharacter(n,a);}else{delete c.attachedTo;c.location='';}save();render()});if(by('kings-corruption-roll'))by('kings-corruption-roll').onclick=()=>{rollKingsCorruptionDecision();render()};if(by('save-fellowship'))by('save-fellowship').onclick=()=>{state.fellowship={...state.fellowship,location:by('fellowship-location').value,progress:Math.max(0,Number(by('fellowship-progress').value)||0),revealed:by('fellowship-revealed').checked};state.huntContext=state.huntContext||{};state.huntContext.onMordor=state.fellowship.location==='Mordor Track';state.huntContext.progress=state.fellowship.progress;save();alert('Fellowship status saved.');};document.querySelectorAll('[data-fpdelta]').forEach(b=>b.onclick=()=>set({fpDice:Math.max(0,state.fpDice+Number(b.dataset.fpdelta))}));document.querySelectorAll('[data-phase]').forEach(b=>b.disabled=true);document.querySelectorAll('[data-step-target]').forEach(b=>b.onclick=()=>{const input=document.getElementById(b.dataset.stepTarget);if(!input)return;const delta=Number(b.dataset.step)||0;const max=input.max?Number(input.max):Infinity;input.value=Math.max(0,Math.min(max,(Number(input.value)||0)+delta));input.dispatchEvent(new Event('input',{bubbles:true}));});if(by('confirm-hunt'))by('confirm-hunt').onclick=()=>{if(!readHuntConditions())return;if(!Number.isInteger(Number(state.hunt))||state.hunt<huntAllocationMinimum()||state.hunt>huntAllocationMaximum())return alert('Allocation must be between '+huntAllocationMinimum()+' and '+huntAllocationMaximum()+' dice.');evaluateStrategy('Phase 1');state.phase='shadow-roll';tab='turn';save();render()};if(by('confirm-roll'))by('confirm-roll').onclick=()=>{if(state.phase!=='shadow-roll')return;const error=validateRecordedRoll();if(error)return alert(error);state.rolledExpansionKinds={turn:state.turn,kinds:expectedExpansionKinds()};const lesserChoice=applyLesserDieChoice();if(lesserChoice.error)return alert(lesserChoice.error);const rulerDiscard=applyKingsRulerDiscard();if(rulerDiscard.warning)return alert(rulerDiscard.warning);state.fpDice=Math.max(0,Math.min(20,Number(by('fp-roll-count').value)||0));state.fpStartingDice=state.fpDice;if(state.fpDice>0)state.phase='free-peoples';else{activateQueller();state.phase=unusedShadowDiceCount()>0?'shadow-actions':'end-turn';}tab='turn';save();render()};if(by('board-toggle'))by('board-toggle').onclick=()=>{tab=tab==='board'?'turn':'board';render()};if(by('close-map-sheet'))by('close-map-sheet').onclick=()=>{mapSheetClosed=true;render()};
 document.querySelectorAll('[data-region]').forEach(b=>b.onclick=()=>{const destination=b.dataset.region;if(mapMoveArmyId){const a=state.armies.find(x=>x.id===mapMoveArmyId);if(!a)return;if(!areAdjacentRegions(a.region,destination)){alert('That region is not directly connected to '+a.region+' on the supplied map.');return;}if(state.phase==='shadow-actions'&&a.side==='shadow'&&!state.pendingRecommendedPhysical&&!state.cardDecks?.pendingEffect&&!state.activeBattle){const result=applyRecommendedShadowMove(a,{action:'move',nextRegion:destination});if(!result.ok){alert(result.reason);return;}mapMoveArmyId=null;return;}a.region=destination;moveAttachedCharactersWithArmy(a,destination);mapSelectedRegion=destination;mapSelectedArmy=a.id;mapMoveArmyId=null;save();render();return;}mapSelectedRegion=destination;const armiesAtDestination=state.armies.filter(x=>String(x.region).toLowerCase()===String(destination).toLowerCase());const shadowAtDestination=armiesAtDestination.filter(x=>x.side==='shadow');mapSelectedArmy=shadowAtDestination.length===1?shadowAtDestination[0].id:(armiesAtDestination.length===1?armiesAtDestination[0].id:null);mapSheetClosed=false;render()});
 document.querySelectorAll('[data-map-army]').forEach(b=>b.onclick=e=>{e.stopPropagation();const a=state.armies.find(x=>x.id===b.dataset.mapArmy);if(a){mapSelectedRegion=a.region;mapSelectedArmy=a.id;mapSheetClosed=false;render()}});
 if(by('cancel-map-move'))by('cancel-map-move').onclick=()=>{mapMoveArmyId=null;render()};
 if(by('add-army'))by('add-army').onclick=()=>{modal='army';editId=null;render()};
 document.querySelectorAll('[data-edit-army]').forEach(b=>b.onclick=()=>{editId=b.dataset.editArmy;const a=state.armies.find(x=>x.id===editId);if(!a)return;mapSelectedRegion=a.region;mapSelectedArmy=a.id;modal='edit-army';render()});
 document.querySelectorAll('[data-move-army]').forEach(b=>b.onclick=()=>{const selected=state.armies.find(x=>x.id===b.dataset.moveArmy);if(selected?.side==='shadow'&&primaryActionAllowed()){if(!overrideDice(selected).length)return alert('No compatible movement die for this army.');openShadowOverride(selected.id);return;}mapMoveArmyId=b.dataset.moveArmy;const a=state.armies.find(x=>x.id===mapMoveArmyId);if(a){mapSelectedArmy=a.id;mapSelectedRegion=a.region;mapSheetClosed=false;}render()});
 document.querySelectorAll('[data-split-army]').forEach(b=>b.onclick=()=>{editId=b.dataset.splitArmy;modal='split';render()});
 document.querySelectorAll('[data-merge-army]').forEach(b=>b.onclick=()=>{editId=b.dataset.mergeArmy;modal='merge';render()});
 document.querySelectorAll('[data-remove-army]').forEach(b=>b.onclick=()=>{if(confirm('Remove this army record?')){state.armies=state.armies.filter(a=>a.id!==b.dataset.removeArmy);mapSelectedArmy=null;save();render()}});
 if(by('region-stronghold'))by('region-stronghold').onchange=()=>{state.regionStatus=state.regionStatus||{};state.regionStatus[mapSelectedRegion]=state.regionStatus[mapSelectedRegion]||{};const type=by('region-stronghold').value;state.regionStatus[mapSelectedRegion].settlementType=type;state.regionStatus[mapSelectedRegion].stronghold=type==='stronghold'?'yes':'no';save();render()};
 if(by('region-owner'))by('region-owner').onchange=()=>{state.regionStatus=state.regionStatus||{};state.regionStatus[mapSelectedRegion]=state.regionStatus[mapSelectedRegion]||{};state.regionStatus[mapSelectedRegion].owner=by('region-owner').value;const initial=state.regionStatus[mapSelectedRegion].initialOwner;if(initial)state.regionStatus[mapSelectedRegion].conquered=state.regionStatus[mapSelectedRegion].owner!==initial;save()};
 if(by('region-siege'))by('region-siege').onchange=()=>{state.regionStatus=state.regionStatus||{};state.regionStatus[mapSelectedRegion]=state.regionStatus[mapSelectedRegion]||{};state.regionStatus[mapSelectedRegion].siege=by('region-siege').value;save()};
 if(by('region-notes'))by('region-notes').onchange=()=>{state.regionStatus=state.regionStatus||{};state.regionStatus[mapSelectedRegion]=state.regionStatus[mapSelectedRegion]||{};state.regionStatus[mapSelectedRegion].notes=by('region-notes').value;save()};if(by('begin-battle'))by('begin-battle').onclick=()=>{state.activeBattle={armyId:'',target:'',fpCard:false,quellerCard:false,unitRemoval:false,battleResolved:false,boardUpdated:false,notes:''};save();render()};document.querySelectorAll('[data-battle-step]').forEach(x=>x.onchange=()=>{if(state.activeBattle){state.activeBattle[x.dataset.battleStep]=x.checked;save()}});if(by('battle-army'))by('battle-army').onchange=()=>{state.activeBattle.armyId=by('battle-army').value;save()};if(by('battle-target'))by('battle-target').onchange=()=>{state.activeBattle.target=by('battle-target').value;save()};if(by('battle-notes'))by('battle-notes').onchange=()=>{state.activeBattle.notes=by('battle-notes').value;save()};if(by('cancel-battle'))by('cancel-battle').onclick=()=>{if(confirm('Cancel this battle checklist?')){state.activeBattle=null;save();render()}};if(by('complete-battle'))by('complete-battle').onclick=()=>{const b=state.activeBattle;if(!b)return;const required=['fpCard','quellerCard','unitRemoval','battleResolved','boardUpdated'];if(!required.every(k=>b[k]))return alert('Complete all checklist steps before closing the battle.');const a=state.armies.find(x=>x.id===b.armyId);state.battles=state.battles||[];state.battles.push({army:a?.region||'Army not selected',armyId:b.armyId,target:b.target||'Target not specified',turn:state.turn,notes:b.notes||'',completedAt:new Date().toLocaleString()});state.activeBattle=null;save();render()};if(by('record-fp'))by('record-fp').onclick=()=>openFreePeoplesAction();if(by('save-fp-starting'))by('save-fp-starting').onclick=()=>{let n=Math.max(0,Math.min(20,Number(by('fp-starting').value)||0));set({fpStartingDice:n})};if(by('end-turn'))by('end-turn').onclick=()=>{if(XE()?.captainCandidates(state).length)return alert('Resolve Captain of Despair before ending the turn.');if(!confirm('End turn '+state.turn+' and begin turn '+(state.turn+1)+'? '))return;if(state.phase!=='end-turn')return;const lesserResult=selectedLesserResult(),lesserRemoved=recoverLordsDiceAtEndTurn()||[];state.turnHistory=state.turnHistory||[];state.turnHistory.push({turn:state.turn,fpActions:state.fpActions.length,fpDiceRemaining:state.fpDice,shadowRolled:state.dice.length,shadowUsed:state.dice.filter(d=>d.used).length,lesserResult,lesserRemoved,hunt:huntPoolTotal(),extraDice:{...state.extraDice},completedAt:new Date().toISOString()});state.turn+=1;if(state.expansions.includes('warriors')){state.warriors=migrateWarriorsState(state.warriors);if(Object.values(state.warriors.factions).some(f=>f.inPlay))state.warriors.shadowFactionDieInPool=true;}evaluateStrategy('Phase 1');state.flowVersion=2;state.fpDice=fpBaseDice();const movedLastTurn=!!state.fpActions.some(a=>a.fellowshipKind==='move'||a.fellowship?.kind==='move');state.fpActions=[];state.dice=[];resetLesserRollChoice();delete state.rolledExpansionKinds;state.hunt=0;state.huntSeparate=true;state.quellerActivated=false;state.eyeActivation=null;state.keeperEye=false;state.retainRulerEye=null;state.phase='hunt-allocation';modal=null;tab='turn';state.huntRecommendation=null;state.huntContext={...state.huntContext,onMordor:state.fellowship.location==='Mordor Track',progress:Number(state.fellowship.progress)||0,atStart:state.fellowship.location==='The Shire'&&!Number(state.fellowship.progress),mobileWinning:false,shortestViaStronghold:false,movedLastTurn};state.characterFacts={};if(state.cardDecks)CE().beginTurn(state);save();render()};if(by('close'))by('close').onclick=()=>{modal=null;render()};if(by('cancel-fp'))by('cancel-fp').onclick=()=>{modal=null;render()};if(by('modal-bg'))by('modal-bg').onclick=e=>{if(e.target.id==='modal-bg'){modal=null;render()}};bindFreePeoples();document.querySelectorAll('[data-delete-fp]').forEach(b=>b.onclick=()=>{const a=state.fpActions.find(a=>a.id===b.dataset.deleteFp);if(a&&(a.movements?.length||a.movement||a.nation)){alert('This action changed board or political state. Use the state repair controls instead; dice have not been refunded.');return;}if(a)state.fpDice+=Number(a.spent)||0;state.fpActions=state.fpActions.filter(a=>a.id!==b.dataset.deleteFp);save();render()});if(by('cancel-army-edit'))by('cancel-army-edit').onclick=()=>{modal=null;render();};if(by('save-army'))by('save-army').onclick=()=>{let units=readUnits(),attachedCharacters=[...document.querySelectorAll('[data-army-character]:checked')].map(x=>x.dataset.armyCharacter),nation=by('army-nation')?.value||'',original=modal==='edit-army'?state.armies.find(a=>a.id===editId):null,record={side:original?.side||by('army-side').value,region:original?.region||by('army-region').value,nation,nations:nation?[nation]:original?.nations?.length>1?[...original.nations]:[],units,attachedCharacters};if(!Object.values(units).every(Number.isInteger)){alert('Use whole-number unit counts.');return}if(!(units.regular+units.elite)&&!(record.side==='shadow'&&(units.nazgul||units.faction))){alert('Enter Army units, or standalone Shadow Nazgûl / faction figures.');return}if(record.side==='free-peoples'){record.attachedCharacters=[];attachedCharacters=[];units.nazgul=0;}else{units.combatBonus=0;units.captainsOfWest=0;}if(modal==='edit-army'){Object.assign(state.armies.find(a=>a.id===editId),record);delete state.armies.find(a=>a.id===editId).valueData}else{const id=crypto.randomUUID();state.armies.push({id,...record});editId=id}for(const n of attachedCharacters)for(const a of state.armies)if(a.id!==editId){a.attachedCharacters=(a.attachedCharacters||[]).filter(k=>k!==n);delete a.valueData;}for(const n of characterDefs){state.characters=state.characters||{};state.characters[n]=state.characters[n]||{location:'',status:'not-recorded'};if(attachedCharacters.includes(n)){state.characters[n].attachedTo=editId;state.characters[n].location=record.region;state.characters[n].status='in-play'}else if(state.characters[n].attachedTo===editId){delete state.characters[n].attachedTo;}}for(const n of [...Object.keys(kingsChieftainDefs),'Balrog','Gothmog']){const c=characterRecord(n);if(c?.status==='in-play'&&attachedCharacters.includes(n))relocateCharacter(n,{id:editId,region:record.region});else if(c?.attachedTo===editId)delete c.attachedTo;}mapSelectedRegion=record.region;mapSelectedArmy=editId;modal=null;save();render()};document.querySelectorAll('[data-move]').forEach(b=>b.onclick=()=>{editId=b.dataset.move;modal='move';render()});document.querySelectorAll('[data-split]').forEach(b=>b.onclick=()=>{editId=b.dataset.split;modal='split';render()});document.querySelectorAll('[data-merge]').forEach(b=>b.onclick=()=>{editId=b.dataset.merge;modal='merge';render()});document.querySelectorAll('[data-remove]').forEach(b=>b.onclick=()=>{if(confirm('Remove this army record?')){const removed=state.armies.find(a=>a.id===b.dataset.remove);for(const n of removed?.attachedCharacters||[]){if(state.characters[n])delete state.characters[n].attachedTo;}state.armies=state.armies.filter(a=>a.id!==b.dataset.remove);save();render()}});if(by('do-move'))by('do-move').onclick=()=>{let dest=by('destination').value.trim();if(!dest)return alert('Enter a destination.');const army=state.armies.find(a=>a.id===editId);army.region=dest;for(const n of army.attachedCharacters||[])relocateCharacter(n,army);modal=null;save();render()};if(by('do-split'))by('do-split').onclick=()=>{let a=state.armies.find(x=>x.id===editId),m=readUnits(),dest=by('destination').value.trim();if(!dest||!Object.values(m).some(Boolean))return alert('Enter a destination and units to move.');for(let [k] of unitDefs)if(m[k]>a.units[k])return alert('Moved count exceeds current count.');for(let [k] of unitDefs)a.units[k]-=m[k];state.armies.push({id:crypto.randomUUID(),side:a.side,region:dest,nation:a.nation||'',nations:Array.isArray(a.nations)?[...a.nations]:((a.nation)?[a.nation]:[]),units:m,attachedCharacters:[]});delete a.valueData;modal=null;save();render()};if(by('do-merge'))by('do-merge').onclick=()=>{let target=state.armies.find(a=>a.id===by('merge-target').value),source=state.armies.find(a=>a.id===editId);for(let [k] of unitDefs)target.units[k]+=source.units[k];target.nations=[...new Set([...(Array.isArray(target.nations)?target.nations:target.nation?[target.nation]:[]),...(Array.isArray(source.nations)?source.nations:source.nation?[source.nation]:[])])];target.nation=target.nations.length===1?target.nations[0]:'';target.attachedCharacters=[...new Set([...(target.attachedCharacters||[]),...(source.attachedCharacters||[])])];for(const n of source.attachedCharacters||[])relocateCharacter(n,target);state.armies=state.armies.filter(a=>a.id!==source.id);modal=null;save();render()};if(by('hunt-companions'))by('hunt-companions').onchange=()=>{if(readHuntConditions()){state.huntRecommendation=null;state.hunt=Math.max(huntAllocationMinimum(),Math.min(state.hunt,huntAllocationMaximum()));save();render()}};if(by('hunt-moved-last'))by('hunt-moved-last').onchange=()=>{if(readHuntConditions()){state.huntRecommendation=null;state.hunt=Math.max(huntAllocationMinimum(),Math.min(state.hunt,huntAllocationMaximum()));save();render()}};if(by('recommend-hunt'))by('recommend-hunt').onclick=()=>{if(readHuntConditions())recommendHunt()};if(by('hunt'))by('hunt').oninput=()=>{const raw=by('hunt').value,n=Number(raw);if(raw===''||!Number.isFinite(n)||n<huntAllocationMinimum()||n>(huntAllocationMaximum()??standardShadowDice())||state.dice.length>Math.max(0,maxShadowDice()-n)){by('hunt-save-status').textContent='Enter a valid allocation that leaves enough dice for your recorded Action Roll.';return;}state.hunt=Math.floor(n);save();by('hunt-capacity').textContent=diceCapacity();by('hunt-save-status').textContent='Allocation saved automatically.'};if(by('add-die'))by('add-die').onclick=()=>{if(recordedStandardDice()>=standardDiceCapacity())return alert('All Standard Shadow dice available after Hunt allocation are already recorded.');state.dice.push({id:crypto.randomUUID(),kind:'standard',kindLabel:'Standard Shadow action die',symbol:by('die-symbol').value,used:false});save();render()};if(by('warriors-black-sails'))by('warriors-black-sails').onchange=()=>{state.warriors.blackSailsOnTable=by('warriors-black-sails').checked;save();render()};if(by('warriors-corsairs-siege'))by('warriors-corsairs-siege').onchange=()=>{state.warriors.corsairsCanMoveToSiege=by('warriors-corsairs-siege').checked;save();render()};if(by('warriors-fsp-sea'))by('warriors-fsp-sea').onchange=()=>{state.warriors.fellowshipOutToSea=by('warriors-fsp-sea').checked;save();render()};document.querySelectorAll('[data-warriors-faction-status]').forEach(x=>x.onchange=()=>{const f=state.warriors.factions[x.dataset.warriorsFactionStatus];f.inPlay=x.value==='in-play';if(f.inPlay&&f.enteredTurn==null)f.enteredTurn=state.turn;if(!f.inPlay)f.enteredTurn=null;save();render()});document.querySelectorAll('[data-warriors-faction-eligible]').forEach(x=>x.onchange=()=>{state.warriors.factions[x.dataset.warriorsFactionEligible].eligible=x.checked;save();render()});document.querySelectorAll('[data-warriors-cards-in-play]').forEach(x=>x.onchange=()=>{state.warriors.factions[x.dataset.warriorsCardsInPlay].cardsInPlay=Math.max(0,Number(x.value)||0);save()});document.querySelectorAll('[data-warriors-preferred-in-play]').forEach(x=>x.onchange=()=>{state.warriors.factions[x.dataset.warriorsPreferredInPlay].preferredCardsInPlay=Math.max(0,Number(x.value)||0);save()});if(by('lords-play-balrog'))by('lords-play-balrog').onclick=()=>playLordsCharacter('balrog');if(by('lords-play-gothmog'))by('lords-play-gothmog').onclick=()=>playLordsCharacter('gothmog');if(by('lords-follow-muster'))by('lords-follow-muster').onclick=()=>{const r=lordsMusterRecommendation();if(r.status!=='recommended')return;playLordsCharacter(r.name);};for(const key of ['balrog','gothmog']){const el=by('lords-'+key+'-die-removed');if(el)el.onchange=()=>{if(by('lords-'+key+'-die-removed')!==el)return;if(!correctLesserPool(key,el.checked))render();};}if(by('lords-balrog-status'))by('lords-balrog-status').onchange=()=>{const v=by('lords-balrog-status').value,stateObj=state.lords.balrog;stateObj.status=v;if(v==='in-play'&&stateObj.enteredTurn==null)stateObj.enteredTurn=state.turn;if(v!=='in-play'){stateObj.active=false;if(v==='not-in-play')stateObj.enteredTurn=null;if(['hunt-allocation','shadow-roll'].includes(state.phase)){state.dice=state.dice.filter(d=>d.kind!=='lesser-balrog');resetLesserRollChoice();}}save();render()};if(by('lords-gothmog-status'))by('lords-gothmog-status').onchange=()=>{const v=by('lords-gothmog-status').value,stateObj=state.lords.gothmog;stateObj.status=v;if(v==='in-play'&&stateObj.enteredTurn==null)stateObj.enteredTurn=state.turn;if(v!=='in-play'){if(v==='not-in-play')stateObj.enteredTurn=null;if(['hunt-allocation','shadow-roll'].includes(state.phase)){state.dice=state.dice.filter(d=>d.kind!=='lesser-gothmog');resetLesserRollChoice();}}save();render()};if(by('lords-balrog-active'))by('lords-balrog-active').onchange=()=>{state.lords.balrog.active=by('lords-balrog-active').value==='active';save();render()};document.querySelectorAll('[data-lesser-choice]').forEach(x=>x.onchange=()=>{state.lords.chosenLesserDieId=x.dataset.lesserChoice;save();render()});document.querySelectorAll('[data-add-expansion-die]').forEach(b=>b.onclick=()=>{const kind=b.dataset.addExpansionDie;if(state.phase!=='shadow-roll'||!expectedExpansionKinds().includes(kind)||state.dice.some(d=>d.kind===kind))return;const faces=expansionDieFaces(kind);const labels={ruler:'Kings · Shadow Ruler die',faction:'Warriors · Shadow Faction die','lesser-balrog':'Lords · Balrog Lesser Minion die','lesser-gothmog':'Lords · Gothmog Lesser Minion die'};state.dice.push({id:crypto.randomUUID(),kind,kindLabel:labels[kind]||kind,symbol:faces[0],used:false});if(isLesserDie({kind}))resetLesserRollChoice();save();render()});for(const d of state.dice.filter(x=>x.kind!=='standard')){const el=by('expansion-face-'+d.id);if(el)el.onchange=()=>{if(by('expansion-face-'+d.id)!==el||state.phase!=='shadow-roll'||!state.dice.includes(d)||d.used||d.discarded||!expansionDieFaces(d.kind).includes(el.value))return;d.symbol=el.value;if(isLesserDie(d))resetLesserRollChoice();save();render();};}document.querySelectorAll('[data-cycle-die]').forEach(b=>{const cycle=()=>{let d=state.dice.find(x=>x.id===b.dataset.cycleDie);if(state.phase!=='shadow-roll'||!d||d.used||d.discarded)return;let faces=[...new Set(expansionDieFaces(d.kind))];let i=faces.indexOf(d.symbol);d.symbol=faces[(i+1)%faces.length];if(isLesserDie(d))resetLesserRollChoice();save();render()};b.onclick=cycle;b.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();cycle()}}});if(by('clear-dice'))by('clear-dice').onclick=()=>{if(confirm('Clear all dice recorded for this roll?')){state.dice=[];resetLesserRollChoice();save();render()}};document.querySelectorAll('[data-execute-shadow-move]').forEach(b=>b.onclick=()=>{const a=state.armies.find(x=>x.id===b.dataset.executeShadowMove);if(!a)return;const t=quellerTargetSelection(a);const m=t?.target?movementEvaluation(a,t):null;const result=applyRecommendedShadowMove(a,m);if(!result.ok)alert(result.reason);});document.querySelectorAll('[data-used]').forEach(b=>b.onclick=()=>{let d=state.dice.find(x=>x.id===b.dataset.used);if(!d||d.used||d.discarded||state.phase!=='shadow-actions'||managedCardsBlocked())return;if(M().partial(state)&&!Number(d.armyMovesUsed||0))return alert('Finish the current Army action first.');if(state.cardDecks&&(d.symbol==='Event'||d.symbol==='Card Draw')){recommendedCardMode=null;cardDieId=d.id;modal='card-action';render();return;}if(M().validDie(d,state)){openMuster(d.id);return;}if(d.kind==='faction'){const fr=stage5FactionFlow();if(state.cardDecks&&fr?.status==='recommended'&&['draw-faction-card','play-faction-card'].includes(fr.action)){recommendedCardMode=null;cardDieId=d.id;modal='card-action';render();return;}if(state.cardDecks&&!confirm('Confirm the recommended faction action was resolved physically?'))return;if(fr?.status==='recommended'&&fr.action==='bring-faction-into-play'&&fr.faction){const f=state.warriors.factions[fr.faction];f.inPlay=true;f.enteredTurn=state.turn;}else if(fr?.status==='recommended'&&fr.action==='play-faction-card'&&fr.cardId){state.cards=(state.cards||[]).filter(c=>c.id!==fr.cardId);}else if(fr?.status==='recommended'&&fr.action==='discard-faction-card'&&fr.cardId){state.cards=(state.cards||[]).filter(c=>c.id!==fr.cardId);}d.used=true;routeAfterShadowAction();return;}if(Number(d.armyMovesUsed||0)>0){d.used=true;routeAfterShadowAction();return;}if(d.kind==='lesser-balrog'&&d.symbol==='Use Balrog'&&state.lords?.balrog?.status==='in-play'&&!state.lords.balrog.active){state.lords.balrog.active=true;logRoll({purpose:'Lords - activate Balrog',result:'Use Balrog',message:'Balrog activated; it is now Level 2 and may leave Moria as a non-flying Minion.'});}d.used=true;routeAfterShadowAction()});document.querySelectorAll('[data-delete-die]').forEach(b=>b.onclick=()=>{if(state.phase!=='shadow-roll')return;state.dice=state.dice.filter(x=>x.id!==b.dataset.deleteDie);resetLesserRollChoice();save();render()});if(by('add-card'))by('add-card').onclick=()=>{const name=by('card-name').value.trim();if(!name)return alert('Enter a card name.');const type=by('card-type').value;state.cards=state.cards||[];state.cards.push({id:crypto.randomUUID(),name,type,initiative:Number(by('card-initiative').value)||0,preferred:by('card-preferred').checked,playable:by('card-playable').checked,fellowshipRevealed:by('card-fellowship').checked,addsHuntTile:by('card-hunt').checked,faction:by('card-faction')?.value||'',factionEffect:by('card-faction-effect')?.value||'other'});save();render()};document.querySelectorAll('[data-remove-card]').forEach(b=>b.onclick=()=>{state.cards=(state.cards||[]).filter(c=>c.id!==b.dataset.removeCard);save();render()});if(by('card-hand-limit'))by('card-hand-limit').onchange=()=>{state.cardHandLimit=Math.max(1,Math.min(10,Number(by('card-hand-limit').value)||6));save();render()};
if(by('export'))by('export').onclick=()=>{let blob=new Blob([JSON.stringify(state,null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='queller-bot-save.json';a.click();URL.revokeObjectURL(url)};if(by('import'))by('import').onclick=()=>by('file').click();if(by('file'))by('file').onchange=async e=>{try{let obj=JSON.parse(await e.target.files[0].text());if(obj.version!==1||obj.cardDecks&&(!CE().verify(obj)||JSON.stringify(obj.cardDecks.expansions)!==JSON.stringify(obj.expansions)))throw Error();if(!obj.huntSeparate){if(obj.quellerActivated&&obj.eyeActivation?.moved)obj.hunt=Math.max(0,(Number(obj.hunt)||0)-Number(obj.eyeActivation.moved));obj.huntSeparate=true;}obj.eyeActivation=obj.eyeActivation||null;window.CardEngine?.migrate(obj);migrateCharacterTracking(obj);state=obj;save();render()}catch(err){alert('That file is not a valid Queller Bot save.')}}}
function readUnits(){let u=emptyUnits();for(let [k] of unitDefs)u[k]=Math.max(0,Number(document.getElementById('u-'+k)?.value)||0);return u}
render();
})();
