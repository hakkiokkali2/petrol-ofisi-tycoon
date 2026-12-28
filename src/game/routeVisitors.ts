import type Phaser from 'phaser';
import type { RuntimeGameState } from '../core/types';
import type { Trip } from '../core/routeTypes';
import { groupDelay } from '../core/routes';
import { doorOffset, makeRouteProps, routeVehicle, terminalTexture } from '../assets/routeTextures';
import { passengerModel, TRAVELER_KEYS, travelerStep } from '../assets/v23CharactersTextures';
import type { StationLayout } from './layout';

const clamp = (v:number) => Math.min(1,Math.max(0,v));
const mix = (a:number,b:number,t:number) => a+(b-a)*clamp(t);
type Image = Phaser.GameObjects.Image;

// A rendered visit has no authority over stock, payments, or the trip clock.
// All positions derive from persisted phase timing, including midway through a turn.
export function coachPose(trip:Trip) {
  const t=clamp(trip.elapsed/trip.duration);
  if(trip.phase==='arrival') {
    const approach=t/.42;
    if(t<.42) return { x:mix(730,124,approach*(1.63-.63*approach)), y:446, frame:0 };
    const u=clamp((t-.42)/.51);
    const arc=u<.8 ? u/.9 : 1-Math.pow(1-u,2)/.36;
    return { x:124-84*Math.sin(Math.PI*arc), y:373+73*Math.cos(Math.PI*arc), frame:Math.round(16*arc) };
  }
  const departure=trip.phase==='departure' ? clamp((t-.56)/.44) : 0;
  return { x:124+606*departure*departure, y:300, frame:16 };
}

function place(image: Image, texture: string) {
  if(image.texture.key!==texture) image.setTexture(texture);
  return image.setVisible(true);
}

// The economy advances at 10 Hz. Smooth motion between ticks without changing
// the persisted clock or allowing a frame to switch phases before the simulation.
export class TripClock {
  private serial = -1;
  private phase?: Trip['phase'];
  private sample = 0;
  private display = 0;

  frame(trip: Trip, dt: number, speed: number): Trip {
    const fresh = trip.serial !== this.serial || trip.phase !== this.phase ||
      trip.elapsed < this.sample || dt <= 0;
    this.display = fresh ? trip.elapsed : Math.min(trip.duration, trip.elapsed + 0.1 * speed,
      Math.max(trip.elapsed, this.display + dt));
    this.serial = trip.serial;
    this.phase = trip.phase;
    this.sample = trip.elapsed;
    return { ...trip, elapsed: this.display };
  }
}

export class RouteVisitors {
  private readonly scene:Phaser.Scene;
  private readonly layout:StationLayout;
  private readonly onTap?:()=>void;
  private readonly images:Image[]=[];
  private zone?: Phaser.GameObjects.Zone;
  private platform?:Image;
  private lamps:Image[]=[];
  private signs:Image[]=[];
  private cart?:Image;
  private server?:Image;
  private lanes:Image[]=[];
  private trays:Image[]=[];
  private vehicle?:Image;
  private party:{body:Image; bag:Image}[]=[];
  private activeSerial=-1;
  private previousServed=0;
  private queueShift=0;
  private readonly clock = new TripClock();

  constructor(scene:Phaser.Scene,layout:StationLayout,onTap?:()=>void) {
    this.scene=scene;
    this.layout=layout;
    this.onTap=onTap;
  }

  private image(x:number,y:number,key:string,z:number) {
    const sprite=this.scene.add.image(this.layout.worldW+x,y,key).setDepth(z);
    this.images.push(sprite);
    return sprite;
  }

