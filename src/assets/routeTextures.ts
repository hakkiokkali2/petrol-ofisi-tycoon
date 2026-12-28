import type Phaser from 'phaser';
import { createHiDpiCanvasTexture } from './hiDpiTexture';

type Context = CanvasRenderingContext2D;
type Paint = string | CanvasGradient;
const ink = '#243146', cream = '#fff9df', sun = '#ffbf3b', sea = '#087e88';

function paint(c: Context) {
  function box(x: number,y: number,w: number,h: number,fill: Paint,r=0,edge='') {
    c.beginPath();
    c.roundRect(x,y,w,h,r);
    c.fillStyle = fill; c.fill();
    if (edge) { c.strokeStyle = edge; c.lineWidth = 1.2; c.stroke(); }
  }
  function oval(x: number,y: number,w: number,h: number,fill: Paint) {
    c.fillStyle=fill;
    c.beginPath(); c.ellipse(x,y,w,h,0,0,2*Math.PI); c.fill();
  }
  function gradient(y:number,h:number,...stops: string[]) {
    const g=c.createLinearGradient(0,y,0,y+h);
    stops.forEach((s,i)=>g.addColorStop(i/(stops.length-1),s));
    return g;
  }
  function sign(x:number,y:number,size:number,label:string,color=cream) {
    c.textAlign='center'; c.font='900 '+size+'px Arial';
    c.fillStyle=color; c.fillText(label,x,y);
  }
  return {box,oval,gradient,sign};
}

function shrub(c:Context,x:number,y:number,k:number) {
  const {oval}=paint(c);
  c.save(); c.translate(x,y); c.scale(k,k);
  oval(3,2,12,6,'#142c3750');
  for(const [dx,dy,r] of [[6,-5,6],[-6,-6,6],[0,-9,9]]) {
    oval(dx,dy,r,r,'#255438'); oval(dx-.4,dy-1,r*.85,r*.76,'#4b8b32');
    oval(dx-2,dy-3,r*.58,r*.45,'#8db934');
    oval(dx-2,dy-4,1.2,1.2,dx?'#fff5af':'#ffaf68');
  }
  c.restore();
}

