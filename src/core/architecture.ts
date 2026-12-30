export const styles = {
  classic: "Klasik",
  aegean: "Ege",
  urban: "Kent",
  anatolia: "Anadolu",
} as const;

export type Style = keyof typeof styles;
export const styleIds = ["classic", "aegean", "urban", "anatolia"] as const;

export interface StyleMeta {
  id: Style;
  label: string;
  subtitle: string;
  swatch: readonly [string, string, string];
}

export const STYLE_META: Readonly<Record<Style, StyleMeta>> = {
  classic: {
    id: "classic",
    label: "Klasik",
    subtitle: "Kurumsal standart görünüm",
    swatch: ["#efe7d8", "#41505c", "#c83c35"],
  },
  aegean: {
    id: "aegean",
    label: "Ege",
    subtitle: "Krem taş, ahşap lamel, turkuaz",
    swatch: ["#ffedcb", "#267c78", "#b67a47"],
  },
  urban: {
    id: "urban",
    label: "Kent",
    subtitle: "Grafit, alüminyum, düz saçak",
    swatch: ["#dfe4e8", "#2d3740", "#95a3af"],
  },
  anatolia: {
    id: "anatolia",
    label: "Anadolu",
    subtitle: "Doğal taş, tuğla, kademeli saçak",
    swatch: ["#e6d3b5", "#8f4d36", "#5b3b27"],
  },
};

export const prototypeIds = ["pump0", "market", "board"] as const;
export type PrototypeId = (typeof prototypeIds)[number];

export const normalPumpIds = [
  "pump0",
  "pump1",
  "pump2",
  "pump3",
  "pump4",
  "pump5",
] as const;
export type NormalPumpId = (typeof normalPumpIds)[number];

export const architectureTargetIds = [
  "pump0",
  "pump1",
  "pump2",
  "pump3",
  "pump4",
  "pump5",
  "freight",
  "market",
  "office",
  "board",
  "highwayCafe",
  "diner",
  "motel",
  "carWash",
  "tireService",
  "evCharger",
  "depot",
  "fuelSilo",
  "driverRest",
  "detailGarage",
  "greenPark",
  "helipad",
  "parkingLot",
  "airWater",
] as const;
export type ArchitectureTargetId = (typeof architectureTargetIds)[number];

export type StructureCategory =
  | "pump"
  | "freight"
  | "market"
  | "office"
  | "board"
  | "highwayCafe"
  | "diner"
  | "motel"
  | "carWash"
  | "tireService"
  | "evCharger"
  | "depot"
  | "fuelSilo"
  | "driverRest"
  | "detailGarage"
  | "greenPark"
  | "helipad"
  | "parkingLot"
  | "airWater";

export type StructureGroupId =
  | "main"
  | "pumps"
  | "hospitality"
  | "vehicle"
  | "logistics"
  | "utility";

export const STRUCTURE_GROUP_LABELS: Readonly<Record<StructureGroupId, string>> = {
  main: "Ana yapılar",
  pumps: "Yakıt pompaları",
  hospitality: "Yeme ve konaklama",
  vehicle: "Araç hizmetleri",
  logistics: "Depolama ve lojistik",
  utility: "Yardımcı tesisler",
};

export const STRUCTURE_GROUP_ORDER: readonly StructureGroupId[] = [
  "main",
  "pumps",
  "hospitality",
  "vehicle",
  "logistics",
  "utility",
];

export interface PartDef {
  key: string;
  label: string;
  minLevel?: number;
  maxLevel?: number;
}

