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
      [78, 32, 10, 26, 1, "grain"], [78,-27,10,28,-1,"leaf"],
      [44,-86,29,15,3,"soil"],
    ],
    houses: [[-29,-78,1],[-42,-82,1.2],[-55,-75,0.9],[-65,-86,1],[76,70,1.55]],
  };
}

// Bake static parts by detail tier into a single vertex-coloured draw per tier.
function layer(group, name, unlit = false) {
  const positions = [], colors = [], ranges = [];
  function add(shape, x,y,z, w,h,d, tint, yaw = 0, tilt = 0) {
    shape.scale(w,h,d).rotateZ(tilt).rotateY(yaw).translate(x,y,z);
    const pos = shape.attributes.position;
    const start = positions.length / 3;
    const color = new T.Color(tint);
    for (let i=0; i<(shape.index?.count ?? pos.count); i++) {
      const j = shape.index ? shape.index.getX(i) : i;
      positions.push(pos.getX(j),pos.getY(j),pos.getZ(j));
      colors.push(color.r,color.g,color.b);
    }
    ranges.push({start,end:positions.length/3,tint});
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

const grain = 0xd4b55e, soil = 0xaa7956, leaf = 0x88a552;
export function createCountryside(scene, plan = planCountryside()) {
  const group = new T.Group();
  group.name = "Anadolu";
  scene.add(group);
  const base = layer(group,"fields-and-ridges");
  const fine = layer(group,"village-and-woods");
  const lights = layer(group,"cottage-windows",true);
  for (const [x,z,w,d,skew,crop] of plan.fields) {
    const shape = new T.BoxGeometry();
    const p = shape.attributes.position;
    for (let i=0;i<p.count;i++) p.setX(i,p.getX(i)+p.getZ(i)*skew/w);
    const tint = {grain,soil,leaf}[crop];
    base.add(shape,x,-0.071,z,2*w,0.014,2*d,tint);
    for(let i=-w+1;i<w;i+=1.6)
      fine.box(x+i,-0.061,z,0.36,0.005,2*Math.hypot(d,skew)-0.6,tint,Math.atan2(skew,d));
  }
  // Low faceted ridges with overlapping shoulders, tallest on the far horizon.
  for (let i=0;i<17;i++) {
    const east = i < 9;
    const x = east ? 142 + 8*Math.cos(i) : -46 - (i-9)*18;
    const z = east ? -126 + i*30 : -141 + Math.sin(i)*8;
    base.add(new T.DodecahedronGeometry(1,1),x,-6,z,30,17+(i%4)*4,34,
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
  for(const [x,z,s] of plan.houses) {
    base.box(x,1.65*s,z,7*s,3.4*s,5*s,0xe1cba4);
    for(const side of [-1,1]) {
      base.box(x+side*1.93*s,4.05*s,z,4.35*s,0.27*s,5.8*s,0xa64d34,0,-side*0.4);
      lights.box(x+side*2*s,1.8*s,z+2.51*s,1.12*s,1.22*s,0.06,0xffcb80);
    }
    fine.box(x,1.17*s,z+2.52*s,1.3*s,2.38*s,0.12,0x674433);
    fine.box(x+2*s,4.45*s,z-s,0.66*s,2.1*s,0.66*s,0x996849);
    // Close the gable with a triangular prism running along the roof ridge.
    base.add(new T.CylinderGeometry(1,1,1,3).rotateX(Math.PI/2).rotateZ(Math.PI),
      x,3.86*s,z,4.04*s,1.11*s,5*s,0xe1cba4);
  }
  for(let i=0;i<6;i++) {
    fine.add(new T.CylinderGeometry(1,1,1,9).rotateZ(Math.PI/2),
      73+i%3*3,0.83,18+Math.floor(i/3)*6,2,0.9,0.9,0xe6c477);
    fine.add(new T.DodecahedronGeometry(1),-72-i*3,0.2,41+Math.sin(i)*2,1.6,0.94,1.2,0x888775);
    fine.add(new T.IcosahedronGeometry(1),-71-i*3,0.35,43+Math.sin(i)*2,1.4,1,1.4,0x597839);
  }
  const terrain = base.finish(), woods = fine.finish(), windows = lights.finish();
  windows.mesh.material.color.setHex(0x354857);
  return {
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
