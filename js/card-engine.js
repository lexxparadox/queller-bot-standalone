(function(g){'use strict';
const decks=['character','strategy','faction'],catalog=g.CardCatalog;
const clone=x=>JSON.parse(JSON.stringify(x));
const pref=(c,strategy)=>{const symbol=c.symbol||((c.type!=='faction')?c.type:null);if(symbol==null)return c.type==='faction'?c.preferred??null:null;return strategy==='Corruption'?symbol==='character':['army','muster'].includes(symbol);};
const hand=(s,deck)=>s.cards.filter(c=>(c.deck==='faction'||c.type==='faction')===(deck==='faction'));
const limits=s=>({ordinary:6,faction:4});
const overflow=s=>[{deck:'ordinary',count:Math.max(0,hand(s,'ordinary').length-6)},{deck:'faction',count:Math.max(0,hand(s,'faction').length-4)}].filter(x=>x.count);
const shuffle=(a,rng)=>{a=a.slice();for(let i=a.length-1;i>0;i--){let j=Math.floor(rng()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;};
const factionIds=d=>new Set(d.catalog.filter(c=>c.deck==='faction').map(c=>c.id));
const physicalAvailable=(s,deck)=>{const d=s.cardDecks,used=new Set([...s.cards.map(c=>c.id),...d.table.map(c=>c.id),...d.discarded]);return d.catalog.filter(c=>c.deck===deck&&!used.has(c.id));};
function canDraw(s,deck){const d=s.cardDecks;if(!d||!decks.includes(deck)||deck==='faction'&&!s.expansions.includes('warriors'))return false;if(deck==='faction'){const discard=d.discarded.some(id=>factionIds(d).has(id));return discard||(d.mode==='virtual'?d.remaining.faction.length>0:physicalAvailable(s,'faction').length>0);}return d.mode==='virtual'?d.remaining[deck].length>0:!(d.physicalExhausted||[]).includes(deck)&&physicalAvailable(s,deck).length>0;}
// A Faction deck is renewed from its OWN discarded cards as soon as its last card
// is drawn. If every card is held/on-table, the first later discard makes it usable.
function recycleFaction(s,rng=Math.random,reason='Faction deck exhausted'){
 const d=s.cardDecks;if(!d||!s.expansions.includes('warriors'))return false;
 if(d.mode==='virtual'?d.remaining.faction.length:physicalAvailable(s,'faction').length)return false;
 const ids=factionIds(d),recycled=d.discarded.filter(id=>ids.has(id));if(!recycled.length)return false;
 d.discarded=d.discarded.filter(id=>!ids.has(id));
 if(d.mode==='virtual')d.remaining.faction=shuffle(recycled,rng);
 d.physicalExhausted=(d.physicalExhausted||[]).filter(k=>k!=='faction');
 d.factionCycles=(Number(d.factionCycles)||0)+1;
 d.factionRecycleLog=d.factionRecycleLog||[];d.factionRecycleLog.push({turn:s.turn,cycle:d.factionCycles,count:recycled.length,reason});
 return true;
}
function initialise(s,mode,extra=[],rng=Math.random){
 if(s.cardDecks)throw Error('Decks already initialized.');
 if(mode!=='virtual'&&mode!=='physical')throw Error('Choose virtual or physical decks.');
 const m=catalog.manifest(s.expansions||[],extra);if(m.problems.length)throw Error(m.problems.join('\n'));
 if((s.cards||[]).length)throw Error('Cannot replace an existing hand.');
 s.cards=[];s.cardDecks={version:2,catalogRevision:catalog.revision,mode,expansions:[...(s.expansions||[])],catalog:m.cards,remaining:Object.fromEntries(decks.map(d=>[d,mode==='virtual'?shuffle(m.cards.filter(c=>c.deck===d).map(c=>c.id),rng):[]])),discarded:[],table:[],drawLog:[],lastTurnDraw:0,required:[],physicalExhausted:[],factionCycles:0,factionRecycleLog:[]};return s.cardDecks;
}
function draw(s,deck,reason='Card draw',rng=Math.random){
 const d=s.cardDecks;if(!d||d.mode!=='virtual'||!decks.includes(deck))throw Error('No virtual deck available.');
 if(deck==='faction')recycleFaction(s,rng);
 const id=d.remaining[deck][0];if(!id)return null;
 const c=d.catalog.find(x=>x.id===id);if(!c||c.deck!==deck)throw Error('Unknown deck identifier.');
 if(s.cards.some(x=>x.id===id)||d.discarded.includes(id)||d.table.some(x=>x.id===id))throw Error('Card already in another zone.');
 d.remaining[deck].shift();const card={...clone(c),preferred:pref(c,s.strategy),playable:null,eventAssessment:null,combatPlayable:c.deck==='faction'?false:null};
 s.cards.push(card);d.drawLog.push({turn:s.turn,deck,id,reason});
 if(deck==='faction')recycleFaction(s,rng);return card;
}
function beginTurn(s){
 const d=s.cardDecks;if(!d||d.lastTurnDraw===s.turn)return [];if(d.lastTurnDraw>s.turn)throw Error('Turn has already been drawn.');
 d.lastTurnDraw=s.turn;s.cards.forEach(c=>{c.playable=null;delete c.eventAssessment;c.combatPlayable=c.deck==='faction'?false:null;c.preferred=pref(c,s.strategy);});
 const eligible=decks.filter(k=>k!=='faction'||s.expansions.includes('warriors'));
 if(d.mode==='physical'){recycleFaction(s);d.required=eligible.filter(k=>canDraw(s,k));return [];}
 return eligible.map(x=>draw(s,x,'Start of turn')).filter(Boolean);
}
function recordPhysical(s,c,reason='Physical draw'){
 const d=s.cardDecks;if(d?.mode!=='physical'||!decks.includes(c.deck)||c.deck==='faction'&&!s.expansions.includes('warriors')||c.deck!=='faction'&&(d.physicalExhausted||[]).includes(c.deck))throw Error('Invalid physical deck.');
 if(c.deck==='faction')recycleFaction(s);
 if(s.cards.some(x=>x.id===c.id)||d.discarded.includes(c.id)||d.table.some(x=>x.id===c.id))throw Error('This card is already recorded.');
 const known=d.catalog.find(x=>x.id===c.id);if(!known)throw Error('Card ID is not in the enabled catalogue. Check the expansion and deck.');
 const card={...clone(known),preferred:pref(known,s.strategy),playable:null,eventAssessment:null,combatPlayable:known.deck==='faction'?false:null};s.cards.push(card);
 d.drawLog.push({turn:s.turn,deck:known.deck,id:c.id,reason});const i=d.required.indexOf(known.deck);if(i>=0)d.required.splice(i,1);
 if(known.deck==='faction')recycleFaction(s);return card;
}
function move(s,id,to,rng=Math.random){const d=s.cardDecks;if(!d||!['discard','table'].includes(to))throw Error('Invalid destination.');const i=s.cards.findIndex(c=>c.id===id);if(i<0)throw Error('Card is not in hand.');const c=s.cards[i];s.cards.splice(i,1);if(to==='table')d.table.push(clone(c));else{d.discarded.push(id);if(c.deck==='faction')recycleFaction(s,rng);}return c;}
function tableDiscard(s,id,rng=Math.random){const d=s.cardDecks,i=d.table.findIndex(c=>c.id===id);if(i<0)throw Error('Card is not on table.');const c=d.table.splice(i,1)[0];d.discarded.push(id);if(c.deck==='faction')recycleFaction(s,rng);}
function rank(s,deck){
 const selection=g.EventSelection;
 if(selection){
  const cs=hand(s,deck),faction=deck==='faction',bool=(v,upper)=>typeof v==='boolean'?Number(v):upper?1:0;
  const compare=(a,b)=>{for(let i=0;i<a.length;i++){const d=a[i]-b[i];if(d)return d;}return 0;};
  const rankAt=(c,upper)=>[...(faction?[typeof c.faction==='string'?Number(!!c.faction):upper?1:0,c.faction?bool(s.warriors?.factions?.[c.faction]?.inPlay,upper):0]:[]),bool(pref(c,s.strategy),upper),bool(c.fellowshipRevealed,upper),bool(c.id==='warriors:faction:11'?true:c.addsHuntTile,upper),...(faction?[]:[selection.initiative(c)==null?(upper?0:-99):-selection.initiative(c)])];
  const sorted=cs.slice().sort((a,b)=>compare(rankAt(a,false),rankAt(b,false))||a.id.localeCompare(b.id));
  if(!sorted.length)return {cards:sorted,complete:true};
  const bestUpper=cs.map(c=>rankAt(c,true)).sort(compare)[0],possible=sorted.filter(c=>compare(rankAt(c,false),bestUpper)<=0);
  const exact=possible.every(c=>compare(rankAt(c,false),rankAt(c,true))===0);
  const winner=possible.length===1?possible[0]:exact?selection.roll(s,null,'discard-'+deck,possible.filter(c=>compare(rankAt(c,false),rankAt(possible[0],false))===0)):possible[0];
  return {cards:winner?[winner,...sorted.filter(c=>c.id!==winner.id)]:sorted,complete:possible.length===1||exact,tie:exact?possible.length:0};
 }
 const cs=hand(s,deck),faction=deck==='faction';
 const score=c=>[...(faction?[c.faction?1:0,c.faction&&s.warriors?.factions?.[c.faction]?.inPlay?1:0]:[]),pref(c,s.strategy)===true?1:0,c.fellowshipRevealed===true?1:0,c.addsHuntTile===true?1:0,...(faction?[]:[Number.isFinite(c.initiative)?-c.initiative:0])];
 const sorted=cs.slice().sort((a,b)=>{const x=score(a),y=score(b),i=x.findIndex((n,i)=>n!==y[i]);return i<0?0:x[i]-y[i];});
 const complete=cs.every(c=>pref(c,s.strategy)!==null&&typeof c.fellowshipRevealed==='boolean'&&typeof c.addsHuntTile==='boolean'&&(faction?typeof c.faction==='string':Number.isFinite(c.initiative)));
 return {cards:sorted,complete};
}
function preferredDeck(s){const d=s.cardDecks;const first=s.strategy==='Corruption'?'character':'strategy';if(!d)return first;const other=first==='character'?'strategy':'character';return canDraw(s,first)?first:canDraw(s,other)?other:null;}
function verify(s){
 const d=s.cardDecks;if(!d)return true;
 if(!['virtual','physical'].includes(d.mode)||!Array.isArray(d.catalog)||!Array.isArray(d.discarded)||!Array.isArray(d.table)||!Array.isArray(d.required)||!Array.isArray(s.cards)||!decks.every(k=>Array.isArray(d.remaining?.[k])))return false;
 if(d.tableEffectLog!=null&&!Array.isArray(d.tableEffectLog))return false;
 if(d.tablePending!=null){const p=d.tablePending;if(typeof p.origin!=='string'||!decks.includes(p.deck)||p.question!=null&&typeof p.question!=='string'||!d.pendingRoute||!s.dice?.some(die=>die.used&&s.turn+':'+die.id===p.origin))return false;}
 if(d.pendingEffect!=null){const p=d.pendingEffect;if(typeof p.origin!=='string'||typeof p.cardId!=='string'||!d.pendingRoute||!s.dice?.some(die=>die.used&&s.turn+':'+die.id===p.origin))return false;}
 const lookup=new Map(d.catalog.map(c=>[c.id,c]));if(lookup.size!==d.catalog.length)return false;
 if(decks.some(k=>d.remaining[k].some(id=>lookup.get(id)?.deck!==k)))return false;
 const ids=[...decks.flatMap(k=>d.remaining[k]),...s.cards.map(c=>c.id),...d.table.map(c=>c.id),...d.discarded];
 return new Set(ids).size===ids.length&&ids.every(id=>lookup.has(id))&&[...s.cards,...d.table].every(c=>lookup.get(c.id)?.deck===c.deck)&&(d.mode!=='virtual'||ids.length===d.catalog.length);
}
// Upgrade metadata only for established card IDs. Never rebuild a virtual
// deck or reset turn, draw history, table, discard or hand.
function migrate(s,rng=Math.random){
 const d=s.cardDecks;if(!d||d.catalogRevision===catalog.revision)return false;
 if(!verify(s))return false;
 const fresh=catalog.known(s.expansions||[]),byId=new Map(fresh.map(c=>[c.id,c]));
 const oldIds=new Set(d.catalog.map(c=>c.id));
 const update=(c,authoritative)=>{if(!authoritative)return c;
  const revised={...c,...authoritative};
  // Previously recorded decisions/physical status stay intact. Unknown new
  // catalogue fields do not erase manually established metadata.
  for(const k of ['initiative','fellowshipRevealed','addsHuntTile','onTable','factionEffect','faction'])if(authoritative[k]==null&&c[k]!=null)revised[k]=c[k];
  revised.playable=c.playable??null;revised.combatPlayable=revised.deck==='faction'?false:c.combatPlayable??null;
  revised.preferred=pref(revised,s.strategy);
  return revised;
 };
 d.catalog=d.catalog.map(c=>({...update(c,byId.get(c.id)),playable:null,eventAssessment:null,combatPlayable:c.deck==='faction'?false:null}));
 if(d.mode==='physical'){for(const c of fresh)if(!oldIds.has(c.id))d.catalog.push(clone(c));}
 s.cards=s.cards.map(c=>update(c,byId.get(c.id)));d.table=d.table.map(c=>update(c,byId.get(c.id)));
 const standardIds=new Set(fresh.map(c=>c.id));const savedIds=new Set(d.catalog.map(c=>c.id));
 const legacy=[...savedIds].filter(id=>!standardIds.has(id));const missing=[...standardIds].filter(id=>!savedIds.has(id));
 d.catalogNotice=legacy.length||missing.length?'This save retains its earlier custom deck identifiers. Start a new game to use the complete verified standard catalogue.':null;
 d.version=2;d.catalogRevision=catalog.revision;d.factionCycles=Number(d.factionCycles)||0;d.factionRecycleLog=d.factionRecycleLog||[];
 d.physicalExhausted=(d.physicalExhausted||[]).filter(k=>k!=='faction');
 recycleFaction(s,rng,'v1.34 rule correction');
 return true;
}
g.CardEngine={decks,initialise,beginTurn,draw,recordPhysical,move,tableDiscard,hand,limits,overflow,pref,rank,preferredDeck,canDraw,physicalAvailable,recycleFaction,migrate,verify};
})(window);
