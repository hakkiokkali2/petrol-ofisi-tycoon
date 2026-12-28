export function chooseSubject<T extends {id:unknown}>(items:T[],recent:unknown[],roll:number):T|undefined{
  const fresh=items.filter(a=>!recent.includes(a.id));
  const pool=fresh.length?fresh:items;
  return pool[Math.floor(roll*pool.length)];
}
export function nightShade(n:number,mode?:string){
  return n*(mode==='dim'?.54:mode==='bright'?.32:.43);
}
export type Subject={id:unknown,x:number,y:number,kind:'car'|'person'|'shop'|'event',leaving?:boolean,owner?:number,entering?:boolean};
