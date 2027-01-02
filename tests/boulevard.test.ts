import assert from "node:assert/strict";
import test from "node:test";
import { BufferGeometry } from "three";
import { bindFrontage, buildBoulevard, frontageMasks } from "../src/game/three/boulevard.js";
import { gate, starterLayout } from "../src/game/three/layout";

test("v1.9.1 • 14 m yol, yol-çit arası geniş kaldırım ve bütünleşik dekor kapıları açık bırakır", () => {
  const pieces = [];
  const box = (x,y,z,w,h,d) => {
    const piece = { x,y,z,w,h,d,rotation:{},userData:{} };
    pieces.push(piece);
    return piece;
  };
  const mesh = (geometry, color, x,y,z) => {
    geometry.computeBoundingBox();
    const {min,max} = geometry.boundingBox;
    geometry.dispose();
    return box(x,y,z,max.x-min.x,max.y-min.y,max.z-min.z);
  };
  buildBoulevard(box,mesh,box);
  assert.ok(pieces.some(p => p.w === 14 && p.d >= 360 && p.x === 0));
  for (const side of [-1, 1]) {
    for (const z of [-120,-20,20,120])
      assert.ok(pieces.some(p => p.x === side * 7.85 && p.w >= 1.6 && Math.abs(p.z-z) < p.d/2));
    const rail = pieces.filter(p => p.userData.frontage && p.x*side > 0);
    assert.ok(rail.length > 0);
    for (const p of rail) {
      // Frontage rail sits outside the sidewalk (x = ±8.95) and never blocks gates or the central z=0 gateway.
      assert.ok(Math.abs(p.x) - p.w/2 >= 8.5);
      for (const z of [gate(side,true)[1], gate(side,false)[1]])
        assert.ok(Math.abs(p.z-z) - p.d/2 > 2.9);
      assert.ok(Math.abs(p.z) - p.d/2 > 1.2);
    }
    // Unified rail spans continuously across z = ±25 (no fragmented 4-piece gaps).
    assert.ok(rail.some(p => Math.abs(p.z - 25) < p.d / 2));
    assert.ok(rail.some(p => Math.abs(p.z + 25) < p.d / 2));
  }
});

test("v1.9.1 • başlangıç fiyat tabelası yol kenarında başlar, çit yanına taşınınca gizleme çalışır", () => {
  const starter = starterLayout();
  assert.deepEqual(starter.current.moves.board, [10, -59, 0]);
  const state = { layout3d: { current: { moves: { ...starter.current.moves, board: [9, -40, 0] }, paint: {} }, templates: [] } };
  const g = new BufferGeometry();
  g.setIndex([3,4,5,6,7,8]);
  const sync = bindFrontage(g, [1,-1].map((sign,i) => ({
    x: sign * 8.95, z: -40, radius: 2, start: 3*i, end: 3*i+3, hidden:false,
  })));
  assert.equal(sync(frontageMasks(state)), true);
  assert.deepEqual([...g.index.array], [0,0,0,6,7,8]);
  assert.equal(sync(frontageMasks(state)), false);
  state.layout3d.current.moves.board = [20,-20,0];
  assert.equal(sync(frontageMasks(state)), true);
  assert.deepEqual([...g.index.array], [3,4,5,6,7,8]);
  g.dispose();
});
