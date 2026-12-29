# Paket 8 — Tek Tip İstasyon Zemini, İstasyon Sınırları ve Satılık Araziler Implementation Plan

> **For agentic workers:** Native inline execution in current session (no subagents). Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Give the 3D station a cohesive, single-tone owned yard inside a modern perimeter curb/wall, while turning unowned locked land (Arka Arazi and Doğu Kanadı) into fenced natural meadow grass with clickable 3D "SATILIK ARSA" realtor billboards that open the purchase card and vanish cleanly upon unlock.

**Architecture:** Share one canonical locked-zone helper (`isLockedLandCell` / `getLockedRects`) across `grounds.js`, `pavement.js`, and a new self-contained `landParcels.js` module. Keep all fences, wild meadow accents, and perimeter walls as merged vertex-colored `BufferGeometry` (minimal draw calls, zero `kit.js` pressure, zero `PointLight`/`SpotLight`) with strict `dispose()` on unlock/rebuild and headless-safe `CanvasTexture` / `DataTexture` fallback for the two realtor billboards.

**Tech Stack:** Three.js (`three`), TypeScript / ES Modules, Node `node:test`, Vite.

**Spec:** `docs/superpowers/specs/2026-12-29-paket8-land-fences-and-perimeter-design.md`

## Global Constraints
- Preserve `kit.js` capacities: `fixed [1800, 160, 400, 320]`, `live [3200, 320, 900, 420]`.
- Zero `roof(` functions in `world.js` and `plots.js`; zero new `PointLight` or `SpotLight`.
- Strict Y-layer budget: `0.04` base ground, `0.054` locked dirt patches, `0.066` unified owned asphalt, `0.068` aprons, `0.070` plazas, `0.078` carWash wet, `0.085` markings/gates, `0.090` light pools/headlights, `0.095` shadows, `0.105–0.230` edit overlays.
- Preserve west exit road corridor `x ∈ [-14, -6], z ∈ [-52, -34]` completely fence-free and paved (`gate(-1, false) = [-8, -50]`).
- Preserve `layout3d.current.paint` user paint priority, POT6 save compatibility, 2D game, and Paket 7 clearance tests.

## Review Focus
1. West exit traffic (`gate(-1, false) = [-8, -50]`) must never clip the Rear Land fence (`x ∈ [-56, -14]`).
2. Clicking a locked realtor billboard must NOT steal clicks from active buildings/pumps/decorations and must be disabled in `editing3d` mode.
3. Calling `grounds()` / `paint(paintMap)` without `state` (legacy isolated tests) must remain backward compatible.
4. Repeated lock/unlock state toggles must `dispose()` replaced `perimeterMesh` geometries with zero leaks.
5. Headless Node tests without `document` must construct `createLandParcels(scene)` cleanly using a `DataTexture` fallback and still track billboard status transitions.

---

### Task 1: Canonical Land Bounds + `landParcels.js` Module
**Files:**
- Create: `src/game/three/landParcels.js`
- Test: `tests/station3d.test.ts`

**Interfaces:**
- Produces:
  - `LAND_ZONES`: `{ rearLand: { minX: -56, maxX: -14, minZ: -52, maxZ: -34 }, eastWing: { minX: 38, maxX: 56, minZ: -42, maxZ: 42 } }`
  - `getLockedLandRects(state)` -> array of `{ id, x, z, w, h }` half-extents for currently locked parcels
  - `isInLockedLand(x, z, state)` -> `boolean`
  - `createLandParcels(scene)` -> `{ group, sync(state), updateNightLight(dusk, quality), hitTest(ray), getBillboardState(), stats(), dispose() }`

- [ ] **Step 1:** Implement `src/game/three/landParcels.js` with merged perimeter curb/wall, fenced Rear Land & East Wing groups (galvanized posts, rails, cross-wire mesh, double locked gate, meadow bushes/rocks/dirt patches at `y = 0.054`), and two dynamic 3D "SATILIK ARSA" realtor billboards (`CanvasTexture` with `DataTexture` fallback, `dusk <= 0.02` emissive=0, `hitTest(ray)` returning `"rearLand" | "eastWing" | null`, strict `dispose()`).

### Task 2: Unified Owned Station Ground (`grounds.js` & `pavement.js`)
**Files:**
- Modify: `src/game/three/grounds.js`
- Modify: `src/game/three/pavement.js`

**Interfaces:**
- Consumes: `getLockedLandRects`, `isInLockedLand` from `./landParcels.js`
- Produces:
  - `grounds`: `paint(paintMap, state?)` renders locked cells as natural grass (`#7ca85b` with subtle organic variation), unpainted owned cells as cohesive asphalt base (`#6f7579`), and user `paint[key]` with strict priority.
  - `pavement`: `rebuild(net, moves, paint, state)` paves the entire owned station area uniformly (`[-56..-6]` & `[6..38/56]` excluding locked rects, building masks, and user paint holes) and includes `rearLandUnlocked` + `eastWingUnlocked` in `sig`.

- [ ] **Step 1:** Update `grounds.js` `paint(paintMap, state)` keeping 1-arg backward compatibility.
- [ ] **Step 2:** Update `pavement.js` `rebuild()` to use full owned station bounds (`minX..maxX`) minus `getLockedLandRects(state)`, masks, and user paint holes.

### Task 3: Wire `world.js` & `view.js` (Lighting, Sync, Raycast Clicks, Diagnostics)
**Files:**
- Modify: `src/game/three/world.js`
- Modify: `src/game/three/view.js`
- Modify: `ANTIGRAVITY_HANDOFF.md`

- [ ] **Step 1:** Instantiate `landParcels = createLandParcels(scene)` in `world.js`, register it with `lightingHub`, and return `landParcels`.
- [ ] **Step 2:** In `view.js`, pass `state` to `paint(paintMap, state)`, sync `landParcels.sync(state)` on boot, layout commit/refresh, and lightweight cash/office/unlock state changes; add locked-land billboard click hit-test after active buildings/decorations emitting `openRearLand` / `openEastWing`; expose `landParcels: landParcels.stats()` in `diagnostics().effects`.
- [ ] **Step 3:** Update `ANTIGRAVITY_HANDOFF.md` with Paket 8 summary.

### Task 4: Regression Tests, Verification, Local Commit & Dev Server Launch
**Files:**
- Modify: `tests/station3d.test.ts`

- [ ] **Step 1:** Add Paket 8 unit & integration tests covering all 5 Review Focus items + Y-layers + zero PointLight/SpotLight + GPU dispose + POT6 round-trip.
- [ ] **Step 2:** Run `npx tsc --noEmit`, `npm test`, and `npm run build` (restoring tracked `dist/`).
- [ ] **Step 3:** Launch Vite dev server on `127.0.0.1:5183` and verify zero `pageErrors`/`consoleErrors`, WebGL `glError === 0`, visible billboards/clicks, and clean edit mode via Playwright headless check.
- [ ] **Step 4:** Stage explicit Paket 8 files and create local commit `feat(3d): add unified owned pavement, perimeter wall, and fenced for-sale land parcels (paket 8)`.
