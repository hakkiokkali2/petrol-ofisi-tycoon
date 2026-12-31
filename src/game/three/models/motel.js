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

// Architectural family accents for Motel (9I.3-C)
const AEGEAN_WALL = 0xf6efe1;
const AEGEAN_WALL_UPPER = 0xfbf7ee;
const AEGEAN_STONE = 0xdfd2ba;
const AEGEAN_WOOD = 0xb57b4a;
const AEGEAN_WOOD_LIGHT = 0xd3a476;
const AEGEAN_TURQ = 0x267c78;
const AEGEAN_CANVAS = 0xfaf6ec;

const URBAN_WALL = 0xdce2e7;
const URBAN_WALL_UPPER = 0xe7ecf0;
const URBAN_DARK = 0x28313a;
const URBAN_METAL = 0x8f9ca8;

const ANATOLIA_WALL = 0xe3d1b5;
const ANATOLIA_WALL_UPPER = 0xeadbc3;
const ANATOLIA_BRICK = 0x8e4c36;
const ANATOLIA_STONE = 0xb89f7d;
const ANATOLIA_TIMBER = 0x563622;
const ANATOLIA_TILE = 0x9e4830;

// Renders a clean motel guestroom door + window bay with selective night lighting.
function roomBay(b, cx, floorY, zFront, roomIndex, floorIndex, winStyle = "classic") {
  // Natural scattered occupancy: ~55% of guest rooms softly lit at night.
  const lit = (roomIndex * 3 + floorIndex * 2) % 5 !== 1 && (roomIndex + floorIndex) % 3 !== 2;
  const frameCol =
    winStyle === "aegean"
      ? AEGEAN_WOOD
      : winStyle === "urban"
        ? URBAN_DARK
        : winStyle === "anatolia"
          ? ANATOLIA_TIMBER
          : MOTEL_TRIM;
  const doorCol =
    winStyle === "aegean"
      ? AEGEAN_WOOD_LIGHT
      : winStyle === "urban"
        ? URBAN_DARK
        : winStyle === "anatolia"
          ? ANATOLIA_TIMBER
          : MOTEL_WOOD;

  // Compact solid guestroom door on left of bay
  b.box(cx - 0.56, floorY + 1.05, zFront + 0.03, 0.82, 2.06, 0.08, frameCol);
  b.box(cx - 0.56, floorY + 1.05, zFront + 0.06, 0.72, 1.96, 0.05, doorCol);
  if (b.quality !== "low") {
    b.box(cx - 0.3, floorY + 1.0, zFront + 0.1, 0.04, 0.14, 0.04, PALETTE.warmBrass);
  }
  // Room window on right of bay (only lit rooms get warm emissive interior!)
  b.windowFront(cx + 0.42, floorY + 1.32, zFront, 1.02, 1.18, {
    mullions: winStyle === "urban" ? 1 : 0,
    lit,
    frameColor: frameCol,
  });
  // Architectural window sills / brows per family
  if (winStyle === "aegean") {
    b.box(cx + 0.42, floorY + 0.7, zFront + 0.08, 1.14, 0.08, 0.14, AEGEAN_CANVAS);
    b.box(cx + 0.42, floorY + 1.94, zFront + 0.07, 1.12, 0.07, 0.1, AEGEAN_TURQ);
  } else if (winStyle === "urban") {
    b.box(cx + 0.42, floorY + 1.94, zFront + 0.1, 1.16, 0.06, 0.18, URBAN_METAL);
  } else if (winStyle === "anatolia") {
    b.box(cx + 0.42, floorY + 0.7, zFront + 0.09, 1.18, 0.1, 0.16, ANATOLIA_STONE);
    b.box(cx + 0.42, floorY + 1.95, zFront + 0.08, 1.18, 0.1, 0.14, ANATOLIA_TIMBER);
  }
}

