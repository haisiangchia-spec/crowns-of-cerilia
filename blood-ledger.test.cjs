const assert=require('node:assert/strict');const E=require('./engine.js');
const day=(d,battle,round)=>({day:d,battle,round});
const limit={period:'day',count:1};
assert.equal(E.bloodUsageAvailable([{id:'fear',day:1,battle:'a'}],'fear',day(1,'b',1),limit),false);
assert.equal(E.bloodUsageAvailable([{id:'fear',day:1}],'fear',day(2),limit),true);
assert.equal(E.bloodUsageAvailable([{id:'travel',day:7}],'travel',day(8),{period:'week',count:1}),true);
const s={version:1,clock:day(1,'a',1),uses:[{id:'fear',day:1}],effects:[{id:'fear',end:{battle:'a',round:2}}]};
assert.equal(E.advanceBloodState(JSON.parse(JSON.stringify(s)),day(1,'a',2)).expired.length,1);
assert.equal(E.advanceBloodState(s,day(1,'b',1)).expired.length,1);
assert.throws(()=>E.advanceBloodState(s,day(0)));
assert.equal(E.endBloodEffect(s,'fear',day(1,'a',1)).state.effects.length,0);
assert.equal(s.effects.length,1);
console.log('Blood ledger regression checks passed');

const rules=require('./rules.json');
for(const p of rules.blood.filter(b=>b.personalEffect))for(const tier of p.tiers)assert.ok(p.activation[tier].personal);
assert.equal(rules.blood.find(b=>b.id==='blood.healing').activation.Great.tactical.additionalLimits[0].period,'battle');

assert.equal(E.validateBloodTravel('Brenna',{companions:2,companionsWilling:true,destinationKnown:true,destination:'Haes',connectedRoads:true}),null);
assert.ok(E.validateBloodTravel('Brenna',{companions:6}));
assert.ok(E.validateBloodTravel('Azrai',{companions:0,destinationKnown:true,destination:'Haes',night:false,shadowIntersection:true}));
const disguise={version:1,clock:{day:1,minute:1435},uses:[],effects:[{id:'disguise',end:{minute:1450}}]};
assert.equal(E.advanceBloodState(disguise,{day:2,minute:9}).expired.length,0);
assert.equal(E.advanceBloodState(disguise,{day:2,minute:10}).expired.length,1);
