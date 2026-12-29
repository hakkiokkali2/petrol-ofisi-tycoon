import * as T from "three";
import { resolve, transform } from "./layout";
import { level, places } from "./operations";
import { SHOPS } from "./sites";

// ============================================================================
// Warm Readable Night Ground Light Pools & Vehicle Headlight Cones
// - ZERO real-time PointLight / SpotLight / bloom / post-processing.
// - Two bounded InstancedMesh layers sharing lightweight radial/beam textures.
// - Strict Y-layer budget: y = 0.090 (above markings 0.085, below shadows 0.095).
// - Strictly hidden (0 draw cost, 0 active parts) during daytime (dusk <= 0.02).
// ============================================================================

const MAX_POOLS = 48;
const MAX_HEADLIGHTS = 64;
const POOL_Y = 0.09;

// Natural Turkish station lighting temperatures (zero neon saturation)
const TONE_WARM_WHITE = 0xffdfa8;
const TONE_WARM_CREAM = 0xffd598;
const TONE_NEUTRAL_WHITE = 0xf0efe4;
const TONE_COOL_WHITE = 0xd8e8fa;
const TONE_COOL_NEUTRAL = 0xdce6f2;
const TONE_HEADLIGHT = 0xfff3d4;

const _m4 = new T.Matrix4();
const _pos = new T.Vector3();
const _quat = new T.Quaternion();
const _scale = new T.Vector3();
const _euler = new T.Euler(0, 0, 0, "YXZ");
const _col = new T.Color();

function makeRadialTexture() {
  if (typeof document !== "undefined" && document.createElement) {
    const c = document.createElement("canvas");
    c.width = 128;
    c.height = 128;
    const ctx = c.getContext?.("2d");
    if (ctx) {
      const g = ctx.createRadialGradient(64, 64, 4, 64, 64, 62);
      g.addColorStop(0, "rgba(255,255,255,0.92)");
      g.addColorStop(0.32, "rgba(255,255,255,0.56)");
      g.addColorStop(0.68, "rgba(255,255,255,0.16)");
      g.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 128, 128);
      const tex = new T.CanvasTexture(c);
      tex.colorSpace = T.SRGBColorSpace;
      return tex;
    }
  }
  const data = new Uint8Array(16 * 16 * 4);
  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 16; x++) {
      const dx = (x - 7.5) / 7.5;
      const dy = (y - 7.5) / 7.5;
      const a = Math.max(0, 1 - Math.hypot(dx, dy));
      const idx = (y * 16 + x) * 4;
      data[idx] = 255;
      data[idx + 1] = 255;
      data[idx + 2] = 255;
      data[idx + 3] = Math.round(a * a * 230);
    }
  }
  const tex = new T.DataTexture(data, 16, 16, T.RGBAFormat);
  tex.needsUpdate = true;
  return tex;
}

function makeHeadlightTexture() {
  if (typeof document !== "undefined" && document.createElement) {
    const c = document.createElement("canvas");
    c.width = 128;
    c.height = 128;
    const ctx = c.getContext?.("2d");
    if (ctx) {
      ctx.clearRect(0, 0, 128, 128);
      // PlaneGeometry rotated -PI/2 around X puts canvas top (y=0, v=1) at local z=-0.5 (bumper)
      // and canvas bottom (y=128, v=0) at local z=+0.5 (forward tip in +Z).
      const g = ctx.createLinearGradient(0, 4, 0, 122);
      g.addColorStop(0, "rgba(255,255,255,0.78)");
      g.addColorStop(0.42, "rgba(255,255,255,0.34)");
      g.addColorStop(0.82, "rgba(255,255,255,0.08)");
      g.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(42, 4);
      ctx.lineTo(86, 4);
      ctx.lineTo(122, 118);
      ctx.lineTo(6, 118);
      ctx.closePath();
      ctx.fill();
      const tex = new T.CanvasTexture(c);
      tex.colorSpace = T.SRGBColorSpace;
      return tex;
    }
  }
  const data = new Uint8Array(16 * 16 * 4);
  for (let y = 0; y < 16; y++) {
    const t = y / 15;
    for (let x = 0; x < 16; x++) {
      const dx = Math.abs(x - 7.5) / (3.5 + t * 4);
      const a = Math.max(0, 1 - dx) * Math.max(0, 1 - t);
      const idx = (y * 16 + x) * 4;
      data[idx] = 255;
      data[idx + 1] = 255;
      data[idx + 2] = 255;
      data[idx + 3] = Math.round(a * 200);
    }
  }
  const tex = new T.DataTexture(data, 16, 16, T.RGBAFormat);
  tex.needsUpdate = true;
  return tex;
}

