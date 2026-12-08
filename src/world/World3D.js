import * as THREE from 'three';

export class World3D {
  constructor(root,onSelect){
    this.root=root;this.onSelect=onSelect;this.scene=new THREE.Scene();
    this.scene.background=new THREE.Color(0x9fc4c0);this.scene.fog=new THREE.Fog(0x9fc4c0,42,105);
    this.camera=new THREE.PerspectiveCamera(42,innerWidth/innerHeight,.1,180);
    this.target=new THREE.Vector3(0,0,0);this.spherical=new THREE.Spherical(34,.92,.72);
    this.renderer=new THREE.WebGLRenderer({antialias:true,alpha:false,powerPreference:'high-performance'});
    this.renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));this.renderer.setSize(innerWidth,innerHeight);
    this.renderer.shadowMap.enabled=true;this.renderer.shadowMap.type=THREE.PCFSoftShadowMap;
    this.renderer.outputColorSpace=THREE.SRGBColorSpace;this.renderer.toneMapping=THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure=1.12;root.appendChild(this.renderer.domElement);
    this.clock=new THREE.Clock();this.raycaster=new THREE.Raycaster();this.pointer=new THREE.Vector2();
    this.people=[];this.pickables=[];this.animals=[];this.fieldGroups=new Map();this.buildingCount=0;this.siteMesh=null;this.selectedId=null;this.dayPhase=.3;this.raining=false;
    this.createMaterials();this.createLights();this.createTerrain();this.createNature();this.createVillage();this.createLivestockPen();
    this.setupCamera();this.resize=()=>this.onResize();window.addEventListener('resize',this.resize);this.animate();
  }
  mat(color,roughness=1){return new THREE.MeshStandardMaterial({color,roughness,flatShading:true});}
  createMaterials(){this.mats={grass:this.mat(0x83a765),wood:this.mat(0x79553a),leaf:[this.mat(0x477a49),this.mat(0x5d8b4e),this.mat(0x6c9656)],stone:this.mat(0x777b70),hide:this.mat(0xb28b5b),roof:this.mat(0x75543c),skin:this.mat(0xc99468)};}
  createLights(){
    this.ambient=new THREE.HemisphereLight(0xe6f0dc,0x65734e,1.8);this.scene.add(this.ambient);
    this.sun=new THREE.DirectionalLight(0xffe2ad,2.8);this.sun.position.set(-18,30,12);this.sun.castShadow=true;
    this.sun.shadow.mapSize.set(1024,1024);Object.assign(this.sun.shadow.camera,{left:-32,right:32,top:32,bottom:-32});this.scene.add(this.sun);
  }
  heightAt(x,z){return Math.sin(x*.19)*.48+Math.cos(z*.17)*.4+Math.sin((x+z)*.11)*.28;}
  createTerrain(){
    const geo=new THREE.PlaneGeometry(68,68,64,64);geo.rotateX(-Math.PI/2);const pos=geo.attributes.position;
    for(let i=0;i<pos.count;i++){const x=pos.getX(i),z=pos.getZ(i);pos.setY(i,this.heightAt(x,z));}
    geo.computeVertexNormals();const ground=new THREE.Mesh(geo,this.mats.grass);ground.receiveShadow=true;this.scene.add(ground);
    const shore=new THREE.Mesh(new THREE.RingGeometry(11.8,14.2,72),this.mat(0xb5b77a));shore.rotation.x=-Math.PI/2;shore.position.set(10,.02,-9);this.scene.add(shore);
    const waterMat=new THREE.MeshStandardMaterial({color:0x4b9baf,roughness:.22,metalness:.04,transparent:true,opacity:.91,side:THREE.DoubleSide});
    this.water=new THREE.Mesh(new THREE.CircleGeometry(12,72),waterMat);this.water.rotation.x=-Math.PI/2;this.water.position.set(10,-.06,-9);this.water.scale.set(1.23,.84,1);this.scene.add(this.water);
    this.waterRings=[];for(let i=0;i<3;i++){const ring=new THREE.Mesh(new THREE.RingGeometry(2.1+i*2,2.18+i*2,64),new THREE.MeshBasicMaterial({color:0xb6e4dc,transparent:true,opacity:.13,side:THREE.DoubleSide}));ring.rotation.x=-Math.PI/2;ring.position.set(10,.005+i*.002,-9);this.scene.add(ring);this.waterRings.push(ring);}
    for(let i=0;i<10;i++){const x=-27+Math.random()*54,z=-27+Math.random()*54;if(Math.hypot(x-10,z+9)<17||Math.hypot(x,z)<8)continue;const hill=new THREE.Mesh(new THREE.ConeGeometry(2+Math.random()*2.7,2.5+Math.random()*4.5,5),this.mat(i%2?0x718d60:0x87976a));hill.position.set(x,this.heightAt(x,z)+1,z);hill.castShadow=true;hill.receiveShadow=true;this.scene.add(hill);}
  }
  createTree(x,z,s=1){
    const g=new THREE.Group(),trunk=new THREE.Mesh(new THREE.CylinderGeometry(.15*s,.26*s,1.35*s,6),this.mats.wood);trunk.position.y=.67*s;trunk.castShadow=true;g.add(trunk);
    const crown=new THREE.Mesh(new THREE.IcosahedronGeometry(1.05*s,1),this.mats.leaf[Math.floor(Math.random()*3)]);crown.position.y=1.7*s;crown.castShadow=true;g.add(crown);
    const crown2=new THREE.Mesh(new THREE.IcosahedronGeometry(.68*s,0),this.mats.leaf[Math.floor(Math.random()*3)]);crown2.position.set(.48*s,1.95*s,.18*s);g.add(crown2);
    g.position.set(x,this.heightAt(x,z),z);this.scene.add(g);
  }
  createRock(x,z,s){const rock=new THREE.Mesh(new THREE.DodecahedronGeometry(s,0),this.mats.stone);rock.position.set(x,this.heightAt(x,z)+s*.55,z);rock.rotation.set(Math.random(),Math.random(),Math.random());rock.castShadow=true;this.scene.add(rock);}
  createNature(){
    for(let i=0;i<78;i++){const a=Math.random()*Math.PI*2,r=8+Math.random()*22,x=Math.cos(a)*r,z=Math.sin(a)*r;if(Math.hypot(x,z)<7||Math.hypot(x-10,z+9)<15)continue;this.createTree(x,z,.68+Math.random()*.62);}
    for(let i=0;i<34;i++){const x=(Math.random()-.5)*48,z=(Math.random()-.5)*48;if(Math.hypot(x,z)<7||Math.hypot(x-10,z+9)<14)continue;this.createRock(x,z,.3+Math.random()*.55);}
    for(let i=0;i<34;i++){const x=(Math.random()-.5)*42,z=(Math.random()-.5)*42;if(Math.hypot(x,z)<7||Math.hypot(x-10,z+9)<14)continue;const flower=new THREE.Mesh(new THREE.ConeGeometry(.07,.22,5),this.mat(i%2?0xd9c77b:0xe2e0c1));flower.position.set(x,this.heightAt(x,z)+.1,z);this.scene.add(flower);}
    for(let i=0;i<5;i++)this.createAnimal(-17+Math.random()*34,-17+Math.random()*34);
  }
  createAnimal(x,z){
    const g=new THREE.Group(),fur=this.mat(0x9b7950);const body=new THREE.Mesh(new THREE.SphereGeometry(.48,8,6),fur);body.scale.set(1.35,.8,.7);body.position.y=.68;g.add(body);
    const neck=new THREE.Mesh(new THREE.CylinderGeometry(.13,.2,.55,6),fur);neck.position.set(.38,.98,0);neck.rotation.z=-.35;g.add(neck);
    const head=new THREE.Mesh(new THREE.SphereGeometry(.22,8,6),fur);head.position.set(.56,1.25,0);g.add(head);
    const legs=[];for(let i=0;i<4;i++){const leg=new THREE.Mesh(new THREE.CylinderGeometry(.055,.07,.48,5),fur);leg.position.set(i<2?-.28:.28,.28,i%2?-.22:.22);g.add(leg);legs.push(leg);}
    g.position.set(x,this.heightAt(x,z),z);this.scene.add(g);this.animals.push({group:g,legs,phase:Math.random()*6.28,targetX:x,targetZ:z,think:Math.random()*4});
  }
  createVillage(){
    const fireGroup=new THREE.Group();const logs=this.mat(0x4b3021);for(let i=0;i<3;i++){const log=new THREE.Mesh(new THREE.CylinderGeometry(.08,.08,.9,5),logs);log.rotation.z=Math.PI/2;log.rotation.y=i*1.05;log.position.y=.12;fireGroup.add(log);}
    const flame=new THREE.Mesh(new THREE.ConeGeometry(.28,.72,6),new THREE.MeshStandardMaterial({color:0xffa33d,emissive:0xff5b13,emissiveIntensity:1.3}));flame.position.y=.48;fireGroup.add(flame);fireGroup.position.set(0,this.heightAt(0,0),0);this.scene.add(fireGroup);this.fire=fireGroup;
    for(let i=0;i<3;i++)this.createHut(-3+i*3.2,3+(i%2)*2);
  }
  createHut(x,z){
    const g=new THREE.Group();const base=new THREE.Mesh(new THREE.CylinderGeometry(1.12,1.28,1.35,7),this.mats.hide);base.position.y=.68;base.castShadow=true;base.receiveShadow=true;g.add(base);
    const roof=new THREE.Mesh(new THREE.ConeGeometry(1.62,1.45,7),this.mats.roof);roof.position.y=1.95;roof.castShadow=true;g.add(roof);
    const door=new THREE.Mesh(new THREE.BoxGeometry(.42,.78,.08),this.mat(0x493323));door.position.set(0,.4,1.1);g.add(door);
    const awning=new THREE.Mesh(new THREE.ConeGeometry(.35,.45,5),this.mat(0xc7a76b));awning.position.set(.85,1.1,.45);awning.rotation.z=.9;g.add(awning);
    g.position.set(x,this.heightAt(x,z),z);this.scene.add(g);return g;
  }
  createLivestockPen(){
    this.livestockGroup=new THREE.Group();const x=-10,z=2;const wood=this.mat(0x765039);
    const corners=[[-2, -1.7],[2,-1.7],[-2,1.7],[2,1.7]];
    for(const [cx,cz] of corners){const post=new THREE.Mesh(new THREE.CylinderGeometry(.07,.09,1.05,5),wood);post.position.set(cx,.52,cz);this.livestockGroup.add(post);}
    for(const zz of [-1.7,1.7])for(const y of [.35,.72]){const rail=new THREE.Mesh(new THREE.BoxGeometry(4,.09,.09),wood);rail.position.set(0,y,zz);this.livestockGroup.add(rail);}
    for(const xx of [-2,2])for(const y of [.35,.72]){const rail=new THREE.Mesh(new THREE.BoxGeometry(.09,.09,3.4),wood);rail.position.set(xx,y,0);this.livestockGroup.add(rail);}
    this.livestockGroup.position.set(x,this.heightAt(x,z),z);this.scene.add(this.livestockGroup);this.domesticHerd=[];
  }
  syncLivestock(count){
    while(this.domesticHerd.length<count){
      const g=new THREE.Group(),fur=this.mat(0xd8d0b8),dark=this.mat(0x514638);
      const body=new THREE.Mesh(new THREE.DodecahedronGeometry(.38,1),fur);body.scale.set(1.25,.9,.85);body.position.y=.52;g.add(body);
      const head=new THREE.Mesh(new THREE.SphereGeometry(.19,8,6),fur);head.position.set(.38,.72,0);g.add(head);
      for(let i=0;i<4;i++){const leg=new THREE.Mesh(new THREE.CylinderGeometry(.045,.05,.32,5),dark);leg.position.set(i<2?-.2:.2,.22,i%2?-.18:.18);g.add(leg);}
      g.position.set(-10+(this.domesticHerd.length%3-1)*1.05,.02,2+(Math.floor(this.domesticHerd.length/3)-.5)*.85);this.livestockGroup.add(g);this.domesticHerd.push(g);
    }
    while(this.domesticHerd.length>count){const g=this.domesticHerd.pop();this.livestockGroup.remove(g);}
  }
  createPerson(p){
    const g=new THREE.Group(),skin=this.mats.skin,cloth=this.mat(p.id%2?0x9b6d4a:0x557c78),dark=this.mat(0x392e27);
    const torso=new THREE.Mesh(new THREE.CapsuleGeometry(.25,.43,3,6),cloth);torso.position.y=.73;torso.castShadow=true;g.add(torso);
    const head=new THREE.Mesh(new THREE.SphereGeometry(.23,10,8),skin);head.position.y=1.2;head.castShadow=true;g.add(head);
    const hair=new THREE.Mesh(new THREE.DodecahedronGeometry(.22,0),dark);hair.position.set(0,1.36,-.035);g.add(hair);
    const limbs=[];for(let i=0;i<4;i++){const arm=i<2,limb=new THREE.Mesh(new THREE.CapsuleGeometry(arm?.075:.09,arm?.28:.34,2,5),arm?skin:dark);limb.position.set(arm?(i===0?-.31:.31):(i===2?-.13:.13),arm?.73:.27,0);limb.rotation.z=arm?(i===0?-.18:.18):0;g.add(limb);limbs.push(limb);}
    const ring=new THREE.Mesh(new THREE.RingGeometry(.38,.49,24),new THREE.MeshBasicMaterial({color:0xffdf75,transparent:true,opacity:.9,side:THREE.DoubleSide}));ring.rotation.x=-Math.PI/2;ring.position.y=.035;ring.visible=false;g.add(ring);
    const bundle=new THREE.Mesh(new THREE.BoxGeometry(.28,.25,.25),this.mat(0x9b7041));bundle.position.set(.32,.72,.12);bundle.visible=false;g.add(bundle);
    const bodyScale=p.age<3?.48:p.age<13?.72:1;g.scale.setScalar(bodyScale);g.position.set(p.x,this.heightAt(p.x,p.z),p.z);g.userData.citizenId=p.id;this.scene.add(g);
    this.people.push({id:p.id,group:g,limbs,ring,bundle});this.pickables.push(torso,head);torso.userData.citizenId=p.id;head.userData.citizenId=p.id;return g;
  }
  syncPeople(pop,dt){
    const ids=new Set(pop.map(p=>p.id));this.people=this.people.filter(o=>{if(!ids.has(o.id)){this.scene.remove(o.group);return false;}return true;});
    for(const p of pop){let o=this.people.find(q=>q.id===p.id);if(!o){this.createPerson(p);o=this.people.find(q=>q.id===p.id);}
      const g=o.group;o.ring.visible=this.selectedId===p.id;o.bundle.visible=!!p.carrying;if(p.carrying)o.bundle.material.color.set(p.carrying==='food'?0x91a84b:p.carrying==='water'?0x4b9baf:0x9b7041);g.position.x=THREE.MathUtils.damp(g.position.x,p.x,3,dt);g.position.z=THREE.MathUtils.damp(g.position.z,p.z,3,dt);g.position.y=this.heightAt(g.position.x,g.position.z)+Math.abs(Math.sin(p.phase))*.035;
      const moving=Math.hypot(p.targetX-p.x,p.targetZ-p.z)>.2;g.rotation.y=moving?Math.atan2(p.targetX-p.x,p.targetZ-p.z):g.rotation.y;
      o.limbs.forEach((limb,i)=>{limb.rotation.x=moving?Math.sin(p.phase+(i%2)*Math.PI)*.55:Math.sin(p.phase*.35)*.04;});
    }
  }
  disposeObject(object){object.traverse(child=>{if(child.geometry)child.geometry.dispose();if(child.material){const materials=Array.isArray(child.material)?child.material:[child.material];materials.forEach(m=>m.dispose());}});}
  syncFields(fields){
    const active=new Set(fields.map(f=>f.id));
    for(const [id,entry] of this.fieldGroups){if(!active.has(id)){this.scene.remove(entry.group);this.disposeObject(entry.group);this.fieldGroups.delete(id);}}
    for(const field of fields){
      let entry=this.fieldGroups.get(field.id);
      if(!entry||entry.stage!==field.stage||entry.ready!==field.ready){
        if(entry){this.scene.remove(entry.group);this.disposeObject(entry.group);}
        const group=new THREE.Group();
        const soil=new THREE.Mesh(new THREE.BoxGeometry(2.35,.12,1.75),this.mat(0x76583b));soil.position.y=.07;group.add(soil);
        for(let r=0;r<3;r++)for(let c=0;c<4;c++){
          if(field.stage===0)continue;
          const height=field.stage===1?.18:field.stage===2?.42:.68;
          const color=field.ready?0xd5b64f:field.stage===1?0x83a94c:0x679044;
          const stem=new THREE.Mesh(new THREE.ConeGeometry(field.ready?.09:.07,height,5),this.mat(color));stem.position.set(-.82+c*.53,.13+height/2,-.48+r*.46);stem.rotation.z=(c%2?-.08:.08);group.add(stem);
          if(field.stage>=2){const leaf=new THREE.Mesh(new THREE.TetrahedronGeometry(.13),this.mat(0x477b3e));leaf.position.set(stem.position.x+.1,stem.position.y,stem.position.z);group.add(leaf);}
        }
        group.position.set(field.x,this.heightAt(field.x,field.z),field.z);this.scene.add(group);entry={group,stage:field.stage,ready:field.ready};this.fieldGroups.set(field.id,entry);
      }
    }
  }
  createConstructionSite(site){
    if(this.siteMesh){this.scene.remove(this.siteMesh);this.siteMesh=null;}
    if(!site)return;
    const g=new THREE.Group(),base=new THREE.Mesh(new THREE.CylinderGeometry(1.05,1.15,.12,7),this.mat(0x9b7950));base.position.y=.08;g.add(base);
    const posts=[];for(let i=0;i<4;i++){const post=new THREE.Mesh(new THREE.BoxGeometry(.13,1,.13),this.mat(0x79553a));post.position.set(Math.cos(i*Math.PI/2)*.72,.5,Math.sin(i*Math.PI/2)*.72);g.add(post);posts.push(post);}
    const progress=new THREE.Mesh(new THREE.BoxGeometry(1.55,.12,.12),this.mat(0xd7b46a));progress.position.set(0,.18,.8);g.add(progress);
    g.position.set(site.x,this.heightAt(site.x,site.z),site.z);g.userData.posts=posts;g.userData.progress=progress;this.scene.add(g);this.siteMesh=g;
  }
  updateConstruction(site){
    if(!site){if(this.siteMesh){this.scene.remove(this.siteMesh);this.siteMesh=null;}return;}
    if(!this.siteMesh)this.createConstructionSite(site);
    if(this.siteMesh){const h=.25+site.progress*.8;this.siteMesh.userData.posts.forEach(p=>p.scale.y=h);this.siteMesh.userData.progress.scale.x=Math.max(.05,site.progress*1.5);}
  }
  setupCamera(){
    const el=this.renderer.domElement;this.dragMode=null;this.last={x:0,y:0};this.pointers=new Map();
    const down=e=>{this.pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});this.last={x:e.clientX,y:e.clientY};this.dragMode=e.button===2?'rotate':e.button===1?'pan':e.pointerType==='touch'?'rotate':null;if(this.dragMode)el.setPointerCapture(e.pointerId);};
    const move=e=>{const old=this.pointers.get(e.pointerId);if(!old)return;const dx=e.clientX-old.x,dy=e.clientY-old.y;this.pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});if(this.pointers.size>=2){const pts=[...this.pointers.values()],d=Math.hypot(pts[0].x-pts[1].x,pts[0].y-pts[1].y);if(this.pinchDistance)this.spherical.radius=THREE.MathUtils.clamp(this.spherical.radius+(this.pinchDistance-d)*.035,12,52);this.pinchDistance=d;return;}if(!this.dragMode)return;if(this.dragMode==='rotate'){this.spherical.theta-=dx*.006;this.spherical.phi=THREE.MathUtils.clamp(this.spherical.phi+dy*.004,.32,1.38);}else{const pan=new THREE.Vector3(dx*.025,0,dy*.025).applyAxisAngle(new THREE.Vector3(0,1,0),this.spherical.theta);this.target.x-=pan.x;this.target.z+=pan.z;}};
    const up=e=>{this.pointers.delete(e.pointerId);if(this.pointers.size<2)this.pinchDistance=null;if(!this.pointers.size)this.dragMode=null;};
    el.addEventListener('pointerdown',down);el.addEventListener('pointermove',move);el.addEventListener('pointerup',up);el.addEventListener('pointercancel',up);el.addEventListener('contextmenu',e=>e.preventDefault());
    el.addEventListener('wheel',e=>{this.spherical.radius=THREE.MathUtils.clamp(this.spherical.radius+e.deltaY*.025,12,52);},{passive:true});
    el.addEventListener('click',e=>{const r=el.getBoundingClientRect();this.pointer.x=((e.clientX-r.left)/r.width)*2-1;this.pointer.y=-((e.clientY-r.top)/r.height)*2+1;this.raycaster.setFromCamera(this.pointer,this.camera);const hits=this.raycaster.intersectObjects(this.pickables,false);if(hits.length){this.selectedId=hits[0].object.userData.citizenId;this.onSelect(this.selectedId);}});
    this.keys=new Set();this.keydown=e=>this.keys.add(e.key.toLowerCase());this.keyup=e=>this.keys.delete(e.key.toLowerCase());window.addEventListener('keydown',this.keydown);window.addEventListener('keyup',this.keyup);
  }
  setRain(on){this.raining=on;this.scene.fog.color.set(on?0x718d91:0x9fc4c0);this.scene.background.set(on?0x718d91:0x9fc4c0);}
  onResize(){this.camera.aspect=innerWidth/innerHeight;this.camera.updateProjectionMatrix();this.renderer.setSize(innerWidth,innerHeight);this.renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));}
  update(dt,sim){
    const hour=sim.hour,daylight=Math.max(0,Math.sin((hour/24)*Math.PI*2-Math.PI/2)*.5+.5);
    this.sun.intensity=.28+daylight*2.65;this.ambient.intensity=.55+daylight*1.35;
    this.sun.color.setHSL(.105+daylight*.025,.52,.58+daylight*.15);
    this.water.position.y=-.06+Math.sin(performance.now()*.001)*.035;this.waterRings.forEach((r,i)=>{r.scale.setScalar(1+Math.sin(performance.now()*.0005+i)*.025);});
    this.fire.children[1].scale.y=.85+Math.sin(performance.now()*.009)*.2;this.fire.rotation.y+=dt*.2;
    this.animals.forEach(a=>{a.phase+=dt*1.2;a.think-=dt;if(a.think<=0){a.think=3+Math.random()*5;const angle=Math.random()*Math.PI*2,r=1+Math.random()*4;a.targetX=THREE.MathUtils.clamp(a.group.position.x+Math.cos(angle)*r,-29,29);a.targetZ=THREE.MathUtils.clamp(a.group.position.z+Math.sin(angle)*r,-29,29);}const dx=a.targetX-a.group.position.x,dz=a.targetZ-a.group.position.z,d=Math.hypot(dx,dz);if(d>.15){a.group.position.x+=dx/d*dt*.8;a.group.position.z+=dz/d*dt*.8;a.group.rotation.y=Math.atan2(dx,dz);}a.group.position.y=this.heightAt(a.group.position.x,a.group.position.z);a.legs.forEach((l,i)=>l.rotation.x=d>.15?Math.sin(a.phase*2+(i%2)*Math.PI)*.32:Math.sin(a.phase*.3)*.025);});
    const panSpeed=dt*12;if(this.keys.has('w')||this.keys.has('arrowup'))this.target.z-=panSpeed;if(this.keys.has('s')||this.keys.has('arrowdown'))this.target.z+=panSpeed;if(this.keys.has('a')||this.keys.has('arrowleft'))this.target.x-=panSpeed;if(this.keys.has('d')||this.keys.has('arrowright'))this.target.x+=panSpeed;
    const offset=new THREE.Vector3().setFromSpherical(this.spherical);this.camera.position.copy(this.target).add(offset);this.camera.lookAt(this.target);
    this.syncPeople(sim.population,dt);this.syncFields(sim.fields??[]);this.syncLivestock(sim.livestock?.domestic??0);this.updateConstruction(sim.construction);
    while(this.buildingCount<sim.buildings.length){const b=sim.buildings[this.buildingCount++];this.createHut(b.x,b.z);}
  }
  animate(){this.raf=requestAnimationFrame(()=>this.animate());const dt=Math.min(this.clock.getDelta(),.05);if(this.updateGame)this.updateGame(dt);this.renderer.render(this.scene,this.camera);}
  destroy(){cancelAnimationFrame(this.raf);window.removeEventListener('resize',this.resize);window.removeEventListener('keydown',this.keydown);window.removeEventListener('keyup',this.keyup);this.renderer.dispose();this.root.removeChild(this.renderer.domElement);}
}
