import * as T from "three";
import {
  FIELD_COLORS,
  SEASON_KEYS,
  SEASON_PALETTES,
  drawField,
  drawParkedTractor,
  drawRidgesAndWoods,
} from "./countrysideFields.js";
import {
  drawUtilityPoles,
  drawVillageBuilding,
  drawVillageSquare,
} from "./countrysideBuildings.js";

// Coordinates are in world metres. Keep the foreground low along the camera's
// south-west sight line. No dependence on the simulation's random stream.
export function planCountryside(seed = 27) {
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const houses = [
    // North-west traditional Anatolian village cluster facing the dirt lane & square
    [-26, -77, 1.0, "coop", 0.12],
    [-41, -83, 1.15, "konak", -0.07],
    [-55, -75, 0.95, "cottage", 0.18],
    [-68, -86, 1.0, "barn", -0.22],
    [-35, -96, 0.95, "cottage", 0.08],
    // South-east working farmstead (barn + silo facing station/courtyard, greenhouse, water tower)
    [76, 70, 1.32, "barn", -2.55],
    [92, 65, 1.0, "greenhouse", -0.14],
    [88, 79, 0.95, "water_tower", 0],
    // North-east vineyard cottage framing the far east horizon
    [98, -78, 0.98, "cottage", -0.36],
  ];

  const trees = [];
  const treeKinds = ["pine", "pine", "broad", "cypress"];
  for (let i = 0; i < 78; i++) {
    const east = i < 46;
    const x = east ? 94 + random() * 28 : -18 - random() * 76;
    const z = east ? -92 + random() * 172 : -101 - random() * 18;
    const height = 3.2 + random() * 5.8;
    const kind = treeKinds[Math.floor(random() * treeKinds.length)];
    // Keep trees clear of village cottages, farm barn, greenhouse & water tower footprints
    const nearHouse = houses.some(([hx, hz, hs]) => Math.hypot(x - hx, z - hz) < 8.5 * hs);
    if (nearHouse) continue;
    trees.push({ x, z, height, kind });
  }

  return {
    trees,
    // centre, half extents, skew, crop (6 rich Anatolian agricultural types)
    fields: [
      [-84, -31, 14, 25, 2, "sunflower"],
      [-86, 16, 14, 19, -2, "soil"],
      [-43, 84, 25, 14, 3, "vineyard"],
      [35, 88, 22, 17, -2, "grain"],
      [80, 32, 9, 26, 1, "grain"],
      [80, -27, 9, 28, -1, "orchard"],
      [44, -86, 26, 15, 3, "soil"],
      // Opposite ends of the default camera's diagonal, beyond the lots.
      [83, -78, 5, 17, 1, "vineyard"],
      [48, -120, 22, 14, -3, "sunflower"],
      [82, -122, 6, 20, -1, "soil"],
      [43, -152, 27, 13, 2, "grain"],
      [-87, 63, 11, 16, 2, "grain"],
      [-92, 100, 16, 14, -2, "orchard"],
      [-43, 117, 24, 12, -4, "soil"],
      [-41, 149, 22, 15, 3, "sunflower"],
      [98, -169, 18, 17, 3, "leaf"],
      [45, -192, 26, 19, 4, "soil"],
      [114, -209, 19, 18, -4, "grain"],
      [158, -194, 14, 22, 3, "soil"],
      [77, -246, 33, 15, 2, "leaf"],
      [-93, 145, 18, 23, -3, "leaf"],
      [-139, 108, 19, 34, 3, "grain"],
      [-148, 168, 25, 18, -3, "soil"],
      [-89, 195, 26, 18, 4, "grain"],
      [-43, 192, 12, 19, 2, "leaf"],
      [-186, 142, 8, 30, 1, "leaf"],
      [44, 126, 24, 16, 4, "soil"],
      [83, 103, 7, 18, -1, "leaf"],
    ],
    houses,
  };
}

// Bake static parts by detail tier into a single vertex-coloured draw per tier.
function layer(group, name, unlit = false) {
  const positions = [];
  const colors = [];
  const ranges = [];

  function add(shape, x, y, z, w, h, d, tint, yaw = 0, tilt = 0, tone = 1) {
    shape.scale(w, h, d).rotateZ(tilt).rotateY(yaw).translate(x, y, z);
    const pos = shape.attributes.position;
    const start = positions.length / 3;
    const color = new T.Color(tint);
    for (let i = 0; i < (shape.index?.count ?? pos.count); i++) {
      const j = shape.index ? shape.index.getX(i) : i;
      positions.push(pos.getX(j), pos.getY(j), pos.getZ(j));
      colors.push(color.r, color.g, color.b);
    }
    ranges.push({ start, end: positions.length / 3, tint, tone });
    shape.dispose();
  }

  const box = (...args) => add(new T.BoxGeometry(), ...args);

  function finish() {
    const geo = new T.BufferGeometry();
    geo.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
    geo.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
    geo.computeVertexNormals();
    const Material = unlit ? T.MeshBasicMaterial : T.MeshLambertMaterial;
    const mesh = new T.Mesh(geo, new Material({ vertexColors: true }));
    mesh.name = name;
    group.add(mesh);
    return { mesh, ranges };
  }

  return { box, add, finish };
}