// All site positions are local to the east edge of the original map.
// Two parallel approaches meet in a continuous elliptical turning lane.
function forecourt(c:Context,level:number) {
  const {box,oval,gradient,sign}=paint(c);
  c.translate(0,-200);
  function lane(color:string,width:number) {
    c.strokeStyle=color; c.lineWidth=width;
    c.beginPath(); c.moveTo(260,446); c.lineTo(124,446);
    c.ellipse(124,373,84,73,0,0.5*Math.PI,1.5*Math.PI);
    c.lineTo(260,300); c.stroke();
  }
  lane('#455059',66); lane('#e2e0d4',62); lane('#646d76',54); lane('#555e6b',46);
  c.setLineDash([9,10]); lane('#dde0d680',2); c.setLineDash([]);
  for(const [x,y,a] of [[100,446,Math.PI],[40,373,-Math.PI/2],[194,300,0]]) {
    c.save(); c.translate(x,y); c.rotate(a);
    c.strokeStyle='#fff8dc'; c.lineWidth=3;
    c.beginPath(); c.moveTo(-4,-6); c.lineTo(3,0); c.lineTo(-4,6); c.stroke(); c.restore();
  }

  // Tiled island, tactile kerb, steel bollards and passenger seats.
  box(71,326,143,95,'#344352',24);
  box(70,321,144,95,'#f7f2d9',24);
  box(73,323,138,89,gradient(323,89,'#c4c6bf','#e8d8bd'),21);
  for(let x=92;x<207;x+=16) box(x,329,1,77,'#747c832f');
  for(let y=342;y<411;y+=17) box(78,y,128,1,'#747c832f');
  for(let x=94;x<=186;x+=7) box(x,324,5,4,sun,1);
  for(const x of [87,198]) {
    oval(x+2,406,5,2,'#18243766'); box(x-2,397,4,9,ink,1); box(x-2,398,4,2,sun);
  }
  for(const x of [101,155]) {
    box(x,400,38,8,'#815237',2,ink);
    box(x,399,38,4,'#ecab5f',2);
    for (const f of [x+4,x+31]) box(f,406,3,4,ink);
  }
  if(level>=2){
    // Backlit departures board beside the pick-up counter.
    box(80,365,22,4,'#39405444',2);
    box(83,345,2,21,ink);box(96,345,2,21,ink);
    box(77,341,26,17,ink,2,'#f1ead4');
    for(let j=0;j<3;j++){
      box(80,344+j*4,3,2,j===0?'#66dc86':sun);
      box(85,344+j*4,12-j*2,1.4,'#ffdc87');
    }
    box(187,389,11,8,'#b84a30',2,ink);
    box(190,387,5,2,ink);
    box(201,380,6,13,'#426479',2,ink);
    box(201,382,6,2,cream);
  }
  if (level) {
    for(const y of [278,319]) box(79,y,98,2,sun);
    for(const x of [78,176]) for(const y of [278,309]) box(x,y,2,12,sun);
  }
  box(27,248,184,24,'#58697a',8);
  box(26,244,184,24,'#d3d8cf',8);
  for(let i=0;i<8;i++) box(60+i,277+i*7,14,3.5,'#fffbe7d5',1);
  shrub(c,15,287,.9); shrub(c,35,278,.7);
  if (level>=2) {
    box(51,226,136,34,gradient(226,34,'#273a50','#6b9caa','#cedddb'),3,ink);
    for(let x=55;x<190;x+=32) {
      box(x,224,4,38,'#455769',2,ink); box(x,226,1.3,34,cream);
      box(x+7,233,4,15,'#e9ffff4a',2);
    }
    for(const x of [65,129]) {
      box(x,246,46,10,'#aa562b',2,ink); box(x,250,46,4,'#ffb460',1);
      for(const dx of [4,38]) box(x+dx,255,3,5,ink);
    }
    const full=level===3;
    box(40,216,158,16,ink,5);
    box(40,209,158,19,gradient(209,19,full?'#9ceadb':'#ffd681',full?sea:'#eb7a32'),5,ink);
    for(let x=45;x<193;x+=14) box(x,211,7,15,'#ffffff59',2);
    box(41,224,156,5,full?'#0c636d':'#bb4127',2);
    if(full) for(const x of [51,173]) box(x,229,16,3,'#fff6be',1);
  }
  for (const x of [37,199]) {
    oval(x+2,260,10,4,'#17384450');
    box(x-6,249,12,11,'#98563a',3,ink); box(x-7,250,14,3,'#e48c44',1);
    oval(x,246,9,7,'#24554a'); oval(x-2,243,7,6,'#5b992e'); oval(x-3,241,4,3,'#acd55d');
  }
  const top=level>=2?207:217;
  if (level<2) for(const x of [76,158]) box(x,232,4,29,ink);
  box(64,top,109,19,ink,5,'#ece6cf');
  sign(118,top+13,10,['MOLA NOKTASI','YOLCU CEBİ','YOLCU DURAĞI','TERMİNAL'][level]);
}

export function terminalTexture(scene:Phaser.Scene,level:number) {
  const key='platform_'+level;
  createHiDpiCanvasTexture(scene,key,244,288,c=>forecourt(c,level));
  return key;
}

