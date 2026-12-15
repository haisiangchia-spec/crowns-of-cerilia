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

const baseModel={W:2,Might:1,Will:0,Fate:1,F:4,S:3};
const animalEffect={kind:'transformation',payload:{form:'animal',totem:'wolf'}};
const wolf=E.bloodFormProfile(baseModel,animalEffect,{approved:true,totem:'wolf',F:3,S:4,W:99,Might:99,rules:['Swift']});
assert.equal(wolf.W,2);assert.equal(wolf.Might,1);assert.equal(wolf.S,4);assert.equal(baseModel.S,3);
assert.throws(()=>E.bloodFormProfile(baseModel,animalEffect,{approved:true,totem:'lion'}));
assert.equal(E.bloodFormProfile(baseModel,{kind:'transformation',payload:{form:'shadow'}}).attacksDisabled,true);
assert.equal(E.animalAffinityAction('Minor','Reynir',{approved:true,totem:'wolf',action:'empathy',distance:18,mutualVisibility:true}).ok,true);
assert.equal(E.animalAffinityAction('Major','Reynir',{approved:true,totem:'wolf',action:'locate',distance:100,concentratedRound:true}).ok,false);

const summon={kind:'summon',id:'blood.elemental-control',end:{battle:'a',round:12},payload:{entityId:'elemental-1',element:'air',firstRound:2}};
const air={approved:true,element:'air',Might:3,W:2};
assert.equal(E.summonedBloodCreature(summon,air,{day:1,battle:'a',round:1}).canAct,false);
assert.equal(E.summonedBloodCreature(summon,air,{day:1,battle:'a',round:2}).Might,0);
assert.throws(()=>E.summonedBloodCreature(summon,air,{day:1,battle:'a',round:12}));
assert.deepEqual(E.expiredSummonIds([summon]),['elemental-1']);
assert.equal(E.bloodUsageAvailable([{id:'blood.elemental-control:summon',day:1}],'blood.elemental-control:secondary',{day:1},{period:'day',count:1}),true);

const shield={id:'shield-1',kind:'shield',living:false,magical:false};
const sword={id:'sword-1',kind:'weapon',living:false,magical:false};
assert.equal(E.decayTarget({mode:'personal',item:shield,volume:0.5}),null);
assert.ok(E.decayTarget({mode:'personal',item:shield,volume:0.51}));
assert.ok(E.decayTarget({mode:'tactical',item:{...shield,magical:true},resisted:false}));
assert.equal(E.applyEquipmentDecay([shield,sword],'shield-1')[0].destroyed,true);
assert.equal(E.applyEquipmentDecay([shield,sword],'shield-1',true)[0].destroyed,undefined);
assert.equal(shield.destroyed,undefined);
assert.throws(()=>E.applyEquipmentDecay([shield,shield],'shield-1'));

assert.equal(rules.blood.filter(b=>b.tiers.length).length,29);
assert.equal(rules.blood.find(b=>b.id==='blood.fear').activation.Major.tactical.limit.count,3);
assert.equal(rules.blood.find(b=>b.id==='blood.courage').tactical.Minor[0].rule,'Fearless');

assert.throws(()=>E.summonedBloodCreature(summon,{...air,A:3},{day:1,battle:'a',round:2}));
assert.equal(E.summonedBloodCreature(summon,{...air,Will:5,Fate:2},{day:1,battle:'a',round:2}).Will,0);
assert.equal(rules.blood.find(b=>b.id==='blood.fear').activation.Major.tactical.additionalLimits[0].count,2);

assert.equal(E.opposedD20({rating:14,roll:12},{rating:15,roll:9}).winner,'left');
assert.equal(E.opposedD20({rating:14,roll:12},{rating:15,roll:15}).winner,'right');
assert.equal(E.opposedD20({rating:14,roll:14},{rating:15,roll:15}).outcome,'tie');
assert.equal(E.opposedD20({rating:0,roll:1},{rating:0,roll:20}).outcome,'bothFailed');
assert.equal(E.personalModifier('hard',[{group:'weather',value:-3},{group:'weather',value:-5},{group:'equipment',value:2}]).total,-8);
assert.equal(E.personalModifier('standard',[{group:'a',value:10},{group:'b',value:10}]).total,10);
assert.equal(E.upgradeBloodPower({dead:true},rules,{approved:true},{phase:'developedPlayer'}).ok,false);

assert.equal(E.personalAssistance([{id:'a',approved:true,rating:10,roll:10},{id:'b',approved:true,rating:10,roll:4},{id:'c',approved:true,rating:10,roll:20}]).bonus,1);
assert.throws(()=>E.personalAssistance([{id:'a',approved:true,rating:10,roll:1},{id:'a',approved:true,rating:10,roll:1}]));
assert.equal(E.personalGroupCheck([{id:'a',rating:10,roll:10},{id:'b',rating:10,roll:20}]).ok,true);
assert.equal(E.personalGroupCheck([{id:'a',rating:10,roll:10},{id:'b',rating:10,roll:20}],'all').ok,false);
const bx={errors:[],bloodPowers:[{id:'blood.iron-will',tier:'Minor'},{id:'blood.fear',tier:'Major'}]};
assert.equal(E.contextualBloodBonus(bx,rules,{derivation:'Azrai'},'Discipline',{approved:true,resistance:'fear'}).bonus,5);
assert.equal(E.contextualBloodBonus(bx,rules,{derivation:'Azrai'},'Discipline',{}).bonus,0);

let task=E.startPersonalTask({goal:3,attempts:3});
let step=E.advancePersonalTask(task,{rating:10,roll:10});assert.equal(step.state.progress,2);assert.equal(task.progress,0);
step=E.advancePersonalTask(step.state,{rating:10,roll:20});assert.equal(step.state.progress,1);assert.equal(step.complication,true);
step=E.advancePersonalTask(step.state,{rating:10,roll:10});assert.equal(step.state.status,'completed');
assert.throws(()=>E.advancePersonalTask(step.state,{rating:10,roll:1}));
assert.equal(E.advancePersonalTask(E.startPersonalTask({goal:4,attempts:1}),{rating:10,roll:1}).state.status,'failed');
let contest=E.startPersonalContest({goal:2,rounds:3});
contest=E.advancePersonalContest(contest,{rating:10,roll:9},{rating:10,roll:8}).state;
contest=E.advancePersonalContest(contest,{rating:10,roll:10},{rating:10,roll:10}).state;
assert.equal(contest.left,1);assert.equal(contest.right,0);
contest=E.advancePersonalContest(contest,{rating:10,roll:8},{rating:10,roll:9}).state;assert.equal(contest.status,'draw');
assert.throws(()=>E.advancePersonalContest(contest,{rating:10,roll:1},{rating:10,roll:1}));

const tie={subject:'lord',attitude:0,events:[]};
const ev={approved:true,id:'rescue',reason:'Rescued household',delta:1};
const friendly=E.updateSocialTie(tie,ev);assert.equal(friendly.attitude,1);assert.equal(tie.attitude,0);
assert.throws(()=>E.updateSocialTie(friendly,ev));
assert.equal(E.updateSocialTie({...tie,attitude:2},ev).attitude,2);
assert.equal(E.socialEncounter({}, {}, rules,{approved:true,stakes:'marriage',skill:'Romance',disposition:'refused',feasible:true}).outcome,'unavailable');
assert.equal(E.socialEncounter({}, {}, rules,{approved:true,stakes:'access',skill:'Diplomacy',disposition:'reluctant',feasible:true}).ok,false);
const actor={species:'human',age:25,attributes:{STR:10,DEX:10,CON:10,INT:12,APP:12,BLD:0},skills:{Diplomacy:12}};
const lord={species:'human',age:25,attributes:{STR:10,DEX:10,CON:10,INT:12,APP:12,BLD:0},skills:{Intrigue:12}};
const social=E.socialEncounter(actor,lord,rules,{approved:true,stakes:'bridge access',skill:'Diplomacy',disposition:'reluctant',feasible:true,opposed:true,defenceSkill:'Intrigue',roll:12,defenceRoll:8});
assert.equal(social.ok,true,JSON.stringify(social));assert.equal(social.agreement,true);assert.equal(social.relationshipDelta,0);

const explorer={species:'human',age:25,attributes:{STR:10,DEX:10,CON:10,INT:12,APP:10,BLD:0},skills:{Endurance:10,Swimming:10,Awareness:10}};
const hazard={approved:true,hazard:'drowning',severity:'lethal',eventId:'river-1',roll:20};
const drowning=E.resolveEnvironmentalHazard(explorer,rules,hazard);
assert.equal(drowning.ok,true,JSON.stringify(drowning));assert.equal(drowning.injury.level,'mortal');assert.equal(drowning.requiresImmediateCheck,true);assert.equal(explorer.injuries,undefined);
assert.equal(E.resolveEnvironmentalHazard(drowning.record,rules,hazard).ok,false);
const tired=E.resolveEnvironmentalHazard(explorer,rules,{approved:true,hazard:'fatigue',severity:'minor',eventId:'march-1',roll:20});assert.equal(tired.fatigue.penalty,-5);assert.equal(tired.injury,null);
const trap=E.resolveEnvironmentalHazard(explorer,rules,{approved:true,hazard:'trap',severity:'lethal',eventId:'trap-1',roll:20});assert.equal(trap.detected,false);assert.equal(trap.injury,null);
assert.equal(E.resolveEnvironmentalHazard(explorer,rules,{...hazard,roll:5}).injury,null);

