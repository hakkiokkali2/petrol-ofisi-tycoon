import * as T from "three";

// Coordinates are in world metres. Keep the foreground low along the camera's
// south-west sight line. No dependence on the simulation's random stream.
export function planCountryside(seed = 27) {
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const trees = [];
  for (let i = 0; i < 104; i++) {
    const east = i < 60;
    trees.push({
      x: east ? 91 + random()*29 : -18 - random()*74,
      z: east ? -89 + random()*166 : -94 - random()*20,
      height: 3 + random()*6,
    });
  }
  return {
    trees,
    // centre, half extents, skew, crop
    fields: [
      [-84, -31, 14, 25, 2, "grain"], [-86, 16, 14, 19, -2, "soil"],
      [-43, 84, 25, 14, 3, "leaf"], [35, 88, 22, 17, -2, "grain"],
      [80, 32, 9, 26, 1, "grain"], [80,-27,9,28,-1,"leaf"],
      [44,-86,26,15,3,"soil"],
      // Opposite ends of the default camera's diagonal, beyond the lots.
      [83,-78,5,17,1,"grain"], [48,-120,22,14,-3,"leaf"],
      [82,-122,6,20,-1,"soil"], [43,-152,27,13,2,"grain"],
      [-87,63,11,16,2,"grain"], [-92,100,16,14,-2,"leaf"],
      [-43,117,24,12,-4,"soil"], [-41,149,22,15,3,"grain"],
      [98,-169,18,17,3,"leaf"], [45,-192,26,19,4,"soil"],
      [114,-209,19,18,-4,"grain"], [158,-194,14,22,3,"soil"],
      [77,-246,33,15,2,"leaf"],
      [-93,145,18,23,-3,"leaf"], [-139,108,19,34,3,"grain"],
      [-148,168,25,18,-3,"soil"], [-89,195,26,18,4,"grain"],
      [-43,192,12,19,2,"leaf"], [-186,142,8,30,1,"leaf"],
      [44,126,24,16,4,"soil"], [83,103,7,18,-1,"leaf"],
    ],
    houses: [[-29,-78,1],[-42,-82,1.2],[-55,-75,0.9],[-65,-86,1],[76,70,1.55]],
  };
}

// Bake static parts by detail tier into a single vertex-coloured draw per tier.
function layer(group, name, unlit = false) {
  const positions = [], colors = [], ranges = [];
  function add(shape, x,y,z, w,h,d, tint, yaw = 0, tilt = 0, tone = 1) {
    shape.scale(w,h,d).rotateZ(tilt).rotateY(yaw).translate(x,y,z);
    const pos = shape.attributes.position;
    const start = positions.length / 3;
    const color = new T.Color(tint);
    for (let i=0; i<(shape.index?.count ?? pos.count); i++) {
      const j = shape.index ? shape.index.getX(i) : i;
      positions.push(pos.getX(j),pos.getY(j),pos.getZ(j));
      colors.push(color.r,color.g,color.b);
    }
    ranges.push({start,end:positions.length/3,tint,tone});
    shape.dispose();
  }
  const box = (...args) => add(new T.BoxGeometry(), ...args);
  function finish() {
    const geo = new T.BufferGeometry();
    geo.setAttribute("position",new T.Float32BufferAttribute(positions,3));
    geo.setAttribute("color",new T.Float32BufferAttribute(colors,3));
    geo.computeVertexNormals();
    const Material = unlit ? T.MeshBasicMaterial : T.MeshLambertMaterial;
    const mesh = new T.Mesh(geo,new Material({vertexColors:true}));
    mesh.name = name;
    group.add(mesh);
    return {mesh,ranges};
  }
  return {box,add,finish};
}

