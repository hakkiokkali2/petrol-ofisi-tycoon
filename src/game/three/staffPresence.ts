type Pose = {x:number; z:number; yaw:number};
type Route = {length:number; sample:(distance:number)=>Pose; blocked?:boolean};
type Track = Pose & {
  pending?:boolean; mode?:"shift"|"rest"|"return"; path?:Route;
  goal?:Pose; distance:number; walking?:boolean; arrived?:boolean;
};

// Render-only. Never changes worker assignments or the simulation clock.
export class StaffPresence {
  tracks = new Map<string,Track>();
  period = "";
  begin(period:string) {
    if (this.period && this.period !== period)
      for (const t of this.tracks.values()) t.pending = !t.mode;
    this.period = period;
  }
  step(id:string, work:Pose|undefined, rest:boolean, idle:boolean, destination:Pose,
       dt:number, route:(a:Pose,b:Pose)=>Route, yields:(x:number,z:number)=>boolean,
       snapIfArrived = false) {
    let t = this.tracks.get(id);
    if (!t) {
      t = {...(work ?? destination), distance:0};
      this.tracks.set(id,t);
    }
    t.walking = false;
    if (rest) {
      t.mode = "rest";
      t.pending = false;
    } else if (work) {
      // A new job during a crossing must return on foot, even if it is urgent.
      if (!idle && t.mode && Math.abs(t.x) < 6 && Math.abs(work.x) >= 6) {
        t.mode = "return";
      } else if (!idle) t.mode = undefined;
      else if (t.mode === "rest") t.mode = "return";
      else if (t.pending) {
        t.mode = "shift";
        t.pending = false;
      }
      if (!t.mode) {
        t.path = undefined;
        t.arrived = false;
        return Object.assign(t,work);
      }
    } else return t; // transient swap
    const goal = t.mode === "return" && work ? work : destination;
    if (rest && snapIfArrived && t.arrived) {
      // Worker is already resting inside the moved building (e.g. office): move with the building
      // instead of materializing at the empty previous lot.
      Object.assign(t, goal);
      t.goal = goal;
      t.path = undefined;
      t.distance = 0;
      return t;
    }
    if (!t.path || !t.goal || Math.hypot(goal.x-t.goal.x,goal.z-t.goal.z)>0.15) {
      t.goal = goal;
      t.distance = 0;
      t.path = route(t,goal);
      t.arrived = false;
    }
    if (Math.hypot(t.x-goal.x,t.z-goal.z)<0.01 && rest) {
      t.yaw = goal.yaw;
      t.goal = goal;
      t.arrived = true;
      return t;
    }
    if (t.path.blocked) return t;
    const d = Math.min(t.path.length,t.distance+dt*2.2);
    const next = t.path.sample(d);
    if (d>t.distance && yields(next.x,next.z)) return t;
    t.walking = d>t.distance;
    t.distance = d;
    Object.assign(t,next);
    if (d>=t.path.length) {
      Object.assign(t,goal);
      t.arrived = true;
      if (t.mode !== "rest") {
        t.mode = t.mode === "shift" ? "return" : undefined;
        t.path = undefined;
      }
    }
    return t;
  }
}