const wc={};const w1=E.spendPersonalWill(wc,2,1,1);assert.equal(E.personalWillState(w1,2,1).remaining,1);assert.equal(E.personalWillState(w1,2,2).remaining,1);assert.throws(()=>E.spendPersonalWill(w1,2,1,2));assert.equal(E.personalWillState(E.recoverPersonalWill(w1,2,{approved:true,fullRest:true,inEncounter:false,day:2}),2,2).remaining,2);assert.throws(()=>E.recoverPersonalWill(w1,2,{approved:true,fullRest:true,inEncounter:false,day:1}));
const magician={species:'human',age:35,attributes:{STR:6,DEX:6,CON:10,INT:14,APP:6,BLD:0},skills:{'Arcane Magic':10,Discipline:10},tradition:'arcane',arts:{Creo:4,Ignem:4},spells:['spell.kindle'],talents:['Magical Reserves I']};
const castReq={approved:true,mode:'personal',inCombat:false,combatCarryover:false,kind:'formulaic',spellId:'spell.kindle',day:1,roll:10,resistanceRequired:false};
const casting=E.castPersonalMagic(magician,rules,castReq);assert.equal(casting.ok,true,JSON.stringify(casting));assert.equal(casting.applied,true);assert.equal(casting.record.willState.spent,1);assert.equal(E.castPersonalMagic(magician,rules,{...castReq,inCombat:true}).ok,false);

const fatigued={...explorer,fatigue:{penalty:-5,skills:['Endurance'],expires:'adequate rest'}};
assert.equal(E.resolveSkill(fatigued,rules,'Endurance',5).fatiguePenalty,-5);
assert.equal(E.resolveSkill(E.clearPersonalFatigue(fatigued,{approved:true,adequateRest:true,inEncounter:false}),rules,'Endurance',5).fatiguePenalty,0);
assert.throws(()=>E.resolveSkill(drowning.record,rules,'Swimming',1));
assert.equal(tired.record.fatigue.penalty,-5);
assert.equal(E.castPersonalMagic(magician,rules,{...castReq,resistanceRequired:true,resistance:{approved:true,rating:20,roll:20}}).ok,false);
assert.equal(E.castPersonalMagic(magician,rules,{...castReq,resistanceRequired:true,resistance:{approved:true,record:explorer,skill:'Endurance',roll:10}}).ok,true);
assert.throws(()=>E.recoverPersonalWill(w1,2,{approved:true,fullRest:true,day:2}));

const audited={...explorer,equipment:['gear.sword','gear.mail','gear.shield'],traits:{Valorous:18},valorous:10};
const ap=E.tacticalProfileAudit(audited,rules);assert.equal(ap.profile.C,'5+');assert.equal(ap.profile.D,6);assert.equal(ap.profile.Sv,'—');assert.equal(ap.readyForFootProfile,true,JSON.stringify(ap.issues));
assert.equal(E.tacticalProfileAudit(explorer,rules).readyForFootProfile,false);
assert.equal(E.tacticalProfileAudit(drowning.record,rules).readyForFootProfile,false);
assert.equal(E.evaluate(magician,rules).spells.find(s=>s.id==='spell.kindle').castingCandidate,4);

let enc=E.startTacticalEncounter({id:'gate',day:1,sides:['players','gm']});
enc=E.tacticalPriorityRoll(enc,[3,3]);assert.equal(enc.chooser,null);
enc=E.tacticalPriorityRoll(enc,[5,2]);assert.equal(enc.chooser,'players');
enc=E.chooseTacticalPriority(enc,'players','gm');assert.equal(enc.priority,'gm');
enc=E.advanceTacticalPhase(enc,{approved:true,endPriorityResolved:true});assert.equal(enc.activeSide,'gm');
assert.throws(()=>E.finishTacticalSide(enc,'players',true));
enc=E.finishTacticalSide(enc,'gm',true);enc=E.finishTacticalSide(enc,'players',true);
enc=E.advanceTacticalPhase(enc,{approved:true,phaseEffectsResolved:true});assert.equal(enc.phase,'shoot');
enc=E.finishTacticalSide(enc,'gm',true);enc=E.finishTacticalSide(enc,'players',true);
enc=E.advanceTacticalPhase(enc,{approved:true,phaseEffectsResolved:true});assert.equal(enc.phase,'fight');
enc=E.advanceTacticalPhase(enc,{approved:true,phaseEffectsResolved:true,engagementsResolved:true});
enc=E.advanceTacticalPhase(enc,{approved:true,endEffectsResolved:true,objectivesChecked:true});
enc=E.tacticalPriorityRoll(enc,[4,4]);assert.equal(enc.chooser,'gm');assert.equal(enc.round,2);
assert.equal(E.tacticalEncounterClock(enc).battle,'gate');

assert.equal(E.tacticalMovementCost([{distance:2,terrain:'open'},{distance:2,terrain:'difficult'}]),6);
assert.equal(E.tacticalTraversal({kind:'jump',roll:4,remaining:4,distance:1,modelHeight:2,obstacleHeight:1.5}).chargeException,true);
assert.equal(E.tacticalTraversal({kind:'climb',roll:6,remaining:4,distance:5,modelHeight:2,obstacleHeight:5}).crossed,false);
assert.equal(E.tacticalTraversal({kind:'leap',roll:1,remaining:4,distance:3,modelHeight:2,gapWidth:3}).fall,true);
let moveEnc=E.startTacticalEncounter({id:'move-test',day:1,sides:['a','b']});moveEnc=E.chooseTacticalPriority(E.tacticalPriorityRoll(moveEnc,[6,1]),'a','a');moveEnc=E.advanceTacticalPhase(moveEnc,{approved:true,endPriorityResolved:true});
const mover={id:'m',side:'a',M:6};const path={approved:true,geometryApproved:true,pathClear:true,intent:'move',segments:[{distance:3,terrain:'difficult'}]};
const moved=E.validateTacticalMove(moveEnc,mover,path);assert.equal(moved.ok,true);assert.equal(moved.cost,6);
assert.equal(E.validateTacticalMove(moveEnc,moved.model,path).ok,false);
assert.equal(E.validateTacticalMove(moveEnc,mover,{...path,enteredZones:[{id:'enemy',first:true}]}).ok,false);
assert.equal(E.validateTacticalMove(moveEnc,mover,{...path,intent:'charge',targets:[{id:'enemy',side:'b',visibleAtStart:true,baseContact:true}],enteredZones:[{id:'enemy',first:true}]}).ok,true);
assert.equal(E.validateTacticalMove(moveEnc,{...mover,prone:true},path).ok,false);

assert.deepEqual(E.woundTarget(2,7),[6,4]);assert.deepEqual(E.woundTarget(1,9),[]);assert.deepEqual(E.woundTarget(4,1),[3]);assert.equal(E.tacticalWound(2,7,[6,4]).wounded,true);assert.equal(E.tacticalWound(2,7,[6,3]).wounded,false);
let se=E.finishTacticalSide(moveEnc,'a',true);se=E.finishTacticalSide(se,'b',true);se=E.advanceTacticalPhase(se,{approved:true,phaseEffectsResolved:true});
const archer={id:'archer',side:'a',M:6,Sv:'4+',rangedWeapon:'gear.bow'};const enemy={id:'enemy',side:'b',D:4};const shot={approved:true,visible:true,distance:20,hitRoll:4,woundRolls:[5]};
const sr=E.resolveTacticalShot(se,archer,enemy,shot);assert.equal(sr.ok,true,JSON.stringify(sr));assert.equal(sr.pendingWound.modelId,'enemy');assert.equal(E.resolveTacticalShot(se,sr.shooter,enemy,shot).ok,false);
assert.equal(E.resolveTacticalShot(se,{...archer,rangedWeapon:'gear.crossbow',lastMoveEncounter:se.id,lastMoveRound:se.round,movementSpent:1},enemy,shot).ok,false);
assert.equal(E.resolveTacticalShot(se,archer,enemy,{...shot,obstructions:[{kind:'terrain',roll:3}]}).pendingWound,null);
assert.equal(E.resolveTacticalShot(se,archer,enemy,{...shot,obstructions:[{kind:'model',id:'ally',side:'a',D:3,roll:3}]}).ok,false);