export const CATEGORY_PARTS: Readonly<Record<StructureCategory, readonly PartDef[]>> = {
  pump: [
    { key: "cap", label: "Üst kenar profili" },
    { key: "cladding", label: "Gövde kaplaması" },
  ],
  freight: [
    { key: "cap", label: "Üst kenar profili" },
    { key: "cladding", label: "Gövde kaplaması" },
  ],
  market: [
    { key: "facade", label: "Cephe kaplaması" },
    { key: "entrance", label: "Giriş çerçevesi" },
    { key: "awning", label: "Tente ve saçak" },
    { key: "windows", label: "Pencere doğraması" },
    { key: "plinth", label: "Alt kaide" },
  ],
  office: [
    { key: "windows", label: "Pencere çerçevesi" },
    { key: "entrance", label: "Giriş çevresi" },
    { key: "facade", label: "Cephe vurguları" },
    { key: "cladding", label: "Dış kaplama", minLevel: 2 },
    { key: "cornice", label: "Üst kenar detayı" },
  ],
  board: [
    { key: "body", label: "Gövde kaplaması" },
    { key: "legs", label: "Taşıyıcı ayaklar" },
    { key: "plinth", label: "Alt kaide" },
    { key: "crown", label: "Üst taç" },
    { key: "logoFrame", label: "Logo çerçevesi" },
  ],
  highwayCafe: [
    { key: "facade", label: "Cephe ve veranda" },
    { key: "awning", label: "Tente ve pergola" },
    { key: "signFrame", label: "Tabela çerçevesi" },
  ],
  diner: [
    { key: "facade", label: "Cephe ve çatı" },
    { key: "entrance", label: "Geniş giriş" },
    { key: "awning", label: "Tente ve saçak" },
    { key: "signFrame", label: "Tabela çerçevesi" },
  ],
  motel: [
    { key: "facade", label: "Cephe ve çatı" },
    { key: "canopy", label: "Giriş saçağı" },
    { key: "windows", label: "Pencere doğraması" },
    { key: "balcony", label: "Balkon korkuluğu", minLevel: 3 },
  ],
  carWash: [
    { key: "portal", label: "Portal ve saçak" },
    { key: "cladding", label: "Yan kaplama" },
  ],
  tireService: [
    { key: "portal", label: "Servis açıklığı" },
    { key: "fascia", label: "Alınlık ve çatı" },
  ],
  evCharger: [
    { key: "frame", label: "Şarj ünitesi çerçevesi" },
    { key: "cap", label: "Üst profil ve sundurma" },
  ],
  depot: [
    { key: "doorFrame", label: "Kapı çevresi" },
    { key: "loadingBand", label: "Yükleme bandı" },
  ],
  fuelSilo: [{ key: "band", label: "Gövde bandı ve kaide" }],
  driverRest: [
    { key: "facade", label: "Cephe ve doğrama" },
    { key: "canopy", label: "Saçak ve giriş" },
  ],
  detailGarage: [
    { key: "doorFrame", label: "Kapı çerçevesi" },
    { key: "fascia", label: "Alınlık ve saçak" },
  ],
  greenPark: [{ key: "fixtures", label: "Park donatıları" }],
  helipad: [{ key: "perimeter", label: "Çevre donatısı" }],
  parkingLot: [{ key: "signage", label: "Yön tabelası ve kenar" }],
  airWater: [{ key: "cabinet", label: "Kabin ve sundurma" }],
};

// Backward-compatible summary map of parts by structure id
export const parts = {
  pump0: ["cap", "cladding"],
  freight: ["cap", "cladding"],
  market: ["facade", "entrance", "awning", "windows", "plinth"],
  office: ["windows", "entrance", "facade", "cladding", "cornice"],
  board: ["body", "legs", "plinth", "crown", "logoFrame"],
  highwayCafe: ["facade", "awning", "signFrame"],
  diner: ["facade", "entrance", "awning", "signFrame"],
  motel: ["facade", "canopy", "windows", "balcony"],
  carWash: ["portal", "cladding"],
  tireService: ["portal", "fascia"],
  evCharger: ["frame", "cap"],
  depot: ["doorFrame", "loadingBand"],
  fuelSilo: ["band"],
  driverRest: ["facade", "canopy"],
  detailGarage: ["doorFrame", "fascia"],
  greenPark: ["fixtures"],
  helipad: ["perimeter"],
  parkingLot: ["signage"],
  airWater: ["cabinet"],
} as const;

export type Emblem = "drop" | "road" | "mountain";
export type PartOverrides = Partial<
  Record<ArchitectureTargetId, Record<string, Style>>
