import assert from "node:assert/strict";
import test from "node:test";
import { BufferGeometry } from "three";
import { bindFrontage, buildBoulevard, frontageMasks } from "../src/game/three/boulevard.js";
import { gate, starterLayout } from "../src/game/three/layout";

test("v1.9 • 14 m yol, çift kaldırım ve yaya bağlantıları kapıları açık bırakır", () => {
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
      assert.ok(pieces.some(p => p.x === side * 7.8 && p.w >= 1.3 && Math.abs(p.z-z) < p.d/2));
    const rail = pieces.filter(p => p.userData.frontage && p.x*side > 0);
    assert.ok(rail.length > 0);
    for (const p of rail) {
      assert.ok(Math.abs(p.x)+p.w/2 < 7.25);
      for (const z of [0,-25,25,gate(side,true)[1],gate(side,false)[1]])
        assert.ok(Math.abs(p.z-z) - p.d/2 > 2.9);
    }
  }
});

test("v1.9 • fiyat toteminin arkasındaki çit ve ışıklar taşımada geri döner", () => {
  const state = {layout3d: starterLayout()};
  const g = new BufferGeometry();
  g.setIndex([3,4,5,6,7,8]);
  const sync = bindFrontage(g, [1,-1].map((sign,i) => ({
    x: sign * 6.87, z: -40, radius: 2, start: 3*i, end: 3*i+3, hidden:false,
  })));
  assert.equal(sync(frontageMasks(state)), true);
  assert.deepEqual([...g.index.array], [0,0,0,6,7,8]);
  assert.equal(sync(frontageMasks(state)), false);
  state.layout3d.current.moves.board = [20,-20,0];
  assert.equal(sync(frontageMasks(state)), true);
  assert.deepEqual([...g.index.array], [3,4,5,6,7,8]);
  g.dispose();
});