const fe=E.advanceTacticalPhase(E.finishTacticalSide(E.finishTacticalSide(se,'a',true),'b',true),{approved:true,phaseEffectsResolved:true});
const fighters=[{id:'sword',side:'a',F:4,A:2,S:3,D:5},{id:'spear',side:'a',F:3,A:1,S:3,D:4,supports:'sword',supportApproved:true},{id:'foe',side:'b',F:3,A:1,S:3,D:4}];
const fightReq={id:'f1',approved:true,geometryApproved:true,duelRolls:{sword:[5,2],spear:[1],foe:[5]},retreat:{foe:'trapped'},strikes:[{attackerId:'sword',targetId:'foe',woundRolls:[[5],[4]]},{attackerId:'sword',targetId:'foe',woundRolls:[[6],[1]]},{attackerId:'spear',targetId:'foe',woundRolls:[[5],[2]]}]};
const fr=E.resolveTacticalFight(fe,fighters,fightReq);
assert.equal(fr.ok,true,JSON.stringify(fr));assert.equal(fr.winner,'a');assert.deepEqual(fr.pendingWounds,[{modelId:'foe',count:3}]);
assert.equal(E.resolveTacticalFight(fr.encounter,fighters,{...fightReq,id:'f2'}).ok,false);
assert.equal(E.resolveTacticalFight(fe,fighters,{...fightReq,strikes:[]}).ok,false);
assert.equal(E.resolveTacticalFight(fe,fighters,{...fightReq,retreat:{foe:'backedAway'}}).ok,false);
assert.equal(E.resolveTacticalFight(fe,fighters.map(m=>m.id==='foe'?{...m,F:4}:m),fightReq).ok,false);
assert.equal(E.resolveTacticalFight(fe,fighters.map(m=>m.id==='foe'?{...m,F:4}:m),{...fightReq,tieRoll:2}).ok,true);
assert.equal(E.resolveTacticalFight(fe,fighters,{...fightReq,strikes:fightReq.strikes.map(a=>({...a,targetId:'spear'}))}).ok,false);

const heroicFighters=fighters.map(m=>({...m,Might:1,Fate:2}));
const boostedFight=E.resolveTacticalFight(fe,heroicFighters,{...fightReq,duelMight:[{modelId:'sword',index:0,amount:1}]});
assert.equal(boostedFight.ok,true,JSON.stringify(boostedFight));
assert.equal(E.tacticalHeroicRemaining(boostedFight.encounter,heroicFighters[0],'Might'),0);
assert.equal(E.resolveTacticalFight(fe,heroicFighters,{...fightReq,duelMight:[{modelId:'sword',index:0,amount:2}]}).ok,false);
const pendingId=boostedFight.encounter.pendingHeroicWounds[0].id;
const fateResult=E.resolveTacticalFate(boostedFight.encounter,heroicFighters[2],{approved:true,woundId:pendingId,rolls:[{roll:2},{roll:3,might:1}]});
assert.equal(fateResult.ok,true,JSON.stringify(fateResult));
assert.equal(fateResult.saved,true);
assert.equal(E.tacticalHeroicRemaining(fateResult.encounter,heroicFighters[2],'Fate'),0);
assert.equal(E.tacticalHeroicRemaining(fateResult.encounter,heroicFighters[2],'Might'),0);
assert.equal(E.resolveTacticalFate(fateResult.encounter,heroicFighters[2],{approved:true,woundId:pendingId,rolls:[]}).ok,false);
const unsaved=E.resolveTacticalFate(fateResult.encounter,heroicFighters[2],{approved:true,woundId:fateResult.encounter.pendingHeroicWounds[1].id,rolls:[]});
assert.deepEqual(unsaved.wound,{modelId:'foe',count:1});

const rangedHero={...archer,Might:2,Fate:1};
const rangedBoost=E.resolveTacticalShot(se,rangedHero,enemy,{...shot,hitRoll:3,hitMight:1,woundRolls:[4],woundMight:[1]});
assert.equal(rangedBoost.ok,true,JSON.stringify(rangedBoost));
assert.equal(E.tacticalHeroicRemaining(rangedBoost.encounter,rangedHero,'Might'),0);
assert.equal(rangedBoost.pendingWound.modelId,'enemy');
assert.equal(E.resolveTacticalShot(rangedBoost.encounter,rangedBoost.shooter,enemy,shot).ok,false);
const rangedSave=E.resolveTacticalFate(rangedBoost.encounter,{...enemy,Fate:1},{approved:true,woundId:rangedBoost.encounter.pendingHeroicWounds[0].id,rolls:[{roll:4}]});
assert.equal(rangedSave.saved,true);
const thrower={...archer,rangedWeapon:'gear.javelin'};
const throwReq={...shot,chargeThrow:true,chargeApproved:true,chargePath:true,distance:1,woundRolls:[5]};
const chargeShot=E.resolveTacticalShot(moveEnc,thrower,enemy,throwReq);
assert.equal(chargeShot.ok,true,JSON.stringify(chargeShot));
assert.equal(chargeShot.chargeContinuation.requiredIfAlive,true);
assert.equal(E.resolveTacticalShot(moveEnc,chargeShot.shooter,enemy,throwReq).ok,false);
assert.equal(E.resolveTacticalShot(moveEnc,thrower,enemy,{...throwReq,distance:2}).ok,false);
assert.equal(E.resolveTacticalShot(se,chargeShot.shooter,enemy,shot).ok,false);

const horse={id:'horse',M:10,F:2,S:3,D:4,A:0,W:1};
const knight=E.tacticalMount({...fighters[0],M:6,Might:1},horse);
assert.equal(knight.M,10);
const mountedEnemy=E.tacticalMount({...enemy,M:6}, {...horse,id:'enemyHorse'});
const mountShot=E.resolveTacticalShot(se,archer,mountedEnemy,{...shot,cavalryRoll:2});
assert.equal(mountShot.ok,true,JSON.stringify(mountShot));assert.equal(mountShot.victimId,'enemyHorse');
const sharpShot=E.resolveTacticalShot(se,{...archer,specialRules:['Sharpshooter']},mountedEnemy,{...shot,targetPart:'mount'});
assert.equal(sharpShot.ok,true,JSON.stringify(sharpShot));assert.equal(sharpShot.cavalryPart,'mount');
const riderShot=E.resolveTacticalShot(se,archer,mountedEnemy,{...shot,cavalryRoll:5});
assert.equal(riderShot.victimId,'enemy');
const thrown=E.tacticalThrownRider(fe,knight,{approved:true,cause:'mountSlain',roll:5,might:1});
assert.equal(thrown.ok,true,JSON.stringify(thrown));assert.equal(thrown.model.M,6);assert.equal(thrown.model.mounted,false);assert.equal(thrown.model.activationLost,false);
const fallen=E.tacticalThrownRider(fe,knight,{approved:true,cause:'knockedProne',woundRolls:[6]});
assert.equal(fallen.ok,true,JSON.stringify(fallen));assert.equal(fallen.model.prone,true);assert.equal(fallen.model.cannotStrike,true);
const charging={...knight,lastMoveEncounter:fe.id,lastMoveRound:fe.round,engagedTargets:['foe']};
const chargeFight=E.resolveTacticalFight(fe,[charging,fighters[2]],{...fightReq,duelRolls:{sword:[6,5,4],foe:[3]},retreat:{foe:'backedAway'},strikes:Array.from({length:3},()=>({attackerId:'sword',targetId:'foe',woundRolls:[[5],[5]]}))});
assert.equal(chargeFight.ok,true,JSON.stringify(chargeFight));assert.deepEqual(chargeFight.knockedProne,['foe']);

const mountedMover={...knight,side:moveEnc.activeSide};
const dismount=E.tacticalDismount(moveEnc,mountedMover,{approved:true,geometryApproved:true});
assert.equal(dismount.ok,true,JSON.stringify(dismount));assert.equal(dismount.model.mounted,false);assert.equal(dismount.model.M,6);
assert.equal(E.tacticalDismount(moveEnc,dismount.model,{approved:true,geometryApproved:true}).ok,false);
assert.throws(()=>E.tacticalMount(knight,horse));
const nextRoundRider=E.tacticalRoundModel({...fe,round:fe.round+1},fallen.model);
assert.equal(nextRoundRider.prone,true);assert.equal(!!nextRoundRider.cannotStrike,false);assert.equal(!!nextRoundRider.activationLost,false);
const difficultMove=E.validateTacticalMove(moveEnc,mountedMover,{approved:true,geometryApproved:true,pathClear:true,intent:'move',segments:[{terrain:'difficult',distance:2}]});
assert.equal(difficultMove.ok,true,JSON.stringify(difficultMove));assert.equal(difficultMove.cost,8);assert.equal(difficultMove.model.difficultTerrain,true);
assert.equal(E.validateTacticalMove(moveEnc,mountedMover,{approved:true,geometryApproved:true,pathClear:true,intent:'move',segments:[{terrain:'climb',distance:1}]}).ok,false);

