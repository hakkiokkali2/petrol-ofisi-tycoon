import * as T from "three";
import {
  GROUND_Y,
  PALETTE,
  createPartBuilder,
  disposeObject,
  getSharedPool,
  normalizeQuality,
} from "./shared.js";

// ============================================================================
// Movable & Rotatable 3D Decorations (All 12 Catalog Items on models/shared.js)
// - Each placed decoration slot owns its own THREE.Group root attached to
//   world.js attach() & createLightingHub(), so benches and all props can be
//   picked, dragged, rotated 90°, previewed in green/red, undone, and saved in POT6.
// - Strictly bounded within each 2 x 2 m decor parcel ([-1, +1] x [-1, +1]).
// - Zero PointLights; night-glow decorations use controlled emissive fixtures.
// ============================================================================

const WATER = 0x4f9cb3;
const FLOWER_A = 0xe4b243;
const FLOWER_B = 0xc94a3c;
const BRONZE = 0x8d6342;

export const DECORATION_LABELS = Object.freeze({
  flower_bed: "Çiçeklik",
  park_bench: "Dinlenme Bankı",
  lantern_post: "Fener Direği",
  olive_planter: "Zeytin Saksısı",
  flag_trio: "Bayrak Seti",
  topiary_arch: "Yeşil Kemer",
  stone_fountain: "Taş Fıskiye",
  cafe_cart: "Servis Arabası",
  gazebo_pergola: "Ahşap Kamelya",
  clock_tower: "Saat Kulesi",
  koi_pond: "Süs Havuzu",
  horse_statue: "Bronz At Heykeli",
});

