import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';

const host = document.querySelector('#scene');
const statusEl = document.querySelector('#status');
const captionEl = document.querySelector('#caption');
const replayBtn = document.querySelector('#replay');

try {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x030303);
  const camera = new THREE.PerspectiveCamera( thirtyThreeFov(), 1, 0.1, 100 );
  camera.position.set(0, 0.05, 13.4);
  const renderer = new THREE.WebGLRenderer({antialias:true, alpha:false, powerPreference:'high-performance'});
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.8));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  host.appendChild(renderer.domElement);

  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene,camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(innerWidth,innerHeight),0.27,0.65,0.86);
  composer.addPass(bloom);

  scene.add(new THREE.HemisphereLight(0xe9e4d8,0x1b241a,1.65));
  const key = new THREE.DirectionalLight(0xffe8c9,3.2);
  key.position.set(-4.5,6,7); key.castShadow=true; key.shadow.mapSize.set(1024,1024); scene.add(key);
  const fill = new THREE.PointLight(0xd8e0cf,24,16,2); fill.position.set(-4,-1,4); scene.add(fill);
  const rim = new THREE.PointLight(0xffc477,38,16,2); rim.position.set(4,2,-1); scene.add(rim);
  const soft = new THREE.PointLight(0xffffff,9,12,2); soft.position.set(0,3,8); scene.add(soft);

  const bouquet = new THREE.Group(); scene.add(bouquet);
  const flowerRecords=[], stemRecords=[], leafRecords=[], dustRecords=[];
  const whitePetal = new THREE.MeshPhysicalMaterial({color:0xf4f0e6,roughness:.39,metalness:0,clearcoat:.22,clearcoatRoughness:.38,side:THREE.DoubleSide});
  const goldPetal = new THREE.MeshPhysicalMaterial({color:0xc98435,roughness:.43,metalness:.035,clearcoat:.25,side:THREE.DoubleSide});
  const stemMat = new THREE.MeshStandardMaterial({color:0x31513a,roughness:.82});
  const leafMat = new THREE.MeshPhysicalMaterial({color:0x294b32,roughness:.68,side:THREE.DoubleSide,clearcoat:.12});
  const veinMat = new THREE.MeshStandardMaterial({color:0x55734b,roughness:.8});
  const centreMat = new THREE.MeshStandardMaterial({color:0x9b5a18,roughness:.76});
  const pollenMat = new THREE.MeshStandardMaterial({color:0xe5ad42,roughness:.63});
  const goldCentreMat = new THREE.MeshStandardMaterial({color:0x754015,roughness:.7});
  const bowMat = new THREE.MeshPhysicalMaterial({color:0xb98a4d,roughness:.27,metalness:.18,clearcoat:1,clearcoatRoughness:.19,side:THREE.DoubleSide});
  const bowLightMat = new THREE.MeshPhysicalMaterial({color:0xd4ae76,roughness:.25,metalness:.14,clearcoat:1,side:THREE.DoubleSide});

  function petalGeometry(length,width,seed){
    const positions=[],uvs=[],indices=[];
    const rows=18,cols=8;
    for(let r=0;r<=rows;r++){
      const t=r/rows;
      const envelope=Math.pow(Math.sin(Math.PI*t),.62)*(0.76+0.24*t);
      for(let c=0;c<=cols;c++){
        const u=c/cols*2-1;
        const x=u*width*.5*envelope;
        const y=t*length;
        const cup=.045*(1-u*u)*Math.sin(Math.PI*t)+.022*Math.sin(t* Math.PI)*Math.cos(u*Math.PI*2+seed)*t;
        const curl=.035*Math.pow(Math.abs(u),2)*t*t;
        positions.push(x,y,cup+curl);
        uvs.push(c/cols,t);
      }
    }
    for(let r=0;r<rows;r++)for(let c=0;c<cols;c++){
      const a=r*(cols+1)+c,b=a+cols+1;
      indices.push(a,b,a+1,b,b+1,a+1);
    }
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
    g.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));
    g.setIndex(indices);g.computeVertexNormals();return g;
  }
  const petalGeos=Array.from({length:8},(_,i)=>petalGeometry(.49+(i%3)*.055,.17+(i%2)*.025,i*.7));

  function tubeBetween(parent,points,radius,material){
    const curve=new THREE.CatmullRomCurve3(points);
    const mesh=new THREE.Mesh(new THREE.TubeGeometry(curve,32,radius,7,false),material);
    mesh.castShadow=true;parent.add(mesh);return mesh;
  }
  function makeLeaf(parent,at,angle,size,phase){
    const shape=new THREE.Shape();
    shape.moveTo(0,0);shape.bezierCurveTo(.18,.24,.52,.29,.73,.18);
    shape.bezierCurveTo(.53,.02,.22,-.06,0,0);
    const geo=new THREE.ShapeGeometry(shape,18);
    const leaf=new THREE.Mesh(geo,leafMat);
    leaf.position.copy(at);leaf.rotation.set(.1,angle,.25+phase);leaf.scale.setScalar(size);
    leaf.castShadow=true;parent.add(leaf);
    const veinCurve=new THREE.CatmullRomCurve3([new THREE.Vector3(0,0,.008),new THREE.Vector3(.22,.08,.014),new THREE.Vector3(.48,.14,.012),new THREE.Vector3(.68,.18,.004)]);
    const vein=new THREE.Mesh(new THREE.TubeGeometry(veinCurve,12,.006,4,false),veinMat);leaf.add(vein);
    leafRecords.push({object:leaf,delay:phase,baseScale:size});
  }
  function makeCentre(parent,scale,seed){
    const disk=new THREE.Mesh(new THREE.SphereGeometry(.17*scale,24,16),centreMat);
    disk.scale.set(1,.83,.38);disk.position.z=.055;disk.castShadow=true;parent.add(disk);
    const count=74;
    const geo=new THREE.SphereGeometry(.018*scale,6,5);
    const inst=new THREE.InstancedMesh(geo,pollenMat,count);
    const dummy=new THREE.Object3D();
    for(let i=0;i<count;i++){
      const a=i*2.399963+seed, r=.145*scale*Math.sqrt((i+.5)/count);
      dummy.position.set(Math.cos(a)*r,Math.sin(a)*r,.115*scale+.018*Math.sin(i*4));
      const s=.65+(i%4)*.12;dummy.scale.setScalar(s);dummy.updateMatrix();inst.setMatrixAt(i,dummy.matrix);
    }
    parent.add(inst);
    return {disk,inst};
  }
  function makeFlower(index,head,scale,seed){
    const flower=new THREE.Group();flower.position.copy(head);flower.scale.setScalar(scale);flower.rotation.z=(seed-.5)*.25;bouquet.add(flower);
    const petals=[],layers=[19,17];
    layers.forEach((count,layer)=>{
      for(let i=0;i<count;i++){
        const angle=(i/count)*Math.PI*2+(layer%2)*.16+seed*.25;
        const pivot=new THREE.Group();pivot.rotation.z=angle+(Math.sin(i*12.2+seed)*.035);
        const mesh=new THREE.Mesh(petalGeos[(i+index+layer)%petalGeos.length],whitePetal);
        mesh.position.y=.105*layer;mesh.rotation.z=(Math.sin(i*5.1+seed)*.045);
        mesh.castShadow=true;mesh.receiveShadow=true;pivot.add(mesh);flower.add(pivot);
        petals.push({pivot,mesh,fold:1.0+Math.sin(i*7+seed)*.12,layer});
      }
    });
    const centre=makeCentre(flower,1,seed);
    flowerRecords.push({group:flower,petals,centre,head:head.clone(),scale,seed,index,phase:seed*1.7,disperse:new THREE.Vector3(Math.sin(seed*13)*.8,Math.cos(seed*9)*.7,Math.sin(seed*4)*.6)});
    return flower;
  }
  function makeStem(head,seed,index){
    const root=new THREE.Group();root.position.set(0,-2.55,0);bouquet.add(root);
    const end=head.clone().sub(root.position);
    const bend=Math.sin(seed*17)*.22;
    const points=[new THREE.Vector3(0,0,0),new THREE.Vector3(end.x*.22+bend,-.15,end.z*.2),new THREE.Vector3(end.x*.62,end.y*.65,end.z*.7),end.clone().add(new THREE.Vector3(0,-.16,0))];
    const stem=tubeBetween(root,points,.018+(index%3)*.002,stemMat);
    stem.castShadow=true;
    const leaves=[];
    for(let j=0;j<2;j++){
      const t=.27+j*.2;
      const p=new THREE.Vector3().lerpVectors(points[1],points[2],t);
      p.x+=Math.sin(seed*11+j)*.04;
      const shape=new THREE.Shape();shape.moveTo(0,0);shape.bezierCurveTo(.2,.24,.54,.25,.68,.14);shape.bezierCurveTo(.43,.02,.2,-.05,0,0);
      const l=new THREE.Mesh(new THREE.ShapeGeometry(shape,14),leafMat);
      l.position.copy(p);l.rotation.set(.1,seed*5+j,.3+(j?-.8:.8));l.scale.setScalar(.62+(j*.12));root.add(l);
      const vc=new THREE.CatmullRomCurve3([new THREE.Vector3(0,0,.01),new THREE.Vector3(.28,.1,.012),new THREE.Vector3(.62,.14,.005)]);
      l.add(new THREE.Mesh(new THREE.TubeGeometry(vc,10,.005,4,false),veinMat));leaves.push(l);
    }
    stemRecords.push({root,stem,leaves,seed,index});
  }
  // Dense, hand-arranged flower heads: outer flowers lean outward, inner flowers face the lens.
  const layout=[
    [-1.05,1.25,-.2,.77],[-.62,1.95,.25,.82],[-.12,2.28,-.18,.84],[.48,2.05,.22,.84],[1.02,1.45,-.2,.78],
    [-1.38,.72,.28,.76],[-.88,.92,-.28,.88],[-.35,1.25,.18,.9],[.22,1.3,-.22,.91],[.78,.92,.24,.87],[1.35,.68,-.2,.75],
    [-1.12,.18,-.2,.8],[-.56,.35,.24,.91],[0,.48,-.12,.96],[.58,.32,.2,.9],[1.12,.12,-.25,.8],
    [-.82,-.42,.2,.82],[-.25,-.3,-.18,.9],[.34,-.34,.2,.9],[.88,-.42,-.2,.82],
    [-.2,2.72,.15,.68],[.72,2.5,-.2,.68],[-1.42,1.75,.2,.67]
  ];
  layout.forEach(([x,y,z,s],i)=>{
    const head=new THREE.Vector3(x,y,z);
    const seed=(i*0.61803398875)%1;
    makeStem(head,seed,i);
    makeFlower(i,head,s,seed);
  });

  // A few unopened buds sit between the flowers at the start of the sequence.
  const budMat=new THREE.MeshPhysicalMaterial({color:0x496b3e,roughness:.62});
  const buds=[];
  for(let i=0;i<12;i++){
    const a=i*2.4, x=Math.cos(a)*(.48+(i%3)*.28), y=.55+(i%4)*.52, z=.3*Math.sin(a);
    const g=new THREE.Group();g.position.set(x,y,z);bouquet.add(g);
    const bud=new THREE.Mesh(new THREE.SphereGeometry(.105,14,12),budMat);bud.scale.set(.78,1.45,.78);g.add(bud);
    for(let k=0;k<5;k++){const sepal=new THREE.Mesh(petalGeos[k%petalGeos.length],leafMat);sepal.scale.setScalar(.5);sepal.rotation.z=k*Math.PI*2/5;g.add(sepal);}
    buds.push({group:g,seed:i/12});
  }

  // Satin ribbon: curved, broad strips rather than a torus or wire-like bow.
  function ribbonStrip(points,width,material,parent){
    const curve=new THREE.CatmullRomCurve3(points);
    const seg=48, sides=8, verts=[],uv=[],idx=[];
    for(let i=0;i<=seg;i++){
      const t=i/seg,p=curve.getPoint(t),tan=curve.getTangent(t).normalize();
      let side=new THREE.Vector3().crossVectors(tan,new THREE.Vector3(0,0,1)).normalize();
      if(side.length()<.1)side.set(1,0,0);
      side.multiplyScalar(width*.5*(.9+.1*Math.sin(t*Math.PI)));
      for(let j=0;j<=sides;j++){
        const u=j/sides*2-1;
        const q=p.clone().addScaledVector(side,u);
        q.z+=.018*Math.cos(u*Math.PI)*Math.sin(t*Math.PI*2);
        verts.push(q.x,q.y,q.z);uv.push(j/sides,t);
      }
    }
    for(let i=0;i<seg;i++)for(let j=0;j<sides;j++){const a=i*(sides+1)+j,b=a+sides+1;idx.push(a,b,a+1,b,b+1,a+1);}
    const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));geo.setIndex(idx);geo.computeVertexNormals();
    const m=new THREE.Mesh(geo,material);m.castShadow=true;parent.add(m);return m;
  }
  const bow=new THREE.Group();bow.position.set(0,-2.03,.48);bouquet.add(bow);
  ribbonStrip([new THREE.Vector3(-.04,.03,0),new THREE.Vector3(-.55,.42,.08),new THREE.Vector3(-.93,.22,.12),new THREE.Vector3(-.72,-.04,.15),new THREE.Vector3(-.28,.02,.12),new THREE.Vector3(-.02,.02,.08)],.24,bowMat,bow);
  ribbonStrip([new THREE.Vector3(.04,.03,.02),new THREE.Vector3(.52,.45,.1),new THREE.Vector3(.91,.2,.14),new THREE.Vector3(.72,-.06,.17),new THREE.Vector3(.28,.02,.13),new THREE.Vector3(.02,.02,.08)],.24,bowLightMat,bow);
  ribbonStrip([new THREE.Vector3(-.08,-.02,.08),new THREE.Vector3(-.25,-.42,.16),new THREE.Vector3(-.37,-1.15,.12),new THREE.Vector3(-.22,-1.48,.1)],.31,bowLightMat,bow);
  ribbonStrip([new THREE.Vector3(.08,-.02,.1),new THREE.Vector3(.29,-.45,.17),new THREE.Vector3(.47,-1.12,.12),new THREE.Vector3(.28,-1.43,.1)],.31,bowMat,bow);
  const knot=new THREE.Mesh(new THREE.SphereGeometry(.16,24,18),bowLightMat);knot.scale.set(1.15,.7,.55);knot.position.set(0,.03,.2);bow.add(knot);

  // A few tiny drifting petals catch the warm rim light.
  const dustMat=new THREE.MeshBasicMaterial({color:0xe5d7bd,transparent:true,opacity:.55,side:THREE.DoubleSide});
  for(let i=0;i<26;i++){
    const m=new THREE.Mesh(petalGeos[i%petalGeos.length],dustMat);
    m.scale.setScalar(.12+((i*7)%5)*.025);m.position.set(Math.sin(i*7)*2.1,((i*13)%50)/10-2.2,-.6+(i%4)*.2);scene.add(m);
    dustRecords.push({mesh:m,seed:i});
  }

  const tieGlow=new THREE.PointLight(0xd49c53,0,4,2);tieGlow.position.set(0,-2.1,1);scene.add(tieGlow);
  const clock=new THREE.Clock();let elapsed=0,paused=false;
  const duration=17.8;
  const smooth=t=>{t=THREE.MathUtils.clamp(t,0,1);return t*t*(3-2*t);};
  const range=(t,a,b)=>smooth((t-a)/(b-a));
  const captions=[
    [0,'A quiet beginning.'],[1.6,'The stems find their shape.'],[3.1,'Petals opening to the light.'],
    [5.2,'A little world in full bloom.'],[9,'Turning toward golden hour.'],[12,'Still, and full of life.'],[15.1,'And then, gently, away.']
  ];
  function animateScene(t){
    const growth=range(t,.35,3.5), bloom=range(t,2.05,4.6);
    const gold=range(t,8.35,10.1), dissolve=range(t,14.55,16.65);
    stemRecords.forEach((r,i)=>{
      const local=range(t,.2+(r.seed*.35),2.45+(r.seed*.5));
      r.root.scale.y=Math.max(.001,local);
      r.leaves.forEach((l,j)=>{const q=range(t,1.35+j*.16+r.seed*.2,2.8+j*.16+r.seed*.2);l.scale.setScalar((.62+j*.12)*q);});
    });
    flowerRecords.forEach((f,i)=>{
      const localBloom=range(t,2.15+f.seed*.65,4.0+f.seed*.6);
      const budGrowth=range(t,1.55+f.seed*.3,2.8+f.seed*.35);
      const scatter=dissolve;
      f.group.scale.setScalar(f.scale*(.035+.965*budGrowth)*(1-.96*scatter));
      f.group.position.copy(f.head).addScaledVector(f.disperse,scatter*1.8);
      f.petals.forEach((p,j)=>{
        const stagger=(j%7)*.035;
        const open=range(t,2.4+f.seed*.55+stagger,4.05+f.seed*.55+stagger);
        p.pivot.rotation.x=(1-open)*1.23*p.fold;
        p.pivot.scale.setScalar(.12+.88*open);
        p.mesh.material=whitePetal;
        p.mesh.material.color.copy(new THREE.Color(0xf4f0e6).lerp(new THREE.Color(0xc78335),gold));
      });
      f.centre.disk.material.color.copy(new THREE.Color(0x9b5a18).lerp(new THREE.Color(0x784018),gold));
      f.centre.inst.material.color.copy(new THREE.Color(0xe5ad42).lerp(new THREE.Color(0xc98536),gold));
      f.group.rotation.y=.08*Math.sin(elapsed*.7+f.phase);
      f.group.rotation.z=(f.seed-.5)*.25+.025*Math.sin(elapsed*.55+f.phase);
    });
    buds.forEach((b,i)=>{
      const p=range(t,.9+b.seed*.4,2.8+b.seed*.4);
      b.group.scale.setScalar(Math.max(.001,1-p*.96)*(1-dissolve));
      b.group.rotation.z=.15*Math.sin(elapsed+i);
    });
    bow.scale.setScalar(.001+.999*range(t,2.7,4.2)*(1-dissolve));
    bow.rotation.z=.012*Math.sin(elapsed*.6);
    tieGlow.intensity=1.8*growth*(1-dissolve);
    dustRecords.forEach(d=>{
      const a=elapsed*.18+d.seed;
      d.mesh.position.y+=Math.sin(a)*.0018;
      d.mesh.position.x+=Math.cos(a*.7)*.001;
      d.mesh.rotation.z=Math.sin(a)*.5;
      d.mesh.material.opacity=.18+.22*(.5+.5*Math.sin(a*2));
    });
    let label=captions[0][1];for(const [at,txt] of captions){if(t>=at)label=txt;}captionEl.textContent=label;
  }

  function resize(){
    const w=host.clientWidth,h=host.clientHeight;
    camera.aspect=w/h;camera.fov=thirtyThreeFov();camera.updateProjectionMatrix();
    renderer.setSize(w,h);composer.setSize(w,h);
  }
  function tick(){
    requestAnimationFrame(tick);
    const dt=Math.min(clock.getDelta(),.04);elapsed+=dt;
    const t=(elapsed%duration);
    animateScene(t);
    composer.render();
  }
  replayBtn.addEventListener('click',()=>{elapsed=0;});
  window.addEventListener('resize',resize);
  resize();statusEl.textContent='';tick();
} catch(error) {
  console.error(error);
  statusEl.textContent='The 3D scene could not start. Check the browser console and internet connection.';
}
function thirtyThreeFov(){return 34;}