export function makeRouteProps(scene:Phaser.Scene) {
  const tex=(key:string,w:number,h:number,draw:(c:Context)=>void)=>createHiDpiCanvasTexture(scene,key,w,h,draw);
  tex('route_path',66,50,c=>{
    const {box}=paint(c);
    box(0,25,65,21,'#667481'); box(0,24,66,19,'#d3d8cf');
    for(let x=4;x<=60;x+=11) box(x,25,1,17,'#a7b3b4');
    shrub(c,32,22,.9); shrub(c,48,22,1.15);
  });
  tex('road_extension',384,268,c=>{
    const {box,oval}=paint(c);
    for(const y of [28,174]) {
      for(const [i,color] of ['#455059','#e2e0d4','#646d76','#555e6b'].entries()) {
        const d=[0,2,6,10][i]; box(0,y+d,384,66-2*d,color);
      }
      for(let x=5;x<380;x+=24) box(x,y+32,10,2,'#dde0d680',1);
      for(let x=12;x<384;x+=20) {
        shrub(c,x,y-2,.86+.12*Math.sin(x));
        shrub(c,x,y+82,.94+.09*Math.cos(x));
      }
    }
    for(const x of [42,117,248,311]) {
      oval(x+3,146,24,9,'#25553361');
      oval(x,134,19,17,'#234f32'); oval(x-2,130,16,14,'#39752e');
      oval(x-5,124,9,8,'#649937'); shrub(c,x+15,148,.7);
    }
  });
  tex('route_lamp',90,80,c=>{
    const g=c.createRadialGradient(45,37,0,45,37,40);
    g.addColorStop(0,'#fff5afac'); g.addColorStop(1,'#ffc46200');
    paint(c).box(0,0,90,80,g);
  });
  tex('route_cart',40,56,c=>{
    const {box,oval,sign,gradient}=paint(c);
    oval(21,51,18,4,'#131d3560');
    for(const x of [5,33]) { box(x,9,2,32,ink); oval(x,50,3,3,ink); }
    box(2,2,36,10,'#cc3927',3,ink);
    for(let x=5;x<=33;x+=8) box(x,3,4,9,cream,1);
    c.translate(0,12);
    box(4,24,32,13,gradient(24,13,'#f4af51','#b96128'),3,ink);
    box(2,21,36,5,cream,2,ink);
    sign(20,33,6,'SERVİS',ink);
  });
  tex('route_pack',11,13,c=>{
    const {box}=paint(c);
    box(3,1,5,6,cream,2,ink);
    box(1,4,9,8,'#e58836',1.5,ink); box(4,5,3,4,cream);
  });
  tex('route_line',80,18,c=>{
    const {box,sign}=paint(c);
    box(1,1,78,16,sea,4,cream); sign(40,12,9,'34  İSTANBUL');
  });
  tex('route_motel',68,22,c=>{
    const {box,sign}=paint(c);
    box(2,2,64,18,ink,4,'#fb8081'); c.shadowColor='#ff396a'; c.shadowBlur=5;
    sign(34,15,11,'MOTEL','#ffdb81');
  });
  tex('route_arch',106,56,c=>{
    const {box,sign,gradient}=paint(c);
    for(const x of [6,93]) { box(x,12,7,42,ink,2); box(x+1,12,2,39,sun); }
    box(1,2,104,19,gradient(2,19,'#134e82',ink),6,sun);
    sign(53,15,10,'★   AVRUPA   ★',sun);
  });
}

const lengths=[77,80,116,70,110];
export const doorOffset=(city:number)=>lengths[city]/2-19;
const colors=['#e35331','#ec9221','#0e98a4','#519445','#265cb5'];

