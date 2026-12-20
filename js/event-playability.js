/* Queller Event prerequisites and usefulness, not Event effect execution.
 * Sources: supplied Base Game Card Text Reference (2025-01-11), Almanac
 * Expansions v77, Queller 3.2 General Rule 17. Unsupported facts stay unknown.
 */
(function(root){'use strict';
const FP=['Dwarves','Elves','North','Gondor','Rohan'],SH=['Isengard','Sauron','Southrons & Easterlings'];
const fpSettlements=new Set(['The Shire','Bree','Carrock','Dale','Ered Luin','Iron Hills','Edoras','Folde','Lamedon','Lossarnach','Pelargir','Grey Havens','Rivendell','Woodland Realm','Lorien','Erebor',"Helm’s Deep","Helm's Deep",'Minas Tirith','Dol Amroth']);
// Map region IDs from the supplied map aid; settlement markers checked against its legend.
const mappedRegions=new Set(["The Shire", "Old Forest", "Buckland", "Bree", "North Downs", "Evendim", "Arnor", "Angmar", "Mount Gram", "Mount Gundabad", "Ettenmoors", "Weather Hills", "Trollshaws", "Rivendell", "Fords of Bruinen", "High Pass", "Goblin's Gate", "Moria", "Hollin", "Cardolan", "South Ered Luin", "Tower Hills", "Grey Havens", "Ered Luin", "North Ered Luin", "Forlindon", "Harlindon", "Minhiriath", "Tharbad", "North Dunland", "South Dunland", "Enedwaith", "Gap of Rohan", "Orthanc", "Fangorn", "Parth Celebrant", "Lorien", "Dimrill Dale", "Gladden Fields", "Old Ford", "Eagles' Eyrie", "Druwaith Iaur", "Andrast", "Anfalas", "Erech", "Helm's Deep", "Ford of Isen", "Westemnet", "Edoras", "Lamedon", "Dol Amroth", "Umbar", "West Harondor", "Pelargir", "Near Harad", "Far Harad", "Khand", "East Harondor", "South Ithilien", "Osgiliath", "Minas Tirith", "Lossarnach", "Drúadan Forest", "Folde", "Eastemnet", "Western Emyn Muil", "Western Brown Lands", "South Anduin Vale", "North Anduin Vale", "Rhosgobel", "Carrock", "Northern Mirkwood", "Western Mirkwood", "WitheredHeath", "Erebor", "Iron Hills", "Dale", "Woodland Realm", "Old Forest Road", "Narrows of the Forest", "Eastern Mirkwood", "Northern Rhovanion", "Vale of the Carnen", "Vale of the Celduin", "North Rhûn", "East Rhûn", "Northern Dorwinion", "Southern Rhovanion", "Southern Mirkwood", "Dol Guldur", "Eastern Brown Lands", "Noman-Lands", "Southern Dorwinion", "South Rhûn", "Ash Mountains", "Dagorlad", "Eastern Emyn Muil", "Dead Marshes", "North Ithilien", "Morannon", "Barad-dûr", "Gorgoroth", "Minas Morgul", "Nurn", "Old Forest (east node)"]);
const elves=['Grey Havens','Rivendell','Woodland Realm','Lorien'];
const tri=(known,yes,no,unknown)=>({known,yes,no,unknown});
const all=values=>values.includes(false)?false:values.every(v=>v===true)?true:null;
const any=values=>values.includes(true)?true:values.every(v=>v===false)?false:null;
const war=(s,n)=>{const p=s.politicalStatus?.[n];return p&&p.status!=='not-recorded'&&p.position!=null&&[0,1,2,3].includes(Number(p.position))?Number(p.position)===3:null;};
const passive=(s,n)=>{const p=s.politicalStatus?.[n];return war(s,n)===true||p?.status==='active'?false:p?.status==='passive'?true:null;};
const atWar=(s,n)=>tri(war(s,n),n+' at war',n+' is not at war','Check '+n+' political position.');
const allWar=s=>tri(all(SH.map(n=>war(s,n))),'All Shadow nations at war','Not all Shadow nations are at war','Check all Shadow political positions.');
const inPlay=(s,name,key)=>{const v=s.characters?.[name]?.status,die=key?s.extraDice?.[key]:null;if(v==='in-play')return true;if(['available','removed','captured','not-in-play'].includes(v))return die===true?null:false;if(die===true)return true;return s.turn===1&&die===false&&v==='not-recorded'?false:null;};
const char=(s,name,key)=>tri(inPlay(s,name,key),name+' in play',name+' is not in play','Check whether '+name+' is in play.');
const sar=s=>char(s,'Saruman','saruman'),wk=s=>char(s,'Witch-king','witchKing');
const reveal=s=>tri(typeof s.fellowship?.revealed==='boolean'?s.fellowship.revealed:null,'Fellowship revealed','Fellowship is hidden','Check whether the Fellowship is revealed.');
const progress=s=>{const a=s.fellowship?.progress,b=s.huntContext?.progress;return a==null||b!=null&&Number(a)!==Number(b)||!Number.isFinite(Number(a))?null:Number(a)>=1;};
const progressed=s=>tri(progress(s),'Fellowship has moved','Fellowship has no recorded progress','Check current Fellowship track progress.');
const mordor=s=>s.fellowship?.location==='Mordor Track'||s.huntContext?.onMordor===true;
const region=s=>s.fellowship?.location;
const nonFP=s=>{
 if(!region(s)||s.warriors?.fellowshipOutToSea===true)return null;
 if(region(s)==='Mordor Track')return true;
 if(s.huntContext?.onMordor===true)return null;
 const r=s.regionStatus?.[region(s)];
 if(s.expansions?.includes('kings')&&region(s)==="Helm's Deep"&&r?.owner==='shadow')return null;
 if(fpSettlements.has(region(s)))return false;
 if(['none','fortification'].includes(r?.settlementType))return true;
 if(['city','town','stronghold'].includes(r?.settlementType)){
  if(s.expansions?.includes('kings')&&region(s)==="Helm's Deep"&&r.owner==='shadow')return null;
  if(r.initialOwner==='free-peoples')return false;
  if(r.initialOwner==='shadow')return true;
 }
 if(region(s)==='The Shire')return false;
 return mappedRegions.has(region(s))||root.MusterEngine?.settlements?.[region(s)]?true:null;
};
const outside=s=>tri(nonFP(s),'Outside a Free Peoples settlement','Fellowship is in a Free Peoples settlement','Check whether the Fellowship’s current region contains a Free Peoples settlement.');
const sea=s=>tri(s.expansions?.includes('warriors')?typeof s.warriors?.fellowshipOutToSea==='boolean'?!s.warriors.fellowshipOutToSea:null:true,'Fellowship not at sea','Fellowship is at sea','Check Fellowship location.');
const siege=(s,r)=>{const v=s.regionStatus?.[r]?.siege;return v==='shadow'?true:['fp','none'].includes(v)?false:null;};
const anySiege=s=>{const strongholds=['Grey Havens','Rivendell','Woodland Realm','Lorien','Erebor',"Helm's Deep",'Minas Tirith','Dol Amroth','Mount Gundabad','Moria','Dol Guldur','Orthanc','Barad-dûr','Minas Morgul','Morannon','Umbar'];return tri(any(strongholds.map(r=>siege(s,r))),'Shadow siege recorded','No Shadow siege is recorded','Check whether a Shadow army is besieging a stronghold.');};
const controlElves=s=>tri(any(elves.map(r=>{const o=s.regionStatus?.[r]?.owner;return o==='shadow'?true:o==='free-peoples'?false:null;})),'Shadow controls an Elven stronghold','Shadow controls no Elven stronghold','Check control of Elven strongholds.');
const minas=s=>tri(siege(s,'Minas Tirith'),'Minas Tirith besieged by Shadow','Minas Tirith is not besieged by Shadow','Check the siege at Minas Tirith.');
const answerKey=die=>die?.id||'board';
const liveDie=d=>!d.used&&!d.discarded&&!d.committedAction&&!Number(d.armyMovesUsed||0);
const otherDice=(s,d)=>{if(!Array.isArray(s.dice)||s.phase!=='shadow-actions')return null;const ds=s.dice.filter(x=>x.id!==d?.id&&liveDie(x)&&!String(x.symbol).includes('Eye')&&x.kind!=='faction');return d?ds.length>0:ds.length>1?true:ds.length===0?false:null;};
// A depleted maximum reserve is conclusive; a positive range is not
// proof that every figure or location required by an Event is available.
const reserveCheck=(s,nation,types)=>{if(!root.MusterEngine||!Array.isArray(s.armies))return null;const rs=types.map(t=>root.MusterEngine.reserve(s,nation,t));return rs.every(r=>r.max===0)?false:rs.some(r=>r.min>0)?true:null;};
const untracked='Confirm the printed prerequisites, legal targets and a useful effect for this card.';
function assess(s,c,die=null){
 const yes=[],unknown=[];let blocked=null;
 function check(t){if(t.known===false)blocked=blocked||t.no;else if(t.known===true)yes.push(t.yes);else unknown.push(t.unknown);}
 function manual(reason){unknown.push(reason);}
 function reserve(nation,types){if(reserveCheck(s,nation,types)===false)blocked=blocked||'No eligible '+nation+' reinforcement remains in the tracked reserve.';}
 const n=Number(c.number),key=c.expansion+':'+c.deck;let covered=true;
 if(die&&(!liveDie(die)||!s.dice?.some(d=>d.id===die.id&&liveDie(d))))blocked='The selected die is no longer available.';
 if(c.onTable==null)manual('Check whether this card is discarded or remains on the table.');
 switch(key){
 case 'base:character':
  if(n>=1&&n<=4){yes.push('Special Hunt tile placement has no board prerequisite.');}
  else if(n>=5&&n<=8){check(outside(s));if(n!==8){check(sea(s));manual('Confirm a Hunt tile can be drawn from the physical pool.');}}
  else if(n>=9&&n<=11){check(progressed(s));if(n===10&&region(s)==='Mordor Track')blocked=blocked||'Normal region movement is unavailable on the Mordor Track.';manual(n===10?'Confirm a legal adjacent Fellowship destination.':'Confirm the Nazgûl can reach the Fellowship or the other printed effect is useful, beyond ordinary die use.');}
  else if(n===12)check(reveal(s));
  else if(n===13||n===14){check(reveal(s));manual(n===13?'Confirm a Companion remains in the Fellowship, or Gollum is its guide.':'Confirm the guide, remaining Companions and Hunt tile availability.');}
  else if(n===15)manual('Confirm the Fellowship still has a useful future Companion-casualty opportunity and the Free Peoples have a relevant card.');
  else if(n===16)manual('Confirm a future Hunt roll can benefit before this table card must leave play.');
  else if(n===17)manual('Confirm a future Moria-related Hunt or combat opportunity makes this table card useful.');
  else if(n===18){check(tri(otherDice(s,die),'Other unused Shadow dice remain','No other convertible Shadow die remains','Check which other Shadow dice remain to convert.'));manual('Confirm at least one remaining die can legally and usefully be converted to an Eye.');}
  else if(n===19)manual('Confirm a Shadow army with Nazgûl is in or adjacent to a region with a Free Peoples army.');
  else if(n===20){check(wk(s));check(anySiege(s));manual('Confirm the Witch-king is with an aggressive, legally attacking besieging army.');}
  else if(n===21){check(sar(s));if(s.cardDecks&&root.CardEngine&&!['character','strategy'].some(k=>root.CardEngine.canDraw(s,k)))blocked=blocked||'Both ordinary decks are exhausted; the table effect cannot draw an ordinary card.';}
  else if(n===22){check(sar(s));check(tri(passive(s,'Rohan'),'Rohan passive','Rohan is already active; this card would leave play','Check whether Rohan remains passive.'));}
  else if(n===23)manual('Confirm Nazgûl movement and a meaningful legal army movement or aggressive attack beyond ordinary die use.');
  else if(n===24){check(wk(s));manual('Confirm Nazgûl recruitment or movement and a legal Witch-king army effect.');}
  else covered=false;break;
 case 'base:strategy':
  switch(n){
   case 1:check(controlElves(s));manual('Confirm Elven units remain in an eligible stronghold outside siege.');break;
   case 2:check(sar(s));check(anySiege(s));manual('Confirm the besieging army contains an Isengard unit and can make an aggressive attack.');break;
   case 3:check(minas(s));manual('Confirm the required Free Peoples Leader can be removed in Minas Tirith.');break;
   case 4:check(allWar(s));if(s.fpDice===0)blocked=blocked||'Free Peoples have no unused dice.';manual('Confirm at least one unused Free Peoples Will of the West result.');break;
   case 5:check(tri(any(FP.map(x=>passive(s,x))),'At least one Free Peoples nation is passive','No passive Free Peoples nation remains','Check whether a Free Peoples nation is still passive.'));break;
   case 6:check(tri(any(FP.map(x=>{const v=war(s,x);return v==null?null:!v;})),'At least one Free Peoples nation below war','All Free Peoples nations are at war','Check Free Peoples political positions.'));manual('Confirm a qualifying Fellowship/Companion location, a political step that can be reversed and an eligible figure to eliminate.');break;
   case 7:case 8:manual('Confirm a legal multi-region move or merge, stacking, and an effect beyond the selected die’s ordinary movement.');break;
   case 9:check(allWar(s));manual('Confirm legal movement with a useful benefit beyond ordinary die use.');break;
   case 10:check(atWar(s,SH[2]));manual('Confirm a legal Umbar army and coastal target, including attack eligibility.');break;
   case 11:check(atWar(s,SH[0]));manual('Confirm figures and a legal Dunland recruitment/attack effect.');break;
   case 12:check(wk(s));manual('Confirm legal recruitment and movement, with available figures.');break;
   case 13:check(atWar(s,SH[0]));reserve(SH[0],['regular','elite']);manual('Confirm an eligible army and available Isengard reinforcement.');break;
   case 14:case 15:check(atWar(s,SH[1]));reserve(SH[1],n===15?['elite']:['regular','elite']);manual('Confirm eligible army units and available Sauron figures for the required effect.');break;
   case 16:check(sar(s));reserve(SH[0],['regular','elite']);manual('Confirm required locations and Isengard figures.');break;
   case 17:case 19:case 20:case 22:reserve(n===17?SH[2]:SH[1],n===17||n===20?['regular']:n===19?['regular','elite','nazgul']:['regular','elite']);manual('Confirm the required recruitment locations and available figures. Event recruitment is not ordinary Muster.');break;
   case 18:check(char(s,'Aragorn'));reserve(SH[1],['regular','nazgul']);manual('Confirm the required recruitment location and figures.');break;
   case 21:check(atWar(s,SH[2]));reserve(SH[2],['regular']);manual('Confirm eligible locations and available Southrons & Easterlings figures.');break;
   case 23:check(allWar(s));manual('Confirm eligible locations, figures and an effect beyond ordinary Muster.');break;
   case 24:check(atWar(s,SH[1]));reserve(SH[1],['regular']);manual('Confirm eligible locations and available Sauron figures.');break;
   default:covered=false;
  }break;
 case 'lords:character':
  if(n===17){const b=s.lords?.balrog;check(tri(b?.status==='in-play'?true:['not-in-play','removed','eliminated'].includes(b?.status)?false:null,'Balrog in play','Balrog is not in play','Check whether the Balrog is in play.'));manual(b?.active===false?'Confirm Balrog activation is legal and not redundant with the selected die.':'Confirm a useful legal Balrog move or aggressive army attack beyond ordinary die use.');}
  else if(n===25)manual('Confirm Sméagol is the Fellowship guide and the table effect can be used.');
  else if(n===26)manual('Confirm the printed Elven Ring conditions and a useful table effect.');
  else if(n===27)manual('Confirm the specific Fellowship and Mordor-entry conditions.');
  else if(n===28){check(wk(s));manual('Confirm the required Witch-king version, Fellowship guide and table-effect conditions.');}
  else covered=false;break;
 case 'lords:strategy':manual('Confirm the expansion-specific army, figure and movement/attack prerequisites.');break;
 case 'kings:character':
  if(n===26){
   const sovereigns=Object.values(s.kings?.sovereigns||{});
   if(sovereigns.length&&!sovereigns.some(v=>v.status==='unawakened'))blocked='No unawakened, uncorrupted Sovereign remains.';
   if(s.phase==='shadow-actions'&&s.eyeActivation&&Number(s.eyeActivation.moved||0)<1)blocked='No rolled Eye remains for this Event’s tile draw.';
   manual('Check a qualifying Sovereign in or next to a Nazgûl region (including the Witch-king). The Event is separate from the normal Eye action.');
  }else if(n===25)manual('Check whether the table restriction on awakening and removing Sovereign corruption will be useful.');
  else manual('Check the edition-specific Sovereign condition.');
  break;
 case 'kings:strategy':
  if(n===1){const elves=controlElves(s),recorded=Object.values(s.kings?.sovereigns||{}),corrupted=recorded.length?recorded.some(v=>v.status==='corrupted'):null;check(tri(any([elves.known,corrupted]),'An Elven stronghold is controlled or a Sovereign corrupted','Neither prerequisite is recorded','Check Elven stronghold ownership or corrupted Sovereigns.'));manual('Check Elven armies outside siege; two corrupted Sovereigns improve the hit threshold.');}
  else if(n===3){const v=s.kings?.sovereigns?.Denethor;if(v?.status==='awakened')blocked='Denethor is awakened.';manual('Confirm the Minas Tirith / Denethor region table effect is eligible and useful.');}
  else if(n===25)manual('Check whether a later Muster-to-Event conversion will be useful.');
  else manual('Confirm the specific Kings version conditions shown in the effect guide.');
  break;
 case 'warriors:character':case 'warriors:strategy':manual('Confirm the Warriors replacement card’s faction and printed effect conditions.');break;
 case 'warriors:faction':
  if([3,4,5,8,9].includes(n)&&c.faction){const f=s.warriors?.factions?.[c.faction];check(tri(typeof f?.inPlay==='boolean'?f.inPlay:null,c.faction+' in play',c.faction+' is not in play; no eligible faction effect','Check whether '+c.faction+' is in play.'));}
  manual('Confirm the faction-specific figures, targets and useful printed effect.');break;
 default:covered=false;
 }
 if(!covered)manual(untracked);
 // A known prerequisite is never overridden by a manual confirmation.
 const status=blocked?'blocked':unknown.length?'needs-confirmation':'ready';
 return {status,reason:blocked||unknown.join(' ')||'Tracked prerequisites satisfied; the effect is available.',verified:yes,unresolved:unknown};
}
// Exact snapshot is compacted to two independent hashes. No UI state or answers
// enter the key, so render/save/reload cannot invalidate an unchanged answer.
function fingerprint(s,c){
 const fields=['turn','phase','strategy','expansions','fellowship','huntContext','hunt','corruptionPoints','politicalStatus','characters','extraDice','armies','regionStatus','warriors','lords','kings','dice','fpDice','fpActions','shadowActions','battles','activeBattle'];
 const text=JSON.stringify([fields.map(k=>s[k]??null),s.cards?.map(x=>x.id),s.cardDecks?.table?.map(x=>x.id),s.cardDecks?.discarded,s.cardDecks?.remaining,s.cardDecks?.physicalExhausted,c.id,c.onTable,c.symbol,c.faction]);
 let a=2166136261,b=5381;for(let i=0;i<text.length;i++){a=Math.imul(a^text.charCodeAt(i),16777619);b=Math.imul(b,33)^text.charCodeAt(i);}return text.length+':'+(a>>>0).toString(36)+':'+(b>>>0).toString(36);
}
function effective(s,c,die=null){
 const a=assess(s,c,die);if(a.status==='blocked'||!c.eventAssessment||!Object.keys(c.eventAssessment).length)return a;
 const sig=fingerprint(s,c),answers=c.eventAssessment||{},exact=answers[answerKey(die)],board=answers.board;
 const selected=exact?.snapshot===sig?exact:board?.snapshot===sig&&(board.value===false||!die||die.symbol==='Event'&&c.id!=='base:character:18')?board:null;
 if(selected?.value===false)return {...a,status:'blocked',reason:'Player confirmed no legal or useful effect for this board state.',manual:true};
 if(selected?.value===true&&a.status==='needs-confirmation')return {...a,status:'ready',reason:'Player confirmed the remaining physical conditions.',manual:true};
 return a;
}
function answer(s,c,die,value){if(value===true&&assess(s,c,die).status==='blocked')return false;const sig=fingerprint(s,c);c.eventAssessment=Object.fromEntries(Object.entries(c.eventAssessment||{}).filter(([,a])=>a.snapshot===sig));c.eventAssessment[answerKey(die)]={snapshot:sig,value:!!value};return true;}
function clear(c){delete c.eventAssessment;}
root.EventPlayability={assess,effective,answer,clear,fingerprint};
})(typeof window!=='undefined'?window:globalThis);
