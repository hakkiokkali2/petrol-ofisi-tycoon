import { STAFF_DEFS } from "../../core/config";
import type { StaffMember } from "../../core/types";

const tasks:Record<string,string> = {
  fuel_service:"Yakıt dolumu", fuel_prepare:"Dolum hazırlığı", island_wipe:"Pompa temizliği",
  screen_check:"Ekran kontrolü", cashier_serve:"Kasa işlemi", shelf_restock:"Raf düzenleme",
  door_greet:"Karşılama", barista_brew:"Kahve hazırlığı", barista_serve:"Servis",
  counter_wipe:"Tezgâh temizliği", tech_repair:"Onarım", tech_spill:"Döküntü temizliği",
  tech_tire:"Lastik bakımı", tech_inspect:"Ekipman kontrolü", detail_garage:"Garaj bakımı",
  detail_wash:"Yıkama", detail_prep:"Yıkama hazırlığı", valet_greet:"Araç teslim alma",
  valet_guide_exit:"Çıkış yönlendirmesi", valet_patrol:"Otopark kontrolü",
  clerk_unload:"Mal kabul", clerk_rack:"Raf düzenleme", clerk_inventory:"Stok sayımı",
  clerk_dock:"Sevkiyat", security_chase:"Takip", security_patrol:"Devriye",
  manager_inspect:"Denetim", manager_terrace:"Saha kontrolü", manager_desk:"Ofis işleri"
};

export function staffRecord(m:StaffMember,p:{x:number;z:number},y:number,status:string|null,
  worker?:{task:string; moving:boolean; lane?:number}) {
  const task = worker && tasks[worker.task] || "Göreve hazır";
  const pump = worker?.lane != null ? " · Hat " + (worker.lane+1) : "";
  return {
    id:"staff:"+m.id, token:m.id, profileId:"staff", name:m.name,
    x:p.x,z:p.z,y,height:1.8,
    profileLabel:STAFF_DEFS[m.role].name+" · Sv. "+m.level+" · "+Math.floor(m.xp)+" XP",
    activity:(status || (worker?.moving ? "Yolda · " : "")+task+pump)+
      " · Enerji %"+Math.round(m.energy)+" · "+(m.shift==="day"?"Gündüz":"Gece")
  };
}
