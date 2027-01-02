import { performancePanel } from "./performancePanel.js";
import {mapYard,yardHit} from "./serviceYard.js";
import { createArchitectureSync } from "../../core/architecture";
import { createSoundField } from "./atmosphere.js";
import { director } from "./director.js";
import { frozen } from "../../core/stationPolicy";
import { editLayer } from "./editLayer";
import "./editor.css";
import { editor } from "./editor";
import {
  resolve,
  transform,
  laneId,
  isStructureActive,
  findUnplacedDefaultConflicts,
  eastOuterX,
} from "./layout";
import { network, trafficLayoutKey } from "./network";
import { CAMERA_DISTANCE, fitGround, nearZoom, groundShift, framing, offset } from "./camera";
import { createRain } from "./rain";
import { kit } from "./kit";
import { mapKey, landscape, slots } from "./environment";
import { places, level, sites } from "./operations";
import { animate } from "./animate";
import { moveTruck } from "./routes";
import { LANES, SHOPS } from "./sites";
import { updateGuest } from "./routes";
import { RenderBudget } from "./budget";
import * as T from "three";
import { getCurrentSeason } from "../../core/economy";
import { buildWorld } from "./world.js";
import { hitTestCustomers } from "./customerHitTest.js";
import { clearCustomerGroupCache } from "./customers.js";
import { hitTestDeliveryTrucks } from "./deliveryCard";
export function createView(
  canvas,
  host,
  bays,
  visits,
  fleet,
  op,
  onShop,
  onPanel,
  onCustomer,
  onDelivery,
  onInspect,
) {
  const r = new T.WebGLRenderer({ canvas, antialias: true, alpha: false });
  const cv = r.domElement;
  host.prepend(cv);
  const metrics = performancePanel(host, r);
  const budget = new RenderBudget();
  let activeQuality,
    rendered = false;
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  r.shadowMap.enabled = true;
  r.shadowMap.type = T.PCFSoftShadowMap;
  const {
    scene,
    labels,
    move,
    paint,
    lighting,
    identity,
    priceBoard,
    board,
    freight,
    freightPump,
    pads,
    pumps,
    plots,
    shops,
    hospitality,
    extraSites,
    decorations,
    depot: depotBuilding,
    guests,
    trucks,
    market,
    office,
    pavement,
    landParcels,
    nightFx,
    updateWind,
    countryside,
  } = buildWorld(r);
  for (const visit of visits) {
    if (visit.guestKey !== visit.id) guests[visit.guestKey] = new T.Group();
  }
  const serviceMap=mapYard(scene);
  const fixed = kit(scene, true),
    live = kit(scene),
    draw = animate();
  let branding = "";
  let envTonesKey = "";
  const rain = createRain(scene);
  let lastLight = "",
    raining = false;
  const cam = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 1250);
  const shift = new T.Vector3();
  let overview = false;
  let goal = 1,
    zoom = 1,
    dirty = true,
    night = false;
  const anchor = { x: 0, y: 0 };
  function translate(dx, dy, unit) {
    const delta = groundShift(dx, dy, unit);
    shift.x = T.MathUtils.clamp(shift.x + delta.x, -62, eastOuterX(fleet.state) + 6);
    shift.z = T.MathUtils.clamp(shift.z + delta.z, -60, 60);
  }
  function camera() {
    let w = host.clientWidth || 1,
      h = host.clientHeight || 1;
    const { width, x, z } = framing(fleet.state, w, h, overview);
    const v = fitGround(width / (2 * zoom), w / h, offset.y / 90) * h / w;
    Object.assign(cam, {
      left: (-v * w) / h,
      right: (v * w) / h,
      top: v,
      bottom: -v,
    });
    cam.position.set(offset.x, offset.y, offset.z).setLength(CAMERA_DISTANCE);
    cam.position.x += x; cam.position.y += 1; cam.position.z += z;
    cam.lookAt(x, 1, z);
    cam.position.add(shift);
    cam.updateProjectionMatrix();
    dirty = true;
  }
  function size() {
    r.setPixelRatio(
      budget.pixelRatio(devicePixelRatio, host.clientWidth, host.clientHeight),
    );
    r.setSize(host.clientWidth, host.clientHeight, false);
    camera();
  }
  const samples = new Float32Array(120);
  let frames = 0;
  function timings() {
    const sorted = samples.slice(0, Math.min(frames, samples.length)).sort();
    return {
      samples: sorted.length,
      medianMs: sorted[Math.floor(sorted.length * 0.5)],
      p95Ms: sorted[Math.floor(sorted.length * 0.95)],
    };
  }
  let contextLost = false;
  fleet.bus.on("scene:giftReveal", () => {
    if (!op.reveal || zoom <= 1.1) return;
    const f = framing(
      fleet.state,
      host.clientWidth,
      host.clientHeight,
      overview,
    );
    shift.set(
      T.MathUtils.clamp(op.reveal.x - f.x, -62, eastOuterX(fleet.state) + 6),
      0,
      T.MathUtils.clamp(op.reveal.z - f.z, -60, 60),
    );
    camera();
  });
  cv.addEventListener("webglcontextlost", (e) => {
    e.preventDefault();
    contextLost = true;
  });
  const archSync = createArchitectureSync();
  const archTargets = [
    ...pumps.map((p, j) => ({
      id: "pump" + j,
      level: 1,
      visible: false,
      getLevel: () => p.getLevel(),
      isVisible: () => pads[j].visible,
      apply: (resolved) => p.setArchitecture(resolved),
    })),
    {
      id: "freight",
      level: 1,
      visible: false,
      getLevel: () => freightPump.getLevel(),
      isVisible: () => freight.visible,
      apply: (resolved) => freightPump.setArchitecture(resolved),
    },
    {
      id: "board",
      level: 1,
      visible: true,
      getLevel: () => 1,
      isVisible: () => board.group.visible,
      apply: (resolved) => board.setArchitecture(resolved),
    },
    {
      id: "market",
      level: 1,
      visible: true,
      getLevel: (s) => Math.max(1, s.facilities.market || 1),
      isVisible: () => plots.market.visible,
      apply: (resolved) => market.setArchitecture(resolved),
    },
    {
      id: "office",
      level: 1,
      visible: true,
      getLevel: (s) => Math.max(1, s.officeLevel || 1),
      isVisible: () => office.group.visible,
      apply: (resolved) => office.setArchitecture(resolved),
    },
    {
      id: "highwayCafe",
      level: 1,
      visible: false,
      getLevel: (s) => Math.max(1, s.facilities.highwayCafe || 1),
      isVisible: () => plots.highwayCafe.visible,
      apply: (resolved) => shops.highwayCafe.setArchitecture(resolved),
    },
    {
      id: "diner",
      level: 1,
      visible: false,
      getLevel: (s) => Math.max(1, s.hospitality.diner || 1),
      isVisible: () => hospitality.diner.group.visible,
      apply: (resolved) => hospitality.diner.setArchitecture(resolved),
    },
    {
      id: "motel",
      level: 1,
      visible: false,
      getLevel: (s) => Math.max(1, s.hospitality.motel || 1),
      isVisible: () => hospitality.motel.group.visible,
      apply: (resolved) => hospitality.motel.setArchitecture(resolved),
    },
    {
      id: "carWash",
      level: 1,
      visible: false,
      getLevel: (s) => Math.max(1, s.facilities.carWash || 1),
      isVisible: () => plots.carWash.visible,
      apply: (resolved) => shops.carWash.setArchitecture(resolved),
    },
    {
      id: "tireService",
      level: 1,
      visible: false,
      getLevel: (s) => Math.max(1, s.facilities.tireService || 1),
      isVisible: () => plots.tireService.visible,
      apply: (resolved) => shops.tireService.setArchitecture(resolved),
    },
    {
      id: "evCharger",
      level: 1,
      visible: false,
      getLevel: (s) => Math.max(1, s.facilities.evCharger || 1),
      isVisible: () => plots.evCharger.visible,
      apply: (resolved) => shops.evCharger.setArchitecture(resolved),
    },
    {
      id: "depot",
      level: 1,
      visible: true,
      getLevel: (s) => Math.max(1, (s.upgrades.tankCapacity || 0) + 1),
      isVisible: () => depotBuilding.group.visible,
      apply: (resolved) => depotBuilding.setArchitecture(resolved),
    },
    ...["fuelSilo", "driverRest", "detailGarage", "greenPark"].map((id) => ({
      id,
      level: 1,
      visible: false,
      getLevel: (s) => Math.max(1, s.rearFacilities[id] || 1),
      isVisible: () => extraSites[id].group.visible,
      apply: (resolved) => extraSites[id].setArchitecture(resolved),
    })),
    {
      id: "helipad",
      level: 1,
      visible: false,
      getLevel: (s) => Math.max(1, s.hospitality.helipad || 1),
      isVisible: () => extraSites.helipad.group.visible,
      apply: (resolved) => extraSites.helipad.setArchitecture(resolved),
    },
    ...["parkingLot", "airWater"].map((id) => ({
      id,
      level: 1,
      visible: false,
      getLevel: (s) => Math.max(1, s.upgrades[id] || 1),
      isVisible: () => extraSites[id].group.visible,
      apply: (resolved) => extraSites[id].setArchitecture(resolved),
    })),
  ];
  const archControllerById = {
    freight: freightPump,
    board,
    market,
    office,
    highwayCafe: shops.highwayCafe,
    carWash: shops.carWash,
    tireService: shops.tireService,
    evCharger: shops.evCharger,
    diner: hospitality.diner,
    motel: hospitality.motel,
    depot: depotBuilding,
    ...extraSites,
  };
  pumps.forEach((p, j) => {
    archControllerById["pump" + j] = p;
  });
  cv.addEventListener("webglcontextrestored", () => {
    contextLost = false;
    activeQuality = undefined;
    archSync.invalidate();
    budget.resetSamples();
    r.shadowMap.autoUpdate = false;
    r.shadowMap.needsUpdate = true;
    dirty = true;
  });
  new ResizeObserver(size).observe(host);
  size();
  function magnify(f, x, y) {
    if (studio.mode) { studio.zoom(f); return; }
    const rect = cv.getBoundingClientRect();
    anchor.x = x === undefined ? 0 : x - rect.left - rect.width / 2;
    anchor.y = y === undefined ? 0 : y - rect.top - rect.height / 2;
    goal = T.MathUtils.clamp(goal * f, 0.68, 6);
  }
  const fingers = new Map();
  const dist = () => {
    let [a, b] = fingers.values();
    return Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
  };
  let tap, tools, editingFrame = false, pinched = false;
  cv.onpointercancel = () => { tap = null; pinched = false; tools?.cancelDrag(); };
  cv.onpointerup = (e) => {
    if (fleet.state.editing3d) { tap = null; pinched = false; tools.up(e); return; }
    if (pinched) {
      tap = null;
      if (fingers.size <= 1) pinched = false;
      return;
    }
    if (
      tap &&
      Math.hypot(tap.clientX - e.clientX, tap.clientY - e.clientY) < 8
    ) {
      const rect = cv.getBoundingClientRect();
      const ray = new T.Raycaster();
      ray.setFromCamera(
        new T.Vector2(
          (2 * (e.clientX - rect.left)) / rect.width - 1,
          1 - (2 * (e.clientY - rect.top)) / rect.height,
        ),
        cam,
      );
      if (studio.mode) {
        if (studio.mode === "pick") studio.hit(ray.ray, office.getMeta().height);
        else if (studio.mode === "appearance") studio.pickBuilding(ray.ray);
        tap = null;
        return;
      }
      const s = fleet.state;
      const m = s.layout3d?.current.moves ?? {};
      const hits = (x, z, w, h, d) =>
        ray.ray.intersectsBox(
          new T.Box3().setFromCenterAndSize(
            new T.Vector3(x, h / 2, z),
            new T.Vector3(w, h, d),
          ),
        );
      const plotHit = (id, h) => {
        const p = resolve(m, id);
        return hits(p.x, p.z, 2 * p.w, h, 2 * p.h);
      };
      const panel = (params) =>
        fleet.bus.emit("scene:focusUpgrade", {
          tab: "station",
          selector: "",
          ...params,
        });
      if (
        op.spill &&
        hits(...transform(m, "pump0", 13.5, 3).slice(0, 2), 2, 1, 2)
      ) {
        op.clean();
        return;
      }
      for (const bay of bays) {
        if (bay.broken) {
          const p = LANES[bay.index];
          if (plotHit(laneId(bay.index), 3)) {
            op.repair(bay.pump);
            return;
          }
        }
      }

      // Priority 3: Occlusion-safe 3D customer/staff (9B/9D) & delivery truck (9E.5) hit-testing.
      // Never intercepts spill/broken/fill tap; picks nearest visible unoccluded entity and enforces
      // strict triple-card mutual exclusion (customer / staff / delivery).
      if (s.started && (onCustomer || onDelivery)) {
        const officeH = office.getMeta().height;
        const occOpts = hiddenSet.size ? { excludeIds: hiddenSet } : undefined;
        const custHit = onCustomer
          ? hitTestCustomers(
              ray.ray,
              cam.position,
              draw.customers.concat(draw.staff),
              s,
              m,
              officeH,
              occOpts,
            )
          : null;
        const truckHit = onDelivery
          ? hitTestDeliveryTrucks(
              ray.ray,
              cam.position,
              trucks,
              fleet,
              s,
              m,
              officeH,
              occOpts,
            )
          : null;

        if (custHit && truckHit) {
          const custDist = Math.hypot(
            custHit.x - cam.position.x,
            (custHit.y || 0) + 0.9 - cam.position.y,
            custHit.z - cam.position.z,
          );
          if (truckHit.distance < custDist) {
            draw.setSelectedCustomerId?.(null);
            onCustomer?.(null);
            onDelivery?.(truckHit);
            return;
          }
          onDelivery?.(null);
          draw.setSelectedCustomerId?.(custHit.id);
          onCustomer?.(custHit);
          return;
        }
        if (custHit) {
          onDelivery?.(null);
          draw.setSelectedCustomerId?.(custHit.id);
          onCustomer?.(custHit);
          return;
        }
        if (truckHit) {
          draw.setSelectedCustomerId?.(null);
          onCustomer?.(null);
          onDelivery?.(truckHit);
          return;
        }
        draw.setSelectedCustomerId?.(null);
        onCustomer?.(null);
        onDelivery?.(null);
      }

      const shop=yardHit(s.serviceCenter,hits);
      if(shop){onInspect?.(null);fleet.bus.emit("scene:service",{shop});return}
      if (plotHit("board", 6.6)) {
        onInspect?.(null);
        onPanel("prices");
        return;
      }
      for (const [j, pad] of pads.entries()) {
        if (!pad.visible) continue;
        if (plotHit("pump" + j, 2.6)) {
          if (onInspect) onInspect({ kind: "pump", pumpIndex: j });
          else onPanel("pumps");
          return;
        }
      }
      const point = new T.Vector3();
      let nearest = Infinity,
        target = null;
      for (const [id, site] of Object.entries(SHOPS)) {
        if (!plots[id].visible) continue;
        const pl = resolve(m, id);
        const h = id === "market" ? Math.max(site.height, 11.5) : site.height;
        const center = new T.Vector3(pl.x, h / 2, pl.z);
        const bounds = new T.Box3().setFromCenterAndSize(
          center,
          (id === "highwayCafe") !== !!(pl.r % 2)
            ? new T.Vector3(6.9, h, site.width)
            : new T.Vector3(site.width, h, 6.9),
        );
        if (ray.ray.intersectBox(bounds, point)) {
          const d = point.distanceTo(cam.position);
          if (d < nearest) {
            target = id;
            nearest = d;
          }
        }
      }
      const officeHit = (() => {
        const pl = resolve(m, "office");
        const h = Math.max(4, office.getMeta().height);
        const bounds = new T.Box3().setFromCenterAndSize(
          new T.Vector3(pl.x, h / 2, pl.z),
          new T.Vector3(2 * pl.w, h, 2 * pl.h),
        );
        return ray.ray.intersectBox(bounds, point)
          ? point.distanceTo(cam.position)
          : Infinity;
      })();
      if (officeHit < nearest) {
        onInspect?.(null);
        panel({ openOffice: true });
        return;
      }
      if (target) {
        if (onInspect && (s.facilities[target] ?? 0) >= 1) {
          onInspect({ kind: "facility", facilityId: target });
        } else {
          onShop(target);
        }
        return;
      }
      for (const id of sites) {
        if (!isStructureActive(s, id, hiddenSet.size ? { excludeIds: hiddenSet } : undefined))
          continue;
        const h =
          id === "motel" ? 4 + 3 * Math.ceil(Math.max(1, level(s, id)) / 2) : 4;
        if (!plotHit(id, h)) continue;
        if (onInspect) {
          onInspect({ kind: "extra", siteId: id });
          return;
        }
        if (id === "airWater" || id === "parkingLot")
          panel({ selector: '[data-card-id="upgrade-' + id + '"]' });
        else
          panel(
            places[id][0] < 0 ? { openRearLand: true } : { openEastWing: true },
          );
        return;
      }
      for (const id of Object.keys(slots))
        if (isStructureActive(s, id) && plotHit(id, 2)) {
          onInspect?.(null);
          panel({ openDecorSlot: id });
          return;
        }
      const lockedHit = landParcels.hitTest(ray.ray);
      if (lockedHit === "rearLand" || lockedHit === "westNorth" || lockedHit === "westSouth") {
        onInspect?.(null);
        panel({ openRearLand: true });
        return;
      }
      if (lockedHit === "eastWing") {
        onInspect?.(null);
        panel({ openEastWing: true });
        return;
      }
      onInspect?.(null);
    }
    tap = null;
  };
  cv.onpointerdown = (e) => {
    if (fleet.state.editing3d) {
      if (fingers.size) tools.cancelDrag();
      else tools.down(e);
    }
    if (fingers.size >= 1) pinched = true;
    tap = fingers.size || pinched ? null : e;
    cv.setPointerCapture(e.pointerId);
    fingers.set(e.pointerId, e);
  };
  cv.onlostpointercapture = (e) => {
    fingers.delete(e.pointerId);
    if (!fingers.size) pinched = false;
    if (!fingers.size && fleet.state.editing3d) tools.cancelDrag();
  };
  cv.onpointermove = (e) => {
    let prev = fingers.get(e.pointerId);
    if (!prev) return;
    const before = fingers.size === 2 ? dist() : 0;
    fingers.set(e.pointerId, e);
    if (before > 1) {
      const [a, b] = fingers.values();
      magnify(
        dist() / before,
        (a.clientX + b.clientX) / 2,
        (a.clientY + b.clientY) / 2,
      );
      return;
    }
    if (studio.mode) { studio.drag(prev.clientX-e.clientX,prev.clientY-e.clientY); return; }
    if (fleet.state.editing3d && tools.move(e)) return;
    translate(
      prev.clientX - e.clientX,
      prev.clientY - e.clientY,
      (2 * cam.right) / cv.clientWidth,
    );
    camera();
  };
  cv.onwheel = (e) => {
    e.preventDefault();
    magnify(e.deltaY > 0 ? 0.88 : 1.14, e.clientX, e.clientY);
  };
  let layoutRevision = 1;
  const initialMoves = fleet.state.layout3d?.current.moves ?? {};
  const initialConflicts = findUnplacedDefaultConflicts(fleet.state, initialMoves);
  const hiddenSet = new Set(initialConflicts);
  const visualOwnership = { excludeIds: hiddenSet };
  const initialNetOpts = initialConflicts.length ? { excludeIds: initialConflicts } : undefined;
  let lastTrafficKey = trafficLayoutKey(initialMoves, fleet.state, initialNetOpts);
  let net = network(initialMoves, layoutRevision, fleet.state, initialNetOpts);
  let customerRoutes = net.shops;
  let depot = net.depot;
  fleet.setRouteDurations(depot, layoutRevision, net);
  op.setNetwork(net);
  move(initialMoves);
  paint(fleet.state.layout3d?.current.paint ?? {}, fleet.state);
  const initialTones = {
    curbTone: fleet.state.architecture?.curbTone || "standard",
    walkwayTone: fleet.state.architecture?.walkwayTone || "standard",
  };
  landParcels.sync(fleet.state, initialTones.curbTone);
  pavement.rebuild(
    net,
    initialMoves,
    fleet.state.layout3d?.current.paint ?? {},
    fleet.state,
    visualOwnership,
    initialTones,
  );
  envTonesKey = initialTones.curbTone + ":" + initialTones.walkwayTone;
  nightFx.rebuildPools(
    initialMoves,
    fleet.state,
    fleet.state.settings.quality,
    fleet.state.settings.nightLightTone,
    layoutRevision,
    visualOwnership,
  );
  let map = "", check = 0;
  // Refresh only on mapKey changes, explicit layout commits and reloads.
  function refreshConflicts(moves) {
    hiddenSet.clear();
    for (const id of findUnplacedDefaultConflicts(fleet.state, moves)) hiddenSet.add(id);
    // Route closures retain their options, so do not share the mutable cache.
    return hiddenSet.size ? { excludeIds: [...hiddenSet] } : undefined;
  }
  function syncStructureVisibility(state) {
    const isVis = (id) =>
      isStructureActive(state, id) && !hiddenSet.has(id);
    let changed = false;
    const setVis = (obj, vis) => {
      if (obj && obj.visible !== vis) {
        obj.visible = vis;
        changed = true;
      }
    };
    setVis(freight, isVis("freight"));
    pads.forEach((group, j) => setVis(group, isVis("pump" + j)));
    for (const { id } of visits) setVis(plots[id], isVis(id));
    for (const id of ["diner", "motel"]) {
      const ctrl = hospitality[id];
      const show = isVis(id);
      setVis(ctrl.group, show);
      if (show && ctrl.setLevel(state.hospitality[id])) changed = true;
    }
    for (const [id, ctrl] of Object.entries(extraSites)) {
      const show = isVis(id);
      setVis(ctrl.group, show);
      if (show && ctrl.setLevel(level(state, id))) changed = true;
    }
    return changed;
  }
  function zoomFrame(dt, reduced) {
    if (zoom !== goal) {
      const previous = zoom;
      zoom =
        reduced || Math.abs(goal - zoom) < 0.003
          ? goal
          : goal + (zoom - goal) * Math.exp(-dt * 12);
      translate(
        anchor.x,
        anchor.y,
        ((2 * cam.right) / (cv.clientWidth || 1)) * (1 - previous / zoom),
      );
      camera();
    }
  }
  function serviceVisualPose(id, state) {
    if (!move.visualPoses?.has(id)) return null;
    const m = state.layout3d?.current.moves ?? {};
    const site = SHOPS[id];
    if (!site) return null;
    const [x, z, yaw, y] = move.transformPoint(
      m,
      id,
      site.x,
      site.z,
      site.x > 0 ? 0 : Math.PI,
    );
    return { x, y, z, yaw };
  }
  function truckVisualPose(kind, state) {
    if (!move.visualPoses?.has("depot")) return null;
    const m = state.layout3d?.current.moves ?? {};
    const [lx, lz] = kind === "fuel" ? [14, -21.3] : [22, -24];
    const [x, z, yaw, y] = move.transformPoint(m, "depot", lx, lz, -Math.PI / 2);
    return { x, y, z, yaw };
  }
  const soundField=createSoundField();
  const studio = director({ host,canvas:cv,cam,renderer:r,rendererScene:scene,draw,bays,visits,op,fleet,trucks,hidden:hiddenSet,
    getTargetMeta(id) {
      const ctrl = archControllerById[id];
      return ctrl?.getMeta?.() ?? null;
    },
    closeCards(){ onCustomer?.(null); onDelivery?.(null); draw.setSelectedCustomerId?.(null); },
    reset(){ camera(); }
  });
  function update(dt, dark, employees, state) {
    if (state.editing3d || !state.started) studio.frame(0,true,layoutRevision);
    const cameraDt = dt;
    dark = studio.lighting(dark);
    if (frozen.has(state)) dt = 0;
    if (contextLost) return;
    soundField(cameraDt,cam,draw,bays,visits,trucks,state,state.started&&!state.editing3d&&!frozen.has(state));
    const reduced = motion.matches || state.settings.reduceMotion;
    if (state.editing3d) {
      if (!editingFrame) {
        draw.setSelectedCustomerId?.(null);
        onCustomer?.(null);
        onDelivery?.(null);
      }
      const animActive = tools?.tick?.(dt, reduced) ?? false;
      if (!editingFrame || animActive || dirty) {
        for (const visit of visits) {
          if (visit.phase === "service") {
            updateGuest(
              guests[visit.guestKey],
              visit,
              customerRoutes[visit.id],
              reduced,
              0,
              { visualPose: serviceVisualPose(visit.id, state) },
            );
          }
        }
        if (fleet.fuelPhase === "unload") {
          moveTruck(
            trucks.fuel,
            depot.fuel,
            fleet.fuel,
            fleet.fuelTime,
            fleet.fuelArrival,
            fleet.unloadDuration,
            fleet.fuelExit,
            0,
            "tanker",
            fleet.fuelJourney,
            truckVisualPose("fuel", state),
          );
          trucks.fuel.userData.updateDynamics?.(
            0,
            op.time,
            reduced,
            layoutRevision,
            false,
            fleet.fuelJourney,
            true,
          );
        }
        depotBuilding.updateFuelOperation?.(
          fleet.getFuelUnloadVisualState(),
          reduced,
          activeQuality || state.settings.quality,
          op.time,
        );
        if (fleet.supplyPhase === "unload") {
          moveTruck(
            trucks.supply,
            depot.supply,
            fleet.supply,
            fleet.supplyTime,
            fleet.supplyArrival,
            fleet.unloadDuration,
            fleet.supplyExit,
            0,
            "supply_truck",
            fleet.supplyJourney,
            truckVisualPose("supply", state),
          );
          trucks.supply.userData.updateDynamics?.(
            0,
            op.time,
            reduced,
            layoutRevision,
            false,
            fleet.supplyJourney,
            true,
          );
        }
        depotBuilding.updateSupplyOperation?.(fleet.getSupplyUnloadVisualState());
        draw(
          live,
          op,
          employees,
          visits,
          guests,
          net,
          0,
          reduced,
          activeQuality,
          cam.right,
          move,
          nightFx,
        );
        editingFrame = true;
        dirty = true;
      }
      zoomFrame(dt, reduced);
      if (dirty) {
        r.render(scene, cam);
        dirty = false;
      }
      return;
    }
    editingFrame = false;
    if (tools?.tick?.(dt, reduced)) dirty = true;
    check -= dt;
    if (check <= 0) {
      check = 0.2;
      const token = mapKey(state);
      if (map !== token) {
        map = token;
        const current = state.layout3d?.current;
        const m = current?.moves ?? {};
        const netOpts = refreshConflicts(m);
        const nextTrafficKey = trafficLayoutKey(m, fleet.state, netOpts);
        if (!move.visualPoses?.size) move(m);
        paint(current?.paint ?? {}, state);
        const activeTones = {
          curbTone: studio.architecture?.curbTone || "standard",
          walkwayTone: studio.architecture?.walkwayTone || "standard",
        };
        if (landParcels.sync(state, activeTones.curbTone)) {
          r.shadowMap.needsUpdate = true;
          dirty = true;
        }
        // Separate traffic network revision from visual/brand/paint/seasonal updates:
        // never rebuild routes or reset vehicles when road topology did not change.
        if (nextTrafficKey !== lastTrafficKey) {
          lastTrafficKey = nextTrafficKey;
          layoutRevision++;
          net = network(m, layoutRevision, fleet.state, netOpts);
          customerRoutes = net.shops;
          depot = net.depot;
          fleet.setRouteDurations(depot, layoutRevision, net);
          op.setNetwork(net, m);
          for (const bay of bays) bay.transitionToNetwork(net);
          for (const visit of visits) visit.transitionToNetwork(net);
        }
        pavement.rebuild(
          net,
          m,
          current?.paint ?? {},
          state,
          visualOwnership,
          activeTones,
        );
        envTonesKey = activeTones.curbTone + ":" + activeTones.walkwayTone;
        nightFx.rebuildPools(
          m,
          state,
          activeQuality || state.settings.quality,
          state.settings.nightLightTone,
          layoutRevision,
          visualOwnership,
        );
        landscape(fixed, state, labels, undefined, undefined, visualOwnership);
        camera();
        r.shadowMap.needsUpdate = true;
      }
    }
    const activeId = studio.identity;
    const nameKey =
      activeId.stationName +
      "|" +
      activeId.brandColor +
      "|" +
      activeId.nightLightTone +
      "|" +
      (activeId.emblem || "");
    if (nameKey !== branding) {
      identity(
        activeId.stationName,
        activeId.brandColor,
        activeId.nightLightTone,
        activeId.emblem,
      );
      nightFx.rebuildPools(
        state.layout3d?.current.moves ?? {},
        state,
        activeQuality || state.settings.quality,
        activeId.nightLightTone,
        layoutRevision,
        visualOwnership,
      );
      branding = nameKey;
      dirty = true;
    }
    const design = studio.architecture;
    const curbTone = design?.curbTone || "standard";
    const walkwayTone = design?.walkwayTone || "standard";
    const nextEnvKey = curbTone + ":" + walkwayTone;
    if (priceBoard(state)) dirty = true;
    if (landParcels.sync(state, curbTone)) {
      r.shadowMap.needsUpdate = true;
      dirty = true;
    }
    if (nextEnvKey !== envTonesKey) {
      envTonesKey = nextEnvKey;
      const current = state.layout3d?.current;
      if (
        pavement.rebuild(
          net,
          current?.moves ?? {},
          current?.paint ?? {},
          state,
          visualOwnership,
          { curbTone, walkwayTone },
        )
      ) {
        r.shadowMap.needsUpdate = true;
        dirty = true;
      }
    }
    budget.configure(state.settings.quality, state.settings.autoQuality);
    if (rendered) {
      samples[frames++ % samples.length] = dt * 1000;
      budget.record(dt * 1000);
    }
    rendered = false;
    if (activeQuality !== budget.preset) {
      activeQuality = budget.preset;
      r.shadowMap.enabled = activeQuality !== "battery";
      r.shadowMap.needsUpdate = true;
      nightFx.rebuildPools(
        state.layout3d?.current.moves ?? {},
        state,
        activeQuality,
        state.settings.nightLightTone,
        layoutRevision,
        visualOwnership,
      );

      size();
    }
    if (market.setLevel(state.facilities.market)) {
      r.shadowMap.needsUpdate = true;
      dirty = true;
    }
    let facilityChanged = false;
    for (const [id, ctrl] of Object.entries(shops)) {
      if (id === "market") continue;
      const lv = state.facilities[id];
      if (lv > 0 && ctrl.setLevel(lv)) facilityChanged = true;
      if (ctrl.setUpgrades && ctrl.setUpgrades(state.facilitySubUpgrades))
        facilityChanged = true;
    }
    if (syncStructureVisibility(state)) facilityChanged = true;
    for (const [slotId, ctrl] of Object.entries(decorations)) {
      if (ctrl.setDecoration(state.decorations[slotId] || null))
        facilityChanged = true;
    }
    if (
      depotBuilding.setUpgrades({
        tankCapacity: state.upgrades.tankCapacity,
        autoTanker: state.upgrades.autoTanker,
        megaReserve: state.investments.megaReserve,
      })
    )
      facilityChanged = true;
    if (
      depotBuilding.setStockLevel?.(
        state,
        activeQuality || state.settings.quality,
      )
    )
      dirty = true;
    if (facilityChanged) {
      r.shadowMap.needsUpdate = true;
      dirty = true;
    }
    if (office.setLevel(state.officeLevel)) {
      r.shadowMap.needsUpdate = true;
      dirty = true;
    }
    const pumpUpgrades = {
      dualSideFueling: state.investments.dualSideFueling,
      turboNozzle: state.upgrades.turboNozzle,
      fuelQuality: state.upgrades.fuelQuality,
      smartAutomation: state.investments.smartAutomation,
      prestigeCanopy: state.investments.prestigeCanopy,
    };
    let pumpChanged = false;
    for (const p of pumps) if (p.setUpgrades(pumpUpgrades)) pumpChanged = true;
    if (freightPump.setUpgrades(pumpUpgrades)) pumpChanged = true;
    if (pumpChanged) {
      r.shadowMap.needsUpdate = true;
      dirty = true;
    }
    const archQuality = activeQuality || state.settings.quality;
    for (let i = 0; i < archTargets.length; i++) {
      const entry = archTargets[i];
      entry.level = entry.getLevel(state);
      entry.visible = entry.isVisible();
    }
    if (archSync.sync(design, archQuality, archTargets).changed) {
      r.shadowMap.needsUpdate = true;
      dirty = true;
    }
    const simDt = state.started ? dt * state.settings.gameSpeed : 0;
    if (
      moveTruck(
        trucks.fuel,
        depot.fuel,
        fleet.fuel,
        fleet.fuelTime,
        fleet.fuelArrival,
        fleet.unloadDuration,
        fleet.fuelExit,
        simDt,
        "tanker",
        fleet.fuelJourney,
        fleet.fuelPhase === "unload" ? truckVisualPose("fuel", state) : null,
      )
    )
      dirty = true;
    if (trucks.fuel.visible) {
      trucks.fuel.userData.updateDynamics?.(
        simDt,
        op.time,
        reduced,
        layoutRevision,
        fleet.fuelPhase !== "unload",
        fleet.fuelJourney,
        false,
      );
    }
    if (
      depotBuilding.updateFuelOperation?.(
        fleet.getFuelUnloadVisualState(),
        reduced,
        activeQuality || state.settings.quality,
        op.time,
      )
    )
      dirty = true;
    if (
      moveTruck(
        trucks.supply,
        depot.supply,
        fleet.supply,
        fleet.supplyTime,
        fleet.supplyArrival,
        fleet.unloadDuration,
        fleet.supplyExit,
        simDt,
        "supply_truck",
        fleet.supplyJourney,
        fleet.supplyPhase === "unload" ? truckVisualPose("supply", state) : null,
      )
    )
      dirty = true;
    if (trucks.supply.visible) {
      trucks.supply.userData.updateDynamics?.(
        simDt,
        op.time,
        reduced,
        layoutRevision,
        fleet.supplyPhase !== "unload",
        fleet.supplyJourney,
        false,
      );
    }
    if (depotBuilding.updateSupplyOperation?.(fleet.getSupplyUnloadVisualState()))
      dirty = true;
    for (const visit of visits) {
      if (
        updateGuest(
          guests[visit.guestKey],
          visit,
          customerRoutes[visit.id],
          reduced,
          simDt,
          visit.phase === "service"
            ? { visualPose: serviceVisualPose(visit.id, state) }
            : undefined,
        )
      )
        dirty = true;
    }
    const washVisit = visits.find((v) => v.id === "carWash");
    const washing = Boolean(
      state.started &&
        state.facilities.carWash > 0 &&
        washVisit &&
        washVisit.phase === "service",
    );
    if (
      shops.carWash.updateWash(
        simDt,
        washing,
        washVisit?.progress ?? 0,
        reduced,
      )
    )
      dirty = true;
    raining = state.activeWeather === "rain";
    const season=getCurrentSeason(state).id;
    countryside.update(op.time, season, dark, raining, activeQuality, reduced);
    night = dark >= 0.5;
    const lightKey =
      season + ":" + dark + ":" + raining + ":" + activeQuality + ":" + activeId.nightLightTone;
    if (lightKey !== lastLight) {
      lastLight = lightKey;
      lighting(dark, activeQuality, raining, activeId.nightLightTone, season);
      dirty = true;
    }
    if (rain(dt, raining, activeQuality, cam, reduced)) dirty = true;
    if (state.started && updateWind(op.time, reduced, activeQuality, Boolean(state.serviceCenter && Object.values(state.serviceCenter.levels).some(Boolean)))) dirty = true;
    zoomFrame(dt, reduced);
    if (state.started || dirty) {
      draw(
        live,
        op,
        employees,
        visits,
        guests,
        net,
        dt * state.settings.gameSpeed,
        reduced,
        activeQuality,
        cam.right,
        move,
        nightFx,
      );
      if (nightFx.isNight()) {
        if (trucks.fuel.visible && fleet.fuelPhase !== "unload") {
          nightFx.addHeadlight(
            trucks.fuel.position.x,
            trucks.fuel.position.z,
            trucks.fuel.rotation.y,
            7.2,
            false,
          );
        }
        if (trucks.supply.visible && fleet.supplyPhase !== "unload") {
          nightFx.addHeadlight(
            trucks.supply.position.x,
            trucks.supply.position.z,
            trucks.supply.rotation.y,
            5.2,
            false,
          );
        }
        nightFx.endHeadlights();
      }
      dirty = true;
    }
    serviceMap(state.serviceCenter, reduced, activeQuality, dt, state.settings.gameSpeed, {
      traffic: op.traffic,
      simTime: op.time,
      metrics,
    });
    studio.frame(cameraDt,reduced,layoutRevision);
    if (dirty) {
      r.render(scene, cam);
      metrics?.frame(performance.now());
      rendered = true;
      dirty = false;
    }
  }
  return {
    trackButton(card) { studio.track(card); },
    edit(fn, onConfirmBuy) {
      const layer = editLayer({
        scene, move, paint, fixed, labels, cam, cv, state: fleet.state, renderer: r,
        invalidate() { dirty = true; check = 0; },
      });
      tools = editor(host, fleet.state, fleet.bus, fn, layer, onConfirmBuy);
      return tools.open;
    },
    startBuyPlacement(req) {
      draw.setSelectedCustomerId?.(null);
      onCustomer?.(null);
      onDelivery?.(null);
      return Boolean(tools?.startBuyPlacement?.(req));
    },
    isBuyPlacementActive() {
      return Boolean(tools?.isBuyPlacementActive?.());
    },
    update,
    commitLayout(plan, committedNet, structuralChange = true) {
      const m = plan.current.moves ?? {};
      const netOpts = refreshConflicts(m);
      if (structuralChange && committedNet) {
        layoutRevision = committedNet.revision ?? layoutRevision + 1;
        net = committedNet;
        customerRoutes = net.shops;
        depot = net.depot;
        lastTrafficKey = trafficLayoutKey(m, fleet.state, netOpts);
      }
      // Position roots at chosen coordinates BEFORE revealing any newly constructed building
      // so a new building is NEVER rendered for even 1 frame at its default coordinates.
      if (!move.visualPoses?.size) move(m);
      syncStructureVisibility(fleet.state);
      paint(plan.current.paint ?? {}, fleet.state);
      const commitTones = {
        curbTone: studio.architecture?.curbTone || "standard",
        walkwayTone: studio.architecture?.walkwayTone || "standard",
      };
      landParcels.sync(fleet.state, commitTones.curbTone);
      pavement.rebuild(
        net,
        m,
        plan.current.paint ?? {},
        fleet.state,
        visualOwnership,
        commitTones,
      );
      envTonesKey = commitTones.curbTone + ":" + commitTones.walkwayTone;
      nightFx.rebuildPools(
        m,
        fleet.state,
        activeQuality || fleet.state.settings.quality,
        fleet.state.settings.nightLightTone,
        layoutRevision,
        visualOwnership,
      );
      landscape(fixed, fleet.state, labels, undefined, undefined, visualOwnership);
      map = mapKey(fleet.state);
      check = 0.2;
      camera();
      r.shadowMap.needsUpdate = true;
      dirty = true;
    },
    refreshLayout() {
      const current = fleet.state.layout3d?.current;
      const m = current?.moves ?? {};
      const netOpts = refreshConflicts(m);
      const nextKey = trafficLayoutKey(m, fleet.state, netOpts);
      if (nextKey !== lastTrafficKey) {
        lastTrafficKey = nextKey;
        layoutRevision++;
        net = network(m, layoutRevision, fleet.state, netOpts);
        customerRoutes = net.shops;
        depot = net.depot;
        fleet.setRouteDurations(depot, layoutRevision, net);
        op.setNetwork(net, m);
        for (const bay of bays) bay.transitionToNetwork(net);
        for (const visit of visits) visit.transitionToNetwork(net);
      }
      move(m);
      paint(current?.paint ?? {}, fleet.state);
      const refreshTones = {
        curbTone: studio.architecture?.curbTone || "standard",
        walkwayTone: studio.architecture?.walkwayTone || "standard",
      };
      landParcels.sync(fleet.state, refreshTones.curbTone);
      pavement.rebuild(
        net,
        m,
        current?.paint ?? {},
        fleet.state,
        visualOwnership,
        refreshTones,
      );
      envTonesKey = refreshTones.curbTone + ":" + refreshTones.walkwayTone;
      nightFx.rebuildPools(
        m,
        fleet.state,
        activeQuality || fleet.state.settings.quality,
        fleet.state.settings.nightLightTone,
        layoutRevision,
        visualOwnership,
      );
      landscape(fixed, fleet.state, labels, undefined, undefined, visualOwnership);
      map = mapKey(fleet.state);
      check = 0.2;
      camera();
      r.shadowMap.needsUpdate = true;
      dirty = true;
    },
    getNetwork() { return net; },
    getCustomers() { return draw.customers; },
    getStaff() { return draw.staff; },
    getDeliveryTrucks() { return { fuel: trucks.fuel, supply: trucks.supply }; },
    projectWorld: (() => {
      const scratch = new T.Vector3();
      return (x, y, z, out) => {
        scratch.set(x, y, z).project(cam);
        if (scratch.z < -1 || scratch.z > 1) return false;
        out[0] = (1 + scratch.x) / 2;
        out[1] = (1 - scratch.y) / 2;
        return Number.isFinite(out[0]) && Number.isFinite(out[1]);
      };
    })(),
    setSelectedCustomerId(id) { draw.setSelectedCustomerId?.(id); },
    clearTransientVisuals() {
      archSync.invalidate();
      envTonesKey = "";
      draw.setSelectedCustomerId?.(null);
      if (draw.clearTransient) {
        draw.clearTransient();
      } else {
        draw.poses?.clear();
        draw.customerStates?.clear();
      }
      clearCustomerGroupCache();
      trucks.fuel.visible = false;
      trucks.supply.visible = false;
      depotBuilding.updateFuelOperation?.(
        fleet.getFuelUnloadVisualState(),
        false,
        activeQuality || fleet.state.settings.quality,
        0,
      );
      depotBuilding.updateSupplyOperation?.(fleet.getSupplyUnloadVisualState());
      depotBuilding.setStockLevel?.(
        fleet.state,
        activeQuality || fleet.state.settings.quality,
      );
      map = "";
      check = 0;
      dirty = true;
    },
    reset(all = true, near = false) {
      studio.end();
      check = 0;
      overview = all;
      goal = 1;
      anchor.x = anchor.y = 0;
      shift.set(0, 0, 0);
      if (near) {
        const frame = framing(
          fleet.state,
          host.clientWidth || 1,
          host.clientHeight || 1,
        );
        goal = nearZoom(frame.width, host.clientWidth, host.clientHeight);
        const home = resolve(
          fleet.state.layout3d?.current.moves ?? {},
          "pump0",
        );
        shift.set(home.x - frame.x, 0, home.z - frame.z);
      }
      camera();
    },
    frameMs: (fps) => (budget.frameMs === 32 ? 32 : fps === "120" ? 7 : 14),
    resetSamples: () => {
      frames = 0;
      budget.resetSamples();
    },
    magnify,
    diagnostics: () => {
      const projectScreen = (x, y, z) => {
        const point = new T.Vector3(x, y, z).project(cam);
        return [(1 + point.x) / 2, (1 - point.y) / 2];
      };
      return {
        groundProjection: [
          [0, 0],
          [1, 0],
          [0, 1],
        ].map(([x, z]) => projectScreen(x, 0.04, z)),
        screenPoints: {
          tanker: trucks.fuel.visible
            ? projectScreen(
                trucks.fuel.position.x,
                trucks.fuel.position.y + 1.65,
                trucks.fuel.position.z,
              )
            : null,
          supply: trucks.supply.visible
            ? projectScreen(
                trucks.supply.position.x,
                trucks.supply.position.y + 1.65,
                trucks.supply.position.z,
              )
            : null,
          vehicles: Array.from(draw.poses.values()).filter(c=>c.init).map(c=>({
            id:c.token,screen:projectScreen(c.x,0.95,c.z)
          })),
          staff: draw.staff.map((r) => ({
            id: r.id,
            screen: projectScreen(r.x, (r.y || 0) + 0.9, r.z),
          })),
          customers: draw.customers.map((r) => ({
            id: r.id,
            screen: projectScreen(r.x, (r.y || 0) + 0.9, r.z),
          })),
        },
        timing: timings(),
        contextLost,
        parts: live.counts(),
        fixedParts: fixed.counts(),
        effects: {
          ...nightFx.counts(),
          pavement: pavement.stats(),
          landParcels: landParcels.stats(),
        },
        sites: sites.filter((id) => level(fleet.state, id)),
        quality: budget.preset,
        pixelRatio: r.getPixelRatio(),
        geometries: r.info.memory.geometries,
        textures: r.info.memory.textures,
        drawCalls: r.info.render.calls,
        triangles: r.info.render.triangles,
        trucks: [trucks.fuel.visible, trucks.supply.visible],
        activeLanes: bays.filter((b) => b.enabled(fleet.state)).length,
        freight: freight.visible,
        visiblePumps: pads.filter((o) => o.visible).length,
        visibleShops: Object.keys(plots).filter((id) => plots[id].visible),
        zoom,
        raining,
        night,
      };
    },
  };
}
