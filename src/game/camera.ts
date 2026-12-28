/** Gesture distances are in CSS pixels, independent of canvas resolution. */
export function crossedDragThreshold(dx: number, dy: number): boolean {
  return dx * dx + dy * dy > 36;
}

/** Convert an anchor in backing pixels to a world-space camera correction. */
export function zoomAnchorOffset(distanceFromCenter: number, oldZoom: number, newZoom: number): number {
  return distanceFromCenter * (1 / oldZoom - 1 / newZoom);
}

export function cameraPanLimit(worldSize: number, visibleSize: number): number {
  return Math.max(0, (worldSize - visibleSize) / 2);
}

/** Recalculate from the terminal position, not the last viewport's clamped offset. */
export function terminalPan(stationWidth: number, terminalWidth: number, centerY: number,
  limitX: number, limitY: number) {
  const x = stationWidth + 115 - (stationWidth + terminalWidth) / 2;
  return {
    x: Math.max(-limitX, Math.min(limitX, x)),
    y: Math.max(-limitY, Math.min(limitY, 331 - centerY)),
  };
}
