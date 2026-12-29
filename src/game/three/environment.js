import { transform, resolve } from "./layout";
import { marketMeta } from "./market.js";
import { officeMeta } from "./models/office.js";
import { getActiveFestivalTheme, getCurrentSeason } from "../../core/economy";
import { getBrandColorTheme } from "../../core/config";
import { places, level, sites } from "./operations";
import { SHOPS, PUMP_SITES } from "./sites";
const stone = 0xccc8b8,
  cream = 0xfff1d7,
  ink = 0x283943,
  glass = 0x38617a,
  wood = 0xb57349,
  leaf = 0x498559,
  gold = 0xf3b940,
  red = 0xc34336,
  water = 0x55adbd;
export { slots } from "./layout";
import { slots } from "./layout";
export const extras = {
  market_sandwich: [0, wood],
  market_accessories: [1, red],
  market_coldDrinks: [2, water],
  carwash_wax: [0, water],
  carwash_underbody: [1, glass],
  carwash_interior: [2, cream],
  tire_nitrogen: [0, red],
  tire_oilChange: [1, ink],
  tire_balancing: [2, gold],
  ev_ultraDc: [0, leaf],
  ev_canopyLounge: [1, cream],
  ev_smartGrid: [2, glass],
  cafe_espresso: [0, ink],
  cafe_bakery: [1, wood],
  cafe_patioHeater: [2, gold],
};
export const ornaments = {
  stone_fountain({ tube: t }) {
    t(0, 0.25, 0, 2, 0.45, 2, stone);
    t(0, 0.5, 0, 1.8, 0.09, 1.8, water);
    t(0, 0.94, 0, 0.27, 1, 0.27, stone);
    t(0, 1.39, 0, 1, 0.16, 1, cream);
  },
  flower_bed({ box: b, ball }) {
    b(0, 0.24, 0, 2, 0.42, 1, wood);
    for (let i = -2; i <= 2; i++)
      ball(
        i * 0.36,
        0.57,
        0.17 * (i % 2),
        0.52,
        0.55,
        0.61,
        [gold, red, cream][(i + 2) % 3],
      );
  },
  park_bench({ box: b }) {
    b(0, 0.56, 0, 2, 0.14, 0.68, wood);
    b(0, 0.92, -0.31, 2, 0.6, 0.1, wood);
    for (const j of [-1, 1]) b(0.76 * j, 0.31, 0, 0.12, 0.57, 0.5, ink);
  },
  olive_planter({ tube: t, ball }) {
    t(0, 0.41, 0, 1, 0.8, 1, wood);
    t(0, 1.12, 0, 0.15, 1, 0.15, wood);
    ball(0, 1.82, 0, 1.34, 1.55, 1.34, leaf);
  },
  flag_trio({ box: b }) {
    for (let j = -1; j <= 1; j++) {
      b(j * 0.83, 1.52, 0, 0.07, 3, 0.07, ink);
      b(j * 0.83 + 0.32, 2.66, 0, 0.65, 0.62, 0.06, j ? red : gold);
    }
  },
  clock_tower({ box: b, tube: t }) {
    b(0, 1.57, 0, 1, 3.14, 1, wood);
    t(0, 2.57, 0.53, 0.88, 0.08, 0.88, cream, 1.57);
    b(0.1, 2.65, 0.58, 0.09, 0.42, 0.06, ink, 0, 0, -0.7);
    b(0, 3.18, 0, 1.25, 0.16, 1.25, ink);
  },
  horse_statue({ box: b, ball }) {
    b(0, 0.28, 0, 1.95, 0.5, 1, stone);
    for (let j of [-1, 1]) b(0.48 * j, 0.94, 0, 0.17, 0.86, 0.35, wood);
    ball(0, 1.46, 0, 1.7, 0.72, 0.66, wood);
    b(0.65, 1.89, 0, 0.36, 1, 0.35, wood, 0, 0, -0.35);
    ball(1, 2.23, 0, 0.73, 0.43, 0.37, wood);
  },
  gazebo_pergola({ box: b }) {
    for (let j of [-1, 1])
      for (let a of [-1, 1]) b(j, 1.32, a, 0.13, 2.6, 0.13, wood);
    for (let i = -2; i <= 2; i++) b(i * 0.52, 2.68, 0, 0.34, 0.17, 2.5, wood);
  },
  lantern_post({ box: b, ball }) {
    b(0, 1.23, 0, 0.15, 2.45, 0.15, ink);
    ball(0, 2.55, 0, 0.5, 0.65, 0.5, 0xffdc8e);
    b(0, 2.86, 0, 0.53, 0.09, 0.53, ink);
  },
  topiary_arch({ ball }) {
    for (let j = 0; j < 9; j++)
      ball(
        Math.cos(j * 0.393),
        1 + Math.sin(j * 0.393) * 1.5,
        0,
        0.72,
        j % 8 ? 0.9 : 2,
        0.73,
        leaf,
      );
  },
  koi_pond({ tube: t, ball }) {
    t(0, 0.2, 0, 2, 0.28, 1.6, stone);
    t(0, 0.35, 0, 1.87, 0.05, 1.47, water);
    for (const j of [-1, 1])
      ball(0.39 * j, 0.38, 0.22 * j, 0.48, 0.1, 0.17, j === 1 ? cream : red);
  },
  cafe_cart({ box: b, tube: t }) {
    b(0, 0.67, 0, 1.73, 0.82, 0.9, wood);
    for (let i of [-1, 1]) {
      t(i * 0.66, 0.39, 0.48, 0.57, 0.1, 0.57, ink, 1.57);
      b(i * 0.76, 1.54, 0, 0.07, 1, 0.07, ink);
    }
    for (let j = -2; j <= 2; j++)
      b(j * 0.39, 2, 0, 0.39, 0.14, 1.2, j % 2 ? cream : red);
  },
};
export function mapKey(s) {
  return JSON.stringify([
    s.layout3d?.current,
    s.stationExpansion,
    s.officeLevel,
    s.staff.ledSign,
    s.staff.security,
    s.upgrades,
    s.investments,
    s.rearLandUnlocked,
    s.rearFacilities,
    s.eastWingUnlocked,
    s.hospitality,
    s.facilities,
    s.facilitySubUpgrades,
    s.decorations,
    s.brandColor,
    s.settings.flagStyle,
    getCurrentSeason(s).id,
    getActiveFestivalTheme(s),
  ]);
}
export function landscape(k, s, labels, selected, tint) {
  k.begin();
  const { box: b, tube: t, ball, soft: r, at } = k,
    brand = getBrandColorTheme(s.brandColor).primaryNum;
  const season = getCurrentSeason(s),
    fest = getActiveFestivalTheme(s),
    accent =
      fest === "republic_fest"
        ? red
        : fest === "spring_fest"
          ? 0xe99886
          : fest === "new_year"
            ? leaf
            : brand;
  const v = s.investments,
    u = s.upgrades;
  function stars(l, y, z) {
    for (let n = 0; n < l; n++)
      b((n - (l - 1) * 0.5) * 0.32, y, z, 0.21, 0.21, 0.075, gold, 0, 0, 0.785);
  }
  const moves = s.layout3d?.current.moves ?? {};
  function anchor(id,...args){
    k.tint(id===selected?tint:undefined);
    at(...transform(moves,id,...(args.length?args:[0,0])));
  }
  for (const id of sites) {
    const l = level(s, id),
      [x, z] = places[id];
    const modularHospitality = id === "motel" || id === "diner";
    labels[id].visible = l > 0 && !modularHospitality;
    if (!l) continue;
    anchor(id, x, z);
    if (modularHospitality) {
      // Motel and Diner have their own modular 3D models & signs attached via world.js.
      // Keep only roof-aligned level stars on the instanced fixed layer.
      const starY =
        id === "motel"
          ? (l >= 5 ? 9.9 : l >= 3 ? 6.9 : 4.1)
          : l >= 4
            ? 5.2
            : l >= 2
              ? 4.7
              : 4.4;
      const starZ = id === "motel" ? (l >= 3 ? 1.9 : 1.1) : 1.4;
      stars(l, starY, starZ);
      continue;
    }
    let y = 3.4;
    if (id === "helipad") {
      t(0, 0.12, 0, 9, 0.12, 9, ink);
      t(0, 0.19, 0, 7, 0.05, 7, cream);
      t(0, 0.23, 0, 6.6, 0.04, 6.6, ink);
      for (const a of [-1, 1]) b(a * 1.3, 0.27, 0, 0.5, 0.04, 4, cream);
      b(0, 0.27, 0, 3, 0.04, 0.5, cream);
      y = 1;
    } else if (id === "fuelSilo") {
      for (const j of [-1, 1]) {
        t(j * 1.9, 2, -1, 3.38, 3.9, 3.38, cream);
        t(j * 1.9, 2.95, -1, 3.44, 0.53, 3.44, brand);
        ball(j * 1.9, 3.96, -1, 3.4, 1.13, 3.4, stone);
      }
    } else if (id === "parkingLot") {
      b(0, 0.06, 0, 17, 0.07, 10, 0x848982);
      for (let n = -3; n <= 3; n++)
        b(n * 2.64, 0.106, 0, 0.086, 0.02, 5.7, cream);
      y = 3.85;
    } else if (id === "greenPark") {
      b(0, 0.11, 0, 8.9, 0.07, 8.8, 0x85ae69);
      for (const j of [-1, 1]) {
        t(j * 3, 1, -2, 0.4, 2, 0.4, wood);
        ball(j * 3, 2.8, -2, 3, 3, 3, season.foliageTint);
      }
      ornaments.park_bench(k);
      y = 2;
    } else if (id === "airWater") {
      r(-2, 1.3, 0, 1.35, 2.46, 1, water);
      b(-2, 1.63, 0.53, 1, 0.76, 0.07, ink);
      t(-2, 0.74, 0.62, 0.72, 0.15, 0.72, ink, 1.57);
      y = 2.83;
    } else {
      const floors = id === "motel" ? 1 + Math.ceil(l / 2) : 1;
      const garage = id === "detailGarage";
      for (let n = 0; n < floors; n++) {
        const h = 1.68 + n * 3;
        b(0, h, -1, 8, 3, 5, cream);
        for (let j = -1; j <= 1; j++) {
          b(j * 2.48, h, 1.53, 2.14, 1.88, 0.11, glass);
          b(j * 2.48, h, 1.61, 0.13, 1.89, 0.12, ink);
        }
        b(0, h + 1.51, -1, 8.3, 0.22, 5.4, ink);
      }
      if (garage) {
        b(0, 1.61, 1.69, 4, 3, 0.14, ink);
        for (let a of [-1, 1]) b(a * 1.13, 0.19, 3, 0.22, 0.21, 3.4, gold);
      }
      y = floors * 3 + 0.48;
    }

    const signZ =
      id === "helipad"
        ? -4.72
        : id === "parkingLot"
          ? -3.12
          : id === "greenPark"
            ? -1.66
            : 1.89;
    if (
      ["parkingLot", "greenPark", "airWater", "helipad", "fuelSilo"].includes(
        id,
      )
    ) {
      for (const side of [-1, 1])
        b(side * 2.69, y * 0.5, signZ, 0.14, y, 0.14, ink);
    }
    b(0, y, signZ, 5.8, 0.99, 0.27, accent);
    labels[id].position.y = y;
    const [sx, sz, rot] = transform(moves, id, x, z + signZ + 0.15);
    labels[id].position.x = sx;
    labels[id].position.z = sz;
    labels[id].rotation.y = rot;
    stars(l, y + 0.68, signZ + 0.05);
  }
  for (const [id, p] of Object.entries(SHOPS)) {
    const lv = s.facilities[id];
    if (!lv) continue;
    const cafe = id === "highwayCafe",
      shop = cafe || id === "market",
      mk = id === "market" ? marketMeta(lv) : null;
    anchor(id,p.x,p.z,cafe?-Math.PI/2:0);
    stars(lv, mk ? mk.starY : cafe ? 4.45 : 4.55, mk ? mk.starZ : cafe ? 1.25 : 2.95);
    const prefix = {
      market: "market",
      highwayCafe: "cafe",
      carWash: "carwash",
      tireService: "tire",
      evCharger: "ev",
    }[id];
    for (const [key, [n, c]] of Object.entries(extras)) {
      const count = s.facilitySubUpgrades[key];
      if (!count || !key.startsWith(prefix + "_")) continue;
      const x = shop ? 1.25 + n * 0.54 : 2.34,
        z = shop ? 3 : 1.25 - n * 1.22;
      const height = 0.81 + 0.24 * count;
      if (n === 2) t(x, height / 2, z, 0.41, height, 0.41, c);
      else b(x, height / 2, z, 0.47, height, 0.54, c);
      b(x, height, z, 0.49, 0.08, 0.57, cream);
    }
  }
  at();
  for (const [j, p] of PUMP_SITES.entries())
    if (j < u.pumps) {
      anchor("pump" + j);
      if (s.staff.security) {
        b(p.x, 2.57, p.z, 0.32, 0.34, 0.69, ink, 0.45);
        b(p.x, 2.4, p.z + 0.28, 0.23, 0.22, 0.11, cream);
      }
      for (const a of [-1, 1]) {
        b(
          p.x + a * 0.59,
          1.24,
          p.z,
          0.15,
          0.43,
          0.17,
          u.turboNozzle ? gold : ink,
        );
        if (v.dualSideFueling)
          b(p.x + a * 1.98, 0.071, p.z, 1.9, 0.022, 0.12, cream);
      }
      for (let n = 0; n < u.turboNozzle; n++)
        b(p.x - 0.46 + n * 0.1, 1.32, p.z + 0.416, 0.075, 0.095, 0.04, gold);
      if (v.smartAutomation) b(p.x, 2.32, p.z, 0.85, 0.26, 0.28, water);
    }
  anchor("board");
  if (v.prestigeCanopy) b(6, 6.59, -12, 3.6, 0.12, 0.5, gold);
  for (let i = 0; i < u.fuelQuality; i++)
    b(4.68 + 0.29 * i, 6.72, -11.86, 0.19, 0.19, 0.13, gold, 0, 0, 0.785);
  anchor("depot");
  for (let i = 0; i < u.tankCapacity; i++)
    for (const x of [8, 11])
      t(x, 0.38 + 0.27 * i, -18.9, 2.59, 0.07, 2.59, ink);
  for (let i = 0; i < u.autoTanker; i++)
    b(11 + i * 1.5, 0.07, -21, 1.09, 0.055, 0.43, gold);
  for (let j = 0; j < (v.megaReserve ? 3 : 0); j++)
    t(14 + j * 2.73, 1.76, -18.9, 2.49, 3.4, 2.49, cream);
  anchor("market");
  const mk = marketMeta(s.facilities.market);
  if (v.vipLounge) {
    r(30 + mk.vipX, mk.roofY + 0.82, -12 + mk.vipZ, 3.55, 1.58, 3.52, glass);
    b(30 + mk.vipX, mk.roofY + 1.66, -12 + mk.vipZ, 3.75, 0.19, 3.68, gold);
  }
  anchor("parkingLot");
  if (v.corporateFleet && u.parkingLot)
    for (let i = 0; i < 3; i++) b(24 + i * 2.6, 0.1, 12, 2, 0.05, 0.54, brand);
  anchor("board");
  if (s.staff.ledSign) {
    b(6, 3, -12, 3.4, 0.74, 0.44, ink);
    for (let i = 0; i < 9; i++)
      b(4.64 + i * 0.34, 3, -11.75, 0.22, 0.26, 0.09, gold);
  }
  anchor("office");
  const om = officeMeta(s.officeLevel);
  for (let i = 0; i < s.officeLevel; i++)
    b(-30 + (i - (s.officeLevel - 1) * 0.5) * 0.52, om.starY, 2 + om.starZ, 0.32, 0.22, 0.14, gold);
  const solarStep = Math.min(1.4, om.solarW / Math.max(1, Math.max(u.solarRoof, 5)));
  const solarStart = -30 - (solarStep * (Math.max(u.solarRoof, 1) - 1)) / 2;
  for (let i = 0; i < u.solarRoof; i++)
    b(solarStart + i * solarStep, om.solarY, 2.7, 1.12, 0.1, 1.55, glass, 0.14);
  if (v.solarFarm)
    for (let i = 0; i < 5; i++)
      b(-30 + (i - 2) * 1.25, om.solarY, 0.9, 1.08, 0.11, 1.55, glass, 0.14);
  anchor("market");
  for (const a of [-1, 1]) {
    const x = 30 + a * mk.flagX,
      z = -12 + mk.flagZ,
      poleY = mk.roofY + 1.3;
    t(x, poleY, z, 0.11, 2.6, 0.11, ink);
    b(x + 0.82, poleY + 0.82, z, 1.64, 0.91, 0.08, accent);
    const style = s.settings.flagStyle;
    if (style === "wave") {
      for (let n = 0; n < 6; n++)
        b(
          x + 0.22 + n * 0.24,
          poleY + 0.82 + 0.115 * Math.sin(n * 1.2),
          z + 0.06,
          0.26,
          0.19,
          0.05,
          cream,
        );
    } else if (style === "star") {
      for (let n = 0; n < 5; n++)
        b(x + 0.8, poleY + 0.82, z + 0.06, 0.12, 0.62, 0.054, cream, 0, 0, n * 0.628);
    } else
      b(
        x + 0.77,
        poleY + 0.82,
        z + 0.06,
        0.36,
        0.36,
        0.05,
        cream,
        0,
        0,
        style === "diamond" ? 0.785 : 0,
      );
  }
  if (fest !== "none") {
    const count = Math.max(10, Math.round(mk.festW / 0.58));
    for (let i = 0; i < count; i++)
      b(
        30 - mk.festW / 2 + (i + 0.5) * (mk.festW / count),
        mk.festY,
        -12 + mk.festZ,
        0.31,
        0.31,
        0.06,
        i % 2 ? accent : cream,
        0,
        0,
        0.785,
      );
  }
  for (const [id, name] of Object.entries(s.decorations)) {
    if (slots[id] && ornaments[name]) {
      anchor(id,...slots[id]);
      ornaments[name](k);
    }
  }
  k.end();
}
