import {
  SURFACE_TONE_META,
  isArchitectureTarget,
  resolveBuildingArchitecture,
} from "../../core/architecture";
import * as T from "three";
import { createMarket } from "./market.js";
import { disposeObject } from "./models/shared.js";
import { createOffice } from "./models/office.js";
import { createPriceBoard } from "./models/priceBoard.js";
import { createPump } from "./models/pump.js";
import { createDepot } from "./models/depot.js";
import { createCafe } from "./models/cafe.js";
import { createCarWash } from "./models/carWash.js";
import { createTireService } from "./models/tireService.js";
import { createEvCharger } from "./models/evCharger.js";
import { createDiner } from "./models/diner.js";
import { createMotel } from "./models/motel.js";
import { createDecorationSlot } from "./models/decorations.js";
import {
  createFuelSilo, createDriverRest, createDetailGarage, createGreenPark,
  createHelipad, createParkingLot, createAirWater,
} from "./models/sites.js";

const factories = {
  market: createMarket, highwayCafe: createCafe, carWash: createCarWash,
  tireService: createTireService, evCharger: createEvCharger,
  diner: createDiner, motel: createMotel, helipad: createHelipad,
  fuelSilo: createFuelSilo, driverRest: createDriverRest,
  detailGarage: createDetailGarage, greenPark: createGreenPark,
  parkingLot: createParkingLot, airWater: createAirWater,
  board: createPriceBoard, office: createOffice, pump: createPump, freight: createPump, depot: createDepot,
  decor: (x,z,opts) => createDecorationSlot("preview",x,z,opts),
};

const station = {
  "office-hq": "office", "station-pumps": "pump",
  "investment-heavyTruckBay": "freight", "station-tankCapacity": "depot",
};
const prefixes = { carWash:"carwash_", highwayCafe:"cafe_", tireService:"tire_", evCharger:"ev_" };

export function previewSpec(card, s, brandHex, previewLevel) {
  const { cardId = "", decorId } = card;
  const [kind, key] = cardId.split("-");
  const id = decorId ? "decor" : station[cardId] ??
    (["facility","upgrade","hospitality","rear"].includes(kind) ? key : null);
  if (!Object.hasOwn(factories,id)) return;
  const u = s.upgrades, v = s.investments;
  const opts = { standalone:true, quality:"high", brandHex, tone:"warm" };
  if (decorId) opts.decorationId = decorId;
  else if (id === "pump" || id === "freight") {
    Object.assign(opts, {
      variant:id === "freight" ? "heavy" : "normal",
      dualSideFueling:v.dualSideFueling, turboNozzle:u.turboNozzle,
      fuelQuality:u.fuelQuality, smartAutomation:v.smartAutomation,
      prestigeCanopy:v.prestigeCanopy,
    });
  } else if (id === "depot") {
    Object.assign(opts,{tankCapacity:u.tankCapacity, autoTanker:u.autoTanker, megaReserve:v.megaReserve});
  } else {
    const level = id === "office" ? s.officeLevel :
      s.facilities[id] ?? s.rearFacilities[id] ?? s.hospitality[id] ?? u[id];
    opts.level = previewLevel ?? Math.max(1,level || 1);
    if (prefixes[id]) {
      for (const [name,value] of Object.entries(s.facilitySubUpgrades))
        if (name.startsWith(prefixes[id])) opts[name] = value;
    }
  }
  const archId = id === "pump" ? "pump0" : id;
  if (!decorId && isArchitectureTarget(archId)) {
    const archLevel =
      archId === "depot"
        ? Math.max(1, (u.tankCapacity || 0) + 1)
        : Math.max(1, opts.level || 1);
    opts.architecture = resolveBuildingArchitecture(s.architecture, archId, archLevel);
    if (s.architecture?.emblem) opts.emblem = s.architecture.emblem;
  }
  const envKey = [
    s.architecture?.curbTone || "standard",
    s.architecture?.walkwayTone || "standard",
  ];
  return {id, opts, cacheKey:JSON.stringify([id,opts,envKey])};
}

// Fit visible geometry in camera space, including signs above the parcel.
export function previewCamera(group) {
  const cam = new T.OrthographicCamera(-1,1,1,-1,.1,250);
  cam.position.set(-47,37,67);
  cam.lookAt(0,0,0);
  cam.updateMatrixWorld();
  group.updateMatrixWorld(true);
  const bounds = new T.Box3(), matrix = new T.Matrix4();
  group.traverseVisible(obj => {
    if (!obj.isMesh) return;
    const source = obj.isInstancedMesh ? obj : obj.geometry;
    if (!source.boundingBox) source.computeBoundingBox();
    matrix.multiplyMatrices(cam.matrixWorldInverse,obj.matrixWorld);
    bounds.union(source.boundingBox.clone().applyMatrix4(matrix));
  });
  const size = bounds.getSize(new T.Vector3()), center = bounds.getCenter(new T.Vector3());
  const h = Math.max(size.y,size.x * .75) * .55;
  if (!(h > 0)) throw Error("Empty preview");
  cam.left = center.x - h / .75;
  cam.right = center.x + h / .75;
  cam.top = center.y + h;
  cam.bottom = center.y - h;
  cam.updateProjectionMatrix();
  return cam;
}

