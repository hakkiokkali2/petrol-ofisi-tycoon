import { marketMeta } from "./market.js";
import { officeMeta } from "./models/office.js";
import { architectureTargetIds, normalPumpIds } from "../../core/architecture";
import { createWorkshop } from "./workshop.js";
import { mix } from "../../core/forecourtAudio";
import { CAMERA_DISTANCE, fitGround } from "./camera";
import * as T from "three";
import { getParkingCapacity } from "../../core/config";
import { resolve, isStructureActive, items } from "./layout";
import { triggerStaffBreak } from "../../core/economy";
import {
  defaults,
  normalizePolicy,
  policies,
  frozen,
} from "../../core/stationPolicy";
import { isOccludedByBuilding } from "./customerHitTest.js";
import "./director.css";

const storageKey = "pot.station.9f";
const phases = {
  arrival: "Yanaşıyor",
  fill: "Yakıt alıyor",
  exit: "Ayrılıyor",
  service: "Serviste",
  transfer: "Parka gidiyor",
};
function plate(id) {
  let h = 17;
  for (const ch of id) h = (Math.imul(h, 31) + ch.charCodeAt(0)) >>> 0;
  return (
    String(1 + (h % 81)).padStart(2, "0") +
    " " +
    String.fromCharCode(65 + ((h >>> 8) % 26), 65 + ((h >>> 14) % 26)) +
    " " +
    (100 + ((h >>> 20) % 900))
  );
}

