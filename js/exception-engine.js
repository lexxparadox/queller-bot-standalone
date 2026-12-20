// Exceptional action transactions. All physical prerequisites are explicitly confirmed.
(function(g){'use strict';
const B='kings:strategy:25',L='lords:character:26',C='lords:character:28',O='base:character:21';
const active=(s,id)=>!!s.cardDecks?.table.some(c=>c.id===id);
const used=(d)=>!d||d.used||d.discarded||d.specialNotChosen||d.committedAction||d.armyMovesUsed>0;
const ordinary=d=>['standard','ruler'].includes(d.kind||'standard');
const muster=d=>['Muster','Army / Muster','Muster / Army','Character / Muster','Muster / Character'].includes(d.symbol);
const faces={standard:['Army','Muster','Character','Event','Army / Muster','Eye'],ruler:['Army','Muster','Character','Event','Army / Muster','Character / Muster','Eye'],faction:['Recruit Faction','Play / Draw Faction Event','Recruit / Play Faction Event','Recruit / Draw Faction Event','Eye','Wild Faction'],'lesser-balrog':['Character + Remove','Use Balrog','Muster','Card Draw','Eye + Remove'],'lesser-gothmog':['Army + Remove','Army','Muster','Card Draw','Eye + Remove']};
const record=(s,e)=>{s.exceptionHistory=s.exceptionHistory||[];s.exceptionHistory.push({turn:s.turn,...e});};
const has=(s,type)=>!!s.exceptionHistory?.some(e=>e.turn===s.turn&&e.type===type);
const inPlay=(s,n)=>s.characters?.[n]?.status==='in-play';
function options(s){
 if(s.phase!=='shadow-actions'||s.activeBattle||s.dice.some(d=>!d.used&&!d.discarded&&d.armyMovesUsed>0))return [];
 const ds=s.dice.filter(d=>!used(d)),out=[];
 const available=(type)=>!has(s,type)&&!ds.some(d=>d.conversion?.type===type);
 for(const d of ds){
  if(d.conversion)continue;
  if(active(s,B)&&s.expansions.includes('kings')&&available('barad')&&ordinary(d)&&muster(d))out.push({dieId:d.id,type:'barad',face:'Event',label:'Palantír of Barad-dûr → Event'});
  if(inPlay(s,'Mouth of Sauron')&&(s.characters['Mouth of Sauron'].variant==='messenger'||!s.expansions.includes('lords'))&&available('messenger')&&ordinary(d)&&muster(d))out.push({dieId:d.id,type:'messenger',face:'Army',label:'Messenger of the Dark Tower → Army'});
  if(inPlay(s,'Mouth of Sauron')&&s.characters['Mouth of Sauron'].variant==='sorcery'&&s.expansions.includes('lords')&&available('sorcery')&&ordinary(d)&&muster(d))out.push({dieId:d.id,type:'sorcery',face:null,label:'Great Sorcery · Mouth’s army'});
  if(d.kind==='faction'&&d.symbol==='Wild Faction'&&s.expansions.includes('warriors'))for(const face of ['Army','Muster','Character','Event'])if(!ds.some(x=>x.id!==d.id&&ordinary(x)&&(x.symbol===face||x.symbol.split(' / ').includes(face))))out.push({dieId:d.id,type:'wild',face,label:'Wild Faction → '+face});
 }
 return out;
}
function convert(s,id,type,face){
 const x=options(s).find(o=>o.dieId===id&&o.type===type&&o.face===face),d=s.dice.find(x=>x.id===id);if(!x||!d||!face)return false;
 d.conversion={type,original:d.symbol,kind:d.kind};d.symbol=face;
 // A Wild result substitutes for a standard result, without changing its physical die type.
 if(type==='wild')d.kind='standard';
 return true;
}
function undo(s,id){const d=s.dice.find(x=>x.id===id);if(used(d)||!d.conversion)return false;d.symbol=d.conversion.original;d.kind=d.conversion.kind;delete d.conversion;return true;}
function spendConversions(s){for(const d of s.dice.filter(d=>d.used&&d.conversion&&!d.conversion.logged)){record(s,{type:d.conversion.type,dieId:d.id,face:d.symbol,original:d.conversion.original});d.conversion.logged=true;}}
function sorcery(s,id){const p=options(s).find(o=>o.dieId===id&&o.type==='sorcery'),d=s.dice.find(x=>x.id===id);if(!p||!d)return false;d.used=true;record(s,{type:'sorcery',dieId:id});return true;}
function lore(s,id,face){
 if(s.phase!=='shadow-roll'||!s.expansions.includes('lords')||!s.keeperEye||!active(s,L)||has(s,'lore'))return false;
 const d=s.dice.find(x=>x.id===id);if(used(d)||!faces[d.kind||'standard']?.includes(face)||d.symbol===face)return false;
 const original=d.symbol;d.symbol=face;record(s,{type:'lore',dieId:id,original,face});return true;
}
function captainCandidates(s){
 if(!s.expansions.includes('lords')||!active(s,C)||s.characters?.['Witch-king']?.status==='removed')return [];
 const entry=s.cardDecks.table.find(c=>c.id===C),before=entry.preEntryDice||[];
 return s.dice.filter(d=>d.used&&!d.discarded&&!d.specialNotChosen&&!before.includes(d.id)&&!d.captainChecked&&['Character','Character + Remove','Character / Muster','Muster / Character'].includes(d.symbol)&&d.committedAction!=='muster'&&d.conversion?.type!=='wild'&&d.conversion?.type!=='sorcery');
}
function captain(s,id,yes){
 const d=captainCandidates(s).find(d=>d.id===id);if(!d)return false;
 d.captainChecked=true;if(yes)d.captainHunt=true;
 record(s,{type:'captain',dieId:id,added:!!yes});return true;
}
const captainCount=s=>s.dice.filter(d=>d.captainHunt).length;
const eyeCount=s=>Math.max(0,Number(s.eyeActivation?.moved)||0);
const huntTotal=s=>Math.max(0,Number(s.hunt)||0)+eyeCount(s)+captainCount(s);
const actionKey=s=>[s.turn,s.fpActions?.length||0,s.dice.filter(d=>d.used&&!d.discarded).length,s.exceptionHistory?.filter(x=>x.turn===s.turn&&x.type==='corruption').length||0].join(':');
const resistance={Brand:2,Dain:4,Denethor:3,Theoden:3,Thranduil:4};
function corruptionFocus(s){
 const k=s.kings;if(!k)return null;
 if(k.corruptionFocus&&k.sovereigns?.[k.corruptionFocus]?.status==='unawakened')return k.corruptionFocus;
 return null;
}
function corruptionTargets(s){
 const focus=corruptionFocus(s);
 return Object.entries(s.kings?.sovereigns||{}).filter(([name,v])=>v.status==='unawakened'&&Number(v.corruptionLevel||0)<(resistance[name]||Infinity)&&Number(v.lastAttemptTurn||0)!==Number(s.turn)&&(!focus||name===focus)).map(([name])=>name);
}
function corruptionAvailable(s){return !!(s.expansions?.includes('kings')&&s.fpDice>0&&eyeCount(s)>=2&&corruptionTargets(s).length);}
function pendingAttempt(s){const d=s.kings?.corruptionDecision;return !!(s.phase==='shadow-actions'&&d?.turn===s.turn&&d.actionKey===actionKey(s)&&d.useEye&&d.target&&!d.resolved&&corruptionAvailable(s)&&corruptionTargets(s).includes(d.target));}
function corruption(s,decision,{status,level,tiles}){
 const d=decision,v=s.kings?.sovereigns?.[d?.target];
 if(s.phase!=='shadow-actions'||!s.expansions.includes('kings')||s.fpDice<1||eyeCount(s)<2||d!==s.kings.corruptionDecision||!d.useEye||d.resolved||d.turn!==s.turn||d.actionKey!==actionKey(s)||v?.status!=='unawakened'||!corruptionTargets(s).includes(d.target)||v.lastAttemptTurn===s.turn||!['unawakened','corrupted'].includes(status)||!Number.isInteger(level)||level<0||!Number.isInteger(tiles)||tiles<0)return false;
 const threshold=resistance[d.target];if(threshold&&((status==='corrupted')!==(level>=threshold)))return false;
 if(level<Number(v.corruptionLevel||0)||tiles<Number(v.corruptionTiles||0)&&status!=='corrupted')return false;
 const previousLevel=Number(v.corruptionLevel||0),previousTiles=Number(v.corruptionTiles||0);
 s.eyeActivation.moved--;v.status=status;v.corruptionLevel=level;v.corruptionTiles=status==='corrupted'?0:tiles;v.lastAttemptTurn=s.turn;d.resolved=true;
 if(status==='corrupted'){s.kings.corruptionFocus=null;v.location=({Brand:'Dale',Dain:'Erebor',Denethor:'Minas Tirith',Theoden:'Edoras',Thranduil:'Woodland Realm'})[d.target]||v.location;}
 else s.kings.corruptionFocus=d.target;
 record(s,{type:'corruption',target:d.target,status,level,tiles,previousLevel,previousTiles,eyeSpent:1,eyesRemaining:eyeCount(s)});return true;
}
function switchWitch(s,id){
 const d=s.dice.find(x=>x.id===id),w=s.characters?.['Witch-king'];
 if(s.phase!=='shadow-actions'||!s.expansions.includes('lords')||used(d)||!ordinary(d)||!muster(d)||w?.status!=='in-play'||w.switchedVersion||!['chief','black-captain'].includes(w.variant))return false;
 const r=s.fellowship?.location,rs=s.regionStatus?.[r],chief=w.variant==='black-captain';
 if(chief&&(!r||['Mordor Track','Other / off-board'].includes(r)||s.warriors?.fellowshipOutToSea||rs?.stronghold==='yes'&&rs.owner==='free-peoples'&&!rs.conquered))return false;
 if(!chief&&(Number(s.politicalStatus?.Sauron?.position)!==3||!['Dwarves','Elves','North','Gondor','Rohan'].some(n=>Number(s.politicalStatus?.[n]?.position)===3)))return false;
 w.variant=chief?'chief':'black-captain';w.switchedVersion=true;d.used=true;d.committedAction='muster';
 if(!chief)for(const n of ['Dwarves','Elves','North','Gondor','Rohan'])if(s.politicalStatus?.[n]&&!(n==='Rohan'&&active(s,'base:character:22')))s.politicalStatus[n].status='active';
 record(s,{type:'witch-switch',dieId:id,version:w.variant});return true;
}
function declare(s,region){
 if(!region||region!==s.fellowship?.location)return false;
 const r=s.regionStatus?.[region];if(!r||r.owner!=='free-peoples'||r.conquered||!['city','stronghold'].includes(r.settlementType))return false;
 const ids=['base:character:15','base:character:16','lords:character:25'];if(r.settlementType==='stronghold')ids.push(C);
 let count=0;for(const id of ids)if(active(s,id)){const q=g.TableEffects.open(s,id,'expiry');if(q&&g.TableEffects.confirmEffect(s,q))count++;}
 record(s,{type:'fellowship-declare',region,removed:count});return true;
}
function recruitUgluk(s,id,region,adjacent){
 const d=s.dice.find(x=>x.id===id),u=s.kings?.darkChieftains?.Ugluk;
 if(s.phase!=='shadow-actions'||!s.expansions.includes('kings')||!s.fellowship?.revealed||u?.status!=='not-in-play'||used(d)||!ordinary(d)||!(muster(d)||d.kind==='ruler'&&!String(d.symbol).startsWith('Eye'))||!region||!adjacent)return false;
 const rs=s.regionStatus?.[region];
 if(s.armies.some(a=>a.side==='free-peoples'&&a.region===region)||rs?.owner==='free-peoples'&&rs?.stronghold==='yes'&&!rs.conquered)return false;
 Object.assign(u,{status:'in-play',location:region,enteredTurn:s.turn});d.used=true;d.committedAction='muster';record(s,{type:'ugluk-recruit',dieId:id,region});return true;
}
function blocking(s,id,name,reason){
 const d=s.dice.find(x=>x.id===id);
 if(s.phase!=='shadow-actions'||s.activeBattle||used(d)||String(d.symbol).startsWith('Eye')||!name?.trim()||!reason?.trim()||s.dice.some(x=>!x.used&&!x.discarded&&x.armyMovesUsed>0))return false;
 d.used=true;record(s,{type:'blocking-card',dieId:id,card:name.trim().slice(0,100),action:reason.trim().slice(0,120)});return true;
}
g.ExceptionEngine={faces,active,options,convert,undo,spendConversions,sorcery,lore,has,captainCandidates,captain,captainCount,eyeCount,huntTotal,actionKey,pendingAttempt,corruption,resistance,corruptionFocus,corruptionTargets,corruptionAvailable,switchWitch,declare,recruitUgluk,blocking,record};
})(window);