// Draw the vehicle on three projected faces. Every turn frame shares the same
// wheelbase, livery, glass, vents and bodywork as the parked side view.
function vehicle(c:Context,city:number,angle:number,award:boolean,open:boolean) {
  const {box,oval,gradient,sign}=paint(c);
  const l=lengths[city], h=[30,31,36,27,36][city], w=29;
  const color=colors[city], cargo=city===1||city===4;
  const a=Math.cos(angle), b=Math.sin(angle);
  const ux=a-.28*b, uy=b*.52, vx=-b-.28*a, vy=a*.52;
  c.translate(70,71);
  const plane=(u:number,v:number,x:number,y:number,z:number)=>{
    c.save(); c.transform(u,v,0,1,ux*x+vx*y,uy*x+vy*y-z);
  };
  c.save(); c.transform(ux,uy,vx,vy,3,3);
  box(-l/2,-w/2,l,w,'#0a152952',9); c.restore();
  const glass=()=>gradient(2,16,'#9fddef','#37657a','#192c45');
  const hull=()=>gradient(0,h,'#fffcf1','#dee6eb','#a2b8c8');
  if(Math.abs(ux)>.01) {
    plane(ux,uy,-l/2,Math.sign(ux)*w/2,h);
    box(0,0,l,h-4,hull(),4,ink);
    box(1,h-10,l-2,6,color,2);
    box(3,h-6,l-6,1.5,sun);
    const end=cargo?l-22:2;
    if(cargo) {
      box(2,1,l-25,h-13,'#fdf6de',2,'#647990');
      for(let x=5;x<l-26;x+=4) box(x,3,1,h-17,'#8893a442');
      if (city===1 && award) {
        box(4,4,l-30,h-19,'#bb2b31',2);
        sign((l-22)/2,13,7,'POSTA');
      } else sign((l-23)/2,15,8,city===1?'06':'TIR',color);
    }
    box(end,2,l-end-2,h-15,glass(),3,ink);
    for(let x=end+3;x<l-9;x+=13) {
      box(x,3,2,h-17,'#ffffff58',1);
      if(x+9<l-5) box(x+8,2,2,h-15,ink);
    }
    if(city===2 && award) {
      for(let x=3;x<l-8;x+=10) {
        oval(x,h-10,5,3,'#2568ab'); oval(x,h-12,5,3,'#9cecff');
      }
      box(37,14,34,11,sea,3,cream); sign(54,22,8,'EGE');
    }
    box(l-24,2,12,h-5,open?ink:'#30465c',2,ink);
    if(open) for(let i=0;i<3;i++) box(l-23,h-6-i*3,10,1.4,i?cream:sun);
    else box(l-19,3,1,h-9,'#89bfd7');
    for(const x of [14,l-9,...(l>=110?[27]:[])]) {
      for(const [r,col] of [[7,ink],[5,'#141c27'],[3.6,'#e3edf3'],[2,'#657181']] as const) oval(x,h-4,r,r,col);
    }
    box(0,h-14,3,6,'#fd4938',1,ink);
    c.restore();
  }
  const facing=vx<0;
  if(Math.abs(vx)>.01) {
    plane(vx,vy,facing?l/2:-l/2,-w/2,h);
    box(0,0,w,h-4,hull(),4,ink);
    box(1,2,w-2,h-15,glass(),3,ink);
    box(3,4,w-6,2,'#ffffff66',1);
    box(0,h-12,w,6,color,2);
    box(6,h-11,w-12,5,ink,2);
    for (const x of [1,w-6]) box(x,h-11,5,4,facing?'#ffefab':'#ff3629',1,ink);
    box(10,h-7,9,3,cream,1,ink); c.restore();
  }
  c.save(); c.transform(ux,uy,vx,vy,0,-h);
  box(-l/2,-w/2,l,w,gradient(-14,w,'#fffef3','#e2ecf1'),4,ink);
  box(-l/2+3,-w/2+2,l-6,2,color,1);
  box(-l/2+3,w/2-4,l-6,2,color,1);
  box(-l/2+12,-8,25,16,'#c3d4df',3,'#899fae');
  for(let x=0;x<5;x++) box(-l/2+17+x*3,-6,1.5,11,'#657e90',1);
  if(l>90) box(10,-8,17,16,'#395369',2,'#adc8d8');
  c.restore();
}

export function routeVehicle(scene:Phaser.Scene,city:number,frame:number,won:boolean,open:boolean) {
  const award=won&&(city===1||city===2);
  const key=['route',city,frame,+award,+open].join('_');
  createHiDpiCanvasTexture(scene,key,140,112,c=>vehicle(c,city,Math.PI*(1+frame/16),award,open),{maxScale:2,mipmaps:false});
  return key;
}
