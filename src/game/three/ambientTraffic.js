// A scheduled through lane on each side of the median. Station arrivals use
// the outer lanes at x = ±4. Only simulation time advances the schedule.
const distance = 312;
const speeds = { tir: 12, truck: 13, bus: 14, camper: 13, courier: 16,
  ambulance: 19, motorcycle: 18, minibus: 15 };
function schedule(sequence) {
  let duration = 0;
  const trips = sequence.split(" ").map((model,index) => {
    const speed = speeds[model] ?? 15 + index % 3;
    const start = duration;
    duration += distance / speed;
    return {model,speed,start,end:duration};
  });
  return {trips,duration};
}
const lanes = [
  schedule("van sedan tir suv courier taxi camper sedan bus motorcycle suv truck sedan minibus"),
  schedule("taxi truck sedan minibus suv van motorcycle sedan courier bus camper suv ambulance sedan tir"),
];
const forecast = [{}, {}];
// Check both through lanes while still on the shoulder, before committing to cross.
export function roadConflict(time, x, z, dx, speed) {
  if (Math.abs(x) < 5.6 || Math.abs(x) > 6.6 || x * dx >= 0) return false;
  for (const direction of [-1, 1]) {
    const arrival = Math.abs(x - direction * 1.26) / speed;
    sampleRoadTraffic(time + arrival, forecast);
    if (Math.abs(forecast[direction === 1 ? 1 : 0].z - z) < 26) return true;
  }
  return false;
}
export function sampleRoadTraffic(time, out) {
  for (let i=0; i<2; i++) {
    const {duration,trips} = lanes[i];
    const elapsed = time + (i ? 11 : 8);
    const cycle = Math.floor(elapsed/duration);
    const local = elapsed - cycle*duration;
    let j = 0;
    while(j+1<trips.length && local>=trips[j].end) j++;
    const trip = trips[j], v = out[i];
    v.direction = i ? 1 : -1;
    v.model = trip.model;
    v.token = (cycle*trips.length+j)*2+i;
    v.z = v.direction*((local-trip.start)*trip.speed-distance/2);
  }
}