export function director({
  host,
  canvas,
  cam,
  renderer,
  rendererScene,
  draw,
  bays,
  visits,
  op,
  fleet,
  trucks,
  reset,
  closeCards,
  hidden,
  getTargetMeta,
}) {
  const state = fleet.state,
    zone = host.parentElement;
  const ui = document.createElement("section");
  ui.className = "director";
  ui.hidden = true;
  zone.append(ui);
  ui.innerHTML = `
    <div class="scene-tools"><button class="dir-open" data-do="open" title="Kamera ve analiz" aria-label="Kamera ve analiz">
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 4h6l2 3h3a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2h3z"/><circle cx="12" cy="13" r="4"/></svg></button></div>
    <aside hidden class="dir-panel" aria-label="İstasyon merkezi">
      <header><strong>İstasyon merkezi</strong><button data-do="close" aria-label="Kapat">×</button></header>
      <nav><button data-tab9="cam">Kamera</button><button data-tab9="data">Analiz</button><button data-tab9="rules">Otomasyon</button></nav>
      <div data-pane="cam">
        <button class="dir-primary" data-do="cinema">▶ Sinematik tur</button>
        <div class="dir-grid"><button data-do="road">Yol kenarı</button><button data-do="free">Serbest bakış</button>
        <button data-do="pick">Araç seç</button><button data-do="photo">Fotoğraf</button></div>
        <label>Tesis seç<select id="dir-sites"></select></label><button data-do="site">Tesise odaklan</button>
        <details class="sound-mix"><summary>İstasyon sesleri</summary></details>
        <p>Bir müşteriyi veya çalışanı takip etmek için bilgi kartını aç. Araç seçiminde doldurma işlemi tetiklenmez.</p>
      </div>
      <div data-pane="data" hidden>
        <strong>Son 60 oyun saniyesi</strong><p id="dir-report"></p>
        <label>Yoğunluk haritası<select id="dir-map"><option value="cars">Araçlar</option><option value="walk">Yayalar</option><option value="wait">Bekleyen trafik</option></select></label>
        <button data-do="heat">Haritada göster</button><p>Turuncu bölgeler daha uzun süre dolu kaldı. Yayalar görünür kişilerden örneklenir.</p>
      </div>
      <form data-pane="rules" hidden>
        <p>Bu cihazda 3D görünüm için geçerli. Otomatik tanker ve depo görevlisi gereksinimleri değişmez.</p>
        <label>Yakıt eşiği (%)<input name="fuel" type="number" min="0" max="70" required></label>
        <label>Ürün eşiği (%)<input name="supply" type="number" min="0" max="70" required></label>
        <small>0 = oyunun standart eşiği</small>
        <label>Korunacak bakiye (TL)<input name="reserve" type="number" min="0" max="1000000000" required></label>
        <label>Toplu siparişe para yetmezse<select name="priority"><option value="auto">En düşük stok</option><option value="marketStock">Market</option><option value="cafeStock">Kafe</option><option value="dinerStock">Lokanta</option></select></label>
        <label>Yorgunlukta ücretsiz mola<select name="rest"><option value="0">Elle</option><option>65</option><option>80</option><option>95</option></select></label>
        <label>Yoğunlukta doluma öncelik ver<input name="rush" type="checkbox"></label>
        <small>Hatların en az %75’i meşgulse otomatik mola bekler ve boş pompacılar en az ilerleyen doluma yardıma gider.</small>
        <div class="dir-grid"><button type="submit">Kaydet</button><button type="button" data-do="default">Sıfırla</button></div>
        <output></output>
      </form>
    </aside>
    <div class="dir-strip" hidden><span></span><div class="dir-tools">
      <button data-do="left" aria-label="Sola dön">↶</button><button data-do="right" aria-label="Sağa dön">↷</button>
      <button data-do="up" aria-label="Yüksel">↑</button><button data-do="down" aria-label="Alçal">↓</button>
      <button data-do="in">+</button><button data-do="out">−</button></div>
      <button data-do="light">Işık: Canlı</button><button data-do="pause">Durdur</button><button data-do="save">PNG indir</button><button data-do="stop">Çık</button>
    </div>
    <aside class="dir-car" hidden><strong></strong><p></p><button data-do="follow">Takip et</button><button data-do="dismiss">Kapat</button></aside>
    <canvas hidden></canvas>`;
  const $ = (q) => ui.querySelector(q),
    panel = $(".dir-panel"),
    strip = $(".dir-strip"),
    carCard = $(".dir-car"),
    heat = $("canvas"),
    form = $("form"),
    selector = $("#dir-sites");
  for(const [id,label] of Object.entries({motor:"Motor ve fren",nature:"Doğa",service:"Pompa ve yıkama"})){
    const row=document.createElement("label"), input=document.createElement("input");
    input.type="range"; input.min=0; input.max=100;
    const key="pot.sound."+id;
    try{
      const n=Number(localStorage.getItem(key)??55);
      if(Number.isFinite(n))mix[id]=Math.min(100,Math.max(0,n))/100;
    }catch{}
    input.value=mix[id]*100;
    input.oninput=()=>{mix[id]=Number(input.value)/100;try{localStorage.setItem(key,input.value)}catch{}};
    row.append(label,input);$(".sound-mix").append(row);
  }
  let pref = { ...defaults };
  try {
    pref = normalizePolicy(JSON.parse(localStorage.getItem(storageKey)));
  } catch {}
  function apply(p) {
    pref = p;
    if (Object.keys(defaults).some((k) => p[k] !== defaults[k]))
      policies.set(state, p);
    else policies.delete(state);
    for (const [k, v] of Object.entries(p)) {
      if (k === "rush") form.elements[k].checked = !!v;
      else form.elements[k].value = String(v);
    }
  }
  apply(pref);
  function save(p) {
    apply(p);
    try {
      localStorage.setItem(storageKey, JSON.stringify(p));
      $("output").textContent = "Kaydedildi";
    } catch {
      $("output").textContent = "Bu oturumda uygulandı";
    }
  }
  form.oninput = () => ($("output").textContent = "");
  form.onsubmit = (e) => {
    e.preventDefault();
    const raw = Object.fromEntries(new FormData(form));
    for (const k of ["fuel", "supply", "reserve", "rest"])
      raw[k] = Number(raw[k]);
    raw.rush = Number(form.elements.rush.checked);
    save(normalizePolicy(raw));
  };
  let light = 0,
    mode = "",
    target = null,
    selected = null,
    angle = -0.61,
    tilt = 0.54,
    width = 30,
    cycle = 0,
    timer = 0;
  const focus = new T.Vector3(),
    wanted = new T.Vector3(),
    point = new T.Vector3();
  let samples = [],
    sampleTime = 0,
    lastServed = 0,
    revision;
  const rotation = new T.Quaternion(),
    euler = new T.Euler();
  const cars = () =>
    Array.from(draw.poses.values()).filter(
      (c) => c.init && Number.isFinite(c.x),
    );
  function places() {
    return Object.keys(items).filter(
      (id) =>
        isStructureActive(state, id) &&
        !hidden.has(id) &&
        !id.startsWith("pump"),
    );
  }
  let appearanceHalf = 14;
  let appearanceCx = 0;
  let appearanceCy = 0;
  let lastViewportKey = "";
  function buildingHeightFor(id) {
    if (id === "board") return 7.2;
    if (id === "market") return marketMeta(state.facilities.market).roofY + 1.2;
    if (id === "office") return officeMeta(state.officeLevel).height;
    if (id === "freight") return 3.4;
    if (id?.startsWith("pump")) return 2.9;
    const meta = getTargetMeta?.(id);
    if (meta && Number.isFinite(meta.height) && meta.height > 0.5) {
      return meta.height;
    }
    return 4.5;
  }

  function buildingFocusFor(id) {
    const h = buildingHeightFor(id);
    if (id === "board") return { y: 3.6, bh: 7.8 };
    if (id === "market") {
      const mRoof = marketMeta(state.facilities.market).roofY;
      return { y: mRoof / 2 + 0.35, bh: mRoof + 5.2 };
    }
    if (id === "office") {
      const oRoof = officeMeta(state.officeLevel).roofY;
      return { y: oRoof / 2 + 0.35, bh: oRoof + 4.8 };
    }
    if (id === "freight") return { y: 1.65, bh: 5.2 };
    if (id?.startsWith("pump")) return { y: 1.35, bh: 4.3 };
    return { y: Math.max(1.1, h * 0.44), bh: Math.max(4.4, h + 2.8) };
  }

  function buildingFramingFor(id) {
    const p = resolve(state.layout3d?.current.moves ?? {}, id);
    const span = Math.max(p.w, p.h) * 2;
    const h = buildingHeightFor(id);
    if (id === "board") return { angle: p.angle, tilt: 0.25, width: 9 };
    if (id === "market") {
      return {
        angle: p.angle - 0.34,
        tilt: 0.39,
        width: 10.5 + marketMeta(state.facilities.market).roofY,
      };
    }
    if (id === "office") {
      return {
        angle: p.angle - 0.34,
        tilt: 0.36,
        width: 9.5 + officeMeta(state.officeLevel).roofY,
      };
    }
    if (id === "freight") return { angle: p.angle - 0.34, tilt: 0.39, width: 10.5 };
    if (id?.startsWith("pump")) return { angle: p.angle - 0.34, tilt: 0.39, width: 6.4 };
    const westFacing = id === "highwayCafe";
    return {
      angle: p.angle + (westFacing ? -1.12 : -0.38),
      tilt: h <= 2.4 ? 0.56 : 0.38,
      width: T.MathUtils.clamp(span * 1.15 + h * 0.65, 7.2, 34),
    };
  }

  const workshop = createWorkshop({
    zone,
    host,
    state,
    bus: fleet.bus,
    hidden,
    onOpen() {
      start("appearance", null, true);
      appearanceHalf = Math.max(4, (cam.right - cam.left) / 2);
      appearanceCx = 0;
      appearanceCy = 0;
      ui.hidden = false;
      strip.hidden = true;
      frozen.add(state);
      light = 0;
      workshop.setLightLabel("Işık: Canlı");
    },
    onClose() {
      if (mode === "appearance") end();
    },
    onFocusChange({ target: nextId, overview, refitOnly }) {
      if (overview) {
        target = { kind: "wide" };
        if (!refitOnly) {
          angle = -0.61;
          tilt = 0.58;
          width = 86;
        }
        return;
      }
      if (nextId === "allPumps") {
        target = { kind: "pumpsCenter" };
        if (!refitOnly) {
          angle = -0.58;
          tilt = 0.44;
          width = 24;
        }
        return;
      }
      target = { kind: "site", id: nextId };
      if (!refitOnly) {
        const f = buildingFramingFor(nextId);
        angle = f.angle;
        tilt = f.tilt;
        width = f.width;
      }
    },
    onCameraAction(cmd) {
      if (cmd === "left" || cmd === "right")
        angle += cmd === "left" ? -0.35 : 0.35;
      else if (cmd === "up" || cmd === "down")
        tilt = T.MathUtils.clamp(tilt + (cmd === "up" ? 0.13 : -0.13), 0.22, 1.35);
      else if (cmd === "in" || cmd === "out")
        width = T.MathUtils.clamp(width * (cmd === "in" ? 0.8 : 1.25), 3.2, 145);
    },
    onLightCycle() {
      light = (light + 1) % 4;
      return "Işık: " + ["Canlı", "Gündüz", "Akşam", "Gece"][light];
    },
    onRequestLayoutMode() {
      host.dispatchEvent(new Event("station-layout-edit"));
    },
  });

  host.addEventListener("station-appearance", (event) => {
    workshop.open(event.detail);
  });

  function pickBuilding(ray) {
    if (!workshop.isOpen) return false;
    const m = state.layout3d?.current.moves ?? {};
    let nearest = Infinity;
    let picked = null;
    const hitPt = new T.Vector3();
    for (const id of architectureTargetIds) {
      if (!isStructureActive(state, id) || hidden.has(id)) continue;
      const p = resolve(m, id);
      const h = buildingHeightFor(id);
      const bounds = new T.Box3().setFromCenterAndSize(
        new T.Vector3(p.x, h / 2, p.z),
        new T.Vector3(p.w * 2, h, p.h * 2),
      );
      if (ray.intersectBox(bounds, hitPt)) {
        const d = hitPt.distanceTo(cam.position);
        if (d < nearest) {
          nearest = d;
          picked = id;
        }
      }
    }
    if (picked) {
      workshop.selectTarget(picked, { focus: true, fromScene: true });
      return true;
    }
    return false;
  }

  function leave() {
    if (workshop.isOpen) {
      workshop.requestClose();
      return;
    }
    end();
  }
  function end(keepWorkshop = false) {
    if (!keepWorkshop && workshop.isOpen) workshop.closeNow();
    const restore = !!mode;
    mode = "";
    light = 0;
    target = selected = null;
    panel.hidden = strip.hidden = carCard.hidden = heat.hidden = true;
    $(".dir-open").hidden = false;
    $(".plan-open")?.removeAttribute("hidden");
    $('[data-do="stop"]').textContent = "Çık";
    zone.classList.remove("dir-focus");
    frozen.delete(state);
    if (restore) reset();
  }
  function start(next, who = null, keepWorkshop = false) {
    end(keepWorkshop);
    closeCards();
    mode = next;
    target = who;
    timer = 0;
    angle = -0.61;
    tilt = 0.54;
    width = 30;
    focus.set(0, 1, 0);
    if (next === "road") {
      angle = -1.25;
      tilt = 0.3;
      width = 45;
      focus.z = 6;
    }
    if (next === "site") {
      angle = resolve(state.layout3d?.current.moves ?? {}, who.id).angle;
      width = 25;
    }
    if (next === "free" || next === "photo") {
      cam.getWorldDirection(point);
      focus
        .copy(cam.position)
        .addScaledVector(point, (1 - cam.position.y) / point.y);
      width = Math.min(110, cam.right * 2);
    }
    strip.hidden = false;
    $(".dir-open").hidden = true;
    $(".plan-open")?.setAttribute("hidden", "");
    if (next === "appearance") $('[data-do="stop"]').textContent = "Vazgeç";
    zone.classList.add("dir-focus");
    $(".dir-tools").hidden = ["heat", "pick", "cinema"].includes(next);
    $('[data-do="save"]').hidden = $('[data-do="pause"]').hidden =
      next !== "photo";
    $('[data-do="light"]').hidden = next !== "photo" && next !== "appearance";
    $('[data-do="light"]').textContent = "Işık: Canlı";
    $('[data-do="pause"]').textContent = "Durdur";
    heat.hidden = next !== "heat";
    if (next === "heat") paint();
    $("span").textContent = {
      appearance: "",
      cinema: "Sinematik tur",
      road: "Yol kenarı",
      free: "Serbest bakış",
      photo: "Fotoğraf",
      pick: "Bir araca dokun",
      heat: $("#dir-map").selectedOptions[0].text + " · 60 sn",
      site: selector.selectedOptions[0]?.text,
      follow: "Takip",
    }[next];
  }
  function pose(t) {
    if (!t) return null;
    if (t.kind === "pumpsCenter") {
      const m = state.layout3d?.current.moves ?? {};
      const active = normalPumpIds.filter(
        (id) => isStructureActive(state, id) && !hidden.has(id),
      );
      if (!active.length) return { x: 0, z: 0 };
      let sx = 0,
        sz = 0;
      for (const id of active) {
        const p = resolve(m, id);
        sx += p.x;
        sz += p.z;
      }
      return { x: sx / active.length, z: sz / active.length };
    }
    if (t.kind === "site")
      return resolve(state.layout3d?.current.moves ?? {}, t.id);
    if (t.kind === "truck")
      return trucks[t.id].visible ? trucks[t.id].position : null;
    if (t.kind === "car") return cars().find((c) => c.token === t.id);
    return [...draw.staff, ...draw.customers].find(
      (p) => p.id === t.id && p.token === t.token,
    );
  }
  function nextShot() {
    const list = cars(),
      sites = places(),
      people = draw.customers,
      crew = draw.staff;
    const idx = Math.floor(cycle / 6);
    const pick = (a) => a[idx % a.length];
    const truck = ["fuel", "supply"].find((k) => trucks[k].visible);
    const shots = [
      () => pick(list) && { kind: "car", id: pick(list).token },
      () => pick(people),
      () => pick(sites) && { kind: "site", id: pick(sites) },
      () => pick(crew),
      () => truck && { kind: "truck", id: truck },
      () => ({ kind: "wide" }),
    ];
    do {
      target = shots[cycle++ % shots.length]();
    } while (!target);
    target = { ...target };
    width = target.kind === "wide" ? 112 : target.kind === "site" ? 32 : 22;
    angle = -0.9 + (cycle % 4) * 0.22;
    tilt = target.kind === "wide" ? 0.62 : 0.43;
    timer = 7;
  }
  function track(card) {
    const btn = document.createElement("button");
    btn.className = "dir-track";
    btn.textContent = "Takip et";
    btn.onclick = () => {
      if (card.dataset.who)
        start("follow", { id: card.dataset.who, token: card.dataset.token });
    };
    card.append(btn);
  }
  function info(c) {
    const b = bays.find((b) => b.txId === c.token);
    const park = op.parked.find((p) => (p.vehicleToken || p.id) === c.token);
    const visit =
      visits.find((v) => v.txId === c.token) ??
      op.extraVisits?.find((v) => String(v.id) === c.token);
    const paid =
      (b?.lastSoldAmount || park?.fuelSpentAmount || 0) +
      (park?.shopSpentAmount || visit?.settledAmount || 0);
    $(".dir-car strong").textContent = plate(c.token) + " · " + c.modelId;
    $(".dir-car p").textContent = [
      phases[b?.phase || park?.stage || visit?.phase] || "İstasyonda",
      b?.order?.fuel || park?.fuelType,
      b
        ? "Pompa " + (b.pump + 1)
        : park
          ? items[park.destination]?.[0] || "Otopark"
          : visit && items[visit.id]?.[0],
      paid ? Math.round(paid).toLocaleString("tr-TR") + " TL" : "",
    ]
      .filter(Boolean)
      .join(" · ");
  }
  function hit(ray, officeH) {
    let nearest = Infinity,
      found;
    for (const c of cars()) {
      const local = ray.clone();
      local.origin.sub(point.set(c.x, 0, c.z));
      const rot = new T.Matrix4().makeRotationY(-c.prevYaw);
      local.applyMatrix4(rot);
      const cross = local.intersectBox(
        new T.Box3(new T.Vector3(-1.15, 0, -2.4), new T.Vector3(1.15, 2, 2.4)),
        point,
      );
      if (!cross) continue;
      const d = local.origin.distanceTo(cross);
      if (
        d < nearest &&
        !isOccludedByBuilding(
          ray,
          ray.origin,
          d,
          state,
          state.layout3d?.current.moves ?? {},
          officeH,
          { excludeIds: hidden },
        )
      ) {
        nearest = d;
        found = c;
      }
    }
    if (found) {
      selected = { kind: "car", id: found.token };
      info(found);
      carCard.hidden = false;
    } else {
      carCard.hidden = true;
      selected = null;
    }
  }
  function sample() {
    const cells = { cars: [], walk: [], wait: [] };
    const cell = (p) => Math.round(p.x / 4) * 100 + Math.round(p.z / 4);
    for (const c of cars()) cells.cars.push(cell(c));
    for (const p of [...draw.customers, ...draw.staff])
      cells.walk.push(cell(p));
    const lanes = bays.filter(
      (b) =>
        b.enabled(state) && !hidden.has(b.heavy ? "freight" : "pump" + b.pump),
    );
    let busy = 0;
    for (const b of lanes) {
      if (b.phase !== "idle") busy++;
      const c = draw.poses.get(b.index);
      if (c && op.traffic.blocked(b) && ["arrival", "exit"].includes(b.phase))
        cells.wait.push(cell(c));
    }
    const occupancy = lanes.map((b) => b.phase !== "idle");
    samples.push({
      cells,
      busy,
      occupancy,
      total: lanes.length,
      served: state.stats.carsServed,
    });
    if (samples.length > 60) samples.shift();
    const percent = Math.round((100 * busy) / Math.max(1, lanes.length));
    if (
      pref.rest &&
      state.staffRoster.length &&
      !state.staffOps.restingSec &&
      state.staffOps.fatigue >= pref.rest &&
      (!pref.rush || percent < 75)
    ) {
      if (triggerStaffBreak(state).ok)
        fleet.bus.emit("staff:breakStarted", {
          instantPaid: false,
          durationSec: 12,
        });
    }
    const load =
      samples.reduce((n, s) => n + s.busy, 0) /
      Math.max(
        1,
        samples.reduce((n, s) => n + s.total, 0),
      );
    const capacity = getParkingCapacity(state.upgrades.parkingLot);
    const idle = lanes.filter(
      (_, i) =>
        samples.length >= 10 && samples.every((s) => s.occupancy[i] === false),
    );
    const top = Object.entries(state.facilityStats ?? {})
      .filter(([id, r]) => items[id] && state.facilities[id] && r.customers > 0)
      .sort((a, b) => b[1].customers - a[1].customers)[0];
    const stock = [
      ["marketStock", "market"],
      ["cafeStock", "highwayCafe"],
      ["dinerStock", "diner"],
    ]
      .filter(
        ([key, id]) => isStructureActive(state, id) && state.supplies[key] < 25,
      )
      .map(
        ([key, id]) => items[id][0] + " %" + Math.round(state.supplies[key]),
      );
    $("#dir-report").textContent =
      "Pompa kullanımı %" +
      Math.round(load * 100) +
      " · Şu an " +
      busy +
      "/" +
      lanes.length +
      "\nTrafikte bekleyen: " +
      cells.wait.length +
      "\nGörünür müşteri: " +
      draw.customers.length +
      "\nTamamlanan araç: " +
      Math.max(0, state.stats.carsServed - lastServed) +
      (capacity ? "\nOtopark: " + op.parked.length + "/" + capacity : "") +
      (idle.length
        ? "\nBoş kalan hatlar: " + idle.map((b) => b.index + 1).join(", ")
        : "") +
      (stock.length ? "\nAzalan stok: " + stock.join(", ") : "") +
      (top
        ? "\nToplamda en çok ziyaret: " +
          items[top[0]][0] +
          " (" +
          top[1].customers +
          ")"
        : "") +
      "\nEkip yorgunluğu: %" +
      Math.round(state.staffOps.fatigue) +
      "\n" +
      (percent >= 75
        ? "Yoğunluk yüksek. Pompa kuyruklarını kontrol et."
        : "Boş pompa hattı: " + (lanes.length - busy));
    if (samples.length === 60) lastServed = samples[0].served;
  }
  function paint() {
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (heat.width !== w || heat.height !== h) {
      heat.width = w;
      heat.height = h;
    }
    const ctx = heat.getContext("2d"),
      counts = new Map();
    ctx.clearRect(0, 0, w, h);
    for (const s of samples)
      for (const key of s.cells[$("#dir-map").value])
        counts.set(key, (counts.get(key) || 0) + 1);
    const max = Math.max(1, ...counts.values());
    for (const [key, count] of counts) {
      const x = Math.round(key / 100);
      point.set(4 * x, 0.12, 4 * (key - 100 * x)).project(cam);
      const px = ((1 + point.x) * w) / 2,
        py = ((1 - point.y) * h) / 2;
      const g = ctx.createRadialGradient(px, py, 0, px, py, 26);
      g.addColorStop(0, count / max > 0.55 ? "#ff7027ed" : "#fddb52ba");
      g.addColorStop(1, "#ffb33200");
      ctx.fillStyle = g;
      ctx.fillRect(px - 26, py - 26, 52, 52);
    }
  }
  function frame(dt, reduced, rev) {
    ui.hidden = !state.started || state.editing3d;
    if (ui.hidden) {
      if (mode || !panel.hidden) end();
      return;
    }
    if (rev !== revision) {
      samples = [];
      revision = rev;
      lastServed = state.stats.carsServed;
      sampleTime = 1;
    }
    if (!frozen.has(state)) sampleTime += dt * state.settings.gameSpeed;
    if (sampleTime >= 1) {
      sampleTime -= 1;
      sample();
    }
    if (!mode) return;
    if (mode === "heat") {
      if (
        sampleTime < dt * state.settings.gameSpeed + 0.001 ||
        heat.width !== canvas.clientWidth ||
        heat.height !== canvas.clientHeight
      )
        paint();
      return;
    }
    if (mode === "pick") {
      if (selected) {
        const c = pose(selected);
        if (c) info(c);
        else {
          selected = null;
          carCard.hidden = true;
        }
      }
      return;
    }
    if (
      mode === "cinema" &&
      ((timer -= dt) <= 0 || (target?.kind !== "wide" && !pose(target)))
    )
      nextShot();
    const p = pose(target);
    if (target && !p && target.kind !== "wide") {
      end();
      return;
    }
    if (target) focus.set(p?.x ?? 0, 1.3, p?.z ?? 0);
    const cw = Math.max(1, canvas.clientWidth);
    const ch = Math.max(1, canvas.clientHeight);
    const aspect = cw / ch;
    let half = (width * Math.min(1, aspect * 1.3)) / 2;
    let cx = 0;
    let cy = 0;
    if (workshop.isOpen) {
      const insets = workshop.getInsets(canvas.getBoundingClientRect());
      const usableW = Math.max(0.32, (cw - insets.left - insets.right) / cw);
      const usableH = Math.max(0.28, (ch - insets.top - insets.bottom) / ch);
      cx = (((insets.left + (cw - insets.right)) / 2) / cw) * 2 - 1;
      cy = 1 - (((insets.top + (ch - insets.bottom)) / 2) / ch) * 2;
      if (workshop.overview) {
        focus.y = 1.2;
        half = (width * Math.max(1 / usableW, (aspect * 0.72) / usableH)) / 2;
      } else {
        const id = target?.id;
        if (target?.kind === "pumpsCenter") {
          focus.y = 1.35;
          half =
            (width * Math.max(1 / usableW, (aspect * (10.5 / Math.max(1, width))) / usableH)) /
            2;
        } else {
          const bf = buildingFocusFor(id);
          focus.y = bf.y;
          half =
            (width * Math.max(1 / usableW, (aspect * (bf.bh / Math.max(1, width))) / usableH)) /
            2;
        }
      }
    }
    const blend = reduced ? 1 : 1 - Math.exp(-dt * 5);
    // Interpolate the ground target, not the distant camera eye.
    cam.getWorldDirection(point);
    wanted.copy(cam.position).addScaledVector(point, CAMERA_DISTANCE).lerp(focus, blend);
    cam.quaternion.slerp(
      rotation.setFromEuler(euler.set(-tilt, angle, 0, "YXZ")),
      blend,
    );
    cam.getWorldDirection(point);
    cam.position.copy(wanted).addScaledVector(point, -CAMERA_DISTANCE);
    if (workshop.isOpen) {
      const vpKey = cw + "x" + ch;
      const resized = lastViewportKey !== "" && lastViewportKey !== vpKey;
      lastViewportKey = vpKey;
      const safeMax =
        fitGround(
          half * (1 + Math.max(Math.abs(cx), Math.abs(cy))),
          aspect,
          -point.y,
        ) /
        (1 + Math.max(Math.abs(cx), Math.abs(cy)));
      const targetHalf = Math.min(half, safeMax);
      const snap = resized || reduced ? 1 : blend;
      appearanceHalf = appearanceHalf + (targetHalf - appearanceHalf) * snap;
      appearanceCx = appearanceCx + (cx - appearanceCx) * snap;
      appearanceCy = appearanceCy + (cy - appearanceCy) * snap;
      const halfW = appearanceHalf;
      const halfH = halfW / aspect;
      cam.left = -halfW - appearanceCx * halfW;
      cam.right = halfW - appearanceCx * halfW;
      cam.top = halfH - appearanceCy * halfH;
      cam.bottom = -halfH - appearanceCy * halfH;
    } else {
      lastViewportKey = "";
      const nextRight = fitGround(cam.right + (half - cam.right) * blend, aspect, -point.y);
      appearanceHalf = nextRight;
      appearanceCx = 0;
      appearanceCy = 0;
      cam.right = nextRight;
      cam.left = -cam.right;
      cam.top = cam.right / aspect;
      cam.bottom = -cam.top;
    }
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld();
  }
  ui.onclick = (e) => {
    const btn = e.target.closest("button");
    if (!btn) return;
    if (btn.dataset.tab9) {
      for (const pane of ui.querySelectorAll("[data-pane]"))
        pane.hidden = pane.dataset.pane !== btn.dataset.tab9;
      for (const tab of ui.querySelectorAll("nav button"))
        tab.setAttribute("aria-pressed", String(tab === btn));
      return;
    }
    const cmd = btn.dataset.do;
    if (cmd === "open") {
      closeCards();
      panel.hidden = !panel.hidden;
      selector.replaceChildren(
        ...places().map((id) => new Option(items[id][0], id)),
      );
    } else if (cmd === "default") save({ ...defaults });
    else if (cmd === "site") start(cmd, { kind: "site", id: selector.value });
    else if (cmd === "follow" && selected) start(cmd, selected);
    else if (["cinema", "road", "free", "photo", "heat", "pick"].includes(cmd))
      start(cmd);
    else if (["stop", "close", "dismiss"].includes(cmd)) leave();
    else if (cmd === "light") {
      light = (light + 1) % 4;
      btn.textContent = "Işık: " + ["Canlı", "Gündüz", "Akşam", "Gece"][light];
    } else if (cmd === "pause") {
      if (frozen.has(state)) frozen.delete(state);
      else frozen.add(state);
      btn.textContent = frozen.has(state) ? "Devam" : "Durdur";
    } else if (cmd === "save") {
      renderer.render(rendererScene, cam);
      canvas.toBlob((blob) => {
        if (!blob) return;
        const a = document.createElement("a");
        a.download = "istasyon.png";
        a.href = URL.createObjectURL(blob);
        a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 5000);
      });
    } else if (cmd === "left" || cmd === "right")
      angle += cmd === "left" ? -0.35 : 0.35;
    else if (cmd === "up" || cmd === "down")
      tilt = T.MathUtils.clamp(
        tilt + (cmd === "up" ? 0.13 : -0.13),
        0.22,
        1.38,
      );
    else if (cmd === "in" || cmd === "out")
      width = T.MathUtils.clamp(width * (cmd === "in" ? 0.8 : 1.25), workshop.isOpen ? 3.2 : 10, 155);
  };
  $('[data-tab9="cam"]').click();
  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && (mode || !panel.hidden)) leave();
  });
  for (const event of ["game:reset", "game:branchExpanded"])
    fleet.bus.on(event, () => {
      end();
      revision = undefined;
      if (event === "game:reset") save({ ...defaults });
    });
  return {
    frame,
    track,
    end,
    hit,
    pickBuilding,
    lighting(actual) {
      return [actual, 0, 0.55, 1][light];
    },
    get architecture() {
      return workshop.architecture;
    },
    get identity() {
      return workshop.identity;
    },
    get mode() {
      return mode;
    },
    drag(dx, dy) {
      if (mode === "appearance") {
        if (workshop.isConfirmOpen) return;
        angle -= dx * 0.0075;
        tilt = T.MathUtils.clamp(tilt + dy * 0.0055, 0.22, 1.35);
        return;
      }
      if (["free", "photo", "road"].includes(mode)) {
        const scale = (2 * cam.right) / canvas.clientWidth;
        focus.x +=
          scale *
          (Math.cos(angle) * dx + (Math.sin(angle) * dy) / Math.sin(tilt));
        focus.z +=
          scale *
          (-Math.sin(angle) * dx + (Math.cos(angle) * dy) / Math.sin(tilt));
        focus.clampScalar(-60, 60);
        focus.y = 1;
      }
    },
    zoom(f) {
      if (mode === "appearance" && workshop.isConfirmOpen) return;
      width = T.MathUtils.clamp(width / f, workshop.isOpen ? 3.2 : 10, 155);
    },
  };
}