>;

export type Design = {
  emblem?: Emblem;
  style: Style;
  overrides: Partial<Record<ArchitectureTargetId, Style>>;
  partOverrides?: PartOverrides;
};

export type Architecture = Design & {
  version: 1;
  presets: (Design & { name: string })[];
};

export interface ResolvedBuildingArchitecture {
  style: Style;
  parts: Record<string, Style>;
  signature: string;
}

const TARGET_SET: ReadonlySet<string> = new Set(architectureTargetIds);
const TARGET_INDEX: ReadonlyMap<string, number> = new Map(
  architectureTargetIds.map((id, i) => [id, i]),
);

export function isValidStyle(value: unknown): value is Style {
  return (
    value === "classic" ||
    value === "aegean" ||
    value === "urban" ||
    value === "anatolia"
  );
}

export function isArchitectureTarget(id: string): id is ArchitectureTargetId {
  return TARGET_SET.has(id);
}

export function structureCategory(id: string): StructureCategory | null {
  if (id === "freight") return "freight";
  if (
    id === "market" ||
    id === "office" ||
    id === "board" ||
    id === "highwayCafe" ||
    id === "diner" ||
    id === "motel" ||
    id === "carWash" ||
    id === "tireService" ||
    id === "evCharger" ||
    id === "depot" ||
    id === "fuelSilo" ||
    id === "driverRest" ||
    id === "detailGarage" ||
    id === "greenPark" ||
    id === "helipad" ||
    id === "parkingLot" ||
    id === "airWater"
  ) {
    return id;
  }
  if (
    id === "pump0" ||
    id === "pump1" ||
    id === "pump2" ||
    id === "pump3" ||
    id === "pump4" ||
    id === "pump5"
  ) {
    return "pump";
  }
  return null;
}

export function structureGroupOf(id: string): StructureGroupId {
  if (id === "market" || id === "office" || id === "board") return "main";
  if (id === "allPumps" || id === "freight" || id.startsWith("pump")) return "pumps";
  if (id === "highwayCafe" || id === "diner" || id === "motel") return "hospitality";
  if (id === "carWash" || id === "tireService" || id === "evCharger") return "vehicle";
  if (id === "depot" || id === "fuelSilo") return "logistics";
  return "utility";
}

export function compatiblePartsFor(
  id: ArchitectureTargetId,
  level = 1,
): readonly PartDef[] {
  const cat = structureCategory(id);
  if (!cat) return [];
  const lv = Math.max(1, Math.floor(Number(level) || 1));
  return CATEGORY_PARTS[cat].filter(
    (p) =>
      (p.minLevel === undefined || lv >= p.minLevel) &&
      (p.maxLevel === undefined || lv <= p.maxLevel),
  );
}

export function isPartKnown(id: ArchitectureTargetId, partKey: string): boolean {
  const cat = structureCategory(id);
  if (!cat) return false;
  return CATEGORY_PARTS[cat].some((p) => p.key === partKey);
}

export function isPartCompatible(
  id: ArchitectureTargetId,
  partKey: string,
  level = 1,
): boolean {
  return compatiblePartsFor(id, level).some((p) => p.key === partKey);
}

function normalizeDesign(raw: unknown): Design {
  const data =
    raw && typeof raw === "object" ? (raw as Partial<Design>) : null;
  const overrides: Design["overrides"] = {};
  if (data?.overrides && typeof data.overrides === "object") {
    for (const id of architectureTargetIds) {
      const value = (data.overrides as Record<string, unknown>)[id];
      if (isValidStyle(value)) overrides[id] = value;
    }
  }
  const partOverrides: PartOverrides = {};
  if (data?.partOverrides && typeof data.partOverrides === "object") {
    for (const id of architectureTargetIds) {
      const rawParts = (data.partOverrides as Record<string, unknown>)[id];
      if (!rawParts || typeof rawParts !== "object") continue;
      const clean: Record<string, Style> = {};
      const cat = structureCategory(id);
      if (!cat) continue;
      for (const def of CATEGORY_PARTS[cat]) {
        const val = (rawParts as Record<string, unknown>)[def.key];
        if (isValidStyle(val)) clean[def.key] = val;
      }
      if (Object.keys(clean).length > 0) partOverrides[id] = clean;
    }
  }
  const emblem = data?.emblem;
  return {
    ...(emblem === "drop" || emblem === "road" || emblem === "mountain"
      ? { emblem }
      : {}),
    style: isValidStyle(data?.style) ? data.style : "classic",
    overrides,
    ...(Object.keys(partOverrides).length > 0 ? { partOverrides } : {}),
  };
}