export const DECORATION_BUILDERS = {
  flower_bed(b) {
    const y = GROUND_Y;
    b.soft(0, y + 0.2, 0, 1.78, 0.36, 0.92, PALETTE.wood);
    b.box(0, y + 0.38, 0, 1.66, 0.04, 0.8, PALETTE.woodDark);
    const cols = [FLOWER_A, FLOWER_B, PALETTE.plasterLight, PALETTE.foliageLight];
    for (let i = -2; i <= 2; i++) {
      b.bush(i * 0.32, y + 0.54, (i % 2) * 0.14, 0.24, cols[(i + 2) % cols.length]);
    }
  },
  park_bench(b) {
    const y = GROUND_Y;
    // Clean timber park bench with anthracite iron armrests & subtle foot glow
    b.box(0, y + 0.48, 0.04, 1.76, 0.1, 0.56, PALETTE.wood);
    b.box(0, y + 0.84, -0.24, 1.76, 0.46, 0.08, PALETTE.wood);
    for (const s of [-1, 1]) {
      b.box(s * 0.72, y + 0.26, 0.02, 0.1, 0.5, 0.5, PALETTE.anthracite);
      b.box(s * 0.72, y + 0.62, 0.04, 0.08, 0.08, 0.52, PALETTE.anthracite);
    }
    b.fixture(0, y + 0.41, 0.28, 1.2, 0.04, 0.04);
  },
  lantern_post(b) {
    const y = GROUND_Y;
    b.cyl(0, y + 0.12, 0, 0.2, 0.24, 0.22, PALETTE.anthracite, 8);
    b.cyl(0, y + 1.22, 0, 0.065, 0.085, 2.25, PALETTE.anthracite, 8);
    b.fixture(0, y + 2.48, 0, 0.3, 0.38, 0.3);
    b.box(0, y + 2.26, 0, 0.38, 0.06, 0.38, PALETTE.anthracite);
    b.cone(0, y + 2.8, 0, 0.34, 0.26, PALETTE.anthracite, 6);
  },
  olive_planter(b) {
    const y = GROUND_Y;
    b.cyl(0, y + 0.34, 0, 0.48, 0.4, 0.66, PALETTE.terracotta, 10);
    b.cyl(0, y + 0.68, 0, 0.52, 0.52, 0.08, PALETTE.concreteLight, 10);
    b.cyl(0, y + 1.05, 0, 0.075, 0.1, 0.75, PALETTE.woodDark, 8);
    b.bush(0, y + 1.66, 0, 0.62, PALETTE.foliage);
    if (b.quality !== "low") {
      b.bush(0.24, y + 1.5, 0.14, 0.38, PALETTE.foliageMid);
    }
  },
  flag_trio(b) {
    const y = GROUND_Y;
    b.box(0, y + 0.08, 0, 1.72, 0.14, 0.46, PALETTE.concreteDark);
    for (let j = -1; j <= 1; j++) {
      const x = j * 0.68;
      b.cyl(x, y + 1.48, 0, 0.035, 0.04, 2.85, PALETTE.aluminum, 8);
      if (j === 0) b.brand(x + 0.28, y + 2.55, 0, 0.56, 0.42, 0.05);
      else b.box(x + 0.26, y + 2.38, 0, 0.52, 0.38, 0.05, j < 0 ? PALETTE.warmBrass : PALETTE.plasterLight);
    }
  },
  topiary_arch(b) {
    const y = GROUND_Y;
    for (const s of [-1, 1]) {
      b.soft(s * 0.72, y + 0.2, 0, 0.46, 0.38, 0.46, PALETTE.concreteDark);
      b.box(s * 0.72, y + 0.96, 0, 0.34, 1.24, 0.34, PALETTE.foliage);
    }
    for (let i = 0; i <= 6; i++) {
      const a = (i / 6) * Math.PI;
      b.bush(Math.cos(a) * 0.72, y + 1.52 + Math.sin(a) * 0.68, 0, 0.3, i % 2 ? PALETTE.foliageMid : PALETTE.foliage);
    }
  },
  stone_fountain(b) {
    const y = GROUND_Y;
    b.cyl(0, y + 0.2, 0, 0.92, 0.96, 0.38, PALETTE.concrete, 12);
    b.cyl(0, y + 0.4, 0, 0.82, 0.82, 0.06, WATER, 12);
    b.cyl(0, y + 0.8, 0, 0.18, 0.22, 0.78, PALETTE.concreteLight, 10);
    b.cyl(0, y + 1.22, 0, 0.48, 0.32, 0.14, PALETTE.plasterLight, 10);
    b.fixture(0, y + 0.44, 0, 0.36, 0.04, 0.36);
  },
  cafe_cart(b) {
    const y = GROUND_Y;
    b.soft(0, y + 0.62, 0, 1.56, 0.72, 0.82, PALETTE.wood);
    for (const s of [-1, 1]) {
      b.cyl(s * 0.56, y + 0.32, 0.44, 0.26, 0.26, 0.08, PALETTE.anthracite, 10, Math.PI / 2, 0, 0);
      b.cyl(s * 0.68, y + 1.4, 0, 0.035, 0.035, 1.05, PALETTE.anthracite, 8);
    }
    for (let j = -2; j <= 2; j++) {
      if (j % 2 === 0) b.brand(j * 0.34, y + 1.94, 0, 0.34, 0.1, 1.08);
      else b.box(j * 0.34, y + 1.94, 0, 0.34, 0.1, 1.08, PALETTE.plasterLight);
    }
    b.fixture(0, y + 1.84, 0, 1.1, 0.04, 0.06);
  },
  gazebo_pergola(b) {
    const y = GROUND_Y;
    b.box(0, y + 0.06, 0, 1.88, 0.12, 1.88, PALETTE.concreteLight);
    for (const sx of [-0.82, 0.82]) {
      for (const sz of [-0.82, 0.82]) {
        b.box(sx, y + 1.24, sz, 0.11, 2.32, 0.11, PALETTE.woodDark);
      }
    }
    for (let i = -2; i <= 2; i++) {
      b.box(i * 0.42, y + 2.44, 0, 0.12, 0.11, 1.92, PALETTE.woodLight);
    }
    b.fixture(0, y + 2.28, 0, 0.24, 0.18, 0.24);
  },
  clock_tower(b) {
    const y = GROUND_Y;
    b.soft(0, y + 0.22, 0, 1.08, 0.42, 1.08, PALETTE.concreteDark);
    b.soft(0, y + 1.54, 0, 0.84, 2.26, 0.84, PALETTE.plaster);
    b.fixture(0, y + 2.25, 0.44, 0.56, 0.56, 0.04);
    b.box(0.06, y + 2.3, 0.48, 0.06, 0.26, 0.03, PALETTE.anthracite, 0, 0, -0.6);
    b.cone(0, y + 3.02, 0, 0.72, 0.72, PALETTE.anthracite, 4, 0, Math.PI / 4, 0);
  },
  koi_pond(b) {
    const y = GROUND_Y;
    b.cyl(0, y + 0.14, 0, 0.94, 0.98, 0.24, PALETTE.concrete, 12);
    b.cyl(0, y + 0.27, 0, 0.84, 0.84, 0.04, WATER, 12);
    // Small curved timber footbridge cue
    b.box(0, y + 0.36, 0, 1.55, 0.08, 0.46, PALETTE.wood);
    b.fixture(0, y + 0.3, 0.32, 0.26, 0.04, 0.26);
  },
  horse_statue(b) {
    const y = GROUND_Y;
    b.soft(0, y + 0.34, 0, 1.56, 0.66, 0.92, PALETTE.concreteLight);
    b.box(0, y + 0.06, 0, 1.72, 0.12, 1.06, PALETTE.concreteDark);
    for (const s of [-0.36, 0.36]) {
      b.box(s, y + 0.96, 0, 0.14, 0.64, 0.28, BRONZE);
    }
    b.soft(0, y + 1.4, 0, 1.24, 0.52, 0.46, BRONZE);
    b.soft(0.5, y + 1.78, 0, 0.28, 0.7, 0.28, BRONZE, 0, 0, -0.32);
    b.soft(0.76, y + 2.06, 0, 0.5, 0.3, 0.26, BRONZE);
    b.fixture(0, y + 0.7, 0.46, 0.6, 0.05, 0.05);
  },
};

