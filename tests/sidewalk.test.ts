import assert from "node:assert/strict";
import test from "node:test";
import { sidewalkLift, sidewalkX, createStreetGroups, stepStreetGroups } from "../src/game/three/sidewalkCrowd";

test("v1.9 • kaldırım yayaları her iki yönde ve gruplar halinde ilerler, geçişte bekler", () => {
  const groups = createStreetGroups();
  assert.ok(groups.some(g => g.members.some(m => m.ageGroup === "child")));
  assert.ok(groups.some(g => g.members.length === 2));
  const initial = groups.map(g => g.z);
  stepStreetGroups(groups, 0.1, { reserveWalker() {}, walkerCanAdvance: () => false });
  assert.deepEqual(groups.map(g => g.z), initial);
  stepStreetGroups(groups, 0.1, { reserveWalker() {}, walkerCanAdvance: () => true });
  groups.forEach((g, i) => {
    assert.ok((g.z - initial[i]) * g.dir > 0);
    assert.ok(Math.abs(g.x) > 7 && Math.abs(g.x) < 8.45);
  });
  assert.ok(sidewalkLift(0) > sidewalkLift(50));
  assert.equal(sidewalkLift(50), sidewalkLift(-50));
});

test("v1.9 • fiyat panosu özel yerleşimlerde yayaları panonun dışından güvenle geçirir", () => {
  // Varsayılan doğu yerleşimi: [7, -40, 0] -> halfX=1.8, sağ kenar 8.8
  const eastDefault = sidewalkX(1, -40, { x: 7, z: -40, r: 0 });
  assert.ok(eastDefault - 0.29 > 8.8 + 0.5, "default board should keep walker clearance");
  // Karşı kaldırım etkilenmez
  assert.equal(sidewalkX(-1, -40, { x: 7, z: -40, r: 0 }), -7.85);
  // Döndürülmüş pano: [8, -20, 1] -> halfX=0.48, sağ kenar 8.48
  const rotated = sidewalkX(1, -20, { x: 8, z: -20, r: 1 });
  assert.ok(rotated - 0.29 > 8.48 + 0.5, "rotated board should keep walker clearance");
  // Batıya taşınmış pano: [-7, -40, 0] -> sol kenar -8.8
  const westMoved = sidewalkX(-1, -40, { x: -7, z: -40, r: 0 });
  assert.ok(westMoved + 0.29 < -8.8 - 0.5, "west board should deflect symmetrically");
  // İçeri taşınmış pano: [20, -20, 0] -> kaldırım merkezine dönmeli
  assert.equal(sidewalkX(1, -20, { x: 20, z: -20, r: 0 }), 7.85);
});