const grain = 0xd8ac4e, soil = 0xa77650, leaf = 0x82a447;
function drawField(base, fine, [x,z,w,d,skew,crop]) {
  const tint = {grain,soil,leaf}[crop];
  // Shear in field coordinates so even short harvesting tracks follow both edges.
  function strip(batch, offset, halfWidth, halfDepth, y, color, tone = 1) {
    const shape = new T.PlaneGeometry(halfWidth*2,halfDepth*2).rotateX(-Math.PI/2);
    const p = shape.attributes.position;
    for(let i=0;i<p.count;i++) p.setX(i,p.getX(i)+p.getZ(i)*skew/d);
    batch.add(shape,x+offset,y,z,1,1,1,color,0,0,tone);
  }
  strip(base,0,w,d,-0.061,tint);
  strip(base,0,w+0.65,d+0.65,-0.072,0xc4a477);
  if (Math.abs(z)>105 || Math.abs(x)>110) {
    // Broad furrows remain readable at overview scale without dense detail.
    for (let i = -w + 2; i < w - 1; i += 3.8)
      strip(fine, i, 0.52, d-0.8, -0.053, tint, crop === "grain" ? 0.76 : 0.67);
    return;
  }
  if(crop==="grain") {
    for(let i=1;i<2*w-0.8;i+=5) {
      strip(fine,i-w,0.48,d-0.5,-0.055,tint,1.24);
      for(const track of [1.2,2.3]) if(i+track<2*w-0.5)
        strip(fine,i-w+track,0.16,d-1.2,-0.054,tint,0.63);
    }
  } else {
    const leafy = crop==="leaf";
    for(let i=1;i<2*w-0.6;i+=leafy?2.1:1.35) {
      strip(fine,i-w,leafy?0.68:0.24,d-0.65,-0.055,tint,leafy?0.46:0.59);
      if(leafy) strip(fine,i-w-0.14,0.36,d-1.2,-0.049,tint,1.19);
    }
  }
  for(let i=0;i<3;i++) {
    const dz = (i-1)*d*0.57;
    fine.add(new T.IcosahedronGeometry(1),x-w-1.3+skew*dz/d,0.14,z+dz,
      0.74,0.58,1+i*0.26,i===1?0x547235:0x648444,i);
  }
}
function drawFarm(base, fine, lights, [x,z,s], style) {
  const barn = style==="barn", tall = style==="upper";
  const wall = barn?0xb06745:tall?0xf1dfbb:0xe4c799;
  const roof = barn?0x783d31:tall?0xa4442d:0xb75a37;
  const h = tall?6.1:barn?4.1:3.35;
  const half = barn?4.35:3.5;
  const timber = 0x593827;
  function part(batch,dx,y,dz,w,height,depth,tint,tilt=0) {
    batch.box(x+dx*s,y*s,z+dz*s,w*s,height*s,depth*s,tint,0,tilt);
  }
  part(base,0,h/2,0,2*half,h,5,wall);
  part(base,0,0.18,0,2*half+0.22,0.5,5.2,0x908270);
  // A triangular prism closes the two gables at the exact roof pitch.
  const rise = half*Math.tan(0.4);
  base.add(new T.CylinderGeometry(1,1,1,3).rotateX(Math.PI/2).rotateZ(Math.PI),
    x,(h+rise/3)*s,z,half*s*2/Math.sqrt(3),2*rise*s/3,5*s,wall);
  const run = half+0.48;
  for(const side of [-1,1]) {
    part(base,side*run/2,h+rise-run*Math.tan(0.4)/2,0,run/Math.cos(0.4)+0.05,0.27,5.94,roof,-side*0.4);
    part(fine,side*run,h-0.27,0,0.17,0.23,5.95,timber);
    // Low rails leave a wide entrance to the yard.
    for(const dz of [-1,1.8,4.6])
      part(fine,side*(half+1.05),0.46,dz,0.18,1.06,0.18,timber);
    for(const y of [0.34,0.79])
      part(fine,side*(half+1.05),y,1.8,0.12,0.13,5.7,0xc19461);
    for(let floor=0;floor<(tall?2:1);floor++){
      const y = 1.8+floor*2.83, dx = side*(half-1.32);
      part(fine,dx,y,2.55,1.48,1.57,0.14,timber);
      part(lights,dx,y,2.63,1.14,1.22,0.04,0xffcb80);
      part(fine,dx,y,2.68,0.09,1.23,0.08,timber);
      part(fine,dx,y-0.74,2.69,1.58,0.16,0.34,0xf0ddc0);
      part(lights,side*(half+0.02),y,0,0.06,1.26,1.39,0xffcb80);
    }
  }
  part(base,0,h+rise+0.1,0,0.28,0.2,6,roof);
  if(tall) part(base,0,3.09,0,7.24,0.29,5.23,timber);
  part(base,0,barn?1.68:1.22,2.57,barn?3.87:1.45,barn?3.36:2.44,0.17,timber);
  if(barn) {
    for(const side of [-1,1]) {
      part(fine,side*0.91,1.63,2.68,1.7,3.11,0.08,0x895334);
      part(fine,side*0.91,1.63,2.75,0.19,3.44,0.1,0xd1ae82,side*0.47);
    }
    part(fine,0,3.52,2.69,4.36,0.22,0.35,0xe0c19a);
  } else {
    part(base,2,h+1.03,-1,0.66,2.1,0.66,0x996849);
    part(fine,2,h+2.08,-1,0.86,0.21,0.86,timber);
    part(fine,0,2.53,2.87,2.1,0.17,1,roof);
  }
}