export function createNightEffects(scene) {
  const group = new T.Group();
  group.name = "night_light_effects";
  scene.add(group);

  const unitPlane = new T.PlaneGeometry(1, 1);
  unitPlane.rotateX(-Math.PI / 2);

  const radialTex = makeRadialTexture();
  const headlightTex = makeHeadlightTexture();

  const poolMat = new T.MeshBasicMaterial({
    map: radialTex,
    color: 0xffffff,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    depthTest: true,
    blending: T.AdditiveBlending,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  poolMat.userData.unlitEffect = true;

  const headlightMat = new T.MeshBasicMaterial({
    map: headlightTex,
    color: TONE_HEADLIGHT,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    depthTest: true,
    blending: T.AdditiveBlending,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  headlightMat.userData.unlitEffect = true;

  const poolMesh = new T.InstancedMesh(unitPlane, poolMat, MAX_POOLS);
  poolMesh.count = 0;
  poolMesh.visible = false;
  poolMesh.frustumCulled = false;
  poolMesh.renderOrder = 1;

  const headlightMesh = new T.InstancedMesh(unitPlane, headlightMat, MAX_HEADLIGHTS);
  headlightMesh.count = 0;
  headlightMesh.visible = false;
  headlightMesh.frustumCulled = false;
  headlightMesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  headlightMesh.renderOrder = 2;

  group.add(poolMesh, headlightMesh);

  let currentDusk = 0;
  let currentQuality = "high";
  let currentRaining = false;
  let currentTone = "warm";
  let poolSig = "";
  let poolRebuilds = 0;
  let hlCount = 0;
  let hlCap = MAX_HEADLIGHTS;

  function pickColor(kind, tone) {
    const cool = tone === "cool";
    if (kind === "warmWhite") return cool ? TONE_COOL_WHITE : TONE_WARM_WHITE;
    if (kind === "warmCream") return cool ? TONE_COOL_WHITE : TONE_WARM_CREAM;
    return cool ? TONE_COOL_NEUTRAL : TONE_NEUTRAL_WHITE;
  }

  function rebuildPools(moves = {}, state = null, quality = currentQuality, tone = currentTone, revision = 0) {
    const q = quality || "high";
    const t = tone || "warm";
    const pumpsCount = state?.upgrades?.pumps ?? 1;
    const heavyOn = Boolean(
      state?.investments?.heavyTruckBay && (state?.stationExpansion ?? 1) >= 3,
    );
    const sig =
      revision +
      "|" +
      q +
      "|" +
      t +
      "|" +
      JSON.stringify(moves) +
      "|" +
      pumpsCount +
      ":" +
      Number(heavyOn) +
      ":" +
      Object.keys(SHOPS)
        .map((id) => Number((state?.facilities?.[id] ?? 0) > 0))
        .join("") +
      ":" +
      Object.keys(places)
        .map((id) => Number(level(state, id) > 0))
        .join("");

    if (sig === poolSig) return false;
    poolSig = sig;
    poolRebuilds++;

    const maxTier = q === "battery" ? 1 : q === "balanced" ? 2 : 3;
    let n = 0;

    function addPool(id, localU, localV, w, d, kind, tier = 1, yawOffset = 0) {
      if (tier > maxTier || n >= MAX_POOLS) return;
      const p = resolve(moves, id);
      const [wx, wz, yaw] = transform(moves, id, p.x === undefined ? localU : localU, localV, yawOffset);
      _euler.set(0, yaw, 0, "YXZ");
      _quat.setFromEuler(_euler);
      _pos.set(wx, POOL_Y, wz);
      _scale.set(w, 1, d);
      _m4.compose(_pos, _quat, _scale);
      poolMesh.setMatrixAt(n, _m4);
      _col.setHex(pickColor(kind, t));
      // Subtle intensity differentiation by priority so forecourt reads naturally
      if (tier === 2) _col.multiplyScalar(0.86);
      else if (tier === 3) _col.multiplyScalar(0.76);
      poolMesh.setColorAt(n, _col);
      n++;
    }

    // Priority 1: Active fuel pumps, TIR bay, Market entrance
    for (let j = 0; j < pumpsCount; j++) {
      const id = "pump" + j;
      const base = resolve({}, id);
      addPool(id, base.x, base.z, 9.6, 11.4, "warmWhite", 1);
    }
    if (heavyOn) {
      addPool("freight", -12, 19, 11.5, 13.4, "warmWhite", 1);
    }
    addPool("market", 30, -7.2, 15.2, 9.4, "warmWhite", 1);

    // Priority 2: Cafe, Parking entries, Air & Water, Service bays, Depot
    if (!state || (state.facilities?.highwayCafe ?? 0) > 0) {
      addPool("highwayCafe", 30.2, 3, 9.4, 9.6, "warmCream", 2);
    }
    if (!state || level(state, "parkingLot") > 0) {
      addPool("parkingLot", 25.5, 11.2, 8.6, 7.2, "neutral", 2);
      addPool("parkingLot", 34.5, 11.2, 8.6, 7.2, "neutral", 2);
    }
    if (!state || level(state, "airWater") > 0) {
      addPool("airWater", places.airWater[0], places.airWater[1], 8.6, 8.6, "neutral", 2);
    }
    for (const id of ["carWash", "tireService", "evCharger"]) {
      if (state && !(state.facilities?.[id] > 0)) continue;
      addPool(id, SHOPS[id].x, SHOPS[id].z + 2.2, 7.8, 10.2, "neutral", 2);
    }
    addPool("depot", 17, -23.5, 17.0, 11.5, "neutral", 2);

    // Priority 3 (high quality): Motel, Diner, Office, Rear facilities
    if (!state || level(state, "motel") > 0) {
      addPool("motel", places.motel[0] - 3.2, places.motel[1], 11.2, 12.2, "warmCream", 3);
    }
    if (!state || level(state, "diner") > 0) {
      addPool("diner", places.diner[0] - 3.2, places.diner[1], 9.8, 10.4, "warmCream", 3);
    }
    addPool("office", -26.5, 2, 8.8, 8.2, "warmWhite", 3);
    for (const id of ["driverRest", "detailGarage", "fuelSilo"]) {
      if (state && !(level(state, id) > 0)) continue;
      addPool(id, places[id][0], places[id][1] + 2.4, 9.2, 8.4, "neutral", 3);
    }

    poolMesh.count = n;
    if (n > 0) {
      poolMesh.instanceMatrix.needsUpdate = true;
      if (poolMesh.instanceColor) poolMesh.instanceColor.needsUpdate = true;
    }
    poolMesh.visible = currentDusk > 0.02 && n > 0;
    return true;
  }

  function setAtmosphere(dark, quality = "high", raining = false, tone = currentTone) {
    currentDusk = dark * dark * (3 - 2 * dark);
    currentQuality = quality || "high";
    currentRaining = Boolean(raining);
    currentTone = tone || "warm";
    hlCap =
      currentQuality === "battery"
        ? 16
        : currentQuality === "balanced"
          ? 36
          : MAX_HEADLIGHTS;

    if (currentDusk <= 0.02) {
      poolMat.opacity = 0;
      headlightMat.opacity = 0;
      poolMesh.visible = false;
      headlightMesh.visible = false;
      headlightMesh.count = 0;
      hlCount = 0;
      return;
    }

    const qScale =
      currentQuality === "battery" ? 0.62 : currentQuality === "balanced" ? 0.84 : 1.0;
    const rainBoost = currentRaining ? 1.12 : 1.0;
    // Controlled low opacity keeps the night genuinely dark & readable (never washed-out gray)
    poolMat.opacity = Math.min(0.46, 0.34 * currentDusk * qScale * rainBoost);
    headlightMat.opacity = Math.min(0.42, 0.31 * currentDusk * qScale * rainBoost);
    headlightMat.color.setHex(currentTone === "cool" ? 0xeaf4ff : TONE_HEADLIGHT);
    poolMesh.visible = poolMesh.count > 0;
  }

  function beginHeadlights() {
    hlCount = 0;
  }

  function addHeadlight(x, z, yaw, vehicleLength = 4.2, bike = false) {
    if (currentDusk <= 0.02 || hlCount >= hlCap) return;
    const beamLen = bike ? 3.6 : 4.9;
    const beamW = bike ? 1.55 : 2.85;
    const forward = vehicleLength * 0.5 + beamLen * 0.44;
    const hx = x + Math.sin(yaw) * forward;
    const hz = z + Math.cos(yaw) * forward;
    _euler.set(0, yaw, 0, "YXZ");
    _quat.setFromEuler(_euler);
    _pos.set(hx, POOL_Y, hz);
    _scale.set(beamW, 1, beamLen);
    _m4.compose(_pos, _quat, _scale);
    headlightMesh.setMatrixAt(hlCount, _m4);
    hlCount++;
  }

  function endHeadlights() {
    if (currentDusk <= 0.02 || hlCount === 0) {
      headlightMesh.count = 0;
      headlightMesh.visible = false;
      return;
    }
    headlightMesh.count = hlCount;
    headlightMesh.visible = true;
    headlightMesh.instanceMatrix.clearUpdateRanges();
    headlightMesh.instanceMatrix.addUpdateRange(0, hlCount * 16);
    headlightMesh.instanceMatrix.needsUpdate = true;
  }

  return {
    group,
    poolMesh,
    headlightMesh,
    rebuildPools,
    setAtmosphere,
    beginHeadlights,
    addHeadlight,
    endHeadlights,
    isNight: () => currentDusk > 0.02,
    getDusk: () => currentDusk,
    counts() {
      return {
        lightPools: poolMesh.visible ? poolMesh.count : 0,
        headlightCones: headlightMesh.visible ? headlightMesh.count : 0,
        capacityPools: MAX_POOLS,
        capacityHeadlights: MAX_HEADLIGHTS,
        poolRebuilds,
      };
    },
    dispose() {
      unitPlane.dispose();
      radialTex.dispose();
      headlightTex.dispose();
      poolMat.dispose();
      headlightMat.dispose();
      scene.remove(group);
    },
  };
}