function buildMotelTier(b, ctx) {
  const lv = ctx.level;
  const facadeStyle = b.partStyle("facade");
  const canopyStyle = b.partStyle("canopy");
  const winStyle = b.partStyle("windows");
  const balconyStyle = b.partStyle("balcony");

  const floors = lv >= 5 ? 3 : lv >= 3 ? 2 : 1;
  const w = lv >= 4 ? 12.2 : lv >= 2 ? 11.4 : 10.0;
  const d = lv >= 3 ? 5.6 : 5.0;
  const floorH = 2.78;
  const zMid = -1.65;
  const zFront = zMid + d / 2; // +0.85 .. +1.15 -> leaves z = +4.45 road wide open!

  // 1. Clean concrete & stone forecourt pad
  const platW = Math.min(13.2, w + 0.8);
  const platD = Math.min(8.6, d + 2.6);
  const platTop =
    facadeStyle === "aegean"
      ? AEGEAN_CANVAS
      : facadeStyle === "urban"
        ? URBAN_WALL
        : facadeStyle === "anatolia"
          ? ANATOLIA_STONE
          : PALETTE.concreteLight;
  const platEdge =
    facadeStyle === "aegean"
      ? AEGEAN_STONE
      : facadeStyle === "urban"
        ? URBAN_DARK
        : facadeStyle === "anatolia"
          ? ANATOLIA_BRICK
          : PALETTE.concreteDark;
  const baseY = b.plinth(platW, platD, 0.2, {
    z: zMid + 0.8,
    topColor: platTop,
    edgeColor: platEdge,
  });

  // 2. Multi-floor motel wing with reception on left (-X) and guestroom bays to the right
  const roomsGround = lv >= 2 ? 3 : 2;
  const roomsUpper = lv >= 4 ? 4 : 3;
  const wallGround =
    facadeStyle === "aegean"
      ? AEGEAN_WALL
      : facadeStyle === "urban"
        ? URBAN_WALL
        : facadeStyle === "anatolia"
          ? ANATOLIA_WALL
          : PALETTE.plaster;
  const wallUpper =
    facadeStyle === "aegean"
      ? AEGEAN_WALL_UPPER
      : facadeStyle === "urban"
        ? URBAN_WALL_UPPER
        : facadeStyle === "anatolia"
          ? ANATOLIA_WALL_UPPER
          : PALETTE.plasterLight;
  const dadoCol =
    facadeStyle === "aegean"
      ? AEGEAN_STONE
      : facadeStyle === "urban"
        ? URBAN_DARK
        : facadeStyle === "anatolia"
          ? ANATOLIA_BRICK
          : PALETTE.concreteDark;
  const winFrameCol =
    winStyle === "aegean"
      ? AEGEAN_WOOD
      : winStyle === "urban"
        ? URBAN_DARK
        : winStyle === "anatolia"
          ? ANATOLIA_TIMBER
          : MOTEL_TRIM;

  for (let f = 0; f < floors; f++) {
    const fy = baseY + f * (floorH + 0.22);
    const bodyCol = f === 0 ? wallGround : wallUpper;
    b.soft(0, fy + floorH / 2, zMid, w, floorH, d, bodyCol);
    if (f === 0) {
      b.box(0, fy + 0.36, zMid, w + 0.08, 0.72, d + 0.08, dadoCol);
      if (facadeStyle === "anatolia") {
        b.box(0, fy + 0.75, zMid, w + 0.16, 0.1, d + 0.16, ANATOLIA_STONE);
      } else if (facadeStyle === "aegean") {
        b.box(0, fy + 0.75, zMid, w + 0.14, 0.08, d + 0.14, AEGEAN_CANVAS);
      } else if (facadeStyle === "urban") {
        // Modern vertical aluminum corner channels & crisp shadow-gap reveal
        for (const sx of [-1, 1]) {
          b.box(sx * (w / 2 - 0.04), fy + floorH / 2, zFront + 0.03, 0.16, floorH, 0.18, URBAN_DARK);
          b.box(sx * (w / 2 - 0.16), fy + floorH / 2, zFront + 0.04, 0.05, floorH - 0.3, 0.08, URBAN_METAL);
        }
      }
    }

    // Floor slab + open balcony walkway on upper floors (f >= 1 -> lv >= 3)
    if (f > 0) {
      const slabCol =
        balconyStyle === "aegean"
          ? AEGEAN_CANVAS
          : balconyStyle === "urban"
            ? URBAN_DARK
            : balconyStyle === "anatolia"
              ? ANATOLIA_TIMBER
              : MOTEL_TRIM;
      const deckCol =
        balconyStyle === "aegean"
          ? AEGEAN_WOOD_LIGHT
          : balconyStyle === "urban"
            ? URBAN_WALL
            : balconyStyle === "anatolia"
              ? ANATOLIA_STONE
              : PALETTE.woodLight;
      const railCol =
        balconyStyle === "aegean"
          ? AEGEAN_CANVAS
          : balconyStyle === "urban"
            ? URBAN_DARK
            : balconyStyle === "anatolia"
              ? ANATOLIA_TIMBER
              : MOTEL_TRIM;
      const useGlass = balconyStyle === "urban" || (balconyStyle === "classic" && lv >= 4);

      b.soft(0, fy - 0.11, zMid + 0.45, w + 0.36, 0.22, d + 1.1, slabCol);
      if (balconyStyle === "urban") {
        // Crisp brushed-aluminum balcony fascia line
        b.box(0, fy - 0.11, zFront + 1.01, w + 0.38, 0.07, 0.05, URBAN_METAL);
      } else if (balconyStyle === "aegean") {
        b.box(0, fy - 0.11, zFront + 1.01, w + 0.38, 0.07, 0.05, AEGEAN_TURQ);
      } else if (balconyStyle === "anatolia") {
        b.box(0, fy - 0.18, zFront + 1.0, w + 0.42, 0.08, 0.1, ANATOLIA_TILE);
      }
      b.box(0, fy + 0.015, zFront + 0.44, w + 0.12, 0.04, 0.94, deckCol);
      b.railing(-w / 2 - 0.05, zFront + 0.92, w / 2 + 0.05, zFront + 0.92, fy, {
        h: 0.88,
        glass: useGlass,
        color: railCol,
      });
      b.railing(-w / 2 - 0.05, zFront + 0.92, -w / 2 - 0.05, zFront, fy, {
        h: 0.88,
        glass: useGlass,
        color: railCol,
      });
      b.railing(w / 2 + 0.05, zFront + 0.92, w / 2 + 0.05, zFront, fy, {
        h: 0.88,
        glass: useGlass,
        color: railCol,
      });
      if (balconyStyle === "aegean") {
        // Warm cedar top handrail cap
        b.box(0, fy + 0.9, zFront + 0.92, w + 0.16, 0.07, 0.09, AEGEAN_WOOD);
      } else if (balconyStyle === "urban") {
        b.box(0, fy + 0.9, zFront + 0.92, w + 0.16, 0.05, 0.07, URBAN_METAL);
      }

      // Vertical support posts for balcony corridor
      for (const px of [-w / 2 + 0.2, 0, w / 2 - 0.2]) {
        if (balconyStyle === "anatolia" && f === 1) {
          b.box(px, baseY + 0.45, zFront + 0.86, 0.34, 0.9, 0.34, ANATOLIA_BRICK);
          b.column(px, baseY + 0.9, zFront + 0.86, fy - baseY - 0.9, 0.12, {
            color: ANATOLIA_TIMBER,
            square: true,
          });
        } else if (balconyStyle === "aegean" && f === 1) {
          b.box(px, baseY + 0.36, zFront + 0.86, 0.28, 0.72, 0.28, AEGEAN_STONE);
          b.column(px, baseY + 0.72, zFront + 0.86, fy - baseY - 0.72, 0.1, {
            color: AEGEAN_WOOD,
          });
        } else {
          b.column(px, baseY, zFront + 0.86, fy - baseY, 0.1, {
            color: railCol,
            square: balconyStyle === "urban",
          });
        }
      }
    }

    if (f === 0) {
      // Reception lobby on left (-X) — always warmly lit at night
      const recX = -w / 2 + 1.95;
      b.door(recX, fy, zFront, { w: 1.75, h: 2.28, frameColor: winFrameCol });
      const canW = lv >= 4 ? 3.2 : 2.6;
      const canD = lv >= 4 ? 1.55 : 1.15;
      if (canopyStyle === "aegean") {
        b.canopy(recX, fy + 2.54, zFront, canW, canD, {
          thickness: 0.18,
          color: AEGEAN_CANVAS,
          woodSoffit: true,
          brandStripe: false,
          underLight: true,
        });
        b.box(recX, fy + 2.52, zFront + canD, canW + 0.04, 0.1, 0.07, AEGEAN_TURQ);
        if (lv >= 4) {
          for (const s of [-1, 1]) {
            b.box(recX + s * 1.42, fy + 0.38, zFront + 1.38, 0.28, 0.76, 0.28, AEGEAN_STONE);
            b.column(recX + s * 1.42, fy + 0.76, zFront + 1.38, 1.7, 0.1, { color: AEGEAN_WOOD });
          }
        }
      } else if (canopyStyle === "urban") {
        b.canopy(recX, fy + 2.56, zFront, canW + 0.24, canD + 0.1, {
          thickness: 0.13,
          color: URBAN_DARK,
          woodSoffit: false,
          brandStripe: true,
          underLight: true,
        });
        b.box(recX, fy + 2.61, zFront + canD + 0.11, canW + 0.28, 0.05, 0.05, URBAN_METAL);
        if (lv >= 4) {
          for (const s of [-1, 1]) {
            b.column(recX + s * 1.46, fy, zFront + 1.42, 2.5, 0.09, {
              color: URBAN_DARK,
              square: true,
            });
          }
        }
      } else if (canopyStyle === "anatolia") {
        b.canopy(recX, fy + 2.56, zFront, canW + 0.28, canD + 0.12, {
          thickness: 0.2,
          color: ANATOLIA_TIMBER,
          woodSoffit: true,
          brandStripe: false,
          underLight: true,
        });
        b.box(recX, fy + 2.72, zFront + canD * 0.5, canW + 0.38, 0.11, canD + 0.18, ANATOLIA_TILE, 0.1);
        if (lv >= 4) {
          for (const s of [-1, 1]) {
            b.box(recX + s * 1.46, fy + 0.44, zFront + 1.4, 0.34, 0.88, 0.34, ANATOLIA_BRICK);
            b.box(recX + s * 1.46, fy + 1.7, zFront + 1.4, 0.16, 1.66, 0.16, ANATOLIA_TIMBER);
          }
        }
      } else {
        b.canopy(recX, fy + 2.52, zFront, canW, canD, {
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
        roomBay(b, Math.min(w / 2 - 1.15, rx), fy, zFront, r, 0, winStyle);
      }
    } else {
      // Upper-floor guestroom bays across full width
      const span = w - 2.6;
      for (let r = 0; r < roomsUpper; r++) {
        const rx = -span / 2 + (r * span) / Math.max(1, roomsUpper - 1);
        roomBay(b, rx, fy, zFront, r, f, winStyle);
      }
      if (lv >= 4 && b.quality !== "low") {
        const upPot =
          facadeStyle === "aegean"
            ? AEGEAN_CANVAS
            : facadeStyle === "urban"
              ? URBAN_DARK
              : facadeStyle === "anatolia"
                ? ANATOLIA_BRICK
                : PALETTE.terracotta;
        b.planter(-w / 2 + 0.45, fy + 0.04, zFront + 0.56, { size: 0.42, potColor: upPot });
        b.planter(w / 2 - 0.45, fy + 0.04, zFront + 0.56, { size: 0.42, potColor: upPot });
      }
    }

    // Side windows on visible -X facade (selectively lit!)
    b.windowSide(-w / 2, fy + 1.4, zMid + 0.2, 1.85, 1.24, -1, {
      mullions: 1,
      lit: f === 0 || (f === 2 && lv === 5),
      frameColor: winFrameCol,
    });
  }

  // Side vertical accent cladding on multi-story motels (stairwell cue)
  const topFloorTop = baseY + floors * floorH + (floors - 1) * 0.22;
  if (floors >= 2) {
    const sx = w / 2 - 0.25;
    const stairH = topFloorTop - baseY;
    if (facadeStyle === "aegean") {
      b.soft(sx, baseY + stairH / 2, zMid - 0.2, 0.65, stairH, 1.8, AEGEAN_WOOD);
      b.box(sx + 0.34, baseY + stairH / 2, zMid - 0.2, 0.06, stairH - 0.4, 0.12, AEGEAN_CANVAS);
    } else if (facadeStyle === "urban") {
      b.box(sx, baseY + stairH / 2, zMid - 0.2, 0.68, stairH, 1.85, URBAN_DARK);
      for (let i = 0; i < floors; i++) {
        b.box(sx + 0.36, baseY + 1.4 + i * (floorH + 0.22), zMid - 0.2, 0.08, 0.14, 1.6, URBAN_METAL);
      }
    } else if (facadeStyle === "anatolia") {
      b.box(sx, baseY + stairH / 2, zMid - 0.2, 0.72, stairH, 1.85, ANATOLIA_TIMBER);
      b.box(sx, baseY + 0.52, zMid - 0.2, 0.78, 1.04, 1.92, ANATOLIA_BRICK);
    } else {
      b.soft(sx, baseY + stairH / 2, zMid - 0.2, 0.65, stairH, 1.8, PALETTE.wood);
    }
  }

  // 3. Family-distinct roof parapet / eaves & rooftop HVAC units
  const roofZ = zMid + (floors > 1 ? 0.25 : 0);
  const roofD = d + (floors > 1 ? 0.95 : 0.45);
  let roofY;
  if (facadeStyle === "aegean") {
    roofY = b.roofTrim(0, topFloorTop, roofZ, w + 0.42, roofD, {
      h: 0.32,
      color: AEGEAN_CANVAS,
    });
    b.box(0, topFloorTop + 0.06, zFront + (floors > 1 ? 0.74 : 0.24), w + 0.46, 0.1, 0.06, AEGEAN_TURQ);
    b.box(0, roofY + 0.05, roofZ, w + 0.5, 0.09, roofD + 0.08, AEGEAN_STONE);
  } else if (facadeStyle === "urban") {
    roofY = b.roofTrim(0, topFloorTop, roofZ, w + 0.74, roofD + 0.26, {
      h: 0.22,
      color: URBAN_DARK,
    });
    b.box(0, topFloorTop + 0.2, zFront + (floors > 1 ? 0.87 : 0.37), w + 0.76, 0.06, 0.06, URBAN_METAL);
  } else if (facadeStyle === "anatolia") {
    roofY = b.roofTrim(0, topFloorTop, roofZ, w + 0.84, roofD + 0.36, {
      h: 0.26,
      color: ANATOLIA_TIMBER,
    });
    b.box(0, roofY + 0.13, roofZ, w + 0.46, 0.24, roofD + 0.08, ANATOLIA_TILE);
    roofY += 0.24;
  } else {
    roofY = b.roofTrim(0, topFloorTop, roofZ, w + 0.48, roofD, {
      h: 0.3,
      color: MOTEL_TRIM,
    });
  }
  b.brand(0, topFloorTop + 0.15, zFront + (floors > 1 ? 0.74 : 0.24), w + 0.5, 0.12, 0.05);
  b.hvacUnit(-3.2, roofY, zMid - 0.95, { w: 1.2, h: 0.58, d: 0.88 });
  b.hvacUnit(2.6, roofY, zMid - 0.95, { w: 1.2, h: 0.58, d: 0.88 });

  // 4. Clean roadside motel signboard
  const signZ = zFront + (floors > 1 ? 0.62 : 0.14);
  if(lv >= 4) {
    for(const side of [-1,1]){
      const x=side*(w/2-0.32);
      b.box(x,roofY*0.5+0.04,zFront+0.18,0.29,roofY-0.08,0.34,PALETTE.woodDark);
      for(let f=0;f<floors;f++) b.box(x,f*floorH+1.6,zFront+0.37,0.11,1.85,0.06,PALETTE.warmBrass);
    }
  }
  const signY = roofY + 0.32;
  const signCol =
    facadeStyle === "aegean"
      ? AEGEAN_CANVAS
      : facadeStyle === "urban"
        ? URBAN_DARK
        : facadeStyle === "anatolia"
          ? ANATOLIA_TIMBER
          : MOTEL_TRIM;
  b.soft(0, signY, signZ, 5.4, 0.72, 0.3, signCol);
  if (facadeStyle === "urban") {
    b.box(0, signY + 0.38, signZ + 0.02, 5.5, 0.05, 0.32, URBAN_METAL);
  } else if (facadeStyle === "anatolia") {
    b.box(0, signY + 0.41, signZ + 0.02, 5.7, 0.12, 0.36, ANATOLIA_TILE);
  } else if (facadeStyle === "aegean") {
    b.box(0, signY + 0.39, signZ + 0.02, 5.56, 0.09, 0.34, AEGEAN_WOOD);
  }
  b.signBoard({
    text: lv >= 5 ? "OTOYOL OTEL" : lv >= 3 ? "MİNİ OTEL" : "MOTEL",
    variant: facadeStyle === "aegean" ? "light" : "dark",
    x: 0,
    y: signY,
    z: signZ + 0.16,
    w: 5.1,
    h: 0.6,
    fontSize: 52,
  });

  // Ground landscaping & subtle bollard walkway lights
  const potCol =
    facadeStyle === "aegean"
      ? AEGEAN_CANVAS
      : facadeStyle === "urban"
        ? URBAN_DARK
        : facadeStyle === "anatolia"
          ? ANATOLIA_BRICK
          : PALETTE.terracotta;
  b.planter(-w / 2 - 0.1, baseY, zFront + 0.85, { size: 0.66, tall: true, potColor: potCol });
  b.planter(w / 2 + 0.1, baseY, zFront + 0.85, { size: 0.66, tall: true, potColor: potCol });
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
    architecture: options.architecture,
    pool: options.pool ?? getSharedPool(),
  });
}