const hw=E.openTacticalHeroics(moveEnc,{approved:true,beforeActions:true});
const ha={id:'heroA',side:'a',hero:true,Might:2,heroicActions:['March']};
const hb={id:'heroB',side:'b',hero:true,Might:1};
const hd=E.declareTacticalHeroic(hw,ha,{approved:true,action:'Move'});
assert.equal(hd.ok,true,JSON.stringify(hd));
assert.equal(E.tacticalHeroicRemaining(hd.encounter,ha,'Might'),1);
assert.equal(E.declareTacticalHeroic(hd.encounter,ha,{approved:true,action:'March'}).ok,false);
assert.equal(E.declareTacticalHeroic(hw,hb,{approved:true,action:'March'}).ok,false);
assert.equal(E.declareTacticalHeroic(hw,ha,{approved:true,action:'March'}).ok,true);
assert.equal(E.declareTacticalHeroic(hw,{...ha,mightLocked:true},{approved:true,action:'Move'}).ok,false);
assert.equal(E.declareTacticalHeroic(hw,{...ha,Might:0},{approved:true,action:'Move'}).ok,false);
assert.equal(E.declareTacticalHeroic(hw,ha,{approved:true,action:'Strike'}).ok,false);
const hd2=E.declareTacticalHeroic(hd.encounter,hb,{approved:true,action:'Move'});
assert.equal(hd2.ok,true);
assert.throws(()=>E.closeTacticalHeroics(hd2.encounter,{approved:true}));
const hc=E.closeTacticalHeroics(hd2.encounter,{approved:true,precedenceRoll:6});
assert.deepEqual(hc.heroicWindow.order,[hd2.declaration.id,hd.declaration.id]);
assert.equal(E.declareTacticalHeroic(hc,ha,{approved:true,action:'Move'}).ok,false);

const heroGroup=E.beginTacticalHeroicGroup(hc,hb,{approved:true,members:[{id:'escort',side:'b',distance:4}]});
assert.equal(heroGroup.ok,true,JSON.stringify(heroGroup));
assert.equal(E.beginTacticalHeroicGroup(hc,ha,{approved:true}).ok,false);
assert.equal(E.beginTacticalHeroicGroup(hc,hb,{approved:true,members:[{id:'far',side:'b',distance:7}]}).ok,false);
const holdPath={approved:true,geometryApproved:true,pathClear:true,intent:'hold',segments:[]};
assert.equal(E.validateTacticalMove(heroGroup.encounter,{id:'escort',side:'b',M:6},holdPath).ok,false);
const heroMoved=E.validateTacticalMove(heroGroup.encounter,{...hb,M:6},holdPath);
assert.equal(heroMoved.ok,true,JSON.stringify(heroMoved));
const heroDone=E.completeTacticalHeroicMember(heroGroup.encounter,heroMoved.model,{approved:true});
const escortMoved=E.validateTacticalMove(heroDone,{id:'escort',side:'b',M:6},holdPath);
assert.equal(escortMoved.ok,true);
assert.throws(()=>E.finishTacticalHeroicGroup(heroDone,{approved:true}));
const escortDone=E.completeTacticalHeroicMember(heroDone,escortMoved.model,{approved:true});
const groupDone=E.finishTacticalHeroicGroup(escortDone,{approved:true});
assert.equal(E.beginTacticalHeroicGroup(groupDone,ha,{approved:true}).ok,true);
const marchDeclaration=E.declareTacticalHeroic(hw,ha,{approved:true,action:'March'});
const marchClosed=E.closeTacticalHeroics(marchDeclaration.encounter,{approved:true});
const marchApplied=E.applyTacticalMarch(marchClosed,ha,{approved:true});
assert.equal(marchApplied.ok,true,JSON.stringify(marchApplied));
const marchMove=E.validateTacticalMove(marchApplied.encounter,{...ha,side:moveEnc.activeSide,M:6},{...holdPath,intent:'move',segments:[{terrain:'open',distance:9}]});
assert.equal(marchMove.ok,true,JSON.stringify(marchMove));
assert.equal(marchMove.remaining,0);


/* Tracked wound lifecycle, including mounted casualties and healing. */
{
 const init=E.startTacticalEncounter({id:'tracked',day:1,sides:['a','b']});
 const hero={id:'trackedHero',side:'a',W:2,Fate:1,Might:0,D:5,M:6,C:'7+'};
 const ally={id:'trackedAlly',side:'a',W:1,D:4,M:6};
 const foe={id:'trackedFoe',side:'b',W:1,D:4,M:6};
 const rider=E.tacticalMount({id:'trackedRider',side:'b',W:2,D:5,M:6,Fate:1,Might:0,specialRules:['Horse Lord']},{id:'trackedHorse',M:10,W:1,D:4,S:3,F:2,A:0});
 const roster=E.registerTacticalWoundRoster(init,[hero,ally,foe,rider],{approved:true});
 assert.equal(roster.armyMorale.a.starting,2);assert.equal(roster.armyMorale.b.starting,2);
 assert.throws(()=>E.registerTacticalWoundRoster(init,[hero,hero,foe],{approved:true}));
 const fight={...roster,phase:'fight',pendingHeroicWounds:[{id:'w1',modelId:hero.id,resolved:false},{id:'w2',modelId:hero.id,resolved:false},{id:'w3',modelId:hero.id,resolved:false},{id:'w4',modelId:hero.id,resolved:false}]};
 const save=E.resolveTacticalFate(fight,hero,{approved:true,woundId:'w1',rolls:[{roll:4}]});
 assert.equal(save.ok,true);assert.equal(save.model.woundsLost,0);assert.equal(save.encounter.pendingHeroicWounds[0].applied,true);
 const hit=E.resolveTacticalFate(save.encounter,hero,{approved:true,woundId:'w2',rolls:[]});
 assert.equal(hit.ok,true);assert.equal(hit.model.woundsLost,1);assert.equal(hit.model.removed,false);
 const dead=E.resolveTacticalFate(hit.encounter,hero,{approved:true,woundId:'w3',rolls:[]});
 assert.equal(dead.ok,true);assert.equal(dead.model.removed,true);assert.equal(dead.model.woundsLost,2);assert.equal(dead.encounter.armyMorale.a.lost,1);assert.equal(dead.encounter.casualties.length,1);
 assert.equal(dead.encounter.pendingHeroicWounds[3].discarded,true);assert.equal(E.tacticalPendingDamage(dead.encounter),false);
 assert.equal(E.resolveTacticalFate(dead.encounter,hero,{approved:true,woundId:'w3',rolls:[]}).ok,false);
 assert.equal(E.tacticalRoundModel(dead.encounter,hero).removed,true);
 const shot={...roster,phase:'shoot',pendingHeroicWounds:[{id:'horse1',modelId:rider.mount.id,resolved:false}]};
 const mountSaved=E.resolveTacticalMountFate(shot,rider,{approved:true,woundId:'horse1',rolls:[{roll:4}]});
 assert.equal(mountSaved.ok,true);assert.equal(mountSaved.model.mount.removed,false);
 const mountLost=E.resolveTacticalMountFate(shot,rider,{approved:true,woundId:'horse1',rolls:[]});
 assert.equal(mountLost.ok,true);assert.equal(mountLost.model.mount.removed,true);assert.equal(mountLost.encounter.armyMorale.b.lost,0);
 assert.equal(E.tacticalPendingDamage(mountLost.encounter),true);
 assert.throws(()=>E.advanceTacticalPhase({...mountLost.encounter,completedSides:['a','b']},{approved:true,phaseEffectsResolved:true}));
 const fall=E.tacticalThrownRider(mountLost.encounter,rider,{approved:true,cause:'mountSlain',roll:6});
 assert.equal(fall.ok,true);assert.equal(fall.model.mounted,false);assert.equal(E.tacticalPendingDamage(fall.encounter),false);
 const healEncounter={...hit.encounter,phase:'move',pendingHeroicWounds:[],pendingMagic:[{id:'heal1',casterId:ally.id,targetId:hero.id,resolved:true,resisted:false,definition:{kind:'heal'},channelled:false}]};
 const healed=E.resolveTacticalSupportSpell(healEncounter,ally,hero,{approved:true,id:'heal1'});
 assert.equal(healed.ok,true);assert.equal(healed.model.woundsLost,0);assert.equal(healed.encounter.woundRoster[hero.id].lost,0);
}


{
 const p=E.startTacticalEncounter({id:'leadership-check',day:1,sides:['a','b']});
 const initial=E.tacticalPriorityRoll(p,[2,5]);
 const seer={id:'seer',side:'a',specialRules:['Foresight']};
 const foresight=E.tacticalForesight(initial,seer,{approved:true,roll:6});
 assert.equal(foresight.ok,true);assert.equal(foresight.encounter.chooser,'a');
 assert.equal(E.tacticalForesight(foresight.encounter,seer,{approved:true,roll:6}).ok,false);
 const target={id:'resister',side:'b',Will:0,Might:0,blood:[{power:'blood.resistance',tier:'Great',rule:'Resistant to Magic'}]};
 const magic={...p,phase:'move',pendingMagic:[{id:'resist',targetId:target.id,definition:{resistible:true},castingValue:5}]};
 const resistance=E.resolveTacticalMagicResistance(magic,target,{approved:true,id:'resist',greatResistance:true,matchingHazardApproved:true,freeRolls:[2,5]});
 assert.equal(resistance.ok,true);assert.equal(resistance.resisted,true);
 const again={...resistance.encounter,pendingMagic:magic.pendingMagic};
 assert.equal(E.resolveTacticalMagicResistance(again,target,{approved:true,id:'resist',greatResistance:true,matchingHazardApproved:true,freeRolls:[2,5]}).ok,false);
 assert.equal(E.resolveTacticalMagicResistance(magic,target,{approved:true,id:'resist',greatResistance:true,freeRolls:[2,5]}).ok,false);
}


