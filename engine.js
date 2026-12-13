(function(root){
"use strict";
const cost=n=>Math.floor(Math.max(0,n)*(Math.max(0,n)+1)/10);
const attributeCost=n=>Math.max(0,cost(n)-cost(6));
const cap=a=>Math.max(0,...a)+5;
const fight=s=>s>=24?7:s>=19?6:s>=15?5:s>=10?4:s>=6?3:2;
const shoot=s=>s>=24?'2+':s>=17?'3+':s>=10?'4+':s>=6?'5+':'6+';
const courage=s=>s>=20?4:s>=18?5:s>=15?6:s>=12?7:s>=9?8:s>=6?9:10;
const intelligence=s=>s>=24?4:s>=19?5:s>=15?6:s>=10?7:s>=6?8:9;
const keys=['STR','DEX','CON','INT','APP'];
const ageModifiers=age=>age<6?null:age<10?[-6,-3,-4,-5,-3]:age<13?[-4,-2,-3,-3,-2]:age<16?[-3,-1,-2,-2,-1]:age<18?[-1,0,-1,-1,0]:age<40?[0,0,0,0,0]:age<50?[-1,-1,-1,0,0]:age<60?[-2,-2,-2,0,0]:age<70?[-4,-3,-4,0,0]:age<80?[-5,-4,-5,-1,0]:[-7,-6,-7,-2,-1];
const backgroundBudget=(age,annual=5)=>Math.max(0,Math.floor(age<18?125*Math.max(0,age-6)/12:125+(age-18)*annual));
const startingBudget=age=>backgroundBudget(age,5);
const budget=backgroundBudget;
const melee=['Sword','Axe','Bludgeon','Dagger','Spear','Polearm','Great Weapon','Lance','Brawling'];
const ranged=['Bow','Crossbow','Throwing'];
function evaluate(c,rules,options={}){
 const creation=options.phase==='playerCreation';const earned=new Set(options.earnedMilestones||[]);const exceptional=new Set(['Supreme Martial Mastery','Greater Resilience','Heroic Initiative III','Determination III','Heroic Fortune II','Heroic Fortune III','Crushing Strikes','Master Tactician','Legendary Tactician','Master Infiltrator','Rapid Shot','Precision Shot','Legendary Caster','Master Caster']);
 const errors=[],warnings=[],age=Number(c.age??18),annual=Number(c.annualDP??5),attrs={},effective={},skills={},ceilings={},arts={},active=[],inactive=[],unresolved=[];
 const mods=ageModifiers(age);if(!Number.isInteger(age)||!mods||age>120)errors.push('Age must be 6–120');if(!Number.isFinite(annual)||annual<0||annual>32)errors.push('Annual DP must be 0–32');
 let origin=0,skillDP=0,artDP=0,talentDP=0,spellDP=0;
 for(const [i,k] of keys.entries()){let n=Number(c.attributes?.[k]??6);if(!Number.isInteger(n)||n<6||n>20)errors.push(k+' must be integer 6–20');attrs[k]=n;origin+=attributeCost(n);effective[k]=Math.max(0,n+(mods?.[i]??0));}
 const bld=Number(c.attributes?.BLD??0);if(!Number.isInteger(bld)||bld<0||bld>40)errors.push('Initial BLD must be integer 0–40 (lab limit)');origin+=cost(bld);attrs.BLD=effective.BLD=bld;if(origin>100)errors.push('Foundation attribute budget exceeded');
 const talentMap=new Map(rules.talents.map(x=>[x.name,x]));const owned=new Set(c.talents||[]);
 for(const name of owned){let t=talentMap.get(name);if(!t||!Number.isFinite(t.dp)){errors.push('Unknown or unpriced talent: '+name);continue}if(['Virtue','Flaw'].includes(t.category)){errors.push('Parameterized virtue/flaw not implemented: '+name);continue}talentDP+=t.dp;if(creation&&exceptional.has(name))errors.push('Gameplay-only talent: '+name);}
 const skillMap=new Map(rules.skills.map(x=>[x.name,x]));for(const [name,v] of Object.entries(c.skills||{})){let t=skillMap.get(name),n=Number(v);if(!t||!Number.isInteger(n)||n<0||n>30){errors.push('Invalid skill: '+name);continue}skillDP+=cost(n);ceilings[name]=cap(t.attributes.map(k=>effective[k]));skills[name]=Math.min(n,ceilings[name]);if(n>ceilings[name])warnings.push(name+' reduced by aptitude/age');if(n>cap(t.attributes.map(k=>attrs[k])))errors.push(name+' exceeds adult baseline aptitude');}
 const artNames=new Set(rules.rules.filter(x=>x.id.startsWith('art.')).map(x=>x.name));for(const [name,v] of Object.entries(c.arts||{})){let n=Number(v);if(!artNames.has(name)||!Number.isInteger(n)||n<0||n>30){errors.push('Invalid Art: '+name);continue}artDP+=cost(n);arts[name]=Math.min(n,effective.INT+5);if(n>attrs.INT+5)errors.push(name+' exceeds baseline aptitude');if(n>arts[name])warnings.push(name+' reduced by age');}
 const s=k=>skills[k]||0,weapon=Math.max(0,...melee.map(s)),bow=Math.max(0,...ranged.map(s)),battle=s('Battle'),has=n=>active.includes(n);
 const checks={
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
 for(let pass=0;pass<4;pass++)for(const n of owned)if(!has(n)&&checks[n]?.()&&(!creation||!exceptional.has(n))&&(!exceptional.has(n)||options.phase==='npc'&&options.canonical===true||!creation&&earned.has(n)))active.push(n);
 for(const n of owned)if(!has(n)){if(checks[n])inactive.push(n);else unresolved.push(n);}
 const pool=prefix=>['I','II','III'].reduce((v,x,i)=>has(prefix+' '+x)?i+1:v,0);
 const spellMap=new Map(rules.rules.filter(x=>x.id.startsWith('spell.')).map(x=>[x.id,x]));const tradition=c.tradition||'none',deity=c.deity||'',known=new Set(c.spells||[]),spells=[];
 if(tradition==='none'&&(Object.keys(arts).length||known.size))errors.push('Magical training requires tradition');
 for(const id of known){const sp=spellMap.get(id);if(!sp){errors.push('Unknown spell '+id);continue}if(tradition==='arcane')spellDP+=sp.arcaneDP;else if(tradition!=='divine')errors.push('Spell requires magical tradition');}
 for(const sp of spellMap.values()){const divine=tradition==='divine'&&(sp.divineMajor?.includes(deity)||sp.divineMinor?.includes(deity)&&sp.complexity<=8);if(!(divine||tradition==='arcane'&&known.has(sp.id)))continue;const margin=(arts[sp.technique]||0)+(arts[sp.form]||0)-sp.complexity;if(!arts[sp.technique]||!arts[sp.form]||margin<0){if(known.has(sp.id))warnings.push(sp.name+' inactive: Arts');continue}spells.push({id:sp.id,name:sp.name,margin,castingCandidate:margin>=8?3:margin>=4?4:5,tactical:sp.tactical,verified:false});}
 const total=origin+skillDP+artDP+talentDP+spellDP,allowance=creation?startingBudget(age):options.phase==='developedPlayer'?startingBudget(Number(options.startAge))+Number(options.earnedDP):budget(age,annual);if(options.phase==='developedPlayer'&&(!Number.isInteger(options.startAge)||options.startAge<18||options.startAge>age||!Number.isInteger(options.earnedDP)||options.earnedDP<0))errors.push('Developed player requires valid original starting age and recorded earned DP');if(total>allowance)errors.push(creation?'Starting player DP budget exceeded':'Lifetime DP budget exceeded');if(creation){if(age<18)errors.push('Starting player must be adult in current lab');if(weapon>=19)errors.push('Starting Fight exceeds captain benchmark');if(bow>=24)errors.push('Starting Shoot exceeds captain benchmark');if(owned.has('Heroic Fortune I')&&!options.approvedBackgroundFortune)errors.push('Starting Fate 1 requires GM-approved background');} if(!creation)for(const n of owned)if(exceptional.has(n)&&!earned.has(n)&&!(options.phase==='npc'&&options.canonical===true))warnings.push('Exceptional talent requires recorded gameplay milestone: '+n);
 const val=Number(c.valorous??10);if(!Number.isInteger(val)||val<0||val>20)errors.push('Valorous must be 0–20');
 if(c.mode==='blooded'&&bld===0)errors.push('Blooded mode requires BLD above zero');
 if(inactive.length)warnings.push('Inactive talents: '+inactive.join(', '));if(unresolved.length)warnings.push('Unimplemented prerequisites: '+unresolved.join(', '));
 if(tradition!=='none')warnings.push('Magical reserves, ordination/true magic eligibility and verified spell casting values remain pending');
 if(c.mode==='blooded')warnings.push('Blood powers and derivation validation not implemented');
 const equipment={armour:Number(c.armour??0),shield:!!c.shield};if(![0,1,2,3].includes(equipment.armour))errors.push('Armour bonus must be 0–3 (lab proxy)');
 return {age,attributes:effective,skills,ceilings,arts,active,inactive,unresolved,spells,dp:{foundation:origin,skills:skillDP,arts:artDP,talents:talentDP,spells:spellDP,total,budget:allowance,remaining:allowance-total},profile:{M:6,F:fight(weapon),Sv:shoot(bow),S:s('Athletics')>=19?4:s('Athletics')>=6?3:2,D:3+equipment.armour+(equipment.shield?1:0),A:has('Supreme Martial Mastery')?3:has('Martial Mastery')?2:1,W:has('Greater Resilience')?3:has('Heroic Resilience')?2:1,C:courage(val)+'+',I:intelligence(Math.max(s('Awareness'),battle,s('Discipline')))+'+',Might:pool('Heroic Initiative'),Will:pool('Determination'),Fate:pool('Heroic Fortune')},errors,warnings};
}
function inspiration(kind,result,priest,might,will){const lock=kind==='passion'&&result==='fumble',delta=kind==='passion'?({critical:2,success:1,failure:-1,fumble:0}[result]):({critical:1,success:0,failure:0,fumble:-1}[result]);return {might:lock?0:Math.max(0,might+delta),will:priest?(lock?0:Math.max(0,will+delta)):will,mightLocked:lock,willLocked:priest&&lock,delta};}
const engine={startingBudget,backgroundBudget,exceptionalTalents:['Supreme Martial Mastery','Greater Resilience','Heroic Initiative III','Determination III','Heroic Fortune II','Heroic Fortune III','Crushing Strikes','Master Tactician','Legendary Tactician','Master Infiltrator','Rapid Shot','Precision Shot','Legendary Caster','Master Caster'],cost,increase:(a,b)=>Math.max(0,cost(b)-cost(a)),attributeCost,cap,fight,shoot,courage,intelligence,ageModifiers,budget,evaluate,inspiration,regency:(b,i)=>Math.max(0,Math.min(b,i))};if(typeof module!=='undefined')module.exports=engine;else root.Engine=engine;
})(globalThis);