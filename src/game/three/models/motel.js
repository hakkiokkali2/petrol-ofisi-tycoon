import {
  GROUND_Y,
  PALETTE,
  createBuilding,
  getSharedPool,
} from "./shared.js";

// ============================================================================
// 5-Level Roadside Motel / Boutique Highway Hotel (Built on models/shared.js)
// - Fits strictly inside 14 x 12 m parcel ([-7, +7] x [-6, +6]).
// - Balanced roadside hospitality proportions (1 floor on L1-2, 2 floors on L3-4,
//   compact 3 floors on L5 — never dwarfs the station).
// - Selective warm night room illumination (only some rooms lit, not a floodlight!).
// - Leaves z = +4.45 clear for guest drop-off / arrival route.
// ============================================================================

const MOTEL_WOOD = 0xa86c43;
const MOTEL_TRIM = 0x2d3b46;

// Renders a clean motel guestroom door + window bay with selective night lighting.
function roomBay(b, cx, floorY, zFront, roomIndex, floorIndex) {
  // Natural scattered occupancy: ~55% of guest rooms softly lit at night.
  const lit = (roomIndex * 3 + floorIndex * 2) % 5 !== 1 && (roomIndex + floorIndex) % 3 !== 2;
  // Compact solid wood guestroom door on left of bay
  b.box(cx - 0.56, floorY + 1.05, zFront + 0.03, 0.82, 2.06, 0.08, MOTEL_TRIM);
  b.box(cx - 0.56, floorY + 1.05, zFront + 0.06, 0.72, 1.96, 0.05, MOTEL_WOOD);
  if (b.quality !== "low") {
    b.box(cx - 0.3, floorY + 1.0, zFront + 0.1, 0.04, 0.14, 0.04, PALETTE.warmBrass);
  }
  // Room window on right of bay (only lit rooms get warm emissive interior!)
  b.windowFront(cx + 0.42, floorY + 1.32, zFront, 1.02, 1.18, {
    mullions: 0,
    lit,
    frameColor: MOTEL_TRIM,
  });
}

