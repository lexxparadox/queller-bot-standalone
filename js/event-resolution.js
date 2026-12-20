// Compact, original play instructions based on the supplied card references.
// Effects with untracked choices are reconciled against the physical board.
(function(g){'use strict';
const I='Isengard',S='Sauron',E='Southrons & Easterlings';
const C=[
 ['tile','Set aside the special Hunt tile (die icon, stop).'],
 ['tile','Set aside the special Hunt tile (Eye, reveal, stop).'],
 ['tile','Set aside the special Hunt tile (3, stop).'],
 ['tile','Set aside the special Hunt tile (1, reveal, stop).'],
 ['hunt','Draw a Hunt tile. Ignore an Eye or a Free Peoples special tile; otherwise resolve a successful Hunt.'],
 ['hunt','Draw a Hunt tile. Ignore an Eye or a Free Peoples special tile. Otherwise apply Hunt damage directly to the Ring; do not reduce damage beforehand.'],
 ['hunt','Draw a Hunt tile. Ignore an Eye or a Free Peoples special tile. Otherwise resolve the Hunt, taking a random Companion casualty first if one remains.'],
 ['candles','Roll three dice: each 4+ gives one Corruption (only 6s if Gollum guides).'],
 ['manual','Move any number of Nazgûl; if at least one ends in the Fellowship region, reveal the Fellowship.'],
 ['weather','Move the Fellowship to a legal adjacent region; no ordinary Fellowship advance.'],
 ['manual','Move any number of Nazgûl. If one is with the Fellowship after movement, choose a Hunt roll or discard a Free Peoples Character Event already on the table.'],
 ['wound','Increase Fellowship Corruption by two if currently 0–3; otherwise by one.'],
 ['hunt','Draw a random Companion. The Free Peoples chooses elimination or Corruption equal to that Companion’s level. If Gollum guides, add one Corruption instead.'],
 ['hunt','Draw a Hunt tile; ignore Eyes and Free Peoples special tiles. Separate the indicated number of Companions, ignoring reveal/stop. If Gollum guides, add one Corruption instead.'],
 ['table','Place beside the board. On a Companion casualty, the Shadow can discard a Free Peoples Character card; remove this card on an eligible Fellowship declaration.'],
 ['table','Place beside the board. Discard before a Hunt roll to add +1 to the roll and re-rolls; remove on an eligible Fellowship declaration.'],
 ['table','Place beside the board. Discard for the extra Hunt tile on eligible Moria movement or to use its Combat effect.'],
 ['eyes','Choose up to three other unused Shadow Action dice; turn them into Eyes and place them in the Hunt Box.'],
 ['manual','Choose an eligible Nazgûl army beside or sharing a region with a Free Peoples army. Roll up to five dice, one per eligible Nazgûl; 5+ causes a hit. Reconcile the defender’s casualties.'],
 ['manual','Attack the stronghold besieged by the Witch-king’s army, with three rounds instead of one. No Free Peoples Combat card in round one unless a Companion participates.'],
 ['table','Place beside the board. Eligible Event-die card plays grant an extra draw until the card is removed.'],
 ['table','Place beside the board. Restrict Rohan activation to the permitted Companion, Fellowship declaration or attack conditions.'],
 ['manual','Move any number of Nazgûl, then move two armies containing Nazgûl or attack with one such army.'],
 ['manual','Recruit two Nazgûl with the Witch-king or move Nazgûl; then optionally move or attack with the Witch-king’s army.']
];
const A=[
 ['manual','For each Elven stronghold region not besieged, roll once per Elven army unit (max five). A 6 causes one hit there.'],
 ['manual','Attack a stronghold besieged by an Isengard army. Three combat rounds instead of one; no Free Peoples Combat card in round one unless a Companion is present.'],
 ['denethor','Eliminate one ordinary Free Peoples Leader at Minas Tirith, then place the card beside the board to block Free Peoples Combat cards there.'],
 ['will','Discard every unused Free Peoples Will of the West result.'],
 ['table','Place beside the board. Passive Free Peoples nations cannot advance with Muster until the printed removal condition occurs.'],
 ['manual','Choose the eligible Free Peoples nation containing the Fellowship or a Companion; move its political counter back one step. The Free Peoples removes one Leader or army unit of that nation.'],
 ['manual','Move one Shadow army up to three regions, finishing with another unbesieged Shadow army. Use legal free routes and do not pick up or leave units en route.'],
 ['manual','Move two Shadow armies up to two regions each, ending with other unbesieged Shadow armies. No en-route unit pickup or drop-off.'],
 ['manual','Move up to four distinct Shadow armies one region each.'],
 ['manual','Transport a Shadow army from Umbar to a Gondor coastal region. Reconcile stacking and fight if the destination contains enemy troops.'],
 ['manual','Recruit two Isengard Regulars in a free region adjacent to North or South Dunland. Optionally move up to four Isengard units from those two settlements there.'],
 ['recruit','Move the Witch-king to Angmar and recruit two Sauron Regulars and one Elite there.'],
 ['recruit','Choose a Shadow army region. Add one Isengard Regular or Elite.'],
 ['recruit','Choose a Shadow army region. Add one Sauron Regular or Elite.'],
 ['upgrade','Replace two Sauron Regulars with two Elites at legal locations on the board.'],
 ['recruit','Recruit two Isengard Regulars in each Dunland settlement and two Isengard units (Regular or Elite) at Orthanc.'],
 ['recruit','Choose three distinct Southrons & Easterlings settlements; recruit two Regulars at each.'],
 ['recruit','Recruit five Sauron Regulars and one Nazgûl at Minas Morgul.'],
 ['recruit','At either Mount Gram or Moria, recruit two Sauron Regular/Elite units plus a Nazgûl.'],
 ['recruit','Recruit three Sauron Regulars in Dol Guldur and three in Mount Gundabad.'],
 ['recruit','Recruit five Southrons & Easterlings Regulars in a free home-nation region on the eastern map edge.'],
 ['recruit','Recruit a Sauron Regular in Angmar, Ettenmoors and Weather Hills, and an Elite at Trollshaws.'],
 ['recruit','Recruit five Southrons & Easterlings Regulars in Gorgoroth and five Sauron Regulars in Nurn.'],
 ['recruit','Choose three distinct Sauron strongholds; add two Regulars to each.']
];
const extra={
 'lords:character:17':['balrog','Choose one: activate an inactive Balrog; move an active Balrog alone up to two regions; or move/attack with its army.'],
 'lords:character:25':['table','Place in play when Sméagol guides. A qualifying Sméagol tile permits two direct Corruption at the cost of this card or a Character Event from hand.'],
 'lords:character:26':['table','Place in play. A qualifying Keeper Eye allows one rolled Shadow die change per turn.'],
 'lords:character:27':['table','Place in play for the extra Hunt effect on eligible declaration or reveal involving a Shadow stronghold.'],
 'lords:character:28':['table','Place in play. Qualifying Character results used while this card is active join the Hunt Box as non-Eye dice.'],
 'lords:strategy:25':['manual','At Dol Guldur, recruit one Sauron Regular per eligible Nazgûl leadership point. Check stacking before optionally moving or attacking with the army; a besieged army cannot move out.'],
 'lords:strategy:26':['manual','Choose a Free Peoples army in or next to a Sauron stronghold. Roll three dice using the printed hit threshold, then recruit two Sauron Regulars in a legal region adjacent to that army’s original position. Reconcile casualties and recruitment.'],
 'warriors:character:1':['table','Place in play to prevent Ent and Eagle Faction Event and Call to Battle cards. Existing effects and Dead Men are unaffected.'],
 'warriors:strategy:10':['table','Place in play to protect Shadow-controlled strongholds from Free Peoples Faction attacks and entry; ordinary army attacks remain legal.'],
 'warriors:strategy:11':['winged','Recruit a Nazgûl into each eligible army already containing a Nazgûl (Witch-king alone does not qualify), as reserves allow.'],
 'kings:character:25':['table','Place in play. Sovereigns cannot awaken or remove Corruption until this card leaves play.'],
 'kings:character:26':['manual','Attempt corruption against a qualifying unawakened, uncorrupted Sovereign near a Nazgûl. Requires at least one Eye; this Event uses the remaining Eye count rather than spending an additional normal corruption-action Eye. Use the printed tile procedure; normal once-per-turn attempts are unaffected.'],
 'kings:strategy:1':['manual','Resolve hits against each unbesieged Elven stronghold army; 6s hit, or 5+ with at least two corrupted Sovereigns. Verify the printed eligibility condition.'],
 'kings:strategy:3':['table','Place in play if Denethor is not awakened. Block Free Peoples Combat cards at Minas Tirith and Denethor’s region; no ordinary Leader is removed.'],
 'kings:strategy:5':['table','Place in play. Restrict passive-nation Muster advancement and ordinary Muster awakening of Sovereigns until the removal condition is met.'],
 'kings:strategy:6':['manual','Move the eligible nation back on its political track and remove one of its army units; resolve the printed Sovereign corruption-tile effect.'],
 'kings:strategy:18':['manual','Resolve the printed Kings variant recruitment in Minas Morgul and its Sovereign-dependent clause; reconcile actual placements.'],
 'kings:strategy:25':['table','Place in play. Once per turn, an eligible Muster result can be used as an Event result.'],
 'kings:strategy:26':['manual','Apply the printed casualty effect against the eligible Free Peoples army. No political advance for an attack; reconcile removed troops and any captured stronghold.'],
};
const factions=[
 'Recruit Corsairs in Umbar or add them to the pre-entry setup; move eligible Corsairs according to the card.',
 'Recruit Corsairs in Umbar or add them to the pre-entry setup; move eligible Corsairs according to the card.',
 'Place in play. Qualifying Corsair sacrifices may inflict Hunt damage.',
 'Transport eligible armies with Corsairs, up to two army units per Corsair. Follow the printed move/attack option and resolve any battle.',
 'Transport eligible armies with Corsairs, up to two army units per Corsair. Follow the printed move/attack option and resolve any battle.',
 'Add Dunlendings to unconquered Dunland settlements (or pre-entry setup), then move eligible figures according to the card.',
 'Add Dunlendings to unconquered Dunland settlements (or pre-entry setup), then move eligible figures according to the card.',
 'Attack an eligible Rohan/Gondor army with Dunlendings; they act as Isengard Regulars for this battle only.',
 'Attack an eligible Rohan/Gondor army with Dunlendings; they act as Isengard Regulars for this battle only.',
 'Place in play for Dunlending Hunt re-roll and combat/casualty effects.',
 'Move eligible Spiders; introduce the Shelob’s Lair tile if it has not already been used or removed.',
 'Move eligible Spiders; resolve the conditional Hunt tile draw.',
 'Move eligible Spiders. Apply the printed Hunt damage or Fellowship reveal choice when eligible.',
 'Place in play. Spiders may support Hunt re-rolls and count toward army stacking.',
 'Recruit Spiders at Dol Guldur and Minas Morgul (or add to pre-entry setup), then move as permitted.',
 'Choose an eligible Faction card from the discard pile according to the printed effect and return it to hand.',
 'Choose an eligible Faction card from the discard pile according to the printed effect and return it to hand.',
 'Draw three Faction Event cards; recycle the Faction deck when necessary.',
 'Draw three Faction Event cards; recycle the Faction deck when necessary.',
 'Draw three Faction Event cards; recycle the Faction deck when necessary.'
];
const desc=c=>{const [e,d,n]=String(c?.id||'').split(':');const a=e==='base'?(d==='character'?C:A)[+n-1]:extra[c?.id]||(e==='warriors'&&d==='faction'&&factions[+n-1]?[[3,10,14].includes(+n)?'table':'manual',factions[+n-1]]:null);return a?{kind:a[0],instruction:a[1]}:{kind:'manual',instruction:'Use the printed Event effect and record the resulting board changes.'};};
// Practical legality/target notes separate from the effect transaction. These
// are original summaries, not card scans or verbatim card text.
const baseCharacterChecks=[
 'No board target is required. Set the tile aside until Mordor, or add it to the pool immediately if the Fellowship is already there.',
 'No board target is required. Set the tile aside until Mordor, or add it to the pool immediately if already in Mordor.',
 'No target is required; the special tile cannot be added twice.',
 'No target is required; the special tile cannot be added twice.',
 'Fellowship must be outside a Free Peoples Settlement; check that a Hunt draw is possible.',
 'Same location restriction as Orc Patrol. Damage goes straight to Corruption, not a Companion casualty.',
 'Fellowship must be outside a Free Peoples Settlement. Randomly select an available Companion if damage must be absorbed.',
 'Fellowship must be outside a Free Peoples Settlement. Check whether Gollum is guide before rolling.',
 'Fellowship progress must be at least one; select actual Nazgûl routes and observe their movement restrictions.',
 'Fellowship progress must be at least one; select a legally adjacent destination, not a Mordor Track step.',
 'Fellowship progress must be at least one. Move the Nazgûl first and verify a Nazgûl finishes at the Fellowship.',
 'Fellowship must be revealed. No random damage roll is required.',
 'Fellowship must be revealed. Check remaining Companions or Gollum as guide; the Free Peoples chooses the casualty/damage option.',
 'Fellowship must be revealed. Check remaining Companions and valid Hunt tiles, or Gollum as guide.',
 'Keep in play for a later Companion loss; account for the declaration removal condition.',
 'Keep in play for a future Hunt roll; declaration at an eligible Elven settlement removes it.',
 'Keep in play for the Moria-related Hunt effect; the Combat half may instead be used when legal.',
 'Check the other unused eligible dice in the action pool. Do not convert the die used for this card or a Faction die.',
 'An army containing Nazgûl needs an enemy army in its own or a directly connected region. Count Nazgûl figures for this effect, not the combined leadership of unrelated Minions.',
 'Witch-king in play and with the attacking army, already besieging the target stronghold. The units must be permitted to attack.',
 'Saruman in play. Bonus draw requires an Event die used to play an Event; it is not triggered by ordinary drawing.',
 'Saruman in play and Rohan still passive. This card ceases to help when the required activation occurs.',
 'Check at least one legal, useful Nazgûl-led move or attack. Attack only with eligible nations; do not treat an occupied enemy region as an ordinary move.',
 'Witch-king in play. Check Nazgûl reserves, legal placement and whether his army can move or attack.'
];
const baseStrategyChecks=[
 'Shadow must control an Elven stronghold. Count Elven Army units separately in each non-besieged Elven stronghold region.',
 'Saruman in play, an Isengard Army unit with the besieging army, and a legal siege attack.',
 'Minas Tirith must be besieged by Shadow. Check an ordinary Free Peoples Leader is present.',
 'All three Shadow nations must be At War. Check actual Free Peoples unused Will of the West faces; dice totals alone cannot establish this.',
 'At least one passive Free Peoples nation for a useful restriction. Discard when a Free Peoples nation advances from an attack or Companion ability.',
 'Fellowship or a Companion within the borders of a Free Peoples nation not At War. Check a political step is available and the nation has a figure to lose.',
 'Choose two existing friendly armies; the source travels at most three steps, through free regions, into the other, which cannot be besieged.',
 'Choose up to two moving armies, each up to two steps, each ending with another unbesieged Shadow army. Check intermediate regions and stacking.',
 'All Shadow nations At War; choose up to four distinct legally mobile armies.',
 'Southrons & Easterlings At War; select the army at Umbar and a valid coastal Gondor destination.',
 'Isengard At War, free region adjacent to Dunland, two available Regulars. Check any optional transfer from Dunland.',
 'Witch-king in play; Angmar free for recruitment and figures available.',
 'Isengard At War; choose a legal army region and figure from reserve.',
 'Sauron At War; choose a legal army region and figure from reserve.',
 'Sauron At War; choose two existing Sauron Regulars and available Elite replacements.',
 'Saruman in play; check the two Dunland settlements and Orthanc are legal recruitment locations.',
 'Choose three distinct legal Southrons & Easterlings settlements with reserve space.',
 'Aragorn in play; Minas Morgul legal for recruitment, Sauron reserves available.',
 'Choose Mount Gram or Moria; legal placement and at least some available Sauron figures.',
 'Check legal placement at Dol Guldur and Mount Gundabad, and the Sauron reserve.',
 'Southrons & Easterlings At War; verify the region is free, on the eastern edge and belongs to that nation.',
 'Check allowed recruitment in Angmar, Ettenmoors, Weather Hills and Trollshaws.',
 'All Shadow nations At War; verify both recruitment regions and reserves.',
 'Choose three separate eligible Sauron strongholds; verify reserve and stacking.'
];
const expansionChecks={
 'lords:character:17':'Balrog must be in play. If inactive, activate; if active, check a legal two-region solo move or army movement/attack.',
 'lords:character:25':'Sméagol must guide the Fellowship. The ongoing effect triggers only when an eligible Sméagol tile is drawn during the Hunt; the two points are direct Corruption.',
 'lords:character:26':'Check the selected Keeper result is Eye. A chosen rolled Shadow die can be changed once per turn while this card is active; record the new face during the roll.',
 'lords:character:27':'Check the Fellowship declaration/reveal at the relevant Shadow stronghold. Resolve the actual additional Hunt effect rather than assuming normal movement.',
 'lords:character:28':'Witch-king version and participation matter. Eligible used Character results enter the Hunt Box as non-Eye dice; they cannot pay a normal Sovereign corruption attempt.',
 'lords:strategy:25':'Choose Dol Guldur and count Nazgûl leadership, not figures. Recruitment may occur under siege; check stacking before the optional army move or attack.',
 'lords:strategy:26':'Target an enemy army in or adjacent to a Sauron stronghold, not Orthanc or Umbar. Casualties do not advance politics. Recruit adjacent to the original target location, not in it; use a legally free region.',
 'warriors:character:1':'Ent and Eagle Faction Event and Call to Battle cards are blocked while active; the Army of the Dead is not blocked.',
 'warriors:strategy:10':'Protect every Shadow-controlled stronghold, including conquered ones, from Free Peoples Faction entry/attacks. This does not stop normal army attacks.',
 'warriors:strategy:11':'Count armies with at least one actual Nazgûl; the Witch-king on his own is insufficient. If reserve is limited, choose eligible armies.',
 'kings:character:25':'While active, no Sovereign awakening or corruption-tile removal, including by other Events. Check the removal opportunity when a Companion is with a non-corrupted Sovereign.',
 'kings:character:26':'At least one Eye in the Hunt Box; choose an unawakened, uncorrupted Sovereign sharing a region with or adjacent to a Nazgûl (Witch-king qualifies). This card uses a different corruption procedure from the normal Eye action; it does not consume the normal once-per-turn opportunity. Record actual totals in Kings.',
 'kings:strategy:1':'At least one Elven stronghold controlled by Shadow OR at least one corrupted Sovereign. If two or more Sovereigns are corrupted, hits succeed on 5+; otherwise only 6. Count Elven units at each unbesieged Elven stronghold, maximum five dice there.',
 'kings:strategy:3':'Denethor must not be awakened. Keep on table; blocks Free Peoples Combat cards at Minas Tirith and Denethor’s current region. Do not eliminate a Leader as in the base version.',
 'kings:strategy:5':'Restricts passive-nation advancement and awakening with an ordinary Muster, not all Ruler die options. Check table removal when a Nation advances due to attack or Companion ability.',
 'kings:strategy:6':'Fellowship or Companion within a relevant Free Peoples Nation below war; move the political counter back and remove one unit. If a qualifying Sovereign corruption tile is drawn, record it in Kings; this does not count as a normal attempt.',
 'kings:strategy:18':'Check Aragorn and the Kings-specific Sovereign clause on the physical card. Recruit in Minas Morgul according to that clause and record actual Regulars and Nazgûl; the base version would add five Regulars and one Nazgûl.',
 'kings:strategy:25':'Keep on table; converts one eligible Muster into an Event result per turn. Record the conversion before spending that die.',
 'kings:strategy:26':'Target the eligible army and apply the actual casualty outcome (not a battle or a political advance). Awakened Companions and corrupted Sovereigns remain if units are wiped; ordinary Leaders and unawakened Sovereigns do not.'
};
const factionChecks=[
 'If not yet in play, add one Corsair to future setup; if in play, recruit in Umbar even under siege. Corsairs moving on their own cannot carry troops.',
 'If not yet in play, add one Corsair to future setup; if in play, recruit in Umbar even under siege. Corsairs moving on their own cannot carry troops.',
 'Corsairs must be in play. Damage can be inflicted only if Fellowship is at sea, in Gondor, Osgiliath or West Harondor; sacrifice an eligible Corsair from the board. The ordinary Hunt damage protections can apply.',
 'Corsairs transport up to two Army units per figure along legal connected regions; no other Faction figures transported. Verify target and stacking, and do not transport besieged troops out.',
 'Corsairs transport up to two Army units per figure along legal connected regions; no other Faction figures transported. Verify target and stacking, and do not transport besieged troops out.',
 'Before entry add one Dunlending to setup; after entry recruit only in free Dunland regions. If a region is conquered it cannot recruit there.',
 'Before entry add one Dunlending to setup; after entry recruit only in free Dunland regions. If a region is conquered it cannot recruit there.',
 'Use existing Dunlendings and a legal opposing target; participating Dunlendings count as Isengard Regulars only for this battle.',
 'Use existing Dunlendings and a legal opposing target; participating Dunlendings count as Isengard Regulars only for this battle.',
 'While active, Dunlendings assist qualifying Hunt re-rolls and can be casualties in Ent attacks. Their combat contribution is conditional, not ordinary regular units.',
 'The Spiders may act before entering play only as permitted by the setup rules. Do not add Shelob’s special tile twice or after permanent removal.',
 'Spiders cannot pass through enemy armies or forbidden Free Peoples settlements. Check a Fellowship region they can legally reach before drawing a Hunt tile.',
 'Choose legal Spider locations; check whether the Fellowship can be reached and whether ordinary Hunt protections affect this damage.',
 'Spiders count in the stacking cap and may contribute Hunt re-rolls while the card remains active.',
 'Before entry update setup; after entry recruit in Dol Guldur or Minas Morgul even under siege. Follow Spider movement restrictions.',
 'Check a useful Faction card in the discard pile; this Event can be played even if factions are absent.',
 'Check a useful Faction card in the discard pile; this Event can be played even if factions are absent.',
 'Draw from the Faction deck, replenishing it from discards as required. Check hand limit and deck exhaustion.',
 'Draw from the Faction deck, replenishing it from discards as required. Check hand limit and deck exhaustion.',
 'Draw from the Faction deck, replenishing it from discards as required. Check hand limit and deck exhaustion.'
];
function guidance(c){
 const [e,d,n]=String(c?.id||'').split(':'),i=Number(n)-1;
 return e==='base'?(d==='character'?baseCharacterChecks:baseStrategyChecks)[i]:e==='warriors'&&d==='faction'?factionChecks[i]:expansionChecks[c.id]||'Confirm any edition-specific conditions that are not recorded.';
}
const h=['die, stop','Eye, reveal, stop','3, stop','1, reveal, stop'];
const n=v=>Number(v)||0, names=a=>a.nations?.length?a.nations:a.nation?[a.nation]:[], units=()=>({regular:0,elite:0,leadership:0,nazgul:0,captainsOfWest:0,faction:0});
const fail=reason=>({ok:false,reason});
function slots(s,c){
 const arm=[...new Set(s.armies.filter(a=>a.side==='shadow'&&n(a.units?.regular)+n(a.units?.elite)>0).map(a=>a.region))];
 const settlements=g.MusterEngine?.settlements||{},places=(nation,strong=false)=>Object.keys(settlements).filter(r=>settlements[r][0]===nation&&(!strong||settlements[r][1]==='stronghold'));
 const f=(nation,regions,count,type='regular',nazgul=0)=>({nation,regions:Array.isArray(regions)?regions:[regions],count,type,nazgul});
 switch(c.id){
 case 'base:strategy:12':return [f(S,'Angmar',2),f(S,'Angmar',1,'elite')];
 case 'base:strategy:13':return [f(I,arm,1,'choice')];
 case 'base:strategy:14':return [f(S,arm,1,'choice')];
 case 'base:strategy:16':return [f(I,'North Dunland',2),f(I,'South Dunland',2),f(I,'Orthanc',2,'choice')];
 case 'base:strategy:17':return Array.from({length:3},()=>f(E,places(E),2));
 case 'base:strategy:18':return [f(S,'Minas Morgul',5,'regular',1)];
 case 'base:strategy:19':return [f(S,['Mount Gram','Moria'],2,'choice',1)];
 case 'base:strategy:20':return [f(S,'Dol Guldur',3),f(S,'Mount Gundabad',3)];
 // The coastal/eastern map restrictions aren't completely represented in the graph.
 case 'base:strategy:21':return [];
 case 'base:strategy:22':return [f(S,'Angmar',1),f(S,'Ettenmoors',1),f(S,'Weather Hills',1),f(S,'Trollshaws',1,'elite')];
 case 'base:strategy:23':return [f(E,'Gorgoroth',5),f(S,'Nurn',5)];
 case 'base:strategy:24':return Array.from({length:3},()=>f(S,places(S,true),2));
 default:return [];
 }
}
const availableEyes=(s,die)=>s.dice.filter(d=>d.id!==die?.id&&!d.used&&!d.discarded&&!d.specialNotChosen&&!d.armyMovesUsed&&!d.committedAction&&!d.conversion&&!String(d.symbol).startsWith('Eye')&&['standard','ruler','lesser-balrog','lesser-gothmog'].includes(d.kind||'standard'));
function model(s,c,die){
 const d=desc(c);if(d.kind==='recruit'&&!slots(s,c).length)d.kind='manual';
 if(d.kind==='upgrade'&&!s.armies.some(a=>a.side==='shadow'&&names(a).includes(S)&&n(a.units?.regular)>0))d.kind='manual';
 if(d.kind==='balrog'&&s.lords?.balrog?.status==='in-play'&&!s.lords.balrog.active)d.kind='activate-balrog';else if(d.kind==='balrog')d.kind='manual';
 return {...d,slots:d.kind==='recruit'?slots(s,c):[],upgrade:d.kind==='upgrade'?s.armies.filter(a=>a.side==='shadow'&&names(a).includes(S)&&n(a.units?.regular)>0):[],winged:d.kind==='winged'?s.armies.filter(a=>a.side==='shadow'&&n(a.units?.nazgul)>0):[],eyes:d.kind==='eyes'?availableEyes(s,die):[]};
}
function add(s,region,nation,regular,elite,nazgul,newId){
 if(!region)return fail('Choose the region first.');
 const rs=s.regionStatus?.[region],here=s.armies.filter(a=>a.region===region),friendly=here.filter(a=>a.side==='shadow');
 if(regular+elite+nazgul&&((rs?.owner==='free-peoples'&&rs?.siege!=='shadow')||here.some(a=>a.side==='free-peoples')||rs?.siege&&rs.siege!=='none'))return fail(region+' is not a verified free recruitment region. Use the physical-board resolution for special cases.');
 if(friendly.length>1&&regular+elite+nazgul)return fail('Multiple Shadow army records in '+region+'; reconcile them first.');
 if(friendly.reduce((v,a)=>v+n(a.units.regular)+n(a.units.elite),0)+regular+elite>10)return fail(region+' exceeds the stacking limit. Record the actual legal recruitment, or reconcile on the board.');
 for(const [type,count] of Object.entries({regular,elite,nazgul}))if(count>0&&g.MusterEngine?.reserve(s,type==='nazgul'?S:nation,type).max<count)return fail('Insufficient '+nation+' '+type+' reserve.');
 if(!regular&&!elite&&!nazgul)return {ok:true};
 let a=friendly[0];if(!a){a={id:newId(),region,side:'shadow',nation,nations:[nation],units:units(),attachedCharacters:[]};s.armies.push(a);}
 a.units={...units(),...a.units};a.units.regular+=regular;a.units.elite+=elite;a.units.nazgul+=nazgul;
 if(regular+elite){a.nations=[...new Set([...names(a),nation])];a.nation=a.nations.length===1?a.nations[0]:'';}delete a.valueData;
 return {ok:true};
}
function syncTiles(s){let changed=false;if(s.fellowship?.location==='Mordor Track')for(const t of Object.values(s.specialHuntTiles||{}))if(t.status==='set-aside'){t.status='in-pool';changed=true;}return changed;}
function prepare(s,c,die,answers={},newId=()=>crypto.randomUUID()){
 const m=model(s,c,die),kind=m.kind,copy=JSON.parse(JSON.stringify(s)),changed=[];
 if(answers.manual||kind==='manual')return {ok:true,manual:true,summary:'Physical board reconciliation required'};
 if(kind==='tile'){
  const k=c.id,idx=Number(k.split(':').at(-1))-1;copy.specialHuntTiles=copy.specialHuntTiles||{};
  if(copy.specialHuntTiles[k])return fail('This tile is already recorded.');
  copy.specialHuntTiles[k]={name:c.name,icons:h[idx],status:copy.fellowship.location==='Mordor Track'?'in-pool':'set-aside',turn:s.turn};changed.push('specialHuntTiles');
 }else if(kind==='wound'||kind==='candles'||kind==='hunt'){
  const old=n(s.corruptionPoints),gain=kind==='wound'?(old<=3?2:1):Number(answers.gain);
  if(!Number.isInteger(gain)||gain<0||gain>(kind==='candles'?3:12)||kind!=='wound'&&String(answers.gain??'')==='')return fail('Choose the actual Corruption gained, including zero.');
  copy.corruptionPoints=Math.min(12,old+gain);changed.push('corruptionPoints');
  if(kind==='hunt'&&answers.revealed==='yes'){copy.fellowship.revealed=true;changed.push('fellowship');}
  if(kind==='hunt'&&answers.revealed==='no'){copy.fellowship.revealed=false;changed.push('fellowship');}
 }else if(kind==='weather'){
  if(!answers.region||!answers.adjacent)return fail('Choose the legal adjacent Fellowship region.');
  copy.fellowship.location=answers.region;changed.push('fellowship');
 }else if(kind==='denethor'){
  const a=copy.armies.find(a=>a.id===answers.army&&a.side==='free-peoples'&&a.region==='Minas Tirith'&&n(a.units.leadership)>0);
  if(!a&&copy.armies.some(a=>a.side==='free-peoples'&&a.region==='Minas Tirith'&&n(a.units.leadership)>0))return fail('Select the ordinary Leader to eliminate.');
  if(a){a.units.leadership--;delete a.valueData;changed.push('armies');}
 }else if(kind==='will'){
  const count=Number(answers.count);if(String(answers.count??'')===''||!Number.isInteger(count)||count<0||count>n(s.fpDice))return fail('Choose the number of discarded Will of the West dice.');
  copy.fpDice-=count;changed.push('fpDice');
 }else if(kind==='eyes'){
  const ids=answers.eyes||[],valid=availableEyes(s,die);if(!ids.length||ids.length>3||new Set(ids).size!==ids.length||ids.some(id=>!valid.some(d=>d.id===id)))return fail('Choose one to three different eligible dice.');
  copy.eyeActivation=copy.eyeActivation||{moved:0};copy.eyeActivation.moved=n(copy.eyeActivation.moved)+ids.length;
  for(const d of copy.dice.filter(d=>ids.includes(d.id))){d.originalSymbol=d.symbol;d.symbol=d.kind?.startsWith('lesser-')?'Eye + Remove':'Eye';d.used=true;d.committedAction='hunt';}
  changed.push('eyeActivation','dice');
 }else if(kind==='upgrade'){
  const ids=answers.upgrade||[],valid=m.upgrade;if(!ids.length||ids.length>2||ids.some(id=>!valid.some(a=>a.id===id)))return fail('Choose one or two eligible Sauron Regulars to upgrade.');
  if((g.MusterEngine?.reserve(s,S,'elite').max??0)<ids.length)return fail('Insufficient Elite reinforcements.');
  for(const id of ids){const a=copy.armies.find(a=>a.id===id);if(n(a.units.regular)<1)return fail('Not enough Regulars in '+a.region);a.units.regular--;a.units.elite=n(a.units.elite)+1;delete a.valueData;}
  changed.push('armies');
 }else if(kind==='winged'){
  const ids=answers.winged||[],eligible=m.winged;if(new Set(ids).size!==ids.length||ids.some(id=>!eligible.some(a=>a.id===id)))return fail('Choose eligible armies with an ordinary Nazgûl.');
  const max=g.MusterEngine?.reserve(s,S,'nazgul').max??0;if(ids.length>max)return fail('Not enough Nazgûl in reserve.');if(ids.length<Math.min(max,eligible.length))return fail('Recruit into all eligible armies as far as reserve allows, or use physical reconciliation for an exception.');
  for(const id of ids){const a=copy.armies.find(a=>a.id===id);a.units.nazgul=n(a.units.nazgul)+1;delete a.valueData;}changed.push('armies');
 }else if(kind==='recruit'){
  const choices=answers.slots||[];if(choices.length!==m.slots.length)return fail('Complete all recruitment locations.');
  if(['base:strategy:17','base:strategy:24'].includes(c.id)&&new Set(choices.map(x=>x.region)).size!==choices.length)return fail('Choose distinct settlements.');
  for(let i=0;i<m.slots.length;i++){
   const slot=m.slots[i],p=choices[i],r=Number(p.regular),e=Number(p.elite),z=Number(p.nazgul);
   if(!slot.regions.includes(p.region)||![r,e,z].every(x=>Number.isInteger(x)&&x>=0)||r+e>slot.count||slot.type==='regular'&&e||slot.type==='elite'&&r||z>slot.nazgul)return fail('Choose valid figures for '+(p.region||'each region')+'.');
   const result=add(copy,p.region,slot.nation,r,e,z,newId);if(!result.ok)return result;
  }
  changed.push('armies');
  if(c.id==='base:strategy:12'){
   const wk=copy.characters?.['Witch-king'];if(wk?.status!=='in-play')return fail('Witch-king is not in play.');
   for(const a of copy.armies)a.attachedCharacters=(a.attachedCharacters||[]).filter(x=>x!=='Witch-king');
   wk.location='Angmar';delete wk.attachedTo;const a=copy.armies.find(a=>a.side==='shadow'&&a.region==='Angmar');if(a){a.attachedCharacters.push('Witch-king');wk.attachedTo=a.id;}changed.push('characters');
  }
 }else if(kind==='activate-balrog'){copy.lords.balrog.active=true;changed.push('lords');}
 return {ok:true,patch:Object.fromEntries([...new Set(changed)].map(k=>[k,copy[k]])),summary:m.instruction};
}
// Apply only validated changed fields. Preserve the current card/die transaction objects.
function apply(s,result){if(!result?.ok||result.manual)return false;for(const [k,v] of Object.entries(result.patch||{})){if(k==='dice'){for(const d of v){const current=s.dice.find(x=>x.id===d.id);if(current)Object.assign(current,d);}}else s[k]=v;}return true;}
g.EventResolution={desc,guidance,model,prepare,apply,syncTiles};
})(window);