export function withPreview({id,opts}, render) {
  const model = factories[id](0,0,opts);
  try {
    model.updateNightLight(0,{quality:"high"});
    return render(model.group,previewCamera(model.group));
  } finally {
    model.group.removeFromParent();
    if (id === "depot") {
      disposeObject(model.fuel);
      disposeObject(model.supply);
    }
    model.dispose();
  }
}

export function previewCache(render, limit = 64) {
  const entries = new Map();
  return {
    peek: key => entries.get(key),
    get(spec) {
      const key = spec.cacheKey;
      const url = entries.get(key) || render(spec);
      if (!url) return;
      entries.delete(key);
      if (entries.size >= limit) entries.delete(entries.keys().next().value);
      entries.set(key,url);
      return url;
    },
  };
}
const cache = previewCache(thumbnail);
let renderer, unavailable = false;
function thumbnail(spec) {
  if (unavailable) return;
  if (!renderer) {
    try {
      renderer = new T.WebGLRenderer({alpha:true,antialias:true});
      renderer.setSize(240,180,false);
      renderer.domElement.addEventListener("webglcontextlost", (e) => {
        e.preventDefault();
        const lost = renderer;
        renderer = null;
        try { lost?.dispose(); } catch {}
      }, { once: true });
    } catch {
      unavailable = true;
      return;
    }
  }
  const gl = renderer.getContext();
  if (gl.isContextLost()) return;
  const url = withPreview(spec,(group,cam) => {
    const scene = new T.Scene();
    const sun = new T.DirectionalLight(0xfff2dd,2.15);
    sun.position.set(-4,8,5);
    scene.add(group,sun,new T.HemisphereLight(0xf5faff,0xd7cbbb,1.85));
    let pad = null;
    if (spec.surfaceTones) {
      const curbMeta =
        SURFACE_TONE_META[spec.surfaceTones.curbTone] || SURFACE_TONE_META.standard;
      const walkMeta =
        SURFACE_TONE_META[spec.surfaceTones.walkwayTone] || SURFACE_TONE_META.standard;
      pad = new T.Group();
      const baseGeo = new T.BoxGeometry(11.6, 0.14, 9.6);
      const baseMat = new T.MeshStandardMaterial({
        color: walkMeta.plazaHex,
        roughness: 0.9,
      });
      const baseMesh = new T.Mesh(baseGeo, baseMat);
      baseMesh.position.set(0, -0.08, 0);
      const curbGeo = new T.BoxGeometry(12.2, 0.16, 10.2);
      const curbMat = new T.MeshStandardMaterial({
        color: curbMeta.curbHex,
        roughness: 0.86,
      });
      const curbMesh = new T.Mesh(curbGeo, curbMat);
      curbMesh.position.set(0, -0.1, 0);
      pad.add(curbMesh, baseMesh);
      scene.add(pad);
    }
    try {
      renderer.render(scene,cam);
      return renderer.domElement.toDataURL("image/png");
    } finally {
      if (pad) {
        scene.remove(pad);
        disposeObject(pad);
      }
    }
  });
  if (gl.isContextLost()) return;
  return url;
}

// Use the same factory and upgrade options as the station cards, but resolve
// architecture against the actual pump index or building selected in the studio.
export function workshopTarget(state, target, level, brandHex) {
  const id = /^pump\d+$/.test(target) ? "pump" : target;
  const spec = previewSpec({ cardId: "facility-" + id }, state, brandHex);
  if (!spec) return;
  const { architecture, emblem, ...opts } = spec.opts;
  return { id, target, opts: { ...opts, level } };
}

export function presetPreviewSpec(preset, state, brandHex = "#c83c35", selection) {
  const { id, target, opts } = selection ?? workshopTarget(state, "market", state.facilities.market || 1, brandHex);
  const architecture = resolveBuildingArchitecture(preset, target, opts.level);
  const surfaceTones = {
    curbTone: preset.curbTone || "standard",
    walkwayTone: preset.walkwayTone || "standard",
  };
  const options = { ...opts, architecture, brandHex, emblem: preset.emblem, tone: preset.nightLightTone || "warm" };
  return { id, opts: options, surfaceTones,
    cacheKey: JSON.stringify(["preset", target, options, surfaceTones]) };
}

export function renderPresetThumbnail(preset, state, brandHex, selection) {
  try {
    return cache.get(presetPreviewSpec(preset, state, brandHex, selection));
  } catch {
    return undefined;
  }
}

export function renderStyleThumbnail(style, selection, emblem) {
  const { id, target } = selection;
  const opts = { ...selection.opts, architecture: style, emblem };
  try {
    return cache.get({ id, opts, cacheKey: JSON.stringify(["style", target, opts]) });
  } catch {
    return undefined;
  }
}