export function createCountryside(scene, plan = planCountryside()) {
  const group = new T.Group();
  group.name = "Anadolu";
  scene.add(group);

  const base = layer(group, "fields-and-ridges");
  const fine = layer(group, "village-and-woods");
  const lights = layer(group, "cottage-windows", true);

  // 1. Six-crop agricultural fields with 3D furrows, borders, orchards & vineyards
  for (const field of plan.fields) drawField(base, fine, field);

  // 2. Layered horizon mountain ridges + diverse Anatolian tree clusters
  drawRidgesAndWoods(base, fine, plan.trees);

  // 3. Village dirt lane, crossroads spur, poplar windbreak & stone-fountain village square
  base.box(-40, -0.065, -70, 56, 0.016, 3.2, 0xc9ae82, 0.095);
  base.box(-35, -0.065, -83, 2.7, 0.016, 22, 0xc9ae82, -0.05);
  // Farmstead dirt drive connecting east fields to barn courtyard
  base.box(82, -0.065, 65, 22, 0.016, 3.1, 0xc9ae82, -0.22);

  // Row of slender Anatolian Lombardy poplars along the village lane (leaving village square open)
  for (let i = 0; i < 8; i++) {
    if (i === 3) continue;
    const x = -17 - i * 6.4;
    const z = -66.8 + i * 0.56;
    fine.box(x, 0.95, z, 0.24, 1.9, 0.24, 0x704831);
    fine.add(
      new T.OctahedronGeometry(1, 0),
      x,
      3.85,
      z,
      1.15,
      2.8 + (i % 3) * 0.42,
      1.15,
      FIELD_COLORS.foliage,
      i * 0.5,
    );
  }

  // Village square stone fountain & shade plane tree
  drawVillageSquare(base, fine, lights, -37, -65.5);

  // Wooden utility poles & warm village street lanterns cleanly lining lane edges (zero road/tractor overlap)
  drawUtilityPoles(fine, lights, [
    [-16, -65.2, true],
    [-31.8, -71.4, true],
    [-48.5, -71.5, true],
    [-64, -76.5, false],
    [82.5, 59.8, true],
  ]);

  // 4. Nine detailed traditional Anatolian village & farmstead structures
  const fallbackStyles = ["cottage", "konak", "cottage", "barn", "barn"];
  plan.houses.forEach((house, i) => {
    const entry = house.length >= 4 ? house : [house[0], house[1], house[2], fallbackStyles[i % fallbackStyles.length], 0];
    drawVillageBuilding(base, fine, lights, entry);
  });

  // 5. Working farm accents: parked tractor & hay trailer in barn forecourt + stacked bales + rocky knoll
  drawParkedTractor(fine, lights, 70.8, 61.8, -0.55);

  for (let i = 0; i < 5; i++) {
    fine.add(
      new T.CylinderGeometry(0.62, 0.62, 1.45, 7).rotateZ(Math.PI / 2),
      71 + (i % 3) * 2.4,
      0.62,
      20 + Math.floor(i / 3) * 4.5,
      1,
      1,
      1,
      0xe6c477,
    );
    fine.add(
      new T.OctahedronGeometry(1, 0),
      -71 - i * 3.1,
      0.32,
      41 + Math.sin(i) * 2,
      1.45,
      0.86,
      1.18,
      0x888775,
      i,
    );
    fine.add(
      new T.OctahedronGeometry(1, 0),
      -70 - i * 3.1,
      0.42,
      43 + Math.sin(i) * 2,
      1.25,
      0.92,
      1.25,
      FIELD_COLORS.foliage,
      i * 0.7,
    );
  }

  const terrain = base.finish();
  const woods = fine.finish();
  const windows = lights.finish();
  windows.mesh.material.color.setHex(0x354857);

  // Drifting sunlit cloud shadow over western sunflower field
  const cloudGeo = new T.CircleGeometry(1, 20).rotateX(-Math.PI / 2);
  const shade = new Float32Array(cloudGeo.attributes.position.count * 4);
  shade.fill(1);
  for (let i = 7; i < shade.length; i += 4) shade[i] = 0;
  cloudGeo.setAttribute("color", new T.BufferAttribute(shade, 4));
  cloudGeo.scale(11, 1, 17).translate(-84, -0.042, -31);
  const cloud = new T.Mesh(
    cloudGeo,
    new T.MeshBasicMaterial({
      color: 0x253d56,
      transparent: true,
      vertexColors: true,
      opacity: 0.23,
      depthWrite: false,
    }),
  );
  cloud.name = "cloud-shade";
  group.add(cloud);

  // Rain-slicked roadside verge puddles
  const wet = layer(group, "wet-verge", true);
  for (const side of [-1, 1]) {
    for (let i = 0; i < 5; i++) {
      const patch = new T.CircleGeometry(1, 10).rotateX(-Math.PI / 2);
      wet.add(patch, side * (9 + (i % 2)), -0.06, side * (62 + i * 5), 0.66, 1, 1.2 + (i % 3) * 0.45, 0x435766, 0.13);
    }
  }
  const water = wet.finish().mesh;
  water.material.transparent = true;
  water.material.depthWrite = false;

  // Low-poly flock of swallows gliding over the valley on clear sunny days
  const wingGeo = new T.BufferGeometry();
  const verts = [];
  for (let i = -2; i <= 2; i++) {
    const x = 37 + i * 1.7;
    const z = -81 + Math.abs(i) * 1.9;
    const y = 10 + 0.4 * i;
    for (const side of [-1, 1]) verts.push(x, y, z, x + side * 0.88, y, z + 0.24, x, y, z + 0.4);
  }
  const wings = new T.Float32BufferAttribute(verts, 3);
  wingGeo.setAttribute("position", wings);
  const birds = new T.Mesh(wingGeo, new T.MeshBasicMaterial({ color: 0x3b4852, side: T.DoubleSide }));
  birds.name = "swallows";
  group.add(birds);

  const color = new T.Color();
  const day = new T.Color(0x354857);
  const night = new T.Color(0xffeed0);
  let lastSeason;
  let lastRain;
  let lastTime;
  let moisture = 0;

  function update(time, season, dusk, raining, quality, reduced) {
    if (lastTime !== undefined && time < lastTime) moisture = 0;
    const dt = lastTime === undefined ? 0 : Math.max(0, time - lastTime);
    lastTime = time;
    moisture = raining ? 1 : Math.max(0, moisture - dt / 36);

    if (season !== lastSeason || raining !== lastRain) {
      const palette = SEASON_PALETTES[season] ?? SEASON_PALETTES.summer;
      for (const baked of [terrain, woods]) {
        const colors = baked.mesh.geometry.attributes.color;
        for (const { start, end, tint, tone } of baked.ranges) {
          const idx = SEASON_KEYS.indexOf(tint);
          color.setHex(idx >= 0 ? palette[idx] : tint).multiplyScalar(tone);
          if (raining) color.multiplyScalar(0.77);
          for (let i = start; i < end; i++) colors.setXYZ(i, color.r, color.g, color.b);
        }
        colors.needsUpdate = true;
      }
      lastSeason = season;
      lastRain = raining;
    }

    const high = quality === "high";
    woods.mesh.visible = quality !== "battery";
    windows.mesh.material.color.copy(day).lerp(night, dusk * dusk);
    water.visible = woods.mesh.visible && moisture > 0;
    water.material.opacity = 0.53 * moisture;
    cloud.visible = high && !reduced && !raining && dusk < 0.5;
    if (cloud.visible) cloud.position.z = 7 * Math.sin(time * 0.055);
    const phase = time % 58;
    birds.visible = high && !reduced && !raining && dusk < 0.45 && phase < 17;
    if (birds.visible) {
      birds.position.x = phase * 2.4 - 18;
      birds.position.z = 2 * Math.sin(phase * 0.41);
      for (let i = 1; i < wings.count; i += 3) {
        const id = Math.floor(i / 6);
        const span = Math.min(1, phase, 17 - phase);
        wings.setX(i, verts[(i - 1) * 3] + (i % 6 === 1 ? -1 : 1) * 0.88 * span);
        wings.setY(i, verts[i * 3 + 1] + span * 0.32 * Math.sin(time * 9 + id * 1.7));
      }
      wings.needsUpdate = true;
    }
  }

  update(0, "summer", 0, false, "high", false);

  return {
    update,
    group,
    dispose() {
      group.removeFromParent();
      for (const mesh of group.children) {
        mesh.geometry.dispose();
        mesh.material.dispose();
      }
      group.clear();
    },
  };
}
