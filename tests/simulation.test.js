import test from 'node:test';
import assert from 'node:assert/strict';
import { Civilization } from '../src/simulation/Civilization.js';

test('starts with six individually addressable citizens',()=>{
  const sim=new Civilization();
  assert.equal(sim.population.length,6);
  assert.equal(new Set(sim.population.map(p=>p.id)).size,6);
});

test('divine powers charge faith and apply their effects',()=>{
  const sim=new Civilization(),citizen=sim.population[0],faith=sim.faith;
  const health=citizen.health;
  assert.equal(sim.usePower('blessing',citizen).ok,true);
  assert.ok(citizen.health>=health);
  assert.equal(sim.usePower('food').ok,true);
  assert.equal(sim.usePower('rain').ok,true);
  assert.ok(sim.faith<faith);
  assert.ok(sim.rainTimer>0);
});

test('simulation advances needs and keeps numeric state valid',()=>{
  const sim=new Civilization();sim.speed=2;
  for(let i=0;i<2400;i++)sim.tick(1/60);
  for(const p of sim.population){
    for(const key of ['health','hunger','thirst','energy','happiness'])assert.ok(Number.isFinite(p[key]));
  }
  assert.ok(Number.isFinite(sim.food));assert.ok(Number.isFinite(sim.water));
  assert.ok(sim.day>=1);
});

test('save data can be restored into a fresh civilization',()=>{
  const sim=new Civilization();sim.usePower('food');
  const restored=new Civilization();restored.load(sim.save());
  assert.equal(restored.food,sim.food);
  assert.equal(restored.population.length,sim.population.length);
  assert.equal(restored.nextId,sim.nextId);
});

test('carried resources are delivered to the settlement over time',()=>{
  const sim=new Civilization();
  sim.population.forEach(p=>{p.job='Recolector';p.hunger=100;p.thirst=100;p.energy=100;});
  const initial=sim.food;
  for(let i=0;i<2400;i++)sim.tick(1/60);
  assert.ok(sim.food>initial-6,'gathering should offset some food consumption');
});

test('new housing starts as a construction site and completes progressively',()=>{
  const sim=new Civilization();sim.resources.wood=40;
  assert.equal(sim.startConstruction(),true);
  assert.ok(sim.construction);
  assert.equal(sim.buildings.length,0);
  sim.population.forEach(p=>{p.job='Constructor';p.energy=100;p.hunger=100;p.thirst=100;});
  for(let i=0;i<22000&&sim.construction;i++)sim.tick(1/60);
  assert.equal(sim.construction,null);
  assert.equal(sim.buildings.length,1);
  assert.equal(sim.buildings[0].progress,1);
});

test('save data preserves an unfinished construction site',()=>{
  const sim=new Civilization();sim.resources.wood=30;sim.startConstruction();
  sim.construction.progress=.42;
  const restored=new Civilization();restored.load(sim.save());
  assert.equal(restored.construction.progress,.42);
  assert.equal(restored.construction.id,sim.construction.id);
});

test('agriculture grows crops and harvests food into shared stores',()=>{
  const sim=new Civilization();
  sim.fields=[{id:1,x:0,z:0,stage:3,growth:1,ready:true}];
  const before=sim.food;sim.farmTimer=17.99;sim.tick(.05);
  assert.ok(sim.food>before);
  assert.equal(sim.fields[0].ready,false);
  assert.equal(sim.fields[0].growth,0);
});

test('citizens can be assigned valid professions',()=>{
  const sim=new Civilization(),citizen=sim.population[0];
  assert.equal(sim.assignJob(citizen.id,'Agricultor'),true);
  assert.equal(citizen.job,'Agricultor');
  assert.equal(sim.assignJob(citizen.id,'Hechicero'),false);
});

test('a new field costs wood and livestock can be domesticated',()=>{
  const sim=new Civilization();
  const wood=sim.resources.wood;
  assert.equal(sim.addField(),true);
  assert.equal(sim.resources.wood,wood-2);
  assert.equal(sim.domesticateAnimal(),true);
  assert.equal(sim.livestock.domestic,1);
});

test('family records and agriculture persist through save and load',()=>{
  const sim=new Civilization(),a=sim.population[0],b=sim.population[1];
  const child=sim.createChild(a,b);sim.population.push(child);a.children.push(child.id);b.children.push(child.id);
  const restored=new Civilization();restored.load(sim.save());
  assert.equal(restored.population.length,7);
  assert.equal(restored.population.at(-1).parents.length,2);
  assert.equal(restored.fields.length,1);
  assert.equal(restored.livestock.deer,2);
});


test('eligible adults can form a new generation when food is available',()=>{
  const sim=new Civilization();sim.food=100;sim.birthCooldown=.01;
  sim.population.forEach((p,i)=>{p.age=25;p.ageStage='Adulto';p.health=100;p.gender=i%2?'F':'M';});
  const before=sim.population.length;
  for(let i=0;i<8;i++)sim.tick(.05);
  assert.equal(sim.population.length,before+1);
  const child=sim.population.at(-1);
  assert.equal(child.ageStage,'Niño');assert.equal(child.parents.length,2);
  assert.ok(sim.population.find(p=>p.id===child.parents[0]).children.includes(child.id));
});

test('legacy saves migrate to the new family, field and livestock schema',()=>{
  const sim=new Civilization();
  const old={day:4,hour:9,food:25,water:20,faith:60,population:sim.population.map(({gender,familyId,parents,children,ageStage,...p})=>p),buildings:[],resources:{wood:10,stone:4},nextId:7};
  const restored=new Civilization();restored.load(JSON.stringify(old));
  assert.equal(restored.fields.length,1);
  assert.equal(restored.livestock.domestic,0);
  assert.ok(restored.population.every(p=>p.gender&&Array.isArray(p.children)&&p.ageStage));
});