  private setup(level:number) {
    makeRouteProps(this.scene);
    this.platform=this.image(0,200,terminalTexture(this.scene,level),4).setOrigin(0);
    this.image(-28,220,'route_path',3.9).setOrigin(0);
    this.lamps=[59,180].map(x=>this.image(x,250,'route_lamp',5));
    const motel=this.layout.hospitalityPlots[0];
    this.signs=[
      this.image(118,250,'route_line',6),
      this.image(motel.bounds.x+39-this.layout.worldW,motel.bounds.y+23,'route_motel',29),
      this.image(this.layout.entryX-this.layout.worldW,this.layout.highwayTopY-28,'route_arch',20),
    ];
    if(this.onTap) {
      this.zone=this.scene.add.zone(this.layout.worldW+111,327,210,244).setDepth(24).setInteractive({useHandCursor:true});
      this.zone.on('station:tap',this.onTap);
    }
  }

  update(state:RuntimeGameState,dt:number,night:number) {
    const {terminal,wins,active}=state.routes;
    const t = active && this.clock.frame(active, state.started ? dt : 0, state.settings.gameSpeed);
    if(!terminal&&!t&&!wins.some(Boolean)) {
      if(this.platform) this.destroy();
      return;
    }
    if(!this.platform) this.setup(terminal);
    const camera=this.scene.cameras.main;
    const right=camera.worldView.right-this.layout.worldW;
    while(212+384*this.lanes.length<right+80) {
      this.lanes.push(this.image(212+384*this.lanes.length,239,'road_extension',3.9).setOrigin(0));
    }
    place(this.platform!,terminalTexture(this.scene,terminal));
    this.lamps.forEach(l=>l.setAlpha(terminal>=3?night:0));
    this.signs[0].setVisible(wins[2]>0);
    this.signs[1].setVisible(wins[11]>0).setAlpha(.82+.18*night);
    this.signs[2].setVisible(wins[14]>0);
    if(!t||t.phase==='result') {
      if(this.activeSerial!==-1) {
        this.activeSerial=-1;
        this.cart?.setVisible(false);
        this.server?.setVisible(false);
        this.vehicle?.setVisible(false);
        for(const tray of this.trays) tray.setVisible(false);
        for(const p of this.party) { p.body.setVisible(false); p.bag.setVisible(false); }
      }
      return;
    }
    if(this.activeSerial!==t.serial) {
      this.activeSerial=t.serial;
      this.previousServed=t.served;
      this.queueShift=0;
      for(const p of this.party) { p.body.setVisible(false); p.bag.setVisible(false); }
    }
    const packing=t.phase==='departure'?clamp(t.elapsed/2):t.phase==='prep'?1-clamp(t.elapsed/1.4):0;
    this.cart??=this.image(193,350,'route_cart',12);
    this.server??=this.image(193,353,'staff_barista_0',11.9).setScale(.68);
    this.server.setVisible(packing<1).setAlpha(1-packing).setY(353+packing*18+Math.sin(t.elapsed*3)*.5);
    this.cart.setVisible(packing<1).setAlpha(1-packing).setY(350+packing*18);
    if(!this.trays.length) for(let i=0;i<3;i++) this.trays.push(this.image(184+i*9,352,'route_pack',12.1).setScale(.78));
    this.trays.forEach((tray,i)=>tray.setVisible(i<t.guests-t.served&&packing<1).setAlpha(1-packing).setY(352+packing*18));
    if(t.phase==='prep') {
      this.vehicle?.setVisible(false);
      return;
    }

    const city=Math.floor(t.chapter/3);
    const pose=coachPose(t);
    const open=t.phase==='service'||(t.phase==='departure'&&t.elapsed<t.duration*.53);
    const key=routeVehicle(this.scene,city,pose.frame,wins[city*3+2]>0,open);
    this.vehicle??=this.image(pose.x,pose.y,key,10).setOrigin(.5,71/112);
    place(this.vehicle,key).setPosition(this.layout.worldW+pose.x,pose.y).setAlpha(clamp((730-pose.x)/125));
    if(!open) {
      for(const p of this.party) { p.body.setVisible(false); p.bag.setVisible(false); }
      return;
    }
    if(t.served!==this.previousServed) {
      this.queueShift=1;
      this.previousServed=t.served;
    }
    this.queueShift=clamp(this.queueShift-dt*1.6);
    this.people(t,city,state.settings.quality==='battery');
  }