// Injury, deployment and recovery regression.
{
 const opt={phase:'npc',canonical:true};
 const c={id:'injury-p',age:35,attributes:{STR:18,DEX:18,CON:18,INT:6,APP:6},skills:{Sword:18,Endurance:22},talents:['Martial Mastery','Heroic Resilience','Greater Resilience','Heroic Initiative I'],equipment:[]};
 const make=(id,type,level,skills=[])=>({id,type,level,skills});
 const base=E.evaluate(c,rules,opt);
 assert.equal(base.profile.W,3);
 const multi={...c,injuries:[make('a','upperLimb','moderate',['Sword']),make('b','torso','serious',['Sword'])],currentWounds:1};
 const x=E.evaluate(multi,rules,opt);
 assert.equal(x.attributes.STR,8);assert.equal(x.attributes.DEX,13);assert.equal(x.attributes.CON,8);
 assert.equal(x.tacticalSkills.Sword,8);assert.equal(x.tacticalSkills.Endurance,12);
 assert.equal(x.profile.W,1);assert.equal(x.profile.A,1);assert.equal(x.profile.Might,0);
 assert.equal(x.dp.total,base.dp.total);assert.ok(!x.tacticalActive.includes('Martial Mastery'));
 const psych=E.evaluate({...c,injuries:[make('p','psychological','serious',['Discipline'])]},rules,opt);
 assert.equal(psych.profile.W,1);assert.equal(psych.attributes.CON,8);assert.equal(psych.profile.A,2);
 const single={...c,currentWounds:1,injuries:[make('a','upperLimb','moderate',['Sword'])],carriedHeroicSpent:{Might:1,Fate:1}};
 const dep=E.prepareTacticalDeployment(single,rules,{id:'model',side:'A'},opt);
 assert.equal(dep.W,2);assert.equal(dep.woundsLost,1);assert.equal(dep.A,1);
 const rec=E.resolveCharacterInjury(single,rules,{approved:true,injuryId:'a',kind:'seasonal',year:1,season:1,seasonalDP:0,roll:10},opt);
 const after=E.prepareTacticalDeployment(rec.record,rules,{id:'model',side:'A'},opt);
 assert.equal(after.A,2);assert.equal(after.W,3);assert.equal(after.woundsLost,2);
 assert.equal(E.tacticalHeroicRemaining({heroicSpent:{},round:1},after,'Might'),0);
 assert.equal(rec.record.carriedHeroicSpent.Might,1);
 const monthly=E.resolveMonthlyRecovery(rec.record,rules,{approved:true,inCombat:false,month:1,weeks:[{week:1,fullWeekRest:true,roll:18}]},opt);
 assert.equal(monthly.record.currentWounds,3);
 assert.throws(()=>E.resolveMonthlyRecovery(monthly.record,rules,{approved:true,inCombat:false,month:1,weeks:[]},opt));
 const healer={id:'healer',age:35,attributes:{INT:16},skills:{Medicine:16,'First Aid':16},equipment:[]};
 const medReq={approved:true,inCombat:false,timeAvailable:true,injuryId:'a',year:1,season:1,roll:16};
 const med=E.administerMedicine(healer,single,rules,medReq,{healer:opt});
 assert.equal(med.bonus,10);
 assert.throws(()=>E.administerMedicine(healer,med.record,rules,medReq,{healer:opt}));
 const treated=E.resolveCharacterInjury(med.record,rules,{approved:true,injuryId:'a',kind:'seasonal',year:1,season:1,seasonalDP:0,roll:10,care:{magic:5,approved:true}},opt);
 assert.equal(treated.check.careBonus,10);assert.equal(treated.record.medicalCare.length,0);
 const aidReq={approved:true,inCombat:false,timeAvailable:true,woundId:'test-wound',roll:16};
 const aid=E.administerFirstAid(healer,single,rules,aidReq,{healer:opt,patient:opt});
 assert.equal(aid.record.currentWounds,2);
 const mortal={...c,currentWounds:0,injuries:[make('m','torso','mortal',['Endurance'])]};
 const survived=E.resolveCharacterInjury(mortal,rules,{approved:true,injuryId:'m',kind:'immediate',roll:10},opt);
 assert.equal(survived.injury.level,'serious');assert.equal(survived.record.currentWounds,1);
 const failed=E.resolveCharacterInjury(mortal,rules,{approved:true,injuryId:'m',kind:'immediate',roll:20},opt);
 assert.equal(failed.record.dead,true);assert.equal(failed.record.currentWounds,0);
 assert.throws(()=>E.prepareTacticalDeployment(failed.record,rules,{id:'dead'},opt));
}


// Calendar settlement regression.
{
 const o={phase:'npc',canonical:true};
 let c={id:'calendar',age:35,attributes:{STR:18,DEX:18,CON:18,INT:6,APP:6},skills:{Sword:18,Endurance:22},talents:['Martial Mastery','Heroic Resilience','Greater Resilience'],equipment:[],lastRecoveryMonth:3};
 const spring=E.settleCampaignSeason(c,rules,{approved:true,year:1,season:1,activity:'adventure'},o);
 assert.equal(spring.award.dp,2);assert.equal(spring.record.earnedCampaignDP,2);
 assert.throws(()=>E.settleCampaignSeason(spring.record,rules,{approved:true,year:1,season:1,activity:'adventure'},o));
 assert.throws(()=>E.settleCampaignSeason(spring.record,rules,{approved:true,year:1,season:2,activity:'study',accessApproved:true},o));
 c={...spring.record,lastRecoveryMonth:6};
 c=E.settleCampaignSeason(c,rules,{approved:true,year:1,season:2,activity:'study',accessApproved:true},o).record;
 c=E.settleCampaignSeason({...c,lastRecoveryMonth:9},rules,{approved:true,year:1,season:3,activity:'service'},o).record;
 c=E.settleCampaignSeason({...c,lastRecoveryMonth:12},rules,{approved:true,year:1,season:4,activity:'recovery'},o).record;
 assert.equal(c.earnedCampaignDP,5);assert.equal(c.developmentHistory.length,4);
 const y=E.settleCampaignYear(c,rules,{approved:true,year:1,roll:10,personalityChecks:[]},o);
 assert.equal(y.record.age,36);assert.equal(y.mortality.required,false);
 assert.throws(()=>E.settleCampaignYear(y.record,rules,{approved:true,year:1,roll:10},o));
 assert.throws(()=>E.settleCampaignYear({...c,injuries:[{id:'late',level:'serious',skills:['Sword']}]},rules,{approved:true,year:1,roll:10},o));
}


// Campaign advancement budget, injury and prerequisite regression.
{
 const c={age:25,troupeRole:'grog',attributes:{STR:12,DEX:12,CON:12,INT:10,APP:9,BLD:0},skills:{Sword:12,Shield:10,Drill:12,Athletics:8,Endurance:10,Awareness:8,Profession:8},talents:['Shieldwall Training']};
 const o={phase:'developedPlayer',startAge:25,troupeRole:'grog',earnedDP:5};
 const req={approved:true,kind:'skill',name:'Sword',rating:13};
 const p=E.purchaseCampaignAdvancement(c,rules,req,o);
 assert.equal(p.cost,3);assert.equal(p.remaining,3);assert.equal(p.record.skills.Sword,13);assert.equal(c.skills.Sword,12);
 assert.equal(p.record.advancementHistory.length,1);
 assert.throws(()=>E.purchaseCampaignAdvancement(c,rules,req,{...o,earnedDP:0}));
 assert.throws(()=>E.purchaseCampaignAdvancement(c,rules,{...req,rating:18},{...o,earnedDP:100}));
 assert.throws(()=>E.purchaseCampaignAdvancement(c,rules,{approved:true,kind:'talent',name:'Greater Resilience'},{...o,earnedDP:100}));
 assert.throws(()=>E.purchaseCampaignAdvancement(c,rules,{...req,rating:11},o));
 assert.throws(()=>E.purchaseCampaignAdvancement(c,rules,req,{phase:'npc'}));
 const injured={...c,injuries:[{id:'arm',type:'upperLimb',level:'moderate',skills:['Sword']}]};
 const q=E.purchaseCampaignAdvancement(injured,rules,req,o);
 assert.equal(q.cost,p.cost);assert.equal(E.evaluate(q.record,rules,o).tacticalSkills.Sword,8);
 assert.equal(E.evaluate({...p.record,age:26},rules,o).dp.budget,E.evaluate(p.record,rules,o).dp.budget);
}


