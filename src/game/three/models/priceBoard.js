import * as T from "three";
import {
  GROUND_Y,
  PALETTE,
  createBuilding,
  drawEmblemGlyph,
  getSharedPool,
} from "./shared.js";
import { FUEL_TYPES, FUEL_TYPE_LIST } from "../../../core/config";
import { getFuelRetailPrice } from "../../../core/economy";

// ============================================================================
// Modern Turkish Fuel Price Totem (Built on models/shared.js)
// - Fits cleanly on the roadside board plot (6, -12) without protruding into lanes.
// - Preserves dynamic updatePrices(state) canvas contract & live station branding.
// - Supports 4 architectural families (classic, aegean, urban, anatolia)
//   and 5 parts: body, legs, plinth, crown, logoFrame.
// - Controlled emissive at night, zero PointLights.
// ============================================================================

const BOARD_COLORS = {
  aegean: {
    cream: 0xffedcb,
    stoneLight: 0xf2e4cc,
    stoneA: 0xecdabc,
    stoneB: 0xdac3a1,
    wood: 0xad7344,
    turquoise: 0x267c78,
  },
  urban: {
    lightGray: 0xdfe5ea,
    midGray: 0x505e6a,
    graphite: 0x263038,
    darkRecess: 0x1a2228,
    aluminum: 0xc2ccd4,
  },
  anatolia: {
    earth: 0xe6d3b6,
    stone: 0xd2ba96,
    brick: 0x9b573e,
    terracotta: 0xa8553a,
    darkWood: 0x5b3b27,
    darkMetal: 0x2d3338,
  },
};

function part(b, key) {
  return typeof b.partStyle === "function"
    ? b.partStyle(key)
    : b.architecture || "classic";
}

