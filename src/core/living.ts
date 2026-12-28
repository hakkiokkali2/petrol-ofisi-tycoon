export function flow(hour:number){
  const night=hour>=21 || hour<6;
  const morning=hour>=6 && hour<10;
  const lunch=hour>=11 && hour<15;
  const evening=hour>=16 && hour<21;
  return {heavy:night?2.45:morning?.78:1, shuttle:morning?1.65:night?.65:1,
    courier:lunch?1.65:1, family:evening?1.4:1, taxi:morning?1.35:1};
}

export function vehicleLength(key:string){
  if(/moto/.test(key)) return 26;
  if(/lowbed|car_truck/.test(key)) return 85;
  if(/heavy_|car_bus/.test(key)) return 78;
  if(/minibus|shuttle|camper|reefer|ambulance|van/.test(key)) return 63;
  if(/suv|pickup|offroad/.test(key)) return 55;
  if(/^(car_|veh_)/.test(key)) return 47;
  return 0;
}

export function precipitation(season:string,hour:number,wet:boolean){
  const chance=season==='summer'?.16:season==='spring'?.52:season==='autumn'?.62:.56;
  return (chance+(hour<8?.07:0))*(wet?.5:1);
}