// Narrative awards and bloodline event ledger.
{
 const c={age:25,troupeRole:'main',attributes:{STR:12,DEX:12,CON:12,INT:10,APP:9,BLD:0},skills:{Sword:12}};
 const o={phase:'developedPlayer',startAge:25,troupeRole:'main',earnedDP:5};
 const base=E.evaluate(c,rules,o);
 const v=E.awardCampaignVirtue(c,rules,{approved:true,name:'Great Attribute',target:'STR',reason:'Campaign award'},o);
 assert.equal(E.evaluate(v.record,rules,v.options).attributes.STR,13);
 assert.equal(E.evaluate(v.record,rules,v.options).dp.total,base.dp.total);
 assert.throws(()=>E.awardCampaignVirtue(v.record,rules,{approved:true,name:'Great Attribute',target:'STR',reason:'Duplicate'},v.options));
 const f=E.awardCampaignVirtue(v.record,rules,{approved:true,name:'Weak Attribute',target:'CON',reason:'Lasting consequence'},v.options);
 assert.equal(E.evaluate(f.record,rules,f.options).attributes.CON,11);
 assert.equal(E.evaluate(f.record,rules,f.options).dp.remaining,base.dp.remaining);
 const req={approved:true,id:'b1',kind:'bloodtheft',rating:45,derivation:'Anduiras',reason:'Resolved event'};
 const b=E.recordBloodlineEvent(f.record,rules,req,f.options);
 assert.equal(b.record.attributes.BLD,45);
 assert.equal(E.evaluate(b.record,rules,b.options).dp.total,base.dp.total);
 assert.equal(E.evaluate(b.record,rules,b.options).dp.remaining,base.dp.remaining);
 assert.throws(()=>E.recordBloodlineEvent(b.record,rules,{...req,rating:46},b.options));
 assert.throws(()=>E.recordBloodlineEvent(b.record,rules,{...req,id:'b2',rating:44},b.options));
 assert.ok(E.evaluate({...b.record,attributes:{...b.record.attributes,BLD:46}},rules,b.options).errors.length>0);
}


// Paired bloodline transfer and conservation of historical DP.
{
 const base={age:25,troupeRole:'main',attributes:{STR:10,DEX:10,CON:10,INT:10,APP:10,BLD:0},skills:{Sword:10}};
 const donor={...base,id:'donor',attributes:{...base.attributes,BLD:10},derivation:'Anduiras',bloodPowers:[]};
 const recipient={...base,id:'heir'};
 const o={phase:'developedPlayer',startAge:25,troupeRole:'main',earnedDP:5};
 assert.equal(E.calculateBloodlineTransfer(10,10,'bloodtheft').rating,14);
 assert.equal(E.calculateBloodlineTransfer(20,10,'inheritance').rating,22);
 assert.equal(E.calculateBloodlineTransfer(0,10,'investiture').rating,10);
 const q={approved:true,id:'transfer1',kind:'investiture',ceremonyApproved:true,consentApproved:true};
 const result=E.settleBloodlineTransfer(donor,recipient,rules,q,{donor:o,recipient:o});
 assert.equal(result.donor.attributes.BLD,0);assert.equal(result.recipient.attributes.BLD,10);
 assert.equal(result.recipient.derivation,'Anduiras');
 assert.equal(E.evaluate(result.donor,rules,result.donorOptions).dp.total,E.evaluate(donor,rules,o).dp.total);
 assert.equal(E.evaluate(result.recipient,rules,result.recipientOptions).dp.total,E.evaluate(recipient,rules,o).dp.total);
 assert.equal(E.evaluate(result.donor,rules,result.donorOptions).errors.length,0);
 assert.throws(()=>E.settleBloodlineTransfer(result.donor,result.recipient,rules,q,{donor:result.donorOptions,recipient:result.recipientOptions}));
 const dead={...donor,dead:true};
 const inherit=E.settleBloodlineTransfer(dead,recipient,rules,{approved:true,id:'inherit1',kind:'inheritance',heirApproved:true},{donor:o,recipient:o});
 assert.equal(inherit.recipient.attributes.BLD,10);assert.equal(inherit.donor.bloodlineTransferred,true);
 assert.throws(()=>E.settleBloodlineTransfer(donor,recipient,rules,{approved:true,id:'invalid',kind:'bloodtheft',qualifyingDeath:true,manifestationApproved:true},{donor:o,recipient:o}));
}


// Divine domination, corruption and institutional succession.
{
 const recipient={attributes:{BLD:10},derivation:'Anduiras'};
 assert.equal(E.resolveBloodlineDomination(recipient,{attributes:{BLD:20},derivation:'Anduiras'},{}).required,false);
 assert.equal(E.resolveBloodlineDomination(recipient,{attributes:{BLD:5},derivation:'Azrai'},{}).required,false);
 const d=E.resolveBloodlineDomination(recipient,{attributes:{BLD:20},derivation:'Azrai'},{recipientRoll:20,donorRoll:20});
 assert.equal(d.changed,true);assert.equal(d.derivation,'Azrai');assert.equal(d.result.left.target,10);
 const d2=E.resolveBloodlineDomination(recipient,{attributes:{BLD:20},derivation:'Basaia'},{recipientRoll:20,donorRoll:1});
 assert.equal(d2.changed,false);assert.equal(d2.result.left.target,20);
 const c={age:25,troupeRole:'main',attributes:{STR:10,DEX:10,CON:10,INT:10,APP:10,BLD:20},derivation:'Azrai',skills:{Discipline:10}};
 const o={phase:'developedPlayer',startAge:25,troupeRole:'main',earnedDP:30};
 const corruption=E.resolveAzraiCorruption(c,rules,{id:'z',previousBLD:19,roll:20},o);
 assert.equal(corruption.record.corruptionMarks,1);assert.equal(corruption.check.consequenceRequired,true);
 const w={domains:[{id:'a',regentId:'dead',RP:20,GB:10},{id:'b',regentId:'other',RP:0,GB:0}],assets:[{id:'p',kind:'province',provinceId:'p',domainId:'a',level:3},{id:'g',kind:'guild',provinceId:'p',domainId:'a',level:1}]};
 const cs=[{id:'dead',dead:true},{id:'heir',attributes:{BLD:10}},{id:'other',attributes:{BLD:5}}];
 const q={approved:true,id:'s1',kind:'death',domainId:'a',successorId:'heir',claimApproved:true,fundMoves:[{toDomainId:'b',RP:5,GB:2}],assetMoves:[{assetId:'g',toDomainId:'b'}]};
 const s=E.settleDomainSuccession(w,cs,q);
 assert.equal(s.world.domains[0].regentId,'heir');assert.equal(s.world.domains[0].RP,15);assert.equal(s.world.domains[1].RP,5);
 assert.equal(s.world.domains[0].GB,8);assert.equal(s.world.domains[1].GB,2);assert.equal(s.world.assets[1].domainId,'b');assert.equal(w.assets[1].domainId,'a');
 assert.throws(()=>E.settleDomainSuccession(s.world,cs,q));
 assert.throws(()=>E.settleDomainSuccession(w,cs,{...q,fundMoves:[{toDomainId:'b',RP:21}]}));
 const inc=E.collectDomainRegency(s.world,cs,{approved:true,month:1,domainId:'a',eligibleIncome:12});
 assert.equal(inc.event.collected,10);assert.equal(inc.world.domains[0].RP,25);assert.equal(inc.event.cap,50);
 assert.throws(()=>E.collectDomainRegency(inc.world,cs,{approved:true,month:1,domainId:'a',eligibleIncome:12}));
 assert.throws(()=>E.validateDomainLedger({...w,assets:[...w.assets,{...w.assets[0],id:'p2',domainId:'b'}]}));
}


// Monthly domain economy and source-based maintenance.
{
 const o={phase:'npc',canonical:true};
 const c={id:'r',age:35,attributes:{STR:10,DEX:10,CON:10,INT:10,APP:10,BLD:10},derivation:'Anduiras',skills:{Diplomacy:10,Strategy:10}};
 const req={approved:true,month:1,domainId:'d'};
 assert.equal(E.domainAssetMaintenance({kind:'army',musterGB:12},rules),6);
 assert.equal(E.domainAssetMaintenance({kind:'army',musterGB:12,garrisonedAtHome:true},rules),3);
 assert.equal(E.domainAssetMaintenance({kind:'navy',buildGB:24},rules),2);
 assert.equal(E.domainAssetMaintenance({kind:'navy',buildGB:24,dockedFriendly:true},rules),1);
 assert.equal(E.domainAssetMaintenance({kind:'construction',buildGB:12},rules),1);
 assert.equal(E.domainAssetMaintenance({kind:'province',buildGB:12},rules),0);
 assert.equal(E.domainAssetMaintenance({kind:'facility',facilityKind:'facility.military-academy',tier:1},rules),0.25);
 assert.equal(E.domainAssetMaintenance({kind:'army',musterGB:12,maintenanceGBPerSeason:1},rules),1);
 assert.throws(()=>E.domainAssetMaintenance({kind:'army',musterGB:-2},rules));
 const make=(levels,court,GB=0,RP=0,extra=[])=>({domains:[{id:'d',regentId:'r',RP,GB,courtLevel:court}],assets:[...levels.map((level,i)=>({id:'p'+i,kind:'province',provinceId:'p'+i,domainId:'d',level})),...extra]});
 const small=make([1],1);
 let w=small;
 for(let month=1;month<=3;month++)w=E.settleDomainEconomy(w,c,rules,{...req,month},o).world;
 assert.equal(w.domains[0].RP,1);
 assert.equal(w.domains[0].GB,0);
 assert.equal(w.domains[0].arrearsGB,0);
 assert.equal(w.economyHistory.length,3);
 const medium=make([4,3,2],3,0,0,[{id:'army',kind:'army',domainId:'d',musterGB:12}]);
 const m=E.settleDomainEconomy(medium,c,rules,req,o);
 assert.equal(m.event.gross,3);assert.equal(m.event.upkeep,3);assert.equal(m.event.closingGB,0);assert.equal(m.event.collected,3);
 assert.throws(()=>E.settleDomainEconomy(m.world,c,rules,req,o));
 const large=make(Array(6).fill(6),3,2,48);
 const l=E.settleDomainEconomy(large,c,rules,req,o);
 assert.equal(l.event.eligibleIncome,12);assert.equal(l.event.collected,10);assert.equal(l.event.closingRP,50);assert.equal(l.event.overflow,8);assert.equal(l.event.closingGB,13);
 const deficit=E.settleDomainEconomy(make([1],4),c,rules,req,o);
 assert.equal(deficit.event.arrearsGB,1);assert.equal(deficit.event.closingGB,0);
 const reduced={...deficit.world,domains:deficit.world.domains.map(d=>({...d,courtLevel:0})),assets:deficit.world.assets.map(a=>({...a,level:6}))};
 const recovered=E.settleDomainEconomy(reduced,c,rules,{...req,month:2},o);
 assert.equal(recovered.event.arrearsGB,0);assert.equal(recovered.event.closingGB,1);
 const contested=make([3],0);contested.assets[0].contested=true;
 const suspended=E.settleDomainEconomy(contested,c,rules,req,o);assert.equal(suspended.event.gross,0);assert.equal(suspended.event.collected,0);
}


