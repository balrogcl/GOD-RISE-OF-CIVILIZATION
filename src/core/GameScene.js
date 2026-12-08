import Phaser from 'phaser';
import {World3D} from '../world/World3D.js';
import {Civilization} from '../simulation/Civilization.js';

const SAVE_KEY='gods-rise-save-v010';
export class GameScene extends Phaser.Scene {
  constructor(){super('GameScene');this.sim=new Civilization();this.selectedId=null;this.activePower='blessing';this.lastUi=0;}
  create(){
    try{this.world=new World3D(document.getElementById('world-root'),id=>this.selectCitizen(id));this.world.updateGame=dt=>this.world.update(dt,this.sim);}
    catch(err){console.error('No se pudo iniciar WebGL:',err);showToast('No se pudo iniciar el mundo 3D. Comprueba la compatibilidad WebGL.');}
    this.bindUI();this.refreshUI(true);
  }
  update(time,delta){const dt=Math.min(delta/1000,.05);this.sim.tick(dt);if(this.world&&this.sim.rainTimer>0&&!this.world.raining)this.world.setRain(true);if(this.world&&this.sim.rainTimer<=0&&this.world.raining)this.world.setRain(false);if(time-this.lastUi>350){this.refreshUI();this.lastUi=time;}}
  bindUI(){
    document.querySelectorAll('[data-power]').forEach(b=>b.addEventListener('click',()=>{this.activePower=b.dataset.power;document.querySelectorAll('[data-power]').forEach(x=>x.classList.toggle('selected',x===b));showToast(`Poder seleccionado: ${b.querySelector('b').textContent}.`);}));
    document.querySelectorAll('[data-speed]').forEach(b=>b.addEventListener('click',()=>{this.sim.speed=Number(b.dataset.speed);document.querySelectorAll('[data-speed]').forEach(x=>x.classList.toggle('active',x===b));showToast(this.sim.speed===0?'Simulación en pausa':`Velocidad de simulación: ${this.sim.speed}x`);}));
    document.getElementById('cast-power').addEventListener('click',()=>this.castPower());
    document.getElementById('save-button').addEventListener('click',()=>this.saveGame());
    document.getElementById('load-button')?.addEventListener('click',()=>this.loadGame());
    document.getElementById('close-citizen').addEventListener('click',()=>{this.selectedId=null;if(this.world)this.world.selectedId=null;this.refreshCitizen();});
    document.getElementById('add-field').addEventListener('click',()=>{const ok=this.sim.addField();showToast(ok?'Nueva parcela preparada.':'Necesitas 2 de madera o ya tienes el máximo de parcelas.');this.refreshUI(true);});
    document.getElementById('domesticate').addEventListener('click',()=>{const ok=this.sim.domesticateAnimal();showToast(ok?'Un animal se ha unido al rebaño.':'No hay animales disponibles o el rebaño está completo.');this.refreshUI(true);});
    document.getElementById('assign-job').addEventListener('click',()=>{const job=document.getElementById('job-select').value;const ok=this.sim.assignJob(this.selectedId,job);showToast(ok?`Profesión asignada: ${job}.`:'Selecciona un adulto o joven para asignarle una profesión.');this.refreshUI(true);});
    this.loadGame(true);
  }
  saveGame(){try{localStorage.setItem(SAVE_KEY,this.sim.save());showToast('Partida guardada en este dispositivo.');}catch(e){console.error(e);showToast('No se pudo guardar la partida.');}}
  loadGame(silent=false){const saved=localStorage.getItem(SAVE_KEY);if(!saved){if(!silent)showToast('No hay una partida guardada.');return;}try{this.sim.load(saved);this.selectedId=null;this.refreshUI(true);if(!silent)showToast('Partida recuperada correctamente.');}catch(e){console.warn('Guardado inválido; se conserva la partida actual.',e);if(!silent)showToast('El archivo guardado no es compatible.');}}
  selectCitizen(id){this.selectedId=id;if(this.world)this.world.selectedId=id;this.refreshCitizen();const p=this.sim.population.find(x=>x.id===id);if(p)showToast(`${p.name} · ${p.job}`);}
  castPower(){const target=this.sim.population.find(p=>p.id===this.selectedId);const result=this.sim.usePower(this.activePower,target);showToast(result.message);this.refreshUI(true);}
  refreshUI(force=false){
    const s=this.sim;setText('population',s.population.length);setText('food',Math.round(s.food));setText('water',Math.round(s.water));setText('faith',Math.round(s.faith));
    setText('wood',Math.round(s.resources.wood));setText('stone',Math.round(s.resources.stone));setText('field-count',s.fields.length);setText('livestock-count',s.livestock.domestic);setText('village-status',s.population.length>6?'Aldea en desarrollo':'Campamento inicial');
    setText('day-label',`Día ${s.day} · ${s.hour<6?'Noche':s.hour<12?'Mañana':s.hour<18?'Tarde':'Atardecer'}`);
    setText('weather',s.rainTimer>0?'Lluvia divina':'Día despejado');setText('event-text',s.history);
    setText('event-title',s.day>1?`La historia continúa · Día ${s.day}`:'Una nueva historia comienza');
    setText('village-detail',`${s.buildings.length+3} refugios · ${Math.round(s.resources.wood)} madera${s.construction?' · vivienda en construcción':''}`);
    if(force||this.selectedId!==null)this.refreshCitizen();
  }
  refreshCitizen(){
    const p=this.sim.population.find(x=>x.id===this.selectedId);document.getElementById('citizen-empty').hidden=!!p;document.getElementById('citizen-details').hidden=!p;if(!p)return;
    setText('citizen-name',p.name);setText('citizen-meta',`${p.age} años · ${p.job}`);setText('citizen-task',`Actividad: ${p.task}`);setText('family-detail',`Edad: ${p.age.toFixed(1)} · ${p.ageStage} · Hijos: ${p.children?.length??0}`);const jobSelect=document.getElementById('job-select');if(jobSelect)jobSelect.value=['Agricultor','Recolector','Constructor','Pastora','Exploradora'].includes(p.job)?p.job:'Recolector';document.getElementById('assign-job').disabled=p.age<13;
    const rows=[['Salud',p.health],['Hambre',p.hunger],['Sed',p.thirst],['Energía',p.energy],['Felicidad',p.happiness]];
    document.getElementById('citizen-needs').innerHTML=rows.map(([n,v])=>`<div class="need-row"><span>${n}</span><div class="need-track"><div class="need-fill" style="width:${Math.round(v)}%"></div></div><span>${Math.round(v)}</span></div>`).join('');
  }
}
function setText(id,value){const el=document.getElementById(id);if(el)el.textContent=value;}
function showToast(message){const el=document.getElementById('toast');if(!el)return;el.textContent=message;el.classList.add('show');clearTimeout(showToast.timer);showToast.timer=setTimeout(()=>el.classList.remove('show'),2200);}
