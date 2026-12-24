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
    grassBase: '#65a35e',
    grassStripe: '#5b9654',
    curbOuter: '#cbd5e1',
    asphaltMain: '#525b66',
    plazaBg: '#d8dee6',
    sidewalkBg: '#e5ebf2',
    sidewalkBorder: '#94a3b8',
    dividerBg: '#558b4e',
    canopyColor: 0xdc2626,
    canopyTrim: 0xfef3c7,
    treeKey: 'tree_round',
    treeCountScale: 1.0,
    sunsetTintHex: 0xd97706,
    nightTintHex: 0x060d1f,
  },
  {
    id: 'ankara',
    index: 1,
    name: 'Ankara',
    grassBase: '#b8a57d',
    grassStripe: '#ad9a72',
    curbOuter: '#d6d3d1',
    asphaltMain: '#57534e',
    plazaBg: '#e7e5e4',
    sidewalkBg: '#f5f5f4',
    sidewalkBorder: '#a8a29e',
    dividerBg: '#9f8c64',
    canopyColor: 0xb91c1c,
    canopyTrim: 0xfef3c7,
    treeKey: 'tree_cypress',
    treeCountScale: 1.0,
    sunsetTintHex: 0xea580c,
    nightTintHex: 0x090d1c,
  },
  {
    id: 'izmir',
    index: 2,
    name: 'İzmir',
    grassBase: '#6ca66e',
    grassStripe: '#619a63',
    curbOuter: '#dce3eb',
    asphaltMain: '#55606e',
    plazaBg: '#e4e8ed',
    sidewalkBg: '#f1f5f9',
    sidewalkBorder: '#94a3b8',
    dividerBg: '#5d945f',
    canopyColor: 0xdc2626,
    canopyTrim: 0xffffff,
    treeKey: 'tree_palm',
    treeCountScale: 1.0,
    sunsetTintHex: 0xea580c,
    nightTintHex: 0x060f22,
  },
  {
    id: 'antalya',
    index: 3,
    name: 'Antalya',
    grassBase: '#6eb079',
    grassStripe: '#62a36d',
    curbOuter: '#e7e0d2',
    asphaltMain: '#586573',
    plazaBg: '#ede8de',
    sidewalkBg: '#f8f6f0',
    sidewalkBorder: '#bfb6a4',
    dividerBg: '#5b9b66',
    canopyColor: 0x0284c7,
    canopyTrim: 0xffffff,
    treeKey: 'tree_palm',
    treeCountScale: 1.1,
    sunsetTintHex: 0xd97706,
    nightTintHex: 0x051021,
  },
  {
    id: 'avrupa',
    index: 4,
    name: 'Avrupa',
    grassBase: '#72a870',
    grassStripe: '#679c65',
    curbOuter: '#cbd5e1',
    asphaltMain: '#4f5966',
    plazaBg: '#e2e8f0',
    sidewalkBg: '#f1f5f9',
    sidewalkBorder: '#94a3b8',
    dividerBg: '#5c915a',
    canopyColor: 0x1d4ed8,
    canopyTrim: 0xf8fafc,
    treeKey: 'planter_modern',
    treeCountScale: 1.0,
    sunsetTintHex: 0xc2410c,
    nightTintHex: 0x050b1a,
  },
];

export function getBiomeByIndex(branchIndex: number): BiomePalette {
  const safe = Math.max(0, Math.min(BIOMES.length - 1, Math.floor(branchIndex)));
  return BIOMES[safe];
}
