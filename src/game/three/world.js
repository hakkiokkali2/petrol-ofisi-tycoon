import { buildBoulevard, frontageMasks, bindFrontage } from "./boulevard.js";
import { createCountryside } from "./countryside.js";
import { grounds, attach } from "./grounds.js";
import { createPavementLayer } from "./pavement.js";
import { createNightEffects } from "./nightEffects.js";
import { createLandParcels } from "./landParcels.js";
import { places } from "./operations";
import { SHOPS, SERVICE_ROAD } from "./sites";
import { getFuelRetailPrice } from "../../core/economy";
import { FUEL_TYPES, FUEL_TYPE_LIST } from "../../core/config";
import { getBrandColorTheme } from "../../core/config";
import { buildPlots } from "./plots.js";
import { createLightingHub } from "./models/shared.js";
import { createOffice } from "./models/office.js";
import { createPriceBoard } from "./models/priceBoard.js";
import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
export function buildWorld(r) {
  let scene, seed;
  const red = 0xe52e29,
    white = 0xfff8e9,
    black = 0x28333c,
    glass = 0x376077,
    yellow = 0xffbb24;
  function mesh(g, c, x, y, z) {
    let o = new T.Mesh(g, new T.MeshStandardMaterial({ color: c }));
    o.position.set(x, y, z);
    scene.add(o);
    o.castShadow = o.receiveShadow = true;
    return o;
  }
  function box(x, y, z, w, h, d, c) {
    return mesh(
      (h > 0.28 && w > 0.75 && d > 0.6 && w < 17 && y > 0.4) ||
        (h > 0.085 && w > 1.4 && w < 2 && d > 1.4 && y > 1)
        ? new RoundedBoxGeometry(w, h, d, 1, 0.065)
        : new T.BoxGeometry(w, h, d),
      c,
      x,
      y,
      z,
    );
  }
  const signs = [];
  const brandSurfaces = [];
  function sign(x, y, z, t, w) {
    let a = document.createElement("canvas");
    a.width = 512;
    a.height = 96;
    let ctx = a.getContext("2d");
    ctx.fillStyle = "#d92021";
    ctx.fillRect(0, 0, 512, 96);
    ctx.fillStyle = "white";
    ctx.textAlign = "center";
    ctx.font = "900 68px Arial";
    ctx.fillText(t, 256, 72, 490);
    let m = new T.CanvasTexture(a);
    m.colorSpace = T.SRGBColorSpace;
    let o = mesh(new T.PlaneGeometry(w, w * 0.1875), white, x, y, z);
    o.material.map = m;
    signs.push({ ctx, m, t });
    return o;
  }
  function pump(x, z) {
    box(x, 0.15, z, 1.55, 0.3, 3.2, white);
    box(x, 1.22, z, 1.1, 2, 0.76, red);
    box(x, 1.65, z, 1.16, 0.85, 0.8, white);
    box(x, 1.7, z + 0.41, 0.84, 0.47, 0.05, black);
    for (let i of [-1, 1]) box(x, 0.6, z + i * 1.23, 0.15, 1, 0.15, yellow);
  }
  function shop(x, z, w, n, t) {
    for (let i = 0; i < n; i++) {
      let y = i * 3.6;
      box(x, y + 1.8, z, w, 3.6, 5, white);
      box(x, y + 1.8, z + 2.51, w - 0.6, 2.55, 0.1, glass);
      for (let j = 1; j < w; j += 2)
        box(x - w / 2 + j, y + 1.8, z + 2.6, 0.11, 2.6, 0.15, black);
      box(x, y + 3.5, z, w + 0.4, 0.38, 5.5, black);
    }
    box(x, 3.24, z + 2.9, w + 0.2, 0.78, 1, red);
    if (t !== "İSTASYON") sign(x, 3.26, z + 3.41, t, 4.4);
  }

  function build() {
    if (scene)
      scene.traverse((o) => {
        o.geometry?.dispose();
        o.material?.map?.dispose();
        o.material?.dispose();
      });
    scene = new T.Scene();
    scene.add(new T.HemisphereLight(0xfffaff, 0xd4dfeb, 1.8));
    let sun = new T.DirectionalLight(0xffedd1, 2.25);
    sun.position.set(-24, 35, 16);
    sun.castShadow = true;
    Object.assign(sun.shadow.camera, {
      left: -45,
      right: 45,
      top: 45,
      bottom: -45,
      far: 110,
    });
    sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.normalBias = 0.035;
    scene.add(sun);
    box(0, -0.28, 0, 1280, 0.4, 1280, 0x89bb66);
    seed = 27;
    let rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 360; i++) {
      let a = rnd() * 138 - 69,
        b = rnd() * 138 - 69;
      // This scenery persists across saves. Keep the widest east lot and roadside board clear.
      if (
        Math.abs(a) < 10.5 ||
        (Math.abs(b) < 56 && a > -60 && a < 70) ||
        Math.hypot(a - 10, b + 59) < 4.5
      )
        continue;
      let h = 2 + rnd() * 4;
      if (Math.abs(a) <= 68 && Math.abs(b) <= 64) {
        const trunk = box(a, 0.72, b, 0.38, 1.6, 0.38, 0x825444);
        const inYard = a > 6 && Math.abs(b) >= 51;
        if (inYard) yardTrunks.add(trunk);
        const col = new T.Color([0x267960, 0x548f42, 0x297d4a][i % 3]);
        col.offsetHSL(0, -0.16, -0.04);
        treeCanopySpecs.push({
          inYard, x: a,
          y: 1 + h * 0.45,
          z: b,
          h,
          col,
          phase: (i * 0.73) % (Math.PI * 2),
        });
      }
    }
  }
  const yardTrunks = new T.Group();
  const treeCanopySpecs = [];
  const labels = {};
  build();
  const groundPaint = grounds(scene, box);
  const frontage = [];
  function paint(colors, state) {
    groundPaint(colors, state);
    const masks = frontageMasks(state);
    for (const sync of frontage) if (sync(masks)) r.shadowMap.needsUpdate = true;
  }
  for (const id of Object.keys(places)) {
    // Outlying sites use dedicated modular 3D signage; avoid allocating unused 512x96 GPU textures.
    labels[id] = { visible: false };
  }
  let lamps = [],
    warm = 0xffdea0,
    cold = 0xfff9ee;
  function glow(x, y, z, w, h, l, c) {
    let o = box(x, y, z, w, h, l, c);
    lamps.push([o, c]);
    return o;
  }
  function light(x, y, z, c, v, dist) {
    if ((x < 0 && z < 0) || (Math.abs(x) < 5 && z < 0)) return;
    let l = new T.PointLight(c, v, dist, 1.65);
    l.position.set(x, y, z);
    l.visible = false;
    scene.add(l);
    lamps.push([l, c]);
  }
  buildBoulevard(box, mesh, glow);
  for (let s of [-1, 1])
    for (let z of [-15, 10.15]) {
      let x = s * 8.95;
      box(x, 2.9, z, 0.14, 5.8, 0.14, black);
      box(x - s * 1.15, 5.8, z, 2.4, 0.15, 0.17, black);
      glow(x - s * 2.3, 5.7, z, 1, 0.13, 0.49, warm);
      light(x - s * 2.3, 5.45, z, warm, 67, 12);
    }
  scene.traverse((o) => {
    if (o.material) o.material.color.offsetHSL(0, -0.16, -0.04);
  });

  const luminous = new Set(lamps.map(([o]) => o));
  function batch(parent) {
    const buckets = new Map();
    for (let o of [...parent.children]) {
      if (
        !o.isMesh ||
        o.material.map ||
        luminous.has(o) ||
        brandSurfaces.includes(o)
      )
        continue;
      if (
        parent === scene &&
        (Math.abs(o.position.x) > 68 || (Math.abs(o.position.z) > 64 && Math.abs(o.position.x) > 9.6))
      ) {
        parent.remove(o);
        o.geometry.dispose();
        o.material.dispose();
        continue;
      }
      let key =
        parent !== scene
          ? "car"
          : Math.abs(o.position.x) <= 9.6 ? "station"
          : Math.abs(o.position.x) > 24 || Math.abs(o.position.z) > 22
            ? "outer" +
              Math.floor(o.position.x / 44) +
              "," +
              Math.floor(o.position.z / 44)
            : "station";
      if (!buckets.has(key))
        buckets.set(key, { position: [], normal: [], color: [], index: [], frontage: [] });
      const a = buckets.get(key),
        base = a.position.length / 3;
      o.updateMatrix();
      let g = o.geometry.applyMatrix4(o.matrix),
        c = o.material.color;
      a.position.push(...g.attributes.position.array);
      a.normal.push(...g.attributes.normal.array);
      for (let j = 0; j < g.attributes.position.count; j++)
        a.color.push(c.r, c.g, c.b);
      const start = a.index.length;
      if (g.index) for (let n of g.index.array) a.index.push(n + base);
      else
        for (let j = 0; j < g.attributes.position.count; j++)
          a.index.push(j + base);
      if (o.userData.frontage) {
        const anchor = o.userData.planterZ;
        g.computeBoundingBox();
        a.frontage.push({ start, end: a.index.length, x: o.position.x, z: anchor ?? o.position.z,
          radius: anchor !== undefined ? 1.22 : (g.boundingBox.max.z - g.boundingBox.min.z) / 2, hidden: false });
      }
      parent.remove(o);
      o.geometry.dispose();
      o.material.dispose();
    }
    for (let a of buckets.values()) {
      let g = new T.BufferGeometry();
      for (let key of ["position", "normal", "color"])
        g.setAttribute(key, new T.Float32BufferAttribute(a[key], 3));
      g.setIndex(a.index);
      if (a.frontage.length) frontage.push(bindFrontage(g, a.frontage));
      let m = new T.Mesh(g, new T.MeshStandardMaterial({ vertexColors: true }));
      m.castShadow = parent === scene;
      m.receiveShadow = true;
      parent.add(m);
    }
  }

  batch(yardTrunks);
  scene.add(yardTrunks);
  batch(scene);
  const countryside = createCountryside(scene);

  // Single instanced mesh for all perimeter tree canopies (enables gentle wind sway without rebuilding landscape)
  const canopyGeo = new T.ConeGeometry(0.32, 1, 7);
  canopyGeo.translate(0, 0.5, 0); // pivot at canopy base so wind sways the crown naturally
  const canopyMat = new T.MeshStandardMaterial({ roughness: 0.86 });
  const canopyMesh = new T.InstancedMesh(
    canopyGeo,
    canopyMat,
    Math.max(1, treeCanopySpecs.length),
  );
  canopyMesh.count = treeCanopySpecs.length;
  canopyMesh.castShadow = true;
  canopyMesh.receiveShadow = true;
  canopyMesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  const _windM = new T.Matrix4();
  const _windP = new T.Vector3();
  const _windQ = new T.Quaternion();
  const _windS = new T.Vector3();
  const _windE = new T.Euler(0, 0, 0, "XYZ");
  for (let i = 0; i < treeCanopySpecs.length; i++) {
    const t = treeCanopySpecs[i];
    _windP.set(t.x, t.y - t.h * 0.5, t.z);
    _windE.set(0, 0, 0);
    _windQ.setFromEuler(_windE);
    _windS.setScalar(t.inYard && !yardTrunks.visible ? 0 : t.h);
    _windM.compose(_windP, _windQ, _windS);
    canopyMesh.setMatrixAt(i, _windM);
    canopyMesh.setColorAt(i, t.col);
  }
  canopyMesh.instanceMatrix.needsUpdate = true;
  if (canopyMesh.instanceColor) canopyMesh.instanceColor.needsUpdate = true;
  scene.add(canopyMesh);

  // Network-driven pavement corridors/markings, owned perimeter/for-sale parcels & warm night effects
  const pavement = createPavementLayer(scene);
  const landParcels = createLandParcels(scene);
  const nightFx = createNightEffects(scene);

  // Bake lamp colours into one vertex buffer instead of submitting each bulb separately.
  const bulbs = new T.Group();
  for (const [o] of lamps) if (!o.isLight) bulbs.add(o);
  luminous.clear();
  batch(bulbs);
  scene.add(bulbs);
  lamps = lamps.filter(([o]) => o.isLight);
  const daylight = bulbs.children[0].material;
  const evening = new T.MeshBasicMaterial({ vertexColors: true });

  const office = createOffice(-30, 2);
  scene.add(office.group);

  const board = createPriceBoard(6, -12);
  scene.add(board.group);
  const priceBoard = (state) => board.updatePrices(state);

  const plots = buildPlots({ scene });

  // Centralized night-lighting, quality & brand hub for all modular buildings & decorations.
  const lightingHub = createLightingHub();
  lightingHub.register(office);
  lightingHub.register(board);
  lightingHub.register(plots.depot);
  for (const s of Object.values(plots.shops)) lightingHub.register(s);
  for (const h of Object.values(plots.hospitality)) lightingHub.register(h);
  for (const e of Object.values(plots.extraSites)) lightingHub.register(e);
  for (const d of Object.values(plots.decorations)) lightingHub.register(d);
  for (const p of plots.pumps) lightingHub.register(p);
  lightingHub.register(plots.freightPump);
  lightingHub.register(landParcels);

  const move = attach(scene, {
    office: [office.group],
    board: [board.group],
    depot: [plots.depot.group],
    freight: [plots.freight],
    diner: [plots.hospitality.diner.group],
    motel: [plots.hospitality.motel.group],
    ...Object.fromEntries(
      Object.entries(plots.extraSites).map(([id, ctrl]) => [id, [ctrl.group]]),
    ),
    ...Object.fromEntries(
      Object.entries(plots.decorations).map(([id, ctrl]) => [id, [ctrl.group]]),
    ),
    ...Object.fromEntries(plots.pads.map((pad, j) => ["pump" + j, [pad]])),
    ...Object.fromEntries(
      Object.keys(SHOPS).map((id) => [
        id,
        [plots.plots[id]],
      ]),
    ),
  });
  function identity(name, brand, tone, emblem) {
    const theme = getBrandColorTheme(brand);
    for (const surface of brandSurfaces)
      surface.material.color.setHex(theme.primaryNum);
    for (const { ctx, m, t } of signs) {
      const title =
        t === "PETROL" || t === "YAKIT" ? name.toLocaleUpperCase("tr-TR") : t;
      ctx.fillStyle = theme.primaryHex;
      ctx.fillRect(0, 0, 512, 96);
      ctx.fillStyle = "white";
      ctx.fillText(title, 256, 72, 490);
      m.needsUpdate = true;
    }
    for (const [light] of lamps)
      light.color.setHex(
        tone === "cool" ? 0xe0edff : light.position.y > 5 ? 0xffdea0 : 0xfff9ee,
      );
    board.setStationName(name, theme, tone, emblem);
    lightingHub.setBrand(theme, tone, emblem);
  }
  r.shadowMap.autoUpdate = false;
  r.shadowMap.needsUpdate = true;
  const [sky, sun] = scene.children;
  const coolSky = new T.Color(0x99baff),
    coolGround = new T.Color(0x657797),
    moon = new T.Color(0x779aff);
  const powers = lamps.map(([o]) => o.intensity);
  const signMaterials = [];
  scene.traverse((o) => {
    const mat = o.material;
    if (
      !mat ||
      Array.isArray(mat) ||
      !mat.map ||
      !mat.emissive ||
      mat.userData?.managedSign ||
      mat.userData?.unlitEffect
    )
      return;
    mat.emissiveMap = mat.map;
    mat.emissive.setHex(0xffffff);
    signMaterials.push(mat);
  });
  function lighting(dark, quality, raining, tone = "warm", season = "spring") {
    const dusk = dark * dark * (3 - 2 * dark);
    const battery = quality === "battery";
    bulbs.children[0].material = dusk > 0.45 ? evening : daylight;
    sky.intensity = 1.8 - (battery ? 0.65 : 1.26) * dusk;
    sky.color.setHex(raining ? 0xc6d5e5 : 0xfffaff).lerp(coolSky, dusk);
    sky.groundColor.setHex(0xd4dfeb).lerp(coolGround, dusk);
    sun.intensity = (2.25 - 1.89 * dusk) * (raining ? 0.48 : 1);
    sun.color.setHex(raining ? 0xe4eaf2 : season === "summer" ? 0xffe2b4 : season === "winter" ? 0xecf2ff : 0xffedd1).lerp(moon, dusk);
    if (!raining) sun.color.offsetHSL(-0.018 * Math.sin(Math.PI*dusk), 0.09 * Math.sin(Math.PI*dusk), 0);
    const limit = battery ? 0 : quality === "balanced" ? 2 : lamps.length;
    lamps.forEach(([o], i) => {
      o.visible = dusk > 0.02 && i >= lamps.length - limit;
      o.intensity = powers[i] * dusk;
    });
    for (const m of signMaterials) m.emissiveIntensity = 0.86 * dusk;
    lightingHub.updateNightLight(dusk, quality, tone);
    nightFx.setAtmosphere(dark, quality, raining, tone);
  }

  let windWasActive = false;
  function updateWind(time, reduced, quality, yardOpen = false) {
    const changed = yardTrunks.visible === yardOpen;
    yardTrunks.visible = !yardOpen;
    const off = Boolean(reduced) || quality === "battery";
    if (off) {
      if (!windWasActive && !changed) return false;
      windWasActive = false;
      for (let i = 0; i < treeCanopySpecs.length; i++) {
        const t = treeCanopySpecs[i];
        _windP.set(t.x, t.y - t.h * 0.5, t.z);
        _windE.set(0, 0, 0);
        _windQ.setFromEuler(_windE);
        _windS.setScalar(t.inYard && !yardTrunks.visible ? 0 : t.h);
        _windM.compose(_windP, _windQ, _windS);
        canopyMesh.setMatrixAt(i, _windM);
      }
      canopyMesh.instanceMatrix.needsUpdate = true;
      for (const ctrl of Object.values(plots.decorations)) {
        ctrl.group.rotation.z = 0;
      }
      return true;
    }
    windWasActive = true;
    const amp = quality === "balanced" ? 0.022 : 0.032;
    for (let i = 0; i < treeCanopySpecs.length; i++) {
      const t = treeCanopySpecs[i];
      const sway = Math.sin(time * 1.35 + t.phase) * amp;
      const cross = Math.cos(time * 0.92 + t.phase * 1.3) * amp * 0.55;
      _windP.set(t.x, t.y - t.h * 0.5, t.z);
      _windE.set(cross, 0, sway);
      _windQ.setFromEuler(_windE);
      _windS.setScalar(t.inYard && !yardTrunks.visible ? 0 : t.h);
      _windM.compose(_windP, _windQ, _windS);
      canopyMesh.setMatrixAt(i, _windM);
    }
    canopyMesh.instanceMatrix.needsUpdate = true;

    // Gentle wind flutter on any placed flag_trio decorations (without rebuilding landscape!)
    let flagIdx = 0;
    for (const ctrl of Object.values(plots.decorations)) {
      if (ctrl.getDecoration?.() === "flag_trio") {
        ctrl.group.rotation.z = Math.sin(time * 2.8 + flagIdx * 1.1) * 0.035;
        flagIdx++;
      } else if (ctrl.group.rotation.z !== 0) {
        ctrl.group.rotation.z = 0;
      }
    }
    return true;
  }

  return {
    scene,
    paint,
    move,
    labels,
    lighting,
    identity,
    priceBoard,
    board,
    office,
    lightingHub,
    pavement,
    landParcels,
    nightFx,
    countryside,
    updateWind,
    ...plots,
  };
}
