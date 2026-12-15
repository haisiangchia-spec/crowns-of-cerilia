(function(root){
"use strict";
const cost=n=>Math.floor(Math.max(0,n)*(Math.max(0,n)+1)/10);
const attributeCost=n=>Math.max(0,cost(n)-cost(6));
const cap=a=>Math.max(0,...a)+5;
const fight=s=>s>=24?7:s>=19?6:s>=15?5:s>=10?4:s>=6?3:2;
const shoot=s=>s>=24?'2+':s>=17?'3+':s>=10?'4+':s>=6?'5+':'6+';
const courage=s=>s>=20?4:s>=18?5:s>=15?6:s>=12?7:s>=9?8:s>=6?9:10;
const intelligence=s=>s>=24?4:s>=19?5:s>=15?6:s>=10?7:s>=6?8:9;
const reserveTiers=[["Magical Reserves I",8,3,2],["Magical Reserves II",12,5,3],["Magical Reserves III",16,8,4],["Greater Reserves I",20,10,5],["Greater Reserves II",24,15,6],["Legendary Reserves",28,20,7]];
const keys=['STR','DEX','CON','INT','APP'];
const racialCurves={"human":[[10,[-6,-3,-4,-5,-3]],[13,[-4,-2,-3,-3,-2]],[16,[-3,-1,-2,-2,-1]],[18,[-1,0,-1,-1,0]],[40,[0,0,0,0,0]],[50,[-1,-1,-1,0,0]],[60,[-2,-2,-2,0,0]],[70,[-4,-3,-4,0,0]],[80,[-5,-4,-5,-1,0]],[90,[-7,-6,-7,-2,-1]],[100,[-10,-8,-10,-4,-3]],[110,[-13,-11,-13,-6,-5]],[120,[-17,-15,-17,-9,-8]],[130,[-21,-19,-21,-13,-12]],[140,[-25,-23,-25,-18,-17]],[10001,[-30,-30,-30,-25,-25]]],"elf":[[2,[-3,-2,-3,-7,-4]],[4,[-1,-1,-1,-5,-3]],[6,[0,0,0,-2,-1]],[40,[0,0,0,0,0]],[50,[0,0,0,-2,-1]],[60,[-1,0,-1,-4,-2]],[70,[-1,-1,-1,-5,-3]],[80,[-2,-1,-2,-7,-4]],[90,[-4,-3,-4,-8,-4]],[100,[-4,-3,-4,-12,-7]],[110,[-6,-4,-6,-15,-10]],[120,[-8,-6,-8,-19,-14]],[130,[-11,-9,-11,-23,-18]],[140,[-15,-12,-15,-27,-22]],[10001,[-20,-17,-20,-30,-27]]],"orc":[[8,[-4,-2,-3,-3,-2]],[12,[-2,-1,-1,-2,-1]],[28,[0,0,0,0,0]],[35,[-1,-1,-1,0,0]],[45,[-2,-2,-2,0,0]],[55,[-3,-3,-3,-1,0]],[65,[-4,-4,-4,-1,-1]],[80,[-6,-5,-6,-2,-1]],[90,[-7,-6,-7,-2,-1]],[100,[-12,-10,-12,-6,-5]],[110,[-16,-13,-16,-9,-8]],[120,[-20,-17,-20,-13,-12]],[130,[-24,-21,-24,-17,-16]],[140,[-28,-25,-28,-22,-21]],[10001,[-32,-30,-32,-27,-26]]],"dwarf":[[10,[-6,-4,-5,-5,-3]],[18,[-4,-3,-3,-3,-2]],[24,[-2,-2,-2,-2,-1]],[30,[-1,-1,-1,-1,0]],[55,[0,0,0,0,0]],[65,[-1,-2,-1,0,0]],[75,[-2,-4,-2,-2,-1]],[80,[-3,-5,-3,-3,-2]],[90,[-4,-7,-4,-5,-3]],[100,[-6,-9,-6,-7,-7]],[110,[-9,-12,-9,-9,-9]],[120,[-13,-15,-13,-12,-13]],[130,[-17,-19,-17,-16,-17]],[140,[-21,-23,-21,-21,-22]],[10001,[-27,-29,-27,-27,-30]]]};
const speciesAgeModifiers=(age,species='human')=>age<(species==='elf'?0:6)?null:(racialCurves[species]||racialCurves.human).find(([end])=>age<end)?.[1]||null;
const ageModifiers=age=>speciesAgeModifiers(age,'human');
const maturityAge=species=>({elf:6,orc:12,dwarf:30}[species]||18);
const lifespanMultipliers={Minor:1.25,Major:1.5,Great:2};
const longevityRate=(tier,species)=>{const m=maturityAge(species);return (80*lifespanMultipliers[tier]-m)/(80-m);};
const backgroundBudget=(age,annual=3,species='human')=>{const m=maturityAge(species);return species==='elf'?Math.floor(100+annual*Math.max(0,age-m)):Math.max(0,Math.floor(age<m?100*Math.max(0,age-6)/(m-6):100+(age-m)*annual));};
const troupeRates=Object.freeze({grog:3,companion:4,main:5});
const troupeRate=(tier='main')=>{if(!Object.hasOwn(troupeRates,tier))throw Error('Unknown troupe role');return troupeRates[tier];};
const startingBudget=(age,species='human',tier='main')=>backgroundBudget(age,troupeRate(tier),species);
const budget=backgroundBudget;
const melee=['Sword','Axe','Bludgeon','Dagger','Spear','Polearm','Great Weapon','Lance','Brawling'];
const ranged=['Bow','Crossbow','Throwing'];
function biologicalAge(c,tier,options={}){const age=Number(c.age??18),species=c.species||'human',errors=[];if(!['human','elf','dwarf','half-elf','halfling','orc'].includes(species))errors.push('Unknown species');const mature=maturityAge(species);if(!tier||age<mature)return {age,errors};const rates=Object.fromEntries(Object.keys(lifespanMultipliers).map(t=>[t,longevityRate(t,species)])),history=options.longevityHistory;if(!Array.isArray(history)||!history.length){errors.push('Long Life requires approved manifestation history');return {age,errors};}let last=mature,bio=mature,previous=0,rate=1;for(const event of history){const n=rates[event.tier];if(!n||!Number.isInteger(event.age)||event.age<last||event.age>age||n<=previous||event.approved!==true){errors.push('Invalid Long Life manifestation history');return {age,errors};}bio+=(event.age-last)/rate;last=event.age;rate=n;previous=n;}if(rate!==rates[tier]){errors.push('Long Life history must match purchased tier');return {age,errors};}return {age:bio+(age-last)/rate,errors};}
function evaluate(c,rules,options={}){if(c.renewal){const p=c.bloodPowers?.find(p=>p.id==='blood.long-life');options={...options,phase:'renewedPlayer',approvedBloodPowers:[...(options.approvedBloodPowers||[]),...c.renewal.approvedBloodPowers],earnedMilestones:[...(options.earnedMilestones||[]),...c.renewal.retainedMilestones],longevityHistory:p?[{age:6,tier:p.tier,approved:true}]:undefined};}if(c.dead===true&&!options.ignoreDeath){const x=evaluate({...c,dead:false},rules,{...options,ignoreDeath:true});return {...x,combatEligible:false,dead:true};}const injuries=Array.isArray(c.injuries)?c.injuries:[];if(injuries.length&&!options.ignoreInjuries){const base=evaluate({...c,injuries:[]},rules,{...options,ignoreInjuries:true});const injured=evaluate({...c,injuries:[]},rules,{...options,ignoreInjuries:true,tacticalInjuries:injuries});return {...base,profile:{...injured.profile,W:Math.ceil(base.profile.W*(3-injurySeverity(injuries))/3)},attributes:injured.attributes,tacticalArts:injured.arts,permanentProfile:base.profile,tacticalSkills:injured.skills,tacticalActive:injured.active,tacticalSpells:injured.spells,tacticalSpecialRules:injured.specialRules,specialRules:injured.specialRules,injuries,combatEligible:base.combatEligible!==false&&!injuryModifiers(injuries,'').blocked,injuryWarnings:injured.warnings};}
 const creation=options.phase==='playerCreation';const earned=new Set(options.earnedMilestones||[]);const exceptional=new Set(['Supreme Martial Mastery','Greater Resilience','Heroic Initiative III','Determination III','Heroic Fortune II','Heroic Fortune III','Crushing Strikes','Master Tactician','Legendary Tactician','Master Infiltrator','Rapid Shot','Precision Shot','Legendary Caster','Master Caster']);
 exceptional.add('Mighty Hero');for(const n of ['Heroic Initiative IV','Heroic Initiative V','Heroic Initiative VI','Inspiring Commander','Lord of the West','Foresight'])exceptional.add(n);for(const [i,[n]] of reserveTiers.entries())if(i>=3)exceptional.add(n);
 const errors=[],warnings=[],age=Number(c.age??18),annual=Number(c.troupeRole?troupeRate(c.troupeRole):c.annualDP??3),attrs={},effective={},skills={},ceilings={},arts={},active=[],inactive=[],unresolved=[];
 const species=c.species||'human',maturity=maturityAge(species);const mods=speciesAgeModifiers(age,species);if(!Number.isInteger(age)||!mods||age>10000)errors.push('Chronological age outside species range');if(!Number.isFinite(annual)||annual<0||annual>32)errors.push('Annual DP must be 0–32');
 let origin=0,skillDP=0,artDP=0,talentDP=0,spellDP=0;
 for(const [i,k] of keys.entries()){let n=Number(c.attributes?.[k]??6);if(!Number.isInteger(n)||n<6||n>20)errors.push(k+' must be integer 6–20');attrs[k]=n;origin+=attributeCost(n);effective[k]=Math.max(0,n+(mods?.[i]??0));}
 const bld=Number(c.attributes?.BLD??0),foundationBLD=Number(options.initialBLD??bld);
 if(!Number.isSafeInteger(bld)||bld<0||!Number.isInteger(foundationBLD)||foundationBLD<0||foundationBLD>40||creation&&foundationBLD!==bld)errors.push('Invalid bloodline or initial bloodline ledger');
 if(options.initialBLD!==undefined&&!creation){let previous=foundationBLD;for(const event of c.bloodlineHistory??[]){if(event.before!==previous||!Number.isSafeInteger(event.after)||event.after<0||event.approved!==true||!['bloodtheft','investiture','inheritance'].includes(event.kind))errors.push('Invalid bloodline event history');previous=event.after;}if(previous!==bld)errors.push('Bloodline must match approved event history');}
 else if(bld>40)errors.push('Initial BLD must be 0–40');
 origin+=cost(foundationBLD);attrs.BLD=effective.BLD=bld;if(origin>100)errors.push('Foundation attribute budget exceeded');
 const talentMap=new Map(rules.talents.map(x=>[x.name,x]));const owned=new Set(c.talents||[]);
 for(const name of owned){let t=talentMap.get(name);if(!t||!Number.isFinite(t.dp)){errors.push('Unknown or unpriced talent: '+name);continue}if(['Virtue','Flaw'].includes(t.category)){errors.push('Parameterized virtue/flaw not implemented: '+name);continue}talentDP+=t.dp;if(creation&&exceptional.has(name))errors.push('Gameplay-only talent: '+name);}
 const skillMap=new Map(rules.skills.map(x=>[x.name,x]));
 const contextual={},checkBonus={},general={},virtueSeen=new Set(),virtues=[];let virtueDP=0,bloodDP=0;const bloodPowers=[];bloodDP+=(c.divestedBloodPowers??[]).reduce((sum,p)=>sum+({Minor:5,Major:10,Great:20}[p.tier]??0),0);
 for(const v of c.virtues||[]){const t=talentMap.get(v.name),target=v.target||'',key=v.name+'|'+target;if(!t||!['Virtue','Flaw'].includes(t.category)||!Number.isFinite(t.dp)||virtueSeen.has(key)){errors.push('Invalid or duplicate virtue/flaw: '+key);continue}virtueSeen.add(key);const isGeneral=['Great Attribute','Weak Attribute'].includes(v.name),isMagic=v.name==='Magical Prodigy',isLearning=["Apt Student","Book Learner","Free Study","Good Teacher","Slow Learner"].includes(v.name),isContext=['Affinity (Skill)','Legendary Affinity','Deficient Aptitude','Puissant (Skill)'].includes(v.name);if(!(isGeneral&&keys.includes(target)||isMagic&&!target||isLearning&&!target||isContext&&skillMap.has(target))){errors.push('Invalid virtue target: '+key);continue}if(v.name==='Legendary Affinity'&&creation){errors.push('Legendary Affinity requires gameplay');continue}if(v.name==='Legendary Affinity'&&!earned.has(v.name+'|'+target)){errors.push('Legendary Affinity requires recorded milestone');continue}if(options.phase==='developedPlayer'&&!options.initialVirtues?.includes(key)&&!options.awardedVirtues?.includes(key)){errors.push('Virtue/flaw requires creation record or narrative award: '+key);continue}if(options.phase!=='developedPlayer'||options.initialVirtues?.includes(key))virtueDP+=t.dp;virtues.push(key);if(isLearning)continue;if(isGeneral){let a=v.name==='Great Attribute'?1:-1;general[target]=(general[target]||0)+a;}else if(v.name==='Puissant (Skill)')checkBonus[target]=2;else {let k=isMagic?'@arts':target;let a=v.name==='Legendary Affinity'?3:v.name==='Deficient Aptitude'?-2:2;let p=contextual[k]||{positive:0,negative:0};p.positive=Math.max(p.positive,a);p.negative=Math.min(p.negative,a);contextual[k]=p;}}
 const ctx=k=>(contextual[k]?.positive||0)+(contextual[k]?.negative||0);for(const k of keys)effective[k]=Math.max(0,effective[k]+(general[k]||0));
 const derivations=['Anduiras','Basaia','Brenna','Masela','Reynir','Vorynn','Azrai'];if(c.derivation&&!derivations.includes(c.derivation))errors.push('Unknown bloodline derivation');if(creation&&bld>0&&!derivations.includes(c.derivation))errors.push('Blooded character requires divine derivation');if(creation&&bld===0&&c.derivation)errors.push('Unblooded character cannot possess derivation');const bloodSeen=new Set();for(const p of c.bloodPowers||[]){const b=rules.blood.find(x=>x.id===p.id),tier={Minor:[1,5],Major:[10,10],Great:[20,20]}[p.tier];if(!b||!tier||!b.tiers.includes(p.tier)||bloodSeen.has(p.id)||!derivations.includes(c.derivation)||bld<tier[0]){errors.push('Invalid blood power or bloodline eligibility: '+p.id);continue}bloodSeen.add(p.id);if(!bloodDerivationEligible(b,p.tier,c.derivation,options.approvedBloodPowers||[])){errors.push('Blood power derivation or tier is incompatible or unverified: '+p.id);continue}if(p.tier==='Great'&&(creation||!earned.has(p.id+'|Great'))){errors.push('Great blood power requires gameplay milestone: '+p.id);continue}bloodDP+=tier[1];bloodPowers.push({id:p.id,tier:p.tier,effectPending:b.effectPending!==false&&p.id!=='blood.long-life'});}
 const longevity=bloodPowers.find(p=>p.id==='blood.long-life');const ageHistory=biologicalAge(c,longevity?.tier,options);errors.push(...ageHistory.errors);const unflooredAttributes={};for(const [i,k] of keys.entries()){unflooredAttributes[k]=attrs[k]+(appliedAgeModifiers(ageHistory.age,c.species||'human',c,options)?.[i]??0)+(general[k]||0);effective[k]=Math.max(0,unflooredAttributes[k]);}if(ageHistory.age!==age)warnings.push('Biological age differs from chronological age; DP budget uses chronological age');if(longevity&&age>39&&creation)warnings.push('Long-lived starting background DP requires GM review; age-based budget can be very large');
for(const [name,v] of Object.entries(c.skills||{})){let t=skillMap.get(name),n=Number(v);if(!t||!Number.isInteger(n)||n<0||n>30){errors.push('Invalid skill: '+name);continue}skillDP+=cost(n);ceilings[name]=cap(t.attributes.map(k=>effective[k]))+ctx(name);skills[name]=Math.min(n,ceilings[name]);if(n>ceilings[name])warnings.push(name+' reduced by aptitude/age');if(n>cap(t.attributes.map(k=>attrs[k]+(general[k]||0)))+ctx(name))errors.push(name+' exceeds adult baseline aptitude');}
 const artNames=new Set(rules.rules.filter(x=>x.id.startsWith('art.')).map(x=>x.name));for(const [name,v] of Object.entries(c.arts||{})){let n=Number(v);if(!artNames.has(name)||!Number.isInteger(n)||n<0||n>30){errors.push('Invalid Art: '+name);continue}artDP+=cost(n);arts[name]=Math.min(n,effective.INT+5+ctx('@arts'));if(n>attrs.INT+5+(general.INT||0)+ctx('@arts'))errors.push(name+' exceeds baseline aptitude');if(n>arts[name])warnings.push(name+' reduced by age');}
 for(const n of ["Athletics","Endurance","Discipline","Awareness","Folk Ken","Courtesy","Area Lore","Language","Recognise"]){if(skills[n]===undefined){ceilings[n]=Math.max(0,cap(skillMap.get(n).attributes.map(k=>effective[k]))+ctx(n));skills[n]=Math.min(2,ceilings[n]);}}
 if(options.tacticalInjuries){
 const injuries=options.tacticalInjuries;
 for(const k of [...keys,'BLD'])effective[k]=Math.max(0,effective[k]+injuryAttributePenalty(injuries,k));
 for(const n of Object.keys(skills)){
 const p=Math.min(injuryModifiers(injuries,n).penalty,...(skillMap.get(n)?.attributes||[]).map(k=>injuryAttributePenalty(injuries,k)));
 skills[n]=Math.max(0,skills[n]+p);
 }
 for(const n of Object.keys(arts))arts[n]=Math.max(0,arts[n]+injuryAttributePenalty(injuries,'INT'));
 }
 const equipped=Array.isArray(c.equipment),gearMap=new Map(rules.rules.filter(x=>x.id.startsWith('gear.')).map(x=>[x.id,x])),items=[],slots={};let equipmentSP=0;for(const id of equipped?c.equipment:[]){const g=gearMap.get(id);if(g?.category==='Exceptional artefact'&&!options.approvedArtefacts?.includes(id)){errors.push('Artefact requires GM approval: '+id);continue}if(!g||items.some(x=>x.id===id)||g.slot!=='tools'&&slots[g.slot]){errors.push('Invalid or duplicate equipment slot: '+id);continue}items.push(g);slots[g.slot]=g;equipmentSP+=g.priceSP;}if(slots.mount)warnings.push('Mount profile not implemented; on-foot profile only');if(equipped&&slots.melee?.skill==='Lance')warnings.push('Lance rules pending; on-foot profile only');
 const s=k=>skills[k]||0,weapon=Math.max(0,...melee.map(s)),bow=Math.max(0,...ranged.map(s)),battle=s('Battle'),has=n=>active.includes(n);
 const magicRating=Math.max(s('Arcane Magic'),s('Divine Magic'));const checks={
 ...Object.fromEntries(rules.talents.filter(t=>t.domainSpecialisation).map(t=>[t.name,()=>s(t.domainSpecialisation.skill)>=t.domainSpecialisation.rating&&(!t.domainSpecialisation.previous||has(t.domainSpecialisation.previous))&&magicSpecialisationEligible(c,rules,t.domainSpecialisation.magicGate,options)])),
 'Heroic Initiative IV':()=>has('Heroic Initiative III')&&Math.max(weapon,battle)>=22,'Heroic Initiative V':()=>has('Heroic Initiative IV')&&Math.max(weapon,battle)>=23,'Heroic Initiative VI':()=>has('Heroic Initiative V')&&Math.max(weapon,battle)>=24,'Inspiring Commander':()=>s('Leadership')>=18&&battle>=16,'Lord of the West':()=>has('Martial Mastery')&&weapon>=21,'Foresight':()=>s('Divination')>=16,
 'Mighty Hero':()=>has('Heroic Initiative III'),'Resistant to Magic':()=>Math.max(s('Discipline'),magicRating)>=15,'Heroic Resolve':()=>s('Discipline')>=12,'Heroic Challenge':()=>weapon>=18,'Heroic Channelling':()=>magicRating>=12,'Master Caster':()=>magicRating>=20,'Legendary Caster':()=>magicRating>=24&&has('Master Caster'),
 'Martial Mastery':()=>weapon>=16||(weapon>=10&&battle>=16),
 'Supreme Martial Mastery':()=>has('Martial Mastery')&&(weapon>=21||(weapon>=15&&battle>=21)),
 'Heroic Resilience':()=>s('Endurance')>=16,'Greater Resilience':()=>has('Heroic Resilience')&&s('Endurance')>=22,
 'Defensive Fighter':()=>Math.max(s('Shield'),weapon)>=18,'Precision Fighter':()=>weapon>=18&&effective.DEX>=14,'Powerful Fighter':()=>weapon>=18&&effective.STR>=15,
 'Heavy Weapon Master':()=>s('Great Weapon')>=18&&effective.STR>=16,'Crushing Strikes':()=>weapon>=22&&effective.STR>=18,
 'Opportunistic Fighter':()=>Math.max(s('Dagger'),s('Stealth'))>=18,'Coordinated Volley':()=>Math.max(s('Bow'),s('Crossbow'))>=16,
 'Rapid Shot':()=>s('Bow')>=20,'Precision Shot':()=>Math.max(s('Bow'),s('Crossbow'))>=20&&effective.DEX>=16,
 'Expert Horseman':()=>s('Riding')>=16,'Bonded Steed':()=>s('Riding')>=18&&s('Animal Handling')>=16,
 'Shieldwall Training':()=>s('Shield')>=10&&s('Drill')>=12,'Sworn Guard':()=>s('Drill')>=12&&!!c.achievements?.['Sworn Guard'],
 'Personal Protector':()=>!!c.achievements?.['Personal Protector'],'Forced March':()=>s('Leadership')>=16,
 'Battlefield Awareness':()=>battle>=18,'Master Tactician':()=>battle>=21&&has('Battlefield Awareness'),'Legendary Tactician':()=>battle>=25&&has('Master Tactician'),
 'Woodland Scout':()=>s('Survival')>=16&&!!c.achievements?.['Woodland Scout'],'Mountain Scout':()=>s('Survival')>=16&&!!c.achievements?.['Mountain Scout'],
 'Master Infiltrator':()=>s('Stealth')>=20,'Fleet of Foot':()=>s('Athletics')>=20,'Specialist Hunter':()=>weapon>=20&&!!c.achievements?.['Specialist Hunter']
 };
 ['I','II','III'].forEach((v,i,a)=>{for(const [prefix,req,fn] of [['Heroic Initiative',[14,16,20],()=>Math.max(weapon,battle)],['Determination',[12,17,21],()=>s('Discipline')],['Heroic Fortune',[1,1,1],()=>c.achievements?.['Heroic Fortune '+v]?1:0]])checks[prefix+' '+v]=()=>fn()>=req[i]&&(!i||has(prefix+' '+a[i-1]));});
 for(let pass=0;pass<8;pass++)for(const n of owned)if(!has(n)&&checks[n]?.()&&(!creation||!exceptional.has(n))&&(!exceptional.has(n)||options.phase==='npc'&&options.canonical===true||!creation&&earned.has(n)))active.push(n);
 for(const n of owned)if(!has(n)){if(checks[n])inactive.push(n);else unresolved.push(n);}
 const pool=prefix=>(prefix==='Heroic Initiative'?['I','II','III','IV','V','VI']:['I','II','III']).reduce((v,x,i)=>has(prefix+' '+x)?i+1:v,0);
 const spellMap=new Map(rules.rules.filter(x=>x.id.startsWith('spell.')).map(x=>[x.id,x]));const tradition=c.tradition||'none',deity=c.deity||'',known=new Set(c.spells||[]),spells=[];
 const magicAccess=magicEligibility(c,rules,options);errors.push(...magicAccess.errors);if(tradition==='none'&&(Object.keys(arts).length||known.size))errors.push('Magical training requires tradition');
 for(const id of known){const sp=spellMap.get(id);if(!sp){errors.push('Unknown spell '+id);continue}if(tradition==='arcane'){spellDP+=sp.arcaneDP;if(!magicAccess.personalSpellIds.includes(id))errors.push('Spell exceeds magical eligibility: '+id);}else if(tradition!=='divine')errors.push('Spell requires magical tradition');}
 for(const sp of spellMap.values()){const divine=tradition==='divine'&&(sp.divineMajor?.includes(deity)||sp.divineMinor?.includes(deity)&&sp.complexity<=8);if(!magicAccess.personalSpellIds.includes(sp.id)||!(divine||tradition==='arcane'&&known.has(sp.id)))continue;const magicSkill=s(tradition==='arcane'?'Arcane Magic':'Divine Magic');const margin=(arts[sp.technique]||0)+(arts[sp.form]||0)-sp.complexity;if(!arts[sp.technique]||!arts[sp.form]||margin<0){if(known.has(sp.id))warnings.push(sp.name+' inactive: Arts');continue}spells.push({id:sp.id,name:sp.name,margin,castingCandidate:Math.max(margin>=8?3:margin>=4?4:5,sp.castingFloor||2),tactical:sp.tactical,verified:sp.tacticalDefinition?.approved===true,definition:sp.tacticalDefinition??null});}
 const mastered=c.masteredSpells??[];
 if(!Array.isArray(mastered)||new Set(mastered).size!==mastered.length)errors.push('Invalid or duplicate Mastered Spell selection');
 else for(const id of mastered){
 const t=rules.talents.find(t=>t.id==='talent.mastered-spell'),sp=spells.find(p=>p.id===id);
 if(!t||!Number.isFinite(t.dp)){errors.push('Mastered Spell unavailable');continue;}
 talentDP+=t.dp;
 if(!sp||!sp.verified||sp.margin<8||s(tradition==='arcane'?'Arcane Magic':'Divine Magic')<12){
 if(!options.tacticalInjuries)errors.push('Mastered Spell prerequisites not met: '+id);
 continue;
 }
 sp.mastered=true;
 }
 let magicWill=0;const strongest=Math.max(0,...spells.map(sp=>sp.margin+spellMap.get(sp.id).complexity));for(const [i,[name,min,price,will]] of reserveTiers.entries()){if(!owned.has(name))continue;const ok=strongest>=min&&s(tradition==='arcane'?'Arcane Magic':'Divine Magic')>=[8,10,12,15,18,20][i]&&(!i||active.includes(reserveTiers[i-1][0]))&&(i<3||!creation&&earned.has(name));if(ok){active.push(name);magicWill=will;if(unresolved.includes(name))unresolved.splice(unresolved.indexOf(name),1);}else{errors.push('Magical reserve prerequisites not met: '+name);}}if(creation&&inactive.length)errors.push('Starting talent prerequisites not met');
 const total=origin+skillDP+artDP+talentDP+spellDP+virtueDP+bloodDP,allowance=c.renewal?c.renewal.retainedDP+(Number.isInteger(options.earnedDP)&&options.earnedDP>=0&&age>=6?options.earnedDP:0):creation?startingBudget(age,species,options.troupeRole??c.troupeRole??'main'):options.phase==='developedPlayer'?(options.initialSpentDP===undefined?startingBudget(Number(options.startAge),species,options.troupeRole??c.troupeRole??'main'):Number(options.initialSpentDP))+Number(options.earnedDP):budget(age,annual,species);if(options.phase==='developedPlayer'&&(!Number.isInteger(options.startAge)||options.startAge<maturity||options.startAge>age||!Number.isInteger(options.earnedDP)||options.earnedDP<0||options.initialSpentDP!==undefined&&(!Number.isInteger(options.initialSpentDP)||options.initialSpentDP<0||options.initialSpentDP>backgroundBudget(options.startAge,options.approvedNPCBackgroundRate??troupeRate(options.troupeRole??c.troupeRole??'main'),species))))errors.push('Developed player requires valid original starting age and recorded earned DP');if(c.renewal){if(species!=='elf'||renewalSignature(c)!==c.renewal.lockedSignature||origin+virtueDP+bloodDP!==c.renewal.retainedDP)errors.push('Renewed innate foundation is locked');if(!Number.isInteger(options.earnedDP)||options.earnedDP<0||age<6&&options.earnedDP!==0)errors.push('Renewed character requires valid current-incarnation earned DP');}const canonicalCosting=options.phase==='npc'&&options.canonical===true;if(total>allowance&&!canonicalCosting)errors.push(creation?'Starting player DP budget exceeded':'Lifetime DP budget exceeded');if(creation){if(age<maturity)errors.push('Starting player must reach racial maturity');if(weapon>=19)errors.push('Starting Fight exceeds captain benchmark');if(bow>=24)errors.push('Starting Shoot exceeds captain benchmark');if(owned.has('Heroic Fortune I')&&!options.approvedBackgroundFortune)errors.push('Starting Fate 1 requires GM-approved background');} if(!creation)for(const n of owned)if(exceptional.has(n)&&!earned.has(n)&&!(options.phase==='npc'&&options.canonical===true))warnings.push('Exceptional talent requires recorded gameplay milestone: '+n);
 const val=Number(c.traits?.Valorous??c.valorous??10);if(!Number.isInteger(val)||val<0||val>20)errors.push('Valorous must be 0–20');
 if(c.mode==='blooded'&&bld===0)errors.push('Blooded mode requires BLD above zero');
 if(inactive.length)warnings.push('Inactive talents: '+inactive.join(', '));if(unresolved.length)warnings.push('Unimplemented prerequisites: '+unresolved.join(', '));
 if(tradition!=='none')warnings.push('Verified spell casting values remain pending');
 if(c.mode==='blooded')warnings.push('Blood powers use approved contextual effects; full tactical execution remains pending');
 const equipment={armour:equipped?(slots.armour?.defence||0):Number(c.armour??0),shield:equipped?!!slots.shield:!!c.shield};if(![0,1,2,3].includes(equipment.armour))errors.push('Armour bonus must be 0–3 (lab proxy)');
 return {age,totalChronologicalAge:age+(c.renewal?.priorYears||0),combatEligible:age>=maturity,biologicalAge:ageHistory.age,species:c.species||'human',specialRules:{blood:bloodTacticalRules(rules,bloodPowers),renewableMight:has('Mighty Hero')?1:0,renewableWill:items.some(x=>x.nativeRule==='Staff of Power')?1:0,artefacts:items.filter(x=>x.nativeRule).map(x=>x.nativeRule),talents:active.filter(x=>['Resistant to Magic','Heroic Resolve','Heroic Challenge','Heroic Channelling','Master Caster','Legendary Caster'].includes(x))},equipment:{items:items.map(x=>x.id),priceSP:equipmentSP,legacy:!equipped},attributes:effective,unflooredAttributes,skills,ceilings,arts,virtues,checkBonus,bloodPowers,active,inactive,unresolved,spells,dp:{foundation:origin,skills:skillDP,arts:artDP,talents:talentDP,spells:spellDP,virtues:virtueDP,bloodPowers:bloodDP,total,budget:canonicalCosting?total:allowance,remaining:canonicalCosting?0:allowance-total,...(canonicalCosting?{backgroundBenchmark:allowance}: {})},profile:{M:6,F:Math.min(fight(equipped?s(slots.melee?.skill||'Brawling'):weapon),options.phase==='npc'&&options.canonical===true?7:creation?5:earned.has('Legendary Fight')&&earned.has('Exceptional Fight')?7:earned.has('Exceptional Fight')?6:5),Sv:equipped&&!slots.ranged?'—':shoot(Math.min(equipped?s(slots.ranged.skill):bow,options.phase==='npc'&&options.canonical===true||!creation&&earned.has('Exceptional Shoot')?30:23)),S:s('Athletics')>=19?4:s('Athletics')>=6?3:2,D:3+equipment.armour+(equipment.shield?1:0),A:has('Supreme Martial Mastery')?3:has('Martial Mastery')?2:1,W:has('Greater Resilience')?3:has('Heroic Resilience')?2:1,C:courage(val)+'+',I:intelligence(Math.max(s('Awareness'),battle,s('Discipline')))+'+',Might:pool('Heroic Initiative'),Will:Math.max(pool('Determination'),magicWill),Fate:pool('Heroic Fortune')},errors,warnings};
}
function inspiration(kind,result,priest,might,will){const lock=kind==='passion'&&result==='fumble',delta=kind==='passion'?({critical:2,success:1,failure:-1,fumble:0}[result]):({critical:1,success:0,failure:0,fumble:-1}[result]);return {might:lock?0:Math.max(0,might+delta),will:priest?(lock?0:Math.max(0,will+delta)):will,mightLocked:lock,willLocked:priest&&lock,delta};}
function generateNPC(rules,role,age,seed=1,species='human',troupeRole='grog'){if(!['grog','companion'].includes(troupeRole))throw Error('Routine generator supports grogs and companions');if(species==='elf'&&role==='priest')throw Error('Sidhelien priests require GM-authored setting exception');if(!Number.isInteger(age)||age<maturityAge(species))throw Error('Character must reach racial maturity');const t=rules.rules.find(x=>x.id==='npc.'+role);if(!t)throw Error('Unknown NPC role');let state=seed>>>0;const rand=()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296};const annualDP=troupeRate(troupeRole);const c={name:t.name,mode:t.mode,age,species,annualDP,troupeRole,attributes:{...t.attributes},skills:{},talents:[],equipment:[...t.equipment],valorous:10+Math.floor(rand()*7)-2};if(t.tradition){c.tradition=t.tradition;c.deity=t.deity;if(t.tradition==='divine'){c.ordained=true;}c.arts={...t.arts};c.spells=[...(t.spells||[])];}if(c.attributes.BLD)c.derivation='Anduiras';for(const k of keys)c.attributes[k]=Math.max(6,Math.min(20,c.attributes[k]+Math.floor(rand()*3)-1));const careerAge=age-maturityAge(species)+18;const ageCap=careerAge<25?12:careerAge<35?15:18;for(const [n,v] of Object.entries(t.skills)){const sk=rules.skills.find(x=>x.name===n);const ceiling=cap(sk.attributes.map(k=>c.attributes[k]));const goal=Math.min(v,ceiling,ageCap+(role==='captain'?1:0),Math.max(2,v+Math.floor(rand()*3)-1));for(let i=1;i<=goal;i++){c.skills[n]=i;const x=evaluate(c,rules,{phase:'npc'});if(x.dp.remaining<0){c.skills[n]=i-1;break;}}}for(const talent of t.talents){c.talents.push(talent);const x=evaluate(c,rules,{phase:'npc'});if(x.errors.length||!x.active.includes(talent))c.talents.pop();}const lifeSkills={levy:['Profession','Animal Handling','Craft','Folk Lore','Area Lore'],infantry:['Profession','Drill','First Aid','Area Lore','Folk Ken'],archer:['Hunting','Survival','Craft','Area Lore','First Aid'],captain:['Strategy','Logistics','Courtesy','Heraldry','First Aid'],steward:['Law','Literacy','Area Lore','Folk Ken','Teaching'],merchant:['Literacy','Area Lore','Folk Ken','Language','Gaming'],law:['Courtesy','Heraldry','History','Literacy','Leadership'],scout:['Hunting','Natural Lore','First Aid','Area Lore','Animal Handling'],priest:['Literacy','Teaching','Folk Ken','History','First Aid'],wizard:['Literacy','History','Natural Lore','Teaching','Bloodline Lore']};for(const n of lifeSkills[role]||[]){const sk=rules.skills.find(x=>x.name===n);if(!sk)continue;const target=Math.min(cap(sk.attributes.map(k=>c.attributes[k])),careerAge<25?6:careerAge<35?9:careerAge<50?12:15);let old=c.skills[n]||0;for(let i=old+1;i<=target;i++){c.skills[n]=i;if(evaluate(c,rules,{phase:'npc'}).dp.remaining<0){c.skills[n]=i-1;break;}}}const adultYears=age-maturityAge(species);const careerExtras={levy:['Craft','Animal Handling','Folk Lore','Area Lore','First Aid','Boating'],infantry:['Drill','First Aid','Leadership','Battle','Craft','Area Lore'],archer:['Hunting','Survival','Stealth','First Aid','Craft','Navigation'],captain:['Strategy','Logistics','Drill','Leadership','Battle','Riding','Teaching'],steward:['Law','Finance','Logistics','Teaching','History','Courtesy'],merchant:['Commerce','Finance','Language','Navigation','Law','Area Lore'],law:['Law','Statecraft','History','Heraldry','Teaching','Orate'],scout:['Hunting','Navigation','Natural Lore','Stealth','First Aid','Animal Handling'],priest:['Theology','Medicine','Teaching','Orate','History','Folk Ken'],wizard:['Scholarship','Arcane Lore','Bloodline Lore','Natural Lore','Teaching','Alchemy']};
const careerPurchases=[];if(adultYears>=6){const stage=adultYears<=15?1:adultYears<=30?2:3;const primary=Object.keys(t.skills);const supporting=careerExtras[role]||[];const candidates=[...new Set([...primary,...supporting])].map(n=>{const sk=rules.skills.find(x=>x.name===n);const core=primary.includes(n);return {n,target:Math.min(cap(sk.attributes.map(k=>c.attributes[k])),core?(t.skills[n]+stage*2+Math.floor(rand()*3)-1):(5+stage*3+Math.floor(rand()*5)-2)),core,weight:rand()};}).sort((a,b)=>Number(b.core)-Number(a.core)||a.weight-b.weight);
// Reserve a bounded career investment in magic before optional supporting skills.
const careerTalents={levy:['Shieldwall Training','Forced March'],infantry:['Defensive Fighter','Shieldwall Training','Forced March','Heroic Resilience'],archer:['Coordinated Volley','Woodland Scout','Fleet of Foot'],captain:['Battlefield Awareness','Defensive Fighter','Heroic Challenge','Determination II'],steward:['Determination I'],merchant:['Determination I'],law:['Determination I','Heroic Resolve'],scout:['Woodland Scout','Mountain Scout','Fleet of Foot'],priest:['Magical Reserves I','Magical Reserves II','Magical Reserves III','Heroic Channelling'],wizard:['Magical Reserves I','Magical Reserves II','Magical Reserves III','Heroic Channelling']};
const tryTalent=n=>{if(c.talents.includes(n))return; c.talents.push(n);const x=evaluate(c,rules,{phase:'npc'});if(x.errors.length||!x.active.includes(n)||x.warnings.some(w=>w==='Exceptional talent requires recorded gameplay milestone: '+n))c.talents.pop();else careerPurchases.push({talent:n});};
if(c.tradition){const magicAllowance=Math.floor(Math.max(0,evaluate(c,rules,{phase:'npc'}).dp.remaining)*(stage===1?.35:.5));const start=evaluate(c,rules,{phase:'npc'}).dp.total;const within=x=>!x.errors.length&&x.dp.total-start<=magicAllowance;const school=Object.keys(t.arts||{});for(const n of school){const old=c.arts[n]||0;const goal=Math.min(c.attributes.INT+5,(t.arts[n]||0)+stage*3);for(let v=old+1;v<=goal;v++){c.arts[n]=v;if(!within(evaluate(c,rules,{phase:'npc'}))){c.arts[n]=v-1;break;}}if(c.arts[n]>old)careerPurchases.push({art:n,from:old,to:c.arts[n]});}
if(c.tradition==='arcane'){const spells=rules.rules.filter(x=>x.id.startsWith('spell.')&&!c.spells.includes(x.id)&&school.includes(x.technique)&&school.includes(x.form)&&(c.arts[x.technique]||0)+(c.arts[x.form]||0)>=x.complexity).sort((a,b)=>a.complexity-b.complexity||a.id.localeCompare(b.id));for(const sp of spells.slice(0,stage*2)){c.spells.push(sp.id);if(!within(evaluate(c,rules,{phase:'npc'})))c.spells.pop();else careerPurchases.push({spell:sp.id});}}
}
for(const item of candidates){const old=c.skills[item.n]||0;for(let v=old+1;v<=item.target;v++){c.skills[item.n]=v;const test=evaluate(c,rules,{phase:'npc'});if(test.errors.length){if(v===1&&!old)delete c.skills[item.n];else c.skills[item.n]=v-1;break;}}if((c.skills[item.n]||0)>old)careerPurchases.push({skill:item.n,from:old,to:c.skills[item.n]});}
for(const talent of [...t.talents,...(careerTalents[role]||[])])tryTalent(talent);
}
// Seeded rare background achievements; milestones never grant DP.
const achievements=[],earnedMilestones=[];
const result=evaluate(c,rules,{phase:'npc',earnedMilestones});return {record:c,result,career:{adultYears,annualDP,troupeRole,purchases:careerPurchases,achievements,earnedMilestones},characterOptions:{phase:'npc',earnedMilestones},recruitment:{availableDP:0,unallocatedBackgroundDP:Math.max(0,result.dp.remaining),initialSpentDP:result.dp.total}};}
const seasonRates={"service":1,"practice":1,"training":2,"study":2,"research":2,"adventure":2,"recovery":0};
function facilityProject(rules,kind,currentTier=0){const f=rules.rules.find(x=>x.id===kind&&x.id.startsWith('facility.'));if(!f||!Number.isInteger(currentTier)||currentTier<0||currentTier>=3)throw Error('Invalid facility or upgrade');return {...f.tiers.find(t=>t.tier===currentTier+1),facility:kind,action:'Build',prerequisite:f.prerequisite};}
function seasonalDevelopment(entries,options={}){const seen=new Set(),errors=[],awards=[];let total=0;for(const x of entries){const key=x.year+'|'+x.season;if(!Number.isInteger(x.year)||x.year<1||!Number.isInteger(x.season)||x.season<1||x.season>4||seen.has(key)||!Object.hasOwn(seasonRates,x.activity)){errors.push('Invalid or duplicate season: '+key);continue}seen.add(key);if(x.completed!==true){awards.push({key,dp:0});continue}if(['training','study','research'].includes(x.activity)&&x.accessApproved!==true){errors.push('Training or study access not approved: '+key);continue}const bonus=x.bonus??0;if(!Number.isInteger(bonus)||bonus<0||bonus>1||bonus>0&&x.achievementApproved!==true||x.activity==='recovery'&&bonus>0){errors.push('Invalid exceptional bonus: '+key);continue}let enhancement=0;if(x.enhancementId){const grant=options.enhancements?.find(g=>g.id===x.enhancementId&&(!options.characterId||g.characterId===options.characterId)&&g.year===x.year&&g.season===x.season&&g.activity===x.activity&&g.focus===x.focus&&g.approved===true);if(!['training','study','research'].includes(x.activity)||!grant||![0,1,2].includes(grant.bonus)){errors.push('Invalid enhanced development approval: '+key);continue}enhancement=Math.min(1,grant.bonus);}const names=new Set((options.character?.virtues||[]).map(v=>v.name));
 const learningActivity=['training','study','research'].includes(x.activity);
 const mode=x.learningMode||'';
 const ownBonus=Number((x.activity==='training'&&mode==='teacher'&&names.has('Apt Student'))||(x.activity==='study'&&mode==='books'&&names.has('Book Learner'))||(x.activity==='research'&&mode==='independent'&&names.has('Free Study')));
 const teacherBonus=Number(x.activity==='training'&&mode==='teacher'&&options.teacherGrants?.some(g=>g.approved===true&&g.characterId===options.characterId&&g.year===x.year&&g.season===x.season&&g.focus===x.focus&&g.instructorId&&g.instructorId!==options.characterId&&g.instructorVirtues?.includes('Good Teacher')&&g.instructorActivity==='teaching')===true);
 const learningBonus=Math.max(ownBonus,teacherBonus),learningPenalty=Number(learningActivity&&names.has('Slow Learner'));
 const dp=Math.max(0,Math.min(3,seasonRates[x.activity]+Math.max(bonus,enhancement,learningBonus))-learningPenalty);total+=dp;awards.push({key,dp,activity:x.activity,focus:x.focus||null,enhancement,achievementBonus:bonus,learningBonus,learningPenalty});}return {total,awards,errors};}
function allocateFacilitySeats(rules,instances,requests,options={}){const grants=[],errors=[],used=new Map(),seen=new Set(),balances={...(options.balances||{})};for(const q of requests){const f=instances.find(x=>x.id===q.facilityId),def=rules.rules.find(x=>x.id===f?.kind&&x.id.startsWith('facility.')),tier=def?.tiers.find(t=>t.tier===f.tier),key=q.characterId+'|'+q.year+'|'+q.season,slot=q.facilityId+'|'+q.year+'|'+q.season;if(!q.characterId||!Number.isInteger(q.year)||q.year<1||!Number.isInteger(q.season)||q.season<1||q.season>4||seen.has(key)||!tier||!f.active||!f.staffed||!f.funded||!def.activities.includes(q.activity)||!def.focus.includes(q.focus)||q.accessApproved!==true||(used.get(slot)||0)>=tier.seats){errors.push('Facility request unavailable: '+key);continue}const household=!!f.householdId&&options.householdMembership?.[q.characterId]===f.householdId;const fee=household?tier.householdFeeGB:tier.externalFeeGB;if(!Number.isFinite(fee)||!q.payerId||!Number.isFinite(balances[q.payerId])||balances[q.payerId]<fee){errors.push('Attendance fee unavailable: '+key);continue}balances[q.payerId]-=fee;seen.add(key);used.set(slot,(used.get(slot)||0)+1);grants.push({feeGB:fee,payerId:q.payerId,id:slot+'|'+q.characterId,characterId:q.characterId,year:q.year,season:q.season,activity:q.activity,focus:q.focus,bonus:tier.bonus,approved:true});}return {grants,errors,balances};}
function annualPersonality(record,checks){const traits={...record.traits},passions={...record.passions},changes=[],errors=[],seen=new Set();const pairs=[['Chaste','Lustful'],['Energetic','Lazy'],['Forgiving','Vengeful'],['Generous','Selfish'],['Honest','Deceitful'],['Just','Arbitrary'],['Merciful','Cruel'],['Modest','Proud'],['Pious','Worldly'],['Prudent','Reckless'],['Temperate','Indulgent'],['Trusting','Suspicious'],['Valorous','Cowardly']];for(const c of checks){const isTrait=c.kind==='trait',pair=isTrait?pairs.find(p=>p.includes(c.name)):null,table=isTrait?traits:passions,key=isTrait?pair?.join('|'):'passion|'+c.name;if(!key||!['trait','passion'].includes(c.kind)||seen.has(key)||!Number.isInteger(c.roll)||c.roll<1||c.roll>20||c.approved!==true){errors.push('Invalid or duplicate annual check: '+c.name);continue}const old=table[c.name]??(isTrait?10:undefined);if(!Number.isInteger(old)||old<0||old>20||isTrait&&pair.some(n=>traits[n]!==undefined&&(!Number.isInteger(traits[n])||traits[n]<0||traits[n]>20))||isTrait&&traits[pair.find(n=>n!==c.name)]!==undefined&&traits[pair.find(n=>n!==c.name)]!==20-old){errors.push('Invalid personality rating: '+c.name);continue}seen.add(key);const next=Math.min(20,old+(c.roll>old?1:0));table[c.name]=next;if(isTrait)table[pair.find(n=>n!==c.name)]=20-next;changes.push({name:c.name,old,next});}return {traits,passions,changes,errors};}
function promotedNPCBudget(record,rules,options={}){const x=evaluate(record,rules,{...options,phase:'npc'});const rate=record.troupeRole?troupeRate(record.troupeRole):record.annualDP??3;return {initialSpentDP:x.dp.total,approvedNPCBackgroundRate:rate,discardedBackgroundDP:Math.max(0,x.dp.remaining),errors:[...x.errors,...(!Number.isInteger(rate)||rate<3||rate>5?['NPC background rate must be 3–5']:[])]};}
const woundLevels=['healthy','moderate','serious','mortal','dead'];
function resolveD20(rating,roll,modifier=0){if(!Number.isInteger(rating)||!Number.isInteger(modifier)||!Number.isInteger(roll)||roll<1||roll>20)throw Error('Invalid D20 check');const target=rating+modifier,bonus=Math.max(0,target-20),adjustedRoll=Math.min(20,roll+bonus);const outcome=target>=20?(adjustedRoll===20?'critical':'success'):roll===20?'fumble':roll===target?'critical':roll<target?'success':'failure';return {roll,target,bonus,adjustedRoll,outcome};}
function ageingBrackets(species){return (racialCurves[species]||racialCurves.human).map(([end])=>end).filter(age=>age>=ageingOnset(species)&&age<10001);}
function appliedAgeModifiers(age,species,record,options={}){const onset=ageingOnset(species);if(age<onset)return speciesAgeModifiers(Math.floor(age),species);const brackets=ageingBrackets(species);const stage=brackets.filter(a=>age>=a).length;const relief=record.ageingRelief;const applies=relief&&(options.campaignYear!==undefined?options.campaignYear===relief.year:Number(record.age)===relief.age);const effective=applies?(relief.kind==='critical'?0:relief.kind==='success'?Math.max(0,stage-1):stage):stage;return effective===0?[0,0,0,0,0]:speciesAgeModifiers(brackets[effective-1],species);}
function constitutionCheck(con,roll,care={},activityPenalty=0){if(!Number.isInteger(con)||con<0||con>30||!Number.isInteger(roll)||roll<1||roll>20)throw Error('Invalid Constitution check');const medical=care.medical??0,magic=care.magic??0;if(![0,5,10].includes(medical)||![0,5,10].includes(magic)||(medical||magic)&&care.approved!==true)throw Error('Care modifier requires GM approval');const bonus=Math.max(medical,magic);if(![0,-5].includes(activityPenalty))throw Error('Invalid activity penalty');return {...resolveD20(con,roll,bonus+activityPenalty),careBonus:bonus,activityPenalty};}
function resolveInjury(injury,con,roll,options={}){if(!injury||!woundLevels.includes(injury.level)||!Array.isArray(injury.skills)||injury.skills.some(x=>typeof x!=='string'||!x.trim()))throw Error('Invalid injury');const prior=injury.level;if(prior==='healthy'||prior==='dead')throw Error('No recovery check for '+prior);const immediate=prior==='mortal';if(options.kind!==(immediate?'immediate':'seasonal'))throw Error('Wrong recovery check timing');if(!immediate&&(!Number.isInteger(options.year)||options.year<1||!Number.isInteger(options.season)||options.season<1||options.season>4))throw Error('Season required');const stamp=immediate?null:(options.year-1)*4+options.season;if(stamp!==null&&stamp<=(injury.lastSeason??0))throw Error('Duplicate or out-of-order seasonal check');if(!immediate&&(!Number.isInteger(options.seasonalDP)||options.seasonalDP<0||options.seasonalDP>6))throw Error('Recorded seasonal DP required');const activityPenalty=!immediate&&(options.seasonalDP>0||options.fullRest===false)?-5:0;const check=constitutionCheck(con,roll,options.care,activityPenalty);const i=woundLevels.indexOf(prior);let next;if(immediate)next=check.outcome==='critical'?'moderate':check.outcome==='success'?'serious':'dead';else next=woundLevels[check.outcome==='critical'?Math.max(0,i-2):check.outcome==='success'?i-1:check.outcome==='fumble'?i+1:i];const flaws=[...(injury.flaws||[])];let newFlaw=null;if(check.outcome==='fumble'){newFlaw={id:injury.id+'|scar|'+(flaws.length+1),name:'Persistent injury: '+(injury.description||injury.id),skills:[...injury.skills],penalty:-5,description:options.flawDescription||'Lasting complication requiring GM description',dp:0};flaws.push(newFlaw);}return {injury:{...injury,flaws,level:next,lastSeason:stamp??injury.lastSeason??0},newFlaw,previous:prior,check,requiresImmediateCheck:next==='mortal',dead:next==='dead',penalty:next==='serious'?-10:next==='moderate'?-5:0};}
function mortalWound(id,skills,description=id,type=null){if(typeof id!=='string'||!id.trim()||!Array.isArray(skills)||!skills.length||skills.some(s=>typeof s!=='string'||!s.trim()))throw Error('Injury requires id and affected skills');return {id,description,type,level:'mortal',skills:[...new Set(skills)],lastSeason:0,flaws:[]};}
const injuryTypes=Object.freeze({upperLimb:['STR','DEX'],lowerLimb:['DEX'],torso:['STR','CON'],head:['INT','DEX'],systemic:['CON','STR'],sensory:[],psychological:['CON'],spiritual:['BLD']});
function injurySeverity(injuries=[]){return Math.max(0,...injuries.map(i=>i.level==='serious'?2:i.level==='moderate'?1:0));}
function injuryAttributePenalty(injuries,k){return Math.min(0,...injuries.filter(i=>(i.attributes??injuryTypes[i.type]??[]).includes(k)).map(i=>i.level==='serious'?-10:i.level==='moderate'?-5:0));}
function injuryModifiers(injuries,skill){if(!Array.isArray(injuries)||injuries.some(x=>!woundLevels.includes(x.level)))throw Error('Invalid injuries');const blocked=injuries.some(x=>x.level==='mortal'||x.level==='dead');const temporary=Math.min(0,...injuries.filter(x=>x.skills?.includes(skill)).map(x=>x.level==='serious'?-10:x.level==='moderate'?-5:0));const persistent=Math.min(0,...injuries.flatMap(x=>x.flaws||[]).filter(f=>f.skills?.includes(skill)).map(f=>-5));return {blocked,penalty:Math.min(temporary,persistent),temporary,persistent};}
const ageingOnset=species=>({human:40,elf:40,orc:28,dwarf:55,'half-elf':40,halfling:40}[species]);
function mortalityWoundPenalty(injuries=[]){return Math.min(0,...injuries.map(i=>['serious','mortal','dead'].includes(i.level)?-10:i.level==='moderate'?-5:0),...injuries.flatMap(i=>i.flaws||[]).map(()=>-5));}
function recordMortalityWounds(record,year,injuries=record.injuries||[]){if(!Number.isInteger(year)||year<1||year<=(record.lastMortalityYear||0))throw Error('Invalid mortality history year');if(!Array.isArray(injuries)||injuries.some(i=>!woundLevels.includes(i.level)))throw Error('Invalid wound history');const history={...(record.mortalityWoundHistory||{})};history[year]=Math.min(history[year]??0,mortalityWoundPenalty(injuries));return {...record,mortalityWoundHistory:history};}
function naturalMortality(record,rules,roll,options={}){if(record.dead===true)throw Error('Character already dead');const x=evaluate({...record,ageingRelief:null},rules,options.characterOptions||{});const onset=ageingOnset(x.species);if(onset===undefined||!Number.isFinite(x.biologicalAge)||x.errors.length)throw Error('Invalid character for mortality: '+x.errors.join('; '));if(x.biologicalAge<onset)return {required:false,dead:false,record,biologicalAge:x.biologicalAge,onset};const year=options.year;if(!Number.isInteger(year)||year<1||options.season!==undefined&&options.season!==4||!Number.isInteger(roll)||roll<1||roll>20)throw Error('Year-end and D20 roll required');if(year<=Math.max(record.lastMortalityYear||0,Math.ceil((record.lastMortalitySeason||0)/4)))throw Error('Duplicate or out-of-order annual mortality check');const injuries=record.injuries||[];if(injuries.some(i=>i.level==='dead'||i.level==='mortal'))throw Error('Resolve mortal wounds before mortality');const attribute=keys.reduce((a,b)=>x.unflooredAttributes[b]<x.unflooredAttributes[a]?b:a,keys[0]);const recorded=record.mortalityWoundHistory?.[year]??0;if(![0,-5,-10].includes(recorded))throw Error('Invalid annual wound penalty');const penalty=Math.min(recorded,mortalityWoundPenalty(injuries));const brackets=ageingBrackets(x.species),eligibleStage=brackets.filter(a=>x.biologicalAge>=a).length;const check=resolveD20(x.unflooredAttributes[attribute],roll,penalty);const fatalEligible=check.target<=5;const dead=check.outcome==='fumble'&&fatalEligible;const relief=check.outcome==='critical'||check.outcome==='success'?{kind:check.outcome,year:year+1,age:Number(record.age??18)+1}:null;const {ageingStage:legacyStage,...rest}=record;return {required:true,dead,attribute,base:x.unflooredAttributes[attribute],penalty,...check,fatalEligible,eligibleStage,ageingRelief:relief,biologicalAge:x.biologicalAge,onset,record:{...rest,ageingRelief:relief,lastMortalityYear:year,...(dead?{dead:true,deathCause:'natural mortality'}:{})}};}


// Renewal is an explicit GM-approved transition, not a second character creation.
const renewalInnateNames=new Set(['Great Attribute','Weak Attribute','Magical Prodigy','Affinity (Skill)','Deficient Aptitude','Puissant (Skill)']);
const renewalCopy=x=>JSON.parse(JSON.stringify(x));
function renewalSignature(c){return JSON.stringify([keys.map(k=>Number(c.attributes?.[k]??6)),Number(c.attributes?.BLD??0),c.derivation||'',(c.virtues||[]).map(v=>[v.name,v.target||'']).sort(),(c.bloodPowers||[]).map(p=>[p.id,p.tier]).sort()]);}
function renewElf(record,rules,options={}){
 if(record.species!=='elf'||record.dead!==true||options.approved!==true||record.renewalPrevented===true)throw Error('Renewal requires a deceased elf and GM approval');
 const age=Number(record.age);if(!Number.isInteger(age)||age<0||age>10000)throw Error('Invalid incarnation age');
 if(!Number.isInteger(options.year)||options.year<1||options.year<(record.lastMortalityYear||0)||options.year<=(record.renewal?.year||0))throw Error('Invalid renewal year');
 const original=evaluate(record,rules,options.characterOptions||{});if(original.errors.length)throw Error('Invalid deceased character: '+original.errors.join('; '));
 const next={species:'elf',age:0,dead:false,attributes:renewalCopy(record.attributes),mode:record.mode,skills:{},arts:{},spells:[],talents:[],equipment:[],injuries:[],tradition:'none',ageingRelief:null,mortalityWoundHistory:{},lastMortalityYear:options.year};
 for(const k of ['id','name','derivation','traits','passions','valorous','memories','relationships','family','marriage','deity'])if(record[k]!==undefined)next[k]=renewalCopy(record[k]);
 next.virtues=renewalCopy((record.virtues||[]).filter(v=>renewalInnateNames.has(v.name)));
 next.bloodPowers=renewalCopy(record.bloodPowers||[]);
 const approvals=next.bloodPowers.map(p=>p.id+'|'+p.tier+'|'+next.derivation),milestones=next.bloodPowers.filter(p=>p.tier==='Great').map(p=>p.id+'|Great');
 const retained=original.dp.foundation+next.virtues.reduce((sum,v)=>sum+rules.talents.find(t=>t.name===v.name).dp,0)+next.bloodPowers.reduce((sum,p)=>sum+({Minor:5,Major:10,Great:20}[p.tier]),0);
 next.renewal={year:options.year,incarnation:(record.renewal?.incarnation||1)+1,priorYears:(record.renewal?.priorYears||0)+age,lockedSignature:renewalSignature(next),retainedDP:retained,approvedBloodPowers:approvals,retainedMilestones:milestones};
 const result=evaluate(next,rules,{phase:'renewedPlayer',earnedDP:0});if(result.errors.length)throw Error('Renewed record invalid: '+result.errors.join('; '));
 return {record:next,result,characterOptions:{phase:'renewedPlayer',earnedDP:0},worldTransfer:{equipment:renewalCopy(record.equipment||[]),armour:record.armour||0,shield:!!record.shield,requiresSuccessionReview:true},discardedDevelopmentDP:Math.max(0,original.dp.total-retained)};
}


const personalityPairs=[["Chaste","Lustful"],["Energetic","Lazy"],["Forgiving","Vengeful"],["Generous","Selfish"],["Honest","Deceitful"],["Just","Arbitrary"],["Merciful","Cruel"],["Modest","Proud"],["Pious","Worldly"],["Prudent","Reckless"],["Temperate","Indulgent"],["Trusting","Suspicious"],["Valorous","Cowardly"]];
const faithIdeals={"Haelyn":["Just","Honest","Valorous"],"Nesirie":["Merciful","Forgiving","Generous"],"Cuiraécen":["Valorous","Energetic","Reckless"],"Avani":["Prudent","Temperate","Just"],"Erik":["Temperate","Prudent","Modest"],"Sera":["Worldly","Energetic","Prudent"],"Ruornil":["Prudent","Pious","Suspicious"],"Laerme":["Lustful","Generous","Forgiving"],"Eloéle":["Deceitful","Suspicious","Prudent"],"Belinik":["Cruel","Vengeful","Valorous"],"Kriesha":["Cruel","Suspicious","Temperate"]};
function startingPersonality(config={}){
 const traits=Object.fromEntries(personalityPairs.flat().map(n=>[n,10])),errors=[],passions={};
 const set=(n,v)=>{const p=personalityPairs.find(p=>p.includes(n));if(!p||!Number.isInteger(v)||v<0||v>20){errors.push('Invalid Trait '+n);return;}traits[n]=v;traits[p.find(k=>k!==n)]=20-v;};
 if(config.martial===true)set('Valorous',15);
 if(config.practising===true){if(!faithIdeals[config.deity])errors.push('Unknown faith ideals');else for(const n of faithIdeals[config.deity])set(n,Math.max(13,traits[n]));}
 if(config.definingTrait)set(config.definingTrait,16);
 const definingPair=personalityPairs.find(p=>p.includes(config.definingTrait));let points=0;const seen=new Set();
 for(const [n,v] of Object.entries(config.traitPoints||{})){const p=personalityPairs.find(p=>p.includes(n));if(!p||p===definingPair||seen.has(p)||!Number.isInteger(v)||v<1||traits[n]+v>15||points+v>6){errors.push('Invalid starting Trait allocation: '+n);continue;}seen.add(p);points+=v;set(n,traits[n]+v);}
 const role=config.troupeRole||'main',limit={grog:1,companion:2,main:3}[role];if(!limit)errors.push('Unknown troupe role');
 const allowed=['Love','Loyalty','Devotion','Honour','Hate','Fear','Ambition','Hospitality'];const entries=config.passions||[];if(!Array.isArray(entries)||entries.length>(limit||0))errors.push('Too many starting Passions');else for(const p of entries){const subject=String(p.subject||'').trim(),name=p.kind+(subject?' ('+subject+')':'');if(!allowed.includes(p.kind)||(['Love','Loyalty','Devotion','Hate','Fear','Ambition'].includes(p.kind)&&!subject)||Object.hasOwn(passions,name)||!Number.isInteger(p.rating)||p.rating<6||p.rating>15){errors.push('Invalid starting Passion: '+name);continue;}passions[name]=p.rating;}
 return {traits,passions,valorous:traits.Valorous,pointsSpent:points,errors};
}


function startingPossessions(rules,config={}){
 const errors=[],items=[],seen=new Set(),role=config.troupeRole||'main',profession=config.profession;
 if(!Object.hasOwn(troupeRates,role))errors.push('Unknown troupe role');
 const template=profession?rules.rules.find(x=>x.id==='npc.'+profession):null;
 if(profession&&!template)errors.push('Unknown profession');
 const gear=new Map(rules.rules.filter(x=>x.id.startsWith('gear.')).map(x=>[x.id,x]));
 const entries=config.items??(template?.equipment||[]).map(id=>({id,ownership:role==='grog'?'issued':'personal',...(role==='grog'?{owner:config.household||'household pending identification'}:{})}));
 if(!Array.isArray(entries))return {errors:['Possessions must be an array']};
 const slots=new Set();let personalValueSP=0,issuedValueSP=0;
 for(const entry of entries){
 const g=gear.get(entry.id),ownership=entry.ownership||'personal';
 if(!g||seen.has(entry.id)||!['personal','issued'].includes(ownership)){errors.push('Invalid or duplicate possession: '+entry.id);continue;}
 if(ownership==='issued'&&(!entry.owner||typeof entry.owner!=='string')){errors.push('Issued possession requires owner: '+entry.id);continue;}
 if(g.category==='Exceptional artefact'&&!(config.approvedArtefacts||[]).includes(entry.id)){errors.push('Artefact requires GM approval: '+entry.id);continue;}
 if(g.slot!=='tools'&&slots.has(g.slot)){errors.push('Conflicting equipment slot: '+entry.id);continue;}
 seen.add(entry.id);slots.add(g.slot);const price=g.priceSP??0;
 if(ownership==='personal')personalValueSP+=price;else issuedValueSP+=price;
 items.push({id:entry.id,ownership,...(ownership==='issued'?{owner:entry.owner}:{}),priceSP:price});
 }
 const cashSP=config.cashSP??0;if(!Number.isInteger(cashSP)||cashSP<0)errors.push('Personal cash must be a nonnegative integer in SP');
 if(config.approved!==true)errors.push('Starting possessions and cash require GM approval');
 return {items,equipment:items.map(x=>x.id),cashSP,personalValueSP,issuedValueSP,domainAssetsExcluded:true,dpCost:0,errors};
}


function startingBloodline(rules,config={}){
 const errors=[],bld=config.bld??0,derivation=config.derivation||'',powers=config.powers||[],approved=config.approvedBloodPowers||[];
 const derivations=['Anduiras','Basaia','Brenna','Masela','Reynir','Vorynn','Azrai'];
 if(!Number.isInteger(bld)||bld<0||bld>40)errors.push('Initial BLD must be integer 0–40');
 if(bld>0&&!derivations.includes(derivation))errors.push('Blooded character requires divine derivation');
 if(bld===0&&(derivation||powers.length))errors.push('Unblooded character cannot possess derivation or blood powers');
 let powerDP=0;const seen=new Set(),selected=[];
 for(const p of powers){const b=rules.blood.find(x=>x.id===p.id),tier={Minor:[1,5],Major:[10,10],Great:[20,20]}[p.tier];if(!b||!tier||!b.tiers.includes(p.tier)||seen.has(p.id)||bld<tier[0]){errors.push('Invalid blood ability: '+p.id);continue;}seen.add(p.id);if(p.tier==='Great'){errors.push('Great blood power requires gameplay milestone: '+p.id);continue;}if(!bloodDerivationEligible(b,p.tier,derivation,approved)){errors.push('Blood power derivation or tier is incompatible or unverified: '+p.id);continue;}powerDP+=tier[1];selected.push({id:p.id,tier:p.tier,effectPending:b.effectPending!==false&&p.id!=='blood.long-life'});}
 const foundationDP=cost(bld);if(foundationDP>100)errors.push('Bloodline alone exceeds foundation allowance');
 const life=selected.find(p=>p.id==='blood.long-life');const longevityHistory=life?[{age:maturityAge(config.species||'human'),tier:life.tier,approved:true}]:[];
 return {bld,derivation,bloodPowers:selected,foundationDP,powerDP,totalDP:foundationDP+powerDP,longevityHistory,errors};
}


function magicEligibility(record,rules,options={}){
 const species=record.species||'human',bld=Number(record.attributes?.BLD??0),tradition=record.tradition||'none',deity=record.deity||'',errors=[];
 const requested=record.magicPath;
 const path=tradition==='arcane'?(bld>0?'mage':'magician'):tradition==='divine'?'priest':'none';
 const compatible=!requested||requested===path||(tradition==='arcane'&&['wizard','magician','mage'].includes(requested));
 if(!compatible||!['arcane','divine','none'].includes(tradition))errors.push('Magic path does not match tradition');
 if(requested==='mage'&&bld<=0)errors.push('Mage requires divine blood');
 if(path==='priest'&&(!Object.hasOwn(faithIdeals,deity)||record.ordained!==true))errors.push('Priest requires recognised deity and ordination');
 if(path==='priest'&&species==='elf'&&options.approvedElvenPriest!==true)errors.push('Sidhelien priest requires explicit setting exception');
 const permitted=sp=>['mage','magician'].includes(path)||path==='priest'&&(sp.divineMajor?.includes(deity)||sp.divineMinor?.includes(deity)&&sp.complexity<=8);
 return {path,truePotential:bld>0,personalSpellIds:rules.rules.filter(sp=>sp.id.startsWith('spell.')&&permitted(sp)).map(sp=>sp.id),battlefieldRitualPotential:errors.length===0&&path==='mage',realmPotential:errors.length===0&&bld>0&&['mage','priest'].includes(path),realmAccessRequiresHoldings:true,errors};
}


function finalizeCreation(record,rules,config={}){
 const c=JSON.parse(JSON.stringify(record)),errors=[];
 const role=c.troupeRole||'main';c.troupeRole=role;c.annualDP=troupeRate(role);
 const approved=config.approvals||{};
 const blood=startingBloodline(rules,{bld:c.attributes?.BLD??0,derivation:c.derivation,powers:c.bloodPowers,species:c.species,approvedBloodPowers:approved.approvedBloodPowers});
 const personality=startingPersonality({...config.personality,troupeRole:role});
 const possessions=startingPossessions(rules,{...config.possessions,troupeRole:role,approvedArtefacts:approved.approvedArtefacts});
 errors.push(...blood.errors,...personality.errors,...possessions.errors);
 c.traits=personality.traits;c.passions=personality.passions;c.valorous=personality.valorous;
 c.equipment=possessions.equipment||[];c.possessions=possessions.items||[];c.cashSP=possessions.cashSP;
 const characterOptions={phase:'playerCreation',troupeRole:role,approvedBloodPowers:approved.approvedBloodPowers||[],approvedArtefacts:approved.approvedArtefacts||[],approvedBackgroundFortune:approved.approvedBackgroundFortune===true,approvedElvenPriest:approved.approvedElvenPriest===true,longevityHistory:blood.longevityHistory};
 const result=evaluate(c,rules,characterOptions);
 errors.push(...result.errors);
 const magic=magicEligibility(c,rules,characterOptions);
 return {record:c,result,magic,personality,possessions,characterOptions,errors:[...new Set(errors)],ready:errors.length===0,ledger:{startAge:c.age,troupeRole:role,startingAllowance:result.dp.budget,initialSpentDP:result.dp.total,earnedDP:0,initialVirtues:result.virtues,longevityHistory:blood.longevityHistory}};
}


function canonicalNPC(record,rules,config={}){
 const errors=[];
 const source=typeof config.source==='string'?config.source.trim():'';
 if(!source)errors.push('Record the Birthright source or reference character');
 if(config.approved!==true)errors.push('Canonical conversion requires GM approval');
 if(config.martial===true&&!(typeof config.comparator==='string'&&config.comparator.trim()))errors.push('Martial conversion requires a MESBG comparator');
 const characterOptions={...(config.approvals||{}),phase:'npc',canonical:true};
 const result=evaluate(record,rules,characterOptions);
 errors.push(...result.errors);
 const years=Number(record.age)-maturityAge(record.species||'human');
 return {record,result,source,comparator:config.comparator||null,assumptions:config.assumptions||[],characterOptions,impliedAnnualDP:years>0?(result.dp.total-100)/years:null,ready:errors.length===0,errors:[...new Set(errors)]};
}


function resolveSkill(record,rules,name,roll,modifier=0,options={}){
 if(!rules.skills.some(s=>s.name===name))throw Error('Unknown skill: '+name);
 const x=evaluate(record,rules,options);
 if(record.dead||injuryModifiers(record.injuries||[],'').blocked)throw Error('Inactive character cannot attempt skill check');
 const effective=Math.max(0,x.tacticalSkills?.[name]??x.skills[name]??0);
 const virtueBonus=x.checkBonus?.[name]||0;
 const blood=contextualBloodBonus(x,rules,record,name,options.bloodContext);
 const positiveBonus=Math.max(0,virtueBonus,blood.bonus),negativeBonus=Math.min(0,virtueBonus);
 const contextualBonus=positiveBonus+negativeBonus;
 const fatiguePenalty=record.fatigue?.skills?.includes(name)?-5:0;
 return {...resolveD20(effective,roll,modifier+contextualBonus+fatiguePenalty),skill:name,effective,positiveBonus,negativeBonus,fatiguePenalty,virtueBonus,bloodBonus:blood.bonus,contextualBonus,bloodSources:blood.sources,modifier,validationErrors:x.errors};
}


function domainTalentBonus(record,rules,skill,action,options={}){
 const x=evaluate(record,rules,options);
 const active=x.tacticalActive||x.active;
 const candidates=rules.talents.filter(t=>active.includes(t.name)&&t.domainSpecialisation?.skill===skill&&t.domainSpecialisation.actions.includes(action));
 const best=candidates.sort((a,b)=>b.domainSpecialisation.bonus-a.domainSpecialisation.bonus)[0];
 return {bonus:best?.domainSpecialisation.bonus||0,talent:best?.name||null,validationErrors:x.errors};
}
function resolveDomainSpecialisation(record,rules,skill,action,roll,modifier=0,options={}){
 const x=domainTalentBonus(record,rules,skill,action,options);
 const check=resolveSkill(record,rules,skill,roll,modifier,options);
 const specialisationBonus=Math.max(0,x.bonus-check.positiveBonus);
 return {...check,...resolveD20(check.effective,roll,modifier+check.contextualBonus+specialisationBonus+check.fatiguePenalty),specialisationBonus,domainTalent:x.talent};
}


function magicSpecialisationEligible(record,rules,gate,options={}){
 if(!gate)return true;
 const x=magicEligibility(record,rules,options);
 if(x.errors.length)return false;
 if(gate==='mage')return x.path==='mage';
 if(gate==='realm')return x.realmPotential;
 if(gate==='ritual')return x.battlefieldRitualPotential||(x.path==='priest'&&options.approvedDivineRitualAccess===true);
 if(gate==='caster')return ['mage','magician','priest'].includes(x.path);
 return false;
}


function bloodDerivationEligible(power,tier,derivation,approvals=[]){
 const allowed=power.derivationsByTier?.[tier]||power.derivations;
 if(Array.isArray(allowed))return allowed.includes(derivation);
 return approvals.includes(power.id+'|'+tier+'|'+derivation);
}


function resolvePersonalBloodPower(record,rules,request,options={}){
 const x=evaluate(record,rules,options);
 const b=rules.blood.find(z=>z.id===request.id),power=x.bloodPowers.find(p=>p.id===request.id),d=b?.personalEffect;
 if(x.errors.length||record.dead||!power||!d||request.mode!=='personal'||request.approved!==true) return {ok:false,errors:[...x.errors,'Eligible personal blood power and approved context required']};
 const day=request.clock?.day??request.day;
 if((d.check||['blood.character-reading','blood.poison-sense','blood.persuasion'].includes(b.id))&&(!Number.isInteger(request.roll)||request.roll<1||request.roll>20))return {ok:false,errors:['Valid d20 roll required']};
 let result=null;
 if(b.id==='blood.character-reading')result=resolveD20(18,request.roll);
 else if(b.id==='blood.poison-sense'){if(!Number.isFinite(request.distance)||request.distance<0||request.distance>3)return {ok:false,errors:['Poison outside sensory range']};result=resolveD20(request.distance<=1?18:5,request.roll);}
 else if(b.id==='blood.persuasion')result=resolveD20(request.resistanceRating,request.roll);
 else if(d.check){const bonus=b.id==='blood.alertness'||b.id==='blood.blood-history'?5:b.id==='blood.bloodmark'?2:request.activeScrutiny===true?4:0;result=resolveD20(Math.max(0,x.tacticalSkills?.[d.check]??x.skills[d.check]??0),request.roll,bonus+(request.modifier||0));}
 const activation=activateBloodPower(record,rules,{...request,clock:request.clock??{day},mode:'personal'},options);
 if(!activation.ok)return activation;
 return {...activation,id:b.id,tier:power.tier,result,effect:b.effect,usage:d.uses===null?null:{id:b.id,day},requiresGMAdjudication:true};
}


function bloodTacticalRules(rules,powers){
 return powers.flatMap(p=>(rules.blood.find(b=>b.id===p.id)?.tactical?.[p.tier]||[]).map(rule=>({...rule,power:p.id,tier:p.tier}))).filter((x,i,a)=>a.findIndex(y=>y.rule===x.rule&&y.scope===x.scope)===i);
}
function bloodRecoveryCare(record,rules,id,request,options={}){
 const x=evaluate(record,rules,options),p=x.bloodPowers.find(p=>p.id===id);
 if(x.errors.length||record.dead||!p||request.approved!==true||!['blood.healing','blood.regeneration'].includes(id))return {ok:false,errors:['Eligible approved healing power required',...x.errors]};
 const activation=activateBloodPower(record,rules,{...request,id,mode:'personal',clock:request.clock??{day:request.day}},options);
 if(!activation.ok)return activation;
 return {...activation,care:{magic:activation.payload.magic,approved:true},usage:id==='blood.regeneration'?null:{id,day:activation.state.clock.day}};
}


function bloodCommandModifier(record,rules,request,options={}){
 const x=evaluate(record,rules,options);
 if(x.errors.length||record.dead||request.approved!==true)return {bonus:0,errors:[...x.errors]};
 const p=id=>x.bloodPowers.find(b=>b.id==='blood.'+id);
 let bonus=0;
 if(p('battlewise')&&request.commanding===true&&['Battle','Strategy'].includes(request.skill))bonus=3;
 if(p('divine-aura')&&request.manifesting===true&&['Leadership','Intimidation'].includes(request.skill))bonus=Math.max(bonus,p('divine-aura').tier==='Great'?5:3);
 if(p('resistance')&&request.resisting===true&&rules.blood.find(b=>b.id==='blood.resistance').hazards[record.derivation]?.includes(request.hazard))bonus=Math.max(bonus,({Minor:2,Major:5,Great:10})[p('resistance').tier]);
 return {bonus,errors:[]};
}


/* Serializable per-character blood power ledger. Absolute campaign days start at 1.
   GM supplies authoritative time; round is a separate battle-local clock. */
function bloodClock(clock){
 if(!clock||!Number.isSafeInteger(clock.day)||clock.day<1)throw Error('Invalid campaign day');
 if(clock.minute!=null&&(!Number.isSafeInteger(clock.minute)||clock.minute<0||clock.minute>=1440))throw Error('Invalid campaign minute');
 const tactical=clock.battle!=null;
 if(tactical&&(typeof clock.battle!=='string'||!clock.battle.trim()||!Number.isSafeInteger(clock.round)||clock.round<1))throw Error('Invalid battle clock');
 if(!tactical&&clock.round!=null)throw Error('Round requires battle');
 return {day:clock.day,minute:clock.minute??null,battle:tactical?clock.battle:null,round:tactical?clock.round:null};
}
function advanceBloodState(state,clock){
 const now=bloodClock(clock);
 const s=state==null?{version:1,clock:null,uses:[],effects:[]}:JSON.parse(JSON.stringify(state));
 if(s.version!==1||!Array.isArray(s.uses)||!Array.isArray(s.effects))throw Error('Invalid blood state');
 if(s.clock&&(now.day<s.clock.day||(now.battle!==null&&now.battle===s.clock.battle&&now.round<s.clock.round)))throw Error('Blood clock cannot go backwards');
 if(s.clock&&now.day===s.clock.day&&s.clock.minute!=null&&(now.minute==null||now.minute<s.clock.minute))throw Error('Campaign minute cannot go backwards or be omitted');
 if(now.minute==null&&s.effects.some(e=>e.end.minute!=null))throw Error('Timed effect requires campaign minute');
 const expired=[],active=[];
 for(const effect of s.effects){
 const end=effect.end;
 const done=(end.minute!=null&&((now.day-1)*1440+now.minute)>=end.minute)||(end.day!=null&&now.day>=end.day)||(end.battle!=null&&(now.battle!==end.battle||(end.round!=null&&now.round>=end.round)));
 (done?expired:active).push(effect);
 }
 return {state:{...s,clock:now,effects:active},expired};
}
function bloodUsageAvailable(uses,id,clock,limit){
 const now=bloodClock(clock);
 if(!limit)return true;
 const {period,count}=limit;
 if(!Number.isSafeInteger(count)||count<1||!['day','week','battle'].includes(period))throw Error('Invalid blood use limit');
 if(period==='battle'&&!now.battle)return false;
 return uses.filter(u=>u.id===id&&(period==='day'?u.day===now.day:period==='week'?Math.floor((u.day-1)/7)===Math.floor((now.day-1)/7):u.battle===now.battle)).length<count;
}
function validateBloodTravel(derivation,request){
 if(!Number.isInteger(request.companions)||request.companions<0||request.companions>5)return 'Travel permits up to five companions';
 if(request.companions>0&&request.companionsWilling!==true)return 'Companions must be willing';
 if(request.destinationKnown!==true||typeof request.destination!=='string'||!request.destination.trim())return 'Known destination required';
 const conditions={Azrai:['night','shadowIntersection'],Basaia:['entryFireLarge','exitFireLarge'],Brenna:['connectedRoads'],Masela:['connectedWater'],Vorynn:['moonWindow']};
 if(!conditions[derivation]||conditions[derivation].some(k=>request[k]!==true))return 'Derivation travel conditions not met';
 if(derivation==='Basaia'&&request.companions>0&&request.companionsProtected!==true)return 'Companions require protection from fire';
 return null;
}
function decayTarget(request){
 const item=request.item;
 if(!item||typeof item.id!=='string'||!item.id.trim()||item.living!==false||item.magical!==false||item.destroyed===true)return 'Eligible ordinary inanimate item required';
 if(request.mode==='personal'&&(!Number.isFinite(request.volume)||request.volume<=0||request.volume>0.5))return 'Material exceeds decay limit';
 if(request.mode==='tactical'&&!['weapon','shield','armour'].includes(item.kind))return 'Invalid tactical equipment target';
 if(request.mode==='tactical'&&typeof request.resisted!=='boolean')return 'Resolve resistance first';
 return null;
}
function applyEquipmentDecay(items,id,resisted=false){
 if(!Array.isArray(items)||items.filter(i=>i.id===id).length!==1)throw Error('Unique equipment instance required');
 const item=items.find(i=>i.id===id);
 if(decayTarget({mode:'tactical',item,resisted}))throw Error('Invalid decay target');
 return items.map(i=>({...i,...(i.id===id&&!resisted?{destroyed:true}:{})}));
}
function activateBloodPower(record,rules,request,options={}){
 try{
 const {state,expired}=advanceBloodState(record.bloodState,request.clock);
 const x=evaluate(record,rules,options),p=x.bloodPowers.find(p=>p.id===request.id),b=rules.blood.find(b=>b.id===request.id);
 let spec=b?.activation?.[p?.tier]?.[request.mode];
 let usageId=request.id;
 if(spec?.actions){
 if(!Object.hasOwn(spec.actions,request.action||''))return {ok:false,errors:['Select a valid power action']};
 spec=spec.actions[request.action];
 usageId=request.id+':'+request.action;
 if(spec.byDerivation){
 const d=b.secondary?.[record.derivation];
 if(!d)return {ok:false,errors:['Invalid elemental derivation']};
 spec={...spec,limit:d.count==null?null:{period:'day',count:d.count},duration:d.duration,payload:d.payload};
 }
 }
 const payload={...(spec?.payload||{})};
 if(request.id==='blood.elemental-control'){
 payload.element=b.elements?.[record.derivation];
 if(!payload.element)return {ok:false,errors:['Invalid elemental derivation']};
 if(request.action==='summon'){
 if(state.effects.some(e=>e.kind==='summon'&&e.id===request.id))return {ok:false,errors:['Elemental already summoned']};
 if(typeof request.entityId!=='string'||!request.entityId.trim())return {ok:false,errors:['Unique summoned entity ID required']};
 payload.entityId=request.entityId;
 payload.firstRound=state.clock.round==null?null:state.clock.round+1;
 }
 }
 if(x.errors.length||record.dead||!p||!spec||request.approved!==true)return {ok:false,errors:[...x.errors,'Eligible power, mode and GM approval required']};
 if((request.mode==='tactical')!==Boolean(state.clock.battle))return {ok:false,errors:['Wrong activation context']};
 // Legacy use records can restrict activation but never replace the authoritative ledger.
 const historical=Array.isArray(options.uses)?options.uses:[];
 const uses=state.uses.concat(historical.filter(u=>!state.uses.some(v=>v.id===u.id&&v.day===u.day&&(!u.battle||v.battle===u.battle))));
 if([spec.limit,...(spec.additionalLimits||[])].some(limit=>!bloodUsageAvailable(uses,usageId,state.clock,limit)))return {ok:false,errors:['Blood power unavailable']};
 if(spec.phase&&request.phase!==spec.phase)return {ok:false,errors:['Wrong activation phase']};
 if(spec.requires?.some(k=>request[k]!==true))return {ok:false,errors:['Activation prerequisites not satisfied']};
 if(request.id==='blood.alter-appearance'&&(request.impersonation===true&&request.metSubject!==true))return {ok:false,errors:['Impersonation requires prior meeting']};
 if(request.id==='blood.travel'){const error=validateBloodTravel(record.derivation,request);if(error)return {ok:false,errors:[error]};}
 if(request.id==='blood.touch-of-decay'){
 const error=decayTarget(request);if(error)return {ok:false,errors:[error]};
 payload.itemId=request.item.id;payload.resisted=request.resisted===true;payload.destroyed=!payload.resisted;
 }
 if(spec.kind==='transformation'&&state.effects.some(e=>e.kind==='transformation'))return {ok:false,errors:['Already transformed']};
 if(request.mode==='tactical'&&state.effects.some(e=>e.id===request.id&&e.end.battle===state.clock.battle&&e.end.round!=null&&e.end.round>state.clock.round))return {ok:false,errors:['Power already active this round']};
 if(spec.limit||spec.additionalLimits?.length)state.uses.push({id:usageId,...state.clock});
 let effect=null;
 if(spec.duration){
 const d=spec.duration,end={};
 if(d.rounds!=null){if(!state.clock.battle)throw Error('Round duration requires battle');end.battle=state.clock.battle;end.round=state.clock.round+d.rounds;}
 if(d.battle)end.battle=state.clock.battle;
 if(d.days!=null)end.day=state.clock.day+d.days;
 if(d.minutes!=null){if(state.clock.minute==null)throw Error('Minute duration requires campaign minute');end.minute=(state.clock.day-1)*1440+state.clock.minute+d.minutes;}
 effect={id:request.id,kind:spec.kind||'temporary',end,payload:{...payload,...(request.id==='blood.animal-affinity'?{totem:b.totems[record.derivation]}:{})}};
 state.effects.push(effect);
 }
 return {ok:true,state,expired,effect,payload,requiresGMAdjudication:true};
 }catch(e){return {ok:false,errors:[e.message]};}
}
function endBloodEffect(state,id,clock){
 const next=advanceBloodState(state,clock);
 const ended=next.state.effects.filter(e=>e.id===id);
 return {state:{...next.state,effects:next.state.effects.filter(e=>e.id!==id)},expired:[...next.expired,...ended]};
}

/* Overlay a form without altering resource pools or the underlying model. 
   Animal statistics are GM-approved until the creature catalogue is balanced. */
function bloodFormProfile(model,effect,animalProfile){
 if(!effect||effect.kind!=='transformation')return {...model};
 const p=effect.payload||{};
 if(p.form==='shadow')return {...model,form:'shadow',attacksDisabled:true,castingDisabled:true,equipmentDisabled:true,objectivesDisabled:true,ordinaryWeaponImmune:true,surfaceTraversal:true,shadowConcealment:true,undeadIgnore:true,fly:false};
 if(p.form!=='animal')throw Error('Unknown transformation');
 if(!animalProfile||animalProfile.approved!==true||animalProfile.totem!==p.totem)throw Error('Approved matching animal profile required');
 const overlay={};
 for(const k of ['M','F','S','D','A','C','I','Sv'])if(Object.hasOwn(animalProfile,k))overlay[k]=animalProfile[k];
 return {...model,...overlay,form:'animal',totem:p.totem,equipmentDisabled:true,castingDisabled:true,animalRules:[...(animalProfile.rules||[])]};
}
function animalAffinityAction(tier,derivation,request){
 const totems={"Anduiras":"lion","Basaia":"eagle","Brenna":"cat","Masela":"dolphin","Reynir":"wolf","Vorynn":"owl","Azrai":"serpent"};
 if(!totems[derivation]||request.approved!==true||request.totem!==totems[derivation])return {ok:false};
 const rank={Minor:1,Major:2,Great:3}[tier]||0;
 const d=request.distance;
 if(!Number.isFinite(d)||d<0)return {ok:false};
 if(request.action==='empathy')return {ok:rank>=1&&d<=18&&request.mutualVisibility===true};
 if(request.action==='speak')return {ok:rank>=2&&d<=3};
 if(['locate','see','call','communicate'].includes(request.action))return {ok:rank>=3&&d<=1600&&request.concentratedRound===true};
 return {ok:false};
}

function summonedBloodCreature(effect,profile,clock){
 if(effect?.kind!=='summon'||!effect.payload?.entityId)throw Error('Active summon required');
 const now=bloodClock(clock),end=effect.end,p=effect.payload;
 if((end.battle!=null&&(end.battle!==now.battle||now.round>=end.round))||(end.minute!=null&&(now.minute==null||(now.day-1)*1440+now.minute>=end.minute)))throw Error('Summon expired');
 if(!profile||profile.approved!==true||profile.element!==p.element)throw Error('Approved matching elemental profile required');
 if(now.battle&&Object.entries({F:5,S:5,D:6,A:2,W:2}).some(([k,max])=>profile[k]!=null&&(!Number.isFinite(profile[k])||profile[k]<1||profile[k]>max)))throw Error('Elemental exceeds provisional tactical profile ceiling');
 return {...profile,id:p.entityId,temporary:true,heroicActionsDisabled:true,summoningDisabled:true,Might:0,Will:0,Fate:0,canAct:p.firstRound==null||now.round>=p.firstRound};
}
function expiredSummonIds(expired){return expired.filter(e=>e.kind==='summon'&&e.payload?.entityId).map(e=>e.payload.entityId);}


const bloodTierCost=Object.freeze({Minor:5,Major:10,Great:20});
function upgradeBloodPower(record,rules,request,options={}){
 const fail=message=>({ok:false,errors:[message]});
 if(record.dead||request.approved!==true||!['developedPlayer','renewedPlayer'].includes(options.phase))return fail('Approved living developed character required');
 const current=evaluate(record,rules,options);
 if(current.errors.length)return {ok:false,errors:current.errors};
 const old=(record.bloodPowers||[]).find(p=>p.id===request.id);
 const price=bloodTierCost[request.tier],previous=old?bloodTierCost[old.tier]:0;
 if(!price||price<=previous)return fail('Select a higher available tier');
 if(current.dp.remaining<price-previous)return fail('Insufficient unspent DP');
 if(record.renewal)return fail('Renewed foundation is locked; blood upgrades require a separate renewal policy');
 if(request.id==='blood.long-life'&&!Array.isArray(options.longevityHistory))return fail('Long Life upgrades require approved biological age history');
 const next={...record,bloodPowers:[...(record.bloodPowers||[]).filter(p=>p.id!==request.id),{id:request.id,tier:request.tier}]};
 const result=evaluate(next,rules,options);
 if(result.errors.length)return {ok:false,errors:result.errors};
 return {ok:true,record:next,spentDP:price-previous,remainingDP:result.dp.remaining};
}
const personalDifficulty=Object.freeze({trivial:10,easy:5,standard:0,hard:-5,extreme:-10});
function personalModifier(difficulty='standard',circumstances=[]){
 if(!Object.hasOwn(personalDifficulty,difficulty)||!Array.isArray(circumstances))throw Error('Invalid difficulty');
 const groups=new Map();
 for(const c of circumstances){
 if(typeof c.group!=='string'||!c.group.trim()||!Number.isInteger(c.value)||Math.abs(c.value)>10)throw Error('Invalid circumstance');
 const g=groups.get(c.group)||{positive:0,negative:0};
 g.positive=Math.max(g.positive,c.value);g.negative=Math.min(g.negative,c.value);groups.set(c.group,g);
 }
 const situational=Math.max(-10,Math.min(10,[...groups.values()].reduce((n,g)=>n+g.positive+g.negative,0)));
 return {difficulty:personalDifficulty[difficulty],situational,total:personalDifficulty[difficulty]+situational};
}
function opposedD20(a,b){
 const left=resolveD20(a.rating,a.roll,a.modifier??0),right=resolveD20(b.rating,b.roll,b.modifier??0);
 const rank={critical:2,success:1,failure:0,fumble:0};
 const l=rank[left.outcome],r=rank[right.outcome];
 let winner=null;
 if(l!==r)winner=l>r?'left':'right';
 else if(l===1&&left.adjustedRoll!==right.adjustedRoll)winner=left.adjustedRoll>right.adjustedRoll?'left':'right';
 return {left,right,winner,outcome:winner?'win':l===0?'bothFailed':'tie'};
}


/* Assistance is an alternative to acting independently. The GM establishes
   eligible participants and tasks before any dice are rolled. */
function personalAssistance(helpers=[]){
 if(!Array.isArray(helpers)||helpers.length>3)throw Error('Maximum three eligible assistants');
 const seen=new Set(),results=[];
 for(const h of helpers){
 if(typeof h.id!=='string'||!h.id.trim()||seen.has(h.id)||h.approved!==true)throw Error('Distinct approved assistant required');
 seen.add(h.id);
 const check=resolveD20(h.rating,h.roll,h.modifier??0);
 results.push({id:h.id,...check,contribution:({critical:2,success:1,failure:0,fumble:-2})[check.outcome]});
 }
 return {results,bonus:Math.max(-5,Math.min(5,results.reduce((s,r)=>s+r.contribution,0)))};
}
function personalGroupCheck(participants,mode='majority'){
 if(!Array.isArray(participants)||!participants.length||!['majority','all','any'].includes(mode))throw Error('Invalid group check');
 const seen=new Set(),results=participants.map(p=>{
 if(typeof p.id!=='string'||!p.id.trim()||seen.has(p.id))throw Error('Distinct participant required');
 seen.add(p.id);return {id:p.id,...resolveD20(p.rating,p.roll,p.modifier??0)};
 });
 const successes=results.filter(r=>['critical','success'].includes(r.outcome)).length;
 const required=mode==='all'?results.length:mode==='any'?1:Math.ceil(results.length/2);
 return {results,successes,required,ok:successes>=required,fumbles:results.filter(r=>r.outcome==='fumble').map(r=>r.id)};
}
function contextualBloodBonus(x,rules,record,skill,context={}){
 if(context.approved!==true||record.dead||x.errors.length)return {bonus:0,sources:[]};
 const has=id=>x.bloodPowers.find(p=>p.id==='blood.'+id);
 const sources=[];
 const add=(id,value)=>sources.push({id:'blood.'+id,value});
 if(has('alertness')&&skill==='Awareness'&&context.surprise===true)add('alertness',5);
 if(has('iron-will')&&skill==='Discipline'&&['coercion','fear','mental-influence'].includes(context.resistance))add('iron-will',5);
 if(has('iron-will')&&skill==='Endurance'&&context.fatigue===true)add('iron-will',2);
 if(has('fear')&&skill==='Discipline'&&context.resistance==='fear')add('fear',2);
 if(has('protection-from-evil')&&skill==='Discipline'&&context.resistance==='domination'&&context.malevolentSupernatural===true)add('protection-from-evil',5);
 if(has('battlewise')&&context.commanding===true&&['Battle','Strategy'].includes(skill))add('battlewise',3);
 if(has('divine-aura')&&context.manifesting===true&&['Leadership','Intimidation'].includes(skill))add('divine-aura',has('divine-aura').tier==='Great'?5:3);
 if(has('resistance')&&context.resisting===true&&rules.blood.find(b=>b.id==='blood.resistance')?.hazards?.[record.derivation]?.includes(context.hazard))add('resistance',({Minor:2,Major:5,Great:10})[has('resistance').tier]);
 const attr={Anduiras:'STR',Azrai:'INT',Basaia:'INT',Brenna:'DEX',Reynir:'CON',Vorynn:'INT'}[record.derivation];
 if(has('heightened-ability')&&attr&&context.attribute===attr&&rules.skills.find(s=>s.name===skill)?.attributes.includes(attr))add('heightened-ability',1);
 return {bonus:Math.max(0,...sources.map(s=>s.value)),sources};
}


function startPersonalTask({goal,attempts}){
 if(!Number.isSafeInteger(goal)||goal<2||goal>12||!Number.isSafeInteger(attempts)||attempts<1||attempts>24)throw Error('Invalid task limits');
 return {goal,attempts,used:0,progress:0,status:'active'};
}
function advancePersonalTask(state,check){
 if(state.status!=='active')throw Error('Task already ended');
 if(!Number.isSafeInteger(state.goal)||state.goal<2||state.goal>12||!Number.isSafeInteger(state.attempts)||state.attempts<1||state.attempts>24||!Number.isSafeInteger(state.used)||state.used<0||state.used>=state.attempts||!Number.isSafeInteger(state.progress)||state.progress<0||state.progress>=state.goal)throw Error('Invalid task state');
 const result=resolveD20(check.rating,check.roll,check.modifier??0);
 const delta=({critical:2,success:1,failure:0,fumble:-1})[result.outcome];
 const progress=Math.max(0,Math.min(state.goal,state.progress+delta)),used=state.used+1;
 return {state:{...state,progress,used,status:progress>=state.goal?'completed':used>=state.attempts?'failed':'active'},result,complication:result.outcome==='fumble'};
}
function startPersonalContest({goal=3,rounds=5}={}){
 if(!Number.isSafeInteger(goal)||goal<2||goal>6||!Number.isSafeInteger(rounds)||rounds<1||rounds>12)throw Error('Invalid contest limits');
 return {goal,rounds,used:0,left:0,right:0,status:'active',winner:null};
}
function advancePersonalContest(state,a,b){
 if(state.status!=='active')throw Error('Contest already ended');
 if(!Number.isSafeInteger(state.goal)||state.goal<2||state.goal>6||!Number.isSafeInteger(state.rounds)||state.rounds<1||state.rounds>12||!Number.isSafeInteger(state.used)||state.used<0||state.used>=state.rounds||[state.left,state.right].some(n=>!Number.isSafeInteger(n)||n<0||n>=state.goal))throw Error('Invalid contest state');
 const result=opposedD20(a,b),used=state.used+1;
 const left=state.left+Number(result.winner==='left'),right=state.right+Number(result.winner==='right');
 const ended=left>=state.goal||right>=state.goal||used>=state.rounds;
 const winner=ended?(left===right?null:left>right?'left':'right'):null;
 return {state:{...state,left,right,used,status:ended?(winner?'completed':'draw'):'active',winner},result,complications:['left','right'].filter(k=>result[k].outcome==='fumble')};
}


const socialApproaches=Object.freeze({
 Courtesy:['Courtesy','Folk Ken'],Diplomacy:['Diplomacy','Intrigue','Discipline'],Orate:['Discipline','Orate'],Intrigue:['Intrigue','Folk Ken'],Deception:['Folk Ken','Awareness'],Intimidation:['Discipline'],Leadership:['Discipline','Leadership'],Romance:['Folk Ken','Discipline'],Commerce:['Commerce','Folk Ken'],'Folk Ken':['Deception','Intrigue']
});
function socialEncounter(actor,target,rules,request,options={}){
 const fail=message=>({ok:false,errors:[message]});
 if(!request||request.approved!==true||actor.dead||target.dead)return fail('Approved living participants required');
 if(typeof request.stakes!=='string'||!request.stakes.trim())return fail('Declare stakes before rolling');
 if(!Object.hasOwn(socialApproaches,request.skill))return fail('Unknown social approach');
 if(!['open','reluctant','refused'].includes(request.disposition))return fail('Declare willingness');
 if(request.disposition==='refused'||request.feasible===false)return {ok:true,outcome:'unavailable',agreement:false,relationshipDelta:0};
 if(request.feasible!==true)return fail('Establish feasible stakes');
 if(request.disposition==='reluctant'&&!request.opposed)return fail('Reluctant target requires opposition');
 if(request.opposed&&!socialApproaches[request.skill].includes(request.defenceSkill))return fail('Invalid opposing skill');
 try{
 const mods=personalModifier(request.difficulty??'standard',request.circumstances??[]);
 const left=resolveSkill(actor,rules,request.skill,request.roll,mods.total,options.actor||{});
 if(left.validationErrors.length)return {ok:false,errors:left.validationErrors};
 let right=null,winner=null;
 if(request.opposed){
 const dm=personalModifier(request.defenceDifficulty??'standard',request.defenceCircumstances??[]);
 right=resolveSkill(target,rules,request.defenceSkill,request.defenceRoll,dm.total,options.target||{});
 if(right.validationErrors.length)return {ok:false,errors:right.validationErrors};
 const contest=opposedD20({rating:left.target,roll:left.roll},{rating:right.target,roll:right.roll});
 winner=contest.winner;
 }else if(['success','critical'].includes(left.outcome))winner='left';
 const success=winner==='left';
 const outcome=success?(left.outcome==='critical'?'strongSuccess':'success'):left.outcome==='fumble'?'fumble':winner==='right'?'resisted':request.opposed?'unresolved':'failure';
 const agreement=success&&!['Folk Ken','Intrigue','Deception','Courtesy'].includes(request.skill);
 return {ok:true,outcome,agreement,left,right,winner,relationshipDelta:0,requiresGMAdjudication:true,complications:[...(left.outcome==='fumble'?['actor']:[]),...(right?.outcome==='fumble'?['target']:[])]};
 }catch(error){return fail(error.message);}
}
function updateSocialTie(tie,event){
 if(!tie||typeof tie.subject!=='string'||!tie.subject.trim()||!Number.isInteger(tie.attitude)||tie.attitude< -2||tie.attitude>2||!Array.isArray(tie.events))throw Error('Invalid social tie');
 if(!event||event.approved!==true||typeof event.id!=='string'||!event.id.trim()||typeof event.reason!=='string'||!event.reason.trim()||![-1,0,1].includes(event.delta))throw Error('Approved consequential event required');
 if(tie.events.some(e=>e.id===event.id))throw Error('Social event already recorded');
 return {...tie,attitude:Math.max(-2,Math.min(2,tie.attitude+event.delta)),events:[...tie.events,{id:event.id,reason:event.reason,delta:event.delta}]};
}


const explorationHazards=Object.freeze({
 fatigue:{skill:'Endurance',kind:'fatigue',affected:['Athletics','Endurance','Awareness']},
 hunger:{skill:'Endurance',kind:'hunger',affected:['Athletics','Endurance','Awareness']},
 exposure:{skill:'Endurance',kind:'exposure',affected:['Athletics','Endurance','Awareness']},
 cold:{skill:'Endurance',kind:'cold',affected:['Athletics','Endurance','Awareness']},
 drowning:{skill:'Swimming',kind:'drowning',affected:['Swimming','Athletics','Endurance']},
 falling:{skill:'Athletics',kind:'falling',affected:['Athletics','Riding','Stealth']},
 trap:{skill:'Awareness',kind:'trap',affected:['Athletics','Awareness']},
 fire:{skill:'Endurance',kind:'fire',affected:['Athletics','Endurance']},
 surprise:{skill:'Awareness',kind:'surprise',affected:[]}
});
function explorationCheck(record,rules,request,options={}){
 const fail=message=>({ok:false,errors:[message]});
 if(!request||request.approved!==true||record.dead||injuryModifiers(record.injuries||[],'').blocked)return fail('Approved living active character required');
 const allowed=['Navigation','Survival','Hunting','Awareness','Stealth','Athletics','Swimming','Boating','Seamanship','Riding','Natural Lore','Endurance','Engineering','Legerdemain'];
 if(!allowed.includes(request.skill))return fail('Invalid exploration skill');
 try{
 const mod=personalModifier(request.difficulty??'standard',request.circumstances??[]);
 const result=resolveSkill(record,rules,request.skill,request.roll,mod.total,options);
 if(result.validationErrors.length)return {ok:false,errors:result.validationErrors};
 return {ok:true,result,success:['success','critical'].includes(result.outcome),complication:result.outcome==='fumble'};
 }catch(error){return fail(error.message);}
}
function resolveEnvironmentalHazard(record,rules,request,options={}){
 const fail=message=>({ok:false,errors:[message]});
 if(!request||request.approved!==true||!Object.hasOwn(explorationHazards,request.hazard))return fail('Approved known hazard required');
 const h=explorationHazards[request.hazard];
 if(!['minor','serious','lethal'].includes(request.severity))return fail('Declare hazard severity');
 if(typeof request.eventId!=='string'||!request.eventId.trim())return fail('Unique hazard event required');
 if(record.hazardEvents?.includes(request.eventId))return fail('Hazard event already resolved');
 if(record.dead||injuryModifiers(record.injuries||[],'').blocked)return fail('Inactive character');
 const context={approved:true,resisting:true,hazard:h.kind,fatigue:h.kind==='fatigue',surprise:h.kind==='surprise'};
 const check=explorationCheck(record,rules,{...request,skill:h.skill},{...options,bloodContext:context});
 if(!check.ok)return check;
 const outcome=check.result.outcome;
 let level=null;
 // Stakes are declared before rolling. Fatigue and detection never cause wounds by themselves.
 if(!['fatigue','surprise','trap'].includes(h.kind)&&!check.success){
 level=request.severity==='minor'?(outcome==='fumble'?'moderate':null):request.severity==='serious'?(outcome==='fumble'?'serious':'moderate'):(outcome==='fumble'?'mortal':'serious');
 }
 const injury=level?{...mortalWound(request.eventId,h.affected,request.description||h.kind,request.injuryType??(['poison','disease','hunger','exposure'].includes(h.kind)?'systemic':null)),level}:null;
 if(injury&&(record.injuries||[]).some(i=>i.id===injury.id))return fail('Duplicate injury identifier');
 const fatigue=h.kind==='fatigue'&&!check.success?{penalty:-5,skills:h.affected,expires:'adequate rest'}:record.fatigue??null;
 const next={...record,fatigue,hazardEvents:[...(record.hazardEvents||[]),request.eventId],injuries:[...(record.injuries||[]),...(injury?[injury]:[])]};
 if(injury&&level!=='mortal')next.currentWounds=Math.min(record.currentWounds??evaluate(record,rules,options).profile.W,evaluate(next,rules,options).profile.W);
 return {...check,record:next,injury,requiresImmediateCheck:level==='mortal',fatigue,detected:['surprise','trap'].includes(h.kind)?check.success:null};
}


/* One ordinary Will expenditure ledger across personal and tactical modes.
   Temporary inspiration and renewable Will are not ordinary pool points. */
function clearPersonalFatigue(record,request){
 if(request?.approved!==true||request.adequateRest!==true||request.inEncounter!==false||record.dead||injuryModifiers(record.injuries||[],'').blocked)throw Error('Approved adequate rest outside encounter required');
 return {...record,fatigue:null};
}
function personalWillState(record,capacity,day){
 if(!Number.isSafeInteger(capacity)||capacity<0||!Number.isSafeInteger(day)||day<1)throw Error('Invalid Will capacity or day');
 const s=record.willState??{version:1,spent:0,day,lastRestDay:0};
 if(s.version!==1||!Number.isSafeInteger(s.spent)||s.spent<0||!Number.isSafeInteger(s.day)||s.day<1||day<s.day||!Number.isSafeInteger(s.lastRestDay)||s.lastRestDay<0||s.lastRestDay>s.day)throw Error('Invalid Will ledger');
 return {...s,day,capacity,remaining:Math.max(0,capacity-s.spent)};
}
function spendPersonalWill(record,capacity,day,amount){
 const s=personalWillState(record,capacity,day);
 if(!Number.isSafeInteger(amount)||amount<0||amount>s.remaining)throw Error('Insufficient Will');
 return {...record,willState:{version:1,day,spent:s.spent+amount,lastRestDay:s.lastRestDay}};
}
function recoverPersonalWill(record,capacity,request){
 if(request.approved!==true||request.fullRest!==true||request.inEncounter!==false||record.dead||injuryModifiers(record.injuries||[],'').blocked)throw Error('Approved rest outside encounter required');
 const s=personalWillState(record,capacity,request.day);
 if(request.day<=s.lastRestDay||request.day<= (record.willState?.day??0))throw Error('Rest requires a new campaign day');
 return {...record,willState:{version:1,day:request.day,spent:0,lastRestDay:request.day}};
}
function castPersonalMagic(record,rules,request,options={}){
 const fail=message=>({ok:false,errors:[message]});
 try{
 if(!request||request.approved!==true||request.mode!=='personal'||request.inCombat!==false||request.combatCarryover!==false||record.dead||injuryModifiers(record.injuries||[],'').blocked)return fail('Approved noncombat personal casting required');
 const x=evaluate(record,rules,options),access=magicEligibility(record,rules,options);
 if(x.errors.length||access.errors.length||access.path==='none')return fail('Eligible caster required');
 let technique,form,complexity,spell=null;
 if(request.kind==='formulaic'){
 spell=rules.rules.find(s=>s.id===request.spellId&&s.id.startsWith('spell.'));
 if(!spell||!(x.tacticalSpells??x.spells).some(s=>s.id===spell.id))return fail('Eligible known or granted spell required');
 ({technique,form,complexity}=spell);
 if(spell.tactical!=='None'&&request.noncombatEffectApproved!==true)return fail('Combat-mapped spell requires approved noncombat application');
 }else if(request.kind==='spontaneous'){
 ({technique,form,complexity}=request);
 if(![2,4,8,12,16].includes(complexity)||request.effectApproved!==true||request.directDamage!==false||request.healing!==false||request.combatBuff!==false)return fail('Approved bounded spontaneous effect required');
 if(access.path==='priest'&&request.portfolioApproved!==true)return fail('Divine portfolio permission required');
 if(access.path==='priest'&&request.replicatesProhibitedSpell!==false)return fail('Prohibited spell replication must be excluded');
 }else return fail('Unknown casting method');
 if(!rules.rules.some(a=>a.id.startsWith('art.')&&a.category==='Technique'&&a.name===technique)||!rules.rules.some(a=>a.id.startsWith('art.')&&a.category==='Form'&&a.name===form))return fail('Invalid Technique or Form');
 const effectiveArts=x.tacticalArts??x.arts;
 const margin=(effectiveArts[technique]||0)+(effectiveArts[form]||0)-complexity;
 if(!effectiveArts[technique]||!effectiveArts[form]||margin<0)return fail('Insufficient learned Arts');
 if(request.willLocked===true)return fail('Will locked');
 const cost=request.kind==='formulaic'||complexity<=8?1:2;
 const mod=personalModifier(request.difficulty??'standard',request.circumstances??[]);
 const target=Math.max(0,Math.min(20,(request.kind==='formulaic'?15:10)+margin+mod.total));
 const check=resolveD20(target,request.roll);
 let resistance=null,applied=['success','critical'].includes(check.outcome);
 if(typeof request.resistanceRequired!=='boolean')return fail('Declare resistance requirement before casting');
 if(request.resistanceRequired){
 const r=request.resistance;
 if(!r||r.approved!==true||!r.record||!Number.isInteger(r.roll)||!rules.skills.some(s=>s.name===r.skill))return fail('Approved target record and resistance skill required');
 const defence=resolveSkill(r.record,rules,r.skill,r.roll,r.modifier??0,options.resistance||{});
 if(defence.validationErrors.length)return {ok:false,errors:defence.validationErrors};
 resistance=opposedD20({rating:target,roll:request.roll},{rating:defence.target,roll:r.roll});
 applied=resistance.winner==='left';
 }
 const next=spendPersonalWill(record,x.profile.Will,request.day,cost);
 return {ok:true,record:next,check,resistance,applied,cost,margin,spellId:spell?.id??null,complication:check.outcome==='fumble',requiresGMAdjudication:true};
 }catch(error){return fail(error.message);}
}



const heroicTalentMap=Object.freeze({'Forced March':'March','Precision Fighter':'Strike','Powerful Fighter':'Strength','Defensive Fighter':'Defence','Coordinated Volley':'Accuracy','Heroic Resolve':'Resolve','Heroic Channelling':'Channelling','Heroic Challenge':'Challenge'});
function tacticalHeroicAccess(active,profile,magicEligible=true){
 if(!Array.isArray(active)||!profile)throw Error('Active talents and profile required');
 const hero=(profile.Might??0)>0||active.includes('Mighty Hero');
 return {hero,heroicActions:hero?Object.entries(heroicTalentMap).filter(([talent,action])=>active.includes(talent)&&(action!=='Channelling'||magicEligible)).map(([,action])=>action):[],renewableMight:active.includes('Mighty Hero')?1:0};
}
function tacticalInspiration(enc,model,request){
 try{
 if(enc.status!=='active'||request.approved!==true||!model.id||!['passion','trait'].includes(request.kind)||!['critical','success','failure','fumble'].includes(request.result)||!request.objectiveId||request.day!==enc.day)throw Error('Invalid contextual inspiration');
 const ledger=enc.inspirationLedger??[];
 if(ledger.some(x=>x.modelId===model.id&&x.day===enc.day&&(x.eventId===request.eventId||!request.mandatory&&!x.mandatory)))throw Error('Inspiration already attempted');
 if(request.mandatory===true&&(!request.eventId||request.faithDilemmaApproved!==true||model.ordained!==true))throw Error('Approved faith dilemma required');
 const result=inspiration(request.kind,request.result,model.ordained===true,0,0);
 const entry={modelId:model.id,day:enc.day,eventId:request.eventId??null,mandatory:request.mandatory===true,objectiveId:request.objectiveId,delta:result.delta,mightLocked:result.mightLocked,willLocked:result.willLocked,priest:model.ordained===true};
 return {ok:true,encounter:{...enc,inspirationLedger:[...ledger,entry]}};
 }catch(error){return {ok:false,error:error.message};}
}
function tacticalInspirationState(enc,model,resource){
 const entries=(enc.inspirationLedger??[]).filter(x=>x.modelId===model.id&&(resource==='Might'||resource==='Will'&&x.priest));
 const locked=resource==='Might'?model.mightLocked||entries.some(x=>x.mightLocked):model.willLocked||entries.some(x=>x.willLocked);
 const penalty=Math.min(0,...entries.map(x=>x.delta));
 const award=Math.max(0,...entries.filter(x=>x.objectiveId===model.activeObjectiveId).map(x=>x.delta));
 return {locked:!!locked,penalty,award};
}

function tacticalProfileAudit(record,rules,options={}){
 const x=evaluate(record,rules,options),profile=x.profile,active=x.tacticalActive||x.active;
 const issues=[...x.errors];
 if(!x.combatEligible||record.dead)issues.push('Character cannot enter combat');
 if(x.equipment.legacy)issues.push('Select actual equipment before tactical deployment');
 const gear=(record.equipment||[]).map(id=>rules.rules.find(r=>r.id===id)).filter(Boolean);
 if(gear.some(g=>g.slot==='mount'))issues.push('Mount resolution pending; profile is on foot');
 const special=[];
 for(const [name,rule] of [['Shieldwall Training','Shieldwall'],['Sworn Guard','Bodyguard'],['Expert Horseman','Expert Rider'],['Rapid Shot','Expert Shot'],['Precision Shot','Sharpshooter'],['Resistant to Magic','Resistant to Magic'],['Crushing Strikes','Mighty Blow'],['Lord of the West','Lord of the West'],['Heavy Weapon Master','Burly'],['Opportunistic Fighter','Backstabbers'],['Bonded Steed','Horse Lord'],['Inspiring Commander','Inspiring Commander'],['Foresight','Foresight']]){
 if(active.includes(name))special.push({name:rule,source:name,conditional:true});
 }
 const mastery=[['Legendary Tactician','4+'],['Master Tactician','5+'],['Battlefield Awareness','6+']].find(([name])=>active.includes(name));
 const bloodBattlewise=(x.bloodPowers||[]).some(p=>p.id==='blood.battlewise');
 if(mastery||bloodBattlewise)special.push({name:'Master of Battle',rating:mastery?.[1]||'6+',source:mastery?.[0]||'Battlewise',conditional:true});
 const heroic=tacticalHeroicAccess(active,profile,(x.tacticalSpells??x.spells??[]).length>0);
 return {...heroic,meleeWeapon:gear.find(g=>g.slot==='melee')?.id??null,rangedWeapon:gear.find(g=>g.slot==='ranged')?.id??null,shield:gear.some(g=>g.slot==='shield'),castingMastery:active.includes('Legendary Caster')?2:active.includes('Master Caster')?1:0,renewableWill:x.specialRules.renewableWill??0,masterOfBattle:mastery?Number(mastery[1][0]):bloodBattlewise?6:null,profile,permanentProfile:x.permanentProfile||profile,dp:x.dp,issues,readyForFootProfile:issues.length===0,specialRules:special,blood:x.specialRules.blood,spells:x.tacticalSpells||x.spells,heroicResources:{Might:profile.Might,Will:profile.Will,Fate:profile.Fate},unverifiedCombatExecution:true};
}


const tacticalPhases=Object.freeze(['priority','move','shoot','fight','end']);
function startTacticalEncounter({id,day,sides}){
 if(typeof id!=='string'||!id.trim()||!Number.isSafeInteger(day)||day<1||!Array.isArray(sides)||sides.length!==2||sides.some(s=>typeof s!=='string'||!s.trim())||new Set(sides).size!==2)throw Error('Unique encounter and two distinct sides required');
 return {id,day,sides:[...sides],round:1,phase:'priority',status:'active',priority:null,previousChooser:null,chooser:null,activeSide:null,completedSides:[],priorityRolls:null};
}
function requireTacticalPhase(state,phase){
 if(!state||state.status!=='active'||state.phase!==phase)throw Error('Wrong encounter phase');
}
function tacticalPriorityRoll(state,rolls){
 requireTacticalPhase(state,'priority');
 if(state.chooser!==null)throw Error('Priority choice already established');
 if(!Array.isArray(rolls)||rolls.length!==2||rolls.some(r=>!Number.isInteger(r)||r<1||r>6))throw Error('Two D6 rolls required');
 const [a,b]=rolls;
 const chooser=a>b?state.sides[0]:b>a?state.sides[1]:state.round===1?null:state.sides.find(s=>s!==state.previousChooser);
 return {...state,chooser,priorityRolls:[...rolls]};
}
function chooseTacticalPriority(state,chooser,side){
 requireTacticalPhase(state,'priority');
 if(!state.chooser||state.chooser!==chooser||state.priority!==null||!state.sides.includes(side))throw Error('Invalid Priority choice');
 return {...state,priority:side};
}
function advanceTacticalPhase(state,request={}){
 if(state.status!=='active'||request.approved!==true)throw Error('Approved active encounter required');
 if(tacticalPendingDamage(state)||(state.pendingMagic??[]).some(w=>!w.resolved||!w.resisted&&!w.effectApplied))throw Error('Resolve pending wounds and magic first');
 if(state.phase==='priority'){
 if(!state.priority||request.endPriorityResolved!==true)throw Error('Resolve Priority and its effects first');
 return {...state,phase:'move',activeSide:state.priority,completedSides:[]};
 }
 if(['move','shoot'].includes(state.phase)){
 if(state.completedSides.length!==2||request.phaseEffectsResolved!==true)throw Error('Both sides and phase effects must finish');
 return {...state,phase:state.phase==='move'?'shoot':'fight',activeSide:state.phase==='move'?state.priority:null,completedSides:[]};
 }
 if(state.phase==='fight'){
 if(state.pendingHeroicCombat||state.heroicCombatMoves||tacticalHeroicQueue(state).length||request.engagementsResolved!==true||request.phaseEffectsResolved!==true)throw Error('Resolve engagements and effects first');
 return {...state,phase:'end',activeSide:null};
 }
 if(state.phase==='end'){
 if(request.endEffectsResolved!==true||request.objectivesChecked!==true)throw Error('Resolve end effects and objectives first');
 if(request.terminate===true)return expireTacticalSummons({...state,status:'finished',result:request.result??null});
 return expireTacticalSummons({...state,round:state.round+1,phase:'priority',previousChooser:state.chooser,chooser:null,priority:null,priorityRolls:null,activeSide:null,completedSides:[]});
 }
 throw Error('Unknown phase');
}
function finishTacticalSide(state,side,approved=false){
 if(state.status!=='active'||!['move','shoot'].includes(state.phase)||approved!==true||state.activeSide!==side||state.completedSides.includes(side)||tacticalHeroicQueue(state).length||state.heroicGroup)throw Error('Invalid side completion');
 const completedSides=[...state.completedSides,side];
 return {...state,completedSides,activeSide:state.sides.find(s=>!completedSides.includes(s))??null};
}
function tacticalEncounterClock(state,minute){
 return bloodClock({day:state.day,minute,battle:state.status==='active'?state.id:null,round:state.status==='active'?state.round:null});
}


/* Measured tabletop paths; geometry, visibility and special exceptions are GM-confirmed.
   This is not a collision detector or virtual tabletop. */
function tacticalMovementCost(segments){
 if(!Array.isArray(segments))throw Error('Measured path required');
 return segments.reduce((sum,s)=>{
 if(!Number.isFinite(s.distance)||s.distance<0||!['open','difficult','climb','jump','leap'].includes(s.terrain))throw Error('Invalid path segment');
 return sum+s.distance*(['difficult','climb'].includes(s.terrain)?2:1);
 },0);
}
function tacticalTraversal({kind,roll,remaining,distance,atHeight=0,modelHeight,obstacleHeight,gapWidth,mounted=false}){
 if(!['jump','climb','leap'].includes(kind)||!Number.isInteger(roll)||roll<1||roll>6||!Number.isFinite(remaining)||remaining<0||!Number.isFinite(distance)||distance<0||!Number.isFinite(atHeight)||atHeight<0)throw Error('Invalid traversal');
 if(!Number.isFinite(modelHeight)||modelHeight<=0)throw Error('Model height required');
 if(kind==='jump'&&(!Number.isFinite(obstacleHeight)||obstacleHeight<=modelHeight/2||obstacleHeight>modelHeight))throw Error('Jump obstacle outside height limits');
 if(kind==='leap'&&(!Number.isFinite(gapWidth)||gapWidth<=0||gapWidth>2*modelHeight||distance<gapWidth))throw Error('Invalid leap gap');
 if(kind==='climb'&&(mounted||!Number.isFinite(obstacleHeight)||obstacleHeight<=modelHeight||atHeight>obstacleHeight||distance!==obstacleHeight-atHeight))throw Error('Invalid climb');
 if(kind!=='climb'&&distance>remaining+1e-9)throw Error('Insufficient movement to cross');
 if(roll===1)return {crossed:false,cost:0,stop:true,prone:kind!=='jump',fall:kind==='leap'||kind==='climb'&&atHeight>0,chargeException:false};
 const travel=kind==='climb'?Math.min(distance,remaining/2):distance,cost=travel*(kind==='climb'?2:1),crossed=travel>=distance-1e-9;
 return {crossed,cost,travel,stop:roll!==6||!crossed,prone:false,fall:false,chargeException:crossed&&roll>=2&&roll<=5};
}
function validateTacticalMove(enc,model,request){
 const fail=error=>({ok:false,error});
 try{
 requireTacticalPhase(enc,'move');
 model=tacticalRoundModel(enc,model);
 tacticalPhasePermission(enc,model,'Move');
 if(request.approved!==true||!model.id||model.engaged||model.removed||model.activationLost)return fail('Model cannot activate');
 if(model.lastMoveRound===enc.round&&model.lastMoveEncounter===enc.id)return fail('Model already activated');
 if(!Number.isFinite(model.M)||model.M<0||request.geometryApproved!==true||request.pathClear!==true)return fail('Approved measured clear path required');
 if(!['move','charge','hold'].includes(request.intent))return fail('Invalid intent');
 const targets=request.targets??[],entered=request.enteredZones??[],start=request.startZones??[];
 if(!Array.isArray(targets)||!Array.isArray(entered)||!Array.isArray(start)||new Set(targets.map(t=>t.id)).size!==targets.length)return fail('Invalid zone or target data');
 const charge=request.intent==='charge';
 if(charge&&model.attacksDisabled)return fail('This form cannot charge');
 const wrath=tacticalWrath(enc,model);
 if(wrath&&request.wrongdoerReachable===true&&(!charge||!targets.some(t=>t.id===wrath.targetId)))return fail('Divine Wrath requires legal charge against wrongdoer');
 if(charge&&tacticalMoraleSpellState(enc,model).fear)return fail('Magical fear prevents charging');
 const marching=tacticalMarchActive(enc,model);
 if(marching&&charge)return fail('Marching models cannot charge');
 const control=tacticalControlState(enc,model);
 if(control.bound&&request.intent!=='hold'||control.vines&&charge)return fail('Magical restraint prevents movement or charge');
 const allowance=control.bound?0:(model.M+(marching?(model.mounted?5:3):0))*(control.vines?0.5:1);
 if(charge&&(!targets.length||targets.some(t=>!t.id||t.side===model.side||!enc.sides.includes(t.side)||t.visibleAtStart!==true||t.baseContact!==true||(t.terror===true||tacticalTerror(enc,t))&&t.couragePassed!==true&&!tacticalFearless(model,request))))return fail('Charge requires visible legal targets and any Courage tests');
 if(!charge&&targets.length)return fail('Ordinary movement cannot contact enemies');
 if(start.some(z=>!targets.some(t=>t.id===z.id)&&z.noCloser!==true)&&request.intent!=='hold')return fail('Cannot approach an uncharged starting zone');
 const newZones=entered.filter(z=>!start.some(s=>s.id===z.id));
 if(!charge&&newZones.length)return fail('Ordinary move enters enemy control zone');
 if(charge&&newZones.length&&!newZones.filter(z=>z.first===true).some(z=>targets.some(t=>t.id===z.id)))return fail('Charge must respect first reachable control zone; special exceptions require GM handling');
 if(tacticalPendingDamage(enc))return fail('Resolve pending wounds first');
 if(model.chargeThrowEncounter===enc.id&&model.chargeThrowRound===enc.round){
 if(request.throwTargetAlive!==true&&request.throwTargetAlive!==false)return fail('Confirm throwing target survival');
 if(request.throwTargetAlive&&(!charge||!targets.some(t=>t.id===model.chargeThrowTarget)))return fail('Continue charge against surviving target');
 }
 const segments=request.segments??[];
 if(model.mounted&&(request.lieDown||segments.some(s=>s.terrain==='climb')))return fail('Mounted models cannot climb or lie down');
 const difficultTerrain=segments.some(s=>s.terrain==='difficult');
 const cost=tacticalMovementCost(segments)+(model.mounted?segments.filter(s=>s.terrain==='difficult').reduce((sum,s)=>sum+2*s.distance,0):0)+(request.standUp===true||request.lieDown===true?model.M/2:0);
 if(request.standUp===true&&request.lieDown===true||request.standUp===true&&!model.prone||request.lieDown===true&&model.prone)return fail('Invalid posture change');
 if(model.prone&&!request.standUp&&cost>0||charge&&(model.prone&&!request.standUp||request.lieDown))return fail('Prone model must stand to move or charge');
 if(cost>allowance+1e-9||request.intent==='hold'&&cost>0)return fail('Movement allowance exceeded');
 if(charge&&cost<=0)return fail('Charge requires movement');
 if(request.exitsBoard===true&&(!request.exitAllowed||charge))return fail('Board exit unavailable');
 return {ok:true,cost,remaining:Math.max(0,allowance-cost),model:{...model,lastMoveRound:enc.round,lastMoveEncounter:enc.id,moved:cost>0,movementSpent:cost,difficultTerrain,barrierCharge:charge&&request.barrierCharge===true,traversalAttempted:(request.segments??[]).some(s=>['climb','jump','leap'].includes(s.terrain)),prone:request.standUp?false:request.lieDown?true:!!model.prone,engaged:charge,engagedTargets:targets.map(t=>t.id),removed:request.exitsBoard===true},engage:targets.map(t=>t.id)};
 }catch(error){return fail(error.message);}
}


const missileProfiles=Object.freeze({'gear.bow':{range:24,S:2,move:'half'},'gear.crossbow':{range:24,S:4,move:'none'},'gear.javelin':{range:8,S:3,move:'full'}});
function woundTarget(S,D){
 if(!Number.isInteger(S)||S<1||S>10||!Number.isInteger(D)||D<1||D>10)throw Error('Strength and Defence must be 1–10');
 const diff=D-S;
 if(diff<=-2)return [3];
 if(diff<=0)return [4];
 if(diff<=2)return [5];
 if(diff<=4)return [6];
 if(diff<=7)return [6,diff-1];
 return [];
}
function tacticalWound(S,D,rolls){
 const targets=woundTarget(S,D);
 if(!Array.isArray(rolls)||rolls.some(r=>!Number.isInteger(r)||r<1||r>6))throw Error('Invalid wound dice');
 if(!targets.length)return {targets,wounded:false};
 if(!rolls.length)throw Error('Wound die required');
 if(rolls[0]<targets[0])return {targets,wounded:false};
 if(targets.length===2&&rolls.length<2)throw Error('Second wound die required');
 return {targets,wounded:targets.every((n,i)=>rolls[i]>=n)};
}
function resolveTacticalShot(enc,shooter,target,request){
 const fail=error=>({ok:false,error});
 try{
 const charge=request.chargeThrow===true;
 requireTacticalPhase(enc,charge?'move':'shoot');
 shooter=tacticalRoundModel(enc,shooter);
 target=tacticalWoundModel(enc,target);
 if(tacticalPendingDamage(enc))return fail('Resolve pending wounds first');
 if(charge&&(shooter.rangedWeapon!=='gear.javelin'||request.chargeApproved!==true||request.distance!==1||shooter.lastMoveEncounter===enc.id&&shooter.lastMoveRound===enc.round||!request.chargePath))return fail('Approved throwing weapon charge required');
 tacticalPhasePermission(enc,shooter,charge?'Move':'Shoot');
 if(tacticalMarchActive(enc,shooter)&&charge)return fail('Marching models cannot charge');
 if(tacticalControlState(enc,shooter).bound)return fail('Magically restrained shooter');
 if(request.approved!==true||shooter.engaged||shooter.prone||shooter.removed||shooter.activationLost||shooter.traversalAttempted||shooter.cannotShoot||shooter.equipmentDisabled||shooter.attacksDisabled)return fail('Shooter ineligible');
 if(!shooter.id||!target.id||target.removed||target.side===shooter.side||!enc.sides.includes(target.side)||request.visible!==true)return fail('Invalid visible enemy target');
 const weapon=missileProfiles[shooter.rangedWeapon];
 if(!weapon||!Number.isFinite(request.distance)||request.distance<0||request.distance>weapon.range)return fail('Weapon or range invalid');
 if(!Number.isFinite(shooter.M)||shooter.M<=0)return fail('Invalid Move');
 const moved=shooter.lastMoveEncounter===enc.id&&shooter.lastMoveRound===enc.round?shooter.movementSpent??0:0;
 if(!Number.isFinite(moved)||moved<0||moved>shooter.M||weapon.move==='none'&&moved>0||weapon.move==='half'&&moved>shooter.M/2)return fail('Movement prohibits shooting');
 const used=shooter.lastShotEncounter===enc.id&&shooter.lastShotRound===enc.round?shooter.shotsUsed:0;
 const expert=tacticalHasRule(shooter,'Expert Shot');
 if(!Number.isInteger(used)||used<0||used>=(expert?2:1)||shooter.chargeThrowRound===enc.round&&shooter.chargeThrowEncounter===enc.id)return fail('Shooting allowance exhausted');
 const base=Number(String(shooter.Sv).replace('+',''));
 if(!Number.isInteger(base)||base<2||base>6)return fail('Invalid Shoot value');
 const obs=request.obstructions??[];
 if(!Array.isArray(obs)||obs.some(o=>!['terrain','model'].includes(o.kind)||o.kind==='model'&&(!o.id||!enc.sides.includes(o.side))))return fail('Invalid obstructions');
 const risky=shooter.mayRiskFriendlyFire===true;
 if(!risky&&(target.engaged||obs.some(o=>o.kind==='model'&&o.side===shooter.side)))return fail('Friendly fire prohibited');
 if(target.engaged&&(!request.combatInterception||request.combatInterception.side!==shooter.side||!request.combatInterception.id))return fail('Combat interception details required');
 const die=n=>{if(!Number.isInteger(n)||n<1||n>6)throw Error('Invalid D6');return n;};
 const modifier=request.hitPenalty??0;
 if(!Number.isInteger(modifier)||modifier<0)return fail('Invalid hit penalty');
 const threshold=Math.min(6,base+Number(!charge&&moved>0)+modifier+(tacticalSupportState(enc,target).light?1:0));
 let next=enc;
 const boosted=tacticalBoostDie(next,shooter,request.hitRoll,request.hitMight??0);
 next=boosted.encounter;
 const hit=boosted.roll>=threshold;
 let victim=hit?target:null,blocked=false;
 const accuracy=!charge&&tacticalSpecialistBenefit(enc,shooter,'Accuracy');
 const obstructionRoll=o=>{
 const first=die(o.roll);
 if(o.reroll!==undefined){
 if(!accuracy||first>=4)throw Error('Illegal obstruction reroll');
 return die(o.reroll);
 }
 return first;
 };
 if(hit){
 for(const o of obs){if(obstructionRoll(o)<4){victim=o.kind==='model'?o:null;blocked=true;break;}}
 if(victim===target&&target.engaged&&obstructionRoll(request.combatInterception)<4)victim=request.combatInterception;
 }
 // Cavalry allocation and exceptional rerolls are deferred; never silently resolve them as infantry.
 let cavalryPart=null;
 const sharp=tacticalHasRule(shooter,'Sharpshooter');
 if(request.targetPart==='mount'&&(!sharp||!target.mounted))return fail('Only Sharpshooter may target a mount');
 if(victim?.mounted){
 if(!victim.mount?.id||!Number.isInteger(victim.mount.D))return fail('Mounted target profile required');
 const selected=victim===target?(request.targetPart??'rider'):'rider';
 if(!['rider','mount'].includes(selected))return fail('Invalid target part');
 cavalryPart=sharp&&victim===target?selected:die(request.cavalryRoll)>=4?selected:selected==='rider'?'mount':'rider';
 if(cavalryPart==='mount')victim=victim.mount;
 }
 let wound=null;
 if(victim){
 const dice=[...(request.woundRolls??[])],amounts=request.woundMight??[],targets=woundTarget(weapon.S,tacticalDefence(victim,request.shieldwallNeighbours?.[victim.id]??[]));
 if(!Array.isArray(amounts)||amounts.length>dice.length)throw Error('Invalid wound Might');
 for(const [i,amount] of amounts.entries()){
 if(i>=targets.length||i===1&&dice[0]<targets[0])throw Error('Unused wound die');
 const boosted=tacticalBoostDie(next,shooter,dice[i],amount);
 next=boosted.encounter;dice[i]=boosted.roll;
 }
 wound=tacticalWound(weapon.S,tacticalDefence(victim,request.shieldwallNeighbours?.[victim.id]??[]),dice);
 if(victim.ordinaryWeaponImmune&&shooter.magicalRangedWeapon!==true)wound={...wound,wounded:false,ordinaryWeaponImmune:true};
 }else if((request.woundMight??[]).length)throw Error('No wound roll available');
 const pendingWound=wound?.wounded?{modelId:victim.id,count:1}:null;
 if(pendingWound){
 const id=JSON.stringify([enc.round,charge?'throw':'shot',shooter.id,used]);
 next={...next,pendingHeroicWounds:[...(next.pendingHeroicWounds??[]),{id,modelId:victim.id,resolved:false}]};
 }
 const updated={...shooter,lastShotEncounter:enc.id,lastShotRound:enc.round,shotsUsed:used+1,...(charge?{chargeThrowEncounter:enc.id,chargeThrowRound:enc.round,chargeThrowTarget:target.id}: {})};
 return {ok:true,encounter:next,shooter:updated,hit,threshold,blocked,cavalryPart,victimId:victim?.id??null,wound,pendingWound,chargeContinuation:charge?{targetId:target.id,requiredIfAlive:true,resolveWoundsFirst:true}:null};
 }catch(error){return fail(error.message);}
}



/* Encounter-scoped heroic expenditure. Persist the returned encounter atomically. */
function tacticalHeroicRemaining(enc,model,resource){
 if(!['Might','Fate'].includes(resource)||!model.id||!Number.isSafeInteger(model[resource]??0)||(model[resource]??0)<0)throw Error('Invalid heroic resource');
 const spent=(enc.heroicSpent?.[model.id]?.[resource]??0)+(model.carriedHeroicSpent?.[resource]??0);
 if(!Number.isSafeInteger(spent)||spent<0)throw Error('Invalid heroic expenditure ledger');
 if(resource==='Might'){
 const ctx=tacticalInspirationState(enc,model,resource);
 if(ctx.locked)return 0;
 const extra=tacticalMightExtras(enc,model,ctx);
 return Math.max(0,(model[resource]??0)+ctx.penalty-spent)+extra.contextual+extra.renewable;
 }
 return Math.max(0,(model[resource]??0)-spent);
}
function tacticalMightExtras(enc,model,ctx=tacticalInspirationState(enc,model,'Might')){
 if(ctx.locked)return {contextual:0,renewable:0};
 const prior=enc.heroicSpent?.[model.id]??{};
 // A single encounter-wide award pool prevents switching objectives to refill it.
 const contextual=Math.max(0,ctx.award-(prior.contextualMight??0));
 const renewable=model.renewableMight===1&&prior.renewableRound!==enc.round?1:0;
 return {contextual,renewable};
}
function spendTacticalMight(enc,model,amount){
 if(!Number.isSafeInteger(amount)||amount<0||amount>tacticalHeroicRemaining(enc,model,'Might'))throw Error('Insufficient Might');
 if(!amount)return enc;
 const extra=tacticalMightExtras(enc,model),spent=enc.heroicSpent??{},prior=spent[model.id]??{};
 const renewable=Math.min(amount,extra.renewable),contextual=Math.min(amount-renewable,extra.contextual),permanent=amount-renewable-contextual;
 return {...enc,heroicSpent:{...spent,[model.id]:{...prior,Might:(prior.Might??0)+permanent,contextualMight:(prior.contextualMight??0)+contextual,...(renewable?{renewableRound:enc.round}:{})}}};
}
function tacticalBoostDie(enc,model,roll,amount=0){
 if(!Number.isInteger(roll)||roll<1||roll>6||!Number.isSafeInteger(amount)||amount<0||roll+amount>6)throw Error('Invalid Might expenditure');
 return {encounter:spendTacticalMight(enc,model,amount),roll:roll+amount};
}
function resolveTacticalFate(enc,model,request){
 try{
 model=tacticalWoundModel(enc,model);
 if(enc.status!=='active'||!['shoot','fight','move'].includes(enc.phase)||request.approved!==true||!model.id||model.removed)throw Error('Invalid Fate window');
 const pending=enc.pendingHeroicWounds??[],wound=pending.find(w=>w.id===request.woundId&&w.modelId===model.id);
 if(!wound||wound.resolved)throw Error('No unresolved wound');
 let next=enc,saved=false;
 const rolls=request.rolls??[];
 if(!Array.isArray(rolls))throw Error('Invalid Fate dice');
 for(const entry of rolls){
 if(saved||tacticalHeroicRemaining(next,model,'Fate')<1)throw Error('Fate unavailable');
 const boosted=tacticalBoostDie(next,model,entry.roll,entry.might??0);
 next=boosted.encounter;
 const spent=next.heroicSpent??{},prior=spent[model.id]??{};
 next={...next,heroicSpent:{...spent,[model.id]:{...prior,Fate:(prior.Fate??0)+1}}};
 saved=boosted.roll>=4;
 }
 next=settleTacticalWound({...next,pendingHeroicWounds:pending.map(w=>w.id===wound.id?{...w,resolved:true,saved}:w)},wound.id);
 return {ok:true,saved,wound:saved?null:{modelId:model.id,count:1},model:tacticalWoundModel(next,model),encounter:next};
 }catch(error){return {ok:false,error:error.message};}
}

/* Ordinary horse cavalry; exotic mount traits remain scenario-specific. */
/* Form overlays are encounter-owned; callers retain the underlying deployment profile. */
function tacticalFormModel(enc,model){
 const entry=enc.tacticalForms?.[model.id];
 if(!entry)return model;
 const base={...model,...entry.original};
 return entry.active?{...base,...entry.overlay}:base;
}
function activateTacticalForm(enc,record,model,rules,request,options={}){
 try{
 requireTacticalPhase(enc,'move');
 model=tacticalRoundModel(enc,model);
 tacticalPhasePermission(enc,model,'Move');
 if(request.approved!==true||!['blood.shadow-form','blood.animal-affinity'].includes(request.id)||model.removed||model.mounted||model.engaged||model.activationLost||model.form||model.lastMoveEncounter===enc.id&&model.lastMoveRound===enc.round||(enc.magicAttempts??[]).some(x=>x.round===enc.round&&x.casterId===model.id))throw Error('Eligible unengaged foot model before movement required');
 const result=activateBloodPower(record,rules,{id:request.id,mode:'tactical',clock:tacticalEncounterClock(enc,request.minute),phase:'beforeMovement',approved:true,unengaged:true},options);
 if(!result.ok)return result;
 const transformed=bloodFormProfile(model,result.effect,request.animalProfile);
 if(transformed.form==='animal'&&(!Number.isFinite(transformed.M)||transformed.M<=0||!['F','S','D','A'].every(k=>Number.isInteger(transformed[k])&&transformed[k]>=1&&transformed[k]<=10)))throw Error('Valid animal combat profile required');
 const overlay={...Object.fromEntries(Object.entries(transformed).filter(([k,v])=>v!==model[k])),shield:false,meleeWeapon:null,rangedWeapon:null,specialRules:transformed.form==='animal'?(request.animalProfile.rules??[]):[],heroicActions:[],heroicActionsDisabled:true,summoningDisabled:true};
 const original=Object.fromEntries(Object.keys(overlay).map(k=>[k,model[k]??null]));
 const entry={id:request.id,active:true,end:result.effect.end,original,overlay};
 const next={...enc,tacticalForms:{...(enc.tacticalForms??{}),[model.id]:entry}};
 return {ok:true,record:{...record,bloodState:result.state},model:tacticalFormModel(next,model),encounter:next};
 }catch(error){return {ok:false,error:error.message};}
}
function syncTacticalForms(enc,request={}){
 if(request.approved!==true)throw Error('Approved campaign clock required');
 const minute=request.minute;
 if(!Number.isInteger(minute)||minute<0||minute>=1440)throw Error('Campaign minute required');
 const now=(enc.day-1)*1440+minute;
 const forms=Object.fromEntries(Object.entries(enc.tacticalForms??{}).map(([id,f])=>[id,{...f,active:f.active&&enc.status==='active'&&now<f.end.minute}]));
 return {...enc,tacticalForms:forms};
}
function revertTacticalForm(enc,record,model,request){
 try{
 requireTacticalPhase(enc,'move');
 model=tacticalRoundModel(enc,model);
 tacticalPhasePermission(enc,model,'Move');
 const f=enc.tacticalForms?.[model.id];
 if(request.approved!==true||!f?.active||model.removed||model.engaged)throw Error('Eligible active form required');
 const ended=endBloodEffect(record.bloodState,f.id,tacticalEncounterClock(enc,request.minute));
 const next={...enc,tacticalForms:{...enc.tacticalForms,[model.id]:{...f,active:false}}};
 return {ok:true,record:{...record,bloodState:ended.state},model:tacticalFormModel(next,model),encounter:next};
 }catch(error){return {ok:false,error:error.message};}
}
function tacticalRoundModel(enc,model){
 if(!model||!model.id||!enc?.id)throw Error('Encounter and model required');
 model=tacticalWoundModel(enc,model);
 if(model.thrownEncounter===enc.id&&model.thrownRound<enc.round){
 const {thrownRound,thrownEncounter,activationLost,cannotShoot,cannotStrike,cannotCast,...rest}=model;
 return rest;
 }
 return model;
}
function detachTacticalMount(enc,mount){
 const row=enc.woundRoster?.[mount.id];
 if(!row||row.removed)return enc;
 return {...enc,woundRoster:{...enc.woundRoster,[mount.id]:{...row,ownerId:null,removed:mount.A===0,counts:false}}};
}
function tacticalDismount(enc,rider,request){
 try{
 requireTacticalPhase(enc,'move');
 rider=tacticalRoundModel(enc,rider);
 if(request.approved!==true||request.geometryApproved!==true||!rider.mounted||rider.side!==enc.activeSide||rider.engaged||rider.removed||rider.activationLost||rider.lastMoveEncounter===enc.id&&rider.lastMoveRound===enc.round)throw Error('Cannot dismount now');
 if(tacticalPendingDamage(enc))throw Error('Resolve pending wounds first');
 const {mount,footMove,...rest}=rider;
 if(!Number.isFinite(footMove)||footMove<=0)throw Error('Missing foot movement');
 return {ok:true,model:{...rest,mounted:false,M:footMove,lastMoveEncounter:enc.id,lastMoveRound:enc.round,moved:true,movementSpent:footMove},separatedMount:mount.A===0?null:{...mount,requiresCourage:true},encounter:detachTacticalMount(enc,mount)};
 }catch(error){return {ok:false,error:error.message};}
}
function tacticalMount(rider,mount){
 if(rider.mounted||!rider.id||!mount.id||rider.id===mount.id||!Number.isFinite(mount.M)||mount.M<=0||!['F','S','D','A','W'].every(k=>Number.isInteger(mount[k])&&mount[k]>=(k==='A'?0:1)&&mount[k]<=10)||!Number.isFinite(rider.M))throw Error('Invalid mounted profile');
 return {...rider,mounted:true,mount:{...mount,side:rider.side},footMove:rider.M,M:mount.M};
}
function tacticalThrownRider(enc,rider,request){
 try{
 if(enc.status!=='active'||!rider.mounted||request.approved!==true||!['mountSlain','knockedProne','failedTraversal'].includes(request.cause))throw Error('Approved thrown rider required');
 rider=tacticalWoundModel(enc,rider);
 if(rider.removed||enc.woundRoster&&request.cause==='mountSlain'&&!(enc.pendingMountFalls??[]).some(x=>x.riderId===rider.id&&x.mountId===rider.mount?.id))throw Error('No pending mount casualty');
 const key=JSON.stringify([enc.round,rider.id]);
 if((enc.thrownRiders??[]).includes(key))throw Error('Already thrown');
 const forced=request.cause!=='mountSlain';
 if(forced&&request.might)throw Error('Forced result cannot be modified');
 let fallRoll=forced?1:request.roll;
 if(request.reroll!==undefined){
 if(forced||!tacticalHasRule(rider,'Expert Rider')||!Number.isInteger(fallRoll)||fallRoll<1||fallRoll>=6||!Number.isInteger(request.reroll)||request.reroll<1||request.reroll>6)throw Error('Invalid Expert Rider reroll');
 fallRoll=request.reroll;
 }
 const boosted=tacticalBoostDie(enc,rider,fallRoll,request.might??0);
 const roll=boosted.roll, wound=roll===1?tacticalWound(3,rider.D,request.woundRolls??[]):null;
 const {mount,footMove,...rest}=rider;
 const model={...rest,mounted:false,M:footMove,prone:roll===1,activationLost:roll<6,cannotShoot:roll<6,cannotStrike:roll<6,cannotCast:roll<6,thrownRound:enc.round,thrownEncounter:enc.id};
 const pending=wound?.wounded?[{id:JSON.stringify([enc.round,'fall',rider.id]),modelId:rider.id,resolved:false}]:[];
 return {ok:true,model,roll,wound,separatedMount:request.cause==='mountSlain'||mount.A===0?null:{...mount,requiresCourage:true},encounter:{...detachTacticalMount(boosted.encounter,mount),pendingMountFalls:(enc.pendingMountFalls??[]).filter(x=>x.riderId!==rider.id),thrownRiders:[...(enc.thrownRiders??[]),key],pendingHeroicWounds:[...(enc.pendingHeroicWounds??[]),...pending]}};
 }catch(error){return {ok:false,error:error.message};}
}
/* Core infantry fights; contact, support eligibility and retreat geometry are GM confirmed. */
function resolveTacticalFight(enc,models,request){
 const fail=error=>({ok:false,error});
 try{
 requireTacticalPhase(enc,'fight');
 if(Array.isArray(models))models=models.map(m=>tacticalRoundModel(enc,m));
 if(request.approved!==true||request.geometryApproved!==true||!Array.isArray(models)||!models.length||!request.id)throw Error('Approved fight and geometry required');
 if(enc.pendingHeroicCombat||enc.heroicCombatMoves||tacticalPendingDamage(enc))throw Error('Resolve previous combat first');
 const queue=tacticalHeroicQueue(enc),nextHero=(enc.heroicDeclarations??[]).find(d=>d.id===queue[0]);
 if(nextHero&&!models.some(m=>m.id===nextHero.modelId&&m.side===nextHero.side&&!m.supports))throw Error('Resolve next Heroic Combat first');
 const combatDeclarations=nextHero?(enc.heroicDeclarations??[]).filter(d=>queue.includes(d.id)&&models.some(m=>m.id===d.modelId&&!m.supports)):[]; 
 const ledger=enc.fightLedgerRound===enc.round?(enc.fightLedger??[]):[];
 if(ledger.some(x=>x.id===request.id))throw Error('Fight already resolved');
 const die=n=>Number.isInteger(n)&&n>=1&&n<=6;
 const ids=new Set(models.map(m=>m.id));
 if(ids.size!==models.length||models.some(m=>!m.id||!enc.sides.includes(m.side)||m.removed||m.mounted&&(!m.mount?.id||!Number.isInteger(m.mount.D))||ledger.some(x=>x.models.includes(m.id))||!Number.isInteger(m.F)||m.F<1||m.F>10||!Number.isInteger(m.A)||m.A<1||m.A>10))throw Error('Invalid or previously resolved infantry');
 const groups=enc.sides.map(side=>models.filter(m=>m.side===side));
 const front=groups.map(g=>g.filter(m=>!m.supports));
 if(front.some(g=>!g.length))throw Error('Both sides need combatants');
 const chargeBonus=m=>m.mounted&&m.lastMoveEncounter===enc.id&&m.lastMoveRound===enc.round&&m.engagedTargets?.length>0&&m.engagedTargets.every(id=>front[1-enc.sides.indexOf(m.side)].some(t=>t.id===id&&!t.mounted&&!t.chariot&&!t.warBeast))&&front[1-enc.sides.indexOf(m.side)].every(t=>!t.mounted&&!t.chariot&&!t.warBeast)&&!m.difficultTerrain&&!m.transfixed&&!m.barrierCharge;
 const attacks=m=>tacticalControlState(enc,m).weak?1:m.supports?1:(request.weaponModes?.[m.id]==='shielding'?2:1)*((tacticalWrath(enc,m)?Math.min(3,Math.max(m.A,m.mounted?m.mount.A:0)+1):Math.max(m.A,m.mounted?m.mount.A:0))+Number(!!chargeBonus(m)));
 const mods=new Map(models.map(m=>[m.id,tacticalFightModifiers(enc,m,request.heroicRolls?.[m.id]??{})]));
 const fightValue=m=>mods.get(m.id).F;
 const strength=m=>mods.get(m.id).S;
 const supported=new Set();
 for(const m of models.filter(m=>m.supports)){
 if(m.equipmentDisabled||m.attacksDisabled||m.supportApproved!==true||m.engaged||!models.some(t=>t.id===m.supports&&t.side===m.side&&!t.supports)||supported.has(m.supports))throw Error('Invalid spear support');
 supported.add(m.supports);
 }
 let heroicEncounter=enc;
 const rolls=Object.fromEntries(Object.entries(request.duelRolls??{}).map(([id,dice])=>[id,Array.isArray(dice)?[...dice]:dice]));
 for(const m of models){
 const dice=rolls[m.id];
 if(!Array.isArray(dice)||dice.length!==attacks(m)||!dice.every(die))throw Error('Invalid Duel dice');
 }
 const duelRerolls=request.duelRerolls??[];
 if(!Array.isArray(duelRerolls)||new Set(duelRerolls.map(r=>r.modelId)).size!==duelRerolls.length)throw Error('Invalid Duel rerolls');
 for(const r of duelRerolls){
 const m=models.find(x=>x.id===r.modelId);
 if(!m||!tacticalHasRule(m,'Lord of the West')||!Number.isInteger(r.index)||r.index<0||r.index>=rolls[m.id].length||!die(r.roll))throw Error('Invalid Lord of the West Duel reroll');
 rolls[m.id][r.index]=r.roll;
 }
 const bannerRerolls=request.bannerRerolls??[];
 if(!Array.isArray(bannerRerolls)||new Set(bannerRerolls.map(r=>r.side)).size!==bannerRerolls.length)throw Error('One banner reroll per side and engagement');
 for(const r of bannerRerolls){
 const m=models.find(x=>x.id===r.modelId),c=r.commander;
 if(!m||m.side!==r.side||!c||c.side!==m.side||tacticalWoundModel(enc,c).removed||c.prone||!tacticalHasRule(c,'Inspiring Commander')||r.geometryApproved!==true||!Number.isFinite(r.distance)||r.distance<0||r.distance>3||!Number.isInteger(r.index)||r.index<0||r.index>=rolls[m.id].length||!die(r.roll)||duelRerolls.some(x=>x.modelId===m.id&&x.index===r.index))throw Error('Invalid commander reroll');
 rolls[m.id][r.index]=r.roll;
 }
 const boosts=request.duelMight??[];
 if(!Array.isArray(boosts))throw Error('Invalid Duel Might');
 for(const b of boosts){
 const m=models.find(x=>x.id===b.modelId);
 if(!m||!Number.isInteger(b.index)||!Number.isInteger(b.amount)||b.amount<1||!rolls[m.id]||b.index<0||b.index>=rolls[m.id].length)throw Error('Invalid Duel Might target');
 const boosted=tacticalBoostDie(heroicEncounter,m,rolls[m.id][b.index],b.amount);
 heroicEncounter=boosted.encounter;rolls[m.id][b.index]=boosted.roll;
 }
 const weaponModes=request.weaponModes??{};
 for(const [id,mode] of Object.entries(weaponModes)){
 const m=models.find(x=>x.id===id);
 if(!m||!['ordinary','twoHanded','shielding'].includes(mode)||m.equipmentDisabled&&mode!=='ordinary'||mode==='twoHanded'&&m.meleeWeapon!=='gear.greatsword'||mode==='shielding'&&(!m.shield||m.supports))throw Error('Invalid weapon stance');
 if(mode==='shielding'&&groups[enc.sides.indexOf(m.side)].some(x=>x.supports===m.id))throw Error('Shielding model cannot receive spear support');
 }
 const scores=groups.map(g=>({roll:Math.max(...g.flatMap(m=>rolls[m.id].map(r=>Math.max(1,r-Number(weaponModes[m.id]==='twoHanded'&&!tacticalHasRule(m,'Burly')))))),fight:Math.max(...g.map(fightValue))}));
 let winner=scores[0].roll>scores[1].roll?0:scores[0].roll<scores[1].roll?1:scores[0].fight>scores[1].fight?0:scores[0].fight<scores[1].fight?1:null;
 if(winner===null){if(!die(request.tieRoll))throw Error('Tie roll required');winner=request.tieRoll<=3?0:1;}
 const losers=front[1-winner], attackers=groups[winner], retreat=request.retreat??{};
 for(const m of losers)if(!['backedAway','trapped'].includes(retreat[m.id]))throw Error('Confirm each losing model retreat');
 const knockedProne=losers.filter(t=>!t.monster&&t.S<6&&attackers.some(m=>chargeBonus(m)&&m.engagedTargets.includes(t.id))).map(t=>t.id);
 const strikes=request.strikes??[];
 if(!Array.isArray(strikes))throw Error('Invalid Strikes');
 const wounds=new Map(), results=[],woundRerolled=new Set(),decays=[];
 const decayRequests=request.decayRequests??[];
 if(!Array.isArray(decayRequests)||new Set(decayRequests.map(d=>d.attackerId)).size!==decayRequests.length||decayRequests.some(d=>!attackers.some(m=>m.id===d.attackerId)))throw Error('Invalid Touch of Decay declarations');
 for(const m of attackers){
 const assigned=strikes.filter(x=>x.attackerId===m.id);
 if(m.prone||m.cannotStrike||m.attacksDisabled||tacticalControlState(enc,m).bound||weaponModes[m.id]==='shielding'){if(assigned.length)throw Error('Prone winner cannot strike');continue;}
 const decay=decayRequests.find(d=>d.attackerId===m.id);
 if(decay){
 const target=losers.find(t=>t.id===decay.targetId);
 if(assigned.length||m.supports||!target||decay.contactApproved!==true||!(m.blood??[]).some(b=>b.power==='blood.touch-of-decay'&&b.tier==='Great')||!Array.isArray(target.equipmentInstances))throw Error('Touch of Decay replaces all Strikes against an engaged opponent');
 const item=target.equipmentInstances.find(i=>i.id===decay.itemId);
 const error=decayTarget({mode:'tactical',item,resisted:false});if(error)throw Error(error);
 if(decays.some(d=>d.targetId===target.id&&d.item.id===item.id))throw Error('Equipment already targeted by decay in this Duel');
 if((enc.pendingDecay??[]).some(d=>d.attackerId===m.id&&d.used&&d.day===enc.day))throw Error('Touch of Decay already used today in this encounter');
 decays.push({id:JSON.stringify([enc.round,request.id,m.id,'decay']),attackerId:m.id,targetId:target.id,item:{...item},resolved:false});
 continue;
 }
 const count=attacks(m);
 if(assigned.length!==count)throw Error('Allocate every Strike');
 for(const a of assigned){
 const opponent=losers.find(t=>t.id===a.targetId||t.mounted&&t.mount.id===a.targetId);
 const target=opponent?.id===a.targetId?opponent:opponent?.mount;
 if(!target||!Array.isArray(a.woundRolls)||!Number.isInteger(m.S)||!Number.isInteger(target.D))throw Error('Invalid Strike target or profile');
 const n=retreat[opponent.id]==='trapped'||opponent.prone||knockedProne.includes(opponent.id)?2:1;
 if(a.woundRolls.length!==n)throw Error('Incorrect trapped Strike count');
 if(a.might!==undefined&&(!Array.isArray(a.might)||a.might.length!==n))throw Error('Invalid Strike Might');
 for(const [i,dice] of a.woundRolls.entries()){
 if(!Array.isArray(dice))throw Error('Invalid wound dice');
 const amounts=a.might?.[i]??[];
 if(!Array.isArray(amounts)||amounts.length>dice.length)throw Error('Invalid Strike Might dice');
 let adjusted=[...dice];
 const defence=tacticalDefence(target,request.shieldwallNeighbours?.[target.id]??[]);
 const reroll=a.rerolls?.[i];
 if(reroll!==undefined&&reroll!==null){
 if(!tacticalHasRule(m,'Lord of the West')||woundRerolled.has(m.id)||tacticalWound(strength(m),defence,adjusted).wounded||!Number.isInteger(reroll.index)||reroll.index<0||reroll.index>=adjusted.length||!die(reroll.roll))throw Error('Invalid Lord of the West wound reroll');
 adjusted[reroll.index]=reroll.roll;woundRerolled.add(m.id);
 }
 const natural=[...adjusted];
 for(const [j,amount] of amounts.entries()){
 if(j===1&&adjusted[0]<woundTarget(strength(m),defence)[0])throw Error('Second wound die unavailable');
 if(j>=woundTarget(strength(m),defence).length)throw Error('Unused wound die');
 const boosted=tacticalBoostDie(heroicEncounter,m,adjusted[j],amount);
 heroicEncounter=boosted.encounter;adjusted[j]=boosted.roll;
 }
 const woundBonus=Number(weaponModes[m.id]==='twoHanded')+Number(tacticalHasRule(m,'Backstabbers')&&retreat[opponent.id]==='trapped');
 const modified=adjusted.map((r,j)=>j===0?Math.min(6,r+woundBonus):r);
 let result=tacticalWound(strength(m),defence,modified);
 if(target.ordinaryWeaponImmune&&m.magicalWeapon!==true)result={...result,wounded:false,ordinaryWeaponImmune:true};
 if(target===opponent&&mods.get(opponent.id).defence&&result.wounded)result={...result,wounded:natural.slice(0,result.targets.length).every(n=>n===6),heroicDefence:true};
 results.push({attackerId:m.id,targetId:target.id,...result});
 if(result.wounded)wounds.set(target.id,(wounds.get(target.id)??0)+(tacticalHasRule(m,'Mighty Blow')?2:1));
 }
 }
 }
 if(decays.length!==decayRequests.length)throw Error('Ineligible decay attacker');
 if(strikes.some(a=>!attackers.some(m=>m.id===a.attackerId)))throw Error('Only winners may strike');
 return {ok:true,winner:enc.sides[winner],scores,retreat,knockedProne,results,pendingWounds:[...wounds].map(([modelId,count])=>({modelId,count})),encounter:{...heroicEncounter,pendingDecay:[...(enc.pendingDecay??[]),...decays],...(nextHero?{pendingHeroicCombat:{declarationIds:combatDeclarations.map(d=>d.id),won:enc.sides[winner]===nextHero.side,side:nextHero.side,enemies:front[1-enc.sides.indexOf(nextHero.side)].map(m=>m.id),allies:front[enc.sides.indexOf(nextHero.side)].map(m=>m.id)}}:{}),pendingHeroicWounds:[...(enc.pendingHeroicWounds??[]),...[...wounds].flatMap(([modelId,count])=>Array.from({length:count},(_,i)=>({id:JSON.stringify([enc.round,request.id,modelId,i]),modelId,resolved:false})))],fightLedgerRound:enc.round,fightLedger:[...ledger,{id:request.id,models:[...ids]}]}};
 }catch(error){return fail(error.message);}
}


/* Heroic declarations are collected before any ordinary phase action. 
   Specialist access must be supplied by the approved character profile. */
const heroicPhase=Object.freeze({Move:'move',March:'move',Shoot:'shoot',Accuracy:'shoot',Combat:'fight',Strike:'fight',Strength:'fight',Defence:'fight',Challenge:'fight',Resolve:'move',Channelling:'move'});
const universalHeroics=Object.freeze(['Move','Shoot','Combat']);
function declareTacticalHeroic(enc,model,request){
 try{
 const action=request.action;
 if(!Object.hasOwn(heroicPhase,action))throw Error('Unknown Heroic Action');
 requireTacticalPhase(enc,heroicPhase[action]);
 model=tacticalRoundModel(enc,model);
 if(request.approved!==true||!model.id||!enc.sides.includes(model.side)||model.removed||model.heroicActionsDisabled||model.hero!==true||model.mightLocked===true)throw Error('Eligible hero required');
 if(enc.heroicWindow?.round!==enc.round||enc.heroicWindow?.phase!==enc.phase||enc.heroicWindow.closed)throw Error('Declaration window not open');
 if(!universalHeroics.includes(action)&&!model.heroicActions?.includes(action))throw Error('Heroic Action not available to this profile');
 if((enc.heroicDeclarations??[]).some(d=>d.round===enc.round&&d.phase===enc.phase&&d.modelId===model.id))throw Error('Already declared this phase');
 if(tacticalInspirationState(enc,model,'Might').locked)throw Error('Might locked');
 let next=enc,free=false;
 if(request.masterOfBattle!==undefined){
 const attempt=request.masterOfBattle;
 const opponent=(enc.heroicDeclarations??[]).find(d=>d.id===attempt.declarationId&&d.round===enc.round&&d.phase===enc.phase&&d.side!==model.side&&d.action===action);
 const rating=model.masterOfBattle;
 if(!opponent||!Number.isInteger(rating)||rating<4||rating>6||attempt.distanceApproved!==true||!Number.isFinite(attempt.distance)||attempt.distance<0||attempt.distance>6||!Number.isInteger(attempt.roll)||attempt.roll<1||attempt.roll>6)throw Error('Invalid Master of Battle attempt');
 if((enc.masterOfBattleAttempts??[]).some(x=>x.modelId===model.id&&x.round===enc.round&&x.phase===enc.phase))throw Error('Master of Battle already attempted');
 free=attempt.roll>=rating;
 next={...next,masterOfBattleAttempts:[...(next.masterOfBattleAttempts??[]),{modelId:model.id,round:enc.round,phase:enc.phase,success:free}]};
 }
 if(!free)next=spendTacticalMight(next,model,1);
 const declaration={id:JSON.stringify([enc.round,enc.phase,model.id]),round:enc.round,phase:enc.phase,modelId:model.id,side:model.side,action,status:'declared',free};
 return {ok:true,declaration,encounter:{...next,heroicDeclarations:[...(next.heroicDeclarations??[]),declaration]}};
 }catch(error){return {ok:false,error:error.message};}
}
function openTacticalHeroics(enc,request){
 if(enc.status!=='active'||!['move','shoot','fight'].includes(enc.phase)||request.approved!==true||request.beforeActions!==true)throw Error('Approved start of phase required');
 if(enc.heroicWindow?.round===enc.round&&enc.heroicWindow?.phase===enc.phase)throw Error('Window already opened');
 return {...enc,heroicWindow:{round:enc.round,phase:enc.phase,closed:false}};
}
function closeTacticalHeroics(enc,request){
 const w=enc.heroicWindow;
 if(enc.status!=='active'||request.approved!==true||!w||w.round!==enc.round||w.phase!==enc.phase||w.closed)throw Error('No open declaration window');
 const declarations=(enc.heroicDeclarations??[]).filter(d=>d.round===enc.round&&d.phase===enc.phase);
 const priorityActions=declarations.filter(d=>['Move','Shoot','Combat'].includes(d.action));
 const sides=enc.sides.filter(side=>priorityActions.some(d=>d.side===side));
 let first=sides[0]??enc.priority;
 if(sides.length===2){
 if(!Number.isInteger(request.precedenceRoll)||request.precedenceRoll<1||request.precedenceRoll>6)throw Error('Opposing Heroic Actions require a precedence roll');
 first=enc.sides[request.precedenceRoll<=3?0:1];
 }
 const queues=[priorityActions.filter(d=>d.side===first),priorityActions.filter(d=>d.side!==first)];
 const order=[];
 while(queues.some(q=>q.length))for(const q of queues)if(q.length)order.push(q.shift().id);
 return {...enc,heroicWindow:{...w,closed:true,order}};
}


/* The GM confirms measured six-inch group eligibility; the ledger controls precedence. */
function tacticalHeroicQueue(enc){
 const w=enc.heroicWindow;
 if(!w||w.round!==enc.round||w.phase!==enc.phase)return [];
 if(!w.closed)throw Error('Close Heroic declaration window first');
 return (w.order??[]).filter(id=>!(w.completed??[]).includes(id));
}
function beginTacticalHeroicGroup(enc,hero,request){
 try{
 const queue=tacticalHeroicQueue(enc),d=(enc.heroicDeclarations??[]).find(x=>x.id===queue[0]);
 if(request.approved!==true||enc.heroicGroup||!d||d.modelId!==hero.id||d.side!==hero.side||!['Move','Shoot'].includes(d.action))throw Error('Not next Heroic group');
 const models=request.members??[];
 if(!Array.isArray(models)||models.some(m=>!m.id||m.id===hero.id||m.side!==hero.side||m.removed||!Number.isFinite(m.distance)||m.distance<0||m.distance>6)||new Set(models.map(m=>m.id)).size!==models.length)throw Error('Invalid Heroic group');
 const ids=[hero.id,...models.map(m=>m.id)];
 return {ok:true,encounter:{...enc,heroicGroup:{id:d.id,action:d.action,side:d.side,heroId:hero.id,ids,done:[],heroUnavailable:!!(hero.removed||hero.engaged||hero.activationLost)}}};
 }catch(error){return {ok:false,error:error.message};}
}
function tacticalPhasePermission(enc,model,kind){
 const queue=tacticalHeroicQueue(enc),g=enc.heroicGroup;
 if(queue.length){
 if(!g||g.id!==queue[0]||g.heroUnavailable||g.action!==kind||!g.ids.includes(model.id)||g.done.includes(model.id)||model.side!==g.side)throw Error('Resolve pending Heroic group first');
 if(model.id!==g.heroId&&!g.done.includes(g.heroId))throw Error('Hero acts first');
 return true;
 }
 if(g)throw Error('Stale Heroic group');
 if(model.side!==enc.activeSide)throw Error('Wrong active side');
 return false;
}
function completeTacticalHeroicMember(enc,model,request){
 const g=enc.heroicGroup;
 if(!g||request.approved!==true||!g.ids.includes(model.id)||g.done.includes(model.id)||model.side!==g.side||g.heroUnavailable)throw Error('Invalid Heroic member completion');
 if(model.id!==g.heroId&&!g.done.includes(g.heroId))throw Error('Hero acts first');
 if(request.skipped!==true){
 const moved=model.lastMoveEncounter===enc.id&&model.lastMoveRound===enc.round;
 const shot=model.lastShotEncounter===enc.id&&model.lastShotRound===enc.round;
 if(g.action==='Move'?!moved:!shot)throw Error('Member has not acted');
 }
 return {...enc,heroicGroup:{...g,done:[...g.done,model.id],heroUnavailable:model.id===g.heroId&&request.skipped===true}};
}
function finishTacticalHeroicGroup(enc,request){
 const g=enc.heroicGroup,w=enc.heroicWindow;
 if(!g||request.approved!==true||(!g.heroUnavailable&&g.done.length!==g.ids.length)||(enc.pendingHeroicWounds??[]).some(x=>!x.resolved))throw Error('Heroic group unfinished');
 const {heroicGroup,...rest}=enc;
 return {...rest,heroicWindow:{...w,completed:[...(w.completed??[]),g.id]}};
}
function applyTacticalMarch(enc,hero,request){
 try{
 requireTacticalPhase(enc,'move');
 const d=(enc.heroicDeclarations??[]).find(x=>x.round===enc.round&&x.phase==='move'&&x.action==='March'&&x.modelId===hero.id&&x.side===hero.side);
 if(!d||!enc.heroicWindow?.closed||request.approved!==true||hero.removed||hero.engaged||hero.lastMoveEncounter===enc.id&&hero.lastMoveRound===enc.round||(enc.marches??[]).some(m=>m.id===d.id))throw Error('Invalid Heroic March');
 const models=request.members??[];
 if(!Array.isArray(models)||models.some(m=>!m.id||m.id===hero.id||m.side!==hero.side||m.removed||!Number.isFinite(m.distance)||m.distance<0||m.distance>6)||new Set(models.map(m=>m.id)).size!==models.length)throw Error('Invalid March group');
 return {ok:true,encounter:{...enc,marches:[...(enc.marches??[]),{id:d.id,round:enc.round,side:hero.side,heroId:hero.id,ids:[hero.id,...models.map(m=>m.id)]}]}};
 }catch(error){return {ok:false,error:error.message};}
}
function tacticalMarchActive(enc,model){
 return (enc.marches??[]).some(m=>m.round===enc.round&&m.side===model.side&&m.ids.includes(model.id));
}


function tacticalFightHeroic(enc,model,action){
 const w=enc.heroicWindow;
 return w?.round===enc.round&&w.phase==='fight'&&w.closed&&(enc.heroicDeclarations??[]).some(d=>d.round===enc.round&&d.phase==='fight'&&d.modelId===model.id&&d.side===model.side&&d.action===action);
}
function tacticalFightModifiers(enc,model,request={}){
 const strike=tacticalFightHeroic(enc,model,'Strike'),strength=tacticalFightHeroic(enc,model,'Strength');
 const d3=(n)=>{if(!Number.isInteger(n)||n<1||n>6)throw Error('Heroic characteristic increase requires D6');return Math.ceil(n/2);};
 return {F:Math.min(10,Math.max(model.F,model.mounted?model.mount.F:0)+(strike?d3(request.strikeRoll):0)),S:Math.min(10,Math.max(model.S,model.mounted?model.mount.S:0)+(strength?d3(request.strengthRoll):0)),defence:tacticalFightHeroic(enc,model,'Defence')};
}
function tacticalHeroicCombatFinish(enc,request){
 requireTacticalPhase(enc,'fight');
 const combat=enc.pendingHeroicCombat;
 if(!combat||request.approved!==true||request.casualtiesConfirmed!==true||tacticalPendingDamage(enc))throw Error('Resolve Heroic Combat wounds first');
 const slain=enc.woundRoster?combat.enemies.filter(id=>enc.woundRoster[id]?.removed&&!enc.woundRoster[id]?.fled):request.slainIds??[];
 if(!Array.isArray(slain)||slain.some(id=>!combat.enemies.includes(id)))throw Error('Invalid casualty confirmation');
 const success=combat.won&&combat.enemies.every(id=>slain.includes(id));
 const {pendingHeroicCombat,...rest}=enc;
 return {...rest,heroicWindow:{...enc.heroicWindow,completed:[...(enc.heroicWindow.completed??[]),...combat.declarationIds]},heroicCombatMoves:success?{ids:combat.allies.filter(id=>!(request.removedAllies??[]).includes(id)),side:combat.side,done:[]}:null};
}
function tacticalHeroicCombatMove(enc,model,request){
 try{
 requireTacticalPhase(enc,'fight');
 const g=enc.heroicCombatMoves;
 if(!g||!g.ids.includes(model.id)||g.done.includes(model.id)||model.side!==g.side||request.approved!==true||model.removed)throw Error('No Heroic Combat movement available');
 const moved=validateTacticalMove({...enc,phase:'move',activeSide:g.side,heroicWindow:null},{...model,engaged:false,lastMoveRound:null},request);
 if(!moved.ok)return moved;
 const done=[...g.done,model.id];
 const ledger=(enc.fightLedger??[]).map(x=>({...x,models:x.models.filter(id=>id!==model.id)}));
 return {...moved,encounter:{...enc,fightLedger:ledger,heroicCombatMoves:done.length===g.ids.length?null:{...g,done}}};
 }catch(error){return {ok:false,error:error.message};}
}


/* Specialist action effects are scoped to the declaration round and phase. */
function tacticalSpecialistActive(enc,model,action){
 const w=enc.heroicWindow;
 return !!(w&&w.closed&&w.round===enc.round&&w.phase===heroicPhase[action]&&(enc.heroicDeclarations??[]).some(d=>d.round===enc.round&&d.phase===w.phase&&d.modelId===model.id&&d.side===model.side&&d.action===action));
}
function applyTacticalSpecialistGroup(enc,hero,request){
 try{
 const action=request.action;
 if(!['Accuracy','Resolve'].includes(action)||request.approved!==true||!tacticalSpecialistActive(enc,hero,action)||hero.removed||hero.engaged||hero.activationLost)throw Error('Invalid specialist group');
 requireTacticalPhase(enc,heroicPhase[action]);
 const groups=enc.specialistGroups??[];
 if(groups.some(g=>g.round===enc.round&&g.action===action&&g.heroId===hero.id))throw Error('Already applied');
 const members=request.members??[];
 if(!Array.isArray(members)||members.some(m=>!m.id||m.id===hero.id||m.side!==hero.side||m.removed||!Number.isFinite(m.distance)||m.distance<0||m.distance>6)||new Set(members.map(m=>m.id)).size!==members.length)throw Error('Invalid specialist members');
 return {ok:true,encounter:{...enc,specialistGroups:[...groups,{action,round:enc.round,side:hero.side,heroId:hero.id,ids:[hero.id,...members.map(m=>m.id)]}]}};
 }catch(error){return {ok:false,error:error.message};}
}
function tacticalSpecialistBenefit(enc,model,action){
 return (enc.specialistGroups??[]).some(g=>g.round===enc.round&&g.action===action&&g.side===model.side&&g.ids.includes(model.id));
}
function tacticalMagicHeroicOptions(enc,model){
 return {freeResistanceDice:tacticalSpecialistBenefit(enc,model,'Resolve')?1:0,channelAvailable:tacticalSpecialistActive(enc,model,'Channelling')&&!(enc.channelUses??[]).some(u=>u.round===enc.round&&u.modelId===model.id)};
}
function consumeTacticalChannel(enc,model,request){
 try{
 requireTacticalPhase(enc,'move');
 if(request.approved!==true||request.spellAccessConfirmed!==true||!request.spellId||model.removed||model.cannotCast||!tacticalMagicHeroicOptions(enc,model).channelAvailable)throw Error('No eligible channelling');
 return {ok:true,channelled:true,encounter:{...enc,channelUses:[...(enc.channelUses??[]),{round:enc.round,modelId:model.id,spellId:request.spellId}]}};
 }catch(error){return {ok:false,error:error.message};}
}
function establishTacticalChallenge(enc,hero,target,request){
 try{
 requireTacticalPhase(enc,'fight');
 if(request.approved!==true||request.contactConfirmed!==true||!tacticalSpecialistActive(enc,hero,'Challenge')||hero.removed||target.removed||target.hero!==true||hero.side===target.side||!enc.sides.includes(target.side)||!['accepted','declined'].includes(request.response))throw Error('Invalid Heroic Challenge');
 const challenges=enc.challenges??[];
 if(challenges.some(c=>c.round===enc.round&&c.heroId===hero.id))throw Error('Challenge already declared');
 return {ok:true,encounter:{...enc,challenges:[...challenges,{round:enc.round,heroId:hero.id,targetId:target.id,response:request.response,status:'active'}]}};
 }catch(error){return {ok:false,error:error.message};}
}


/* Morale uses native 2D6 targets. Geometry and scenario exemptions are GM confirmed. */
function tacticalHasRule(model,rule){
 return (model.specialRules??[]).some(x=>x===rule||x.name===rule);
}
function tacticalFearless(model,request={}){
 if(tacticalHasRule(model,'Fearless')||(model.blood??[]).some(b=>b.power==='blood.courage'))return true;
 return (request.nearby??[]).some(a=>a.side===model.side&&!a.removed&&Number.isFinite(a.distance)&&a.distance>=0&&a.distance<=3&&(a.blood??[]).some(b=>b.power==='blood.courage'&&['Major','Great'].includes(b.tier)));
}
function tacticalCharacteristicTest(enc,model,request){
 try{
 if(enc.status!=='active'||request.approved!==true||!model.id||model.removed||!['C','I'].includes(request.characteristic))throw Error('Invalid characteristic test');
 const courage=request.characteristic==='C';
 if(courage&&tacticalFearless(model,request))return {ok:true,passed:true,automatic:'Fearless',encounter:enc};
 if(courage&&tacticalHasRule(model,'Bodyguard')&&model.protecteeId&&request.protectee?.id===model.protecteeId&&request.protectee.side===model.side&&request.protectee.removed===false)return {ok:true,passed:true,automatic:'Bodyguard',encounter:enc};
 const base=Number(String(model[request.characteristic]).replace('+','')),modifier=request.modifier??0;
 if(!Number.isInteger(base)||base<2||base>12||!Number.isInteger(modifier)||Math.abs(modifier)>10)throw Error('Invalid characteristic target');
 if(!Array.isArray(request.rolls)||request.rolls.length!==2||request.rolls.some(n=>!Number.isInteger(n)||n<1||n>6))throw Error('Two D6 required');
 const will=request.will??0,might=request.might??0;
 let next=spendTacticalWill(enc,model,will,false);
 next=spendTacticalMight(next,model,might);
 const total=request.rolls[0]+request.rolls[1]+modifier+will+might+(courage?tacticalMoraleSpellState(enc,model).courage:0);
 return {ok:true,passed:total>=base,total,target:base,encounter:next};
 }catch(error){return {ok:false,error:error.message};}
}
function tacticalArmyMorale(enc,side,request){
 if(enc.status!=='active'||!enc.sides.includes(side)||request.approved!==true||!Number.isSafeInteger(request.starting)||request.starting<1||!Number.isSafeInteger(request.lost)||request.lost<0||request.lost>request.starting)throw Error('Invalid army morale');
 const fraction=request.breakFraction??0.5;
 if(!Number.isFinite(fraction)||fraction<=0||fraction>=1)throw Error('Invalid break threshold');
 const previous=enc.armyMorale?.[side];
 if(previous&&(previous.starting!==request.starting||request.lost<previous.lost||previous.breakFraction!==fraction))throw Error('Army casualty ledger cannot regress');
 const broken=!!previous?.broken||request.lost>request.starting*fraction;
 return {...enc,armyMorale:{...(enc.armyMorale??{}),[side]:{starting:request.starting,lost:request.lost,breakFraction:fraction,broken}}};
}
function resolveTacticalMorale(enc,model,request){
 try{
 requireTacticalPhase(enc,'move');
 model=tacticalWoundModel(enc,model);
 if(request.approved!==true||model.side!==enc.activeSide||!enc.armyMorale?.[model.side]?.broken||model.removed)throw Error('No applicable broken army test');
 const ledger=enc.moraleTests??[];
 if(ledger.some(x=>x.round===enc.round&&x.modelId===model.id))throw Error('Morale already resolved');
 let test;
 const leader=request.leader;
 if(leader&&leader.side===model.side&&!leader.removed&&Number.isFinite(leader.distance)&&leader.distance>=0&&leader.distance<=6&&ledger.some(x=>x.round===enc.round&&x.modelId===leader.id&&x.passed&&x.hero))test={ok:true,passed:true,automatic:'Stand Fast',encounter:enc};
 else test=tacticalCharacteristicTest(enc,model,{...request,characteristic:'C'});
 if(!test.ok)return test;
 return {...test,model:{...model,removed:!test.passed||model.removed,fled:!test.passed},encounter:{...(test.passed?test.encounter:tacticalRecordCasualty(test.encounter,model.id,'fled')),moraleTests:[...ledger,{round:enc.round,modelId:model.id,passed:test.passed,hero:model.hero===true}]}};
 }catch(error){return {ok:false,error:error.message};}
}


/* Tactical magic shares the ordinary Will pool with personal magic.
   Spell definitions must be approved before deployment; candidate mappings are not executable. */
function tacticalWillRemaining(enc,model,allowRenewable=false){
 const ctx=tacticalInspirationState(enc,model,'Will');
 if(ctx.locked)return 0;
 const p=enc.heroicSpent?.[model.id]??{};
 const base=model.Will??0,carried=model.willState?.spent??0;
 if(![base,carried,p.Will??0,p.contextualWill??0].every(n=>Number.isSafeInteger(n)&&n>=0))throw Error('Invalid Will ledger');
 return Math.max(0,base-carried-(p.Will??0)+ctx.penalty)+Math.max(0,ctx.award-(p.contextualWill??0))+(allowRenewable&&model.renewableWill===1&&p.renewableWillRound!==enc.round?1:0);
}
function spendTacticalWill(enc,model,amount,allowRenewable=false){
 if(!Number.isSafeInteger(amount)||amount<0||amount>tacticalWillRemaining(enc,model,allowRenewable))throw Error('Insufficient Will');
 if(!amount)return enc;
 const all=enc.heroicSpent??{},p=all[model.id]??{},ctx=tacticalInspirationState(enc,model,'Will');
 const free=allowRenewable&&model.renewableWill===1&&p.renewableWillRound!==enc.round?1:0;
 const renewable=Math.min(amount,free),contextual=Math.min(amount-renewable,Math.max(0,ctx.award-(p.contextualWill??0)));
 return {...enc,heroicSpent:{...all,[model.id]:{...p,Will:(p.Will??0)+amount-renewable-contextual,contextualWill:(p.contextualWill??0)+contextual,...(renewable?{renewableWillRound:enc.round}:{})}}};
}
function tacticalWillCarryover(enc,model,record){
 if(enc.status!=='finished'||!model.id||!record||record.dead)throw Error('Finished encounter and character required');
 const done=record.tacticalWillSettlements??[];
 if(done.includes(enc.id))throw Error('Will already settled');
 const p=enc.heroicSpent?.[model.id]??{},prior=personalWillState(record,model.Will??0,enc.day);
 return {...record,willState:{version:1,day:enc.day,spent:prior.spent+(p.Will??0),lastRestDay:prior.lastRestDay},tacticalWillSettlements:[...done,enc.id]};
}
function tacticalMagicDice(enc,model,rolls,boosts=[]){
 if(!Array.isArray(rolls)||!Array.isArray(boosts)||boosts.length>rolls.length||rolls.some(n=>!Number.isInteger(n)||n<1||n>6))throw Error('Invalid magic dice');
 let next=enc;
 const dice=rolls.map((r,i)=>{const result=tacticalBoostDie(next,model,r,boosts[i]??0);next=result.encounter;return result.roll;});
 return {encounter:next,dice,highest:Math.max(0,...dice)};
}
function resolveTacticalCast(enc,caster,target,request){
 try{
 requireTacticalPhase(enc,'move');
 caster=tacticalRoundModel(enc,caster);
 tacticalPhasePermission(enc,caster,'Move');
 if(tacticalControlState(enc,caster).bound)throw Error('Magically restrained caster');
 if(request.approved!==true||!caster.id||caster.removed||caster.engaged||caster.cannotCast||caster.castingDisabled||caster.activationLost||caster.lastMoveEncounter===enc.id&&caster.lastMoveRound===enc.round||tacticalInspirationState(enc,caster,'Will').locked)throw Error('Caster cannot cast now');
 if((enc.magicAttempts??[]).some(x=>x.round===enc.round&&x.casterId===caster.id))throw Error('Casting attempt already used');
 if((enc.pendingMagic??[]).some(x=>!x.resolved||!x.resisted&&!x.effectApplied))throw Error('Resolve pending magic first');
 const learned=(caster.spells??[]).find(x=>x.id===request.spellId);
 const def=learned?.definition;
 if(!learned||learned.verified!==true||!def||def.scale!=='personal'||!Number.isInteger(learned.castingCandidate)||learned.castingCandidate<2||learned.castingCandidate>6||!Number.isFinite(def.range)||def.range<0||typeof def.resistible!=='boolean'||!['self','friendly','enemy','any'].includes(def.target))throw Error('Approved personal tactical spell required');
 if(!target?.id||target.removed||request.geometryApproved!==true||!Number.isFinite(request.distance)||request.distance<0||request.distance>def.range||def.lineOfSight!==false&&request.visible!==true)throw Error('Illegal spell target or geometry');
 if(def.target==='self'&&target.id!==caster.id||def.target==='friendly'&&target.side!==caster.side||def.target==='enemy'&&target.side===caster.side)throw Error('Wrong spell target');
 if(!Array.isArray(request.rolls)||request.rolls.length<1||request.rolls.length>tacticalWillRemaining(enc,caster,true))throw Error('Casting requires available Will dice');
 let next=spendTacticalWill(enc,caster,request.rolls.length,true);
 let channelled=false;
 if(request.channel===true){const ch=consumeTacticalChannel(next,caster,{approved:true,spellAccessConfirmed:true,spellId:learned.id});if(!ch.ok)throw Error(ch.error);next=ch.encounter;channelled=true;}
 const castingDice=[...request.rolls];
 const rerolls=request.masteryRerolls??[];
 const mastery=Math.max(learned.mastered===true?1:0,caster.castingMastery===2?2:caster.castingMastery===1?1:0);
 if(!Array.isArray(rerolls)||rerolls.length>mastery||new Set(rerolls.map(r=>r.index)).size!==rerolls.length)throw Error('Invalid mastery rerolls');
 for(const r of rerolls){
 if(!Number.isInteger(r.index)||r.index<0||r.index>=castingDice.length||!Number.isInteger(castingDice[r.index])||castingDice[r.index]<1||castingDice[r.index]>=learned.castingCandidate||!Number.isInteger(r.roll)||r.roll<1||r.roll>6)throw Error('Only failed casting dice may be rerolled once');
 castingDice[r.index]=r.roll;
 }
 const roll=tacticalMagicDice(next,caster,castingDice,request.might??[]);
 next=roll.encounter;
 const cast=roll.highest>=learned.castingCandidate;
 const id=JSON.stringify([enc.round,caster.id,learned.id]);
 let areaTargets=null;
 if(def.kind==='areaDamage'){
 const members=request.areaMembers??[],radius=channelled?def.channelRadius??def.radius:def.radius;
 if(request.areaCompleteApproved!==true||!Array.isArray(members)||members.length>def.maxTargets-1||members.some(m=>!m.id||m.id===target.id||m.id===caster.id||m.side!==target.side||m.removed||!Number.isFinite(m.distance)||m.distance<0||m.distance>radius)||new Set(members.map(m=>m.id)).size!==members.length)throw Error('Approved area targets required');
 if(def.requiresWater&&request.waterApproved!==true)throw Error('Existing water required');
 areaTargets=[target.id,...members.map(m=>m.id)];
 }
 const pending=cast?{id,round:enc.round,casterId:caster.id,targetId:target.id,spellId:learned.id,definition:def,castingValue:roll.highest,channelled,resolved:false,...(areaTargets?{areaTargets,areaExpanded:false}:{})}:null;
 return {ok:true,cast,channelled,castingValue:roll.highest,pending,encounter:{...next,magicAttempts:[...(next.magicAttempts??[]),{id,round:enc.round,casterId:caster.id,cast}],pendingMagic:[...(next.pendingMagic??[]),...(pending?[pending]:[])]}};
 }catch(error){return {ok:false,error:error.message};}
}
function expandTacticalAreaSpell(enc,request){
 try{
 requireTacticalPhase(enc,'move');
 const p=(enc.pendingMagic??[]).find(x=>x.id===request.id&&!x.resolved&&x.definition.kind==='areaDamage'&&!x.areaExpanded);
 if(request.approved!==true||!p||!Array.isArray(p.areaTargets)||!p.areaTargets.length)throw Error('No pending area spell');
 const children=p.areaTargets.map(targetId=>({...p,id:JSON.stringify([p.id,targetId]),targetId,areaExpanded:true,areaParent:p.id}));
 return {ok:true,targets:children.map(x=>({id:x.id,targetId:x.targetId})),encounter:{...enc,pendingMagic:enc.pendingMagic.flatMap(x=>x.id===p.id?children:[x])}};
 }catch(error){return {ok:false,error:error.message};}
}
function resolveTacticalAreaHit(enc,caster,target,request){
 try{
 requireTacticalPhase(enc,'move');
 const p=(enc.pendingMagic??[]).find(x=>x.id===request.id&&x.resolved&&!x.resisted&&!x.effectApplied&&x.areaExpanded&&x.definition.kind==='areaDamage');
 if(request.approved!==true||!p||p.casterId!==caster.id||p.targetId!==target.id||target.removed)throw Error('No eligible area hit');
 target=tacticalWoundModel(enc,target);
 const strength=p.channelled?(p.definition.channelStrength??p.definition.strength):p.definition.strength;
 const wound=tacticalWound(strength,target.D,request.woundRolls??[]);
 const knockProne=p.definition.prone===true||p.channelled&&p.definition.channelProne===true;
 let model={...target,...(knockProne?{prone:true}:{})},next=enc,separatedMount=null;
 if(knockProne&&target.mounted){
 const fall=tacticalThrownRider(next,target,{approved:true,cause:'knockedProne',woundRolls:request.fallWoundRolls??[]});
 if(!fall.ok)throw Error(fall.error);next=fall.encounter;model=fall.model;separatedMount=fall.separatedMount;
 }
 const pendingWound=wound.wounded?{id:JSON.stringify(['area',p.id,target.id]),modelId:target.id,resolved:false}:null;
 return {ok:true,model,wound,pendingWound,separatedMount,encounter:{...next,pendingMagic:next.pendingMagic.map(x=>x.id===p.id?{...x,effectApplied:true}:x),pendingHeroicWounds:[...(next.pendingHeroicWounds??[]),...(pendingWound?[pendingWound]:[])]}};
 }catch(error){return {ok:false,error:error.message};}
}
function resolveTacticalMagicResistance(enc,target,request){
 try{
 requireTacticalPhase(enc,'move');
 const pending=(enc.pendingMagic??[]).find(x=>x.id===request.id&&!x.resolved&&x.targetId===target.id);
 if(request.approved!==true||!pending||target.removed||pending.definition.kind==='areaDamage'&&!pending.areaExpanded)throw Error('No pending spell for target');
 const rolls=request.rolls??[],freeRolls=request.freeRolls??[];
 if(!Array.isArray(rolls)||!Array.isArray(freeRolls))throw Error('Invalid resistance dice');
 const ctx=tacticalInspirationState(enc,target,'Will');
 const bloodMatch=(target.blood??[]).some(b=>b.rule==='Resistant to Magic')&&request.bloodMatchApproved===true;
 const great=request.greatResistance===true;
 const used=enc.greatResistanceUses??[];
 if(great&&(!pending.definition.resistible||ctx.locked||request.matchingHazardApproved!==true||!(target.blood??[]).some(b=>b.power==='blood.resistance'&&b.tier==='Great')||used.includes(target.id)))throw Error('Great Resistance unavailable');
 const free=ctx.locked?0:Math.max(tacticalSupportState(enc,target).wardDice,tacticalHasRule(target,'Resistant to Magic')||bloodMatch||great||tacticalMagicHeroicOptions(enc,target).freeResistanceDice>0?1:0)+Number(great);
 if((!pending.definition.resistible||ctx.locked)&&(rolls.length||freeRolls.length)||freeRolls.length>free)throw Error('Resistance unavailable');
 let next=spendTacticalWill(enc,target,rolls.length,false);
 if(great)next={...next,greatResistanceUses:[...used,target.id]};
 const dice=tacticalMagicDice(next,target,[...rolls,...freeRolls],request.might??[]);
 next=dice.encounter;
 const resisted=dice.highest>=pending.castingValue;
 return {ok:true,resisted,effect:resisted?null:{spellId:pending.spellId,targetId:target.id,casterId:pending.casterId,channelled:pending.channelled,definition:pending.definition},encounter:{...next,pendingMagic:next.pendingMagic.map(x=>x.id===pending.id?{...x,resolved:true,resisted}:x)}};
 }catch(error){return {ok:false,error:error.message};}
}


/* Approved Crowns direct damage adaptations, resolved once after resistance. */
function resolveTacticalDamageSpell(enc,caster,target,request){
 try{
 requireTacticalPhase(enc,'move');
 const p=(enc.pendingMagic??[]).find(x=>x.id===request.id&&x.resolved&&!x.resisted&&!x.effectApplied);
 if(request.approved!==true||!p||p.casterId!==caster.id||p.targetId!==target.id||target.removed||p.definition.kind!=='directDamage')throw Error('No eligible unresolved damage effect');
 const def=p.definition;
 let victim=target;
 if(target.mounted){
 if(!target.mount||!['rider','mount'].includes(request.targetPart)||request.allocationApproved!==true)throw Error('Confirm mounted spell allocation');
 if(request.targetPart==='mount')victim=target.mount;
 }
 const strength=p.channelled?(def.channelStrength??def.strength):def.strength;
 const resolve=rolls=>tacticalWound(strength,victim.D,rolls);
 let wound=resolve(request.woundRolls??[]);
 if(request.reroll!==undefined){
 if(!p.channelled||def.channelWoundReroll!==true||wound.wounded)throw Error('Invalid spell wound reroll');
 wound=resolve(request.reroll);
 }
 const pendingWound=wound.wounded?{id:JSON.stringify(['spell',p.id,victim.id]),modelId:victim.id,resolved:false}:null;
 return {ok:true,wound,strength,pendingWound,encounter:{...enc,pendingMagic:enc.pendingMagic.map(x=>x.id===p.id?{...x,effectApplied:true}:x),pendingHeroicWounds:[...(enc.pendingHeroicWounds??[]),...(pendingWound?[pendingWound]:[])]}};
 }catch(error){return {ok:false,error:error.message};}
}


/* Crowns control adaptations: temporary conditions are derived from the encounter, not permanent profiles. */
function resolveTacticalControlSpell(enc,caster,target,request){
 try{
 requireTacticalPhase(enc,'move');
 const p=(enc.pendingMagic??[]).find(x=>x.id===request.id&&x.resolved&&!x.resisted&&!x.effectApplied);
 if(request.approved!==true||!p||p.casterId!==caster.id||p.targetId!==target.id||target.removed||!['binding','compel','vines'].includes(p.definition.kind))throw Error('No eligible control effect');
 const def=p.definition;
 let model=target;
 if(def.kind==='vines'&&request.vegetationApproved!==true)throw Error('Existing vegetation required');
 if(def.kind==='compel'){
 if(request.geometryApproved!==true||request.pathClear!==true||request.controlZonesClear!==true||target.engaged||!Number.isFinite(request.distance)||request.distance<0||request.distance>target.M/2||request.hazardous===true||request.charge===true)throw Error('Compel requires legal measured half-move without charge or hazard');
 model={...target,forcedMoveDistance:request.distance,forcedMoveRound:enc.round};
 }
 const effect={id:p.id,modelId:target.id,round:enc.round,kind:def.kind,channelled:p.channelled};
 return {ok:true,model,effect,encounter:{...enc,tacticalEffects:[...(enc.tacticalEffects??[]),effect],pendingMagic:enc.pendingMagic.map(x=>x.id===p.id?{...x,effectApplied:true}:x)}};
 }catch(error){return {ok:false,error:error.message};}
}
function tacticalControlState(enc,model){
 const effects=(enc.tacticalEffects??[]).filter(e=>!e.dispelled&&e.modelId===model.id&&e.round<=enc.round&&enc.round<=(e.untilRound??e.round));
 const bound=effects.some(e=>e.kind==='binding'||e.kind==='compel');
 const vines=effects.some(e=>e.kind==='vines');
 return {bound,vines,weak:effects.some(e=>['binding','compel'].includes(e.kind)&&e.channelled)};
}


/* Support spells restore tactical wounds only; campaign injury recovery is separate. */
function tacticalSupportState(enc,model){
 const effects=(enc.tacticalEffects??[]).filter(e=>!e.dispelled&&e.round<=enc.round&&enc.round<=(e.untilRound??e.round));
 const wards=effects.filter(e=>e.kind==='ward'&&e.modelId===model.id);
 const lights=effects.filter(e=>e.kind==='light'&&e.ids?.includes(model.id));
 return {wardDice:Math.max(0,...wards.map(e=>e.channelled?2:1)),light:lights.length>0};
}
function resolveTacticalSupportSpell(enc,caster,target,request){
 try{
 requireTacticalPhase(enc,'move');
 const p=(enc.pendingMagic??[]).find(x=>x.id===request.id&&x.resolved&&!x.resisted&&!x.effectApplied);
 if(request.approved!==true||!p||p.casterId!==caster.id||p.targetId!==target.id||target.removed||!['heal','ward','light','counter'].includes(p.definition.kind))throw Error('No eligible support effect');
 let model=target,effects=[...(enc.tacticalEffects??[])],restored=0;
 const kind=p.definition.kind;
 if(kind==='heal'){
 target=tacticalWoundModel(enc,target);
 if(target.removed||!Number.isInteger(target.W)||target.W<1||!Number.isInteger(target.woundsLost)||target.woundsLost<0||target.woundsLost>=target.W)throw Error('Living target and tactical wound ledger required');
 restored=Math.min(target.woundsLost,p.channelled?2:1);
 model={...target,woundsLost:target.woundsLost-restored};
 }else if(kind==='counter'){
 const e=effects.find(x=>x.id===request.effectId&&!x.dispelled&&x.round<=enc.round&&enc.round<=(x.untilRound??x.round)&&x.modelId===target.id&&['binding','compel','vines','ward','light','fear','courage','slow'].includes(x.kind));
 if(!e)throw Error('No eligible active spell to dispel');
 effects=effects.map(x=>x.id===e.id?{...x,dispelled:true}:x);
 }else{
 const radius=p.channelled?6:3;
 const members=kind==='light'?(request.members??[]):[];
 if(!Array.isArray(members)||members.some(m=>!m.id||m.id===target.id||m.side!==target.side||m.removed||!Number.isFinite(m.distance)||m.distance<0||m.distance>radius)||new Set(members.map(m=>m.id)).size!==members.length)throw Error('Invalid light aura members');
 effects.push({id:p.id,kind,modelId:target.id,ids:[target.id,...members.map(m=>m.id)],round:enc.round,untilRound:enc.round,channelled:p.channelled});
 }
 return {ok:true,model,restored,encounter:{...tacticalRestoreWounds(enc,target,restored),tacticalEffects:effects,pendingMagic:enc.pendingMagic.map(x=>x.id===p.id?{...x,effectApplied:true}:x)}};
 }catch(error){return {ok:false,error:error.message};}
}


/* Provisional personal-scale displacement and morale spells. */
function tacticalMoraleSpellState(enc,model){
 const effects=(enc.tacticalEffects??[]).filter(e=>!e.dispelled&&e.round<=enc.round&&enc.round<=(e.untilRound??e.round));
 return {courage:Math.max(0,...effects.filter(e=>e.kind==='courage'&&e.ids?.includes(model.id)).map(e=>e.channelled?2:1)),fear:effects.some(e=>e.kind==='fear'&&e.modelId===model.id)};
}
function resolveTacticalMovementMagic(enc,caster,target,request){
 try{
 requireTacticalPhase(enc,'move');
 const p=(enc.pendingMagic??[]).find(x=>x.id===request.id&&x.resolved&&!x.resisted&&!x.effectApplied);
 if(request.approved!==true||!p||p.casterId!==caster.id||p.targetId!==target.id||target.removed||!['wind','blast','courage','fear'].includes(p.definition.kind))throw Error('No eligible movement or morale spell');
 const kind=p.definition.kind;
 target=tacticalWoundModel(enc,target);
 let next=enc,model=target,wound=null,effect=null,separatedMount=null;
 if(kind==='courage'){
 const members=request.members??[],radius=p.channelled?6:3;
 if(!Array.isArray(members)||members.some(m=>!m.id||m.id===target.id||m.side!==target.side||m.removed||!Number.isFinite(m.distance)||m.distance<0||m.distance>radius)||new Set(members.map(m=>m.id)).size!==members.length)throw Error('Invalid morale aura members');
 effect={id:p.id,kind,modelId:target.id,ids:[target.id,...members.map(m=>m.id)],round:enc.round,channelled:p.channelled};
 }else if(kind==='fear'){
 const test=tacticalCharacteristicTest(enc,target,{...(request.courageTest??{}),approved:true,characteristic:'C',modifier:p.channelled?-2:0});
 if(!test.ok)throw Error(test.error);
 next=test.encounter;
 if(!test.passed)effect={id:p.id,kind,modelId:target.id,round:enc.round,channelled:p.channelled};
 }else{
 if(target.engaged||request.geometryApproved!==true||request.pathClear!==true||request.awayFromCaster!==true||request.hazardous!==false||request.controlZonesClear!==true||!Number.isFinite(request.distance)||request.distance<0||request.distance>(p.channelled?6:3))throw Error('Confirm legal displacement away from caster');
 model={...target,forcedMoveDistance:request.distance,forcedMoveRound:enc.round,...(kind==='blast'?{prone:true}:{})};
 if(kind==='blast'){
 if(target.mounted){
 const fall=tacticalThrownRider(next,target,{approved:true,cause:'knockedProne',woundRolls:request.fallWoundRolls??[]});
 if(!fall.ok)throw Error(fall.error);next=fall.encounter;model={...fall.model,forcedMoveDistance:request.distance,forcedMoveRound:enc.round};separatedMount=fall.separatedMount;
 }
 wound=tacticalWound(p.channelled?6:4,target.D,request.woundRolls??[]);
 if(wound.wounded)next={...next,pendingHeroicWounds:[...(next.pendingHeroicWounds??[]),{id:JSON.stringify(['spell',p.id,target.id]),modelId:target.id,resolved:false}]};
 }
 }
 return {ok:true,model,wound,effect,separatedMount,encounter:{...next,tacticalEffects:[...(next.tacticalEffects??[]),...(effect?[effect]:[])],pendingMagic:next.pendingMagic.map(x=>x.id===p.id?{...x,effectApplied:true}:x)}};
 }catch(error){return {ok:false,error:error.message};}
}


/* Use the campaign blood ledger for limited tactical manifestations. The caller
   must persist returned character and encounter together. */
function tacticalBloodPowerActive(enc,model,id){
 return (enc.bloodManifestations??[]).some(e=>e.modelId===model.id&&e.id===id&&e.round===enc.round);
}
function tacticalTerror(enc,model){
 return tacticalHasRule(model,'Terror')||['blood.fear','blood.divine-aura'].some(id=>tacticalBloodPowerActive(enc,model,id))||!!tacticalWrath(enc,model);
}
function tacticalWrath(enc,model){
 return (enc.divineWrath??[]).find(e=>e.modelId===model.id&&!e.ended);
}
function activateTacticalBlood(enc,record,model,rules,request,options={}){
 try{
 requireTacticalPhase(enc,'move');
 if(request.approved!==true||!model.id||model.removed||model.engaged||model.activationLost||!['blood.fear','blood.divine-aura','blood.healing'].includes(request.id))throw Error('Invalid tactical blood activation');
 tacticalPhasePermission(enc,model,'Move');
 if(model.lastMoveEncounter===enc.id&&model.lastMoveRound===enc.round||(enc.magicAttempts??[]).some(x=>x.round===enc.round&&x.casterId===model.id))throw Error('Activate before movement or casting');
 const healing=request.id==='blood.healing',target=request.target?tacticalWoundModel(enc,request.target):null;
 if(healing&&(!target?.id||target.side!==model.side||target.removed||!Number.isInteger(target.W)||!Number.isInteger(target.woundsLost)||target.woundsLost<1||target.woundsLost>=target.W||request.adjacent!==true))throw Error('Living adjacent wounded ally required');
 if(tacticalBloodPowerActive(enc,model,request.id))throw Error('Power already used this round');
 const result=activateBloodPower(record,rules,{...request,mode:'tactical',clock:tacticalEncounterClock(enc,request.minute),phase:healing?'activation':'beforeMovement',...(healing?{targetAlive:true,targetInjured:true,forgoMovementAndCasting:true}:{})},options);
 if(!result.ok)return result;
 const updated=healing?{...model,lastMoveEncounter:enc.id,lastMoveRound:enc.round,moved:false,movementSpent:0}:model;
 const restored=healing?{...target,woundsLost:target.woundsLost-1}:null;
 return {ok:true,record:{...record,bloodState:result.state},model:healing&&target.id===model.id?{...updated,woundsLost:restored.woundsLost}:updated,target:restored,encounter:{...(healing?tacticalRestoreWounds(enc,target,1):enc),bloodManifestations:[...(enc.bloodManifestations??[]),{id:request.id,modelId:model.id,round:enc.round}]}};
 }catch(error){return {ok:false,error:error.message};}
}
function triggerTacticalWrath(enc,model,wrongdoer,request){
 if(enc.status!=='active'||request.approved!==true||request.grievousWrongConfirmed!==true||model.removed||wrongdoer.removed||model.side===wrongdoer.side||!(model.blood??[]).some(b=>b.power==='blood.divine-wrath')||(enc.divineWrath??[]).some(e=>e.modelId===model.id))throw Error('GM-triggered Divine Wrath requires eligible wrongdoer');
 return {...enc,divineWrath:[...(enc.divineWrath??[]),{modelId:model.id,targetId:wrongdoer.id,ended:false}]};
}
function endTacticalWrath(enc,model,request){
 if(request.approved!==true||request.wrongdoerGone!==true||!tacticalWrath(enc,model))throw Error('Confirm end of Divine Wrath');
 return {...enc,divineWrath:enc.divineWrath.map(e=>e.modelId===model.id?{...e,ended:true}:e)};
}
function resolveTacticalRegeneration(enc,model,request){
 try{
 requireTacticalPhase(enc,'end');
 model=tacticalWoundModel(enc,model);
 if(request.approved!==true||model.removed||!(model.blood??[]).some(b=>b.power==='blood.regeneration'&&b.tier==='Great')||!Number.isInteger(model.W)||!Number.isInteger(model.woundsLost)||model.woundsLost<1||model.woundsLost>=model.W||!Number.isInteger(request.roll)||request.roll<1||request.roll>6)throw Error('Eligible living wounded scion required');
 const used=enc.regenerationRolls??[];
 if(used.some(e=>e.modelId===model.id&&e.round===enc.round))throw Error('Regeneration already attempted');
 const restored=Number(request.roll===6);
 return {ok:true,restored,model:{...model,woundsLost:model.woundsLost-restored},encounter:{...tacticalRestoreWounds(enc,model,restored),regenerationRolls:[...used,{modelId:model.id,round:enc.round}]}};
 }catch(error){return {ok:false,error:error.message};}
}


/* Conditional Defence is evaluated at the moment of the hit, never added permanently. */
function tacticalDefence(model,neighbours=[]){
 if(!Number.isInteger(model.D)||model.D<1||model.D>10)throw Error('Invalid Defence');
 if(!Array.isArray(neighbours))throw Error('Invalid Shieldwall neighbours');
 const eligible=neighbours.filter(n=>n.id&&n.id!==model.id&&n.side===model.side&&!n.removed&&!n.prone&&!n.mounted&&n.shield===true&&n.baseContact===true&&tacticalHasRule(n,'Shieldwall'));
 const shieldwall=tacticalHasRule(model,'Shieldwall')&&model.shield===true&&!model.prone&&!model.mounted&&new Set(eligible.map(n=>n.id)).size>=2;
 return Math.min(10,model.D+Number(shieldwall));
}


/* Horse Lord spends the rider's own Fate/Might to protect its current mount. */
function resolveTacticalMountFate(enc,rider,request){
 try{
 rider=tacticalWoundModel(enc,rider);
 if(enc.status!=='active'||!rider.mounted||rider.removed||!tacticalHasRule(rider,'Horse Lord')||request.approved!==true)throw Error('Eligible Horse Lord required');
 const pending=enc.pendingHeroicWounds??[],w=pending.find(x=>x.id===request.woundId&&x.modelId===rider.mount?.id&&!x.resolved);
 if(!w)throw Error('No pending mount wound');
 const rolls=request.rolls??[];
 if(!Array.isArray(rolls))throw Error('Invalid Fate dice');
 let next=enc,saved=false;
 for(const r of rolls){
 if(saved||tacticalHeroicRemaining(next,rider,'Fate')<1)throw Error('Fate unavailable');
 const boosted=tacticalBoostDie(next,rider,r.roll,r.might??0);
 next=boosted.encounter;
 const all=next.heroicSpent??{},prior=all[rider.id]??{};
 next={...next,heroicSpent:{...all,[rider.id]:{...prior,Fate:(prior.Fate??0)+1}}};
 saved=boosted.roll>=4;
 }
 next=settleTacticalWound({...next,pendingHeroicWounds:pending.map(x=>x.id===w.id?{...x,resolved:true,saved}:x)},w.id);
 return {ok:true,saved,wound:saved?null:{modelId:w.modelId,count:1},model:tacticalWoundModel(next,rider),encounter:next};
 }catch(error){return {ok:false,error:error.message};}
}


/* Opt-in authoritative wound roster. Legacy callers retain the old manual
   settlement contract; new encounters register the deployed models first. */
function registerTacticalWoundRoster(enc,models,request={}){
 requireTacticalPhase(enc,'priority');
 if(request.approved!==true||enc.round!==1||enc.woundRoster||enc.priorityRolls||!Array.isArray(models)||!models.length)throw Error('Register deployed models before first Priority roll');
 const entries=[];
 const add=(m,side,ownerId=null)=>{
 const lost=m.woundsLost??0;
 if(typeof m.id!=='string'||!m.id.trim()||!enc.sides.includes(side)||!Number.isSafeInteger(m.W)||m.W<1||!Number.isSafeInteger(lost)||lost<0||lost>=m.W||m.removed||entries.some(x=>x.id===m.id))throw Error('Invalid or duplicate living roster model');
 entries.push({id:m.id,side,ownerId,maxW:m.W,lost,initialLost:lost,characterId:m.characterId??null,removed:false,counts:ownerId===null&&!m.temporary});
 };
 for(const m of models){add(m,m.side);if(m.mounted){if(!m.mount)throw Error('Missing mounted profile');add(m.mount,m.side,m.id);}}
 let next={...enc,woundRoster:Object.fromEntries(entries.map(m=>[m.id,m])),casualties:[],pendingMountFalls:[]};
 for(const side of enc.sides){const starting=entries.filter(m=>m.side===side&&m.counts).length;next=tacticalArmyMorale(next,side,{approved:true,starting,lost:0,breakFraction:request.breakFraction?.[side]??0.5});}
 return next;
}
/* Summoned creatures are temporary roster entries, not army strength. */
function registerTacticalSummon(enc,owner,effect,profile,request={}){
 requireTacticalPhase(enc,'move');
 owner=tacticalRoundModel(enc,owner);
 if(request.approved!==true||request.placementApproved!==true||owner.removed||owner.engaged||owner.activationLost||owner.summoningDisabled||owner.side!==enc.activeSide||!enc.woundRoster||!enc.woundRoster[owner.id]||effect?.end?.battle!==enc.id||effect.payload?.firstRound!==enc.round+1||!Number.isSafeInteger(effect.end.round)||effect.end.round<=enc.round+1)throw Error('Approved active elemental manifestation and deployment roster required');
 if(owner.lastMoveEncounter===enc.id&&owner.lastMoveRound===enc.round||(enc.magicAttempts??[]).some(x=>x.round===enc.round&&x.casterId===owner.id))throw Error('Summoning replaces movement and casting');
 if((enc.tacticalSummons??[]).some(x=>x.ownerId===owner.id&&!x.expired&&!enc.woundRoster[x.id]?.removed))throw Error('Owner already has an active summon');
 const raw=summonedBloodCreature(effect,profile,tacticalEncounterClock(enc,request.minute));
 if(Object.hasOwn(enc.woundRoster,raw.id)||!['F','S','D','A','W'].every(k=>Number.isSafeInteger(raw[k])&&raw[k]>=1)||!Number.isFinite(raw.M)||raw.M<=0)throw Error('Unique complete elemental profile required');
 const model={...raw,side:owner.side,hero:false,heroicActions:[],masterOfBattle:null,renewableMight:0,renewableWill:0,spells:[],blood:[],specialRules:request.specialRulesApproved===true?raw.specialRules??[]:[],woundsLost:0};
 const entry={id:model.id,ownerId:owner.id,firstRound:effect.payload.firstRound,endRound:effect.end.round,model};
 return {ok:true,model,owner:{...owner,lastMoveEncounter:enc.id,lastMoveRound:enc.round,moved:false,movementSpent:0},encounter:{...enc,tacticalSummons:[...(enc.tacticalSummons??[]),entry],woundRoster:{...enc.woundRoster,[model.id]:{id:model.id,side:model.side,ownerId:null,maxW:model.W,lost:0,removed:false,counts:false}}}};
}
function activateTacticalSummon(enc,record,owner,rules,request,options={}){
 try{
 requireTacticalPhase(enc,'move');
 if(request.approved!==true||request.placementApproved!==true)throw Error('Approved elemental placement required');
 const result=activateBloodPower(record,rules,{id:'blood.elemental-control',action:'summon',mode:'tactical',clock:tacticalEncounterClock(enc,request.minute),phase:'activation',approved:true,validPlacement:true,forgoMovementAndCasting:true,entityId:request.entityId},options);
 if(!result.ok)return result;
 const effect=result.state.effects.find(x=>x.kind==='summon'&&x.payload?.entityId===request.entityId);
 const deployed=registerTacticalSummon(enc,owner,effect,request.profile,request);
 return {...deployed,record:{...record,bloodState:result.state}};
 }catch(error){return {ok:false,error:error.message};}
}
function expireTacticalSummons(enc){
 let next=enc;
 for(const entry of enc.tacticalSummons??[]){
 if(!entry.expired&&(enc.status==='finished'||enc.round>=entry.endRound||enc.woundRoster?.[entry.id]?.removed)){
 next=tacticalRecordCasualty(next,entry.id,'summonExpired');
 next={...next,tacticalSummons:next.tacticalSummons.map(x=>x.id===entry.id?{...x,expired:true}:x)};
 }
 }
 return next;
}
function dismissTacticalSummon(enc,owner,request){
 if(enc.status!=='active'||request.approved!==true||owner.removed||tacticalPendingDamage(enc)||(enc.pendingMagic??[]).some(x=>!x.resolved||!x.resisted&&!x.effectApplied))throw Error('Resolve pending effects before dismissal');
 const entry=(enc.tacticalSummons??[]).find(x=>x.id===request.id&&x.ownerId===owner.id&&!x.expired&&!enc.woundRoster?.[x.id]?.removed);
 if(!entry)throw Error('No active owned summon');
 const next=tacticalRecordCasualty(enc,entry.id,'summonDismissed');
 return {...next,tacticalSummons:next.tacticalSummons.map(x=>x.id===entry.id?{...x,expired:true}:x)};
}
function tacticalWoundModel(enc,model){
 const summon=(enc.tacticalSummons??[]).find(x=>x.id===model.id);
 if(summon)model={...model,...summon.model,canAct:!summon.expired&&enc.round>=summon.firstRound&&enc.round<summon.endRound,removed:!!model.removed||summon.expired||enc.round<summon.firstRound||enc.round>=summon.endRound};
 model={...tacticalFormModel(enc,model),...(enc.decayEquipment?.[model.id]??{})};
 const row=enc.woundRoster?.[model.id];
 if(!row)return model;
 if(row.maxW!==model.W&&model.W!==undefined)throw Error('Wound capacity differs from deployed profile');
 return {...model,W:row.maxW,woundsLost:row.lost,removed:row.removed||!!model.removed,...(row.fled?{fled:true}:{}),...(model.mounted&&model.mount?{mount:tacticalWoundModel(enc,model.mount)}:{})};
}
function tacticalRecordCasualty(enc,id,cause){
 const row=enc.woundRoster?.[id];
 if(!row||row.removed)return enc;
 const updated={...row,removed:true,...(cause==='fled'?{fled:true}:{})};
 let next={...enc,woundRoster:{...enc.woundRoster,[id]:updated},casualties:[...(enc.casualties??[]),{modelId:id,side:row.side,round:enc.round,cause,counts:row.counts}],pendingHeroicWounds:(enc.pendingHeroicWounds??[]).map(w=>w.modelId===id&&!w.resolved?{...w,resolved:true,saved:false,applied:true,discarded:true}:w)};
 if(row.counts){const m=next.armyMorale[row.side];next=tacticalArmyMorale(next,row.side,{approved:true,starting:m.starting,lost:m.lost+1,breakFraction:m.breakFraction});}
 if(row.ownerId&&!next.woundRoster[row.ownerId]?.removed&&cause==='wounds')next={...next,pendingMountFalls:[...(next.pendingMountFalls??[]),{riderId:row.ownerId,mountId:id,round:enc.round}]};
 if(!row.ownerId){
 const mount=Object.values(next.woundRoster).find(m=>m.ownerId===id&&!m.removed);
 if(mount)next=tacticalRecordCasualty(next,mount.id,'riderRemoved');
 next={...next,pendingMountFalls:(next.pendingMountFalls??[]).filter(x=>x.riderId!==id)};
 }
 return next;
}
function settleTacticalWound(enc,id){
 if(!enc.woundRoster)return enc;
 const w=(enc.pendingHeroicWounds??[]).find(x=>x.id===id);
 if(!w||!w.resolved||w.applied)throw Error('Wound must be resolved exactly once');
 const row=enc.woundRoster[w.modelId];
 if(!row)throw Error('Wound target not registered');
 let next={...enc,pendingHeroicWounds:enc.pendingHeroicWounds.map(x=>x.id===id?{...x,applied:true}:x)};
 if(w.saved||row.removed)return next;
 const lost=Math.min(row.maxW,row.lost+1);
 next={...next,woundRoster:{...next.woundRoster,[row.id]:{...row,lost}}};
 return lost>=row.maxW?tacticalRecordCasualty(next,row.id,'wounds'):next;
}
function tacticalRestoreWounds(enc,model,restored){
 if(!enc.woundRoster)return enc;
 const row=enc.woundRoster[model.id];
 if(!row||row.removed||!Number.isSafeInteger(restored)||restored<0||restored>row.lost)throw Error('Invalid tactical wound restoration');
 return {...enc,woundRoster:{...enc.woundRoster,[model.id]:{...row,lost:row.lost-restored}}};
}
/* Campaign consequences are settled once per named character after the encounter.
   Nonfatal injury severity and affected skills are GM-adjudicated, not automatic
   consequences of every tactical hit. Final Wound loss mandates a survival check. */
function settleTacticalInjury(enc,record,rules,request,options={}){
 try{
 if(enc.status!=='finished'||request.approved!==true||!record||record.dead||tacticalPendingDamage(enc))throw Error('Finished resolved encounter and living character required');
 const row=enc.woundRoster?.[request.modelId];
 if(!row||!row.counts||row.ownerId||request.characterMappingApproved!==true||row.characterId!=null&&row.characterId!==record.id)throw Error('Approved permanent character deployment required');
 const done=record.tacticalInjurySettlements??[];
 if(done.some(x=>x.encounterId===enc.id))throw Error('Encounter injury already settled');
 const year=request.year;
 if(!Number.isInteger(year)||year<1||year<=(record.lastMortalityYear??0))throw Error('Valid campaign year required');
 const casualty=(enc.casualties??[]).find(x=>x.modelId===row.id&&x.cause==='wounds');
 const mortal=!!casualty&&row.lost>=row.maxW;
 if(row.removed&&!mortal&&!row.fled)throw Error('Unclassified removal requires GM adjudication');
 const existing=record.injuries??[];
 if(existing.some(i=>i.level==='mortal'||i.level==='dead'))throw Error('Resolve existing mortal injury first');
 const newLoss=Math.max(0,row.lost-(row.initialLost??0));
 const level=mortal?'mortal':'none';
 if(!['none','moderate','serious','mortal'].includes(level)||!mortal&&level==='mortal'||!mortal&&newLoss===0&&level!=='none')throw Error('GM must classify surviving wounds or confirm no lasting injury');
 let injury=null,recovery=null,next={...record};
 if(level!=='none'){
 if(typeof request.description!=='string'||!request.description.trim()||!Array.isArray(request.skills)||!request.skills.length||request.skills.some(k=>!rules.skills.some(s=>s.name===k)))throw Error('Injury description and recognised affected skills required');
 injury={...mortalWound(JSON.stringify(['battle',enc.id,row.id]),request.skills,request.description,request.injuryType??null),level};
 if(mortal){
 const x=evaluate(record,rules,options);
 if(x.errors.length)throw Error('Invalid character for survival: '+x.errors.join('; '));
 recovery=resolveInjury(injury,x.attributes.CON,request.roll,{kind:'immediate',care:request.care,flawDescription:request.flawDescription});
 injury=recovery.injury;
 }
 next={...next,injuries:[...existing,injury],dead:recovery?.dead===true};
 next=recordMortalityWounds(next,year,[...existing,{...injury,level}]);
 }
 if(!next.dead){const max=evaluate(next,rules,options).profile.W;next={...next,currentWounds:mortal?1:Math.min(max,Math.max(0,row.maxW-row.lost))};}else next={...next,currentWounds:0};
 const spent=enc.heroicSpent?.[row.id]??{};if(!next.dead&&!(next.tacticalWillSettlements??[]).includes(enc.id)){const prior=personalWillState(next,evaluate(next,rules,options).profile.Will,enc.day);next={...next,willState:{version:1,day:enc.day,spent:prior.spent+(spent.Will??0),lastRestDay:prior.lastRestDay},tacticalWillSettlements:[...(next.tacticalWillSettlements??[]),enc.id]};}next={...next,carriedHeroicSpent:{Might:(record.carriedHeroicSpent?.Might??0)+(spent.Might??0),Fate:(record.carriedHeroicSpent?.Fate??0)+(spent.Fate??0)}};
 const settlement={encounterId:enc.id,modelId:row.id,year,woundsLost:row.lost,newLoss,mortal,level:injury?.level??'none',fled:!!row.fled};
 return {ok:true,record:{...next,tacticalInjurySettlements:[...done,settlement]},settlement,injury,recovery};
 }catch(error){return {ok:false,error:error.message};}
}
function tacticalPendingDamage(enc){
 return (enc.pendingHeroicWounds??[]).some(w=>!w.resolved||!!enc.woundRoster&&!w.applied)||(enc.pendingMountFalls??[]).length>0||(enc.pendingDecay??[]).some(d=>!d.resolved);
}


/* Foresight is a limited Crowns adaptation, not a permanent Priority modifier. */
function tacticalForesight(enc,model,request){
 try{
 requireTacticalPhase(enc,'priority');
 model=tacticalWoundModel(enc,model);
 if(request.approved!==true||model.removed||!tacticalHasRule(model,'Foresight')||!enc.sides.includes(model.side)||enc.priority!==null||!Array.isArray(enc.priorityRolls)||enc.priorityRolls.length!==2||!Number.isInteger(request.roll)||request.roll<1||request.roll>6)throw Error('Eligible Priority reroll required');
 if((enc.foresightUses??[]).some(x=>x.side===model.side))throw Error('Foresight already used by side this battle');
 const rolls=[...enc.priorityRolls];rolls[enc.sides.indexOf(model.side)]=request.roll;
 return {ok:true,encounter:{...tacticalPriorityRoll({...enc,chooser:null},rolls),foresightUses:[...(enc.foresightUses??[]),{side:model.side,modelId:model.id,round:enc.round}]}};
 }catch(error){return {ok:false,error:error.message};}
}


/* Decay is declared in place of Strikes and settled before the next engagement.
   The daily use is committed even when the target resists. */
function resolveTacticalDecay(enc,record,attacker,target,rules,request,options={}){
 try{
 requireTacticalPhase(enc,'fight');
 const d=(enc.pendingDecay??[]).find(x=>x.id===request.id&&!x.resolved);
 if(request.approved!==true||!d||d.attackerId!==attacker.id||d.targetId!==target.id)throw Error('No pending Touch of Decay');
 if(request.cancel===true){if(typeof request.reason!=='string'||!request.reason.trim())throw Error('GM cancellation reason required');return {ok:true,cancelled:true,record,target:tacticalWoundModel(enc,target),encounter:{...enc,pendingDecay:enc.pendingDecay.map(x=>x.id===d.id?{...x,resolved:true,cancelled:true,reason:request.reason}:x)}};}
 target=tacticalWoundModel(enc,target);
 const item=target.equipmentInstances?.find(i=>i.id===d.item.id);
 if(!item||item.destroyed||item.kind!==d.item.kind)throw Error('Original eligible equipment required');
 const rolls=request.rolls??[],freeRolls=request.freeRolls??[];
 if(!Array.isArray(rolls)||!Array.isArray(freeRolls)||freeRolls.length>(tacticalHasRule(target,'Resistant to Magic')?1:0))throw Error('Invalid resistance dice');
 let next=spendTacticalWill(enc,target,rolls.length,false);
 const dice=tacticalMagicDice(next,target,[...rolls,...freeRolls],request.might??[]);
 next=dice.encounter;
 const resisted=dice.highest>=4;
 const result=activateBloodPower(record,rules,{id:'blood.touch-of-decay',mode:'tactical',clock:tacticalEncounterClock(enc,request.minute),phase:'afterDuel',approved:true,wonDuel:true,engagedTarget:true,forgoAllStrikes:true,item,resisted},options);
 if(!result.ok)return result;
 const equipmentInstances=applyEquipmentDecay(target.equipmentInstances,item.id,resisted);
 const destroyed=!resisted;
 const patch=destroyed?(item.kind==='shield'?{shield:false,D:Math.max(1,target.D-(item.defenceBonus??1))}:item.kind==='armour'?{D:Math.max(1,target.D-(item.defenceBonus??1))}:item.slot==='ranged'?{rangedWeapon:null}:item.slot==='melee'?{meleeWeapon:null}:item.id===target.rangedWeapon&&item.id!==target.meleeWeapon?{rangedWeapon:null}:item.id===target.meleeWeapon&&item.id!==target.rangedWeapon?{meleeWeapon:null}:{}):{};
 const equipmentPatch={...(next.decayEquipment?.[target.id]??{}),...patch,equipmentInstances};
 return {ok:true,resisted,record:{...record,bloodState:result.state},target:{...target,...equipmentPatch},encounter:{...next,decayEquipment:{...(next.decayEquipment??{}),[target.id]:equipmentPatch},pendingDecay:next.pendingDecay.map(x=>x.id===d.id?{...x,resolved:true,resisted,used:true,day:enc.day}:x)}};
 }catch(error){return {ok:false,error:error.message};}
}

function recoverTacticalWounds(record,rules,request,options={}){
 const x=evaluate(record,rules,options), max=x.profile.W;
 if(record.dead||injuryModifiers(record.injuries??[],'').blocked||request.approved!==true||request.inCombat!==false)throw Error('Approved living character outside combat required');
 const current=Math.min(max,record.currentWounds??max);
 if(request.kind==='weekly'){
 if(!Number.isSafeInteger(request.week)||request.week<1||request.week<=(record.lastWoundRecoveryWeek??0)||request.fullWeekRest!==true)throw Error('Unique full recovery week required');
 const check=resolveD20(x.attributes.CON,request.roll), amount=check.outcome==='critical'?2:check.outcome==='success'?1:0;
 return {check,record:{...record,lastWoundRecoveryWeek:request.week,currentWounds:Math.min(max,current+amount)}};
 }
 throw Error('Unknown recovery kind');
}
function prepareTacticalDeployment(record,rules,identity,options={}){
 const a=tacticalProfileAudit(record,rules,options);
 if(!a.readyForFootProfile)throw Error(a.issues.join('; '));
 const current=Math.min(a.profile.W,record.currentWounds??a.profile.W);
 if(!Number.isInteger(current)||current<1)throw Error('Living deployable character requires at least one Wound');
 return {...identity,...a.profile,characterId:record.id??identity.characterId,hero:a.hero,heroicActions:a.heroicActions,renewableMight:a.renewableMight,renewableWill:a.renewableWill,castingMastery:a.castingMastery,masterOfBattle:a.masterOfBattle,specialRules:a.specialRules,blood:a.blood,spells:a.spells,meleeWeapon:a.meleeWeapon,rangedWeapon:a.rangedWeapon,shield:a.shield,woundsLost:a.profile.W-current,carriedHeroicSpent:record.carriedHeroicSpent??{},willState:record.willState??{}};
}
function administerFirstAid(healer,patient,rules,request,options={}){
 if(request.approved!==true||request.inCombat!==false||request.timeAvailable!==true||healer.dead||patient.dead||injuryModifiers(healer.injuries??[],'').blocked||injuryModifiers(patient.injuries??[],'').blocked)throw Error('Living participants and approved time outside combat required');
 const max=evaluate(patient,rules,options.patient??{}).profile.W,current=Math.min(max,patient.currentWounds??max);
 if(current>=max)throw Error('No missing tactical Wound');
 const id=request.woundId;if(typeof id!=='string'||!id.trim()||(patient.firstAidAttempts??[]).includes(id))throw Error('Unique untreated wound required');
 const self=healer===patient||healer.id!=null&&healer.id===patient.id;
 const check=resolveSkill(healer,rules,'First Aid',request.roll,self?-10:0,options.healer??{});
 if(check.validationErrors.length)throw Error(check.validationErrors.join('; '));
 const delta=check.outcome==='critical'?1:check.outcome==='fumble'?-1:0;
 const remaining=Math.max(0,Math.min(max,current+delta));
 const record={...patient,currentWounds:remaining,firstAidAttempts:[...(patient.firstAidAttempts??[]),id]};
 if(remaining===0){record.injuries=[...(patient.injuries??[]),mortalWound('first-aid:'+id,['Endurance'],'First Aid complication','systemic')];}
 return {record,check,stabilised:['success','critical'].includes(check.outcome),requiresImmediateCheck:remaining===0};
}
function administerMedicine(healer,patient,rules,request,options={}){
 if(request.approved!==true||request.inCombat!==false||request.timeAvailable!==true||patient.dead)throw Error('Approved medical care outside combat required');
 const injury=(patient.injuries??[]).find(i=>i.id===request.injuryId);
 if(!injury||!['moderate','serious','mortal'].includes(injury.level))throw Error('Active injury required');
 const immediate=injury.level==='mortal',stamp=immediate?'immediate':(request.year-1)*4+request.season;
 if(!immediate&&(!Number.isInteger(request.year)||request.year<1||!Number.isInteger(request.season)||request.season<1||request.season>4||stamp<=(injury.lastSeason??0)))throw Error('Upcoming recovery season required');
 const key=JSON.stringify([injury.id,stamp]);
 if((patient.medicalCare??[]).some(c=>c.key===key))throw Error('Treatment already attempted for this recovery');
 const check=resolveSkill(healer,rules,'Medicine',request.roll,0,options.healer??{});
 if(check.validationErrors.length)throw Error(check.validationErrors.join('; '));
 const bonus=check.outcome==='critical'?10:check.outcome==='success'?5:0;
 return {check,bonus,record:{...patient,medicalCare:[...(patient.medicalCare??[]),{key,bonus}]}};
}
function resolveCharacterInjury(record,rules,request,options={}){
 if(record.dead||request.approved!==true)throw Error('Approved living character required');
 const injury=(record.injuries??[]).find(i=>i.id===request.injuryId);
 if(!injury)throw Error('Unknown injury');
 const x=evaluate(record,rules,options);
 const key=JSON.stringify([injury.id,injury.level==='mortal'?'immediate':(request.year-1)*4+request.season]);
 const medical=(record.medicalCare??[]).find(c=>c.key===key)?.bonus??0;
 const care={medical,magic:request.care?.magic??0,approved:request.care?.magic?request.care.approved===true:true};
 const result=resolveInjury(injury,x.attributes.CON,request.roll,{...request,care});
 let next={...record,injuries:record.injuries.map(i=>i.id===injury.id?result.injury:i),dead:result.dead,medicalCare:(record.medicalCare??[]).filter(c=>c.key!==key)};
 const max=evaluate(next,rules,options).profile.W;
 next.currentWounds=result.dead||result.requiresImmediateCheck?0:injury.level==='mortal'?1:Math.min(record.currentWounds??x.profile.W,max);
 return {...result,record:next};
}
function resolveMonthlyRecovery(record,rules,request,options={}){
 if(request.approved!==true||request.inCombat!==false||!Number.isSafeInteger(request.month)||request.month<1||request.month<=(record.lastRecoveryMonth??0)||!Array.isArray(request.weeks)||request.weeks.length>4)throw Error('Approved unique monthly recovery required');
 if(record.dead||injuryModifiers(record.injuries??[],'').blocked)throw Error('Resolve mortal injury before recovery');
 let next=record;const checks=[];
 for(const w of request.weeks){
 const result=recoverTacticalWounds(next,rules,{...w,kind:'weekly',approved:true,inCombat:false},options);next=result.record;checks.push(result.check);
 }
 return {record:{...next,lastRecoveryMonth:request.month},checks};
}
function replenishAdventureResources(record,rules,request,options={}){
 if(request.approved!==true||request.adventureEnded!==true||request.fullRest!==true||request.inEncounter!==false||record.dead||injuryModifiers(record.injuries??[],'').blocked||!Number.isSafeInteger(request.day)||request.day<1||request.day<=(record.lastAdventureRestDay??0)||request.day<(record.willState?.day??0))throw Error('Approved rest after completed adventure required');
 return {...record,carriedHeroicSpent:{Might:0,Fate:0},willState:{version:1,day:request.day,spent:0,lastRestDay:request.day},lastAdventureRestDay:request.day};
}
function settleCampaignSeason(record,rules,request,options={}){
 if(record.dead||request.approved!==true||injuryModifiers(record.injuries??[],'').blocked)throw Error('Approved living character required');
 const {year,season}=request,stamp=(year-1)*4+season;
 if(!Number.isInteger(year)||year<1||!Number.isInteger(season)||season<1||season>4||stamp<=(record.lastDevelopmentSeason??0))throw Error('Unique season required');
 if((record.lastRecoveryMonth??0)<stamp*3)throw Error('Complete monthly recovery first');
 const result=seasonalDevelopment([{...request,completed:true}],{...options,character:record,characterId:record.id});
 if(result.errors.length)throw Error(result.errors.join('; '));
 const award=result.awards[0];return {award,record:{...record,lastDevelopmentSeason:stamp,earnedCampaignDP:(record.earnedCampaignDP??0)+award.dp,developmentHistory:[...(record.developmentHistory??[]),{...award,year,season,activity:request.activity,fullRest:request.activity==='recovery'}]}};
}
function settleCampaignYear(record,rules,request,options={}){
 if(record.dead||request.approved!==true||injuryModifiers(record.injuries??[],'').blocked)throw Error('Approved living character required');
 const year=request.year;if(!Number.isInteger(year)||year<1||year<=(record.lastCampaignYear??0)||(record.lastDevelopmentSeason??0)<year*4||(record.lastRecoveryMonth??0)<year*12)throw Error('Complete unique year-end development and recovery first');
 if((record.injuries??[]).some(i=>['moderate','serious'].includes(i.level)&&(i.lastSeason??0)<year*4))throw Error('Complete seasonal injury checks first');
 const personality=annualPersonality(record,request.personalityChecks??[]);if(personality.errors.length)throw Error(personality.errors.join('; '));
 const mortality=naturalMortality(record,rules,request.roll,{year,season:4,characterOptions:options});
 const next={...mortality.record,traits:personality.traits,passions:personality.passions,lastCampaignYear:year};
 if(!next.dead)next.age=Number(record.age??18)+1;else next.currentWounds=0;
 return {record:next,mortality:{required:mortality.required,dead:mortality.dead,outcome:mortality.outcome??null,target:mortality.target??null},personality:personality.changes};
}
function purchaseCampaignAdvancement(record,rules,request,options={}){
 if(record.dead||request.approved!==true||injuryModifiers(record.injuries??[],'').blocked)throw Error('Approved living character required');
 if(options.phase!=='developedPlayer'&&!record.renewal)throw Error('Lock a developed character ledger before purchases');
 const before=evaluate(record,rules,options);
 if(before.errors.length)throw Error(before.errors.join('; '));
 const next={...record},name=request.name;
 if(request.kind==='skill'||request.kind==='art'){
 const field=request.kind==='skill'?'skills':'arts',old=record[field]?.[name]??0;
 if(!Number.isInteger(request.rating)||request.rating<=old||request.rating>30)throw Error('Purchase must increase rating');
 next[field]={...record[field],[name]:request.rating};
 }else if(request.kind==='talent'){
 if((record.talents??[]).includes(name)||!rules.talents.some(t=>t.name===name&&!['Virtue','Flaw'].includes(t.category)&&Number.isFinite(t.dp)))throw Error('New priced talent required');
 if(name==='Mastered Spell')throw Error('Use spell mastery purchase');
 next.talents=[...(record.talents??[]),name];
 }else if(request.kind==='spell'){
 if(record.tradition!=='arcane'||(record.spells??[]).includes(name)||!rules.rules.some(t=>t.id===name&&t.id.startsWith('spell.'))||request.knowledgeApproved!==true)throw Error('New accessible arcane spell required');
 next.spells=[...(record.spells??[]),name];
 }else if(request.kind==='mastery'){
 if((record.masteredSpells??[]).includes(name))throw Error('Spell already mastered');
 next.masteredSpells=[...(record.masteredSpells??[]),name];
 }else throw Error('Unknown purchase type');
 const after=evaluate(next,rules,options);
 if(after.errors.length)throw Error(after.errors.join('; '));
 if(request.kind==='talent'&&!after.active.includes(name))throw Error('Permanent talent prerequisites or milestone not satisfied');
 if(request.kind==='spell'&&!after.spells.some(t=>t.id===name))throw Error('Permanent spell prerequisites not satisfied');
 const cost=after.dp.total-before.dp.total;
 if(cost<0||cost>before.dp.remaining)throw Error('Insufficient earned DP');
 return {cost,remaining:after.dp.remaining,record:{...next,advancementHistory:[...(record.advancementHistory??[]),{kind:request.kind,name,rating:request.rating??null,cost}]}};
}
function awardCampaignVirtue(record,rules,request,options={}){
 if(record.dead||record.renewal||request.approved!==true||options.phase!=='developedPlayer'||typeof request.reason!=='string'||!request.reason.trim())throw Error('Approved developed character and narrative reason required; renewed foundation is locked');
 const before=evaluate(record,rules,options);if(before.errors.length)throw Error(before.errors.join('; '));
 const t=rules.talents.find(t=>t.name===request.name&&['Virtue','Flaw'].includes(t.category));if(!t)throw Error('Unknown Virtue or Flaw');
 const key=t.name+'|'+(request.target??'');
 if([...(record.virtues??[]),...(record.narrativeTraits??[])].some(v=>v.name+'|'+(v.target??'')===key))throw Error('Already recorded');
 const event={name:t.name,target:request.target??'',reason:request.reason,dp:0};
 let next={...record},op={...options};
 if(Number.isFinite(t.dp)){next.virtues=[...(record.virtues??[]),{name:t.name,target:event.target}];op.awardedVirtues=[...(options.awardedVirtues??[]),key];}
 else next.narrativeTraits=[...(record.narrativeTraits??[]),event];
 const after=evaluate(next,rules,op);if(after.errors.length)throw Error(after.errors.join('; '));if(after.dp.total!==before.dp.total)throw Error('Narrative award must not change DP');
 return {record:{...next,narrativeAwardHistory:[...(record.narrativeAwardHistory??[]),event]},options:op,event};
}
function recordBloodlineEvent(record,rules,request,options={}){
 if(record.dead||record.renewal||options.phase!=='developedPlayer'||request.approved!==true||!['bloodtheft','investiture','inheritance'].includes(request.kind)||typeof request.id!=='string'||!request.id.trim()||typeof request.reason!=='string'||!request.reason.trim())throw Error('Approved developed character and resolved bloodline event required');
 const before=evaluate(record,rules,options);if(before.errors.length)throw Error(before.errors.join('; '));
 const old=record.attributes?.BLD??0,n=request.rating;
 if(!Number.isSafeInteger(n)||n<0||n===old||(record.bloodlineHistory??[]).some(e=>e.id===request.id))throw Error('Unique event and changed nonnegative bloodline required');
 if(request.kind==='bloodtheft'&&n<=old)throw Error('Bloodtheft must increase recipient bloodline');
 const derivation=record.derivation||request.derivation;
 if(n===0)throw Error('Total divestiture requires separate adjudication');
 if(record.derivation&&request.derivation&&record.derivation!==request.derivation)throw Error('Derivation change requires separate adjudication');
 const op={...options,initialBLD:options.initialBLD??old};
 const event={id:request.id,kind:request.kind,before:old,after:n,approved:true,reason:request.reason};
 const next={...record,attributes:{...record.attributes,BLD:n},derivation,bloodlineHistory:[...(record.bloodlineHistory??[]),event]};
 const after=evaluate(next,rules,op);if(after.errors.length)throw Error(after.errors.join('; '));if(after.dp.total!==before.dp.total)throw Error('Bloodline event must not change purchased DP');
 return {record:next,options:op,event};
}
function calculateBloodlineTransfer(recipientBLD,donorBLD,kind){
 if(![recipientBLD,donorBLD].every(n=>Number.isSafeInteger(n)&&n>=0&&n<=1000000)||donorBLD<1||!['bloodtheft','investiture','inheritance'].includes(kind))throw Error('Valid bloodline scores and transfer type required');
 let base=recipientBLD,essence=5*donorBLD;
 if(kind!=='bloodtheft'){if(!recipientBLD)return {rating:donorBLD,base:donorBLD,essence:0,spent:0,remainder:0};base=Math.max(recipientBLD,donorBLD);essence=5*Math.min(recipientBLD,donorBLD);}
 else if(!recipientBLD){base=Math.min(5,Math.max(1,Math.floor(donorBLD/2)));let rating=base,remaining=essence;while(rating<Math.max(1,donorBLD-1)&&remaining>=2*rating){remaining-=2*rating;rating++;}return {rating,base,essence,spent:essence-remaining,remainder:remaining};}
 let rating=base,remaining=essence;while(remaining>=rating+1){remaining-=rating+1;rating++;}
 return {rating,base,essence,spent:essence-remaining,remainder:remaining};
}
function settleBloodlineTransfer(donor,recipient,rules,request,options={}){
 if(request.approved!==true||!donor.id||!recipient.id||donor.id===recipient.id||recipient.dead||!request.id||!['bloodtheft','investiture','inheritance'].includes(request.kind))throw Error('Approved distinct donor and recipient required');
 if((donor.bloodlineTransfers??[]).some(e=>e.id===request.id)||(recipient.bloodlineTransfers??[]).some(e=>e.id===request.id))throw Error('Transfer already settled');
 const d=donor.attributes?.BLD??0,r=recipient.attributes?.BLD??0;
 if(d<1||donor.bloodlineTransferred)throw Error('Donor has no transferable bloodline');
 if(request.kind==='bloodtheft'&&(!donor.dead||request.qualifyingDeath!==true))throw Error('Confirmed qualifying bloodtheft death required');
 if(request.kind==='inheritance'&&(!donor.dead||request.heirApproved!==true))throw Error('Confirmed deceased donor and blood heir required');
 if(request.kind==='investiture'&&(donor.dead||request.ceremonyApproved!==true||request.consentApproved!==true))throw Error('Approved living donor and investiture ceremony required');
 if(request.kind==='bloodtheft'&&!r&&request.manifestationApproved!==true)throw Error('GM must resolve unblooded manifestation first');
 const domination=resolveBloodlineDomination(recipient,donor,request);
 const calc=calculateBloodlineTransfer(r,d,request.kind);
 let nextRecipient=recipient,recipientOptions=options.recipient??{};
 if(calc.rating!==r){const result=recordBloodlineEvent(recipient,rules,{approved:true,id:request.id,kind:request.kind,rating:calc.rating,derivation:recipient.derivation||donor.derivation,reason:request.reason||'Approved divine inheritance event'},recipientOptions);nextRecipient=result.record;recipientOptions=result.options;}
 if(domination.changed){
 const lost=(nextRecipient.bloodPowers??[]).filter(p=>!bloodDerivationEligible(rules.blood.find(b=>b.id===p.id),p.tier,domination.derivation,recipientOptions.approvedBloodPowers??[]));
 if(lost.some(p=>p.id==='blood.long-life'))throw Error('Resolve Long Life manifestation history before derivation change');
 nextRecipient={...nextRecipient,derivation:domination.derivation,bloodPowers:(nextRecipient.bloodPowers??[]).filter(p=>!lost.includes(p)),divestedBloodPowers:[...(nextRecipient.divestedBloodPowers??[]),...lost],derivationHistory:[...(nextRecipient.derivationHistory??[]),{id:request.id,before:recipient.derivation,after:domination.derivation,lost}]};
 }
 const corruption=resolveAzraiCorruption(nextRecipient,rules,{id:request.id,previousBLD:r,roll:request.corruptionRoll},recipientOptions);nextRecipient=corruption.record;
 const event={id:request.id,kind:request.kind,donorId:donor.id,recipientId:recipient.id,donorBLD:d,recipientBefore:r,recipientAfter:calc.rating,domination,corruption:corruption.check};
 // Keep historical donor rating for deceased records; transferred essence cannot be claimed twice.
 let nextDonor={...donor,bloodlineTransferred:true,bloodlineTransfers:[...(donor.bloodlineTransfers??[]),event]};
 let donorOptions=options.donor??{};
 if(request.kind==='investiture'){
 if(donor.renewal||donorOptions.phase!=='developedPlayer')throw Error('Living donor requires locked developed ledger');
 const history={id:request.id,kind:'investiture',before:d,after:0,approved:true,reason:'Complete divestiture'};
 donorOptions={...donorOptions,initialBLD:donorOptions.initialBLD??d};
 nextDonor={...nextDonor,attributes:{...donor.attributes,BLD:0},derivation:undefined,mode:donor.mode==='blooded'?'retainer':donor.mode,bloodPowers:[],bloodlineHistory:[...(donor.bloodlineHistory??[]),history],divestedBloodPowers:[...(donor.divestedBloodPowers??[]),...(donor.bloodPowers??[])]};
 }
 return {donor:nextDonor,recipient:{...nextRecipient,bloodlineTransfers:[...(recipient.bloodlineTransfers??[]),event]},donorOptions,recipientOptions,calculation:calc,event,domination,corruption:corruption.check};
}
function resolveBloodlineDomination(recipient,donor,request){
 const r=recipient.attributes?.BLD??0,d=donor.attributes?.BLD??0;
 const derivation=recipient.derivation||donor.derivation;
 if(!r||d<=r||recipient.derivation===donor.derivation)return {required:false,changed:false,derivation};
 const result=opposedD20({rating:r,roll:request.recipientRoll,modifier:donor.derivation==='Azrai'?0:10},{rating:d,roll:request.donorRoll});
 const changed=result.winner==='right';
 return {required:true,changed,derivation:changed?donor.derivation:derivation,result};
}
function resolveAzraiCorruption(record,rules,request,options={}){
 const bld=record.attributes?.BLD??0;
 if(record.derivation!=='Azrai'||bld<20||bld<=request.previousBLD)return {record,check:null};
 const check=resolveSkill(record,rules,'Discipline',request.roll,-(bld-20),options);
 if(check.validationErrors.length)throw Error(check.validationErrors.join('; '));
 const mark=['failure','fumble'].includes(check.outcome);
 const event={id:request.id,bld,outcome:check.outcome,mark,consequenceRequired:check.outcome==='fumble'};
 return {record:{...record,corruptionHistory:[...(record.corruptionHistory??[]),event],corruptionMarks:(record.corruptionMarks??0)+Number(mark)},check:event};
}

// Campaign domain ledger. Financial balances belong to the domain, not to
// personal equipment; ownership of individual assets is explicit.
function validateDomainLedger(world){
 if(!world||!Array.isArray(world.domains)||!Array.isArray(world.assets))throw Error('Domain and asset arrays required');
 const ids=new Set(),assets=new Set();
 for(const d of world.domains){
 if(typeof d.id!=='string'||!d.id.trim()||ids.has(d.id)||typeof d.regentId!=='string'||!d.regentId.trim()||!Number.isSafeInteger(d.RP)||d.RP<0||!Number.isFinite(d.GB)||d.GB<0)throw Error('Invalid domain ledger entry');
 ids.add(d.id);
 }
 for(const a of world.assets){
 if(typeof a.id!=='string'||!a.id.trim()||assets.has(a.id)||!ids.has(a.domainId)||!['province','law','guild','temple','source','tradeRoute','facility','estate','title','army','navy','construction','artefact','spyNetwork','fortification'].includes(a.kind))throw Error('Invalid or duplicate domain asset');
 assets.add(a.id);
 if(['province','law','guild','temple','source'].includes(a.kind)&&(!Number.isSafeInteger(a.level)||a.level<0||!a.provinceId))throw Error('Holding requires province and nonnegative level');
 }
 const provinceIds=new Set();
 for(const a of world.assets.filter(a=>a.kind==='province')){if(provinceIds.has(a.provinceId))throw Error('Province ownership must be unique');provinceIds.add(a.provinceId);}
 return true;
}
function settleDomainSuccession(world,characters,request){
 validateDomainLedger(world);
 if(request.approved!==true||typeof request.id!=='string'||!request.id.trim()||!['death','abdication','politicalSettlement'].includes(request.kind)||!Array.isArray(characters))throw Error('Approved succession event required');
 if((world.successionHistory??[]).some(e=>e.id===request.id))throw Error('Succession already settled');
 const source=world.domains.find(d=>d.id===request.domainId),outgoing=characters.find(c=>c.id===source?.regentId);
 if(!source||!outgoing)throw Error('Outgoing regent required');
 if(request.kind==='death'&&!outgoing.dead||request.kind==='abdication'&&(outgoing.dead||request.consentApproved!==true)||request.kind==='politicalSettlement'&&request.claimApproved!==true)throw Error('Succession trigger not established');
 const incoming=characters.find(c=>c.id===request.successorId);
 if(!incoming||incoming.dead||incoming.id===outgoing.id)throw Error('Living successor required');
 if(request.claimApproved!==true)throw Error('GM must approve political claim');
 // Assets and funds remain with the institution by default; separate
 // inheritance is explicit, transfers to another existing domain.
 const moves=request.assetMoves??[],funds=request.fundMoves??[];
 if(!Array.isArray(moves)||!Array.isArray(funds))throw Error('Invalid succession allocations');
 const moved=new Set();const nextAssets=world.assets.map(a=>({...a}));
 const nextDomains=world.domains.map(d=>({...d}));
 const nextSource=nextDomains.find(d=>d.id===source.id);
 nextSource.regentId=incoming.id;
 for(const move of moves){
 const a=nextAssets.find(x=>x.id===move.assetId&&x.domainId===source.id),target=nextDomains.find(d=>d.id===move.toDomainId);
 if(!a||!target||target.id===source.id||moved.has(a.id)||!characters.some(c=>c.id===target.regentId&&!c.dead))throw Error('Invalid or duplicate asset allocation');
 moved.add(a.id);a.domainId=target.id;
 }
 for(const move of funds){
 const target=nextDomains.find(d=>d.id===move.toDomainId);
 const rp=move.RP??0,gb=move.GB??0;
 if(!target||target.id===source.id||!characters.some(c=>c.id===target.regentId&&!c.dead)||!Number.isSafeInteger(rp)||rp<0||!Number.isFinite(gb)||gb<0||rp>nextSource.RP||gb>nextSource.GB)throw Error('Invalid inheritance allocation or insufficient reserve');
 nextSource.RP-=rp;nextSource.GB-=gb;target.RP+=rp;target.GB+=gb;
 }
 const event={id:request.id,kind:request.kind,domainId:source.id,outgoingId:outgoing.id,successorId:incoming.id,assetMoves:moves.map(m=>({...m})),fundMoves:funds.map(m=>({...m})),reason:request.reason??''};
 const next={...world,domains:nextDomains,assets:nextAssets,successionHistory:[...(world.successionHistory??[]),event]};
 validateDomainLedger(next);return {world:next,event};
}
function collectDomainRegency(world,characters,request){
 validateDomainLedger(world);
 if(request.approved!==true||!Number.isSafeInteger(request.month)||request.month<1)throw Error('Approved campaign month required');
 const domain=world.domains.find(d=>d.id===request.domainId),regent=characters.find(c=>c.id===domain?.regentId);
 if(!domain||!regent||regent.dead||injuryModifiers(regent.injuries??[],'').blocked)throw Error('Eligible living regent required');
 if(request.month<=(domain.lastRegencyMonth??0))throw Error('Month already collected or out of order');
 // Eligible income is an approved assessment until domain economics
 // is fully implemented. No automatic holding eligibility is inferred.
 const income=request.eligibleIncome,bld=regent.attributes?.BLD??0;
 if(!Number.isSafeInteger(income)||income<0||!Number.isSafeInteger(bld)||bld<0)throw Error('Nonnegative eligible RP income and BLD required');
 const collected=Math.min(bld,income),cap=5*bld,retained=Math.min(cap,domain.RP+collected),overflow=domain.RP+collected-retained;
 const event={domainId:domain.id,month:request.month,regentId:regent.id,bld,income,collected,cap,overflow};
 const next={...world,domains:world.domains.map(d=>d.id===domain.id?{...d,RP:retained,lastRegencyMonth:request.month}:d),regencyHistory:[...(world.regencyHistory??[]),event]};
 return {world:next,event};
}
const domainIncomeFactors={province:1,law:1/3,guild:2/3,temple:2/3,source:0,tradeRoute:1};
const domainRegencySkills={province:['Diplomacy','Strategy'],law:['Leadership','Battle'],guild:['Commerce','Intrigue','Craft','Diplomacy','Profession','Folk Ken','Intimidation','Finance'],temple:['Theology','Leadership'],source:['Arcane Lore','Mebhaighl Lore']};
function domainAssetMaintenance(asset,rules){
 const valid=(v,label)=>{if(!Number.isFinite(v)||v<0)throw Error('Invalid '+label);return v};
 if(asset.maintenanceGBPerSeason!==undefined)return valid(asset.maintenanceGBPerSeason,'maintenance override');
 if(asset.kind==='army'&&asset.musterGB!==undefined)return valid(asset.musterGB,'muster cost')/(asset.garrisonedAtHome===true?4:2);
 if(asset.kind==='navy'&&asset.buildGB!==undefined)return valid(asset.buildGB,'naval build cost')/(asset.dockedFriendly===true?24:12);
 if(asset.kind==='facility'&&asset.facilityKind!==undefined){
 const tier=rules.rules.find(r=>r.id===asset.facilityKind)?.tiers?.find(t=>t.tier===asset.tier);
 if(!tier)throw Error('Unknown facility maintenance tier');
 return valid(tier.upkeepGB,'annual facility upkeep')/4;
 }
 if(['province','law','guild','temple','source','tradeRoute'].includes(asset.kind))return 0;
 return asset.buildGB===undefined?0:valid(asset.buildGB,'construction cost')/12;
}
function assessDomainEconomy(world,record,rules,request,options={}){
 validateDomainLedger(world);
 const d=world.domains.find(z=>z.id===request.domainId);
 if(!d||d.regentId!==record.id||record.dead||request.approved!==true||!Number.isSafeInteger(request.month)||request.month<1)throw Error('Approved domain and living regent required');
 const x=evaluate(record,rules,options);if(x.errors.length||!x.combatEligible)throw Error('Invalid or incapacitated regent');
 const skills=x.tacticalSkills??x.skills,magic=magicEligibility(record,rules,options),bld=record.attributes?.BLD??0;
 const round=n=>Math.round(n*1e9)/1e9;
 const rates=Object.fromEntries(Object.entries(domainRegencySkills).map(([k,names])=>{const rating=names.reduce((sum,n)=>sum+(skills[n]??0),0)/names.length;const fraction=k==='source'&&!magic.battlefieldRitualPotential||k==='temple'&&magic.path!=='priest'?0:Math.max(0,Math.min(1,(rating-5)/5));return [k,{rating,fraction}];}));
 let gross=0,potential=0,upkeep=0;const lines=[];
 for(const a of world.assets.filter(a=>a.domainId===d.id)){
 const endpoints=a.endpointIds?.map(id=>world.assets.find(z=>z.id===id));const routeValid=!endpoints||endpoints.every(g=>g&&g.kind==='guild'&&g.level>0&&!g.contested&&!g.occupied);
 const active=a.active!==false&&!a.contested&&!a.occupied&&routeValid,level=endpoints?(endpoints[a.routeSide]?.level??0)/2:a.level??0,tax=a.kind==='province'?a.taxModifier??0:0;
 if(!Number.isFinite(tax)||Math.abs(tax)>level/2||!Number.isFinite(level)||level<0)throw Error('Invalid asset level or taxation');
 const gb=active?Math.max(0,level*(domainIncomeFactors[a.kind]??0)*(a.kind==='province'?(taxPolicies[a.taxPolicy??'moderate']?.income??1):1)+tax)/3:0;
 const rp=active?level*(rates[a.kind]?.fraction??0)/3:0;
 const maintenance=domainAssetMaintenance(a,rules);if(!Number.isFinite(maintenance)||maintenance<0)throw Error('Invalid asset maintenance');
 gross+=gb;potential+=rp;upkeep+=maintenance/3;lines.push({id:a.id,gb:round(gb),rp:round(rp),maintenance:round(maintenance/3)});
 }
 const court=d.courtGBPerSeason??d.courtLevel??0,administration=d.administrationGBPerSeason??0;
 if(![court,administration].every(n=>Number.isFinite(n)&&n>=0))throw Error('Invalid institutional expense');
 upkeep+=(court+administration)/3;
 const carry=d.regencyFraction??0;if(!Number.isFinite(carry)||carry<0||carry>=1)throw Error('Invalid RP fraction');
 const raw=round(potential+carry),eligibleIncome=Math.floor(raw+1e-8),fraction=Math.max(0,round(raw-eligibleIncome));
 const collected=Math.min(bld,eligibleIncome),cap=5*bld,overflow=Math.max(0,d.RP+collected-cap);
 const debt=d.arrearsGB??0;if(!Number.isFinite(debt)||debt<0)throw Error('Invalid arrears');
 const net=round(d.GB+gross-upkeep-debt);
 return {domainId:d.id,month:request.month,lines,rates,gross:round(gross),upkeep:round(upkeep),eligibleIncome,collected,cap,overflow,fraction,closingRP:Math.min(cap,d.RP+collected),closingGB:Math.max(0,net),arrearsGB:Math.max(0,-net)};
}
function settleDomainEconomy(world,record,rules,request,options={}){
 const d=world.domains.find(z=>z.id===request.domainId);
 if(!d||request.month<=Math.max(d.lastEconomyMonth??0,d.lastRegencyMonth??0))throw Error('Month already collected or out of order');
 const event=assessDomainEconomy(world,record,rules,request,options);
 const next={...world,domains:world.domains.map(z=>z.id===d.id?{...z,GB:event.closingGB,RP:event.closingRP,arrearsGB:event.arrearsGB,regencyFraction:event.fraction,lastEconomyMonth:request.month,lastRegencyMonth:request.month}:z),economyHistory:[...(world.economyHistory??[]),event]};
 validateDomainLedger(next);return {world:next,event};
}
const taxPolicies=Object.freeze({light:{income:0.75,loyalty:5},moderate:{income:1,loyalty:0},severe:{income:1.25,loyalty:-5}});
const loyaltyStates=['hostile','poor','average','high'];
function setDomainTaxation(world,request){
 validateDomainLedger(world);
 if(request.approved!==true||!Number.isSafeInteger(request.month)||request.month<1||!Object.hasOwn(taxPolicies,request.policy))throw Error('Approved taxation decree and month required');
 const asset=world.assets.find(a=>a.id===request.assetId&&a.kind==='province'&&a.domainId===request.domainId);
 if(!asset)throw Error('Controlled province required');
 const stamp=Math.ceil(request.month/3);
 if(stamp<=(asset.lastTaxSeason??0))throw Error('Only one taxation decree per province per season');
 const event={assetId:asset.id,domainId:asset.domainId,month:request.month,previous:asset.taxPolicy??'moderate',policy:request.policy};
 return {world:{...world,assets:world.assets.map(a=>a.id===asset.id?{...a,taxPolicy:request.policy,lastTaxSeason:stamp}:a),taxHistory:[...(world.taxHistory??[]),event]},event};
}
function settleProvinceLoyalty(world,record,rules,request,options={}){
 validateDomainLedger(world);
 const a=world.assets.find(z=>z.id===request.assetId&&z.kind==='province'),d=world.domains.find(z=>z.id===a?.domainId);
 if(request.approved!==true||!a||!d||d.regentId!==record.id||record.dead||!Number.isSafeInteger(request.month)||request.month<3||request.month%3!==0||(d.lastEconomyMonth??0)<request.month)throw Error('Approved season-end province resolution after economy required');
 const stamp=request.month/3;if(stamp<=(a.lastLoyaltySeason??0))throw Error('Loyalty already settled');
 const old=loyaltyStates.indexOf(a.loyalty??'average');if(old<0)throw Error('Invalid loyalty');
 const policy=taxPolicies[a.taxPolicy??'moderate'];if(!policy)throw Error('Invalid taxation');
 const events=request.eventModifier??0;if(!Number.isInteger(events)||Math.abs(events)>10)throw Error('Event modifier must be -10 to +10');
 const seasonDebt=(world.economyHistory??[]).some(e=>e.domainId===d.id&&e.month>request.month-3&&e.month<=request.month&&e.arrearsGB>0);
 const modifier=policy.loyalty+(seasonDebt?-5:0)+(a.occupied?-10:0)+events;
 const check=resolveSkill(record,rules,'Stewardship',request.roll,modifier,options);if(check.validationErrors.length)throw Error(check.validationErrors.join('; '));
 const delta=check.outcome==='critical'?2:check.outcome==='success'?1:check.outcome==='fumble'?-2:-1;
 const loyalty=loyaltyStates[Math.max(0,Math.min(3,old+delta))];
 const event={assetId:a.id,month:request.month,previous:loyaltyStates[old],loyalty,modifier,outcome:check.outcome,requiresUnrestReview:loyalty==='hostile'};
 return {world:{...world,assets:world.assets.map(z=>z.id===a.id?{...z,loyalty,lastLoyaltySeason:stamp}:z),loyaltyHistory:[...(world.loyaltyHistory??[]),event]},event};
}
function registerTributeAgreement(world,request){
 validateDomainLedger(world);
 if(request.approved!==true||!request.id||!world.domains.some(d=>d.id===request.payerId)||!world.domains.some(d=>d.id===request.payeeId)||request.payerId===request.payeeId||!Number.isSafeInteger(request.RP)||request.RP<0||!Number.isFinite(request.GB)||request.GB<0||!(request.RP||request.GB)||!Number.isSafeInteger(request.startMonth)||request.startMonth<1||(world.tributeAgreements??[]).some(a=>a.id===request.id))throw Error('Valid unique approved tribute agreement required');
 const agreement={id:request.id,payerId:request.payerId,payeeId:request.payeeId,RP:request.RP,GB:request.GB,startMonth:request.startMonth,active:true};
 return {...world,tributeAgreements:[...(world.tributeAgreements??[]),agreement]};
}
function settleSeasonalTribute(world,request){
 validateDomainLedger(world);
 const a=(world.tributeAgreements??[]).find(z=>z.id===request.id&&z.active);
 if(request.approved!==true||!a||!Number.isSafeInteger(request.month)||request.month%3!==0||request.month<a.startMonth||request.month<=(a.lastPaidMonth??0))throw Error('Unique due seasonal tribute required');
 const payer=world.domains.find(d=>d.id===a.payerId),payee=world.domains.find(d=>d.id===a.payeeId);
 if(!payer||!payee||(payer.lastEconomyMonth??0)<request.month||(payee.lastEconomyMonth??0)<request.month)throw Error('Both economies must settle first');
 const RP=Math.min(payer.RP,a.RP+(a.arrearsRP??0)),GB=Math.min(payer.GB,a.GB+(a.arrearsGB??0));
 const arrearsRP=a.RP+(a.arrearsRP??0)-RP,arrearsGB=Math.round((a.GB+(a.arrearsGB??0)-GB)*1e9)/1e9;
 const event={id:a.id,month:request.month,RP,GB,arrearsRP,arrearsGB,breach:arrearsRP>0||arrearsGB>0};
 return {world:{...world,domains:world.domains.map(d=>d.id===payer.id?{...d,RP:d.RP-RP,GB:Math.round((d.GB-GB)*1e9)/1e9}:d.id===payee.id?{...d,RP:d.RP+RP,GB:Math.round((d.GB+GB)*1e9)/1e9}:d),tributeAgreements:world.tributeAgreements.map(z=>z.id===a.id?{...z,lastPaidMonth:request.month,arrearsRP,arrearsGB}:z),tributeHistory:[...(world.tributeHistory??[]),event]},event};
}
function resolveRealmAction(world,entries,rules,request){
 validateDomainLedger(world);
 const d=world.domains.find(z=>z.id===request.domainId),def=rules.rules.find(z=>z.id===request.actionId&&z.id.startsWith('action.'));
 const month=request.month,id=request.id,slot=request.slot;
 if(!d||!def||request.approved!==true||typeof id!=='string'||!id.trim()||!Number.isSafeInteger(month)||month<1||!['standard','court'].includes(slot))throw Error('Approved realm action, domain, month and slot required');
 const history=world.realmActionHistory??[];
 if(history.some(e=>e.id===id))throw Error('Duplicate realm action');
 if((d.lastEconomyMonth??0)>=month)throw Error('Month already settled');
 const used=history.filter(e=>e.domainId===d.id&&e.month===month&&e.slot===slot).length;
 const capacity=slot==='standard'?1:Math.max(0,Math.floor(d.courtLevel??0));
 if(used>=capacity)throw Error('No available domain action slots');
 const entry=entries.find(e=>e.record.id===request.actorId),actor=entry?.record;
 if(!actor||actor.dead||injuryModifiers(actor.injuries??[],'').blocked)throw Error('Eligible actor required');
 if(actor.id!==d.regentId&&(!(d.lieutenantIds??[]).includes(actor.id)||request.delegationApproved!==true))throw Error('Approved lieutenant required');
 if(history.some(e=>e.actorId===actor.id&&e.month===month&&e.slot==='standard')&&slot==='standard')throw Error('Actor already committed to a standard action');
 const GB=request.GB??0,RP=request.RP??0;
 if(!Number.isFinite(GB)||GB<0||!Number.isSafeInteger(RP)||RP<0||request.costApproved!==true)throw Error('Approved nonnegative action costs required');
 const skill=request.skill;
 const allowed=def.effect.split(';')[0].split('/').map(v=>v.trim());
 if(request.automatic!==true&&(!rules.skills.some(z=>z.name===skill)||(!allowed.includes(skill)&&request.skillApproved!==true)))throw Error('Approved applicable skill required');
 if(request.automatic===true&&request.automaticApproved!==true)throw Error('Automatic resolution requires approval');
 const balances=new Map(world.domains.map(z=>[z.id,{GB:z.GB,RP:z.RP}]));
 const debit=(key,g,r)=>{const b=balances.get(key);if(!b||b.GB<g||b.RP<r)throw Error('Insufficient domain resources: '+key);b.GB-=g;b.RP-=r;};
 debit(d.id,GB,RP);
 let net=0;const bids=request.bids??[];
 if(!Array.isArray(bids)||request.automatic===true&&bids.length)throw Error('Invalid regency bids');
 for(const bid of bids){if(!Number.isSafeInteger(bid.RP)||bid.RP<1||!['support','oppose'].includes(bid.side)||bid.approved!==true)throw Error('Approved positive regency bid required');debit(bid.domainId,0,bid.RP);net+=(bid.side==='support'?1:-1)*bid.RP;}
 const modifier=request.modifier??0;if(!Number.isInteger(modifier)||Math.abs(modifier)>20)throw Error('Invalid circumstance modifier');
 const check=request.automatic===true?{outcome:'success'}:resolveSkill(actor,rules,skill,request.roll,modifier+net,entry.options??{});
 if(check.validationErrors?.length)throw Error(check.validationErrors.join('; '));
 const event={id,domainId:d.id,actionId:def.id,month,slot,actorId:actor.id,skill,GB,RP,bids:bids.map(b=>({...b})),modifier,netBid:net,outcome:check.outcome,check,description:request.description??'',effectsPending:true};
 const next={...world,domains:world.domains.map(z=>({...z,...balances.get(z.id)})),realmActionHistory:[...history,event]};
 validateDomainLedger(next);return {world:next,event};
}
const growthKinds=['law','guild','temple','source'];
const growthSkills={law:['Law','Administration'],guild:['Commerce','Administration'],temple:['Theology','Administration'],source:['Mebhaighl Lore']};
function domainHoldingCapacity(world,provinceId,kind){
 const p=world.assets.find(a=>a.kind==='province'&&a.provinceId===provinceId);
 if(!p||!growthKinds.includes(kind))throw Error('Known province and holding type required');
 const cap=kind==='source'?p.sourceCapacity:p.level;
 if(!Number.isSafeInteger(cap)||cap<0)throw Error('Explicit source capacity required');
 const used=world.assets.filter(a=>a.provinceId===provinceId&&a.kind===kind).reduce((n,a)=>n+a.level,0);
 return {capacity:cap,used,available:Math.max(0,cap-used)};
}
function resolveDomainGrowth(world,entries,rules,request){
 validateDomainLedger(world);
 const action=request.actionId,domain=world.domains.find(d=>d.id===request.domainId),entry=entries.find(e=>e.record.id===request.actorId);
 const target=world.assets.find(a=>a.id===request.targetId),creating=action==='action.create-holding',contesting=action==='action.contest-holding',provinceRule=action==='action.rule-province';
 const ruling=['action.rule-law','action.rule-guild','action.rule-temple','action.rule-source'].includes(action);
 if(!domain||!entry||!target||!Number.isSafeInteger(request.month)||request.month<1||!(creating||contesting||provinceRule||ruling))throw Error('Valid domain growth action and target required');
 const province=target.kind==='province'?target:world.assets.find(a=>a.kind==='province'&&a.provinceId===target.provinceId);
 if(!province||province.occupied)throw Error('Unoccupied known province required');
 const kind=creating?request.holdingKind:target.kind;
 let GB=1,modifier=0,skill=request.skill,loss=0;
 const history=world.realmActionHistory??[],season=Math.ceil(request.month/3);
 if(provinceRule){
 if(target.kind!=='province'||target.domainId!==domain.id||request.slot!=='standard'||(request.bids??[]).length)throw Error('Rule owned province as standard action without RP bidding');
 if(history.some(e=>e.domainId===domain.id&&e.actionId===action&&Math.ceil(e.month/3)===season))throw Error('Only one Rule Province attempt per season');
 if(!Number.isSafeInteger(target.maxLevel)||target.level>=target.maxLevel)throw Error('Province growth requires recorded maximum level and spare capacity');
 GB=Math.max(1,target.level);modifier=-target.level;
 if(!['Stewardship','Administration'].includes(skill))throw Error('Use Stewardship or Administration');
 }else{
 if(!growthKinds.includes(kind))throw Error('Invalid holding kind');
 if(creating){
 if(target.kind!=='province'||request.slot!=='standard'||!request.newAssetId||world.assets.some(a=>a.id===request.newAssetId)||world.assets.some(a=>a.provinceId===province.provinceId&&a.kind===kind&&a.domainId===domain.id))throw Error('Create unique level zero holding in a known province');
 domainHoldingCapacity(world,province.provinceId,kind);
 }else if(ruling){
 if(target.domainId!==domain.id||action!=='action.rule-'+kind||target.occupied)throw Error('Rule matching owned holding');
 if(!target.contested&&domainHoldingCapacity(world,province.provinceId,kind).available<1)throw Error('No spare holding capacity');
 modifier=-target.level;
 }else{
 if(target.domainId===domain.id||target.occupied)throw Error('Contest rival holding');
 const attacker=world.assets.find(a=>a.id===request.attackerId&&a.domainId===domain.id&&a.provinceId===province.provinceId&&!a.contested&&!a.occupied&&(a.kind===kind||a.kind==='law'&&['guild','temple'].includes(kind)));
 if(!attacker)throw Error('Eligible local holding required to contest');
 if(!Number.isInteger(request.lossRoll)||request.lossRoll<1||request.lossRoll>3)throw Error('D3 contest loss roll required');
 loss=request.lossRoll;modifier=attacker.level-target.level;
 }
 const skillKind=contesting?world.assets.find(a=>a.id===request.attackerId).kind:kind;
 if(!growthSkills[skillKind].includes(skill)&&!(contesting&&skill==='Intrigue'))throw Error('Use applicable holding skill');
 if(kind==='source'&&!magicEligibility(entry.record,rules,entry.options??{}).battlefieldRitualPotential)throw Error('True arcane magic required for source actions');
 if(request.slot==='court'){
 const primary=history.find(e=>e.domainId===domain.id&&e.month===request.month&&e.slot==='standard'&&e.growth&&((ruling&&e.actionId===action)||(contesting&&e.actionId===action&&(e.growth.kind===kind||e.growth.targetDomainId===target.domainId))));
 if(!primary||primary.growth.provinceId===province.provinceId&&ruling)throw Error('Matching standard realm action required for court extension');
 }else if(request.slot!=='standard')throw Error('Standard action required');
 const eligible=new Set(world.assets.filter(a=>a.provinceId===province.provinceId&&(kind!=='source'||a.kind==='source')&&!a.occupied).map(a=>a.domainId));eligible.add(domain.id);
 for(const b of request.bids??[])if(!eligible.has(b.domainId))throw Error('Only eligible local domains may bid');
 }
 const extra=request.modifier??0;if(!Number.isInteger(extra)||Math.abs(extra)>10)throw Error('GM circumstance modifier must be within ±10');
 const q=resolveRealmAction(world,entries,rules,{...request,GB,RP:0,costApproved:true,skillApproved:true,automatic:false,modifier:modifier+extra});
 const success=['success','critical'].includes(q.event.outcome);
 let assets=q.world.assets,effect='No change';
 if(success){
 if(creating){assets=[...assets,{id:request.newAssetId,name:request.newAssetName||kind+' holding',kind,provinceId:province.provinceId,domainId:domain.id,level:0}];effect='Created level 0 holding';}
 else if(contesting){const next=target.level-loss;assets=next<0?assets.filter(a=>a.id!==target.id):assets.map(a=>a.id===target.id?{...a,level:next}:a);effect=next<0?'Holding destroyed':'Holding reduced to '+next;}
 else {assets=assets.map(a=>a.id===target.id?target.contested&&!provinceRule?{...a,contested:false}:{...a,level:a.level+1}:a);effect=target.contested&&!provinceRule?'Contest lifted':'Level increased to '+(target.level+1);}
 }
 const event={...q.event,effectsPending:false,growth:{kind,provinceId:province.provinceId,targetId:target.id,targetDomainId:target.domainId,effect}};
 const next={...q.world,assets,realmActionHistory:q.world.realmActionHistory.map(e=>e.id===event.id?event:e)};validateDomainLedger(next);
 return {world:next,event};
}
function tradeRouteCapacity(world,id){
 const g=world.assets.find(a=>a.id===id&&a.kind==='guild');
 if(!g)return {capacity:0,used:0,available:0};
 const capacity=Math.ceil(g.level/3),used=world.assets.filter(a=>a.kind==='tradeRoute'&&a.endpointIds?.[0]===id||a.kind==='tradeRoute'&&a.endpointIds?.[1]===id).filter(a=>a.routeSide===0).length;
 return {capacity,used,available:Math.max(0,capacity-used)};
}
function resolveDomainCommerce(world,entries,rules,request){
 const action=request.actionId,d=world.domains.find(z=>z.id===request.domainId);
 if(!d||!['action.create-or-contest-trade-route','action.finance'].includes(action))throw Error('Commercial action required');
 if(action==='action.finance'){
 const entry=entries.find(e=>e.record.id===request.actorId),c=entry?.record;
 const exchange=request.SPPerGB,amount=request.amountGB;
 if(!c||c.id!==d.regentId||request.slot!=='court'||!Number.isSafeInteger(exchange)||exchange<=0||!Number.isFinite(amount)||amount<=0||!Number.isSafeInteger(amount*exchange)||!['deposit','withdraw'].includes(request.direction))throw Error('Approved finance conversion and regent required');
 const used=(world.realmActionHistory??[]).filter(e=>e.domainId===d.id&&e.actionId===action&&Math.ceil(e.month/3)===Math.ceil(request.month/3)).reduce((n,e)=>n+(e.finance?.amountGB??0),0);
 const cap=5+world.assets.filter(a=>a.kind==='guild'&&a.domainId===d.id&&!a.contested&&!a.occupied).reduce((n,a)=>n+a.level,0);
 if(used+amount>cap)throw Error('Seasonal finance conversion limit exceeded');
 const sign=request.direction==='deposit'?1:-1,cash=(c.cashSP??0)-sign*amount*exchange,GB=d.GB+sign*amount;
 if(cash<0||GB<0)throw Error('Insufficient personal or domain funds');
 const q=resolveRealmAction(world,entries,rules,{...request,GB:0,RP:0,costApproved:true,automatic:true,automaticApproved:true,bids:[]});
 const event={...q.event,effectsPending:false,finance:{amountGB:amount,SPPerGB:exchange,direction:request.direction}};
 return {record:{...c,cashSP:cash},event,world:{...q.world,domains:q.world.domains.map(z=>z.id===d.id?{...z,GB}:z),realmActionHistory:q.world.realmActionHistory.map(e=>e.id===event.id?event:e)}};
 }
 if(request.slot!=='standard'||!['Commerce','Diplomacy'].includes(request.skill))throw Error('Standard Commerce or Diplomacy action required');
 let pair,modifier=0;
 if(request.operation==='create'){
 const g=world.assets.find(a=>a.id===request.originId&&a.kind==='guild'&&a.domainId===d.id),h=world.assets.find(a=>a.id===request.destinationId&&a.kind==='guild');
 if(!g||!h||g.provinceId===h.provinceId||[g,h].some(a=>a.level<1||a.contested||a.occupied||tradeRouteCapacity(world,a.id).available<1)||request.pathApproved!==true||h.domainId!==d.id&&request.agreementApproved!==true)throw Error('Eligible guild endpoints, available route slots and approved path/agreement required');
 if(!request.routeId||world.assets.some(a=>a.id===request.routeId+':0'||a.id===request.routeId+':1'||a.routeId===request.routeId))throw Error('Unique route ID required');
 pair=[g,h];
 }else if(request.operation==='contest'){
 const route=world.assets.find(a=>a.routeId===request.routeId&&a.domainId!==d.id);
 const holding=world.assets.find(a=>a.id===request.attackerId&&a.domainId===d.id&&['law','guild','temple'].includes(a.kind)&&!a.contested&&!a.occupied);
 if(!route||!holding||!route.path?.includes(holding.provinceId))throw Error('Rival route and local eligible holding required');
 modifier=-(world.assets.find(a=>a.id===route.endpointIds[route.routeSide])?.level??0);pair=route.endpointIds.map(id=>world.assets.find(a=>a.id===id));
 }else throw Error('Create or contest operation required');
 const path=request.operation==='create'?[...new Set([pair[0].provinceId,...(request.path??[]),pair[1].provinceId])]:world.assets.find(a=>a.routeId===request.routeId).path;
 const q=resolveRealmAction(world,entries,rules,{...request,GB:1,RP:0,costApproved:true,automatic:false,modifier:modifier+(request.modifier??0)});
 let assets=q.world.assets;const success=['success','critical'].includes(q.event.outcome);
 if(success&&request.operation==='create')assets=[...assets,...pair.map((g,i)=>({id:request.routeId+':'+i,routeId:request.routeId,routeSide:i,kind:'tradeRoute',name:request.routeId,domainId:g.domainId,endpointIds:pair.map(a=>a.id),path,level:g.level/2}))];
 if(success&&request.operation==='contest')assets=assets.filter(a=>a.routeId!==request.routeId);
 const event={...q.event,effectsPending:false,commerce:{operation:request.operation,routeId:request.routeId,success}};
 return {event,world:{...q.world,assets,realmActionHistory:q.world.realmActionHistory.map(e=>e.id===event.id?event:e)}};
}
function resolveDomainPolitics(world,entries,rules,request){
 validateDomainLedger(world);
 const d=world.domains.find(z=>z.id===request.domainId),action=request.actionId,history=world.realmActionHistory??[];
 if(!d||!['action.diplomacy','action.agitate','action.decree','action.espionage'].includes(action))throw Error('Political action required');
 const province=world.assets.find(z=>z.id===request.provinceAssetId&&z.kind==='province');
 const local=province?world.assets.filter(z=>z.provinceId===province.provinceId&&z.domainId===d.id&&!z.contested&&!z.occupied):[];
 let automatic=false,GB=1,modifier=request.modifier??0;
 if(!Number.isInteger(modifier)||Math.abs(modifier)>10)throw Error('Circumstance modifier must be within ±10');
 const text=typeof request.terms==='string'?request.terms.trim():'';
 if(!text)throw Error('Record intended political effect');
 const target=world.domains.find(z=>z.id===request.targetDomainId);
 if(action==='action.diplomacy'){
 if(request.slot!=='standard'||request.skill!=='Diplomacy'||!target||target.id===d.id||!['alliance','peace','tradePermission','militaryAccess','vassalage','marriage','other'].includes(request.operation))throw Error('Standard diplomatic action and distinct target required');
 }else if(action==='action.agitate'){
 if(!province||!local.some(z=>['province','law','guild','temple'].includes(z.kind))||!['raise','lower'].includes(request.operation)||!['Orate','Intrigue'].includes(request.skill))throw Error('Local influence and loyalty direction required');
 if(request.slot==='court'&&!history.some(e=>e.month===request.month&&e.domainId===d.id&&e.slot==='standard'&&e.actionId===action&&e.politics?.provinceId!==province.provinceId))throw Error('Matching standard Agitate required for court extension');
 if(history.some(e=>e.domainId===d.id&&e.month===request.month&&e.actionId===action&&e.politics?.provinceId===province.provinceId))throw Error('Province already agitated this month');
 if(!loyaltyStates.includes(province.loyalty??'average'))throw Error('Invalid province loyalty');
 }else if(action==='action.decree'){
 if(request.slot!=='court'||!['Law','Statecraft'].includes(request.skill)||request.authorityApproved!==true||!['taxation','appointment','edict'].includes(request.operation))throw Error('Approved court decree within existing authority required');
 if(request.operation==='taxation'&&(!province||province.domainId!==d.id||!Object.hasOwn(taxPolicies,request.policy)))throw Error('Owned province and taxation policy required');
 if(request.operation==='appointment'&&(!entries.some(e=>e.record.id===request.appointeeId&&!e.record.dead)||request.appointeeId===d.regentId))throw Error('Eligible appointee required');
 automatic=true;GB=0;
 }else{
 if(!province||request.skill!=='Espionage'||!['network','investigate','counterintelligence'].includes(request.operation))throw Error('Espionage province and mission required');
 const network=world.assets.find(z=>z.kind==='spyNetwork'&&z.domainId===d.id&&z.provinceId===province.provinceId&&z.active!==false);
 if(request.operation==='network'&&(network||request.slot!=='standard'||!request.networkId||world.assets.some(z=>z.id===request.networkId)))throw Error('New network requires unique ID and standard action');
 if(request.slot==='court'&&!network)throw Error('Active spy network required for court espionage');
 if(request.operation==='counterintelligence'&&!local.length)throw Error('Local authority or holding required');
 }
 const q=resolveRealmAction(world,entries,rules,{...request,GB,RP:0,costApproved:true,automatic,automaticApproved:automatic,bids:automatic?[]:request.bids,modifier});
 let next=q.world,success=['success','critical'].includes(q.event.outcome),effect='No change';
 const political={operation:request.operation,provinceId:province?.provinceId,targetDomainId:target?.id,terms:text};
 if(action==='action.diplomacy'&&success){
 const agreement={id:request.id,kind:request.operation,parties:[d.id,target.id],terms:text,month:request.month,status:request.accepted===true?'active':'proposed'};
 next={...next,diplomaticAgreements:[...(next.diplomaticAgreements??[]),agreement]};effect=agreement.status==='active'?'Agreement recorded':'Proposal awaits acceptance';
 }
 if(action==='action.agitate'&&success){
 const before=loyaltyStates.indexOf(province.loyalty??'average'),step=q.event.outcome==='critical'?2:1,after=loyaltyStates[Math.max(0,Math.min(3,before+(request.operation==='raise'?step:-step)))];
 next={...next,assets:next.assets.map(z=>z.id===province.id?{...z,loyalty:after}:z)};effect='Loyalty changed to '+after;
 }
 if(action==='action.decree'){
 if(request.operation==='taxation'){next=setDomainTaxation(next,{approved:true,month:request.month,domainId:d.id,assetId:province.id,policy:request.policy}).world;effect='Taxation policy recorded';}
 else if(request.operation==='appointment'){next={...next,domains:next.domains.map(z=>z.id===d.id?{...z,lieutenantIds:[...new Set([...(z.lieutenantIds??[]),request.appointeeId])]}:z)};effect='Lieutenant appointed';}
 else effect='Edict recorded; narrative enforcement only';
 }
 if(action==='action.espionage'){
 if(success&&request.operation==='network'){next={...next,assets:[...next.assets,{id:request.networkId,kind:'spyNetwork',name:'Spy network',provinceId:province.provinceId,domainId:d.id,maintenanceGBPerSeason:1}]};effect='Spy network established';}
 else if(success&&request.operation==='counterintelligence')effect='Counterintelligence succeeded; GM adjudicates discoveries';
 else if(success)effect='Intelligence result awaiting GM disclosure';
 else effect=q.event.outcome==='fumble'?'Mission failed; exposure review required':'Mission failed';
 next={...next,intelligenceHistory:[...(next.intelligenceHistory??[]),{id:request.id,domainId:d.id,provinceId:province.provinceId,operation:request.operation,outcome:q.event.outcome,disclosurePending:success&&request.operation!=='network',exposureReview:q.event.outcome==='fumble'}]};
 }
 const event={...q.event,effectsPending:false,politics:{...political,effect}};
 next={...next,realmActionHistory:next.realmActionHistory.map(e=>e.id===event.id?event:e)};validateDomainLedger(next);
 return {world:next,event};
}
function resolveInfrastructureProject(world,entries,rules,request){
 validateDomainLedger(world);
 const d=world.domains.find(z=>z.id===request.domainId),p=world.assets.find(z=>z.id===request.provinceAssetId&&z.kind==='province');
 if(!d||!p||p.occupied||request.approved!==true||request.slot!=='standard'||!['action.build','action.fortify'].includes(request.actionId)||!['Engineering','Siegecraft'].includes(request.skill)||request.prerequisiteApproved!==true)throw Error('Approved standard infrastructure project and suitable site required');
 const projects=world.constructionProjects??[],old=world.assets.find(z=>z.id===request.assetId);
 if(!request.assetId||projects.some(z=>z.assetId===request.assetId&&z.status==='building'))throw Error('Unique available construction target required');
 let spec,asset;
 if(request.actionId==='action.build'&&request.facilityKind){
 if(request.skill!=='Engineering'||old&&(old.kind!=='facility'||old.facilityKind!==request.facilityKind||old.domainId!==d.id||old.provinceId!==p.provinceId))throw Error('Matching owned facility and Engineering required');
 const tier=old?.tier??0;
 spec=facilityProject(rules,request.facilityKind,tier);
 const local=world.assets.filter(z=>z.domainId===d.id&&z.provinceId===p.provinceId&&!z.contested&&!z.occupied);
 const kind=request.facilityKind;
 if(kind==='facility.guild-school'&&!local.some(z=>z.kind==='guild'&&z.level>0)||kind==='facility.seminary'&&!local.some(z=>z.kind==='temple'&&z.level>0)||kind==='facility.military-academy'&&!local.some(z=>z.kind==='law'&&z.level>0||z.kind==='estate')||kind==='facility.court-academy'&&!(d.courtLevel>0||local.some(z=>z.kind==='law'&&z.level>0)))throw Error('Required institutional holding absent');
 asset={...old,id:request.assetId,name:request.name||old?.name||rules.rules.find(z=>z.id===kind).name,kind:'facility',facilityKind:kind,tier:spec.tier,domainId:d.id,provinceId:p.provinceId,staffed:false,funded:false,active:true};
 }else if(request.actionId==='action.fortify'){
 if(p.domainId!==d.id||old&&(old.kind!=='fortification'||old.domainId!==d.id||old.provinceId!==p.provinceId))throw Error('Owned province or fortification required');
 const level=(old?.level??0)+1;
 if(level>p.level)throw Error('Fortification cannot exceed province level');
 if(world.assets.some(z=>z.kind==='fortification'&&z.provinceId===p.provinceId&&z.id!==request.assetId))throw Error('One provincial fortification record required');
 spec={GB:8*level,RP:0,seasons:level};
 asset={...old,id:request.assetId,name:request.name||'Provincial fortification',kind:'fortification',level,domainId:d.id,provinceId:p.provinceId,buildGB:(old?.buildGB??0)+spec.GB};
 }else{
 if(old||request.skill!=='Engineering'||!Number.isFinite(request.buildGB)||request.buildGB<=0||!Number.isSafeInteger(request.seasons)||request.seasons<1)throw Error('Approved new construction cost and duration required');
 spec={GB:request.buildGB,RP:0,seasons:request.seasons};
 asset={id:request.assetId,name:request.name||'Construction',kind:'construction',domainId:d.id,provinceId:p.provinceId,buildGB:spec.GB};
 }
 const q=resolveRealmAction(world,entries,rules,{...request,GB:spec.GB,RP:spec.RP,costApproved:true,automatic:true,automaticApproved:true,bids:[]});
 const project={id:request.id,assetId:asset.id,domainId:d.id,provinceId:p.provinceId,startedMonth:request.month,completionMonth:request.month+spec.seasons*3-1,GB:spec.GB,RP:spec.RP,status:'building',asset};
 const event={...q.event,effectsPending:false,construction:{projectId:project.id,completionMonth:project.completionMonth}};
 return {world:{...q.world,constructionProjects:[...projects,project],realmActionHistory:q.world.realmActionHistory.map(e=>e.id===event.id?event:e)},event,project};
}
function completeInfrastructureProject(world,request){
 validateDomainLedger(world);
 const p=(world.constructionProjects??[]).find(z=>z.id===request.id);
 if(!p||p.status!=='building'||request.approved!==true||!Number.isSafeInteger(request.month)||request.month<p.completionMonth)throw Error('Approved due construction project required');
 const province=world.assets.find(z=>z.kind==='province'&&z.provinceId===p.provinceId);
 if(!province||province.occupied||request.siteAvailable!==true)throw Error('Construction site unavailable');
 const old=world.assets.find(z=>z.id===p.assetId);
 if(old&&old.domainId!==p.domainId)throw Error('Ownership changed; adjudicate project');
 const next={...world,assets:[...world.assets.filter(z=>z.id!==p.assetId),p.asset],constructionProjects:world.constructionProjects.map(z=>z.id===p.id?{...z,status:'completed',completedMonth:request.month}:z)};
 validateDomainLedger(next);return {world:next,project:p};
}
function configureFacility(world,entries,rules,request){
 validateDomainLedger(world);
 const f=world.assets.find(a=>a.id===request.facilityId&&a.kind==='facility'),d=world.domains.find(a=>a.id===f?.domainId),def=rules.rules.find(a=>a.id===f?.facilityKind);
 if(!f||!d||!def||request.approved!==true||typeof request.funded!=='boolean'||typeof request.staffed!=='boolean')throw Error('Approved facility operating status required');
 const staff=entries.find(a=>a.record.id===request.staffId);
 if(request.staffed&&(!staff||staff.record.dead||injuryModifiers(staff.record.injuries??[],'').blocked||request.qualificationApproved!==true))throw Error('Qualified living staff member required');
 if(request.staffed&&world.assets.some(a=>a.kind==='facility'&&a.id!==f.id&&a.staffed&&a.staffId===request.staffId))throw Error('Staff member already assigned');
 if(request.funded&&(d.arrearsGB??0)>0)throw Error('Clear domain maintenance arrears first');
 return {...world,assets:world.assets.map(a=>a.id===f.id?{...a,staffed:request.staffed,staffId:request.staffed?request.staffId:null,funded:request.funded}:a)};
}
function enrollFacilityStudent(world,entries,rules,request){
 validateDomainLedger(world);
 const f=world.assets.find(a=>a.id===request.facilityId&&a.kind==='facility'),d=world.domains.find(a=>a.id===f?.domainId),payer=world.domains.find(a=>a.id===request.payerId),student=entries.find(a=>a.record.id===request.characterId),staff=entries.find(a=>a.record.id===f?.staffId);
 const month=request.month,year=Math.floor((month-1)/12)+1,season=Math.floor(((month-1)%12)/3)+1,stamp=(year-1)*4+season;
 if(!f||!d||!payer||!student||student.record.dead||injuryModifiers(student.record.injuries??[],'').blocked||!staff||staff.record.dead||injuryModifiers(staff.record.injuries??[],'').blocked||request.approved!==true||!Number.isSafeInteger(month)||month<1||(student.record.lastDevelopmentSeason??0)>=stamp||f.active===false||f.occupied||f.contested||!f.staffed||!f.funded||(d.arrearsGB??0)>0)throw Error('Operational facility, eligible student, current season and approved payer required');
 const previous=world.facilityEnrollments??[];
 if(previous.some(a=>a.characterId===student.record.id&&a.year===year&&a.season===season))throw Error('Student already enrolled this season');
 const tier=rules.rules.find(a=>a.id===f.facilityKind)?.tiers?.find(a=>a.tier===f.tier);
 if(!tier||previous.filter(a=>a.facilityId===f.id&&a.year===year&&a.season===season).length>=tier.seats)throw Error('No available facility seats');
 const household=request.householdApproved===true&&payer.id===d.id;
 const q=allocateFacilitySeats(rules,[{id:f.id,kind:f.facilityKind,tier:f.tier,active:true,staffed:true,funded:true,householdId:household?d.id:undefined}],[{facilityId:f.id,characterId:student.record.id,year,season,activity:request.activity,focus:request.focus,payerId:payer.id,accessApproved:true}],{balances:{[payer.id]:payer.GB},householdMembership:household?{[student.record.id]:d.id}:{}});
 if(q.errors.length)throw Error(q.errors.join('; '));
 const grant={...q.grants[0],facilityId:f.id,domainId:d.id,enrolledMonth:month};
 const fee=grant.feeGB;
 const next={...world,domains:world.domains.map(a=>({...a,GB:Math.round((a.GB+(a.id===d.id?fee:0)-(a.id===payer.id?fee:0))*1e9)/1e9})),facilityEnrollments:[...previous,grant]};
 validateDomainLedger(next);return {world:next,grant};
}
function eligibleFacilityEnhancements(world,entries,record,year,season){
 return (world.facilityEnrollments??[]).filter(g=>g.characterId===record.id&&g.year===year&&g.season===season).filter(g=>{
 const f=world.assets.find(a=>a.id===g.facilityId),d=world.domains.find(a=>a.id===f?.domainId),staff=entries.find(a=>a.record.id===f?.staffId);
 return f&&d&&f.active!==false&&!f.occupied&&!f.contested&&f.staffed&&f.funded&&(d.arrearsGB??0)===0&&staff&&!staff.record.dead&&!injuryModifiers(staff.record.injuries??[],'').blocked;
 });
}
const engine={configureFacility,enrollFacilityStudent,eligibleFacilityEnhancements,resolveInfrastructureProject,completeInfrastructureProject,resolveDomainPolitics,tradeRouteCapacity,resolveDomainCommerce,domainHoldingCapacity,resolveDomainGrowth,resolveRealmAction,taxPolicies,setDomainTaxation,settleProvinceLoyalty,registerTributeAgreement,settleSeasonalTribute,domainAssetMaintenance,assessDomainEconomy,settleDomainEconomy,validateDomainLedger,settleDomainSuccession,collectDomainRegency,resolveBloodlineDomination,resolveAzraiCorruption,calculateBloodlineTransfer,settleBloodlineTransfer,awardCampaignVirtue,recordBloodlineEvent,purchaseCampaignAdvancement,settleCampaignSeason,settleCampaignYear,administerMedicine,resolveCharacterInjury,resolveMonthlyRecovery,replenishAdventureResources,prepareTacticalDeployment,administerFirstAid,injuryTypes,injurySeverity,injuryAttributePenalty,recoverTacticalWounds,settleTacticalInjury,activateTacticalForm,syncTacticalForms,revertTacticalForm,activateTacticalSummon,registerTacticalSummon,expireTacticalSummons,dismissTacticalSummon,resolveTacticalDecay,tacticalForesight,registerTacticalWoundRoster,tacticalWoundModel,tacticalPendingDamage,resolveTacticalMountFate,tacticalDefence,activateTacticalBlood,tacticalTerror,triggerTacticalWrath,endTacticalWrath,resolveTacticalRegeneration,expandTacticalAreaSpell,resolveTacticalAreaHit,resolveTacticalMovementMagic,tacticalMoraleSpellState,resolveTacticalSupportSpell,tacticalSupportState,resolveTacticalControlSpell,tacticalControlState,resolveTacticalDamageSpell,tacticalWillRemaining,spendTacticalWill,tacticalWillCarryover,resolveTacticalCast,resolveTacticalMagicResistance,tacticalCharacteristicTest,tacticalFearless,tacticalArmyMorale,resolveTacticalMorale,spendTacticalMight,tacticalMightExtras,tacticalHeroicAccess,tacticalInspiration,tacticalInspirationState,applyTacticalSpecialistGroup,tacticalMagicHeroicOptions,consumeTacticalChannel,establishTacticalChallenge,tacticalFightModifiers,tacticalHeroicCombatFinish,tacticalHeroicCombatMove,beginTacticalHeroicGroup,completeTacticalHeroicMember,finishTacticalHeroicGroup,applyTacticalMarch,openTacticalHeroics,declareTacticalHeroic,closeTacticalHeroics,tacticalRoundModel,tacticalDismount,tacticalMount,tacticalThrownRider,tacticalHeroicRemaining,tacticalBoostDie,resolveTacticalFate,resolveTacticalFight,woundTarget,tacticalWound,resolveTacticalShot,tacticalMovementCost,tacticalTraversal,validateTacticalMove,startTacticalEncounter,tacticalPriorityRoll,chooseTacticalPriority,advanceTacticalPhase,finishTacticalSide,tacticalEncounterClock,tacticalProfileAudit,clearPersonalFatigue,personalWillState,spendPersonalWill,recoverPersonalWill,castPersonalMagic,explorationCheck,resolveEnvironmentalHazard,socialEncounter,updateSocialTie,startPersonalTask,advancePersonalTask,startPersonalContest,advancePersonalContest,personalAssistance,personalGroupCheck,contextualBloodBonus,upgradeBloodPower,personalModifier,opposedD20,decayTarget,applyEquipmentDecay,summonedBloodCreature,expiredSummonIds,bloodFormProfile,animalAffinityAction,validateBloodTravel,bloodClock,advanceBloodState,bloodUsageAvailable,activateBloodPower,endBloodEffect,bloodCommandModifier,bloodTacticalRules,bloodRecoveryCare,resolvePersonalBloodPower,bloodDerivationEligible,magicSpecialisationEligible,resolveDomainSpecialisation,domainTalentBonus,resolveSkill,canonicalNPC,finalizeCreation,magicEligibility,startingBloodline,startingPossessions,startingPersonality,personalityPairs,faithIdeals,troupeRates,troupeRate,renewElf,maturityAge,resolveD20,ageingBrackets,appliedAgeModifiers,recordMortalityWounds,naturalMortality,ageingOnset,constitutionCheck,resolveInjury,mortalWound,injuryModifiers,speciesAgeModifiers,biologicalAge,facilityProject,allocateFacilitySeats,seasonalDevelopment,annualPersonality,promotedNPCBudget,generateNPC,startingBudget,backgroundBudget,exceptionalTalents:['Supreme Martial Mastery','Greater Resilience','Heroic Initiative III','Determination III','Heroic Fortune II','Heroic Fortune III','Crushing Strikes','Master Tactician','Legendary Tactician','Master Infiltrator','Rapid Shot','Precision Shot','Legendary Caster','Master Caster'],cost,increase:(a,b)=>Math.max(0,cost(b)-cost(a)),attributeCost,cap,fight,shoot,courage,intelligence,ageModifiers,budget,evaluate,inspiration,regency:(b,i)=>Math.max(0,Math.min(b,i))};if(typeof module!=='undefined')module.exports=engine;else root.Engine=engine;
})(globalThis);