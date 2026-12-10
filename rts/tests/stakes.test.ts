import test from 'node:test';
import assert from 'node:assert/strict';
import {World,DAY_SECONDS} from '../src/simulation/World';
import {dailyRegime,issueEdict,setPress,tickRegime} from '../src/simulation/Regime';
import {chapter} from '../src/game/RegimePanel';
import {chooseSystem} from '../src/simulation/Progression';
import {envoyCost} from '../src/simulation/Diplomacy';
import {settleNegotiation,answerRequest,tickForeign} from '../src/simulation/ForeignPolitics';
import {tickWildlife} from '../src/simulation/Wildlife';

const stocksOk=(w:World)=>{
 assert.ok(Number.isFinite(w.economy.grain)&&w.economy.grain>=0);
 for(const n of Object.values(w.resources))assert.ok(Number.isFinite(n)&&n>=0);
 for(const a of w.units)for(const n of [a.health,a.hunger,a.fatigue,a.loyalty,a.grievance,a.fear])assert.ok(Number.isFinite(n)&&n>=0&&n<=1);
};

test('free press prints the exposed lie and censorship keeps the cover',()=>{
 const free=new World(),censored=new World();
 assert.ok(issueEdict(free,'propaganda'));assert.ok(setPress(censored,'censored'));assert.ok(issueEdict(censored,'propaganda'));
 free.economy.grain=0;free.resources.bread=0;censored.economy.grain=0;censored.resources.bread=0;
 tickRegime(free,.1);tickRegime(censored,.1);
 assert.ok(free.regime.official.some(e=>e.text.includes('Pusta miska')));
 assert.ok(censored.journal.some(e=>e.text.includes('Pusta miska')));
 assert.ok(censored.regime.official.some(e=>e.text.includes('przejsciowe trudnosci')));
 assert.equal(censored.regime.official.some(e=>e.text.includes('Pusta miska')),false);
 assert.ok(issueEdict(new World(),'force'));
 const forced=new World();assert.ok(issueEdict(forced,'force'));
 assert.ok(forced.regime.official.some(e=>e.text.includes('przymusowa zmiane')));
 assert.equal(forced.regime.official.some(e=>e.text.includes('dobrowolnie')),false);
});

test('privileged rations feed the leaders first when the barn is short',()=>{
 const w=new World('survival');w.setPolicy('privileged');
 w.economy.grain=10;w.resources.bread=w.resources.milk=w.resources.eggs=0;
 const pig=w.units.find(a=>a.name==='Napoleon')!,horse=w.units.find(a=>a.species==='horse')!;
 const before=horse.hunger;dailyRegime(w);
 assert.ok(pig.hunger<before);assert.ok(horse.hunger>before);assert.ok(w.regime.hungryDays>=1);
 stocksOk(w);
});

test('calling workers saboteurs injures them and the bulletin follows the press',()=>{
 const w=new World('survival');w.time=4*DAY_SECONDS;dailyRegime(w);
 const workers=w.living.filter(a=>!['pig','dog'].includes(a.species)).sort((a,b)=>a.id.localeCompare(b.id));
 workers[0].fatigue=1;workers[1].fatigue=.95;
 const health=workers[0].health;
 assert.equal(w.event?.title,'Ciala pamietaja');w.choose(1);
 assert.ok(workers[0].health<health);assert.ok(workers[1].health<health);
 assert.ok(w.regime.official.some(e=>e.text.includes('sabotezystami')));
 assert.ok(w.journal.some(e=>e.text.includes('sabotezystami')));
});

test('four missed ration days end a survival rule and a prepared second winter does not',()=>{
 const starved=new World('survival');
 starved.economy.grain=0;starved.resources.bread=starved.resources.milk=starved.resources.eggs=0;
 for(let day=2;day<=5&&!starved.outcome;day++){starved.time=(day-1)*DAY_SECONDS;dailyRegime(starved)}
 assert.equal(starved.outcome,'Glod');
 const cold=new World('survival');cold.time=34*DAY_SECONDS;cold.regime.heat=.1;cold.economy.grain=0;cold.resources.bread=cold.resources.milk=cold.resources.eggs=0;
 dailyRegime(cold);assert.equal(cold.outcome,'Druga zima');
 const ready=new World('survival');ready.time=34*DAY_SECONDS;ready.regime.heat=.9;ready.economy.grain=400;
 dailyRegime(ready);assert.equal(ready.outcome,null);
 assert.ok(ready.journal.some(e=>e.text.includes('przygotowany folwark')));
 assert.equal(ready.event?.choices[0].effect.grain,-45);
});