export function normalizeArchitecture(raw: unknown): Architecture {
  const data =
    raw && typeof raw === "object" ? (raw as Partial<Architecture>) : null;
  if (data?.version !== 1) {
    return { version: 1, ...normalizeDesign(null), presets: [] };
  }
  const presets: Architecture["presets"] = [];
  if (Array.isArray(data.presets)) {
    for (const item of data.presets.slice(0, 3)) {
      const name =
        typeof item?.name === "string" ? item.name.trim().slice(0, 36) : "";
      if (name) presets.push({ name, ...normalizeDesign(item) });
    }
  }
  return { version: 1, ...normalizeDesign(data), presets };
}

export function styleFor(
  data: Design | undefined,
  id: ArchitectureTargetId,
): Style {
  const ov = data?.overrides?.[id];
  if (isValidStyle(ov)) return ov;
  return isValidStyle(data?.style) ? data.style : "classic";
}

export function partStyleFor(
  data: Design | undefined,
  id: ArchitectureTargetId,
  partKey: string,
  level = 1,
): Style {
  const base = styleFor(data, id);
  if (!isPartCompatible(id, partKey, level)) return base;
  const pv = data?.partOverrides?.[id]?.[partKey];
  return isValidStyle(pv) ? pv : base;
}

export function resolveBuildingArchitecture(
  data: Design | undefined,
  id: ArchitectureTargetId,
  level = 1,
): ResolvedBuildingArchitecture {
  const base = styleFor(data, id);
  const cat = structureCategory(id);
  const resolvedParts: Record<string, Style> = {};
  const diffs: string[] = [];
  if (cat) {
    for (const def of CATEGORY_PARTS[cat]) {
      const ps = partStyleFor(data, id, def.key, level);
      resolvedParts[def.key] = ps;
      if (ps !== base) diffs.push(`${def.key}=${ps}`);
    }
  }
  const signature = diffs.length ? `${base}|${diffs.join(",")}` : base;
  return { style: base, parts: resolvedParts, signature };
}

export type StructureSelectionMode =
  | "station"
  | "custom-style"
  | "custom-parts"
  | "custom-both"
  | "mixed";

export interface StructureSelectionSummary {
  mode: StructureSelectionMode;
  baseStyle: Style | null;
  sharedOverrideStyle: Style | null;
  allFollowStationStyle: boolean;
  hasStyleOverride: boolean;
  customPartCount: number;
  hasAnyCustomization: boolean;
}