// Realm action slot and resource transaction regression.
{
 const o={phase:'npc',canonical:true};
 const c={id:'r',age:35,attributes:{STR:10,DEX:10,CON:10,INT:10,APP:10,BLD:10},derivation:'Anduiras',skills:{Stewardship:10,Diplomacy:10,Strategy:10}};
 const entries=[{record:c,options:o},{record:{...c,id:'l'},options:o}];
 const w={domains:[{id:'d',regentId:'r',lieutenantIds:['l'],RP:10,GB:5,courtLevel:1},{id:'enemy',regentId:'l',RP:5,GB:1}],assets:[{id:'p',kind:'province',provinceId:'p',domainId:'d',level:3}]};
 const req={approved:true,id:'a',actionId:'action.rule-province',domainId:'d',month:1,slot:'standard',actorId:'r',GB:1,RP:1,costApproved:true,skill:'Stewardship',roll:5,bids:[{domainId:'enemy',RP:2,side:'oppose',approved:true}]};
 const q=E.resolveRealmAction(w,entries,rules,req);
 assert.equal(q.event.netBid,-2);assert.equal(q.world.domains[0].GB,4);assert.equal(q.world.domains[0].RP,9);assert.equal(q.world.domains[1].RP,3);assert.equal(q.event.effectsPending,true);assert.equal(w.domains[0].GB,5);
 assert.throws(()=>E.resolveRealmAction(q.world,entries,rules,{...req,id:'a2'}));
 assert.throws(()=>E.resolveRealmAction(w,entries,rules,{...req,id:'a3',actorId:'l'}));
 assert.throws(()=>E.resolveRealmAction(w,entries,rules,{...req,GB:99}));
 assert.throws(()=>E.resolveRealmAction(w,entries,rules,{...req,bids:[{domainId:'enemy',RP:6,side:'oppose',approved:true}]}));
 assert.throws(()=>E.resolveRealmAction(w,entries,rules,{...req,skill:'Sword'}));
 const court=E.resolveRealmAction(q.world,entries,rules,{...req,id:'court',slot:'court',actorId:'l',delegationApproved:true,bids:[]});
 assert.equal(court.event.actorId,'l');assert.throws(()=>E.resolveRealmAction(court.world,entries,rules,{...req,id:'court2',slot:'court'}));
}


// Domain growth and commercial transactions.
{
 const o={phase:'npc',canonical:true},c={id:'r',age:35,attributes:{STR:10,DEX:10,CON:10,INT:10,APP:10,BLD:10},derivation:'Anduiras',cashSP:1000,skills:{Stewardship:10,Commerce:10,Administration:10,Diplomacy:10}};
 const entries=[{record:c,options:o},{record:{...c,id:'s'},options:o}];
 const w={domains:[{id:'d',regentId:'r',RP:10,GB:10,courtLevel:1},{id:'e',regentId:'s',RP:5,GB:5,courtLevel:1}],assets:[{id:'p',kind:'province',provinceId:'p',domainId:'d',level:3,maxLevel:5,sourceCapacity:2},{id:'p2',kind:'province',provinceId:'p2',domainId:'e',level:3,maxLevel:5,sourceCapacity:2},{id:'g',kind:'guild',provinceId:'p',domainId:'d',level:1},{id:'g2',kind:'guild',provinceId:'p',domainId:'e',level:1},{id:'g3',kind:'guild',provinceId:'p2',domainId:'e',level:2}]};
 const req={approved:true,id:'x',domainId:'d',actorId:'r',month:1,slot:'standard',roll:3,skill:'Commerce',actionId:'action.rule-guild',targetId:'g'};
 const q=E.resolveDomainGrowth(w,entries,rules,req);
 assert.equal(q.world.assets.find(a=>a.id==='g').level,2);assert.equal(q.world.domains[0].GB,9);assert.equal(q.event.effectsPending,false);
 assert.equal(E.domainHoldingCapacity(q.world,'p','guild').available,0);
 assert.throws(()=>E.resolveDomainGrowth(q.world,entries,rules,{...req,id:'x2',month:2}));
 const failed=E.resolveDomainGrowth(w,entries,rules,{...req,roll:20});
 assert.equal(failed.world.assets.find(a=>a.id==='g').level,1);assert.equal(failed.world.domains[0].GB,9);
 const p=E.resolveDomainGrowth(w,entries,rules,{...req,actionId:'action.rule-province',skill:'Stewardship',targetId:'p'});
 assert.equal(p.world.assets[0].level,4);assert.equal(p.world.domains[0].GB,7);
 assert.throws(()=>E.resolveDomainGrowth(p.world,entries,rules,{...req,id:'p3',month:2,actionId:'action.rule-province',skill:'Stewardship',targetId:'p'}));
 const create=E.resolveDomainGrowth(w,entries,rules,{...req,actionId:'action.create-holding',skill:'Administration',targetId:'p',holdingKind:'law',newAssetId:'law'});
 assert.equal(create.world.assets.find(a=>a.id==='law').level,0);
 const contest=E.resolveDomainGrowth(w,entries,rules,{...req,actionId:'action.contest-holding',targetId:'g2',attackerId:'g',lossRoll:2});
 assert.equal(contest.world.assets.some(a=>a.id==='g2'),false);
 const trade={...req,actionId:'action.create-or-contest-trade-route',operation:'create',originId:'g',destinationId:'g3',routeId:'route',pathApproved:true,agreementApproved:true};
 const tr=E.resolveDomainCommerce(w,entries,rules,trade);
 assert.equal(tr.world.assets.filter(a=>a.routeId==='route').length,2);
 assert.equal(E.tradeRouteCapacity(tr.world,'g').available,0);assert.equal(E.tradeRouteCapacity(tr.world,'g3').available,0);
 assert.throws(()=>E.resolveDomainCommerce(w,entries,rules,{...trade,agreementApproved:false}));
 assert.throws(()=>E.resolveDomainCommerce(tr.world,entries,rules,{...trade,id:'tr2',month:2,routeId:'route2'}));
 const fin={...req,actionId:'action.finance',slot:'court',direction:'deposit',amountGB:1,SPPerGB:100};
 const f=E.resolveDomainCommerce(w,entries,rules,fin);
 assert.equal(f.record.cashSP,900);assert.equal(f.world.domains[0].GB,11);
 assert.equal(E.resolveDomainCommerce(w,entries,rules,{...fin,direction:'withdraw'}).record.cashSP,1100);
 assert.throws(()=>E.resolveDomainCommerce(w,entries,rules,{...fin,amountGB:7}));
 assert.throws(()=>E.resolveDomainCommerce(w,entries,rules,{...fin,SPPerGB:2000}));
}