// Reuse the catalogue renderer and LRU. Browsing never mutates the live level.
function compareLevels(card, state, brand, spec, max, trigger) {
  const dialog = document.createElement("dialog");
  dialog.className = "level-compare";
  dialog.setAttribute("aria-labelledby","level-title");
  dialog.innerHTML = '<header><strong id="level-title"></strong><button type="button" aria-label="Kapat">×</button></header>'+
    '<section><figure><img alt=""><figcaption></figcaption></figure><figure><img alt=""><figcaption aria-live="polite"></figcaption></figure></section>'+
    '<footer><button type="button">‹ Önceki</button><span></span><button type="button">Sonraki ›</button></footer>';
  const [close,prev,next] = dialog.querySelectorAll("button");
  const [current,other] = dialog.querySelectorAll("img");
  const [label,caption] = dialog.querySelectorAll("figcaption");
  const level = spec.opts.level;
  let selected = level < max ? level+1 : max-1;
  dialog.querySelector("strong").textContent = card.querySelector("h3")?.textContent || "Yönetim Ofisi";
  current.src = trigger.src;
  const built = spec.id === "office" || (state.facilities[spec.id] ?? state.upgrades[spec.id] ??
    state.rearFacilities[spec.id] ?? state.hospitality[spec.id] ?? 0) > 0;
  label.textContent = (built ? "Mevcut · " : "İlk inşaat · ") + level;
  function draw() {
    const url = cache.get(previewSpec(card.dataset,state,brand,selected));
    if (url) other.src = url;
    caption.textContent = url ? "Seviye " + selected : "Önizleme kullanılamıyor";
    dialog.querySelector("footer span").textContent = selected + " / " + max;
    prev.disabled = selected===1;
    next.disabled = selected===max;
  }
  prev.onclick = () => { selected--; draw(); };
  next.onclick = () => { selected++; draw(); };
  close.onclick = () => dialog.close();
  dialog.onclose = () => { dialog.remove(); if(trigger.isConnected) trigger.focus({preventScroll:true}); };
  document.body.append(dialog);
  dialog.showModal();
  draw();
}

let observer, frame;
export function mountPreviews(root,state,brand) {
  observer?.disconnect();
  cancelAnimationFrame(frame);
  const jobs = new Map(), visible = new Set();
  function next() {
    frame = 0;
    for (const el of visible) {
      visible.delete(el);
      if (!el.isConnected) continue;
      const job = jobs.get(el);
      try {
        if (!job) continue;
        const src = cache.get(job.spec);
        if (src) job.show(src);
      } catch (error) {
        console.warn("3D preview", job.spec.id, error);
      }
      jobs.delete(el);
      observer?.unobserve(el);
      break;
    }
    if (visible.size) frame = requestAnimationFrame(next);
  }
  observer = typeof IntersectionObserver === "undefined" ? null :
    new IntersectionObserver((entries,self) => {
      if (self !== observer) return;
      for (const entry of entries) {
        if (entry.isIntersecting) visible.add(entry.target);
        else visible.delete(entry.target);
      }
      if (!frame && visible.size) frame = requestAnimationFrame(next);
    });
  for (const card of root.querySelectorAll("[data-card-id], .decor-item-card[data-decor-id]")) {
    const spec = previewSpec(card.dataset,state,brand);
    if (!spec) continue;
    const target = card.querySelector(".card-icon, .decor-preview-img, .office-hq-title-wrap, .shop-card-head");
    if (!target) continue;
    // Reserve final geometry even for cards outside the viewport.
    const decor = target.matches("img");
    const slot = decor ? target : document.createElement("span");
    if (!decor) {
      slot.className = "model-thumbnail";
      if (target.matches(".card-icon")) {
        target.parentElement.classList.add("has-model-thumbnail");
        target.replaceWith(slot);
        slot.append(target);
      } else target.prepend(slot);
    }
    function show(src) {
      if (decor) { target.src = src; return; }
      const img = new Image();
      img.alt = "";
      img.src = src;
      img.className = "model-thumbnail";
      const max = Number(card.dataset.maxLevel);
      if (max > 1) {
        img.classList.add("compare-trigger");
        img.tabIndex = 0;
        img.setAttribute("role","button");
        img.alt = (card.querySelector("h3")?.textContent || "Yönetim Ofisi") + " seviyelerini karşılaştır";
        img.title = img.alt;
        img.onclick = event => {
          event.stopPropagation();
          compareLevels(card,state,brand,spec,max,img);
        };
        img.onkeydown = event => {
          if(event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            img.click();
          }
        };
      }
      slot.replaceWith(img);
    }
    const cached = cache.peek(spec.cacheKey);
    if (cached) show(cached);
    else {
      jobs.set(card,{spec,show});
      if (observer) observer.observe(card);
      else visible.add(card);
    }
  }
  frame = visible.size ? requestAnimationFrame(next) : 0;
  return () => {
    observer?.disconnect();
    observer = null;
    cancelAnimationFrame(frame);
    frame = 0;
    jobs.clear();
    visible.clear();
  };
}
