// Ongoing Shadow Event effects: concise physical-play reminders and verified
// state transitions, not a replacement for the player's physical resolution.
(function(g){'use strict';
const O='base:character:21', SPEAR='chief-spear-of-terror', city='The Fellowship has actually declared in an unconquered Free Peoples city or stronghold (not merely occupied it).';
const entries={
 'base:character:15':{summary:'A Fellowship Companion casualty may also cost the Free Peoples a Character card.',trigger:'Has a Companion just been taken as a Fellowship casualty, and have you resolved the permitted Free Peoples Character-card discard?',expiry:city},
 'base:character:16':{summary:'Before a Hunt roll, use this card to improve the roll and re-rolls.',trigger:'Is a Hunt roll about to be made, and have you elected to discard this card for its Hunt modifier?',consume:true,expiry:city},
 'base:character:17':{summary:'Extra Hunt tile when a declaration or reveal involves Moria; alternatively available in the combat workflow.',trigger:'Has the Fellowship been declared or revealed into, out of, or through Moria, and have you resolved the extra tile according to the printed effect?',consume:true},
 [O]:{summary:'After a qualifying Event die card play, draw one extra Event card.',expiry:'Saruman was eliminated, or the Free Peoples paid the printed die / Ring cost to remove the card.'},
 'base:character:22':{summary:'Restricts activation of Rohan to the specific permitted causes.',expiry:'Rohan has been activated, or Saruman was eliminated.'},
 'base:strategy:3':{summary:'Free Peoples Combat cards are barred in battles at Minas Tirith.',expiry:'The Free Peoples paid Will of the West, or the permitted action die with Gandalf or Aragorn in Minas Tirith.'},
 'base:strategy:5':{summary:'A passive Free Peoples nation cannot advance via a Muster die.',expiry:'A Free Peoples nation advanced politically because of an attack or a Companion ability (not merely activation).'},
 'kings:strategy:3':{summary:'Free Peoples Combat cards are barred at Minas Tirith and at non-Awakened Denethor’s region.',expiry:'The Free Peoples paid the printed removal cost (including the Boromir alternative where eligible).'},
 'kings:strategy:5':{summary:'Restricts passive-nation Muster advances and ordinary Muster awakening of Sovereigns; a Ruler die is not restricted in the same way.',expiry:'A Free Peoples nation advanced because of an attack or a Companion ability, or the printed Kings variant removal condition has been met.'},
 'lords:character:25':{summary:'A Sméagol tile drawn during the Hunt may enable direct Corruption.',trigger:'Was a Sméagol tile just drawn during the Hunt while Sméagol was guide? Apply 2 direct Corruption and discard this card or a Character Event card from hand.',choice:true,expiry:'Sméagol has left the Fellowship.'},
 'lords:character:26':{summary:'A Free Peoples Keeper Eye may permit changing one rolled Shadow die.',trigger:'Did the Keeper Eye qualify this turn, and have you physically applied the permitted single change to a rolled Shadow die?',once:true,expiry:'The Free Peoples paid the printed die / Ring cost to remove this card.'},
 'lords:character:27':{summary:'Declaration or reveal involving an unconquered Shadow stronghold can cause an additional Hunt effect.',trigger:'Did the Fellowship declaration or reveal meet the printed stronghold condition, and have you resolved the extra Hunt tile and its required card disposition?',choice:true},
 'lords:character:28':{summary:'Qualifying Character results go into the Hunt Box; they are not Sovereign-corruption Eyes.',trigger:'Has a qualifying Character result been used while the card remained in play, and have you placed it separately in the physical Hunt Box?',expiry:'Witch-king eliminated, Gollum became guide, or Fellowship actually declared in an unconquered Free Peoples stronghold.'},
 'warriors:character:1':{summary:'Blocks Ent and Eagle faction Event and Call to Battle cards; existing effects and Dead Men are unaffected.',expiry:'The printed removal condition has been met.'},
 'warriors:strategy:10':{summary:'Protects Shadow-controlled strongholds from Free Peoples faction attacks; ordinary army attacks are unaffected.',expiry:'The Free Peoples paid the printed removal cost.'},
 'kings:character:25':{summary:'Prevents Sovereign awakening and removal of Sovereign Corruption.',expiry:'The printed Companion / non-Corrupted Sovereign removal condition has been met.'},
 'kings:strategy:25':{summary:'Once per turn, may use a Muster result as an Event result.',trigger:'Have you resolved the permitted Muster-as-Event use and reconciled the action in the app? Do not spend a second die.',once:true,expiry:'The printed removal condition has been met.'},
 'warriors:faction:3':{summary:'May inflict Hunt damage on an eligible Fellowship by sacrificing a Corsair.',trigger:'Is the Fellowship at sea or in an eligible region, and have you resolved the printed Corsair sacrifice and Hunt damage?',once:true,expiry:'The printed removal condition has been met.'},
 'warriors:faction:10':{summary:'Dunlendings can enable Hunt re-rolls and specified combat/casualty effects while in play.',expiry:'The printed removal condition has been met.'},
 'warriors:faction:14':{summary:'Spiders can enable Hunt re-rolls and count towards the army stacking limit.',expiry:'The Free Peoples removed this card with the permitted result or Event.'}
};
const engine=()=>g.CardEngine, data=s=>s.cardDecks, log=s=>data(s)?.tableEffectLog||[];
function addLog(s,entry){const d=data(s);d.tableEffectLog=d.tableEffectLog||[];d.tableEffectLog.push({turn:s.turn,...entry});}
const removed=(s,n)=>s.characters?.[n]?.status==='removed';
function due(s,id){
 if((id===O||id==='base:character:22')&&removed(s,'Saruman'))return 'Saruman is recorded as removed.';
 if(id==='base:character:22'&&(s.politicalStatus?.Rohan?.status==='active'||Number(s.politicalStatus?.Rohan?.position)===3))return 'Rohan is recorded as active.';
 if(id==='lords:character:28'&&removed(s,'Witch-king'))return 'The Witch-king is recorded as removed.';
 return null;
}
function assess(s,c){
 const def=entries[c.id]||{summary:'Physical effect not independently verified. Follow the card and record when it leaves play.'};
 const expiry=due(s,c.id),used=!!def.once&&log(s).some(x=>x.turn===s.turn&&x.cardId===c.id&&x.kind==='trigger');
 return {...def,expiryDue:expiry,used,canTrigger:!!def.trigger&&!expiry&&!used};
}
function attention(s){return (data(s)?.table||[]).filter(c=>due(s,c.id));}
function token(s,c,kind){return JSON.stringify([s.turn,c.id,kind,log(s).length,s.phase,s.fpActions?.length,s.dice?.map(d=>[d.id,d.used,d.symbol]),due(s,c.id),s.fellowship?.location,s.fellowship?.revealed]);}
function open(s,id,kind){const c=data(s)?.table.find(x=>x.id===id);if(!c)return null;const a=assess(s,c);if(kind==='trigger'&&!a.canTrigger)return null;if(!['trigger','expiry'].includes(kind))return null;return {cardId:id,kind,token:token(s,c,kind)};}
function confirmEffect(s,request,disposition){
 const c=data(s)?.table.find(x=>x.id===request?.cardId);if(!c||request.token!==token(s,c,request.kind))return false;
 const a=assess(s,c);if(request.kind==='trigger'&&!a.canTrigger||!['trigger','expiry'].includes(request.kind))return false;
 if(request.kind==='trigger'&&c.id==='lords:character:25'){
  if(disposition!=='discard'){
   const id=typeof disposition==='string'&&disposition.startsWith('hand:')?disposition.slice(5):null;
   if(!id||!s.cards.some(h=>h.id===id&&h.deck==='character'))return false;
   engine().move(s,id,'discard');
   addLog(s,{cardId:c.id,kind:request.kind,disposition:'keep',costCardId:id,reason:'Physical effect confirmed'});
   return true;
  }
 }
 if(request.kind==='trigger'&&a.choice&&!['keep','discard'].includes(disposition))return false;
 const discard=request.kind==='expiry'||a.consume||a.choice&&disposition==='discard';
 if(discard)engine().tableDiscard(s,c.id);
 addLog(s,{cardId:c.id,kind:request.kind,disposition:discard?'discard':'keep',reason:request.kind==='expiry'?(a.expiryDue||'Physical removal confirmed'):'Physical effect confirmed'});
 return true;
}
function pending(s){return data(s)?.tablePending||null;}
function bonusDeck(s){return engine().preferredDeck(s)||(engine().canDraw(s,'faction')?'faction':null);}
function finishBonus(s,kind,id){const p=pending(s);if(!p)return false;addLog(s,{cardId:p.source||O,kind,origin:p.origin,drawnId:id||null,deck:p.deck});data(s).tablePending=null;return true;}
function nextDeck(s){const p=pending(s);if(!p)return null;p.deck=p.source===SPEAR?(engine().canDraw(s,'character')?'character':null):bonusDeck(s);if(!p.deck)finishBonus(s,'bonus-exhausted');return p.deck;}
function performVirtual(s){const p=pending(s);if(!p||p.question||data(s).mode!=='virtual')return false;if(!p.deck&&!nextDeck(s))return true;const c=engine().draw(s,p.deck,p.source===SPEAR?'Spear of Terror':'Table effect: Palantír of Orthanc');if(!c){nextDeck(s);return false;}return finishBonus(s,'bonus-draw',c.id);}
function spearEligible(s,die,c){
 const wk=s.characters?.['Witch-king'];
 return !!(s.expansions.includes('lords')&&wk?.variant==='chief'&&wk.status==='in-play'&&wk.location&&wk.location===s.fellowship?.location&&c?.deck==='character'&&die&&!die.used&&engine().canDraw(s,'character'));
}
function eventPlayed(s,die,c,alreadyInPlay,skipSpear=false){
 const d=data(s);if(!d||!die||!c||die.used)return false;
 if(!skipSpear&&spearEligible(s,die,c)){
  const origin=s.turn+':'+die.id;if(pending(s)||log(s).some(x=>x.origin===origin))return false;
  d.tablePending={origin,deck:'character',question:null,source:SPEAR};d.pendingEffect={origin,cardId:c.id,name:c.name};if(d.mode==='virtual')performVirtual(s);return true;
 }
 if(die.symbol!=='Event'||!['standard','ruler'].includes(die.kind||'standard')||die.conversion?.type==='wild')return false;
 const palace=d.table.some(x=>x.id===O);if(!palace||removed(s,'Saruman'))return false;
 const origin=s.turn+':'+die.id;if(pending(s)||log(s).some(x=>x.origin===origin))return false;
 // The supplied clarification explicitly limits the Chief's overlapping draw
 // to one. Ask only when that variant may overlap, or the Palantír was just played.
 const wk=s.characters?.['Witch-king'];
 const overlap=s.expansions.includes('lords')&&c.deck==='character'&&wk?.status==='in-play'&&wk.variant!=='black-captain'&&(!wk.location||!s.fellowship?.location||wk.location===s.fellowship.location);
 const question=!alreadyInPlay?'The Palantír has just entered play. Confirm whether its bonus applies to this card play.':overlap?'If the Chief of the Ringwraiths already used Spear of Terror for this action, do not draw again. Does the Palantír supply the one extra draw instead?':null;
 d.tablePending={origin,deck:bonusDeck(s),question};if(!d.tablePending.deck){finishBonus(s,'bonus-exhausted');return true;}
 if(!question&&d.mode==='virtual')performVirtual(s);
 return true;
}
function answerBonus(s,origin,yes){const p=pending(s);if(!p||p.origin!==origin||!p.question)return false;if(!yes)return finishBonus(s,'bonus-not-applied');p.question=null;if(data(s).mode==='virtual')performVirtual(s);return true;}
function recordBonus(s,origin,c){const p=pending(s);if(!p||p.origin!==origin||p.question||p.deck!==c?.deck||data(s).mode!=='physical')return false;engine().recordPhysical(s,c,p.source===SPEAR?'Spear of Terror':'Table effect: Palantír of Orthanc');return finishBonus(s,'bonus-draw',c.id);}
function exhausted(s,origin){const p=pending(s);if(!p||p.origin!==origin||p.question||data(s).mode!=='physical')return false;if(p.deck==='faction'&&engine().canDraw(s,'faction'))return false;if(p.deck!=='faction')data(s).physicalExhausted=[...new Set([...(data(s).physicalExhausted||[]),p.deck])];nextDeck(s);return true;}
g.TableEffects={entries,assess,attention,open,confirmEffect,pending,eventPlayed,spearEligible,answerBonus,recordBonus,exhausted,performVirtual};
})(window);
