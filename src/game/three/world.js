import { grounds, attach } from "./grounds";
import { places } from "./operations";
import { SHOPS, SERVICE_ROAD } from "./sites";
import { getFuelRetailPrice } from "../../core/economy";
import { FUEL_TYPES, FUEL_TYPE_LIST } from "../../core/config";
import { getBrandColorTheme } from "../../core/config";
import { buildPlots } from "./plots";
import { PUMP_SITES } from "./sites";
import { createLightingHub } from "./models/shared.js";
import { createOffice } from "./models/office.js";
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
    box(0, -0.28, 0, 400, 0.4, 400, 0x89bb66);
    let road = 0;
    box(road, -0.08, 0, 12, 0.15, 240, 0x50545c);
    for (let i of [-1, 1]) {
      box(road + i * 5.4, 0.005, 0, 0.13, 0.02, 240, white);
      box(road + i * 0.15, 0.005, 0, 0.09, 0.02, 240, yellow);
    }
    for (let j = -80; j < 80; j += 5)
      for (let i of [-1, 1])
        box(road + i * 2.51, 0.01, j, 0.1, 0.02, 2.4, white);

    seed = 27;
    let rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 360; i++) {
      let a = rnd() * 138 - 69,
        b = rnd() * 138 - 69;
      if (Math.abs(a - road) < 6 || (b > -56 && b < 56 && a > -60 && a < 60))
        continue;
      let h = 2 + rnd() * 4;
      box(a, 0.72, b, 0.38, 1.6, 0.38, 0x825444);
      mesh(
        new T.ConeGeometry(h * 0.32, h, 7),
        [0x267960, 0x548f42, 0x297d4a][i % 3],
        a,
        1 + h * 0.45,
        b,
      );
    }
  }
  const labels = {};
  build();
  const paint = grounds(scene, box, sign);
  const boardStart = scene.children.length;
  box(6, 3, -12, 0.42, 6, 0.42, black);
  box(6, 5, -12, 3.4, 3, 0.45, black);
  sign(6, 6, -11.76, "PETROL", 3.4);
  const board = document.createElement("canvas");
  board.width = 384;
  board.height = 222;
  const ctx = board.getContext("2d");
  const prices = new T.CanvasTexture(board);
  prices.colorSpace = T.SRGBColorSpace;
  mesh(new T.PlaneGeometry(3.32, 1.92), white, 6, 4.58, -11.75).material.map =
    prices;
  const boardParts = scene.children.slice(boardStart);
  let policy;
  function priceBoard(state) {
    if (policy === state.pricingPolicy) return false;
    policy = state.pricingPolicy;
    ctx.fillStyle = "#17252b";
    ctx.fillRect(0, 0, 384, 222);
    ctx.font = "bold 44px Arial";
    FUEL_TYPE_LIST.forEach((id, j) => {
      ctx.fillStyle = FUEL_TYPES[id].color;
      ctx.fillRect(8, 14 + j * 74, 12, 43);
      ctx.fillStyle = "#f9edd2";
      ctx.textAlign = "left";
      ctx.fillText(FUEL_TYPES[id].label, 32, 54 + j * 74, 160);
      ctx.textAlign = "right";
      ctx.fillText(
        getFuelRetailPrice(state, id).toFixed(2).replace(".", ","),
        368,
        54 + j * 74,
      );
    });
    prices.needsUpdate = true;
    return true;
  }
  for (const [id, [x, z, name]] of Object.entries(places))
    labels[id] = sign(x, 3, z + 2.04, name.toLocaleUpperCase("tr-TR"), 5.12);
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
  for (let s of [-1, 1])
    for (let z of [-15, 10.15]) {
      let x = s * 5.7;
      box(x, 2.9, z, 0.14, 5.8, 0.14, black);
      box(x - s * 0.85, 5.8, z, 1.8, 0.15, 0.17, black);
      glow(x - s * 1.7, 5.7, z, 1, 0.13, 0.49, warm);
      light(x - s * 1.7, 5.45, z, warm, 67, 12);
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
        (Math.abs(o.position.x) > 68 || Math.abs(o.position.z) > 64)
      ) {
        parent.remove(o);
        continue;
      }
      let key =
        parent !== scene
          ? "car"
          : Math.abs(o.position.x) > 24 || Math.abs(o.position.z) > 22
            ? "outer" +
              Math.floor(o.position.x / 44) +
              "," +
              Math.floor(o.position.z / 44)
            : "station";
      if (!buckets.has(key))
        buckets.set(key, { position: [], normal: [], color: [], index: [] });
      const a = buckets.get(key),
        base = a.position.length / 3;
      o.updateMatrix();
      let g = o.geometry.applyMatrix4(o.matrix),
        c = o.material.color;
      a.position.push(...g.attributes.position.array);
      a.normal.push(...g.attributes.normal.array);
      for (let j = 0; j < g.attributes.position.count; j++)
        a.color.push(c.r, c.g, c.b);
      if (g.index) for (let n of g.index.array) a.index.push(n + base);
      else
        for (let j = 0; j < g.attributes.position.count; j++)
          a.index.push(j + base);
      parent.remove(o);
      o.geometry.dispose();
      o.material.dispose();
    }
    for (let a of buckets.values()) {
      let g = new T.BufferGeometry();
      for (let key of ["position", "normal", "color"])
        g.setAttribute(key, new T.Float32BufferAttribute(a[key], 3));
      g.setIndex(a.index);
      let m = new T.Mesh(g, new T.MeshStandardMaterial({ vertexColors: true }));
      m.castShadow = parent === scene;
      m.receiveShadow = true;
      parent.add(m);
    }
  }

  const boardGroup = new T.Group();
  boardGroup.add(...boardParts);
  batch(boardGroup);
  batch(scene);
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

  const plots = buildPlots({
    scene,
    box,
    mesh,
    sign,

    pump,
    shop,

    batch,
  });

  // Centralized night-lighting, quality & brand hub for modular buildings.
  const lightingHub = createLightingHub();
  lightingHub.register(office);
  for (const s of Object.values(plots.shops)) lightingHub.register(s);
  for (const h of Object.values(plots.hospitality)) lightingHub.register(h);
  for (const p of plots.pumps) lightingHub.register(p);
  lightingHub.register(plots.freightPump);

  const move = attach(scene, {
    office: [office.group],
    board: [boardGroup],
    depot: [plots.trucks.apron],
    freight: [plots.freight],
    diner: [plots.hospitality.diner.group],
    motel: [plots.hospitality.motel.group],
    ...Object.fromEntries(plots.pads.map((pad, j) => ["pump" + j, [pad]])),
    ...Object.fromEntries(
      Object.keys(SHOPS).map((id) => [
        id,
        [plots.plots[id], plots.markers[id]],
      ]),
    ),
  });
  function identity(name, brand, tone) {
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
    lightingHub.setBrand(theme, tone);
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
    if (!o.material?.map || o.material.userData?.managedSign) return;
    o.material.emissiveMap = o.material.map;
    o.material.emissive.setHex(0xffffff);
    signMaterials.push(o.material);
  });
  function lighting(dark, quality, raining) {
    const dusk = dark * dark * (3 - 2 * dark);
    const battery = quality === "battery";
    bulbs.children[0].material = dusk > 0.45 ? evening : daylight;
    sky.intensity = 1.8 - (battery ? 0.65 : 1.26) * dusk;
    sky.color.setHex(raining ? 0xc6d5e5 : 0xfffaff).lerp(coolSky, dusk);
    sky.groundColor.setHex(0xd4dfeb).lerp(coolGround, dusk);
    sun.intensity = (2.25 - 1.89 * dusk) * (raining ? 0.48 : 1);
    sun.color.setHex(raining ? 0xe4eaf2 : 0xffedd1).lerp(moon, dusk);
    const limit = battery ? 0 : quality === "balanced" ? 2 : lamps.length;
    lamps.forEach(([o], i) => {
      o.visible = dusk > 0.02 && i >= lamps.length - limit;
      o.intensity = powers[i] * dusk;
    });
    for (const m of signMaterials) m.emissiveIntensity = 0.86 * dusk;
    lightingHub.updateNightLight(dusk, quality);
  }
  return {
    scene,
    paint,
    move,
    labels,
    lighting,
    identity,
    priceBoard,
    office,
    lightingHub,
    ...plots,
  };
}