export function createCountryside(scene, plan = planCountryside()) {
  const group = new T.Group();
  group.name = "Anadolu";
  scene.add(group);
  const base = layer(group,"fields-and-ridges");
  const fine = layer(group,"village-and-woods");
  const lights = layer(group,"cottage-windows",true);
  for(const field of plan.fields) drawField(base,fine,field);
  // Low faceted ridges with overlapping shoulders, tallest on the far horizon.
  for (let i=0;i<17;i++) {
    const east = i < 9;
    const x = east ? 142 + 8*Math.cos(i) : -46 - (i-9)*18;
    const z = east ? -126 + i*30 : -141 + Math.sin(i)*8;
    base.add(new T.DodecahedronGeometry(1,0),x,-6,z,30,17+(i%4)*4,34,
      [0x748b85,0x829591,0x667f80][i%3],i);
  }
  for (const {x,z,height:h} of plan.trees) {
    fine.box(x,h*0.18,z,0.32,h*0.5,0.32,0x735034);
    fine.add(new T.ConeGeometry(1,1,6),x,h*0.56,z,h*0.28,h*0.91,h*0.28,
      h>6?0x305d49:0x437351);
  }
  // Dust track ending at the village, with a row of Lombardy poplars.
  base.box(-39,-0.065,-71,49,0.016,2.9,0xc9ae82,0.105);
  for (let i=0;i<8;i++) {
    const x = -19-i*5.7, z = -70.3+i*0.61;
    fine.box(x,1,z,0.26,2,0.26,0x704831);
    fine.add(new T.OctahedronGeometry(1),x,4,z,1.25,3+i%3*0.4,1.2,0x648444);
  }
  const styles = ["cottage","upper","cottage","barn","barn"];
  plan.houses.forEach((house,i)=>drawFarm(base,fine,lights,house,styles[i]));
  for(let i=0;i<6;i++) {
    fine.add(new T.CylinderGeometry(1,1,1,9).rotateZ(Math.PI/2),
      73+i%3*3,0.83,18+Math.floor(i/3)*6,2,0.9,0.9,0xe6c477);
    fine.add(new T.DodecahedronGeometry(1),-72-i*3,0.2,41+Math.sin(i)*2,1.6,0.94,1.2,0x888775);
    fine.add(new T.IcosahedronGeometry(1),-71-i*3,0.35,43+Math.sin(i)*2,1.4,1,1.4,0x597839);
  }
  const terrain = base.finish(), woods = fine.finish(), windows = lights.finish();
  windows.mesh.material.color.setHex(0x354857);
  const cloudGeo = new T.CircleGeometry(1,20).rotateX(-Math.PI/2);
  const shade = new Float32Array(cloudGeo.attributes.position.count*4);
  shade.fill(1);
  for(let i=7;i<shade.length;i+=4) shade[i]=0;
  cloudGeo.setAttribute("color",new T.BufferAttribute(shade,4));
  cloudGeo.scale(11,1,17).translate(-84,-0.042,-31);
  const cloud = new T.Mesh(cloudGeo,new T.MeshBasicMaterial({
    color:0x253d56,transparent:true,vertexColors:true,opacity:0.23,depthWrite:false,
  }));
  cloud.name = "cloud-shade";
  group.add(cloud);

  const wet = layer(group,"wet-verge",true);
  for(const side of [-1,1]) for(let i=0;i<5;i++){
    const patch = new T.CircleGeometry(1,10).rotateX(-Math.PI/2);
    wet.add(patch,side*(9+i%2),-0.06,side*(62+i*5),0.66,1,1.2+i%3*0.45,0x435766,0.13);
  }
  const water = wet.finish().mesh;
  water.material.transparent = true;
  water.material.depthWrite = false;
  const wingGeo = new T.BufferGeometry();
  const verts = [];
  for(let i=-2;i<=2;i++){
    const x=37+i*1.7, z=-81+Math.abs(i)*1.9, y=10+0.4*i;
    for(const side of [-1,1]) verts.push(x,y,z,x+side*0.88,y,z+0.24,x,y,z+0.4);
  }
  const wings = new T.Float32BufferAttribute(verts,3);
  wingGeo.setAttribute("position",wings);
  const birds = new T.Mesh(wingGeo,new T.MeshBasicMaterial({color:0x3b4852,side:T.DoubleSide}));
  birds.name="swallows";
  group.add(birds);
  const palettes = {
    spring:[0xbacc79,0x997457,0x76ad51,0x74a94d],
    summer:[grain,soil,leaf,0x648444],
    autumn:[0xd5a45d,0x936748,0x9a904e,0xc38735],
    winter:[0xaba686,0x816e60,0x829085,0x75806c],
  };
  const keys = [grain,soil,leaf,0x648444];
  const color = new T.Color(), day = new T.Color(0x354857), night = new T.Color(0xffeed0);
  let lastSeason, lastRain, lastTime, moisture = 0;
  function update(time,season,dusk,raining,quality,reduced) {
    if(lastTime !== undefined && time < lastTime) moisture = 0;
    const dt = lastTime === undefined ? 0 : Math.max(0,time-lastTime);
    lastTime = time;
    moisture = raining ? 1 : Math.max(0,moisture-dt/36);
    if(season!==lastSeason || raining!==lastRain){
      const palette = palettes[season] ?? palettes.summer;
      for(const layer of [terrain,woods]){
        const colors = layer.mesh.geometry.attributes.color;
        for(const {start,end,tint,tone} of layer.ranges){
          const idx = keys.indexOf(tint);
          color.setHex(palette[idx] ?? tint).multiplyScalar(tone);
          if(raining) color.multiplyScalar(0.77);
          for(let i=start;i<end;i++) colors.setXYZ(i,color.r,color.g,color.b);
        }
        colors.needsUpdate=true;
      }
      lastSeason=season;
      lastRain=raining;
    }
    const high = quality==="high";
    woods.mesh.visible=quality!=="battery";
    windows.mesh.material.color.copy(day).lerp(night,dusk*dusk);
    water.visible=woods.mesh.visible && moisture>0;
    water.material.opacity=0.53*moisture;
    cloud.visible=high && !reduced && !raining && dusk<0.5;
    if(cloud.visible) cloud.position.z=7*Math.sin(time*0.055);
    const phase=time%58;
    birds.visible=high && !reduced && !raining && dusk<0.45 && phase<17;
    if(birds.visible){
      birds.position.x=phase*2.4-18;
      birds.position.z=2*Math.sin(phase*0.41);
      for(let i=1;i<wings.count;i+=3){
        const id=Math.floor(i/6);
        const span=Math.min(1,phase,17-phase);
        wings.setX(i,verts[(i-1)*3]+(i%6===1?-1:1)*0.88*span);
        wings.setY(i,verts[i*3+1]+span*0.32*Math.sin(time*9+id*1.7));
      }
      wings.needsUpdate=true;
    }
  }
  update(0,"summer",0,false,"high",false);
  return {
    update,
    group,
    dispose() {
      group.removeFromParent();
      for(const mesh of group.children) {
        mesh.geometry.dispose();
        mesh.material.dispose();
      }
      group.clear();
    },
  };
}