export function describeStructureSelection(
  data: Design | undefined,
  ids: ArchitectureTargetId | readonly ArchitectureTargetId[],
  levelForId?: (id: ArchitectureTargetId) => number,
): StructureSelectionSummary {
  const list: readonly ArchitectureTargetId[] =
    typeof ids === "string" ? [ids] : ids;
  const globalStyle: Style = isValidStyle(data?.style) ? data.style : "classic";
  if (!list.length) {
    return {
      mode: "station",
      baseStyle: globalStyle,
      sharedOverrideStyle: null,
      allFollowStationStyle: true,
      hasStyleOverride: false,
      customPartCount: 0,
      hasAnyCustomization: false,
    };
  }

  const perTarget = list.map((id) => {
    const ov = data?.overrides?.[id];
    const overrideStyle = isValidStyle(ov) ? ov : null;
    const lv = levelForId ? levelForId(id) : 1;
    const compat = compatiblePartsFor(id, lv);
    const rawParts = data?.partOverrides?.[id];
    const activeParts: Record<string, Style> = {};
    let partCount = 0;
    if (rawParts) {
      for (const def of compat) {
        const val = rawParts[def.key];
        if (isValidStyle(val)) {
          activeParts[def.key] = val;
          partCount++;
        }
      }
    }
    return {
      id,
      overrideStyle,
      resolvedStyle: overrideStyle ?? globalStyle,
      activeParts,
      partCount,
      partSig: Object.entries(activeParts)
        .map(([k, v]) => `${k}=${v}`)
        .join(","),
    };
  });

  const first = perTarget[0];
  const allSameOverride = perTarget.every(
    (t) => t.overrideStyle === first.overrideStyle,
  );
  const allSameParts = perTarget.every((t) => t.partSig === first.partSig);
  const allFollowStationStyle = perTarget.every((t) => t.overrideStyle === null);
  const hasStyleOverride = perTarget.some((t) => t.overrideStyle !== null);
  const totalCustomParts = allSameParts
    ? first.partCount
    : perTarget.reduce((acc, t) => acc + t.partCount, 0);
  const hasAnyCustomization = hasStyleOverride || totalCustomParts > 0;
  const sharedOverrideStyle = allSameOverride ? first.overrideStyle : null;
  const baseStyle = allSameOverride ? first.resolvedStyle : null;

  let mode: StructureSelectionMode;
  if (perTarget.length > 1 && (!allSameOverride || !allSameParts)) {
    mode = "mixed";
  } else if (!hasStyleOverride && totalCustomParts === 0) {
    mode = "station";
  } else if (hasStyleOverride && totalCustomParts === 0) {
    mode = "custom-style";
  } else if (!hasStyleOverride && totalCustomParts > 0) {
    mode = "custom-parts";
  } else {
    mode = "custom-both";
  }

  return {
    mode,
    baseStyle,
    sharedOverrideStyle,
    allFollowStationStyle,
    hasStyleOverride,
    customPartCount: totalCustomParts,
    hasAnyCustomization,
  };
}

export function hasCustomSelection(
  data: Design | undefined,
  id: ArchitectureTargetId,
): boolean {
  if (!data) return false;
  if (isValidStyle(data.overrides?.[id])) return true;
  const po = data.partOverrides?.[id];
  return Boolean(po && Object.keys(po).length > 0);
}

export function countCustomStructures(
  data: Design | undefined,
  activeIds: readonly ArchitectureTargetId[] = architectureTargetIds,
): number {
  let count = 0;
  for (const id of activeIds) {
    if (hasCustomSelection(data, id)) count++;
  }
  return count;
}

export function cloneArchitecture(data: Architecture | undefined): Architecture {
  return normalizeArchitecture(data ? structuredClone(data) : undefined);
}

export function architectureEqual(
  a: Design | undefined,
  b: Design | undefined,
): boolean {
  return (
    JSON.stringify(normalizeDesign(a)) === JSON.stringify(normalizeDesign(b))
  );
}

export function applyStyleToTargets(
  data: Architecture,
  style: Style,
  targetIds: readonly ArchitectureTargetId[],
): Architecture {
  const next = cloneArchitecture(data);
  next.style = isValidStyle(style) ? style : "classic";
  for (const id of targetIds) {
    delete next.overrides[id];
    if (next.partOverrides) {
      delete next.partOverrides[id];
    }
  }
  if (next.partOverrides && Object.keys(next.partOverrides).length === 0) {
    delete next.partOverrides;
  }
  return next;
}

export function applyStyleToAll(
  data: Architecture,
  style: Style,
  targetIds?: readonly ArchitectureTargetId[],
): Architecture {
  if (targetIds) return applyStyleToTargets(data, style, targetIds);
  const next = cloneArchitecture(data);
  next.style = isValidStyle(style) ? style : "classic";
  next.overrides = {};
  delete next.partOverrides;
  return next;
}

