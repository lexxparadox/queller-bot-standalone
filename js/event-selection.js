/* Queller v3.2 pp. 2–3, 6, 8, 12–13. Pure recommendation layer.
   Card playability, physical execution and hand/deck transactions stay separate. */
(function(g){'use strict';
const CE=()=>g.CardEngine;
const isFaction=c=>c.deck==='faction'||c.type==='faction';
const norm=x=>String(x||'').toLowerCase().replace(/[^a-z]/g,'');
const symbol=c=>norm(c.symbol||(isFaction(c)?'':c.type));
const cmp=(a,b)=>{for(let i=0;i<Math.max(a.length,b.length);i++){const d=(a[i]??0)-(b[i]??0);if(d)return d;}return 0;};
const init=c=>Number.isFinite(c.initiative)?c.initiative:Array.isArray(c.initiativeRange)&&Number.isFinite(c.initiativeRange[0])?c.initiativeRange[0]:null;
const eligibleDie=d=>d&&!d.used&&!d.discarded&&!d.specialNotChosen&&!d.committedAction&&!Number(d.armyMovesUsed||0);
function dieKind(d){
 if(!eligibleDie(d))return 'none';
 const f=norm(d.symbol);
 if(d.kind==='faction')return f.includes('play')?'faction-play':f.includes('draw')?'faction-draw':'none';
 if(f==='event')return 'event';if(f==='carddraw')return 'draw-only';
 if(['army','muster','character','armymuster','musterarmy','charactermuster','mustercharacter'].includes(f))return 'matching';
 return 'none';
}
function compatible(c,d){
 const k=dieKind(d);
 if(k==='event')return true;
 if(k==='faction-play')return isFaction(c);
 if(k==='matching')return !isFaction(c)&&!!symbol(c)&&norm(d.symbol).includes(symbol(c));
 return false;
}
// Stable random ordering using the game's existing random UUIDs as seed.
// A different die/turn/branch receives a different roll; no new bookkeeping.
function roll(s,d,scope,cs){
 const ordered=cs.slice().sort((a,b)=>a.id.localeCompare(b.id));
 if(ordered.length<=1)return ordered[0];
 const source=[s.eventChoiceSeed||s.armies?.[0]?.id||'',s.turn,d?.id||'discard',scope,...ordered.map(c=>c.id)].join('|');
 let h=2166136261;for(let i=0;i<source.length;i++)h=Math.imul(h^source.charCodeAt(i),16777619);
 h^=h>>>16;h=Math.imul(h,0x85ebca6b);h^=h>>>13;h=Math.imul(h,0xc2b2ae35);h^=h>>>16;
 return ordered[Math.floor((h>>>0)/4294967296*ordered.length)];
}
const relevant=s=>s.fellowship?.revealed===true||s.fellowship?.location==='Mordor Track'||s.huntContext?.onMordor===true;
const characterHeld=s=>s.cards.some(c=>!isFaction(c)&&c.deck==='character');
// Direct corruption/Hunt-damage opportunity or placement of a special tile.
// These are factual decision flags, not card rules text. Unverified variants
// stay unknown and can be answered once for the printed card.
const special={
 'lords:character:17':false,'lords:character:25':true,'lords:character:26':false,'lords:character:27':true,'lords:character:28':false,
 'kings:character:25':false,'kings:character:26':false,
 'warriors:character:1':false,
 'warriors:faction:3':true,'warriors:faction:11':true,'warriors:faction:12':true,'warriors:faction:13':true
};
// These expansion Character cards have a different play condition or
// an ongoing trigger (Almanac v77 pp.64–67), not an "if revealed" condition.
const noRevealCondition=new Set(['lords:character:17','lords:character:25','lords:character:26','lords:character:27','lords:character:28','kings:character:25','kings:character:26','warriors:character:1']);
function fact(c,k){
 if(typeof c.eventPriorityFacts?.[k]==='boolean')return c.eventPriorityFacts[k];
 if(k==='revealed')return noRevealCondition.has(c.id)?false:typeof c.fellowshipRevealed==='boolean'?c.fellowshipRevealed:null;
 if(k==='corruptionOrTile'){
  if(c.addsHuntTile===true)return true;
  if(c.expansion==='base'){
   if(c.deck==='strategy')return false;
   if(c.deck==='character')return [1,2,3,4,5,6,7,8,11,12,13,14,17].includes(Number(c.number));
  }
  if(Object.prototype.hasOwnProperty.call(special,c.id))return special[c.id];
  // Known military-only Strategy effects, faction recruitment and army attacks
  // cannot themselves add Fellowship corruption or place a Hunt tile.
  if(c.deck==='strategy'&&['lords','warriors'].includes(c.expansion))return false;
  if(isFaction(c)&&[1,2,4,5,6,7,8,9,10,14,15,16,17,18,19,20].includes(Number(c.number)))return false;
 }
 return null;
}
function recordFact(c,k,value){if(!['revealed','corruptionOrTile'].includes(k)||typeof value!=='boolean')return false;c.eventPriorityFacts={...c.eventPriorityFacts,[k]:value};return true;}
const none=reason=>({flowchart:'Event',status:'none',reason});
function evaluate(s,d,{mode='auto',allowDraw=()=>true,allowCorsairs=true,assess=c=>g.EventPlayability?.effective(s,c,d)||{status:c.playable===true?'ready':c.playable===false?'blocked':'needs-confirmation',reason:'Confirm physical legality and usefulness.'}}={}){
 const k=dieKind(d),engine=CE();
 if(!s.cardDecks||k==='none')return none('No compatible unused die.');
 if(s.activeBattle?.combatVersion===1||s.dice?.some(x=>!x.used&&!x.discarded&&Number(x.armyMovesUsed)>0)||s.cardDecks.pendingDraw||s.cardDecks.required?.length||engine.overflow(s).length)return none('Complete the pending card, battle, or Army action first.');
 const hand=s.cards,ordinary=hand.filter(c=>!isFaction(c)),faction=hand.filter(isFaction),wo=s.expansions?.includes('warriors');
 const available=hand.filter(c=>(!isFaction(c)||wo)&&compatible(c,d));
 const states=new Map();
 const a=c=>{if(!states.has(c.id))states.set(c.id,assess(c));return states.get(c.id);};
 const pool=available.filter(c=>a(c).status!=='blocked');
 const pref=c=>engine.pref(c,s.strategy);
 const full=c=>isFaction(c)?faction.length>=4:ordinary.length>=6;
 const result=(action,reason,extra={})=>({flowchart:'Event',status:'recommended',action,reason,dieId:d.id,cardSelection:true,...extra});
 const play=(c,why,tie=1)=>result(isFaction(c)?'play-faction-card':'play-card',why+(tie>1?' Equal-priority choice made at random among '+tie+' cards.':''),{cardId:c.id,cardName:c.name,label:'Play '+c.name,tie});
 const check=(c,why)=>result('check-card',why+' '+(a(c).reason||'Confirm physical legality and usefulness.'),{cardId:c.id,cardName:c.name,label:'Check '+c.name});
 const metadata=(c,field,why)=>result('check-priority',why,{cardId:c.id,cardName:c.name,field,label:'Check '+c.name});
 const draw=(deck,why)=>deck&&allowDraw(deck)&&engine.canDraw(s,deck)?result(deck==='faction'?'draw-faction-event':'draw-preferred-event',why,{deck,label:'Draw '+({character:'Character',strategy:'Strategy',faction:'Faction'})[deck]+' card'}):null;
 const preferredDeck=()=>{const first=engine.preferredDeck(s);if(first&&allowDraw(first))return first;const other=first==='character'?'strategy':'character';return engine.canDraw(s,other)&&allowDraw(other)?other:null;};
 const normalRank=c=>[full(c)?0:1,isFaction(c)?1:0,isFaction(c)?0:(init(c)??-1)];
 const factionRank=c=>[pref(c)===true?0:pref(c)===false?1:0,({attack:0,move:1,muster:2,other:3})[c.factionEffect]??3];
 // Resolve only unknown candidates that could beat/tie the current ready one.
 function ranked(cs,rank,why,scope){
  if(!cs.length)return null;
  const sorted=cs.slice().sort((x,y)=>cmp(rank(x),rank(y))||x.id.localeCompare(y.id)),top=rank(sorted[0]);
  const best=sorted.filter(c=>cmp(rank(c),top)===0),unknown=best.filter(c=>a(c).status!=='ready');
  if(unknown.length)return check(roll(s,d,scope+'-question',unknown),why);
  if(rank===normalRank){const missing=best.find(c=>!isFaction(c)&&init(c)==null);if(missing)return result('check-initiative','The printed Combat initiative is missing and could change this Event choice. Enter it in Card details.',{cardId:missing.id,cardName:missing.name,label:'Check initiative · '+missing.name});}
  return play(roll(s,d,scope,best),why,best.length);
 }
 function specialTier(cs,field,why,scope){
  const yes=cs.filter(c=>fact(c,field)===true),unknown=cs.filter(c=>fact(c,field)==null);
  // Unverified printed metadata can affect the high-priority choice.
  if(unknown.length)return metadata(roll(s,d,scope+'-metadata',unknown),field,field==='revealed'?'Does this Event card specifically require the Fellowship to be revealed?':'Can the Event effect add Fellowship corruption/Hunt damage or place a Hunt tile?');
  return ranked(yes,()=>[0],why,scope);
 }
 function specialPath(which){
  const cs=which==='revealed'?pool.filter(c=>!isFaction(c)&&c.deck==='character'):pool;
  const r=specialTier(cs,'revealed','Fellowship-revealed Event has priority in this branch.',which+'-revealed');
  if(r)return {...r,selectionMode:which};
  if(which==='revealed')return none('No playable Fellowship-revealed Character card.');
  const hunt=specialTier(cs,'corruptionOrTile','Event 2: a corruption or Hunt-tile effect takes priority.',which+'-hunt');
  if(hunt)return {...hunt,selectionMode:which};
  if(ordinary.length<4&&(k==='event'||k==='draw-only')){
   const r=draw('character','Event 2: fewer than four ordinary Event cards; draw Character.');if(r)return {...r,selectionMode:which};
  }
  return none('Event 2 has no satisfied legal branch; continue Phase 5.');
 }
 if(mode==='event2'||mode==='revealed')return specialPath(mode);
 if(mode==='auto'&&relevant(s)&&characterHeld(s)&&(k==='event'||k==='matching'&&norm(d.symbol).includes('character'))){
  const r=specialPath(s.strategy==='Corruption'?'event2':'revealed');if(r.status==='recommended')return r;
 }
 if(k==='draw-only')return draw(preferredDeck(),'Card Draw result: draw from the preferred available ordinary deck.')||none('Ordinary decks exhausted.');
 if(k==='faction-play'||k==='faction-draw'){
  if(k==='faction-play'){const r=ranked(pool,factionRank,'Faction flowchart: preferred card, mobile attack, mobile move, then muster (confirm the actual tactical effect).','faction-play');if(r)return r;}
  if(allowCorsairs&&wo&&s.cardDecks.table?.some(c=>c.id==='warriors:faction:3')&&s.warriors?.factions?.['Corsairs of Umbar']?.inPlay&&s.warriors?.corsairsCanMoveToSiege)return none('Faction flowchart: move Corsairs to a siege; resolve the movement through the physical board.');
  if(norm(d.symbol).includes('draw'))return draw('faction','Faction Draw result; draw only from the separate Faction deck.')||none('Faction deck exhausted.');
  return none('No playable Faction card for this Play-only result; continue Phase 5.');
 }
 const unknownPref=pool.filter(c=>pref(c)==null).sort((a,b)=>cmp(normalRank(a),normalRank(b)))[0];
 const knownPref=pool.filter(c=>pref(c)===true).sort((a,b)=>cmp(normalRank(a),normalRank(b)))[0];
 if(unknownPref&&(!knownPref||cmp(normalRank(unknownPref),normalRank(knownPref))<=0))return result('check-symbol','The printed action symbol is missing and could change the preferred Event decision. Enter it in Card details.',{cardId:unknownPref.id,cardName:unknownPref.name,label:'Check symbol · '+unknownPref.name});
 const preferred=ranked(pool.filter(c=>pref(c)===true),normalRank,'Preferred Event priority: full hand, ordinary before Faction, then ascending initiative.','preferred');
 if(preferred)return preferred;
 if(k!=='event')return none('No playable preferred card matches this die; continue Phase 5.');
 if(ordinary.length<4){const r=draw(preferredDeck(),'Fewer than four ordinary Event cards; replenish the preferred ordinary deck.');if(r)return r;}
 if(wo&&faction.length<3){const r=draw('faction','At least four ordinary cards and fewer than three Faction cards; replenish the Faction hand.');if(r)return r;}
 const any=ranked(pool,normalRank,'Playable Event priority: full hand, ordinary before Faction, then ascending initiative.','any');
 if(any)return any;
 return draw(preferredDeck(),'No suitable playable card; draw from the preferred available ordinary deck.')||none('No legal card or available deck for this die.');
}
g.EventSelection={evaluate,dieKind,compatible,roll,relevant,characterHeld,fact,recordFact,initiative:init};
})(window);
