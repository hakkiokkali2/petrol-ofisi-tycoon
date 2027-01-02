// ============================================================================
// Paket 9H.9 — 10 Rare 3D Vehicle Discoveries (2% single-roll, POT6-safe)
// - Pure deterministic check; never re-rolls on miss, never counts ambient cars.
// - Preserves classic 61-model catalog, streak rewards, and economy untouched.
// ============================================================================

export const RARE_LOOKS = Object.freeze([
  Object.freeze({
    id: "gold_sport",
    name: "Altın Spor",
    bases: Object.freeze(["supercar", "vip"]),
    paint: 0xe2b73b,
    description: "Özel altın metalik kaplamalı egzotik spor otomobil.",
  }),
  Object.freeze({
    id: "retro_classic",
    name: "Retro Klasik",
    bases: Object.freeze(["classic_club", "beetle"]),
    paint: 0x2f8f8c,
    description: "Krom detaylı koleksiyonluk dönem klasiği.",
  }),
  Object.freeze({
    id: "show_car",
    name: "Gösteri Aracı",
    bases: Object.freeze(["rally", "sedan"]),
    paint: 0xd946ef,
    description: "Fuar ve tanıtım konvoyundan özel tasarım gösteri aracı.",
  }),
  Object.freeze({
    id: "race_hauler",
    name: "Yarış Taşıyıcı",
    bases: Object.freeze(["tir", "truck"]),
    paint: 0xc82333,
    description: "Pist takımına ait kırmızı-beyaz ağır yarış taşıyıcısı.",
  }),
  Object.freeze({
    id: "wedding_car",
    name: "Düğün Arabası",
    bases: Object.freeze(["limousine", "sedan"]),
    paint: 0xfbf9f4,
    description: "Süslenmiş şeritli konvoy gelin arabası.",
  }),
  Object.freeze({
    id: "nostalgia_van",
    name: "Nostaljik Minibüs",
    bases: Object.freeze(["minibus", "van"]),
    paint: 0xe87a3d,
    description: "Çift tonlu sahil turu nostaljik minibüsü.",
  }),
  Object.freeze({
    id: "film_crew",
    name: "Film Ekibi",
    bases: Object.freeze(["van", "suv"]),
    paint: 0x24303f,
    description: "Dizi ve sinema prodüksiyon ekip aracı.",
  }),
  Object.freeze({
    id: "world_camper",
    name: "Dünya Gezgini Karavanı",
    bases: Object.freeze(["camper", "suv"]),
    paint: 0x3b7d63,
    description: "Kıtalararası rota etiketli donanımlı keşif karavanı.",
  }),
  Object.freeze({
    id: "collector_bike",
    name: "Koleksiyon Motoru",
    bases: Object.freeze(["motorcycle"]),
    paint: 0xb91c1c,
    description: "Özel üretim krom detaylı koleksiyon motosikleti.",
  }),
  Object.freeze({
    id: "proto_ev",
    name: "Prototip EV",
    bases: Object.freeze(["ev", "ev_sedan", "ev_suv"]),
    paint: 0x38bdf8,
    description: "Yol testindeki yeni nesil elektrikli prototip araç.",
  }),
]);

export const RARE_LOOK_IDS = Object.freeze(RARE_LOOKS.map((r) => r.id));

const RARE_BY_ID = Object.create(null);
const RARE_BY_BASE = Object.create(null);
for (let i = 0; i < RARE_LOOKS.length; i++) {
  const def = RARE_LOOKS[i];
  RARE_BY_ID[def.id] = def;
  for (let j = 0; j < def.bases.length; j++) {
    const b = def.bases[j];
    if (!RARE_BY_BASE[b]) RARE_BY_BASE[b] = [];
    RARE_BY_BASE[b].push(def);
  }
}

export function getRareLookDef(id) {
  if (typeof id !== "string" || !Object.hasOwn(RARE_BY_ID, id)) return null;
  return RARE_BY_ID[id];
}

// Single-roll 2% check (u in [0, 0.02)). Never re-rolls on miss.
export function rareLook(base, u) {
  if (typeof base !== "string" || !Object.hasOwn(RARE_BY_BASE, base)) return null;
  if (typeof u !== "number" || !Number.isFinite(u) || u < 0 || u >= 0.02) return null;
  const pool = RARE_BY_BASE[base];
  if (!pool || pool.length === 0) return null;
  const idx = Math.min(pool.length - 1, Math.floor((u / 0.02) * pool.length));
  return pool[idx].id;
}

export function normalizeRareLooks(raw) {
  if (!Array.isArray(raw)) return [];
  const out = [];
  const seen = new Set();
  for (let i = 0; i < raw.length; i++) {
    const id = raw[i];
    if (typeof id === "string" && Object.hasOwn(RARE_BY_ID, id) && !seen.has(id)) {
      seen.add(id);
      out.push(id);
    }
  }
  return out;
}

export function discoverRareLook(discovered, rareId) {
  const list = Array.isArray(discovered) ? discovered : [];
  if (typeof rareId !== "string" || !Object.hasOwn(RARE_BY_ID, rareId)) {
    return { added: false, list };
  }
  if (list.includes(rareId)) {
    return { added: false, list };
  }
  list.push(rareId);
  return { added: true, list };
}
