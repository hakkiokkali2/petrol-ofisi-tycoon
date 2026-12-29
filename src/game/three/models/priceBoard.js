import * as T from "three";
import {
  GROUND_Y,
  PALETTE,
  createBuilding,
  getSharedPool,
} from "./shared.js";
import { FUEL_TYPES, FUEL_TYPE_LIST } from "../../../core/config";
import { getFuelRetailPrice } from "../../../core/economy";

// ============================================================================
// Modern Turkish Fuel Price Totem (Built on models/shared.js)
// - Fits cleanly on the roadside board plot (6, -12).
// - Preserves dynamic updatePrices(state) canvas contract & live station branding.
// - Controlled emissive at night, zero PointLights.
// ============================================================================

export function createPriceBoard(originX = 6, originZ = -12, options = {}) {
  const pool = options.pool ?? getSharedPool();
  let stationTitle = options.stationName || "PETROL";
  let brandHex = options.brandHex || "#c83c35";
  let lastPolicy = null;

  const tiers = [
    (b) => {
      const coastal = b.architecture === "aegean";
      const shell = coastal ? 0xffedcb : PALETTE.anthracite;
      if (coastal) {
        for (const side of [-1, 1]) {
          const x = side * 0.72;
          for (let i = 0; i < 4; i++)
            b.box(x, GROUND_Y + 0.33 + i * 0.27, 0, 0.41, 0.26, 0.58, i % 2 ? 0xdac3a1 : 0xecdabc);
          b.box(x, GROUND_Y + 2.1, 0, 0.32, 1.68, 0.41, 0xad7344);
        }
      }
      // Grounded stone plinth + twin sleek anthracite pylons
      const baseY = b.plinth(1.85, 0.95, 0.2, {
        topColor: PALETTE.concreteLight,
        edgeColor: PALETTE.concreteDark,
      });
      for (const s of [-1, 1]) {
        b.box(s * 0.72, baseY + 3.15, 0, 0.24, 6.3, 0.36, PALETTE.anthracite);
      }
      // Branded vertical side accent bars
      b.brand(-1.66, baseY + 4.45, 0, 0.14, 3.6, 0.44);
      b.brand(1.66, baseY + 4.45, 0, 0.14, 3.6, 0.44);
      // Main price display cabinet & top crown
      b.soft(0, baseY + 4.35, 0, 3.3, 3.25, 0.44, shell);
      b.soft(0, baseY + 6.18, 0, 3.46, 0.56, 0.48, shell);
      b.brand(0, baseY + 6.49, 0, 3.5, 0.12, 0.5);
      if (coastal) {
        b.box(0, baseY + 6.61, 0, 3.74, 0.1, 0.76, 0xad7344);
        b.soft(0, baseY + 6.76, 0, 3.88, 0.2, 0.84, shell);
        b.box(0, baseY + 6.9, 0, 3.26, 0.08, 0.62, 0x267c78);
      }
      // Subtle top & side light strip on totem fascia
      b.fixture(0, baseY + 5.88, 0.24, 3.05, 0.05, 0.03);
      return { meta: { roofY: baseY + (coastal ? 6.94 : 6.55), height: baseY + (coastal ? 6.94 : 6.65) } };
    },
  ];

  const controller = createBuilding({
    architecture: options.architecture,
    id: "board",
    tiers,
    footprint: { w: 2, d: 4 },
    entry: [0, 0],
    servicePoints: [[0, 0]],
    origin: [originX, originZ],
    standalone: Boolean(options.standalone),
    level: 1,
    quality: options.quality ?? "high",
    brandHex,
    tone: options.tone ?? "warm",
    pool,
  });

  // Top station brand header canvas (updates via setStationName / setBrand)
  const headerCanvas = document.createElement("canvas");
  headerCanvas.width = 512;
  headerCanvas.height = 96;
  const hCtx = headerCanvas.getContext("2d");
  const headerTex = new T.CanvasTexture(headerCanvas);
  headerTex.colorSpace = T.SRGBColorSpace;
  headerTex.anisotropy = 4;

  function paintHeader() {
    hCtx.fillStyle = brandHex;
    hCtx.fillRect(0, 0, 512, 96);
    hCtx.fillStyle = "#ffffff";
    hCtx.textAlign = "center";
    hCtx.textBaseline = "middle";
    hCtx.font = '900 58px "Segoe UI", Arial, sans-serif';
    hCtx.fillText(stationTitle.toLocaleUpperCase("tr-TR"), 256, 50, 480);
    headerTex.needsUpdate = true;
  }
  paintHeader();

  const headerMat = new T.MeshStandardMaterial({
    map: headerTex,
    emissive: new T.Color(0xffffff),
    emissiveMap: headerTex,
    emissiveIntensity: 0,
    roughness: 0.42,
  });
  headerMat.userData.managedSign = true;
  headerMat.userData.buildingShared = true;
  const headerMesh = new T.Mesh(new T.PlaneGeometry(3.26, 0.62), headerMat);
  headerMesh.position.set(0, GROUND_Y + 6.38, 0.25);
  controller.group.add(headerMesh);

  // Live fuel price digital canvas
  const priceCanvas = document.createElement("canvas");
  priceCanvas.width = 384;
  priceCanvas.height = 240;
  const pCtx = priceCanvas.getContext("2d");
  const priceTex = new T.CanvasTexture(priceCanvas);
  priceTex.colorSpace = T.SRGBColorSpace;
  priceTex.anisotropy = 4;

  const priceMat = new T.MeshStandardMaterial({
    map: priceTex,
    emissive: new T.Color(0xffffff),
    emissiveMap: priceTex,
    emissiveIntensity: 0,
    roughness: 0.38,
  });
  priceMat.userData.managedSign = true;
  priceMat.userData.buildingShared = true;
  const priceMesh = new T.Mesh(new T.PlaneGeometry(3.12, 1.96), priceMat);
  priceMesh.position.set(0, GROUND_Y + 4.55, 0.24);
  controller.group.add(priceMesh);

  function updatePrices(state) {
    if (!state) return false;
    if (lastPolicy === state.pricingPolicy) return false;
    lastPolicy = state.pricingPolicy;
    pCtx.fillStyle = "#18242b";
    pCtx.fillRect(0, 0, 384, 240);
    pCtx.font = 'bold 42px "Segoe UI", Arial, sans-serif';
    FUEL_TYPE_LIST.forEach((id, j) => {
      const rowY = 16 + j * 76;
      pCtx.fillStyle = "#22323b";
      pCtx.fillRect(10, rowY, 364, 62);
      pCtx.fillStyle = FUEL_TYPES[id].color;
      pCtx.fillRect(10, rowY, 12, 62);
      pCtx.fillStyle = "#f7eed8";
      pCtx.textAlign = "left";
      pCtx.textBaseline = "middle";
      pCtx.fillText(FUEL_TYPES[id].label, 34, rowY + 32, 155);
      pCtx.fillStyle = "#ffe08a";
      pCtx.textAlign = "right";
      pCtx.fillText(
        getFuelRetailPrice(state, id).toFixed(2).replace(".", ","),
        362,
        rowY + 32,
      );
    });
    priceTex.needsUpdate = true;
    return true;
  }

  // Paint initial placeholder so standalone previews look sharp immediately
  pCtx.fillStyle = "#18242b";
  pCtx.fillRect(0, 0, 384, 240);
  pCtx.font = 'bold 40px "Segoe UI", Arial, sans-serif';
  ["BENZİN", "DİZEL", "LPG"].forEach((lbl, j) => {
    const rowY = 16 + j * 76;
    pCtx.fillStyle = "#22323b";
    pCtx.fillRect(10, rowY, 364, 62);
    pCtx.fillStyle = ["#2e9463", "#e2a832", "#3b7ec2"][j];
    pCtx.fillRect(10, rowY, 12, 62);
    pCtx.fillStyle = "#f7eed8";
    pCtx.textAlign = "left";
    pCtx.textBaseline = "middle";
    pCtx.fillText(lbl, 34, rowY + 32);
    pCtx.fillStyle = "#ffe08a";
    pCtx.textAlign = "right";
    pCtx.fillText(["44,90", "43,50", "25,40"][j], 362, rowY + 32);
  });
  priceTex.needsUpdate = true;

  const baseSetBrand = controller.setBrand;
  const baseUpdateNight = controller.updateNightLight;
  const baseDispose = controller.dispose;

  return {
    ...controller,
    updatePrices,
    setStationName(name, theme, tone) {
      stationTitle = name || "PETROL";
      if (theme?.primaryHex) brandHex = theme.primaryHex;
      paintHeader();
      if (theme) baseSetBrand(theme, tone);
    },
    setBrand(theme, tone) {
      if (theme?.primaryHex) brandHex = theme.primaryHex;
      paintHeader();
      baseSetBrand(theme, tone);
    },
    updateNightLight(dusk, opts) {
      baseUpdateNight(dusk, opts);
      const d = dusk <= 0.02 ? 0 : Math.min(1, dusk);
      headerMat.emissiveIntensity = 0.85 * d;
      priceMat.emissiveIntensity = 0.9 * d;
    },
    dispose() {
      headerMesh.geometry.dispose();
      headerTex.dispose();
      headerMat.dispose();
      priceMesh.geometry.dispose();
      priceTex.dispose();
      priceMat.dispose();
      baseDispose();
    },
  };
}
