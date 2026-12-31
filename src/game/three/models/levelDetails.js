// Architectural details are merged by the same builder as the base shell.
// All additions stay on the roof or along existing walls, outside drive lanes.
const graphite = 0x263542, porcelain = 0xede7d8, brass = 0xd59c54;

export function skyRoom(b, floor, z, w, d, trim, terrace = false) {
  const h = 2.42, front = z + d / 2;
  b.soft(0, floor + h / 2, z, w, h, d, porcelain);
  b.box(0, floor + 0.16, z, w + 0.28, 0.32, d + 0.24, graphite);
  b.windowFront(0, floor + 1.35, front, w - 0.55, 1.55, {mullions: 3, frameColor: graphite});
  for (const side of [-1,1]) {
    b.windowSide(side*w/2, floor + 1.35, z, d - 0.52, 1.54, side, {mullions: 1, frameColor: graphite});
    b.box(side*(w/2-0.1), floor+1.27, front+0.08, 0.2, 2.08, 0.22, trim);
  }
  b.box(0, floor+h, z, w+0.6, 0.22, d+0.7, trim);
  b.box(0, floor+h+0.16, z, w+0.66, 0.12, d+0.76, graphite);
  if (terrace) {
    b.box(0,floor+0.14,front+0.47,w+0.36,0.22,1.15,trim);
    b.railing(-w/2,front+1,w/2,front+1,floor+0.25,{h:0.8,glass:true,color:graphite});
    for (const side of [-1,1]) {
      b.railing(side*w/2,front,side*w/2,front+1,floor+0.25,{h:0.8,color:graphite});
      b.planter(side*(w/2-0.46),floor+0.25,front+0.5,{size:0.5,potColor:porcelain});
    }
  }
  return floor+h+0.22;
}

export function bayFacade(b, lv, w, d, y, wash) {
  const trim = wash ? 0x159bb4 : 0xea8736;
  if (lv >= 2) {
    for (const side of [-1,1]) {
      const x = side*(w/2-0.12);
      b.box(x,y/2+0.04,d/2+0.12,0.31,y-0.08,0.28,graphite);
      b.box(x,y/2,d/2+0.27,0.17,y-0.48,0.05,trim);
      if (lv >= 4) {
        b.box(side*(w/2+0.06),y-0.45,0,0.13,0.42,d,trim);
        for(let i=0;i<lv-2;i++) {
          const z = -d/2 + (i+0.5)*d/(lv-2);
          b.box(side*(w/2+0.08),y/2+0.04,z,0.18,y-0.08,0.12,graphite);
        }
      }
    }
  }
  if(lv >= 5) {
    // A projecting portal and stepped roof lanterns.
    b.box(0,y+0.58,d/2,w+0.56,0.18,0.95,trim);
    for(const side of [-1,1]) {
      b.box(side*w/2,y+0.65,0,0.23,0.32,d,graphite);
      if(lv>=6) b.box(side*w/2,y+0.84,0,0.24,0.08,d,trim);
    }
  }
  if (lv >= 3 && !wash) {
    // Tyre and alloy wheel mounted above the open workshop entrance.
    const radius = lv >= 6 ? 0.65 : 0.5;
    const hub = y+0.54+radius;
    b.cyl(0,hub,d/2-0.08,radius,radius,0.38,0x222b32,16,Math.PI/2,0,0);
    b.cyl(0,hub,d/2+0.13,radius*0.64,radius*0.64,0.08,0xcfd8da,12,Math.PI/2,0,0);
    b.cyl(0,hub,d/2+0.19,radius*0.42,radius*0.42,0.05,graphite,12,Math.PI/2,0,0);
    for(let k=0;k<5;k++){
      const angle=k*Math.PI*2/5;
      b.box(Math.sin(angle)*radius*0.23,hub+Math.cos(angle)*radius*0.23,d/2+0.23,0.08,radius*0.5,0.05,0xcfd8da,0,0,-angle);
    }
  }
  if(wash && lv>=3){
    for (const side of [-1,1]) {
      b.box(side*(w/2-0.32),y-0.14,d/2+0.33,0.3,0.52,0.14,trim);
      for(let i=0;i<lv-2;i++)
        b.box(side*(w/2-0.12),0.5+i*0.39,d/2+0.33,0.23,0.12,0.05,porcelain);
    }
    if(lv>=4) for(let k=0;k<5;k++){
      const rad = k%2 ? 0.19 : 0.29;
      b.cyl((k-2)*0.44,y+0.74+(k%2)*0.19,d/2-0.1,rad,rad,0.2,k%2?porcelain:trim,12,Math.PI/2,0,0);
    }
  }
  if(lv>=7) {
    const count = lv === 8 ? 3 : 2;
    for(let k=0;k<count;k++){
      const z = (k-(count-1)/2)*1.68;
      b.box(0,y+0.88,z,w-0.8,0.65,1.32,graphite);
      b.windowFront(0,y+1,z+0.66,w-1.12,0.35,{mullions:3});
      b.box(0,y+1.27,z,w-0.52,0.14,1.48,lv===8?trim:porcelain);
    }
  }
}

export function garageFront(b, lv, w, z, y, top) {
  for (const side of [-1,1]) {
    b.box(side*(w/2-0.15), y+1.52,z+0.13,0.32,3.04,0.33,graphite);
    if(lv>=2) {
      b.box(side*(w/2-0.15), y+1.53,z+0.31,0.15,2.82,0.05,brass);
      for(let i=0;i<3;i++)
        b.box(side*(w/2+0.08),y+1.52,z-0.35-i*0.37,0.2,3.04,0.14,brass);
    }
  }
  if (lv>=3) {
    for(const x of [-2.05,2.05]){
      for(const edge of [-1,1]) b.box(x+edge*1.62,y+1.42,z+0.17,0.1,2.8,0.12,brass);
      b.box(x,y+2.82,z+0.18,3.36,0.12,0.16,brass);
      for(let i=0;i<3;i++) b.box(x,y+0.6+i*0.7,z+0.15,3.12,0.055,0.06,porcelain);
    }
  }
  if(lv>=2) b.box(0,top+0.09,z-0.22,w+0.45,0.18,0.86,brass);
  if(lv>=3){
    b.box(0,top+0.36,z-2.62,w-0.9,0.72,2.58,graphite);
    b.windowFront(0,top+0.43,z-1.33,w-1.5,0.47,{mullions:5});
    b.box(0,top+0.8,z-2.62,w-0.58,0.15,2.84,brass);
  }
}