  private people(t:Trip,city:number,battery:boolean) {
    const door=124+doorOffset(city);
    const count=battery?Math.min(6,t.guests):t.guests;
    const served=Math.floor(t.served*count/t.guests);
    const split=Math.ceil(t.guests/2);
    const delay=groupDelay(t.chapter);
    const firstWave=delay?Math.ceil(count/2):count;
    const secondWaveClock=t.served<split ? 0 : delay-t.delay;
    // Keep the back benches open for served guests, including smaller groups.
    const seat=(n:number,person:number)=>n>=0?QUEUE[n]:REST[(person+t.serial*5)%REST.length];
    for(let i=0;i<count;i++) {
      // A rotation through the cast is a permutation, even after reloading a save.
      const index=passengerModel(t.regular,t.serial,i);
      const key=TRAVELER_KEYS[index];
      const p=this.party[i]??={
        body:this.image(door,311,key,13).setOrigin(.5,.84),
        bag:this.image(door,311,'route_pack',14).setScale(.78),
      };
      const walked=i<firstWave ? t.elapsed-i*.4 : secondWaveClock-(i-firstWave)*.45;
      const outbound=t.phase==='service'?clamp(walked/1.85):i>=firstWave&&t.served<split?0:1;
      const returning=t.phase==='departure'?clamp((t.elapsed/t.duration-.26*i/count)/.24):0;
      const alpha=clamp(outbound*5)*clamp((1-returning)*6);
      if(!alpha) { p.body.setVisible(false); p.bag.setVisible(false); continue; }
      const paid=i<served;
      const [cx,cy]=seat(i-served,i), [px,py]=seat(i-served+1,i);
      const edge=outbound-returning;
      const turn=4*edge*(1-edge);
      const x=mix(door,mix(cx,px,this.queueShift),edge)+turn*((i%3)-1)*9;
      const y=mix(310,mix(cy,py,this.queueShift),edge)+turn*8;
      const moving=outbound<1||returning>0||this.queueShift>0;
      const gait=Math.sin(t.elapsed*13+i);
      const seated=!moving&&cy>398 && cx>=108 && cx<=185;
      const frame=seated?travelerStep(this.scene,index,0):moving&&!battery?travelerStep(this.scene,index,gait<0?-1:1):key;
      const bob=moving?Math.abs(gait)*1.5:Math.sin(i+t.elapsed*2)*.35;
      const depth=13+y*.01;
      const worldX=this.layout.worldW+x;
      place(p.body,frame).setPosition(worldX,y-bob).setDepth(depth).setAlpha(alpha)
        .setFlipX(returning>0||(!moving&&index%2===1)).setScale(.7)
        .setAngle(moving?gait*3:(index%5-2)*1.4);
      p.bag.setVisible(paid).setAlpha(alpha).setDepth(depth+.001).setPosition(worldX+6,y-bob-6);
    }
    for(let i=count;i<this.party.length;i++) {
      this.party[i].body.setVisible(false);
      this.party[i].bag.setVisible(false);
    }
  }

  visibleGuests(){return this.party.filter(p=>p.body.visible).map(p=>({sprite:p.body}));}

  destroy() {
    this.zone?.destroy(); this.zone=undefined;
    for(const sprite of this.images) sprite.destroy();
    this.images.length=0;
    this.platform=this.server=this.cart=this.vehicle=undefined;
    this.party=[]; this.trays=[]; this.lamps=[]; this.signs=[]; this.lanes=[];
    this.activeSerial=-1;
  }
}

// Seats and standing places are assigned in service order, never by random frame.
const REST=[[108,407],[194,375],[132,408],[91,336],[162,408],[177,390],
  [185,407],[112,337],[93,391],[137,337],[156,391],[161,336]] as const;
const QUEUE=[
  [165,354],[146,353],[126,355],[107,360],
  [86,375],[109,378],[131,374],[155,377],
  [108,407],[132,408],[162,408],[185,407],
] as const;
