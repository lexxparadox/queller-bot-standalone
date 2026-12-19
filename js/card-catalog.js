// Factual card identifiers/decision metadata; no card scans, art, or rules text.
// Sources: supplied Base Game Card Text Reference (Anniversary, 2025-01-11),
// Almanac Expansions v77 pp. 33, 64–79, 89–96; official expansion replacement lists.
(function(g){'use strict';
const REVISION=2;
const C=[
'Shelob’s Lair','The Ring is Mine!','On, On They Went','Give it to Uss!','Orc Patrol','Isildur’s Bane','Foul Thing from the Deep','Candles of Corpses','Nazgûl Search','Cruel Weather','The Nazgûl Strike','Morgul Wound','Lure of the Ring','The Breaking of the Fellowship','Worn with Sorrow and Toil','Flocks of Crebain','Balrog of Moria','The Lidless Eye','Dreadful Spells','Grond, Hammer of the Underworld','The Palantír of Orthanc','Wormtongue','The Ringwraiths are Abroad','The Black Captain Commands'];
const S=['Return to Valinor','The Fighting Uruk-hai','Denethor’s Folly','The Day Without Dawn','Threats and Promises','Stormcrow','Shadows Gather','The Shadow Lengthens','The Shadow is Moving','Corsairs of Umbar','Rage of the Dunlendings','Return of the Witch-king','Half-orcs and Goblin-men','Olog-hai','Hill-trolls','A New Power is Rising','Many Kings to the Service of Mordor','The King is Revealed','Shadows on the Misty Mountains','Orcs Multiplying Again','Horde from the East','Monsters Roused','Musterings of Long-planned War','Pits of Mordor'];
// The base reference and per-card entries agree on Cruel as Death = 3;
// the Almanac's combat grouping says 4. Prefer the supplied Anniversary reference.
const ci=[3,3,3,3,3,3,4,3,3,3,6,6,4,3,1,4,2,1,3,3,3,3,1,3];
const si=[3,7,3,3,3,7,null,null,0,3,3,0,7,7,7,7,7,3,7,7,3,3,3,3];
const cCombat=['One for the Dark Lord','One for the Dark Lord','One for the Dark Lord','One for the Dark Lord','Cruel as Death','Cruel as Death','They are Terrible','Dread and Despair','Foul Stench','Cruel as Death','Black Breath','Black Breath','They are Terrible','Dread and Despair','Words of Power','They are Terrible','Durin’s Bane','Words of Power','Devilry of Orthanc','Dread and Despair','Cruel as Death','Foul Stench','Words of Power','Foul Stench'];
const sCombat=['Deadly Strife','Onslaught','Devilry of Orthanc','Relentless Assault','Devilry of Orthanc','Great Host','Mûmakil','Mûmakil','Swarm of Bats','Deadly Strife','Relentless Assault','Swarm of Bats','We Come to Kill','We Come to Kill','We Come to Kill','Great Host','Great Host','Relentless Assault','Onslaught','Onslaught','Deadly Strife','Desperate Battle','Desperate Battle','Desperate Battle'];
const army=new Set([1,2,3,4,7,8,9,10,13,14,15]);
const tableC=new Set([15,16,17,21,22]),tableS=new Set([3,5]);
const make=(deck,number,expansion,name,props={})=>({id:expansion+':'+deck+':'+number,deck,number:String(number),expansion,name,type:deck==='faction'?'faction':null,symbol:null,initiative:null,initiativeRange:null,combatName:null,preferred:null,playable:null,combatPlayable:null,fellowshipRevealed:null,addsHuntTile:null,onTable:null,...props});
function ordinary(deck,n,exp,name,symbol,initiative,combatName,flags={}){return make(deck,n,exp,name,{type:symbol,symbol,initiative,combatName,...flags});}
function base(){return [...C.map((name,i)=>ordinary('character',i+1,'base',name,'character',ci[i],cCombat[i],{addsHuntTile:i<4,fellowshipRevealed:[12,13,14].includes(i+1),onTable:tableC.has(i+1)})),...S.map((name,i)=>ordinary('strategy',i+1,'base',name,army.has(i+1)?'army':'muster',si[i],sCombat[i],{initiativeRange:[6,7].includes(i)?[3,5]:null,addsHuntTile:false,fellowshipRevealed:false,onTable:tableS.has(i+1)}))];}
const lo=[
 ordinary('character',17,'lords','A Balrog is Come!','character',2,'Durin’s Bane',{onTable:false}),
 ordinary('character',25,'lords','We Won’t Go Back','character',3,'Fear of their Masters',{onTable:true}),
 ordinary('character',26,'lords','The Lore of the Elven Rings','character',3,'Fear of their Masters',{onTable:true}),
 ordinary('character',27,'lords','The Gates are Closed','character',1,'Words of Power',{onTable:true}),
 ordinary('character',28,'lords','Captain of Despair','character',3,'Servant of the Shadow',{onTable:true}),
 ordinary('strategy',25,'lords','Shadow of Dol Guldur','army',null,'Mûmakil',{initiativeRange:[3,5],onTable:false}),
 ordinary('strategy',26,'lords','Madness and Horror','army',0,'Swarm of Bats',{onTable:false})
];
const wo=[
 ordinary('character',1,'warriors','Not on Anybody’s Side','character',3,'Devilry of Orthanc',{onTable:true}),
 ordinary('strategy',10,'warriors','Strongly Guarded','army',3,'Deadly Strife',{onTable:true}),
 ordinary('strategy',11,'warriors','Great Winged Creatures','muster',3,'Relentless Assault',{onTable:false})
];
const ko=[
 ordinary('character',25,'kings','Your Welcome Is Doubtful','character',3,'Servant of the Shadow',{onTable:true}),
 ordinary('character',26,'kings','The West Has Failed','character',1,'Battle Is Vain',{onTable:false}),
 // Detailed Event/Combat entries pp. 73/91 override the erroneous summary row on p. 33.
 ordinary('strategy',25,'kings','The Palantír of Barad-dûr','muster',3,'His Power Waxes',{onTable:true}),
 ordinary('strategy',26,'kings','Work of the Enemy','muster',3,'His Power Waxes',{onTable:false})
];
const cors='Corsairs of Umbar',dun='Dunlendings',spi='Giant Spiders';
// Faction Event cards have symbols but no Combat card half. Their associated
// Call to Battle cards are separate, reusable cards and never part of this deck.
const faRows=[
 [1,'A Great Fleet','muster',cors,'muster',false],[2,'A Great Fleet','muster',cors,'muster',false],
 [3,'Black Sails','character',cors,'other',true],
 [4,'Ships of Great Draught','army',cors,'attack',false],[5,'Ships of Great Draught','army',cors,'attack',false],
 [6,'Wild Hillmen','muster',dun,'muster',false],[7,'Wild Hillmen','muster',dun,'muster',false],
 [8,'Death to the Forgoil','army',dun,'attack',false],[9,'Death to the Forgoil','army',dun,'attack',false],
 [10,'Armed by Saruman','character',dun,'other',true],
 [11,'The Craft of Shelob','character',spi,'other',false],[12,'Evil Things','character',spi,'other',false],
 [13,'Children of Ungoliant','character',spi,'other',false],[14,'Huge and Horrible','army',spi,'other',true],
 [15,'Her Own Offspring','muster',spi,'muster',false],
 [16,'His Will and His Malice','character','','other',false],[17,'His Will and His Malice','character','','other',false],
 [18,'Servants of Sauron','character','','other',false],[19,'Servants of Sauron','character','','other',false],[20,'Servants of Sauron','character','','other',false]
];
const faction=faRows.map(([n,name,symbol,faction,factionEffect,onTable])=>make('faction',n,'warriors',name,{symbol,faction,factionEffect,onTable,combatPlayable:false}));
// Only source-confirmed flags populated for expansions. Unknown does not mean false.
function known(expansions=[]){let a=base();const replace=c=>{a=a.filter(x=>!(x.deck===c.deck&&x.number===c.number&&x.expansion==='base'));a.push({...c});};
if(expansions.includes('lords')){replace(lo[0]);a.push(...lo.slice(1).map(c=>({...c})));}
if(expansions.includes('warriors')){wo.forEach(replace);a.push(...faction.map(c=>({...c})));}
if(expansions.includes('kings')){for(const n of [1,3,5,6,18]){const b=a.find(c=>c.expansion==='base'&&c.deck==='strategy'&&c.number===String(n));replace(ordinary('strategy',n,'kings',b.name,b.symbol,b.initiative,b.combatName,{onTable:b.onTable}));}a.push(...ko.map(c=>({...c})));}
return a.map(c=>({...c,initiativeRange:c.initiativeRange?.slice()||null}));}
const counts=e=>({character:24+(e.includes('lords')?4:0)+(e.includes('kings')?2:0),strategy:24+(e.includes('lords')?2:0)+(e.includes('kings')?2:0),faction:e.includes('warriors')?20:0});
function manifest(expansions=[],extra=[]){const a=known(expansions),expected=counts(expansions),problems=[];if(extra.length)problems.push('The complete standard expansion catalogue is built in; extra manifest entries are not needed.');
for(const [deck,n] of Object.entries(expected))if(a.filter(c=>c.deck===deck).length!==n)problems.push(deck+' deck count mismatch.');
if(new Set(a.map(x=>x.id)).size!==a.length)problems.push('Duplicate expansion/deck/number identifier.');
return {cards:a,problems};}
g.CardCatalog={known,requirements:()=>[],counts,manifest,make,revision:REVISION};
})(window);
