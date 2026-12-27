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