test('day 11 records a moral verdict the censor can still hide',()=>{
 const w=new World('survival');w.time=10*DAY_SECONDS;w.regime.heat=.8;assert.ok(setPress(w,'censored'));
 dailyRegime(w);assert.equal(w.outcome,null);
 assert.ok(w.journal.some(e=>e.text.startsWith('Pierwszy kryzys')));
 assert.ok(w.journal.some(e=>e.text.includes('prawo do wlasnego glosu')));
 assert.ok(w.regime.official.some(e=>e.text.includes('Straty nie wystapily')));
 assert.equal(w.regime.official.some(e=>e.text.includes('prawo do wlasnego glosu')),false);
});

test('the chapter does not call spring of the first year another year',()=>{
 const w=new World('survival');w.time=13*DAY_SECONDS;assert.equal(chapter(w)[1],'Odwilz i rachunek');
 w.time=28*DAY_SECONDS;assert.equal(chapter(w)[1],'Kolejny rok, te same obietnice');
});

test('constitutions change labour, hunger, grievance, fear and diplomacy',()=>{
 const make=(key:'council'|'directorate'|'commune')=>{const w=new World('sandbox');w.research.push('charter');assert.ok(chooseSystem(w,key));w.order(w.units.map(a=>a.id),'idle');return w};
 const council=make('council'),directorate=make('directorate'),commune=make('commune');
 assert.equal(directorate.workRate,1.12);assert.equal(commune.workRate,.9);assert.equal(council.workRate,1);
 assert.ok(envoyCost(council,'trade')<envoyCost(directorate,'trade'));
 for(const w of [council,directorate,commune])for(const a of w.units)a.grievance=.4;
 for(let i=0;i<600;i++){council.tick(.05);directorate.tick(.05);commune.tick(.05)}
 const mean=(w:World)=>w.units.reduce((s,a)=>s+a.grievance,0)/w.units.length;
 assert.ok(mean(directorate)>mean(council));assert.ok(mean(council)>mean(commune));
 const fear=(key:'council'|'directorate')=>{const w=new World('sandbox');w.progression.system=key;const a=w.units[0];a.fear=.8;tickRegime(w,20);return a.fear};
 assert.ok(fear('council')<fear('directorate'));
});

test('low trust ends a federation and a charterless revolution cannot be joined at once',()=>{
 const w=new World('sandbox'),f=w.foreign.farms[0],n=w.region.settlements[0];
 f.affiliated=true;f.influence=52;n.stock.grain=180;w.regime.trust=.2;w.time=DAY_SECONDS;
 const grain=w.economy.grain;tickForeign(w);
 assert.equal(f.affiliated,false);assert.equal(w.economy.grain,grain);
 assert.ok(w.journal.some(e=>e.text.includes('Wystapila z federacji')));
 assert.ok(w.regime.official.some(e=>e.text.includes('zerwalo federacje')));
 const revolt=new World('sandbox');revolt.research.push('solidarity');
 const farm=revolt.foreign.farms[0];farm.propaganda=80;farm.influence=60;
 assert.ok(settleNegotiation(revolt,'dwor','liberation',revolt.units.find(a=>a.species==='pig')!));
 assert.ok(revolt.regime.relations.dwor<.5);assert.equal(answerRequest(revolt,'dwor',true),false);
});

test('a finished escape is archived in both histories and a blocked escape can be ordered again',()=>{
 const gone=new World('sandbox'),a=gone.units.find(a=>a.species==='horse')!;
 a.x=70;a.path=[];gone.wildlife.fleeing.push(a.id);tickWildlife(gone,.1);
 assert.ok(gone.wildlife.escaped.includes(a.id));assert.equal(gone.living.includes(a),false);
 assert.ok(gone.journal.some(e=>e.text.includes(a.name)&&e.text.includes('Opuszcza')));
 assert.ok(gone.regime.official.some(e=>e.text.includes(a.name)));
 const held=new World('sandbox'),b=held.units.find(a=>a.species==='horse')!;
 b.path=[];b.job=null;held.wildlife.fleeing.push(b.id);held.navigation.route=()=>null;
 tickWildlife(held,.1);assert.equal(held.wildlife.fleeing.includes(b.id),false);
 held.assign([b.id],'harvest');assert.equal(b.job,'harvest');
 assert.ok(held.journal.some(e=>e.text.includes('Plot zatrzymal')));
 assert.ok(held.regime.official.some(e=>e.text.includes('Plot zatrzymal')));
});

test('scripted days keep every stock finite and non-negative, and repair a corrupt stock',()=>{
 for(const scenario of ['sandbox','survival'] as const){
  const w=new World(scenario);
  for(let i=0;i<3*DAY_SECONDS*10&&!w.outcome;i++){if(w.event)w.choose(w.event.choices.length-1);w.tick(.1);stocksOk(w)}
 }
 const w=new World();w.economy.grain=-4;w.resources.wood=Number.NaN;w.units[0].health=Number.NaN;w.tick(.1);
 assert.equal(w.economy.grain,0);assert.equal(w.resources.wood,0);assert.equal(w.units[0].health,0);
});
