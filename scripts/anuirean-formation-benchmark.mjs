// Expanded diagnostic calibration; not the full Crowns or Birthright battle engine.
// node scripts/anuirean-formation-benchmark.mjs
// Reads the current tactical profiles, with 24 representative fighters per force component.
// Mixed composition: infantry 22 regular + 2 elite proxy; elite 14 elite + 10 regular;
// knight 7 knights + 12 cavalry + 5 regular. Ratios are illustrative, not literal headcounts.
// Tactical: casualty threshold, constrained frontal pairing, stationary volleys, assumed shieldwall +1 D,
// pike support, cavalry charge/knockdown/lance and simplified priority-based repeated charge eligibility.
// No spatial flank pathfinding, mount wounds, individual morale, terrain pathing or commander effects.
// Card: restricted lane engagements with critical hits, rout checks, rally when another unit holds;
// one opening missile or charge phase, not a full Birthright movement/withdrawal simulator.
// Scores have different scales and termination rules. The trial column is exploratory, NOT adopted stats.
// Run 1500 trials per scenario, seed 20261221; mirror score should be close to 50%.
import {readFileSync} from 'node:fs';
const rules=JSON.parse(readFileSync(new URL('../rules.json',import.meta.url),'utf8'));
const profiles=Object.fromEntries(rules.rules.filter(x=>x.id?.startsWith('unit.anuire.')).map(x=>[x.id.split('.').pop(),{...x.profile,bow:x.equipment.includes('gear.bow'),shield:x.equipment.includes('gear.shield'),mounted:x.equipment.some(e=>e==='gear.riding-horse'||e==='gear.warhorse')}]));
function expanded(P,N=1500,seed=20261221){
const base={levy:[2,null,10,2,0,0],irregular:[4,2,12,2,2,0],infantry:[4,null,14,2,4,0],archer:[2,4,12,2,4,0],pike:[4,null,14,2,4,0],scout:[2,4,12,1,4,0],cavalry:[4,null,14,2,4,2],elite:[6,null,16,3,6,0],knight:[6,null,16,3,6,4]};
const cand={...base,levy:[0,null,10,2,0,0],irregular:[2,2,12,2,2,0],scout:[3,5,12,2,4,0],cavalry:[2,null,12,2,4,3],elite:[4,null,16,2,6,0],knight:[4,null,14,2,6,4],pike:[4,null,14,2,4,0]};
const composition={infantry:{infantry:22,elite:2},elite:{elite:14,infantry:10},knight:{knight:7,cavalry:12,infantry:5}};
const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296},d=n=>1+Math.floor(rand()*n);
const mounted=k=>P[k].mounted,rank=k=>k==="knight"?0:k==="cavalry"?1:k==="pike"?2:k==="elite"?3:k==="infantry"?4:k==="levy"?5:6;
const make=units=>units.flatMap(k=>Object.entries(composition[k]||{[k]:24}).flatMap(([name,n])=>Array(n).fill(name))).sort((a,b)=>rank(a)-rank(b));
const table={2:[0,4,4,5,5,6,6,7,8,9],3:[0,3,4,4,5,5,6,6,7,8],4:[0,3,3,4,4,5,5,6,6,7]};
const wound=(s,def,bonus=0)=>{let t=table[s][def];return t<=6?d(6)>=Math.max(2,t-bonus):d(6)>=6&&d(6)>=Math.max(2,t-3-bonus)};
const max=n=>{let v=0;for(let i=0;i<n;i++)v=Math.max(v,d(6));return v};
function tac(A,B,opt){let a=make(A),b=make(B),initialA=a.length,initialB=b.length,round=0;const halfA=initialA/2,halfB=initialB/2;let chargeA=0,chargeB=0;
const defense=(arr,i,front)=>P[arr[i]].D+(opt.shieldwall&&["infantry","elite"].includes(arr[i])&&i>0&&i+1<front&&P[arr[i-1]].shield&&P[arr[i+1]].shield?1:0);
for(let v=0;v<opt.volley&&a.length>halfA&&b.length>halfB;v++){const volley=(from,to)=>{let dead=new Set();for(const k of from){const u=P[k];if(u.bow&&d(6)>=parseInt(u.Sv)){let target=d(to.length)-1;if(!dead.has(target)&&wound(2,defense(to,target,to.length)))dead.add(target)}}return dead};let da=volley(b,a),db=volley(a,b);a=a.filter((_,i)=>!da.has(i));b=b.filter((_,i)=>!db.has(i));}
for(;round<100&&a.length>halfA&&b.length>halfB;round++){let front=Math.min(opt.width,a.length,b.length),da=new Set(),db=new Set(),priority=d(2);const support=(arr)=>{let pool=[];for(let j=front;j<arr.length;j++)if(arr[j]==="pike")pool.push(j);return Array.from({length:front},(_,i)=>{let list=[];if(arr[i]==="pike"){if(pool.length)list.push(pool.shift());if(pool.length>front-i-1)list.push(pool.shift());}return list})};let sa=support(a),sb=support(b);for(let i=0;i<front;i++){let k=a[i],l=b[i],p=P[k],q=P[l];let ca=!!(opt.charge&&p.mounted&&!q.mounted&&(round===0||opt.repeat&&priority===1)),cb=!!(opt.charge&&q.mounted&&!p.mounted&&(round===0||opt.repeat&&priority===2));chargeA+=ca?1:0;chargeB+=cb?1:0;const aa=max(1+sa[i].length+Number(ca)),bb=max(1+sb[i].length+Number(cb));const win=aa>bb||(aa===bb&&(p.F>q.F||(p.F===q.F&&d(2)===1)));const source=win?k:l,target=win?b:a,pr=P[source],ch=win?ca:cb,ss=win?sa[i]:sb[i],df=defense(target,i,front);let dead=win?db:da;let strikes=(1+Number(ch))*(ch?2:1);for(let z=0;z<strikes;z++)if(wound(pr.S,df,ch&&source==="knight"?1:0)){dead.add(i);break}if(!dead.has(i))for(const idx of ss)if(wound(P.pike.S,df)){dead.add(i);break}}
a=a.filter((_,i)=>!da.has(i));b=b.filter((_,i)=>!db.has(i));}
return {score:a.length>halfA&&b.length<=halfB?1:b.length>halfB&&a.length<=halfA?0:.5,round,lossA:1-a.length/initialA,lossB:1-b.length/initialB,chargeA,chargeB};}
function card(A,B,opt,stats){const initialA=A.length,initialB=B.length;let a=A.map(k=>({k,h:stats[k][3],route:0})),b=B.map(k=>({k,h:stats[k][3],route:0}));const mv=k=>["cavalry","knight"].includes(k);const melee=(k,t)=>stats[k][0]+(["infantry","elite"].includes(k)&&["levy","irregular","scout","pike"].includes(t)?2:0)+(k==="pike"&&mv(t)?2:0);const hit=(atk,def,mult)=>{let roll=d(20),ok=x=>x===20||(x!==1&&x+atk>=def);return ok(roll)?mult+Number(roll>=19&&ok(d(20))):0};let r=0;const active=arr=>arr.filter(u=>u.h>0&&!u.route);
for(;r<40;r++){for(const arr of [a,b])for(const u of arr)if(u.h>0&&u.route&&d(20)+stats[u.k][4]+2>=15)u.route=0;let aa=active(a),bb=active(b);if(!aa.length||!bb.length)break;let pairs=[];for(let i=0;i<aa.length;i++)pairs.push([aa[i],bb[i%bb.length]]);for(let j=aa.length;j<bb.length;j++)pairs.push([aa[j%aa.length],bb[j]]);
const spent=new Set();for(let phase=0;phase<3;phase++){let damage=new Map();for(const [x,y] of pairs)for(const [u,v] of [[x,y],[y,x]]){if(u.h<=0||u.route||v.h<=0||v.route||spent.has(u))continue;let z=stats[u.k],m=melee(u.k,v.k),mult=1,attack=null;const missile=r===0&&opt.volley>0&&z[1]!=null;const charge=r===0&&opt.charge&&(z[5]>0||u.k==="pike");if(phase===0&&missile)attack=z[1]+(u.k==="archer"&&mv(v.k)?2:0);if(phase===1&&!missile&&charge){attack=m+z[5];if(u.k==="pike"&&mv(v.k))mult=2;}if(phase===2&&!missile&&!charge)attack=m;if(attack==null)continue;spent.add(u);let hits=hit(attack,stats[v.k][2],mult);if(hits)damage.set(v,(damage.get(v)||0)+hits)}for(const [v,h] of damage){v.h-=h;if(v.h>0&&d(20)+stats[v.k][4]<10)v.route=1;}}if(!active(a).length||!active(b).length)break;}
let aa=active(a).length,bb=active(b).length;return aa&&!bb?1:bb&&!aa?0:.5;}
const cases=[
["Levies",["levy"],["infantry"],{width:12}],
["Irregulars",["irregular"],["infantry"],{width:12,volley:1}],
["Elite company",["elite"],["infantry"],{width:12,shieldwall:true}],
["Elite, no shieldwall",["elite"],["infantry"],{width:12}],
["Pikes, narrow",["pike"],["infantry"],{width:8}],
["Pikes, wide",["pike"],["infantry"],{width:20}],
["Scouts, clear shot",["scout"],["infantry"],{width:12,volley:3}],
["Archers, clear shot",["archer"],["infantry"],{width:12,volley:3}],
["Cavalry, open",["cavalry"],["infantry"],{width:12,charge:true,repeat:true}],
["Cavalry, no repeated charge",["cavalry"],["infantry"],{width:12,charge:true}],
["Knight company, open",["knight"],["infantry"],{width:12,charge:true,repeat:true}],
["Knight company, confined",["knight"],["infantry"],{width:8}],
["Knight company vs pikes",["knight"],["pike"],{width:8,charge:true,repeat:true}],
["Combined arms vs infantry",["infantry","archer","cavalry"],["infantry","infantry","infantry"],{width:36,volley:2,charge:true,repeat:true,shieldwall:true}],
["Knight/pike/archer vs infantry",["knight","pike","archer"],["infantry","infantry","infantry"],{width:24,volley:2,charge:true,repeat:true,shieldwall:true}],
["Combined arms mirror",["infantry","archer","cavalry"],["infantry","archer","cavalry"],{width:36,volley:2,charge:true,repeat:true,shieldwall:true}]];
let out=[];for(const [name,A,B,opt] of cases){let t=0,s=0,c=0,la=0,lb=0,charges=0;for(let i=0;i<N;i++){let x=tac(A,B,opt);t+=x.score;la+=x.lossA;lb+=x.lossB;charges+=x.chargeA;s+=card(A,B,opt,base);c+=card(A,B,opt,cand);}let pct=x=>+(x*100/N).toFixed(1);out.push({name,tactical:pct(t),base:pct(s),trial:pct(c),lossA:pct(la),lossB:pct(lb),charges:+(charges/N).toFixed(1)});}return {N,base,cand,out};}
const result=expanded(profiles);
const mirror=result.out.find(x=>x.name==="Combined arms mirror");
if(Math.abs(mirror.tactical-50)>6||Math.abs(mirror.base-50)>6||Math.abs(mirror.trial-50)>6)throw Error("Mirror check failed");
if(result.out.some(x=>!Number.isFinite(x.tactical)||x.lossA+x.lossB<1))throw Error("Invalid or inactive combat result");
console.log(JSON.stringify({version:rules.version,...result},null,2));