export function createPriceBoard(originX = 6, originZ = -12, options = {}) {
  const pool = options.pool ?? getSharedPool();
  let stationTitle = options.stationName || "PETROL";
  let brandHex = options.brandHex || "#c83c35";
  let currentEmblem = options.emblem || undefined;
  let lastPolicy = null;

  const tiers = [
    (b) => {
      const plinthStyle = part(b, "plinth");
      const legsStyle = part(b, "legs");
      const bodyStyle = part(b, "body");
      const crownStyle = part(b, "crown");
      const frameStyle = part(b, "logoFrame");

      // 1. Plinth (Alt kaide)
      let baseY;
      if (plinthStyle === "aegean") {
        const c = BOARD_COLORS.aegean;
        baseY = b.plinth(2.14, 1.1, 0.22, { topColor: c.stoneLight, edgeColor: c.stoneB });
        b.box(0, baseY + 0.04, 0, 1.96, 0.08, 0.96, c.stoneA);
      } else if (plinthStyle === "urban") {
        const c = BOARD_COLORS.urban;
        baseY = b.plinth(2.08, 1.02, 0.2, { topColor: c.midGray, edgeColor: c.graphite });
        b.box(0, baseY + 0.025, 0, 2.04, 0.05, 0.98, c.aluminum);
      } else if (plinthStyle === "anatolia") {
        const c = BOARD_COLORS.anatolia;
        baseY = b.plinth(2.24, 1.16, 0.24, { topColor: c.stone, edgeColor: c.brick });
        b.box(0, baseY + 0.05, 0, 2.02, 0.1, 1.0, c.stone);
      } else {
        baseY = b.plinth(1.85, 0.95, 0.2, {
          topColor: PALETTE.concreteLight,
          edgeColor: PALETTE.concreteDark,
        });
      }

      // 2. Carrier Legs (Taşıyıcı ayaklar)
      if (legsStyle === "aegean") {
        const c = BOARD_COLORS.aegean;
        const courses = b.quality === "low" ? 2 : 4;
        const courseH = 1.08 / courses;
        for (const side of [-1, 1]) {
          const x = side * 0.72;
          for (let i = 0; i < courses; i++) {
            b.box(
              x,
              GROUND_Y + 0.2 + courseH * (i + 0.5),
              0,
              0.41,
              courseH - 0.015,
              0.58,
              i % 2 ? c.stoneB : c.stoneA,
            );
          }
          b.box(x, GROUND_Y + 2.1, 0, 0.32, 1.68, 0.41, c.wood);
          b.box(x, baseY + 3.15, 0, 0.24, 6.3, 0.36, PALETTE.anthracite);
        }
      } else if (legsStyle === "urban") {
        const c = BOARD_COLORS.urban;
        for (const s of [-1, 1]) {
          b.box(s * 0.84, baseY + 3.15, 0, 0.2, 6.3, 0.38, c.graphite);
          b.box(s * 0.96, baseY + 3.15, 0, 0.055, 6.26, 0.42, c.aluminum);
        }
        const ties = b.quality === "low" ? [1.25] : [0.85, 1.65, 2.45];
        for (const ty of ties) {
          b.box(0, baseY + ty, 0, 1.56, 0.09, 0.14, c.aluminum);
        }
      } else if (legsStyle === "anatolia") {
        const c = BOARD_COLORS.anatolia;
        for (const s of [-1, 1]) {
          const x = s * 0.78;
          b.box(x, baseY + 0.55, 0, 0.48, 1.1, 0.62, c.stone);
          b.box(x, baseY + 1.14, 0, 0.52, 0.08, 0.66, c.darkWood);
          b.box(x, baseY + 3.15, 0, 0.34, 6.26, 0.46, c.darkMetal);
          if (b.quality !== "low") {
            b.box(x, baseY + 2.1, 0, 0.38, 0.1, 0.5, c.darkWood);
          }
        }
        b.box(0, baseY + 2.45, 0, 1.32, 0.14, 0.24, c.darkWood);
      } else {
        for (const s of [-1, 1]) {
          b.box(s * 0.72, baseY + 3.15, 0, 0.24, 6.3, 0.36, PALETTE.anthracite);
        }
      }

      // 3. Body Shell (Gövde kaplaması)
      // Always keeps front z = 0.24..0.25 clear for priceMesh & headerMesh!
      const shellCol =
        bodyStyle === "aegean"
          ? BOARD_COLORS.aegean.cream
          : bodyStyle === "urban"
            ? BOARD_COLORS.urban.graphite
            : bodyStyle === "anatolia"
              ? BOARD_COLORS.anatolia.earth
              : PALETTE.anthracite;

      // Branded vertical side accent bars
      b.brand(-1.66, baseY + 4.45, 0, 0.14, 3.6, 0.44);
      b.brand(1.66, baseY + 4.45, 0, 0.14, 3.6, 0.44);

      if (bodyStyle === "aegean") {
        const c = BOARD_COLORS.aegean;
        b.soft(0, baseY + 4.35, 0, 3.3, 3.25, 0.44, c.cream);
        b.box(0, baseY + 2.74, 0, 3.44, 0.12, 0.52, c.wood);
        b.box(0, baseY + 2.86, 0, 3.36, 0.06, 0.48, c.turquoise);
        for (const s of [-1, 1]) {
          b.box(s * 1.76, baseY + 4.35, 0, 0.08, 3.32, 0.48, c.wood);
        }
      } else if (bodyStyle === "urban") {
        const c = BOARD_COLORS.urban;
        b.box(0, baseY + 4.35, 0, 3.32, 3.26, 0.44, c.graphite);
        b.box(0, baseY + 4.35, -0.22, 3.22, 3.16, 0.04, c.lightGray);
        for (const s of [-1, 1]) {
          b.box(s * 1.77, baseY + 4.45, 0, 0.06, 3.7, 0.48, c.aluminum);
        }
        b.box(0, baseY + 2.72, 0, 3.58, 0.07, 0.5, c.aluminum);
      } else if (bodyStyle === "anatolia") {
        const c = BOARD_COLORS.anatolia;
        b.soft(0, baseY + 4.35, 0, 3.34, 3.28, 0.44, c.earth);
        b.box(0, baseY + 2.73, 0, 3.56, 0.14, 0.54, c.darkWood);
        b.box(0, baseY + 2.62, 0, 3.48, 0.07, 0.5, c.brick);
        for (const s of [-1, 1]) {
          b.box(s * 1.78, baseY + 4.42, 0, 0.11, 3.64, 0.52, c.darkWood);
        }
      } else {
        b.soft(0, baseY + 4.35, 0, 3.3, 3.25, 0.44, shellCol);
      }

      // 4. Logo Frame (Logo çerçevesi — sits around headerMesh at y = GROUND_Y + 6.38, w = 3.26, h = 0.62)
      const headerCenterY = baseY + 6.18;
      if (frameStyle === "aegean") {
        const c = BOARD_COLORS.aegean;
        b.soft(0, headerCenterY, 0, 3.54, 0.66, 0.48, c.cream);
        // Perimeter turquoise reveal around header panel (keeps front face unobstructed)
        b.box(0, headerCenterY + 0.34, 0.02, 3.58, 0.06, 0.52, c.turquoise);
        b.box(0, headerCenterY - 0.34, 0.02, 3.58, 0.06, 0.52, c.turquoise);
        for (const s of [-1, 1]) {
          b.box(s * 1.76, headerCenterY, 0.02, 0.08, 0.72, 0.52, c.turquoise);
        }
      } else if (frameStyle === "urban") {
        const c = BOARD_COLORS.urban;
        b.box(0, headerCenterY, 0, 3.52, 0.64, 0.46, c.graphite);
        // Sleek brushed aluminum thin bezel perimeter
        b.box(0, headerCenterY + 0.35, 0.02, 3.62, 0.055, 0.52, c.aluminum);
        b.box(0, headerCenterY - 0.35, 0.02, 3.62, 0.055, 0.52, c.aluminum);
        for (const s of [-1, 1]) {
          b.box(s * 1.78, headerCenterY, 0.02, 0.065, 0.74, 0.52, c.aluminum);
        }
      } else if (frameStyle === "anatolia") {
        const c = BOARD_COLORS.anatolia;
        b.soft(0, headerCenterY, 0, 3.56, 0.68, 0.48, c.darkWood);
        // Double architectural frame: outer dark metal + inner dark timber
        b.box(0, headerCenterY + 0.38, 0.02, 3.74, 0.075, 0.56, c.darkMetal);
        b.box(0, headerCenterY - 0.38, 0.02, 3.74, 0.075, 0.56, c.darkMetal);
        for (const s of [-1, 1]) {
          b.box(s * 1.84, headerCenterY, 0.02, 0.1, 0.82, 0.56, c.darkMetal);
        }
      } else {
        b.soft(0, headerCenterY, 0, 3.46, 0.56, 0.48, shellCol);
      }

      // 5. Top Crown (Üst taç)
      b.brand(0, baseY + 6.49, 0, 3.5, 0.12, 0.5);
      let topY = baseY + 6.55;
      if (crownStyle === "aegean") {
        const c = BOARD_COLORS.aegean;
        b.box(0, baseY + 6.61, 0, 3.74, 0.1, 0.76, c.wood);
        b.soft(0, baseY + 6.76, 0, 3.88, 0.2, 0.84, c.cream);
        b.box(0, baseY + 6.9, 0, 3.26, 0.08, 0.62, c.turquoise);
        topY = baseY + 6.94;
      } else if (crownStyle === "urban") {
        const c = BOARD_COLORS.urban;
        // Sharp thin cantilevered aluminum blade overhang with dark shadow reveal
        b.box(0, baseY + 6.6, 0, 3.68, 0.06, 0.62, c.darkRecess);
        b.box(0, baseY + 6.68, 0, 3.94, 0.085, 0.78, c.aluminum);
        b.box(0, baseY + 6.76, 0, 3.76, 0.05, 0.56, c.graphite);
        topY = baseY + 6.79;
      } else if (crownStyle === "anatolia") {
        const c = BOARD_COLORS.anatolia;
        // Bold two-tier stepped eave crown with restrained terracotta cap
        b.box(0, baseY + 6.61, 0, 3.72, 0.11, 0.72, c.darkWood);
        b.soft(0, baseY + 6.76, 0, 3.96, 0.16, 0.88, c.stone);
        b.box(0, baseY + 6.89, 0, 3.54, 0.09, 0.68, c.terracotta);
        topY = baseY + 6.94;
      }

      // Subtle top light strip on totem fascia
      b.fixture(0, baseY + 5.88, 0.24, 3.05, 0.05, 0.03);
      return { meta: { roofY: topY, height: topY + 0.08 } };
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
    if (currentEmblem) {
      // Crisp geometric brand emblem badge on left; station name stays readable on right
      const cx = 56;
      const cy = 48;
      const r = 30;
      hCtx.beginPath();
      hCtx.arc(cx, cy, r + 4, 0, Math.PI * 2);
      hCtx.fillStyle = "#1a262e";
      hCtx.fill();
      drawEmblemGlyph(hCtx, currentEmblem, cx, cy, r * 0.86, "#ffffff", "#f5c76e");
      hCtx.fillStyle = "#ffffff";
      hCtx.textAlign = "center";
      hCtx.textBaseline = "middle";
      hCtx.font = '900 52px "Segoe UI", Arial, sans-serif';
      hCtx.fillText(stationTitle.toLocaleUpperCase("tr-TR"), 302, 50, 386);
    } else {
      hCtx.fillStyle = "#ffffff";
      hCtx.textAlign = "center";
      hCtx.textBaseline = "middle";
      hCtx.font = '900 58px "Segoe UI", Arial, sans-serif';
      hCtx.fillText(stationTitle.toLocaleUpperCase("tr-TR"), 256, 50, 480);
    }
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
    setStationName(name, theme, tone, emblem = currentEmblem) {
      stationTitle = name || "PETROL";
      if (theme?.primaryHex) brandHex = theme.primaryHex;
      currentEmblem = emblem || undefined;
      paintHeader();
      if (theme) baseSetBrand(theme, tone, currentEmblem);
    },
    setBrand(theme, tone, emblem = currentEmblem) {
      if (theme?.primaryHex) brandHex = theme.primaryHex;
      if (emblem !== undefined) currentEmblem = emblem || undefined;
      paintHeader();
      baseSetBrand(theme, tone, currentEmblem);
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
