export interface BiomePalette {
  id: string;
  index: number;
  name: string;
  grassBase: string;
  grassStripe: string;
  curbOuter: string;
  asphaltMain: string;
  plazaBg: string;
  sidewalkBg: string;
  sidewalkBorder: string;
  dividerBg: string;
  canopyColor: number;
  canopyTrim: number;
  treeKey: string;
  treeCountScale: number;
  sunsetTintHex: number;
  nightTintHex: number;
}

export const BIOMES: BiomePalette[] = [
  {
    id: 'istanbul',
    index: 0,
    name: 'İstanbul',
    grassBase: '#11241c',
    grassStripe: '#152c22',
    curbOuter: '#334155',
    asphaltMain: '#212c3c',
    plazaBg: '#1a2433',
    sidewalkBg: '#303e52',
    sidewalkBorder: 'rgba(71, 85, 105, 0.85)',
    dividerBg: '#142921',
    canopyColor: 0xdc2626,
    canopyTrim: 0xf5b841,
    treeKey: 'tree_round',
    treeCountScale: 1.0,
    sunsetTintHex: 0x7c2d12,
    nightTintHex: 0x050c20,
  },
  {
    id: 'ankara',
    index: 1,
    name: 'Ankara',
    grassBase: '#2b2419',
    grassStripe: '#342b1d',
    curbOuter: '#57534e',
    asphaltMain: '#25262e',
    plazaBg: '#2b2824',
    sidewalkBg: '#44403c',
    sidewalkBorder: 'rgba(120, 113, 108, 0.85)',
    dividerBg: '#292218',
    canopyColor: 0xb91c1c,
    canopyTrim: 0xfbbf24,
    treeKey: 'tree_cypress',
    treeCountScale: 1.0,
    sunsetTintHex: 0x92400e,
    nightTintHex: 0x0b0e1e,
  },
  {
    id: 'izmir',
    index: 2,
    name: 'İzmir',
    grassBase: '#1b2e24',
    grassStripe: '#22382c',
    curbOuter: '#475569',
    asphaltMain: '#23303d',
    plazaBg: '#2c3742',
    sidewalkBg: '#3e4c59',
    sidewalkBorder: 'rgba(100, 116, 139, 0.85)',
    dividerBg: '#1c3329',
    canopyColor: 0xdc2626,
    canopyTrim: 0x38bdf8,
    treeKey: 'tree_palm',
    treeCountScale: 1.0,
    sunsetTintHex: 0x9a3412,
    nightTintHex: 0x071326,
  },
  {
    id: 'antalya',
    index: 3,
    name: 'Antalya',
    grassBase: '#0f2a2d',
    grassStripe: '#143538',
    curbOuter: '#0e7490',
    asphaltMain: '#1c2b3b',
    plazaBg: '#152d3c',
    sidewalkBg: '#284554',
    sidewalkBorder: 'rgba(34, 211, 238, 0.55)',
    dividerBg: '#113338',
    canopyColor: 0x0369a1,
    canopyTrim: 0x22d3ee,
    treeKey: 'tree_palm',
    treeCountScale: 1.1,
    sunsetTintHex: 0xb45309,
    nightTintHex: 0x041524,
  },
  {
    id: 'avrupa',
    index: 4,
    name: 'Avrupa',
    grassBase: '#111827',
    grassStripe: '#182235',
    curbOuter: '#334155',
    asphaltMain: '#1b2333',
    plazaBg: '#1e293b',
    sidewalkBg: '#334155',
    sidewalkBorder: 'rgba(56, 189, 248, 0.48)',
    dividerBg: '#0f172a',
    canopyColor: 0x1e3a8a,
    canopyTrim: 0x38bdf8,
    treeKey: 'planter_modern',
    treeCountScale: 1.0,
    sunsetTintHex: 0x4c1d95,
    nightTintHex: 0x030712,
  },
];

export function getBiomeByIndex(branchIndex: number): BiomePalette {
  const safe = Math.max(0, Math.min(BIOMES.length - 1, Math.floor(branchIndex)));
  return BIOMES[safe];
}
