'use strict';
// Exercise the exact production choice bridge in a small DOM-contract fixture.
// This validates interactions and state propagation, not browser layout.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
class Node{
 constructor(tag,text=''){this.tagName=tag.toUpperCase();this.text=text;this.children=[];this.parentElement=null;this.attrs=new Map();this.classes=new Set();this.style={};this.handlers={};this.hidden=false;this.disabled=false;this.scrollTop=0;this.value='';this.tabIndex=0;this.classList={add:c=>this.classes.add(c),toggle:(c,v)=>v?this.classes.add(c):this.classes.delete(c),contains:c=>this.classes.has(c)};}
 get attributes(){return [...this.attrs].map(([name,value])=>({name,value}));}
 get className(){return [...this.classes].join(' ');}
 set className(v){this.classes=new Set(String(v).split(/\s+/).filter(Boolean));}
 get textContent(){return this.text+this.children.map(c=>c.textContent).join('');}
 set textContent(t){this.text=String(t);this.children=[];}
 get firstChild(){return this.children[0]||null;}
 get isConnected(){let x=this;while(x.parentElement)x=x.parentElement;return x===root;}
 get id(){return this.attrs.get('id')||'';}
 set id(v){this.attrs.set('id',v);}
 setAttribute(k,v){this.attrs.set(k,String(v));if(k==='class')this.className=v;}
 getAttribute(k){return this.attrs.get(k)||null;}
 append(...nodes){for(const n of nodes){n.remove();n.parentElement=this;this.children.push(n);}}
 before(n){const p=this.parentElement,i=p.children.indexOf(this);n.remove();n.parentElement=p;p.children.splice(i,0,n);}
 after(n){const p=this.parentElement,i=p.children.indexOf(this);n.remove();n.parentElement=p;p.children.splice(i+1,0,n);}
 remove(){if(this.parentElement){const p=this.parentElement;p.children.splice(p.children.indexOf(this),1);this.parentElement=null;}}
 querySelectorAll(tags){const keys=tags.split(',').map(s=>s.trim().toUpperCase());const out=[];for(const c of this.children){if(keys.includes(c.tagName))out.push(c);out.push(...c.querySelectorAll(tags));}return out;}
 closest(tag){let n=this;while(n){if(n.tagName===tag.toUpperCase())return n;n=n.parentElement;}return null;}
 cloneNode(deep){const n=new Node(this.tagName,this.text);n.attrs=new Map(this.attrs);if(deep)n.append(...this.children.map(c=>c.cloneNode(true)));return n;}
 addEventListener(k,f){(this.handlers[k]||=[]).push(f);}
 dispatchEvent(e){for(const fn of this.handlers[e.type]||[])fn(e);if(typeof this['on'+e.type]==='function')this['on'+e.type](e);}
}
class Select extends Node{
 constructor(id,options,index=0){super('select');this.id=id;this.selectedIndex=index;this.multiple=false;for(const [value,text,disabled] of options){const o=new Node('option',text);o.value=value;o.disabled=!!disabled;this.append(o);}}
 get options(){return this.children.filter(c=>c.tagName==='OPTION');}
 get value(){return this.options?.[this.selectedIndex]?.value||'';}
 set value(v){if(this.children)this.selectedIndex=this.options.findIndex(o=>o.value===v);}
}
const root=new Node('main');
function field(label,id,opts,index=0,wrapId=''){const w=new Node('label',label);w.setAttribute('class','field');if(wrapId)w.id=wrapId;const s=new Select(id,opts,index);w.append(s);root.append(w);return s;}
const mode=field('Action','muster-mode',[['recruit','Recruit'],['politics','Advance political track'],['balrog','Deploy Balrog'],['manual','Card / other physical effect',true]],1);
const first=field('Primary figure','muster-first',[['Moria|regular','Moria — regular'],['Orthanc|elite','Orthanc — elite']],0);
const second=field('Secondary figure','muster-second',[['','No second figure'],['Moria|regular','Moria — regular'],['Orthanc|regular','Orthanc — regular']],2,'muster-second-wrap');
const region=field('Destination region','destination',Array.from({length:20},(_,i)=>['region'+i,'Region '+i]),12);
const die=field('Rolled face','die-symbol',[['Army','Army'],['Muster','Muster'],['Character','Character'],['Event','Event'],['Army / Muster','Army / Muster'],['Character / Muster','Character / Muster'],['Eye','Eye']]);
let changes=0,modeChanges=0;mode.onchange=()=>modeChanges++;
first.onchange=()=>{changes++;second.options[1].disabled=first.value.startsWith('Moria');second.options[2].disabled=first.value.startsWith('Orthanc');if(second.options[second.selectedIndex]?.disabled)second.value='';};
const app=fs.readFileSync(__dirname+'/../js/app.js','utf8');
const start=app.indexOf('let choiceControls=[]'),end=app.indexOf('function render()',start);
assert(start>0&&end>start);
const ctx=vm.createContext({document:{querySelectorAll:s=>root.querySelectorAll(s),createElement:t=>new Node(t)},Event:class{constructor(type,opts){this.type=type;this.bubbles=opts?.bubbles;}},dieGlyph:v=>v==='Army'?'⚔':'♜'});
vm.runInContext(app.slice(start,end)+';globalThis.T={enhanceChoiceSelects,syncChoiceControls,get:()=>choiceControls};',ctx);
ctx.T.enhanceChoiceSelects();const cards=ctx.T.get();
assert.equal(cards.length,5);
const control=s=>cards.find(c=>c.select===s);
for(const c of cards){
 assert(c.select.hidden&&c.select.classList.contains('choice-native'));
 assert.equal(c.select.tabIndex,-1);
 assert.equal(c.select.parentElement.tagName,'DIV');
 assert.equal(c.control.getAttribute('role'),'group');
 assert(c.cards.every(b=>b.type==='button'));
}
assert.equal(second.parentElement.id,'muster-second-wrap');
assert.equal(control(mode).control.getAttribute('aria-label'),'Action');
assert(!control(mode).control.classList.contains('choice-dice'));
assert(control(die).control.classList.contains('choice-dice'));
assert(control(die).grid.classList.contains('choice-dice-grid'));
assert.equal(control(die).cards.length,7);
assert.equal(control(die).cards[5].children.find(c=>c.classList.contains('choice-label')).textContent,'Character / Muster');
control(die).cards[5].dispatchEvent({type:'click'});assert.equal(die.value,'Character / Muster');
control(die).cards[0].dispatchEvent({type:'click'});assert.equal(die.value,'Army');
assert(control(mode).cards[1].classList.contains('selected'));
assert.equal(control(mode).cards[1].getAttribute('aria-pressed'),'true');
assert(control(mode).cards[3].disabled);
control(mode).cards[3].dispatchEvent({type:'click'});assert.equal(mode.value,'politics');assert.equal(modeChanges,0);
control(mode).cards[0].dispatchEvent({type:'click'});assert.equal(mode.value,'recruit');assert.equal(modeChanges,1);
control(mode).cards[0].dispatchEvent({type:'click'});assert.equal(modeChanges,1);
control(first).cards[1].dispatchEvent({type:'click'});assert.equal(changes,1);assert.equal(second.value,'');assert(control(second).cards[2].disabled);assert(control(second).cards[0].classList.contains('selected'));
control(second).cards[2].dispatchEvent({type:'click'});assert.equal(second.value,'');
control(second).cards[1].dispatchEvent({type:'click'});assert.equal(second.value,'Moria|regular');
const r=control(region);assert(r.search);assert.equal(r.search.placeholder,'Find region…');assert.equal(r.cards[12].style.order,'-1');
r.search.value='region 3';r.search.dispatchEvent({type:'input'});assert(!r.cards[3].hidden);assert(!r.cards[12].hidden);assert(r.cards[4].hidden);
r.cards[3].dispatchEvent({type:'click'});assert.equal(region.value,'region3');assert(r.cards[3].classList.contains('selected'));
r.search.value='missing';r.search.dispatchEvent({type:'input'});assert(!r.empty.hidden);assert(!r.cards[3].hidden);
mode.disabled=true;ctx.T.syncChoiceControls();assert(control(mode).cards.every(b=>b.disabled));
const stale=control(die).cards[1];die.parentElement.remove();stale.dispatchEvent({type:'click'});assert.equal(die.value,'Army');
const css=fs.readFileSync(__dirname+'/../app.css','utf8');assert.match(app,/locator-target fp-destination-pulse/);assert.match(css,/\.fp-map-target \.fp-destination-pulse::after\{[^}]*animation:locatorPulse 1\.8s/);assert.match(css,/prefers-reduced-motion:reduce/);assert.match(css,/\.choice-dice \.choice-card \.choice-label\{[^}]*overflow-wrap:normal/);assert.match(css,/@container rolled-dice \(min-width:580px\)/);
console.log('Choice card bridge: all native selections hidden, label identity, exact-once change, disabled dependent option, search, selected state, icons and destination pulse PASS');
