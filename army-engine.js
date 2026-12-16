// Crowns of Cerilia — provisional Birthright land army battle core.
// Browser: load after engine.js. Node: require('./army-engine.js').
// All rolls delegate to the shared Pendragon resolver; caller supplies effective Battle skills.
(function(root){
const E=typeof module!=="undefined"?require("./engine.js"):root.Engine;
function createArmyEngine(E){
"use strict";
const clone=o=>JSON.parse(JSON.stringify(o)),ok=c=>c.outcome==="success"||c.outcome==="critical",other=s=>1-s;
const isCell=p=>Number.isInteger(p)&&p>=0&&p<15, reserve=s=>15+s,home=s=>s===0?0:2,row=p=>Math.floor(p/5),col=p=>p%5;
const check=(rating,die,modifier=0)=>E.resolveD20(rating,die,modifier);
const attackCheck=(attack,defence,die)=>check(21+attack-defence,die);
const moraleCheck=(morale,dc,die)=>check(21+morale-dc,die);
const adjacent=(p,q)=>isCell(p)&&isCell(q)&&Math.abs(row(p)-row(q))+Math.abs(col(p)-col(q))===1;
const neighbours=(p,s)=>p===reserve(s)?Array.from({length:5},(_,i)=>5*home(s)+i):[...Array.from({length:15},(_,i)=>i).filter(i=>adjacent(p,i)),...(row(p)===home(s)?[reserve(s)]:[])];
const living=u=>u.hits>0&&!u.removed;
const on=u=>living(u)&&isCell(u.pos);
const enemy=(b,u)=>b.units.find(v=>on(v)&&v.side!==u.side&&v.pos===u.pos);
const held=(b,u,p)=>b.units.some(v=>v.id!==u.id&&on(v)&&v.side===u.side&&v.pos===p);
const unit=(b,id)=>{const u=b.units.find(v=>v.id===id);if(!u)throw Error("Unknown unit "+id);return u;};
const emit=(b,type,data={})=>b.events.push({round:b.round,type,...data});
const terrainList=["open","forest","jungle","swamp","hills","mountain"];
const weatherList=["normal","abnormal","inclement","storm","majorStorm"];
const distance=(p,q)=>Math.abs(row(p)-row(q))+Math.abs(col(p)-col(q));
function cardFromRules(rules,id,{rangedDetachment=false,shieldFormation=false}={}){const template=rules.rules.find(r=>r.id===id&&r.strategic);if(!template)throw Error("Unknown army template "+id);const card=clone(template.strategic);if(card.missileConditional){card.rangedDetachment=rangedDetachment===true;if(!rangedDetachment)card.missile=null;}if(shieldFormation){if(card.mounted||card.artillery)throw Error("Shield formation requires eligible foot troops");card.shieldFormation=true;}return card;}
function validateProfile(p){if(!p||!["melee","defence","hits","move","morale","charge"].every(k=>Number.isInteger(p[k]))||p.hits<1||p.move<1||p.charge<0||!(p.missile===null||Number.isInteger(p.missile)))throw Error("Invalid War Card");}
function init({units,commanders,terrain="open",weather="normal",visibility="full",fortification=null}){
if(!terrainList.includes(terrain)||!weatherList.includes(weather)||!["full","limited"].includes(visibility)||!Array.isArray(commanders)||commanders.length!==2||!commanders.every(c=>Number.isInteger(c.battle))||!Array.isArray(units)||!units.length)throw Error("Invalid battle setup");
if(fortification&&(![0,1].includes(fortification.side)||!["limited","full"].includes(fortification.kind)||!Number.isInteger(fortification.level)||fortification.level<1||fortification.kind==="full"&&terrain!=="open"))throw Error("Invalid fortification");
let ids=new Set(),places=new Set();const b={round:0,terrain,weather,visibility,fortification:fortification?{...fortification,captured:[]}:null,commanders:clone(commanders),units:units.map(u=>{validateProfile(u.card);if(![0,1].includes(u.side)||typeof u.id!=="string"||!u.id||ids.has(u.id)||!(u.pos===reserve(u.side)||isCell(u.pos)&&row(u.pos)===home(u.side))||isCell(u.pos)&&places.has(u.side+":"+u.pos))throw Error("Invalid deployment "+u.id);ids.add(u.id);places.add(u.side+":"+u.pos);const hits=u.hits??u.card.hits,subdual=u.subdual??0;if(!Number.isInteger(hits)||hits<1||hits>u.card.hits||!Number.isInteger(subdual)||subdual<0||subdual>hits)throw Error("Invalid starting hits");const copy=clone(u);if(copy.card.missileConditional&&copy.rangedDetachment!==true&&copy.card.rangedDetachment!==true)copy.card.missile=null;return {...copy,hits,subdual,routed:false,removed:null};}),events:[],result:null,first:0};
if(!b.units.some(u=>u.side===0)||!b.units.some(u=>u.side===1))throw Error("Two armies required");return b;}
function fortAt(b,p){const f=b.fortification;return f&&isCell(p)&&row(p)===home(f.side)&&!f.captured.includes(p)?f:null;}
function localTerrain(b,p){return fortAt(b,p)?"open":b.terrain;}
function moveLimit(b,u){let m=u.card.move,t=b.terrain;if(!u.card.freeTerrain){if(["jungle","swamp"].includes(t)||u.card.mounted&&["forest","mountain"].includes(t))m=1;}if(b.weather==="inclement")m=Math.max(1,Math.floor(m/2));if(b.weather==="storm")m=1;if(u.subdual>=u.hits)m=Math.max(1,Math.floor(m/2));return m;}
function dice(roll){const n=roll();if(!Number.isInteger(n)||n<1||n>20)throw Error("Invalid die");return n;}
function opposed(b,roll,mods=[0,0]){return E.opposedD20({rating:b.commanders[0].battle,modifier:mods[0],roll:dice(roll)},{rating:b.commanders[1].battle,modifier:mods[1],roll:dice(roll)});}
function terrainContest(commanders,choices,major,minor,roll){if(!choices.every(t=>t==="open"||t===major||minor.includes(t)))throw Error("Unavailable terrain");if(choices[0]===choices[1])return {terrain:choices[0]};const mods=choices.map((t,i)=>(commanders[i].home?4:0)+(t==="open"?2:0)-(t!=="open"&&t!==major?4:0));const result=E.opposedD20({rating:commanders[0].battle,modifier:mods[0],roll:dice(roll)},{rating:commanders[1].battle,modifier:mods[1],roll:dice(roll)});return {terrain:result.winner==="left"?choices[0]:result.winner==="right"?choices[1]:"open",result};}
function canCharge(b,u,v){const t=localTerrain(b,v.pos);return on(u)&&on(v)&&!u.routed&&!u.staggered&&!u.beganEngaged&&u.left>=1&&u.card.charge>0&&!fortAt(b,v.pos)&&!["forest","jungle","swamp","mountain"].includes(t)&&b.weather!=="storm"&&!(t==="hills"&&v.startPos===v.pos&&u.startPos!==u.pos);}
function missileLegal(b,u,v,moving){if(!on(u)||!on(v)||u.card.missile===null||u.spent||u.retreated||b.weather==="storm"||localTerrain(b,u.pos)==="jungle")return false;if(moving&&(u.moved===0||u.left<1||enemy(b,u)))return false;if(!moving&&(u.moved!==0||u.beganEngaged))return false;const same=u.pos===v.pos;if(same)return !moving;if(b.visibility==="limited"||localTerrain(b,u.pos)==="mountain")return false;return distance(u.pos,v.pos)<=(u.card.artillery?2:1);}
function mods(b,u,v,kind,extra=0){const a=u.card,d=v.card,t=localTerrain(b,v.pos);let attack=(kind==="missile"?a.missile:a.melee)+extra,defence=d.defence;
if(kind!=="missile"&&a.infantry&&(d.irregular||d.pike))attack+=2;
if(kind!=="missile"&&a.pike&&d.mounted)attack+=2;
if(kind==="charge")attack+=a.charge;
if(kind==="missile"&&a.archer&&d.mounted)attack+=2;
if(kind==="missile"&&d.shieldFormation)defence+=4;
if(kind==="missile"&&t==="forest")attack-=4;
if(t==="swamp"){if(a.mounted&&kind!=="missile")attack-=2;if(d.mounted)defence-=2;}
if(["hills","mountain"].includes(t)&&!fortAt(b,v.pos)&&v.startPos===v.pos&&u.startPos!==u.pos&&!a.dwarf&&(t==="mountain"||!u.beganEngaged))defence+=2;
if(["hills","mountain"].includes(t)&&!fortAt(b,u.pos)&&u.startPos===u.pos&&v.startPos!==v.pos&&!d.dwarf&&(t==="mountain"||!v.beganEngaged))attack+=2;
if(b.weather==="inclement"&&kind==="missile")attack-=4;if(b.weather==="storm")attack-=2;
if(["inclement","abnormal"].includes(b.weather)&&u.weatherAffected)attack-=2;if(b.visibility==="limited"&&!a.darkvision)attack-=1;if(u.routed)attack-=4;
const fort=fortAt(b,v.pos);if(fort&&fort.side===v.side&&!a.artillery)defence+=fort.kind==="full"?fort.level:1;
return {attack,defence};}
function morale(b,v,dc,roll){const fort=fortAt(b,v.pos);if(fort?.side===v.side&&fort.kind==="full")return true;const mr=moraleCheck(v.card.morale+(fort?.side===v.side?4:0)+(v.pos===reserve(v.side)&&dc===15?2:0),dc,dice(roll));emit(b,"morale",{id:v.id,dc,check:mr});return ok(mr);}
function damage(b,v,n,roll){if(!living(v)||n<=0)return;v.hits=Math.max(0,v.hits-n);emit(b,"damage",{id:v.id,hits:n,remaining:v.hits});if(v.hits===0){v.removed="destroyed";return;}if(v.subdual>v.hits){v.removed="destroyed";return;}if(!morale(b,v,10,roll))v.routed=true;}
function attack(b,u,v,kind,roll,{extra=0,mult=1}={}){const m=mods(b,u,v,kind,extra);if(kind==="missile"&&m.attack<=0)return 0;const c=attackCheck(m.attack,m.defence,dice(roll));const hits=ok(c)?mult+Number(c.outcome==="critical"):0;emit(b,"attack",{from:u.id,to:v.id,kind,...m,check:c,hits});return hits;}
function fortEntry(b,u,p,roll){const f=fortAt(b,p);if(!f||f.side===u.side||f.kind!=="full")return true;if(u.card.mounted)return false;const c=attackCheck(f.level,u.card.defence,dice(roll));emit(b,"fortificationFire",{id:u.id,check:c});if(ok(c))damage(b,u,c.outcome==="critical"?2:1,roll);if(!living(u)||u.routed)return false;const v=b.units.find(v=>on(v)&&v.side===f.side&&v.pos===p);let a=u.card.melee+(b.units.some(v=>living(v)&&v.side===u.side&&v.card.artillery)?4:0),d=2*f.level+(v?.card.melee||0);let o=opposed(b,roll,u.side===0?[a,d]:[d,a]);emit(b,"stormFortification",{id:u.id,result:o});return o.winner===(u.side===0?"left":"right");}
function movePath(b,u,path,roll,retreat=false){if(!living(u)||!Array.isArray(path)||u.spent||(!retreat&&(enemy(b,u)||u.routed)))throw Error("Unit cannot move "+u.id);if(path.length>u.left)throw Error("Movement allowance exceeded "+u.id);for(let i=0;i<path.length;i++){const p=path[i],prev=u.pos;if(!neighbours(prev,u.side).includes(p)||p===reserve(other(u.side)))throw Error("Illegal step");const hostile=b.units.find(v=>on(v)&&v.side!==u.side&&v.pos===p);if(retreat&&(hostile||held(b,u,p)||isCell(p)&&row(p)!==row(prev)&&Math.abs(row(p)-home(u.side))>=Math.abs(row(prev)-home(u.side))))throw Error("Illegal retreat");if(held(b,u,p)&&(i===path.length-1||b.units.some(v=>on(v)&&v.side!==u.side&&v.pos===p)))throw Error("Occupied destination");if((p===reserve(u.side)||prev===reserve(u.side)||hostile)&&i!==path.length-1)throw Error("Movement must end at reserve transition or engagement");if(isCell(p)&&fortAt(b,p)?.side===other(u.side)&&fortAt(b,p).kind==="full"&&u.card.mounted)throw Error("Mounted unit cannot storm full fort");u.left--;u.moved++;if(!fortEntry(b,u,p,roll)){u.left=0;break;}u.pos=p;emit(b,"move",{id:u.id,from:prev,to:p,retreat});if(p===reserve(u.side)||prev===reserve(u.side)){break;}}}
function retreatPath(b,u){if(!on(u)||u.left<1)return [];const p=neighbours(u.pos,u.side).filter(p=>!held(b,u,p)&&!b.units.some(v=>on(v)&&v.side!==u.side&&v.pos===p)&&(p===reserve(u.side)||Math.abs(row(p)-home(u.side))<Math.abs(row(u.pos)-home(u.side))||row(p)===row(u.pos)));p.sort((a,c)=>(a===reserve(u.side)?-1:Math.abs(row(a)-home(u.side)))-(c===reserve(u.side)?-1:Math.abs(row(c)-home(u.side))));return p.length?[p[0]]:[];}
function doRetreat(b,u,path,roll,evade=false){if(!path.length)return;const v=enemy(b,u);if(evade&&(!v||u.beganEngaged||u.limit<=v.limit||path.length!==1))throw Error("Evasion not eligible");if(v&&!evade){const n=attack(b,v,u,"melee",roll);damage(b,u,n,roll);}if(!living(u))return;movePath(b,u,path,roll,true);u.retreated=true;u.spent=true;}
function aiPath(b,u){if(!living(u)||u.routed||enemy(b,u)||u.left<1)return [];let paths=[[]],best=[],bestScore=-Infinity,seen=new Map([[u.pos,0]]);while(paths.length){let path=paths.shift(),p=path.length?path[path.length-1]:u.pos;let enemies=b.units.filter(v=>on(v)&&v.side!==u.side);let occupied=enemies.some(v=>v.pos===p),dist=isCell(p)&&enemies.length?Math.min(...enemies.map(v=>distance(p,v.pos))):5;
let score=occupied?20: (isCell(p)?10-dist:0);if(u.card.missile!==null&&isCell(p)&&!occupied&&dist<=(u.card.artillery?2:1)&&!["jungle","mountain"].includes(b.terrain)&&b.weather!=="storm"&&b.visibility==="full")score=25-(path.length?2:0);if(!held(b,u,p)&&score>bestScore){bestScore=score;best=path;}
if(path.length>=u.left||occupied||(path.length&&(p===reserve(u.side)||u.pos===reserve(u.side))))continue;
for(let q of neighbours(p,u.side)){if(q===reserve(u.side)||seen.has(q)&&seen.get(q)<=path.length+1||held(b,u,q)&&b.units.some(v=>on(v)&&v.side!==u.side&&v.pos===q)||fortAt(b,q)?.side===other(u.side)&&fortAt(b,q).kind==="full"&&u.card.mounted)continue;seen.set(q,path.length+1);paths.push([...path,q]);}}
return best;}
function phaseAttack(b,phase,orders,roll){let dmg=[];const charging=new Set(b.units.filter(u=>on(u)&&!u.spent&&enemy(b,u)&&canCharge(b,u,enemy(b,u))).map(u=>u.id));for(const u of b.units.filter(on)){if(u.spent||u.retreated||orders[u.id]?.attack===false)continue;const v=enemy(b,u);let targets=[],kind,extra=0,mult=1;
if(phase==="stationary"||phase==="moving"){let list=b.units.filter(w=>w.side!==u.side&&missileLegal(b,u,w,phase==="moving"));if(!list.length)continue;let target=orders[u.id]?.target?list.find(v=>v.id===orders[u.id].target):list[0];if(!target)continue;kind="missile";targets=[target];if(target.pos!==u.pos){const friend=b.units.find(w=>on(w)&&w.side===u.side&&w.pos===target.pos);if(friend){targets.push(friend);extra=-2;}}}
else if(phase==="charge"){if(!v)continue;const charge=charging.has(u.id),pike=u.card.pike&&!u.beganEngaged&&!u.routed;if(!charge&&!pike)continue;kind=charge?"charge":"melee";targets=[v];if(pike&&charging.has(v.id))mult=2;}
else{if(!v)continue;kind="melee";targets=[v];}
u.spent=true;for(const target of targets){const n=attack(b,u,target,kind,roll,{extra,mult});dmg.push([target.id,n]);}}
for(const [id,n] of dmg)damage(b,unit(b,id),n,roll);}
function finish(b){const remaining=[0,1].map(s=>b.units.filter(u=>living(u)&&u.side===s));const field=remaining.map(a=>a.some(on));const fort=b.fortification;if(fort&&fort.captured.length<5)field[fort.side]=true;
if(!field[0]||!field[1])b.result={winner:field[0]?0:field[1]?1:null,reason:"field abandoned",remaining:remaining.map(a=>a.length)};}
function round(state,{orders={},roll,first=null,surrender=[],withdraw=[],auto=true}={}){if(typeof roll!=="function")throw Error("D20 provider required");if(state.result)throw Error("Battle ended");const b=clone(state);if(b.weather==="majorStorm"){b.result={winner:null,reason:"major storm"};return b;}b.round++;for(const u of b.units.filter(living)){u.startPos=u.pos;u.beganEngaged=!!enemy(b,u);u.limit=moveLimit(b,u);u.left=u.limit;u.moved=0;u.spent=false;u.retreated=false;u.staggered=u.subdual>=u.hits;}
const initiative=opposed(b,roll,b.fortification?.kind==="full"?(b.fortification.side===0?[b.fortification.level,0]:[0,b.fortification.level]):[0,0]);const winner=initiative.winner==="left"?0:initiative.winner==="right"?1:null;b.first=winner===null?b.first:(first===null?winner:first);if(![0,1].includes(b.first))throw Error("Invalid first side");emit(b,"initiative",{result:initiative,first:b.first});
for(const s of [b.first,other(b.first)])for(const u of b.units.filter(u=>living(u)&&u.side===s)){if(u.routed||enemy(b,u))continue;const path=orders[u.id]?.move??(auto?aiPath(b,u):[]);if(path.length)movePath(b,u,path,roll);}
for(const u of b.units.filter(u=>living(u)&&u.routed)){if(fortAt(b,u.pos)?.side===u.side&&fortAt(b,u.pos)?.kind==="full"||morale(b,u,15,roll))u.routed=false;}
for(const u of b.units.filter(living)){const order=orders[u.id];if(u.routed&&on(u)){doRetreat(b,u,retreatPath(b,u),roll);}else if(order?.retreat?.length)doRetreat(b,u,order.retreat,roll,order.evade===true);}
if(surrender.length){if(surrender.some(s=>![0,1].includes(s)))throw Error("Invalid surrender");for(const u of b.units.filter(v=>living(v)&&surrender.includes(v.side)))u.removed="surrendered";b.result={winner:surrender.includes(0)&&surrender.includes(1)?null:other(surrender[0]),reason:"surrender"};return b;}
for(const s of withdraw){if(![0,1].includes(s))throw Error("Invalid withdrawal");for(const u of b.units.filter(v=>living(v)&&v.side===s&&v.pos===reserve(s)))u.removed="withdrawn";}for(const u of b.units.filter(on)){const v=enemy(b,u);if(u.staggered&&v){let c=E.opposedD20({rating:11+u.card.morale,roll:dice(roll)},{rating:11+v.card.morale,roll:dice(roll)});emit(b,"staggeredMorale",{id:u.id,result:c});if(c.winner==="right")u.removed="surrendered";}}finish(b);if(b.result)return b;
for(const phase of ["stationary","charge","melee","moving"]){emit(b,"phase",{phase});phaseAttack(b,phase,orders,roll);}
for(const u of b.units.filter(on)){let f=fortAt(b,u.pos);if(f&&f.side!==u.side&&!enemy(b,u)&&!u.spent){f.captured.push(u.pos);u.spent=true;emit(b,"fortificationCaptured",{id:u.id,pos:u.pos});}}
finish(b);return b;}
function simulate(state,{seed=1,maxRounds=40}={}){if(!Number.isInteger(seed)||!Number.isInteger(maxRounds)||maxRounds<1)throw Error("Invalid simulation");let x=seed>>>0,b=clone(state);const roll=()=>{x=(Math.imul(x,1664525)+1013904223)>>>0;return 1+Math.floor(x/4294967296*20);};while(!b.result&&b.round<maxRounds)b=round(b,{roll});if(!b.result)b.result={winner:null,reason:"round limit; adjudicate stalemate"};return b;}
return {init,round,simulate,attackCheck,moraleCheck,terrainContest,moveLimit,adjacent,reserve,cardFromRules};
}
const api=createArmyEngine(E);
if(typeof module!=="undefined")module.exports=api;else root.ArmyEngine=api;
})(globalThis);
