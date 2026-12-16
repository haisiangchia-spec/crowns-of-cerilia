// Run: node scripts/test-army-engine.cjs
const E=require('../army-engine.js');
const rules=require('../rules.json');
let n=0;
function test(name,fn){if(!fn())throw Error("FAIL "+name);n++;console.log("PASS "+name);}
const c=E.cardFromRules(rules,"unit.anuire.infantry");
const cavalry=E.cardFromRules(rules,"unit.anuire.cavalry");
const pike=E.cardFromRules(rules,"unit.anuire.pike");
const b=(a=c,v=c,options={})=>E.init({commanders:[{battle:14},{battle:14}],units:[{id:"a",side:0,pos:2,card:a},{id:"b",side:1,pos:12,card:v}],...options});
test("normal success",()=>E.attackCheck(4,14,10).outcome==="success");
test("exact target critical",()=>E.attackCheck(4,14,11).outcome==="critical");
test("natural 20 fumble",()=>E.attackCheck(4,14,20).outcome==="fumble");
test("over20",()=>E.attackCheck(20,10,9).outcome==="critical");
test("negative target fumble cap",()=>E.attackCheck(-20,20,20).outcome==="fumble"&&E.attackCheck(-20,20,1).outcome==="failure");
test("morale",()=>E.moraleCheck(4,10,15).outcome==="critical");
test("forest movement",()=>E.moveLimit(b(cavalry,c,{terrain:"forest"}),{card:cavalry,hits:2,subdual:0})===1);
test("manual hold",()=>E.round(b(),{roll:()=>10,auto:false}).units.every(u=>u.pos===u.startPos));
test("illegal move rejects and original not mutated",()=>{const t=b();try{E.round(t,{roll:()=>10,auto:false,orders:{a:{move:[3,4]}}});return false}catch{return t.round===0}});
test("major storm",()=>E.simulate(b(c,c,{weather:"majorStorm"})).result.reason==="major storm");
test("deterministic sim",()=>JSON.stringify(E.simulate(b(),{seed:123}))===JSON.stringify(E.simulate(b(),{seed:123})));
test("finite casualties",()=>E.simulate(b(cavalry,pike),{seed:100}).units.every(u=>Number.isInteger(u.hits)));
test("charge and pike same phase",()=>{let out=E.round(b(cavalry,pike),{roll:()=>10,first:0,auto:false,orders:{a:{move:[7,12]}}});return out.events.some(e=>e.type==="attack"&&e.from==="a"&&e.kind==="charge")&&out.events.some(e=>e.type==="attack"&&e.from==="b"&&e.hits===2)});
test("simultaneous lethal melee",()=>{let out=E.round(b(),{roll:()=>11,auto:false,orders:{a:{move:[7]},b:{move:[7]}}});return out.units.every(u=>u.hits===0)&&out.result.winner===null});
test("withdraw reserve",()=>{let t=b();t.units[0].pos=15;let out=E.round(t,{roll:()=>10,auto:false,withdraw:[0]});return out.units[0].removed==="withdrawn"&&out.result.winner===1});
test("conditional missile unavailable",()=>E.cardFromRules(rules,"unit.anuire.irregular").missile===null);
test("conditional missile approved",()=>E.cardFromRules(rules,"unit.anuire.irregular",{rangedDetachment:true}).missile===2);
test("charge restricted in forest",()=>{let t=b(cavalry,pike,{terrain:"forest"});t.units[0].pos=7;let out=E.round(t,{roll:()=>10,auto:false,orders:{a:{move:[12]}}});return !out.events.some(e=>e.kind==="charge")});
test("no optional shieldwall by default",()=>!c.shieldFormation&&E.cardFromRules(rules,"unit.anuire.infantry",{shieldFormation:true}).shieldFormation);
console.log(n+" tests passed");