export function createDecorationSlot(slotId, originX = 0, originZ = 0, options = {}) {
  const pool = options.pool ?? getSharedPool();
  const group = new T.Group();
  group.name = "decor_" + slotId;
  if (!options.standalone) {
    group.position.set(originX, 0, originZ);
  }
  group.visible = false;

  const solidMat = pool.sharedSolidMaterial();
  const brandMat = new T.MeshStandardMaterial({
    color: new T.Color(options.brandHex || "#c83c35"),
    emissiveIntensity: 0,
    roughness: 0.65,
  });
  brandMat.userData.buildingShared = true;

  const fixtureMat = new T.MeshStandardMaterial({
    color: new T.Color(PALETTE.fixtureDay),
    emissive: new T.Color(PALETTE.fixtureWarmGlow),
    emissiveIntensity: 0,
    roughness: 0.35,
  });
  fixtureMat.userData.buildingShared = true;

  let activeDecor = null;
  let activeQuality = normalizeQuality(options.quality ?? "high");
  let activeMeshGroup = null;
  let currentDusk = 0;
  let currentTone = options.tone ?? "warm";
  let disposed = false;

  function applyLight() {
    const d = currentDusk <= 0.02 ? 0 : Math.min(1, currentDusk);
    const cool = currentTone === "cool";
    fixtureMat.emissive.setHex(cool ? PALETTE.fixtureCoolGlow : PALETTE.fixtureWarmGlow);
    fixtureMat.emissiveIntensity = 1.1 * d * (activeQuality === "low" ? 0.75 : 1);
  }

  function clear() {
    if (activeMeshGroup) {
      group.remove(activeMeshGroup);
      disposeObject(activeMeshGroup);
      activeMeshGroup = null;
    }
  }

  function build(decorId, quality) {
    if (disposed) return false;
    const nextId = decorId && DECORATION_BUILDERS[decorId] ? decorId : null;
    const nextQ = normalizeQuality(quality);
    if (nextId === activeDecor && nextQ === activeQuality) return false;

    clear();
    activeDecor = nextId;
    activeQuality = nextQ;
    if (!nextId) {
      group.visible = false;
      return true;
    }

    const b = createPartBuilder(nextQ);
    DECORATION_BUILDERS[nextId](b);

    const meshGroup = new T.Group();
    meshGroup.name = slotId + "_" + nextId;

    const buckets = [
      [b.buckets.solid, solidMat, nextQ !== "low", true],
      [b.buckets.brand, brandMat, nextQ !== "low", true],
      [b.buckets.fixture, fixtureMat, false, false],
    ];
    for (const [bucket, mat, cast, recv] of buckets) {
      if (!bucket.position.length) continue;
      const geo = new T.BufferGeometry();
      geo.setAttribute("position", new T.Float32BufferAttribute(bucket.position, 3));
      geo.setAttribute("normal", new T.Float32BufferAttribute(bucket.normal, 3));
      geo.setAttribute("color", new T.Float32BufferAttribute(bucket.color, 3));
      geo.setIndex(bucket.index);
      const m = new T.Mesh(geo, mat);
      m.castShadow = cast;
      m.receiveShadow = recv;
      meshGroup.add(m);
    }

    group.add(meshGroup);
    activeMeshGroup = meshGroup;
    group.visible = true;
    applyLight();
    return true;
  }

  if (options.decorationId) build(options.decorationId, activeQuality);

  return {
    id: slotId,
    group,
    footprint: { w: 2, d: 2 },
    entry: [0, 0],
    servicePoints: [],
    maxLevel: 1,
    standalone: Boolean(options.standalone),
    getDecoration: () => activeDecor,
    getLevel: () => (activeDecor ? 1 : 0),
    getQuality: () => activeQuality,
    getMeta: () => ({ roofY: 2.2, height: 2.5 }),
    setDecoration(decorId) {
      return build(decorId, activeQuality);
    },
    setLevel() {
      return false;
    },
    setQuality(quality) {
      return build(activeDecor, quality);
    },
    setBrand(theme, tone = currentTone) {
      if (disposed) return;
      currentTone = tone || "warm";
      if (theme?.primaryNum !== undefined) brandMat.color.setHex(theme.primaryNum);
      else if (theme?.primaryHex) brandMat.color.set(theme.primaryHex);
      applyLight();
    },
    updateNightLight(dusk, opts = {}) {
      if (disposed) return;
      currentDusk = Math.max(0, Math.min(1, Number(dusk) || 0));
      if (opts.tone) currentTone = opts.tone;
      if (opts.quality) build(activeDecor, opts.quality);
      applyLight();
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      clear();
      brandMat.dispose();
      fixtureMat.dispose();
    },
  };
}
