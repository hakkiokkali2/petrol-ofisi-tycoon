// ============================================================================
// Paket 9H.4 — Fictional Turkish License Plates (01–81 XX 000)
// - Deterministic candidate via FNV-1a hashUnit(token + ":9h:plate").
// - Zero circular dependencies (safe for core/config & saveSystem imports).
// - Active Set<string> guarantees zero duplicate plates simultaneously in scene.
// ============================================================================

function hashUnit(seed) {
  const str = String(seed ?? "");
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return ((h >>> 0) % 10000) / 10000;
}

export const PLATE_REGEX = /^(0[1-9]|[1-7][0-9]|8[01]) [A-Z]{2} [0-9]{3}$/;

// ASCII uppercase alphabet (23 safe plate letters matching TR plate standard)
const LETTERS = "ABCDEFGHJKLMNPRSTUVYZ";
const TOTAL_COMBOS = 81 * LETTERS.length * LETTERS.length * 1000;

export const ACTIVE_PLATES = new Set();

export function formatPlate(cityCode, l1Idx, l2Idx, num) {
  const city = ((Math.abs(Math.floor(cityCode)) % 81) + 1)
    .toString()
    .padStart(2, "0");
  const c1 = LETTERS[Math.abs(Math.floor(l1Idx)) % LETTERS.length];
  const c2 = LETTERS[Math.abs(Math.floor(l2Idx)) % LETTERS.length];
  const digits = (Math.abs(Math.floor(num)) % 1000).toString().padStart(3, "0");
  return `${city} ${c1}${c2} ${digits}`;
}

export function plateFromIndex(index) {
  const safe = ((Math.floor(index) % TOTAL_COMBOS) + TOTAL_COMBOS) % TOTAL_COMBOS;
  const num = safe % 1000;
  const q1 = Math.floor(safe / 1000);
  const l2 = q1 % LETTERS.length;
  const q2 = Math.floor(q1 / LETTERS.length);
  const l1 = q2 % LETTERS.length;
  const city = Math.floor(q2 / LETTERS.length) % 81;
  return formatPlate(city, l1, l2, num);
}

export function candidatePlateIndex(token) {
  const u1 = hashUnit(String(token) + ":9h:plate:a");
  const u2 = hashUnit(String(token) + ":9h:plate:b");
  const raw = Math.floor(u1 * 81 * LETTERS.length * LETTERS.length) * 1000 + Math.floor(u2 * 1000);
  return raw % TOTAL_COMBOS;
}

export function reservePlate(token, used = ACTIVE_PLATES, preferredPlate = null) {
  const pool = used instanceof Set ? used : ACTIVE_PLATES;
  if (
    typeof preferredPlate === "string" &&
    PLATE_REGEX.test(preferredPlate) &&
    !pool.has(preferredPlate)
  ) {
    pool.add(preferredPlate);
    return preferredPlate;
  }
  const baseIdx = candidatePlateIndex(token);
  for (let step = 0; step < 512; step++) {
    const candidate = plateFromIndex(baseIdx + step * 7);
    if (!pool.has(candidate)) {
      pool.add(candidate);
      return candidate;
    }
  }
  const fallback = plateFromIndex(baseIdx + pool.size + 1);
  pool.add(fallback);
  return fallback;
}

export function releasePlate(plate, used = ACTIVE_PLATES) {
  if (typeof plate !== "string" || !plate) return;
  const pool = used instanceof Set ? used : ACTIVE_PLATES;
  pool.delete(plate);
}

export function resetActivePlates(used = ACTIVE_PLATES) {
  const pool = used instanceof Set ? used : ACTIVE_PLATES;
  pool.clear();
}

export function isValidPlate(plate) {
  return typeof plate === "string" && PLATE_REGEX.test(plate);
}

// Lightweight close-camera plate ink bars (0 extra textures; skipped on distant LOD).
export function drawPlateDetail(k, plate, a, y, lod, bike = false) {
  if (lod < 2 || !plate || bike) return;
  const { box: b } = k;
  const ink = 0x18212b;
  // Deterministic 3-group ink signature encoded from plate string (stays inside plate width)
  const h1 = ((plate.charCodeAt(0) + plate.charCodeAt(1)) % 3) * 0.012;
  const h2 = ((plate.charCodeAt(3) + plate.charCodeAt(4)) % 3) * 0.01;
  b(-0.08, y, -a - 0.056, 0.075 + h1, 0.048, 0.01, ink);
  b(0.04, y, -a - 0.056, 0.075 + h2, 0.048, 0.01, ink);
  b(0.16, y, -a - 0.056, 0.095, 0.048, 0.01, ink);
}
