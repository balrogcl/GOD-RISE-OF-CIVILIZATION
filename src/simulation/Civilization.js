const clamp=(v,min=0,max=100)=>Math.max(min,Math.min(max,v));
const names=['Aru','Nima','Tarek','Sela','Oren','Mira'];

export class Civilization {
  constructor(){
    this.day=1; this.hour=8; this.food=48; this.water=48; this.faith=100;
    this.population=[]; this.buildings=[]; this.construction=null; this.rainTimer=0; this.nextId=1;
    this.year=1; this.yearDay=0; this.birthCooldown=900; this.fields=[{id:1,x:-6,z:-5,stage:0,growth:0,ready:false}]; this.nextFieldId=2;
    this.livestock={deer:2,domestic:0,foodProduced:0}; this.farmTimer=0; this.socialTimer=0;
    this.elapsed=0; this.buildElapsed=0; this.speed=1; this.pending={food:0,wood:0,water:0};
    this.history='Tu pueblo ha encontrado un valle fértil para establecerse.';
    this.resources={wood:18,stone:8}; this.spawnInitial();
  }
  spawnInitial(){
    names.forEach((name,i)=>this.population.push({
      id:this.nextId++,name,age:18+i*4,health:92+Math.random()*8,
      hunger:82+Math.random()*18,thirst:82+Math.random()*18,energy:72+Math.random()*28,
      happiness:76+Math.random()*20,job:i<2?'Agricultor':i<4?'Recolector':i<5?'Constructor':'Pastora',
      task:'Organizando el asentamiento',gender:i%2?'F':'M',familyId:null,parents:[],children:[],ageStage:'Adulto',x:(Math.random()-.5)*5,z:(Math.random()-.5)*5,
      targetX:0,targetZ:0,think:Math.random()*2,phase:Math.random()*Math.PI*2,
      work:0,carrying:null,returning:false,hasTarget:false
    }));
  }
  tick(dt){
    const step=Math.min(dt,.05)*this.speed;
    if(!step)return;
    this.elapsed+=step; this.hour+=step*.12; this.yearDay+=step*.12/24; this.birthCooldown=Math.max(0,this.birthCooldown-step); this.farmTimer+=step; this.socialTimer+=step;
    if(this.hour>=24){this.hour-=24;this.day++;this.faith=clamp(this.faith+5);this.history=`Amanece el día ${this.day}. La historia de tu pueblo continúa.`;}
    while(this.yearDay>=30){this.yearDay-=30;this.year++;for(const p of this.population){p.age+=1;p.ageStage=p.age<13?'Niño':p.age<18?'Joven':'Adulto';if(p.age>68&&Math.random()<.002){p.health=clamp(p.health-8);}}this.history=`Comienza el año ${this.year}. Una nueva generación crece en el valle.`;}
    this.rainTimer=Math.max(0,this.rainTimer-step);
    if(this.rainTimer>0)this.water=clamp(this.water+step*1.25);

    let gatherFood=0,gatherWood=0,gatherWater=0;
    for(const p of this.population){
      p.hunger=clamp(p.hunger-step*.19); p.thirst=clamp(p.thirst-step*.24);
      const resting=this.hour>21||this.hour<6;
      p.energy=clamp(p.energy+(resting?.9:-.22)*step);
      p.phase+=step*(p.task==='Descansando'?.7:5);
      p.think-=step;
      if(p.hunger<25){p.task='Buscando alimentos';}
      else if(p.thirst<25){p.task='Buscando agua';}
      else if(p.energy<18){p.task='Descansando';}
      else if(p.age<13){p.task='Aprendiendo y jugando';}
      else if(p.job==='Agricultor')p.task='Cuidando los cultivos';
      else if(p.job==='Pastora')p.task='Cuidando el ganado';
      else if(p.job==='Constructor')p.task='Construyendo refugios';
      else if(p.job==='Exploradora')p.task='Explorando el valle';
      else p.task='Recolectando alimentos';

      if(p.carrying){p.targetX=0;p.targetZ=0;p.returning=true;p.hasTarget=true;}
      else if(p.job==='Agricultor'&&this.fields.length){const field=[...this.fields].sort((a,b)=>a.growth-b.growth)[0];p.targetX=field.x+(p.id%2?.45:-.45);p.targetZ=field.z+(p.id%3?.25:-.25);p.hasTarget=true;}
      else if(this.construction&&p.job==='Constructor'){p.targetX=this.construction.x;p.targetZ=this.construction.z;p.hasTarget=true;}
      else if(!p.hasTarget){
        if(p.task==='Descansando'){p.targetX=p.x*.65;p.targetZ=p.z*.65;}
        else {const a=Math.random()*Math.PI*2,r=3.5+Math.random()*4.5;p.targetX=Math.cos(a)*r;p.targetZ=Math.sin(a)*r;}
        p.hasTarget=true;
      }
      const dx=p.targetX-p.x,dz=p.targetZ-p.z,dist=Math.hypot(dx,dz);
      if(dist>.12){const move=Math.min(dist,step*(p.task==='Descansando'?.35:.92));p.x+=dx/dist*move;p.z+=dz/dist*move;}
      else if(p.carrying){
        if(p.carrying==='food')gatherFood+=8;
        if(p.carrying==='wood')gatherWood+=1.15;
        if(p.carrying==='water')gatherWater+=1.2;
        p.carrying=null;p.returning=false;p.work=0;p.hasTarget=false;p.think=.8;
      } else if((p.task==='Recolectando alimentos'||p.task==='Buscando alimentos')&&p.energy>15){p.work+=step;if(p.work>2.4){p.work=0;p.carrying='food';}}
      else if(p.task==='Construyendo refugios'&&p.energy>20){p.work+=step;if(p.work>5){p.work=0;p.carrying='wood';}}
      else if(p.task==='Buscando agua'&&p.energy>15){p.work+=step;if(p.work>4){p.work=0;p.carrying='water';}}
      if(this.construction&&p.job==='Constructor'&&!p.carrying&&Math.hypot(p.x-this.construction.x,p.z-this.construction.z)<1.8)p.work+=step;
      if(p.task==='Descansando'&&p.energy>75){p.task='Recuperando fuerzas';p.hasTarget=false;}
    }
    // Agricultura: las parcelas avanzan con tiempo y reciben un impulso durante la lluvia.
    const farmers=this.population.filter(p=>p.job==='Agricultor'&&p.age>=13&&p.energy>20).length;
    for(const field of this.fields){
      if(!field.ready){field.growth=clamp(field.growth+step*(.003+farmers*.0015+(this.rainTimer>0?.001:0)),0,1);field.stage=field.growth<.34?1:field.growth<.68?2:3;if(field.growth>=1)field.ready=true;}
    }
    if(this.farmTimer>=18){this.farmTimer=0;const ripe=this.fields.filter(f=>f.ready);if(ripe.length){const harvest=ripe.length*8;this.food=clamp(this.food+harvest);this.livestock.foodProduced+=harvest;ripe.forEach(f=>{f.growth=0;f.stage=0;f.ready=false;});this.history=`La cosecha aporta ${harvest} raciones de alimento a las reservas.`;}}
    // La ganadería produce alimento lentamente si hay cuidadores y reservas suficientes.
    if(this.socialTimer>=12){this.socialTimer=0;const herders=this.population.filter(p=>p.job==='Pastora'&&p.age>=13).length;if(herders&&this.livestock.domestic>0){const produce=Math.min(3,herders*this.livestock.domestic*.35);this.food=clamp(this.food+produce);this.livestock.foodProduced+=produce;}}
    // Formación de nuevas familias: solo adultos sanos, con comida y espacio disponible.
    if(this.birthCooldown<=0&&this.population.length<30&&this.food>18){const adults=this.population.filter(p=>p.age>=18&&p.age<=42&&p.health>65);if(adults.length>=2){const parent=adults.find(p=>!p.children||p.children.length<3);if(parent){const mate=adults.find(p=>p.id!==parent.id&&p.gender!==parent.gender);if(mate){const child=this.createChild(parent,mate);this.population.push(child);parent.children.push(child.id);mate.children.push(child.id);this.food=Math.max(0,this.food-5);this.birthCooldown=900;this.history=`Ha nacido ${child.name}, una nueva generación para la comunidad.`;}}}}
    this.pending.food+=gatherFood;this.pending.wood+=gatherWood;this.pending.water+=gatherWater;
    if(this.elapsed>=4){
      this.elapsed=0;
      this.food=clamp(this.food-this.population.length*.16+this.pending.food*.45);
      this.water=clamp(this.water-this.population.length*.13+this.pending.water*.35+(this.rainTimer>0?1.5:0));
      this.resources.wood=clamp(this.resources.wood+this.pending.wood*.3,0,100);
      this.pending={food:0,wood:0,water:0};
      for(const p of this.population){
        if(this.food>0&&p.hunger<90){p.hunger=clamp(p.hunger+9);this.food=Math.max(0,this.food-.35);}
        if(this.water>0&&p.thirst<90){p.thirst=clamp(p.thirst+11);this.water=Math.max(0,this.water-.3);}
        if(p.hunger<15||p.thirst<12){p.health=clamp(p.health-1.2);p.happiness=clamp(p.happiness-.8);}
        else p.health=clamp(p.health+.12);
      }
    }
    this.buildElapsed+=step;
    if(!this.construction&&this.buildElapsed>48&&this.resources.wood>=7&&this.buildings.length<7){this.buildElapsed=0;this.startConstruction();}
    if(this.construction){
      const builders=this.population.filter(p=>p.job==='Constructor'&&p.energy>20&&!p.carrying&&Math.hypot(p.x-this.construction.x,p.z-this.construction.z)<2.3).length;
      this.construction.progress=clamp(this.construction.progress+step*(.0018+builders*.0011),0,1);
      if(this.construction.progress>=1){this.buildings.push({...this.construction,progress:1});this.construction=null;this.population.filter(p=>p.job==='Constructor').forEach(p=>{p.hasTarget=false;p.work=0;});this.history='Una nueva vivienda está terminada. El asentamiento crece.';}
    }
    this.faith=clamp(this.faith+step*.035);
  }
  createChild(parent,mate){
    const names=['Luma','Kiro','Tala','Eren','Suri','Nilo','Ayla','Rumi','Olia','Daro'];
    const child={id:this.nextId++,name:names[(this.nextId*7)%names.length],age:0,health:90,hunger:90,thirst:90,energy:95,happiness:88,job:'Aprendiz',task:'Aprendiendo y jugando',gender:Math.random()<.5?'F':'M',familyId:parent.familyId??parent.id,parents:[parent.id,mate.id],children:[],ageStage:'Niño',x:(parent.x+mate.x)/2,z:(parent.z+mate.z)/2,targetX:0,targetZ:0,think:0,phase:Math.random()*6.28,work:0,carrying:null,returning:false,hasTarget:false};
    return child;
  }
  assignJob(id,job){
    const allowed=['Agricultor','Recolector','Constructor','Pastora','Exploradora'];const p=this.population.find(x=>x.id===id);if(!p||!allowed.includes(job)||p.age<13)return false;p.job=job;p.task='Preparándose para trabajar';p.hasTarget=false;return true;
  }
  addField(){if(this.fields.length>=6||this.resources.wood<2)return false;this.resources.wood-=2;const i=this.fields.length;this.fields.push({id:this.nextFieldId++,x:-7+(i%3)*2.5,z:-7-Math.floor(i/3)*2.8,stage:0,growth:0,ready:false});this.history='Se ha preparado una nueva parcela de cultivo.';return true;}
  domesticateAnimal(){if(this.livestock.domestic>=8||this.livestock.deer<=0)return false;this.livestock.deer--;this.livestock.domestic++;this.history='Un animal ha sido integrado al pequeño rebaño.';return true;}
  usePower(type,target){
    const costs={blessing:25,food:20,rain:30},cost=costs[type];
    if(cost===undefined)return{ok:false,message:'Poder divino desconocido.'};
    if(this.faith<cost)return{ok:false,message:'No tienes suficiente fe divina.'};
    if(type==='blessing'&&!target)return{ok:false,message:'Selecciona primero a un habitante.'};
    this.faith-=cost;
    if(type==='blessing'){
      target.health=clamp(target.health+35);target.hunger=clamp(target.hunger+30);
      target.thirst=clamp(target.thirst+30);target.happiness=clamp(target.happiness+25);
      this.history=`Una bendición divina ha fortalecido a ${target.name}.`;
    } else if(type==='food'){
      this.food=clamp(this.food+35);this.history='Una abundante cosecha ha aparecido cerca del asentamiento.';
    } else {
      this.rainTimer=22;this.water=clamp(this.water+20);
      this.history='Nubes sagradas cubren el valle. La lluvia nutre la tierra.';
    }
    return{ok:true,message:this.history};
  }
  startConstruction(){
    if(this.resources.wood<7||this.buildings.length>=7||this.construction)return false;
    this.resources.wood-=7;const i=this.buildings.length;
    const a=i*2.399,r=5.5+(i%3)*1.15;
    this.construction={id:i+1,type:'hut',x:Math.cos(a)*r,z:Math.sin(a)*r,progress:0};this.population.filter(p=>p.job==='Constructor').forEach(p=>{p.hasTarget=false;p.work=0;});
    this.history='Los constructores han comenzado una nueva vivienda.';
    return true;
  }
  addBuilding(){return this.startConstruction();}
  save(){return JSON.stringify({day:this.day,hour:this.hour,food:this.food,water:this.water,faith:this.faith,population:this.population,buildings:this.buildings,construction:this.construction,pending:this.pending,rainTimer:this.rainTimer,resources:this.resources,nextId:this.nextId,history:this.history,year:this.year,yearDay:this.yearDay,birthCooldown:this.birthCooldown,fields:this.fields,nextFieldId:this.nextFieldId,livestock:this.livestock,farmTimer:this.farmTimer,socialTimer:this.socialTimer});}
  load(raw){const d=JSON.parse(raw);if(!d||!Array.isArray(d.population)||!d.resources)throw new Error('Guardado incompatible');Object.assign(this,d);this.elapsed=0;this.buildElapsed=0;this.speed=1;this.pending=d.pending??{food:0,wood:0,water:0};this.construction=this.construction??null;this.year=d.year??1;this.yearDay=d.yearDay??0;this.birthCooldown=d.birthCooldown??0;this.fields=d.fields??[{id:1,x:-6,z:-5,stage:0,growth:0,ready:false}];this.nextFieldId=d.nextFieldId??(this.fields.length+1);this.livestock=d.livestock??{deer:2,domestic:0,foodProduced:0};this.population.forEach((p,i)=>{p.gender=p.gender??(i%2?'F':'M');p.familyId=p.familyId??null;p.parents=p.parents??[];p.children=p.children??[];p.ageStage=p.ageStage??(p.age<13?'Niño':p.age<18?'Joven':'Adulto');});this.farmTimer=d.farmTimer??0;this.socialTimer=d.socialTimer??0;return true;}
}