export function resetStructureArchitecture(
  data: Architecture,
  ids: ArchitectureTargetId | readonly ArchitectureTargetId[],
): Architecture {
  const next = cloneArchitecture(data);
  const list: readonly ArchitectureTargetId[] =
    typeof ids === "string" ? [ids] : ids;
  for (const id of list) {
    delete next.overrides[id];
    if (next.partOverrides) {
      delete next.partOverrides[id];
    }
  }
  if (next.partOverrides && Object.keys(next.partOverrides).length === 0) {
    delete next.partOverrides;
  }
  return next;
}

export function resetAllArchitecture(
  data: Architecture,
  targetIds?: readonly ArchitectureTargetId[],
): Architecture {
  return applyStyleToAll(data, "classic", targetIds);
}

// ============================================================================
// Zero-Allocation Lossless Architecture Sync Tracker (9I.2.1-D)
// Encodes (globalStyle, structureOverride, up to 5 partOverrides, level, quality, visible)
// into a single 27-bit positive SMI integer per building slot.
// Steady frames perform 0 allocations and 0 resolveBuildingArchitecture() calls.
// Detects in-place mutations, level-ups, quality swaps, Before/After, undo/redo,
// save imports, branch expansion, visibility flips and WebGL context restores.
// ============================================================================

function styleCode(value: unknown): number {
  if (value === "classic") return 1;
  if (value === "aegean") return 2;
  if (value === "urban") return 3;
  if (value === "anatolia") return 4;
  return 0;
}

function qualityCode(q: unknown): number {
  if (q === "low" || q === "battery") return 1;
  if (q === "medium" || q === "balanced") return 2;
  return 3;
}

export function packBuildingArchKey(
  data: Design | undefined,
  id: ArchitectureTargetId,
  level: number,
  quality: string,
  visible: boolean,
): number {
  if (!visible) return 0;
  const gCode = (styleCode(data?.style) || 1) - 1; // 0..3 (2 bits)
  const oCode = styleCode(data?.overrides?.[id]); // 0..4 (3 bits)
  let key = 1; // visible bit = 1
  key = (key << 2) | gCode;
  key = (key << 3) | oCode;
  const cat = structureCategory(id);
  const rawParts = data?.partOverrides?.[id];
  if (cat) {
    const defs = CATEGORY_PARTS[cat];
    for (let i = 0; i < defs.length; i++) {
      const pCode = rawParts ? styleCode(rawParts[defs[i].key]) : 0; // 0..4 (3 bits)
      key = (key << 3) | pCode;
    }
  }
  const lv = Math.max(1, Math.min(8, Math.floor(Number(level) || 1))); // 1..8 (4 bits)
  key = (key << 4) | lv;
  key = (key << 2) | qualityCode(quality);
  return key;
}

export interface ArchitectureSyncTarget {
  id: ArchitectureTargetId;
  level: number;
  visible: boolean;
  apply: (resolved: ResolvedBuildingArchitecture) => boolean;
}

export interface ArchitectureSyncResult {
  changed: boolean;
  resolvedCount: number;
  rebuiltCount: number;
}

export function createArchitectureSync() {
  const lastKeys = new Int32Array(architectureTargetIds.length);
  lastKeys.fill(-1);

  return {
    invalidate() {
      lastKeys.fill(-1);
    },
    sync(
      data: Design | undefined,
      quality: string,
      targets: readonly ArchitectureSyncTarget[],
      resolver = resolveBuildingArchitecture,
    ): ArchitectureSyncResult {
      let changed = false;
      let resolvedCount = 0;
      let rebuiltCount = 0;
      for (let i = 0; i < targets.length; i++) {
        const t = targets[i];
        const slot = TARGET_INDEX.get(t.id);
        if (slot === undefined) continue;
        const key = packBuildingArchKey(data, t.id, t.level, quality, t.visible);
        if (key === lastKeys[slot]) continue;
        lastKeys[slot] = key;
        if (!t.visible) continue;
        const resolved = resolver(data, t.id, t.level);
        resolvedCount++;
        if (t.apply(resolved)) {
          changed = true;
          rebuiltCount++;
        }
      }
      return { changed, resolvedCount, rebuiltCount };
    },
  };
}
