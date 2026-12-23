/* Shadow Muster transactions. Validation is pure; commit returns a new game state. */
(function(root){'use strict';
const nations=['Isengard','Sauron','Southrons & Easterlings'];
const settlements={
 'Orthanc':['Isengard','stronghold'],'North Dunland':['Isengard','town'],'South Dunland':['Isengard','town'],
 'Angmar':['Sauron','city'],'Mount Gundabad':['Sauron','stronghold'],'Moria':['Sauron','stronghold'],'Dol Guldur':['Sauron','stronghold'],'Morannon':['Sauron','stronghold'],'Barad-dûr':['Sauron','stronghold'],'Minas Morgul':['Sauron','stronghold'],'Nurn':['Sauron','town'],
 'Umbar':['Southrons & Easterlings','stronghold'],'Far Harad':['Southrons & Easterlings','city'],'Near Harad':['Southrons & Easterlings','town'],'North Rhûn':['Southrons & Easterlings','town'],'South Rhûn':['Southrons & Easterlings','town']
};
const caps={'Isengard':{regular:12,elite:6},'Sauron':{regular:36,elite:6,nazgul:8},'Southrons & Easterlings':{regular:24,elite:6}};
const types=['elite','regular','nazgul'];
const n=v=>Number(v)||0;
const units=()=>({regular:0,elite:0,leadership:0,nazgul:0,captainsOfWest:0,faction:0});
const names=a=>[...new Set((a.nations?.length?a.nations:[a.nation]).filter(Boolean))];
const atWar=(s,N)=>Number(s.politicalStatus?.[N]?.position)===3;
const partial=s=>(s.dice||[]).some(d=>!d.used&&!d.discarded&&n(d.armyMovesUsed)>0);
function validDie(d,s,mode='normal'){
 if(!d||d.used||d.discarded||d.specialNotChosen||n(d.armyMovesUsed)>0||d.committedAction||partial(s)||s.phase!=='shadow-actions')return false;
 if(d.kind==='ruler'&&mode==='chieftain')return s.expansions?.includes('kings')&&!String(d.symbol).startsWith('Eye');
 if(d.kind==='faction'&&d.symbol==='Wild Faction')return mode!=='chieftain'&&s.expansions?.includes('warriors')&&!(s.dice||[]).some(x=>x.kind!=='faction'&&validDie(x,s,mode));
 if(!['standard','ruler','lesser-balrog','lesser-gothmog'].includes(d.kind))return false;
 if(d.kind==='ruler'&&!s.expansions?.includes('kings'))return false;
 if(d.kind.startsWith('lesser-')&&(!s.expansions?.includes('lords')||((s.dice||[]).filter(x=>String(x.kind).startsWith('lesser-')&&!x.used&&!x.discarded).length>1&&s.lords?.chosenLesserDieId!==d.id)))return false;
 if(mode==='chieftain'&&(d.conversion?.type==='wild'||d.kind!=='standard'&&d.kind!=='ruler'))return false;
 return ['Muster','Army / Muster','Muster / Army','Character / Muster','Muster / Character'].includes(d.symbol);
}
function availableDice(s,mode='normal'){
 const rank=d=>d.kind==='faction'?4:d.symbol==='Muster'?0:d.kind==='ruler'&&mode==='chieftain'?2:1;
 return (s.dice||[]).filter(d=>validDie(d,s,mode)).sort((a,b)=>rank(a)-rank(b));
}
function reserve(s,nation,type){
 const cap=caps[nation]?.[type];if(cap==null)return {min:0,max:0,exact:true};
 let known=0,uncertain=0;
 for(const a of s.armies||[]){
  if(a.side!=='shadow')continue;
  const count=n(a.units?.[type]);if(!count)continue;
  const ns=names(a);
  if(type==='nazgul'||(ns.length===1&&ns[0]===nation))known+=count;
  else if(!ns.length||ns.includes(nation))uncertain+=count;
 }
 const max=Math.max(0,cap-known),min=Math.max(0,cap-known-uncertain);
 return {min,max,exact:min===max,cap};
}
const fail=reason=>({ok:false,reason});
function freeRegion(s,region){
 const rs=s.regionStatus?.[region]||{},occ=(s.armies||[]).filter(a=>a.region===region);
 if(rs.conquered||rs.owner==='free-peoples')return fail(region+' is enemy-controlled.');
 if(rs.siege&&rs.siege!=='none')return fail(region+' is under siege.');
 if(occ.some(a=>a.side!=='shadow'))return fail(region+' contains enemy forces.');
 if(occ.length>1)return fail('Reconcile multiple army records in '+region+' first.');
 return {ok:true,army:occ[0]};
}
function placement(s,region,type,{bonus=false}={}){
 const def=settlements[region];if(!def||!types.includes(type))return fail('Choose a valid Shadow settlement and figure.');
 const [nation,kind]=def,rs=s.regionStatus?.[region]||{};
 if(rs.settlementType&&!['unknown','town','city','stronghold'].includes(rs.settlementType))return fail(region+' is not recorded as a settlement.');
 if(!bonus&&!atWar(s,nation))return fail(nation+' is not At War.');
 if(type==='nazgul'&&(nation!=='Sauron'||kind!=='stronghold'))return fail('Nazgûl enter only in Sauron strongholds.');
 const fr=freeRegion(s,region);if(!fr.ok)return fr;
 if(type!=='nazgul'&&n(fr.army?.units?.regular)+n(fr.army?.units?.elite)>=10)return fail(region+' is at the 10-unit stacking limit.');
 const r=reserve(s,nation,type);if(r.max<1)return fail('No '+nation+' '+type+' figures remain in reserve.');
 return {ok:true,nation,region,type,reserve:r,army:fr.army};
}
function legalPlacements(s,type,opts){return Object.keys(settlements).map(r=>placement(s,r,type,opts)).filter(p=>p.ok);}
function addFigure(s,p,newId){
 let a=s.armies.find(x=>x.side==='shadow'&&x.region===p.region);
 if(!a){a={id:newId(),side:'shadow',region:p.region,nation:p.nation,nations:[p.nation],units:units(),attachedCharacters:[]};s.armies.push(a);}
 a.units={...units(),...a.units};a.units[p.type]=n(a.units[p.type])+1;
 // Nazgûl are not Army units and must not change the army's national affiliation.
 if(p.type!=='nazgul'){a.nations=[...new Set([...names(a),p.nation])];a.nation=a.nations.length===1?a.nations[0]:'';}
 delete a.valueData;
 return a;
}
function baseMinions(s){
 const result=[],characters=s.characters||{},e=s.extraDice||{};
 const minionRegion=r=>{const rs=s.regionStatus?.[r];return !(rs?.owner==='free-peoples'||rs?.conquered)&&!(s.armies||[]).some(a=>a.region===r&&a.side==='free-peoples'&&rs?.owner!=='shadow');};
 const available=(name,key)=>!e[key]&&!['in-play','removed','eliminated','captured'].includes(characters[name]?.status);
 if(available('Saruman','saruman')&&atWar(s,'Isengard')&&minionRegion('Orthanc'))result.push({name:'Saruman',key:'saruman',regions:['Orthanc']});
 const chief=s.expansions?.includes('lords')&&characters['Witch-king']?.variant==='chief';
 if(chief&&available('Witch-king','witchKing')){const r=s.fellowship?.location,rs=s.regionStatus?.[r];if(r&&!['Mordor Track','Other / off-board'].includes(r)&&!s.warriors?.fellowshipOutToSea&&!(rs?.stronghold==='yes'&&rs.owner==='free-peoples'&&!rs.conquered))result.push({name:'Witch-king',key:'witchKing',regions:[r]});}
 if(!chief&&available('Witch-king','witchKing')&&atWar(s,'Sauron')&&['Dwarves','Elves','North','Rohan','Gondor'].some(N=>atWar(s,N))){
  const regions=s.armies.filter(a=>a.side==='shadow'&&names(a).includes('Sauron')&&n(a.units?.regular)+n(a.units?.elite)>0&&minionRegion(a.region)).map(a=>a.region);
  if(regions.length)result.push({name:'Witch-king',key:'witchKing',regions:[...new Set(regions)]});
 }
 const sorcery=s.expansions?.includes('lords')&&characters['Mouth of Sauron']?.variant==='sorcery',captured=Object.values(s.regionStatus||{}).some(r=>r.initialOwner==='shadow'&&r.owner==='free-peoples'&&(r.settlementType==='stronghold'||r.settlementType==='city'));
 if(available('Mouth of Sauron','mouth')&&(s.fellowship?.location==='Mordor Track'||(sorcery?captured:['Dwarves','Elves','North','Rohan','Gondor'].every(N=>atWar(s,N))))){
  const regions=Object.keys(settlements).filter(r=>settlements[r][0]==='Sauron'&&settlements[r][1]==='stronghold'&&minionRegion(r));
  if(regions.length)result.push({name:'Mouth of Sauron',key:'mouth',regions});
 }
 return result;
}
function lordsEligible(s,name){
 if(!s.expansions?.includes('lords')||s.lords?.[name]?.status!=='not-in-play')return false;
 if(name==='balrog')return true;
 if(name==='gothmog')return atWar(s,'Sauron')&&!s.regionStatus?.['Minas Morgul']?.conquered&&s.regionStatus?.['Minas Morgul']?.owner!=='free-peoples'&&(!(s.characters?.['Witch-king']?.status==='in-play'||(!s.characters?.['Witch-king']?.status||s.characters['Witch-king'].status==='not-recorded')&&s.extraDice?.witchKing)||s.characters?.['Witch-king']?.variant==='chief');
 return false;
}
function voiceOptions(s){
 if(!s.extraDice?.saruman||!freeRegion(s,'Orthanc').ok||!atWar(s,'Isengard'))return [];
 const rs=reserve(s,'Isengard','regular'),es=reserve(s,'Isengard','elite'),a=freeRegion(s,'Orthanc').army;
 const result=[];
 const ps=['Orthanc','North Dunland','South Dunland'].map(r=>placement(s,r,'regular'));
 if(rs.max>=3&&ps.every(p=>p.ok))result.push('voice-recruit');
 if(es.max>=2&&n(a?.units?.regular)>=2&&names(a).includes('Isengard'))result.push('voice-upgrade');
 return result;
}
function execute(s,plan,newId){
 if(!plan||typeof newId!=='function')return fail('No Muster plan selected.');
 const die=s.dice?.find(d=>d.id===plan.dieId);
 if(!validDie(die,s,plan.mode))return fail('This die is no longer available for Muster. Finish any open Army action first.');
 if(!plan.confirmed)return fail('Confirm the physical board and available figures before applying the action.');
 const next=JSON.parse(JSON.stringify(s));let summary='',region='',armyId=null;
 const add=p=>{const a=addFigure(next,p,newId);region=p.region;armyId=a.id;};
 if(plan.mode==='recruit'){
  const ps=plan.placements||[];
  if(ps.length<1||ps.length>2||new Set(ps.map(p=>p.region)).size!==ps.length||(ps.length>1&&ps.some(p=>p.type==='elite')))return fail('Recruit one Elite, or up to two Regular/Nazgûl in different settlements.');
  for(const p of ps){const v=placement(next,p.region,p.type);if(!v.ok)return v;add(v);}
  summary=ps.map(p=>p.type+' → '+p.region).join('; ');
 }else if(plan.mode==='politics'){
  if(!nations.includes(plan.nation)||!next.politicalStatus?.[plan.nation]||atWar(next,plan.nation))return fail('Select a Shadow nation below At War.');
  const p=next.politicalStatus[plan.nation];if(!Number.isInteger(Number(p.position))||n(p.position)<0||n(p.position)>2)return fail('Political position is invalid.');
  p.position=n(p.position)+1;p.status='active';summary=plan.nation+' advances one political step'+(p.position===3?' (At War)':'');
 }else if(plan.mode==='voice-recruit'||plan.mode==='voice-upgrade'){
  if(!voiceOptions(s).includes(plan.mode))return fail('Voice of Saruman prerequisites or reserves are not available.');
  if(plan.mode==='voice-recruit'){for(const r of ['Orthanc','North Dunland','South Dunland']){const p=placement(next,r,'regular');if(!p.ok)return p;add(p);}summary='Voice of Saruman: three Isengard Regulars';}
  else{const a=next.armies.find(a=>a.side==='shadow'&&a.region==='Orthanc');a.units.regular-=2;a.units.elite=n(a.units.elite)+2;delete a.valueData;region=a.region;armyId=a.id;summary='Voice of Saruman: upgrade two Isengard Regulars in Orthanc';}
 }else if(plan.mode==='balrog'||plan.mode==='gothmog'){
  if(!lordsEligible(s,plan.mode))return fail('The Lesser Minion is no longer eligible.');
  region=plan.mode==='balrog'?'Moria':'Minas Morgul';
  next.lords[plan.mode]={...next.lords[plan.mode],status:'in-play',enteredTurn:next.turn,dieRemoved:false,location:region,...(plan.mode==='balrog'?{active:false}:{})};
  if(plan.mode==='balrog'){
   for(const N of ['Elves','Dwarves']){const p=next.politicalStatus[N];if(p)p.position=Math.min(p.status==='active'?3:2,n(p.position)+1);}
   if(plan.bonus){if(!['regular','elite'].includes(plan.bonus))return fail('Select a Regular or Elite for Moria.');const p=placement(next,'Moria',plan.bonus,{bonus:true});if(!p.ok)return p;add(p);}
  }
  const group=next.armies.filter(a=>a.side==='shadow'&&a.region===region&&n(a.units?.regular)+n(a.units?.elite)>0);if(group.length===1){const a=group[0],name=plan.mode==='balrog'?'Balrog':'Gothmog';a.attachedCharacters=[...new Set([...(a.attachedCharacters||[]),name])];next.lords[plan.mode].attachedTo=a.id;delete a.valueData;armyId=a.id;}
  summary=plan.mode==='balrog'?'Balrog enters Moria (inactive); Elves and Dwarves advance'+(plan.bonus?'; '+plan.bonus+' recruited in Moria':''):'Gothmog enters Minas Morgul';
 }else if(plan.mode==='minion'){
  const m=baseMinions(s).find(m=>m.name===plan.name&&m.regions.includes(plan.region));if(!m)return fail('Minion entry prerequisites no longer met.');
  if(!plan.minionTimingConfirmed)return fail('Check the Will of the West timing condition and character version first.');
  region=plan.region;next.extraDice[m.key]=true;next.characters[m.name]={...next.characters[m.name],status:'in-play',location:region,enteredTurn:next.turn};
  const a=next.armies.find(x=>x.side==='shadow'&&x.region===region);
  if(a){a.attachedCharacters=[...new Set([...(a.attachedCharacters||[]),m.name])];next.characters[m.name].attachedTo=a.id;delete a.valueData;armyId=a.id;}
  if(m.key==='witchKing'&&next.characters[m.name].variant!=='chief')for(const N of ['Dwarves','Elves','North','Rohan','Gondor'])if(next.politicalStatus[N]&&!(N==='Rohan'&&next.cardDecks?.table.some(c=>c.id==='base:character:22')))next.politicalStatus[N].status='active';
  summary=m.name+' enters '+region;
 }else if(plan.mode==='chieftain'){
  if(!s.expansions?.includes('kings'))return fail('Kings expansion not enabled.');
  const dc=next.kings?.darkChieftains?.[plan.name],defs={'The Black Serpent':['Southrons & Easterlings',['Gondor']],'The Shadow of Mirkwood':['Sauron',['Elves','Dwarves','North']],'Ugluk':['Isengard',['Rohan']]},def=defs[plan.name];
  const a=next.armies.find(a=>a.id===plan.armyId&&a.side==='shadow');
  if(!def||dc?.status!=='not-in-play'||(!def[1].some(N=>atWar(s,N))&&!(plan.name==='Ugluk'&&s.fellowship?.revealed===true))||!a||!names(a).includes(def[0])||n(a.units?.regular)+n(a.units?.elite)<1)return fail('Dark Chieftain placement is no longer eligible.');
  region=a.region;armyId=a.id;Object.assign(dc,{status:'in-play',location:region,enteredTurn:next.turn,attachedTo:a.id});a.attachedCharacters=[...new Set([...(a.attachedCharacters||[]),plan.name])];delete a.valueData;summary=plan.name+' enters '+region;
 }else if(plan.mode==='manual'){
  if(!String(plan.note||'').trim())return fail('Describe the physical action and reconcile any changes using the board/state controls.');
  summary='Manual Muster: '+String(plan.note).trim();
  if(plan.cardId){const c=next.cards?.find(c=>c.id===plan.cardId&&c.type==='muster'&&(s.cardDecks&&root.EventPlayability?root.EventPlayability.effective(s,c,die).status==='ready':c.playable));if(!c)return fail('This playable Muster card is no longer in the hand.');if(next.cardDecks&&root.CardEngine)root.CardEngine.move(next,c.id,c.onTable===true?'table':'discard');else next.cards=next.cards.filter(x=>x.id!==c.id);}
 }else return fail('Unknown Muster action.');
 Object.assign(next.dice.find(d=>d.id===die.id),{used:true,committedAction:'muster'});
 next.shadowActions=next.shadowActions||[];
 next.shadowActions.unshift({id:newId(),turn:next.turn,type:'Muster',dieId:die.id,dieSymbol:die.symbol,summary,mode:plan.mode,armyId,region});
 return {ok:true,state:next,summary,region,armyId};
}
root.MusterEngine={nations,settlements,caps,types,partial,atWar,validDie,availableDice,reserve,freeRegion,placement,legalPlacements,baseMinions,lordsEligible,voiceOptions,execute};
})(typeof window!=='undefined'?window:globalThis);
