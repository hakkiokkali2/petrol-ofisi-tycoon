/**
 * 100% custom sharp SVG vector icon library.
 * Zero system/Unicode emojis anywhere in the application.
 */
const SVG_PATHS: Record<string, string> = {
  pump: `<path d="M5 20V6a2 2 0 0 1 2-2h7a2 2 0 0 1 2 2v14" /><path d="M3 20h15" /><rect x="7.5" y="7" width="6" height="4.5" rx="1" fill="currentColor" fill-opacity="0.22" /><path d="M16 9h2a2 2 0 0 1 2 2v5a1.5 1.5 0 0 1-3 0v-3" /><path d="M19 6l2 2" />`,
  station: `<path d="M3 8l2-4h14l2 4" /><path d="M3 8h18v3H3z" fill="currentColor" fill-opacity="0.2" /><path d="M6 11v9M18 11v9M2 20h20" /><rect x="10" y="13" width="4" height="7" rx="0.8" />`,
  staff: `<circle cx="9" cy="8" r="3.2" /><path d="M3.5 19.5c.6-3.2 2.8-5 5.5-5s4.9 1.8 5.5 5" /><circle cx="16.8" cy="9.5" r="2.3" /><path d="M15.2 14.8c2 .3 3.7 1.7 4.3 4.2" />`,
  worker: `<path d="M6.5 9a5.5 5.5 0 0 1 11 0H6.5Z" fill="currentColor" fill-opacity="0.25" /><circle cx="12" cy="11" r="3" /><path d="M5.5 20c.8-3.3 3.2-5 6.5-5s5.7 1.7 6.5 5" />`,
  cashier: `<rect x="4" y="11" width="16" height="9" rx="2" /><path d="M7 11V7.5A1.5 1.5 0 0 1 8.5 6h7A1.5 1.5 0 0 1 17 7.5V11" /><path d="M8 15h3M14 15h2M8 17.5h8" />`,
  sign: `<rect x="3" y="4" width="18" height="10" rx="2" fill="currentColor" fill-opacity="0.18" /><path d="M7 9h10M12 14v6M8 20h8" />`,
  manager: `<circle cx="12" cy="7.5" r="3.2" /><path d="M5 20c.9-3.6 3.5-5.5 7-5.5s6.1 1.9 7 5.5" /><path d="M12 14.5l-1.5 3 1.5 2 1.5-2-1.5-3Z" fill="currentColor" />`,
  building: `<rect x="4" y="5" width="16" height="15" rx="1.8" /><path d="M2 20h20M8 9h2M14 9h2M8 13h2M14 13h2M10.5 20v-4h3v4" />`,
  market: `<path d="M4 9l1.5-4h13L20 9" /><path d="M4 9c0 1.4 1.2 2.5 2.7 2.5S9.3 10.4 9.3 9c0 1.4 1.2 2.5 2.7 2.5s2.7-1.1 2.7-2.5c0 1.4 1.2 2.5 2.6 2.5S20 10.4 20 9" /><path d="M5 11.5V20h14v-8.5M10 20v-4.5h4V20" />`,
  carwash: `<path d="M4 15.5l1.5-4A2 2 0 0 1 7.4 10h9.2a2 2 0 0 1 1.9 1.5l1.5 4v3.5h-2v-1.5H6V19H4v-3.5Z" /><circle cx="7.5" cy="15.5" r="1" fill="currentColor" /><circle cx="16.5" cy="15.5" r="1" fill="currentColor" /><path d="M7 5v2M12 4v2.5M17 5v2" />`,
  wrench: `<path d="M14.7 6.3a4.5 4.5 0 0 0-5.9 5.9l-4.5 4.5a1.8 1.8 0 0 0 2.5 2.5l4.5-4.5a4.5 4.5 0 0 0 5.9-5.9l-2.4 2.4-2.5-2.5 2.4-2.4Z" />`,
  ev: `<rect x="5" y="4" width="10" height="16" rx="2" /><path d="M3 20h14" /><path d="M10.8 7.5L8.2 12h2.4l-.8 4 3-4.8h-2.4l.4-3.7Z" fill="currentColor" /><path d="M15 9h2.5a1.5 1.5 0 0 1 1.5 1.5V16a1.5 1.5 0 0 1-3 0" />`,
  cafe: `<path d="M5 9h11v5a5 5 0 0 1-5 5h-1a5 5 0 0 1-5-5V9Z" /><path d="M16 10.5h2a2 2 0 0 1 0 4h-2" /><path d="M8 5.5c0-1 .8-1.5.8-2.5M12 5.5c0-1 .8-1.5.8-2.5" /><path d="M4 20h13" />`,
  chart: `<path d="M4 19V5M4 19h16" /><path d="M7.5 15l3.5-4 3 2.5 4.5-6" /><circle cx="18.5" cy="7.5" r="1.4" fill="currentColor" />`,
  settings: `<circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.9-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1-1.5 1.7 1.7 0 0 0-1.9.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.9 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1 1.7 1.7 0 0 0-.3-1.9l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.9.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.9-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.9V9c.2.6.8 1 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1Z" />`,
  bolt: `<path d="M13 2.5L5.5 13h5.5l-1 8.5L18.5 11H13l0-8.5Z" fill="currentColor" fill-opacity="0.22" />`,
  drop: `<path d="M12 3.2C12 3.2 6.5 9.6 6.5 14a5.5 5.5 0 0 0 11 0c0-4.4-5.5-10.8-5.5-10.8Z" fill="currentColor" fill-opacity="0.24" /><path d="M9.8 14.2a2.2 2.2 0 0 0 2.2 2.2" />`,
  tank: `<rect x="3.5" y="7" width="17" height="10" rx="4.5" /><path d="M8 7v10M16 7v10M9.5 4h5M12 4v3" />`,
  solar: `<path d="M4 15l2.5-8h11L20 15H4Z" fill="currentColor" fill-opacity="0.2" /><path d="M12 7v8M8.5 7l-1 8M15.5 7l1 8M5.2 11h13.6M12 15v4M8.5 19h7" />`,
  truck: `<rect x="2.5" y="7" width="12.5" height="8" rx="3" fill="currentColor" fill-opacity="0.2" /><path d="M15 9.5h3.5l2.5 2.8V15h-6V9.5Z" /><circle cx="6.8" cy="17.2" r="2" /><circle cx="17.2" cy="17.2" r="2" />`,
  car: `<path d="M4 14l1.8-4.5A2 2 0 0 1 7.6 8.3h8.8a2 2 0 0 1 1.8 1.2L20 14v4h-2v-1.5H6V18H4v-4Z" /><circle cx="7.5" cy="14" r="1" fill="currentColor" /><circle cx="16.5" cy="14" r="1" fill="currentColor" />`,
  crown: `<path d="M3.5 17.5L5 8l4.5 4L12 6.5 14.5 12 19 8l1.5 9.5H3.5Z" fill="currentColor" fill-opacity="0.25" /><path d="M4 20h16" />`,
  sparkle: `<path d="M12 3l1.8 5.6L19.5 10.5l-5.7 1.9L12 18l-1.8-5.6-5.7-1.9 5.7-1.9L12 3Z" fill="currentColor" fill-opacity="0.26" /><path d="M18.5 3.5v3M17 5h3" />`,
  coin: `<circle cx="12" cy="12" r="8.5" fill="currentColor" fill-opacity="0.18" /><path d="M9.5 8.2h4.2M9.5 11.2h3.6M10.5 7v8.8c2.2 0 3.8-1 4.4-2.8" />`,
  volumeOn: `<path d="M4.5 9.5h3.8L13 5.5v13l-4.7-4H4.5v-5Z" fill="currentColor" fill-opacity="0.22" /><path d="M16.5 8.8a4.5 4.5 0 0 1 0 6.4M19 6.5a8 8 0 0 1 0 11" />`,
  volumeOff: `<path d="M4.5 9.5h3.8L13 5.5v13l-4.7-4H4.5v-5Z" fill="currentColor" fill-opacity="0.22" /><path d="M16.5 9.5l4.5 4.5M21 9.5l-4.5 4.5" />`,
  menu: `<path d="M4 7h16M4 12h16M4 17h16" />`,
  sun: `<circle cx="12" cy="12" r="4" fill="currentColor" fill-opacity="0.24" /><path d="M12 3v2.2M12 18.8V21M4.2 12H2M22 12h-2.2M5.6 5.6l1.6 1.6M16.8 16.8l1.6 1.6M18.4 5.6l-1.6 1.6M7.2 16.8l-1.6 1.6" />`,
  moon: `<path d="M19.5 14.5A7.5 7.5 0 0 1 9.5 4.5a7.5 7.5 0 1 0 10 10Z" fill="currentColor" fill-opacity="0.22" />`,
  rain: `<path d="M6.5 14.5h10.8a3.7 3.7 0 0 0 .5-7.3A5.2 5.2 0 0 0 7.7 6.2a4 4 0 0 0-1.2 8.3Z" fill="currentColor" fill-opacity="0.2" /><path d="M8.5 17.5l-1 2.5M12.5 17.5l-1 2.5M16.5 17.5l-1 2.5" />`,
  trendDown: `<path d="M4 7l5.5 5.5 3.5-3.5 7 7" /><path d="M15 16h5v-5" />`,
  trendFlat: `<path d="M4 12h16" /><path d="M16 8l4 4-4 4" />`,
  trendUp: `<path d="M4 17l5.5-5.5 3.5 3.5 7-7" /><path d="M15 8h5v5" />`,
  trophy: `<path d="M7 4h10v5a5 5 0 0 1-10 0V4Z" fill="currentColor" fill-opacity="0.22" /><path d="M7 6H4.5a1.5 1.5 0 0 0 0 3H7M17 6h2.5a1.5 1.5 0 0 1 0 3H17M12 14v4M8.5 20h7" />`,
  target: `<circle cx="12" cy="12" r="8" /><circle cx="12" cy="12" r="4.5" /><circle cx="12" cy="12" r="1.4" fill="currentColor" />`,
  globe: `<circle cx="12" cy="12" r="8.5" /><path d="M3.8 12h16.4M12 3.5c2.6 2.3 4 5.3 4 8.5s-1.4 6.2-4 8.5c-2.6-2.3-4-5.3-4-8.5s1.4-6.2 4-8.5Z" />`,
  check: `<path d="M5 12.5l4.2 4.2L19 7" />`,
  play: `<path d="M7 5.5l12 6.5-12 6.5V5.5Z" fill="currentColor" />`,
  refresh: `<path d="M20 11a8 8 0 1 0 2 5.3M20 4v7h-7" />`,
  save: `<path d="M5 4h11l3 3v13H5V4Z" /><rect x="8" y="4" width="6" height="5" /><rect x="8" y="13" width="8" height="7" />`,
  alert: `<path d="M12 3.5L21 19H3L12 3.5Z" fill="currentColor" fill-opacity="0.2" /><path d="M12 9.5v4.5M12 16.5h.01" />`,
  speed: `<path d="M4.5 17a8.5 8.5 0 1 1 15 0" /><path d="M12 13l4-4" /><circle cx="12" cy="13.5" r="1.5" fill="currentColor" />`,
};

export function iconSvg(name: string, size = 20, className = ''): string {
  const paths = SVG_PATHS[name] ?? SVG_PATHS.sparkle;
  const cls = className ? ` class="svg-icon ${className}"` : ' class="svg-icon"';
  return `<svg${cls} width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths}</svg>`;
}
