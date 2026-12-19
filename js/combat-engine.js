// Queller v3.2 (Quitch), Battle flowchart p.14 and General Rules 1–3, 10–11, 16–19.
// Companion-only selection assistant. It never resolves combat or spends an action die.
(function(g){'use strict';
const contexts={
 'attack-field':'Shadow attacks in the field','attack-siege':'Shadow attacks a besieged stronghold','sortie':'Shadow sallies from a besieged stronghold',
 'defend-field':'Shadow defends outside a stronghold region','defend-stronghold':'Shadow defends a stronghold region, not yet besieged','defend-siege':'Shadow defends while besieged'
};
const calls=[
 ['corsairs-wind','Borne up on the Wind','Corsairs of Umbar',7,'Confirm the relevant Corsair and transport opportunity.'],
 ['corsairs-doom','The Last Stroke of Doom','Corsairs of Umbar',8,'Confirm a usable Corsair and that its sacrifice can matter.'],
 ['dunlendings-hatred','Old Hatred','Dunlendings',2,'Confirm eligible Dunlendings; not while Shadow is besieged.'],
 ['dunlendings-folk','Fierce Folk','Dunlendings',6,'Confirm eligible Dunlendings and possible useful hit prevention; not while Shadow is besieged.'],
 ['spiders-speed','Hideous Speed','Giant Spiders',2,'Confirm an eligible Spider and enemy character or leader target.'],
 ['spiders-webs','Webs of Shadow','Giant Spiders',7,'Confirm an eligible Spider and possible additional hit.']
].map(([id,name,faction,initiative,hint])=>({id:'call:'+id,name,combatName:name,faction,initiative,source:'call',hint}));
const hints={
 'One for the Dark Lord':'Defending army shares a region with the Fellowship.',
 'Cruel as Death':'At least two usable Nazgûl leadership points can be forfeited for a combat bonus.',
 'They are Terrible':'At least one usable Nazgûl leadership point can be forfeited for a reroll bonus.',
 'Dread and Despair':'Usable Nazgûl leadership can be forfeited to reduce opposing combat dice.',
 'Foul Stench':'Nazgûl leadership must be present and sufficient to deny an opposing leader reroll.',
 'Black Breath':'Nazgûl present; a useful opposing leader or Companion target and possible leader-reroll hit.',
 'Words of Power':'Nazgûl present; an opposing Companion whose ability or leadership matters.',
 'Durin’s Bane':'Defending army within two regions of Moria; verify all edition-specific restrictions.',
 'Devilry of Orthanc':'Isengard army unit present; defender is inside a stronghold.',
 'Deadly Strife':'Both sides benefit from improved combat and leader-roll odds; check that this helps Shadow.',
 'Desperate Battle':'Both sides benefit from improved combat and leader-roll odds; check that this helps Shadow.',
 'Onslaught':'Shadow can sacrifice units for a further attack without making its army passive.',
 'Relentless Assault':'Shadow can absorb optional self-inflicted hits while remaining aggressive.',
 'Great Host':'Shadow could retain at least double the enemy army-unit count after losses.',
 'Mûmakil':'Southrons & Easterlings elite in battle; bonuses can apply at initiative 3 and 5.',
 'Swarm of Bats':'Cancels the opposing combat card; if none was played, can improve Shadow leader rerolls.',
 'We Come to Kill':'Shadow elite in battle, with a useful opportunity for the later elite attack.',
 'Fear of their Masters':'Verify Minion presence, usable leadership and the risk of stronger enemy hits.',
 'Servant of the Shadow':'Verify an eligible Minion with usable leadership and the card conditions.',
 'Battle Is Vain':'Verify usable Nazgûl leadership and opposing leadership to negate.',
 'His Power Waxes':'Verify a relevant Sovereign in battle and its current status.'
};
const label={retreat:'Retreat decision',defense:'Defending',sortie:'Sortie',witch:'Witch-king, first attacking round',attack:'Attack',table:'Use card already in play'};
const isOrdinary=c=>['character','strategy'].includes(c.deck)&&c.type!=='faction';
const norm=x=>String(x||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[’']/g,'').toLowerCase();
const baseId=c=>c.id.match(/^base:(character|strategy):(\d+)$/);
function facts(c){
  const m=baseId(c);
  if(m){const n=Number(m[2]),ch=m[1]==='character';return {revealed:ch&&[9,12,13,14].includes(n),protect:ch&&[1,2,3,4,8,12,13,14].includes(n)};}
  // These are combat-preservation flags for the EVENT half, not Event legality.
  // Unknown expansion flags are asked only when they could change a combat tie.
  if(c.id==='lords:character:25')return {revealed:null,protect:true};
  if(c.id==='lords:character:27')return {revealed:true,protect:null};
  return {revealed:null,protect:null};
}
function ordinary(s,b){return (s.cards||[]).filter(isOrdinary).map(c=>({...c,source:'hand',hint:hints[c.combatName]||'Verify this card’s combat conditions and usefulness.'}));}
function tableCards(s){return (s.cardDecks?.table||[]).filter(c=>c.id==='base:character:17').map(c=>({...c,source:'table',hint:hints[c.combatName]||'Verify the card’s table-to-combat ability.'}));}
const isDurin=c=>norm(c.combatName)==='durins bane',isCancel=c=>norm(c.combatName)==='swarm of bats';
const legalKey=c=>c.source+':'+(c.combatName||c.id);
const battleCalls=(s,b)=>s.expansions?.includes('warriors')?calls.filter(c=>!(['defend-siege','sortie'].includes(b.context)&&c.faction==='Dunlendings')):[];
const create=(id)=>({combatVersion:1,id,context:null,round:1,fpChoice:null,witchKing:null,retreatInto:null,legal:{},callIds:null,metadata:{},recommendation:null,tieSelections:{},result:null,history:[],sorcerer:null});
function resetAssessment(b){b.legal={};b.callIds=null;b.recommendation=null;}
function branch(b){
 if(!contexts[b.context])return {status:'context'};
 if(b.context==='defend-stronghold'&&b.retreatInto==null)return {status:'stronghold'};
 if(b.context==='defend-stronghold'&&b.retreatInto===true)return {status:'none',branch:'retreat',reason:'Queller calls for withdrawing inside the stronghold. Resolve that decision physically.',retreat:true};
 if(b.context==='defend-field'&&b.round>1)return {status:'none',branch:'retreat',reason:'After the first round of field defense, Queller calls for retreat. Resolve the retreat physically.',retreat:true};
 if(!['played','none'].includes(b.fpChoice))return {status:'fp'};
 if(b.context.startsWith('defend'))return {branch:'defense'};
 if(b.context==='sortie')return {branch:'sortie'};
 if(b.round===1&&b.witchKing==null)return {status:'witch'};
 return {branch:b.round===1&&b.witchKing===true?'witch':'attack'};
}
function compare(a,b){for(let i=0;i<Math.max(a.length,b.length);i++){const d=(a[i]||0)-(b[i]||0);if(d)return d;}return 0;}
function rank(c,b,high=false,initiative=true){
 const f={...facts(c),...(b.metadata[c.id]||{})};
 const flag=v=>v===true?1:v===false?0:high?1:0;
 // Mûmakil resolves in two phases: compare the first printed initiative, while
 // retaining both numbers for display. For an unknown initiative use bounds.
 const init=Number.isFinite(f.initiative)?f.initiative:Number.isFinite(c.initiative)?c.initiative:Array.isArray(c.initiativeRange)?Math.min(...c.initiativeRange):high?99:0;
 return [flag(f.revealed),flag(f.protect),...(initiative?[init]:[])];
}
function tier(cs,b,branchId,initiative=true){
 if(!cs.length)return null;
 const legal=c=>b.legal[legalKey(c)];
 const yes=cs.filter(c=>legal(c)===true),unknown=cs.filter(c=>legal(c)==null).sort((a,z)=>compare(rank(a,b,false,initiative),rank(z,b,false,initiative))||a.id.localeCompare(z.id));
 if(!yes.length)return unknown.length?{status:'legal',candidate:unknown[0],branch:branchId}:null;
 const bestUpper=yes.map(c=>rank(c,b,true,initiative)).sort(compare)[0];
 const challenger=unknown.find(c=>compare(rank(c,b,false,initiative),bestUpper)<=0);
 if(challenger)return {status:'legal',candidate:challenger,branch:branchId};
 const eligible=yes.filter(c=>compare(rank(c,b,false,initiative),bestUpper)<=0);
 if(eligible.length===1)return {status:'choice',candidates:eligible,branch:branchId};
 // Only request missing facts if they could affect the decision within this tier.
 for(const c of eligible){
   const f={...facts(c),...(b.metadata[c.id]||{})};
   for(const field of ['revealed','protect'])if(typeof f[field]!=='boolean')return {status:'metadata',candidate:c,field,branch:branchId};
   if(initiative&&!Number.isFinite(f.initiative)&&!Number.isFinite(c.initiative)&&!Array.isArray(c.initiativeRange))return {status:'metadata',candidate:c,field:'initiative',branch:branchId};
 }
 const best=eligible.map(c=>rank(c,b,false,initiative)).sort(compare)[0];
 return {status:'choice',candidates:eligible.filter(c=>compare(rank(c,b,false,initiative),best)===0),branch:branchId};
}
function evaluate(s,b){
 if(!b||b.combatVersion!==1)return {status:'unavailable'};
 if(b.result)return {status:'resolved',result:b.result};
 const br=branch(b);if(br.status)return br;
 const list=ordinary(s,b),ch=list.filter(c=>c.deck==='character'),st=list.filter(c=>c.deck==='strategy'),dur=ch.filter(isDurin),rest=ch.filter(c=>!isDurin(c));
 // Base Balrog may be discarded from the table for its combat effect. Rule 16:
 // use a legal card already in play at the first opportunity (not if retreating).
 const table=tier(tableCards(s),b,'table');if(table)return table;
 let r;
 if(br.branch==='defense'){
   if(b.fpChoice==='played'){r=tier(st.filter(isCancel),b,'defense',false);if(r)return r;}
   r=tier(ch,b,'defense');if(r)return r;
 }
 if(br.branch==='sortie'){r=tier(ch,b,'sortie');if(r)return r;}
 if(br.branch==='witch'){for(const a of [st,dur,rest]){r=tier(a,b,'witch');if(r)return r;}}
 if(br.branch==='attack'){
   const callList=battleCalls(s,b);
   // A non-siege attack with a small ordinary hand only enters the card branch
   // if a Call to Battle is usable. Faction Event cards do not count toward five.
   const gate=b.context!=='attack-siege'&&list.length<=4;
   if(gate&&callList.length&&b.callIds===null)return {status:'calls',candidates:callList,branch:'attack',gate:true};
   const usable=callList.filter(c=>b.callIds?.includes(c.id));
   if(gate&&!usable.length)return {status:'none',branch:'attack',reason:'Queller conserves its hand: no siege, at most four ordinary Event cards, and no usable Call to Battle.'};
   r=tier(dur,b,'attack');if(r)return r;
   if(callList.length&&b.callIds===null)return {status:'calls',candidates:callList,branch:'attack',gate:false};
   if(usable.length)return {status:'choice',candidates:usable,branch:'attack'};
   for(const a of [st,rest]){r=tier(a,b,'attack');if(r)return r;}
 }
 return {status:'none',branch:br.branch,reason:'No eligible card in Queller’s prescribed priority groups.'};
}
function choose(s,b,rng=Math.random){
 const r=evaluate(s,b);
 if(r.status!=='choice'){b.recommendation=null;return r;}
 const ordered=r.candidates.slice().sort((a,z)=>a.id.localeCompare(z.id)),key=r.branch+'|'+ordered.map(c=>c.id).join('|');
 b.tieSelections=b.tieSelections||{};let id=b.tieSelections[key];
 if(!ordered.some(c=>c.id===id)){const i=ordered.length===1?0:Math.min(ordered.length-1,Math.max(0,Math.floor(rng()*ordered.length)));id=ordered[i].id;b.tieSelections[key]=id;}
 b.recommendation={id,branch:r.branch,tie:r.candidates.length};
 return {...r,selected:r.candidates.find(c=>c.id===b.recommendation.id)};
}
function recordLegal(s,b,id,value,rng=Math.random){
 const r=evaluate(s,b);if(r.status!=='legal'||r.candidate.id!==id||typeof value!=='boolean')throw Error('Combat question changed.');
 b.legal[legalKey(r.candidate)]=value;return choose(s,b,rng);
}
function recordCalls(s,b,ids,rng=Math.random){
 const r=evaluate(s,b);if(r.status!=='calls'||!Array.isArray(ids)||ids.some(id=>!r.candidates.some(c=>c.id===id)))throw Error('Call to Battle choices changed.');
 b.callIds=[...new Set(ids)];return choose(s,b,rng);
}
function reject(s,b,id,rng=Math.random){
 const r=evaluate(s,b);
 const c=r.status==='choice'&&b.recommendation?.id===id?r.candidates.find(x=>x.id===id):['legal','metadata'].includes(r.status)&&r.candidate?.id===id?r.candidate:null;
 if(!c||b.result)throw Error('Combat recommendation changed.');
 if(c.source==='call')b.callIds=(b.callIds||[]).filter(x=>x!==id);
 else b.legal[legalKey(c)]=false;
 b.recommendation=null;return choose(s,b,rng);
}
function recordFact(s,b,id,field,value,rng=Math.random){
 const r=evaluate(s,b);
 if(r.status!=='metadata'||r.candidate.id!==id||r.field!==field|| (field==='initiative'? !Number.isInteger(value)||value<0||value>99:typeof value!=='boolean'))throw Error('Combat priority question changed.');
 b.metadata[id]={...(b.metadata[id]||{}),[field]:value};return choose(s,b,rng);
}
function commit(s,b,id,forfeit=null){
 if(!b||s.activeBattle!==b||b.result)throw Error('This round already has a decision.');
 const r=evaluate(s,b);let result;
 if(r.status==='none'&&id==null){result={kind:'none',branch:r.branch,reason:r.reason,retreat:!!r.retreat};}
 else if(r.status==='choice'&&b.recommendation?.id===id){
   const c=r.candidates.find(x=>x.id===id);if(!c)throw Error('Recommended card no longer eligible.');
   if(forfeit&&(!s.expansions?.includes('kings')||c.source!=='hand'||s.kings?.darkChieftains?.[forfeit]?.status!=='in-play'||!['The Shadow of Mirkwood','The Black Serpent','Ugluk'].includes(forfeit)))throw Error('This leader cannot forfeit the chosen combat card.');

   if(c.source==='hand')g.CardEngine.move(s,id,'discard');
   else if(c.source==='table')g.CardEngine.tableDiscard(s,id);
   result={kind:c.source==='call'?'call':'event',source:c.source,id:c.id,name:c.name,combatName:c.combatName,deck:c.deck||null,initiative:c.initiative??null,initiativeRange:c.initiativeRange||null,branch:r.branch,tie:b.recommendation.tie,...(forfeit?{forfeit,substitute:({'The Shadow of Mirkwood':'Lord of the Bats','The Black Serpent':'Red Wrath','Ugluk':'I Command'})[forfeit]}:{})};
 }else throw Error('No current recommendation to commit.');
 b.result={...result,round:b.round,fpChoice:b.fpChoice};
 // The Black Captain may draw after an Event Combat card in the first round.
 // Player must confirm that the actual minion/version/ability applies.
 b.sorcerer=b.round===1&&result.kind==='event'&&b.witchKing!==false&&s.characters?.['Witch-king']?.variant!=='chief'?{deck:result.deck,status:'ask'}:null;
 return b.result;
}
function sorcerer(s,b,yes){
 if(!b.result||b.sorcerer?.status!=='ask'||typeof yes!=='boolean')throw Error('No outstanding Sorcerer question.');
 const d=b.sorcerer.deck;
 if(!yes){b.sorcerer.status='skipped';return;}
 if(!g.CardEngine.canDraw(s,d)){b.sorcerer.status='exhausted';return;}
 if(s.cardDecks.mode==='physical'){b.sorcerer.status='physical';return;}
 const c=g.CardEngine.draw(s,d,'Witch-king Sorcerer');b.sorcerer.status=c?'drawn':'exhausted';b.sorcerer.cardId=c?.id||null;
}
function physicalDraw(s,b,id){
 if(!b.result||b.sorcerer?.status!=='physical')throw Error('No pending physical combat draw.');
 const c=g.CardEngine.physicalAvailable(s,b.sorcerer.deck).find(x=>x.id===id);if(!c)throw Error('Select an available card from the matching deck.');
 g.CardEngine.recordPhysical(s,c,'Witch-king Sorcerer');b.sorcerer.status='drawn';b.sorcerer.cardId=id;
}
function roundComplete(b){return !!b.result&&!['ask','physical'].includes(b.sorcerer?.status);}
function archive(b){if(!roundComplete(b))throw Error('Finish the current combat card decision and any draw first.');return {...b.result,sorcerer:b.sorcerer?{...b.sorcerer}:null,context:b.context};}
function nextRound(b){
 if(!roundComplete(b)||b.result.retreat)throw Error('Resolve the current round or finish the retreat.');
 b.history.push(archive(b));b.round++;b.tieSelections={};b.fpChoice=null;b.witchKing=null;b.retreatInto=null;b.result=null;b.sorcerer=null;resetAssessment(b);
}
function finish(s,b){
 if(s.activeBattle!==b||!roundComplete(b)||g.CardEngine.overflow(s).length)throw Error('Complete the combat decision first.');
 const rec={turn:s.turn,type:'combat-card-assistance',battleId:b.id,rounds:[...b.history,archive(b)],completedAt:new Date().toISOString()};
 (s.battles||(s.battles=[])).push(rec);s.activeBattle=null;return rec;
}
g.CombatEngine={contexts,calls,label,create,evaluate,choose,recordLegal,recordCalls,reject,recordFact,commit,sorcerer,physicalDraw,roundComplete,nextRound,finish,resetAssessment,rank,facts};
})(window);