function buildMotelTier(b, ctx) {
  const lv = ctx.level;
  const floors = lv >= 5 ? 3 : lv >= 3 ? 2 : 1;
  const w = lv >= 4 ? 12.2 : lv >= 2 ? 11.4 : 10.0;
  const d = lv >= 3 ? 5.6 : 5.0;
  const floorH = 2.78;
  const zMid = -1.65;
  const zFront = zMid + d / 2; // +0.85 .. +1.15 -> leaves z = +4.45 road wide open!

  // 1. Clean concrete & stone forecourt pad
  const platW = Math.min(13.2, w + 0.8);
  const platD = Math.min(8.6, d + 2.6);
  const baseY = b.plinth(platW, platD, 0.2, {
    z: zMid + 0.8,
    topColor: PALETTE.concreteLight,
    edgeColor: PALETTE.concreteDark,
  });

  // 2. Multi-floor motel wing with reception on left (-X) and guestroom bays to the right
  const roomsGround = lv >= 2 ? 3 : 2;
  const roomsUpper = lv >= 4 ? 4 : 3;

  for (let f = 0; f < floors; f++) {
    const fy = baseY + f * (floorH + 0.22);
    const bodyCol = f === 0 ? PALETTE.plaster : PALETTE.plasterLight;
    b.soft(0, fy + floorH / 2, zMid, w, floorH, d, bodyCol);
    if (f === 0) {
      b.box(0, fy + 0.36, zMid, w + 0.08, 0.72, d + 0.08, PALETTE.concreteDark);
    }

    // Floor slab + open balcony walkway on upper floors (f >= 1)
    if (f > 0) {
      b.soft(0, fy - 0.11, zMid + 0.45, w + 0.36, 0.22, d + 1.1, MOTEL_TRIM);
      b.box(0, fy + 0.015, zFront + 0.44, w + 0.12, 0.04, 0.94, PALETTE.woodLight);
      b.railing(-w / 2 - 0.05, zFront + 0.92, w / 2 + 0.05, zFront + 0.92, fy, {
        h: 0.86,
        glass: lv >= 4,
        color: MOTEL_TRIM,
      });
      b.railing(-w / 2 - 0.05, zFront + 0.92, -w / 2 - 0.05, zFront, fy, {
        h: 0.86,
        glass: lv >= 4,
        color: MOTEL_TRIM,
      });
      b.railing(w / 2 + 0.05, zFront + 0.92, w / 2 + 0.05, zFront, fy, {
        h: 0.86,
        glass: lv >= 4,
        color: MOTEL_TRIM,
      });
      // Vertical support posts for balcony corridor
      for (const px of [-w / 2 + 0.2, 0, w / 2 - 0.2]) {
        b.column(px, baseY, zFront + 0.86, fy - baseY, 0.1, { color: MOTEL_TRIM });
      }
    }

    if (f === 0) {
      // Reception lobby on left (-X) — always warmly lit at night
      const recX = -w / 2 + 1.95;
      b.door(recX, fy, zFront, { w: 1.75, h: 2.28, frameColor: MOTEL_TRIM });
      b.canopy(recX, fy + 2.52, zFront, lv >= 4 ? 3.2 : 2.6, lv >= 4 ? 1.55 : 1.15, {
        thickness: 0.18,
        woodSoffit: true,
        brandStripe: true,
        underLight: true,
      });
      if (lv >= 4) {
        for (const s of [-1, 1]) {
          b.column(recX + s * 1.42, fy, zFront + 1.38, 2.46, 0.11, { color: MOTEL_TRIM });
        }
      }
      b.lightFixture(recX - 1.08, fy + 1.98, zFront, "sconce");
      b.lightFixture(recX + 1.08, fy + 1.98, zFront, "sconce");

      // Ground-floor guestroom bays to the right of reception
      const startX = -w / 2 + 4.4;
      const span = w - 5.1;
      for (let r = 0; r < roomsGround; r++) {
        const rx =
          roomsGround === 1
            ? startX + span / 2
            : startX + (r * span) / (roomsGround - 1) - (roomsGround === 3 ? 0.3 : 0);
        roomBay(b, Math.min(w / 2 - 1.15, rx), fy, zFront, r, 0);
      }
    } else {
      // Upper-floor guestroom bays across full width
      const span = w - 2.6;
      for (let r = 0; r < roomsUpper; r++) {
        const rx = -span / 2 + (r * span) / Math.max(1, roomsUpper - 1);
        roomBay(b, rx, fy, zFront, r, f);
      }
      if (lv >= 4 && b.quality !== "low") {
        b.planter(-w / 2 + 0.45, fy + 0.04, zFront + 0.56, { size: 0.42, potColor: PALETTE.terracotta });
        b.planter(w / 2 - 0.45, fy + 0.04, zFront + 0.56, { size: 0.42, potColor: PALETTE.terracotta });
      }
    }

    // Side windows on visible -X facade (selectively lit!)
    b.windowSide(-w / 2, fy + 1.4, zMid + 0.2, 1.85, 1.24, -1, {
      mullions: 1,
      lit: f === 0 || (f === 2 && lv === 5),
      frameColor: MOTEL_TRIM,
    });
  }

  // Side vertical accent cladding on multi-story motels (stairwell cue)
  const topFloorTop = baseY + floors * floorH + (floors - 1) * 0.22;
  if (floors >= 2) {
    const sx = w / 2 - 0.25;
    b.soft(sx, baseY + (topFloorTop - baseY) / 2, zMid - 0.2, 0.65, topFloorTop - baseY, 1.8, PALETTE.wood);
  }

  // 3. Clean roof parapet & rooftop HVAC units
  const roofY = b.roofTrim(0, topFloorTop, zMid + (floors > 1 ? 0.25 : 0), w + 0.48, d + (floors > 1 ? 0.95 : 0.45), {
    h: 0.3,
    color: MOTEL_TRIM,
  });
  b.brand(0, topFloorTop + 0.15, zFront + (floors > 1 ? 0.74 : 0.24), w + 0.5, 0.12, 0.05);
  b.hvacUnit(-3.2, roofY, zMid - 0.95, { w: 1.2, h: 0.58, d: 0.88 });
  b.hvacUnit(2.6, roofY, zMid - 0.95, { w: 1.2, h: 0.58, d: 0.88 });

  // 4. Clean roadside motel signboard
  const signZ = zFront + (floors > 1 ? 0.62 : 0.14);
  const signY = topFloorTop + 0.56;
  b.soft(0, signY, signZ, 5.4, 0.72, 0.3, MOTEL_TRIM);
  b.signBoard({
    text: lv >= 5 ? "OTOYOL OTEL" : lv >= 3 ? "MİNİ OTEL" : "MOTEL",
    variant: "dark",
    x: 0,
    y: signY,
    z: signZ + 0.16,
    w: 5.1,
    h: 0.6,
    fontSize: 52,
  });

  // Ground landscaping & subtle bollard walkway lights
  b.planter(-w / 2 - 0.1, baseY, zFront + 0.85, { size: 0.66, tall: true, potColor: PALETTE.terracotta });
  b.planter(w / 2 + 0.1, baseY, zFront + 0.85, { size: 0.66, tall: true, potColor: PALETTE.terracotta });
  b.lightFixture(-w / 2 + 0.4, baseY, zFront + 1.65, "bollard");
  b.lightFixture(w / 2 - 0.4, baseY, zFront + 1.65, "bollard");

  return {
    meta: {
      roofY,
      height: signY + 0.55,
      starY: signY + 0.58,
      starZ: signZ + 0.16,
      floors,
    },
  };
}

export function createMotel(originX = 46, originZ = -18, options = {}) {
  const tiers = Array.from({ length: 5 }, () => buildMotelTier);
  return createBuilding({
    id: "motel",
    tiers,
    footprint: { w: 14, d: 12 },
    entry: [-3.5, 4.45],
    servicePoints: [
      [-3.5, 4.45],
      [0, 4.45],
    ],
    origin: [originX, originZ],
    standalone: Boolean(options.standalone),
    level: options.level ?? 1,
    quality: options.quality ?? "high",
    brandHex: options.brandHex ?? "#c83c35",
    tone: options.tone ?? "warm",
    pool: options.pool ?? getSharedPool(),
  });
}