// Political domain actions.
{
 const o={phase:'npc',canonical:true},c={id:'r',age:35,attributes:{STR:10,DEX:10,CON:10,INT:10,APP:10,BLD:10},derivation:'Anduiras',skills:{Diplomacy:10,Orate:10,Intrigue:10,Espionage:10,Law:10,Statecraft:10,Stewardship:10}};
 const entries=[{record:c,options:o},{record:{...c,id:'s'},options:o},{record:{...c,id:'l'},options:o}];
 const w={domains:[{id:'d',regentId:'r',RP:10,GB:10,courtLevel:2},{id:'e',regentId:'s',RP:5,GB:5,courtLevel:1}],assets:[{id:'p',kind:'province',provinceId:'p',domainId:'d',level:3,loyalty:'average'},{id:'p2',kind:'province',provinceId:'p2',domainId:'e',level:3},{id:'g',kind:'guild',provinceId:'p2',domainId:'d',level:1}]};
 const req={approved:true,id:'pol',domainId:'d',actorId:'r',month:1,slot:'standard',roll:3,terms:'Approved terms',skill:'Diplomacy',actionId:'action.diplomacy',operation:'alliance',targetDomainId:'e'};
 const dip=E.resolveDomainPolitics(w,entries,rules,req);
 assert.equal(dip.world.diplomaticAgreements[0].status,'proposed');assert.equal(dip.world.domains[0].GB,9);
 assert.equal(E.resolveDomainPolitics(w,entries,rules,{...req,accepted:true}).world.diplomaticAgreements[0].status,'active');
 assert.throws(()=>E.resolveDomainPolitics(w,entries,rules,{...req,targetDomainId:'d'}));
 assert.throws(()=>E.resolveDomainPolitics(w,entries,rules,{...req,slot:'court'}));
 const failed=E.resolveDomainPolitics(w,entries,rules,{...req,roll:20});
 assert.equal(failed.world.diplomaticAgreements,undefined);assert.equal(failed.world.domains[0].GB,9);
 const ag={...req,actionId:'action.agitate',operation:'lower',provinceAssetId:'p2',skill:'Orate'};
 const agit=E.resolveDomainPolitics(w,entries,rules,ag);
 assert.equal(agit.world.assets[1].loyalty,'poor');
 assert.throws(()=>E.resolveDomainPolitics(w,entries,rules,{...ag,slot:'court'}));
 const ext=E.resolveDomainPolitics(agit.world,entries,rules,{...ag,id:'ext',slot:'court',provinceAssetId:'p',operation:'raise'});
 assert.equal(ext.world.assets[0].loyalty,'high');
 const dec={...req,actionId:'action.decree',operation:'taxation',slot:'court',skill:'Law',authorityApproved:true,provinceAssetId:'p',policy:'light'};
 const tax=E.resolveDomainPolitics(w,entries,rules,dec);
 assert.equal(tax.world.assets[0].taxPolicy,'light');assert.equal(tax.world.domains[0].GB,10);
 assert.throws(()=>E.resolveDomainPolitics(w,entries,rules,{...dec,provinceAssetId:'p2'}));
 assert.throws(()=>E.resolveDomainPolitics(w,entries,rules,{...dec,authorityApproved:false}));
 const app=E.resolveDomainPolitics(tax.world,entries,rules,{...dec,id:'app',operation:'appointment',appointeeId:'l'});
 assert.ok(app.world.domains[0].lieutenantIds.includes('l'));
 assert.throws(()=>E.resolveDomainPolitics(app.world,entries,rules,{...dec,id:'app2',operation:'edict'}));
 const spy={...req,actionId:'action.espionage',operation:'network',skill:'Espionage',provinceAssetId:'p2',networkId:'spy'};
 const net=E.resolveDomainPolitics(w,entries,rules,spy);
 assert.equal(net.world.assets.find(a=>a.id==='spy').kind,'spyNetwork');
 assert.equal(E.domainAssetMaintenance(net.world.assets.find(a=>a.id==='spy'),rules),1);
 assert.throws(()=>E.resolveDomainPolitics(w,entries,rules,{...spy,operation:'investigate',slot:'court'}));
 const inv=E.resolveDomainPolitics(net.world,entries,rules,{...spy,id:'inv',operation:'investigate',slot:'court'});
 assert.equal(inv.world.intelligenceHistory[1].disclosurePending,true);
 const bad=E.resolveDomainPolitics(net.world,entries,rules,{...spy,id:'bad',operation:'investigate',slot:'court',roll:20});
 assert.equal(bad.world.intelligenceHistory[1].exposureReview,true);
 assert.throws(()=>E.resolveDomainPolitics(net.world,entries,rules,{...spy,id:'duplicate',month:2,networkId:'spy2'}));
}


// Infrastructure construction, operations and enrollment.
{
 const o={phase:'npc',canonical:true},c={id:'r',age:35,attributes:{STR:10,DEX:10,CON:10,INT:10,APP:10,BLD:10},derivation:'Anduiras',skills:{Engineering:10,Stewardship:10}};
 const entries=[{record:c,options:o},...['staff','s1','s2','s3'].map(id=>({record:{...c,id,lastRecoveryMonth:3},options:o}))];
 const w={domains:[{id:'d',regentId:'r',RP:20,GB:40,courtLevel:1},{id:'e',regentId:'s1',RP:5,GB:5}],assets:[{id:'p',kind:'province',provinceId:'p',domainId:'d',level:3},{id:'l',kind:'law',provinceId:'p',domainId:'d',level:1}]};
 const req={approved:true,id:'build',domainId:'d',actorId:'r',month:1,slot:'standard',skill:'Engineering',actionId:'action.build',provinceAssetId:'p',assetId:'academy',facilityKind:'facility.military-academy',prerequisiteApproved:true};
 const b=E.resolveInfrastructureProject(w,entries,rules,req);
 assert.equal(b.world.domains[0].GB,37);assert.equal(b.project.completionMonth,3);assert.equal(b.world.assets.some(z=>z.id==='academy'),false);
 assert.throws(()=>E.resolveInfrastructureProject(b.world,entries,rules,{...req,id:'dup',month:2}));
 assert.throws(()=>E.completeInfrastructureProject(b.world,{id:'build',month:2,approved:true,siteAvailable:true}));
 assert.throws(()=>E.completeInfrastructureProject(b.world,{id:'build',month:3,approved:true,siteAvailable:false}));
 const done=E.completeInfrastructureProject(b.world,{id:'build',month:3,approved:true,siteAvailable:true}).world;
 assert.equal(done.assets.find(z=>z.id==='academy').tier,1);assert.equal(done.assets.find(z=>z.id==='academy').staffed,false);
 assert.throws(()=>E.completeInfrastructureProject(done,{id:'build',month:3,approved:true,siteAvailable:true}));
 const up=E.resolveInfrastructureProject(done,entries,rules,{...req,id:'upgrade',month:4});
 assert.equal(up.project.asset.tier,2);assert.equal(up.project.completionMonth,9);assert.equal(up.world.domains[0].RP,17);assert.equal(up.world.domains[0].GB,32);
 assert.equal(up.world.assets.find(z=>z.id==='academy').tier,1);
 const fort=E.resolveInfrastructureProject(w,entries,rules,{...req,id:'fort',assetId:'fort',actionId:'action.fortify',facilityKind:undefined});
 assert.equal(fort.project.asset.level,1);assert.equal(fort.world.domains[0].GB,32);
 assert.throws(()=>E.resolveInfrastructureProject(w,entries,rules,{...req,facilityKind:'facility.guild-school'}));
 const operating=E.configureFacility(done,entries,rules,{facilityId:'academy',approved:true,staffId:'staff',staffed:true,funded:true,qualificationApproved:true});
 const en={approved:true,month:4,facilityId:'academy',characterId:'s1',payerId:'e',activity:'training',focus:'Sword'};
 const q=E.enrollFacilityStudent(operating,entries,rules,en);
 assert.equal(q.grant.bonus,0);assert.equal(q.grant.feeGB,0.5);assert.equal(q.world.domains[0].GB,37.5);assert.equal(q.world.domains[1].GB,4.5);
 assert.throws(()=>E.enrollFacilityStudent(q.world,entries,rules,en));
 const q2=E.enrollFacilityStudent(q.world,entries,rules,{...en,characterId:'s2',payerId:'d',householdApproved:true});
 assert.equal(q2.grant.feeGB,0.25);assert.equal(q2.world.domains[0].GB,37.5);
 assert.throws(()=>E.enrollFacilityStudent(q2.world,entries,rules,{...en,characterId:'s3'}));
 assert.throws(()=>E.enrollFacilityStudent(done,entries,rules,en));
 assert.equal(E.eligibleFacilityEnhancements(q.world,entries,entries[2].record,1,2).length,1);
 const unfunded=E.configureFacility(q.world,entries,rules,{facilityId:'academy',approved:true,staffId:'staff',staffed:true,funded:false,qualificationApproved:true});
 assert.equal(E.eligibleFacilityEnhancements(unfunded,entries,entries[2].record,1,2).length,0);
 const upgraded=E.completeInfrastructureProject(up.world,{id:'upgrade',month:9,approved:true,siteAvailable:true}).world;
 const advanced=E.configureFacility(upgraded,entries,rules,{facilityId:'academy',approved:true,staffId:'staff',staffed:true,funded:true,qualificationApproved:true});
 const adv=E.enrollFacilityStudent(advanced,entries,rules,{...en,month:10});
 assert.equal(adv.grant.bonus,1);assert.equal(adv.grant.feeGB,1);
 const grants=E.eligibleFacilityEnhancements(adv.world,entries,entries[2].record,1,4);
 const settled=E.settleCampaignSeason({...entries[2].record,lastRecoveryMonth:12},rules,{approved:true,year:1,season:4,activity:'training',focus:'Sword',accessApproved:true,enhancementId:grants[0].id},{...o,enhancements:grants});
 assert.equal(settled.award.dp,3);
}
