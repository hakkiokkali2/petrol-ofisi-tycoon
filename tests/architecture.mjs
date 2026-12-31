import assert from "node:assert/strict";
import { createServer } from "vite";
import { chromium } from "playwright-core";

const server = await createServer({
  server: { host: "127.0.0.1", port: 0 },
  logLevel: "error",
});
await server.listen();
const browser = await chromium.launch({
  channel: process.env.BROWSER_CHANNEL || "msedge",
  args: ["--enable-unsafe-swiftshader"],
});

const VIEWPORTS = [
  { width: 360, height: 800 },
  { width: 390, height: 844 },
  { width: 844, height: 390 },
  { width: 768, height: 1024 },
  { width: 1280, height: 800 },
  { width: 1920, height: 1080 },
];

try {
  // 1. Multi-viewport framing, 4 families, previews, compare, undo/redo, quota retry & reload
  for (const viewport of VIEWPORTS) {
    const touch = viewport.width < 1000;
    const page = await browser.newPage({ viewport, hasTouch: touch });
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.setDefaultTimeout(20000);
    const click = (q) => (touch ? page.tap(q) : page.click(q));
    const read = () =>
      page.evaluate(() => {
        const s = window.__POT_DEBUG__.getState();
        return {
          arch: s.architecture,
          playTime: s.stats.playTimeSec,
          cash: s.cash,
          fuels: { ...s.fuels },
          supplies: { ...s.supplies },
          layout3d: s.layout3d,
          facilities: { ...s.facilities },
        };
      });
    const openWorkshop = async () => {
      await click(".plan-open");
      await click("[data-action=appearance]");
      await page.waitForSelector(".workshop-root:not([hidden])");
    };

    await page.goto(server.resolvedUrls.local[0] + "?view=3d");
    await click(".btn-start");
    await page.evaluate(() => {
      const s = window.__POT_DEBUG__.getState();
      s.settings.reduceMotion = true;
    });

    await page.evaluate(() => {
      const s = window.__POT_DEBUG__.getState();
      s.layout3d = undefined;
      s.westSouthUnlocked = true;
      s.facilities.market = 1;
    });
    await page.waitForTimeout(350);
    await openWorkshop();
    const before = await read();
    assert.equal(before.arch.style, "classic");

    // Verify 4 style cards rendered with shared-renderer PNG previews
    assert.equal(await page.locator("[data-ws-style]").count(), 4);
    const previewCount = await page.evaluate(() => {
      const imgs = [...document.querySelectorAll(".ws-style-thumb img")];
      return imgs.filter((i) => i.src.startsWith("data:image/png;base64,")).length;
    });
    assert.equal(previewCount, 4, `all 4 style cards have 3D thumbnail (${viewport.width}x${viewport.height})`);

    // Test all 4 families on Market and verify identical camera projection & real geometry differences
    const snap = () =>
      page.evaluate(() => {
        const d = window.__POT_DEBUG__.getSceneSnapshot();
        return {
          groundProjection: d.groundProjection,
          triangles: d.triangles,
          drawCalls: d.drawCalls,
          geometries: d.geometries,
          textures: d.textures,
        };
      });
    await page.waitForTimeout(180);
    const classicSnap = await snap();
    const styleTris = new Map([["classic", classicSnap.triangles]]);
    for (const style of ["aegean", "urban", "anatolia"]) {
      await click(`[data-ws-style=${style}]`);
      await page.waitForTimeout(180);
      const nextSnap = await snap();
      assert.deepEqual(nextSnap.groundProjection, classicSnap.groundProjection, `camera stable on ${style}`);
      styleTris.set(style, nextSnap.triangles);
    }
    assert.notEqual(styleTris.get("aegean"), styleTris.get("classic"));
    assert.notEqual(styleTris.get("urban"), styleTris.get("classic"));
    assert.notEqual(styleTris.get("anatolia"), styleTris.get("classic"));

    // Verify focused Market stays strictly inside the open stage region (clear of panel & stage bar)
    const framingCheck = await page.evaluate(() => {
      const rect = (q) => document.querySelector(q).getBoundingClientRect();
      const canvas = rect("#game-container canvas");
      const panel = rect(".ws-panel");
      const bar = rect(".ws-stage-bar");
      const { groundProjection } = window.__POT_DEBUG__.getSceneSnapshot();
      const [[x, y], [xx, xy], [zx, zy]] = groundProjection;
      const aspect = canvas.width / canvas.height;
      const scale = aspect * Math.hypot(xx - x, zx - x);
      const up = Math.sqrt(Math.max(0, scale ** 2 - (xy - y) ** 2 - (zy - y) ** 2));
      // Market default position (30, -12), height ~3.7
      const bx = x + 30 * (xx - x) + -12 * (zx - x);
      const by = y + 30 * (xy - y) + -12 * (zy - y);
      const px = canvas.left + bx * canvas.width;
      const pyBase = canvas.top + by * canvas.height;
      const pyTop = canvas.top + (by - 3.7 * up) * canvas.height;
      const sidePanel = panel.height > canvas.height * 0.65;
      const clearPanel = sidePanel ? px < panel.left : pyBase < panel.top + 12;
      const clearBar = pyTop > bar.bottom - 12 || px > bar.right;
      return { px, pyBase, pyTop, panelLeft: panel.left, panelTop: panel.top, barBottom: bar.bottom, sidePanel, clearPanel, clearBar };
    });
    assert.ok(framingCheck.clearPanel, `building clear of panel: ${JSON.stringify(framingCheck)}`);
    assert.ok(framingCheck.clearBar, `building clear of stage bar: ${JSON.stringify(framingCheck)}`);

    // Verify no horizontal overflow inside workshop panel even on 360x800 small phone
    const panelOverflow = await page.evaluate(() => {
      const p = document.querySelector(".ws-panel");
      return p.scrollWidth - p.clientWidth;
    });
    assert.ok(panelOverflow <= 2, `panel horizontal overflow ${panelOverflow}px on ${viewport.width}x${viewport.height}`);

    // Before / After comparison preserves exact camera and restores classic vs draft geometry
    await click('[data-ws="compare"]');
    await page.waitForTimeout(150);
    const beforeCmpSnap = await snap();
    assert.deepEqual(beforeCmpSnap.groundProjection, classicSnap.groundProjection);
    assert.equal(beforeCmpSnap.triangles, classicSnap.triangles, "Before view shows saved classic");
    await click('[data-ws="compare"]');
    await page.waitForTimeout(150);
    const afterCmpSnap = await snap();
    assert.equal(afterCmpSnap.triangles, styleTris.get("anatolia"), "After view restores anatolia draft");

    // Undo / Redo check (clicking anatolia again must NOT create duplicate history)
    await click("[data-ws-style=anatolia]");
    await click('[data-ws="undo"]');
    assert.equal(await page.getAttribute("[data-ws-style=urban]", "aria-pressed"), "true");
    await click('[data-ws="redo"]');
    assert.equal(await page.getAttribute("[data-ws-style=anatolia]", "aria-pressed"), "true");

    // Mobile collapse & orientation change refit check on portrait phone
    if (viewport.width === 390 && viewport.height === 844) {
      await click(".ws-collapse-btn");
      const isCollapsed = await page.evaluate(() =>
        document.querySelector(".ws-panel").classList.contains("is-collapsed"),
      );
      assert.equal(isCollapsed, true);
      await click(".ws-collapse-btn");

      // Rotate portrait -> landscape while workshop stays open; draft and framing survive
      await page.setViewportSize({ width: 844, height: 390 });
      await page.waitForTimeout(180);
      assert.equal(await page.getAttribute("[data-ws-style=anatolia]", "aria-pressed"), "true");
      await page.setViewportSize({ width: 390, height: 844 });
      await page.waitForTimeout(180);
    }

    // Light preview cycle leaves game time/economy frozen
    await click('[data-ws="light"]');
    assert.deepEqual(await read(), before, "economy and game clock stay completely frozen");

    // Unsaved exit confirmation -> stay, then discard
    await click('.ws-footer [data-ws="close"]');
    await page.waitForSelector(".ws-confirm:not([hidden])");
    await click('[data-ws-confirm="stay"]');
    assert.equal(await page.isVisible(".ws-panel"), true);
    await click('.ws-footer [data-ws="close"]');
    await click('[data-ws-confirm="discard"]');
    await page.waitForSelector(".plan-open");
    assert.equal((await read()).arch.style, "classic");

    // Quota failure keeps persistent state untouched & draft open, then retry persists across reload
    await openWorkshop();
    await click("[data-ws-style=aegean]");
    await page.evaluate(() => {
      window.__restoreSetItem = Storage.prototype.setItem;
      Storage.prototype.setItem = () => {
        throw new Error("quota");
      };
    });
    await click('[data-ws="apply"]');
    assert.match(await page.innerText(".ws-status"), /Kaydedilemedi/);
    assert.equal((await read()).arch.style, "classic");
    await page.evaluate(() => {
      Storage.prototype.setItem = window.__restoreSetItem;
    });
    await click('[data-ws="apply"]');
    await page.waitForSelector(".plan-open");
    await page.reload();
    await page.waitForFunction(() => window.__POT_DEBUG__?.getState().hasExistingSave);
    assert.equal((await read()).arch.style, "aegean");
    assert.deepEqual(errors, []);
    await page.close();
    console.log("PASS workshop viewport", viewport, Object.fromEntries(styleTris));
  }

  // 2. Advanced scenario test on desktop (1280x800):
  //    - Full station (Market L8, Office L5, 6 pumps, TIR pump)
  //    - 3-way layout->appearance dialog (apply & switch)
  //    - Batch normal pumps + single pump override + TIR independent + Office L1 vs L5 cladding
  //    - Per-building custom survival on global style change + Apply-to-All count confirmation
  //    - Moved & 90°-rotated buildings + active delivery freeze + click isolation
  //    - 30x classic -> aegean -> urban -> anatolia -> classic leak & perf benchmark
  {
    const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.setDefaultTimeout(20000);

    await page.goto(server.resolvedUrls.local[0] + "?view=3d");
    await page.click(".btn-start");

    // Upgrade station to full showcase: Market L8, Office L5, 6 pumps, TIR pump
    await page.evaluate(() => {
      const s = window.__POT_DEBUG__.getState();
      s.settings.reduceMotion = true;
      s.cash = 50_000_000;
      s.stationExpansion = 4;
      s.officeLevel = 5;
      s.layout3d = undefined;
      s.westSouthUnlocked = true;
      s.rearLandUnlocked = true;
      s.upgrades.pumps = 6;
      s.upgrades.turboNozzle = 8;
      s.investments.heavyTruckBay = 1;
      s.investments.dualSideFueling = 1;
      s.facilities.market = 8;
      s.fuels.benzin = 1200;
      s.fuels.dizel = 1200;
    });
    await page.waitForTimeout(300);

    // Measure 9I.1/classic baseline drawCalls & triangles on fully upgraded station
    const perfBaseline = await page.evaluate(() => {
      const d = window.__POT_DEBUG__.getSceneSnapshot();
      return { drawCalls: d.drawCalls, triangles: d.triangles, geometries: d.geometries, textures: d.textures };
    });

    // Test 3-option layout -> appearance dialog: rotate office 90° in layout editor, click Görünüm, choose Uygula ve geç
    await page.click(".plan-open");
    await page.selectOption(".build-strip:not(.build-place-strip) select", "office");
    await page.click('.build-strip:not(.build-place-strip) [data-action="turn"]');
    await page.waitForTimeout(250);
    await page.click('.build-strip:not(.build-place-strip) [data-action="appearance"]');
    await page.waitForSelector(".build-switch-dialog:not([hidden])");
    assert.equal(await page.locator(".build-switch-actions button").count(), 3);
    await page.click('[data-switch="apply"]');
    await page.waitForSelector(".workshop-root:not([hidden])");
    assert.equal(await page.getAttribute('[data-ws-target="office"]', "aria-selected"), "true");

    // Switch to Yapılar tab and verify batch pumps, individual pumps, TIR, Market L8, Office L5, Price Board
    await page.click('[data-ws-tab="structures"]');
    assert.equal(await page.locator('[data-ws-target="allPumps"]').count(), 1);
    assert.equal(await page.locator('[data-ws-target="freight"]').count(), 1);
    assert.equal(await page.locator('[data-ws-target="office"]').count(), 1);
    assert.equal(await page.locator('[data-ws-target="market"]').count(), 1);
    assert.equal(await page.locator('[data-ws-target="board"]').count(), 1);

    const thumbs = new Map();
    for (const target of ["pump0", "market", "office", "pump1", "freight", "board", "allPumps"]) {
      await page.click('[data-ws-target="' + target + '"]');
      const images = await page.locator('[data-ws-struct-style] img').evaluateAll(imgs => imgs.map(i => i.src));
      assert.equal(images.length, 4, target);
      assert.ok(images.every(src => src.startsWith("data:image/")));
      thumbs.set(target, images[0]);
    }
    assert.notEqual(thumbs.get("pump0"), thumbs.get("market"));
    assert.equal(thumbs.get("pump0"), thumbs.get("allPumps"));
    assert.notEqual(thumbs.get("freight"), thumbs.get("pump0"));

    // Office L5 has cladding part visible
    await page.click('[data-ws-target="office"]');
    assert.equal(await page.locator('.ws-parts-list [data-ws-part="cladding"]').count(), 1);
    await page.click('[data-ws-struct-style="urban"]');

    // Batch set all normal pumps to Aegean, then override Pump 1 to Anatolia and TIR to Urban
    await page.click('[data-ws-target="allPumps"]');
    await page.click('[data-ws-struct-style="aegean"]');
    await page.click('[data-ws-target="pump0"]');
    await page.click('[data-ws-struct-style="anatolia"]');
    await page.click('[data-ws-target="freight"]');
    await page.click('[data-ws-struct-style="urban"]');

    // Set Market main style = anatolia + 2 part overrides -> verify Düzeltme B states
    await page.click('[data-ws-target="market"]');
    await page.click('[data-ws-struct-style="anatolia"]');
    await page.selectOption('.ws-parts-list [data-ws-part="facade"]', "urban");
    await page.selectOption('.ws-parts-list [data-ws-part="awning"]', "anatolia");
    assert.equal(await page.getAttribute('[data-ws-role="detail-badge"]', "data-ws-state"), "custom-both");
    // Inherit main style from station -> keeps 2 custom parts & switches badge to custom-parts!
    await page.click('[data-ws="use-station-style"]');
    assert.equal(await page.getAttribute('[data-ws-role="detail-badge"]', "data-ws-state"), "custom-parts");
    assert.equal(await page.getAttribute('[data-ws="use-station-style"]', "aria-pressed"), "true");
    assert.equal(await page.inputValue('.ws-parts-list [data-ws-part="facade"]'), "urban");
    // Full structure reset clears BOTH style and parts -> station; Undo restores custom parts
    await page.click('[data-ws="reset-structure"]');
    assert.equal(await page.getAttribute('[data-ws-role="detail-badge"]', "data-ws-state"), "station");
    await page.click('[data-ws="undo"]');
    assert.equal(await page.getAttribute('[data-ws-role="detail-badge"]', "data-ws-state"), "custom-parts");

    // Change global style to Aegean -> verify custom overrides are preserved
    await page.click('[data-ws-tab="styles"]');
    await page.click('[data-ws-style="aegean"]');
    await page.click('[data-ws-tab="structures"]');
    await page.click('[data-ws-target="office"]');
    assert.equal(await page.getAttribute('[data-ws-struct-style="urban"]', "aria-pressed"), "true");
    await page.click('[data-ws-target="pump0"]');
    assert.equal(await page.getAttribute('[data-ws-struct-style="anatolia"]', "aria-pressed"), "true");

    // Click isolation: click canvas center while workshop is open -> no customer/delivery card or modal opens
    await page.mouse.click(420, 400);
    await page.waitForTimeout(120);
    const cardsVisible = await page.evaluate(() => ({
      customer: !document.querySelector(".customer-card")?.hidden && Boolean(document.querySelector(".customer-card")),
      delivery: !document.querySelector(".delivery-card")?.hidden && Boolean(document.querySelector(".delivery-card")),
      modal: document.querySelector("#upgrade-modal")?.classList.contains("open") ?? false,
    }));
    assert.equal(cardsVisible.customer, false, "customer card stays closed in workshop");
    assert.equal(cardsVisible.delivery, false, "delivery card stays closed in workshop");
    assert.equal(cardsVisible.modal, false, "upgrade modal stays closed in workshop");

    // Apply-to-all confirmation shows exact affected custom count
    await page.click('[data-ws-tab="styles"]');
    await page.click('[data-ws="apply-all"]');
    await page.waitForSelector(".ws-confirm:not([hidden])");
    const confirmText = await page.innerText('[data-ws-role="confirm-msg"]');
    assert.match(confirmText, /\d+ yapının özel seçimi kaldırılıp/);
    await page.click('[data-ws-confirm="cancel-all"]');

    // 30x Classic -> Aegean -> Urban -> Anatolia -> Classic stress loop in live browser
    await page.click('[data-ws="apply-all"]');
    await page.click('[data-ws-confirm="confirm-all"]');
    const perfBefore30 = await page.evaluate(() => {
      const d = window.__POT_DEBUG__.getSceneSnapshot();
      return { geometries: d.geometries, textures: d.textures };
    });
    for (let i = 0; i < 30; i++) {
      for (const st of ["aegean", "urban", "anatolia", "classic"]) {
        await page.click(`[data-ws-style=${st}]`);
      }
    }
    await page.waitForTimeout(250);
    const perfAfter30 = await page.evaluate(() => {
      const d = window.__POT_DEBUG__.getSceneSnapshot();
      return { drawCalls: d.drawCalls, triangles: d.triangles, geometries: d.geometries, textures: d.textures };
    });
    assert.ok(
      perfAfter30.geometries <= perfBefore30.geometries + 2,
      `no geometry leak after 30x cycles: ${perfBefore30.geometries} -> ${perfAfter30.geometries}`,
    );
    assert.ok(
      perfAfter30.textures <= perfBefore30.textures + 2,
      `no texture leak after 30x cycles: ${perfBefore30.textures} -> ${perfAfter30.textures}`,
    );

    // Apply Anatolia and measure normal gameplay drawCalls & triangles vs Classic baseline
    await page.click('[data-ws-style="anatolia"]');
    await page.click('[data-ws="apply"]');
    await page.waitForSelector(".plan-open");
    await page.waitForTimeout(250);
    const perfAnatolia = await page.evaluate(() => {
      const d = window.__POT_DEBUG__.getSceneSnapshot();
      return { drawCalls: d.drawCalls, triangles: d.triangles, geometries: d.geometries, textures: d.textures };
    });
    const extraDrawCalls = perfAnatolia.drawCalls - perfBaseline.drawCalls;
    const extraTriPct = ((perfAnatolia.triangles - perfBaseline.triangles) / Math.max(1, perfBaseline.triangles)) * 100;
    console.log("PERF classic->anatolia (full L8 station):", {
      perfBaseline,
      perfAnatolia,
      extraDrawCalls,
      extraTriPct: Number(extraTriPct.toFixed(2)),
    });
    assert.ok(extraDrawCalls <= 8, `extra draw calls ${extraDrawCalls} <= 8`);
    assert.ok(extraTriPct <= 10, `extra triangles ${extraTriPct.toFixed(2)}% <= 10%`);

    // Active delivery during workshop: trigger low fuel auto-tanker, enter workshop, confirm freeze & preservation
    await page.evaluate(() => {
      const s = window.__POT_DEBUG__.getState();
      s.upgrades.autoTanker = 1;
      s.fuels.benzin = 5;
      s.fuels.dizel = 5;
    });
    await page.waitForFunction(() => window.__POT_DEBUG__.getSceneSnapshot().trucks[0] === true, { timeout: 8000 });
    await page.click(".plan-open");
    await page.click('.build-strip:not(.build-place-strip) [data-action="appearance"]');
    await page.waitForSelector(".workshop-root:not([hidden])");
    const duringDeliveryStart = await page.evaluate(() => {
      const s = window.__POT_DEBUG__.getState();
      const d = window.__POT_DEBUG__.getSceneSnapshot();
      return { playTime: s.stats.playTimeSec, cash: s.cash, fuelProgress: d.logistics?.fuel?.progress ?? 0, truckActive: d.trucks[0] };
    });
    await page.waitForTimeout(400);
    const duringDeliveryLater = await page.evaluate(() => {
      const s = window.__POT_DEBUG__.getState();
      const d = window.__POT_DEBUG__.getSceneSnapshot();
      return { playTime: s.stats.playTimeSec, cash: s.cash, fuelProgress: d.logistics?.fuel?.progress ?? 0, truckActive: d.trucks[0] };
    });
    assert.deepEqual(duringDeliveryLater, duringDeliveryStart, "active delivery and simulation freeze cleanly inside workshop");
    await page.click('.ws-footer [data-ws="close"]');
    await page.waitForSelector(".plan-open");

    // 9I.3-B Cafe end-to-end: unowned hidden -> owned + moved/rotated 90° -> custom awning -> Before/After -> Undo/Redo -> Apply & reload
    await page.evaluate(() => {
      const s = window.__POT_DEBUG__.getState();
      s.facilities.highwayCafe = 0;
    });
    await page.waitForTimeout(120);
    await page.click(".plan-open");
    await page.click('.build-strip:not(.build-place-strip) [data-action="appearance"]');
    await page.waitForSelector(".workshop-root:not([hidden])");
    await page.click('[data-ws-tab="structures"]');
    assert.equal(
      await page.locator('[data-ws-target="highwayCafe"]').count(),
      0,
      "unowned highwayCafe must not appear in workshop structure list",
    );
    await page.click('.ws-footer [data-ws="close"]');
    await page.waitForSelector(".plan-open");

    // Unlock cafe L5 + rotate 90° in layout moves
    await page.evaluate(() => {
      const s = window.__POT_DEBUG__.getState();
      s.facilities.highwayCafe = 5;
      if (!s.layout3d) s.layout3d = { current: { moves: {}, paint: {} }, templates: [] };
      s.layout3d.current.moves.highwayCafe = [34, 4, 1];
    });
    await page.waitForTimeout(180);
    await page.click(".plan-open");
    await page.click('.build-strip:not(.build-place-strip) [data-action="appearance"]');
    await page.waitForSelector(".workshop-root:not([hidden])");
    await page.click('[data-ws-tab="structures"]');
    await page.waitForSelector('[data-ws-target="highwayCafe"]');
    await page.click('[data-ws-target="highwayCafe"]');
    assert.match(await page.innerText('[data-ws-role="detail-title"]'), /Otoyol Kafe • Seviye 5/);
    await page.selectOption('.ws-parts-list select[data-ws-part="awning"]', "aegean");
    assert.equal(await page.getAttribute('[data-ws-role="detail-badge"]', "data-ws-state"), "custom-parts");
    // Before/After & Undo/Redo on cafe awning
    await page.click('[data-ws="compare"]');
    assert.equal(await page.getAttribute('[data-ws="compare"]', "aria-pressed"), "true");
    await page.click('[data-ws="compare"]');
    await page.click('[data-ws="undo"]');
    assert.equal(await page.inputValue('.ws-parts-list select[data-ws-part="awning"]'), "auto");
    await page.click('[data-ws="redo"]');
    assert.equal(await page.inputValue('.ws-parts-list select[data-ws-part="awning"]'), "aegean");
    await page.click('[data-ws="apply"]');
    await page.waitForSelector(".plan-open");
    await page.reload({ waitUntil: "domcontentloaded" });
    await page.waitForFunction(() => window.__POT_DEBUG__?.getState().hasExistingSave);
    const reloadedCafeAwning = await page.evaluate(
      () => window.__POT_DEBUG__.getState().architecture.partOverrides?.highwayCafe?.awning,
    );
    assert.equal(reloadedCafeAwning, "aegean", "highwayCafe custom awning persists across reload");

    // 9I.3-F Full 14-facility (all 24 targets active) benchmark, kit budget, Motel L2 vs L5 balcony gating, mixed station reload & 30x stress
    await page.click(".btn-start");
    await page.waitForSelector(".plan-open");
    await page.evaluate(() => {
      const s = window.__POT_DEBUG__.getState();
      s.stationExpansion = 4;
      s.officeLevel = 5;
      s.eastWingUnlocked = true;
      s.rearLandUnlocked = true;
      s.layout3d = undefined;
      s.westSouthUnlocked = true;
      s.upgrades.pumps = 6;
      s.upgrades.tankCapacity = 5;
      s.upgrades.autoTanker = 1;
      s.upgrades.parkingLot = 5;
      s.upgrades.airWater = 3;
      s.investments.heavyTruckBay = 1;
      s.investments.megaReserve = 1;
      s.facilities.market = 8;
      s.facilities.highwayCafe = 8;
      s.facilities.carWash = 8;
      s.facilities.tireService = 8;
      s.facilities.evCharger = 8;
      s.hospitality.diner = 5;
      s.hospitality.motel = 2; // first test L2 (no balcony)
      s.hospitality.helipad = 3;
      s.rearFacilities.fuelSilo = 5;
      s.rearFacilities.driverRest = 5;
      s.rearFacilities.detailGarage = 5;
      s.rearFacilities.greenPark = 5;
      s.architecture = { version: 1, style: "classic", overrides: {}, presets: [] };
    });
    await page.waitForTimeout(350);

    // Measure Classic baseline on FULL 24-target station
    const readFullSnap = () =>
      page.evaluate(() => {
        const d = window.__POT_DEBUG__.getSceneSnapshot();
        return {
          drawCalls: d.drawCalls,
          triangles: d.triangles,
          geometries: d.geometries,
          textures: d.textures,
          kit: d.kit || null,
        };
      });

    // Discarding layout changes should keep the selected structure for styling.
    await page.click(".plan-open");
    await page.selectOption(".build-strip:not(.build-place-strip) select", "carWash");
    await page.click('.build-strip:not(.build-place-strip) [data-action="turn"]');
    await page.click('.build-strip:not(.build-place-strip) [data-action="appearance"]');
    await page.click('[data-switch="discard"]');
    await page.waitForSelector('[data-ws-target="carWash"][aria-selected="true"]');
    await page.click('.ws-footer [data-ws="close"]');

    // Test Motel L2 hides balcony select
    await page.click(".plan-open");
    await page.selectOption(".build-strip:not(.build-place-strip) select", "carWash");
    await page.click('.build-strip:not(.build-place-strip) [data-action="appearance"]');
    await page.waitForSelector(".workshop-root:not([hidden])");
    assert.equal(await page.getAttribute('[data-ws-target="carWash"]', "aria-selected"), "true");
    assert.equal(await page.getAttribute('[data-ws-tab="structures"]', "aria-selected"), "true");
    // All 6 categories and 24 targets (+ allPumps = 25 rows) must be visible!
    assert.equal(await page.locator(".ws-struct-group").count(), 6, "all 6 categories visible on full station");
    assert.equal(await page.locator("[data-ws-target]").count(), 25, "all 24 targets + allPumps visible");
    await page.click('[data-ws-target="motel"]');
    assert.equal(
      await page.locator('.ws-parts-list select[data-ws-part="balcony"]').count(),
      0,
      "Motel L2 must hide balcony control",
    );
    await page.click('.ws-footer [data-ws="close"]');
    await page.waitForSelector(".plan-open");

    // Upgrade Motel to L5 and measure Classic vs Aegean / Urban / Anatolia on FULL 24-target station
    await page.evaluate(() => {
      const s = window.__POT_DEBUG__.getState();
      s.hospitality.motel = 5;
    });
    await page.waitForTimeout(300);
    const fullClassic = await readFullSnap();

    const fullPerf = { classic: fullClassic };
    for (const st of ["aegean", "urban", "anatolia"]) {
      await page.click(".plan-open");
      await page.click('.build-strip:not(.build-place-strip) [data-action="appearance"]');
      await page.waitForSelector(".workshop-root:not([hidden])");
      await page.click(`[data-ws-style="${st}"]`);
      await page.click('[data-ws="apply"]');
      await page.waitForSelector(".plan-open");
      await page.waitForTimeout(300);
      fullPerf[st] = await readFullSnap();
      const dCalls = fullPerf[st].drawCalls - fullClassic.drawCalls;
      const dTriPct = ((fullPerf[st].triangles - fullClassic.triangles) / Math.max(1, fullClassic.triangles)) * 100;
      assert.ok(dCalls <= 8, `full 14-facility ${st} extra drawCalls ${dCalls} <= 8`);
      assert.ok(dTriPct <= 10, `full 14-facility ${st} extra triangles ${dTriPct.toFixed(2)}% <= 10%`);
    }
    console.log("PERF FULL 24-TARGET STATION (all 14 facilities max):", {
      classic: { dc: fullPerf.classic.drawCalls, tri: fullPerf.classic.triangles, geo: fullPerf.classic.geometries, tex: fullPerf.classic.textures },
      aegean: { dc: fullPerf.aegean.drawCalls, tri: fullPerf.aegean.triangles, geo: fullPerf.aegean.geometries, tex: fullPerf.aegean.textures },
      urban: { dc: fullPerf.urban.drawCalls, tri: fullPerf.urban.triangles, geo: fullPerf.urban.geometries, tex: fullPerf.urban.textures },
      anatolia: { dc: fullPerf.anatolia.drawCalls, tri: fullPerf.anatolia.triangles, geo: fullPerf.anatolia.geometries, tex: fullPerf.anatolia.textures },
    });

    // Verify Motel L5 shows balcony + mixed station (Aegean global + Anadolu diner + Kent evCharger + Klasik carWash + Anadolu motel balcony) + 30x full cycle
    await page.click(".plan-open");
    await page.click('.build-strip:not(.build-place-strip) [data-action="appearance"]');
    await page.waitForSelector(".workshop-root:not([hidden])");
    const fullBefore30 = await readFullSnap();
    for (let i = 0; i < 30; i++) {
      for (const st of ["aegean", "urban", "anatolia", "classic"]) {
        await page.click(`[data-ws-style="${st}"]`);
      }
    }
    await page.waitForTimeout(250);
    const fullAfter30 = await readFullSnap();
    assert.ok(
      fullAfter30.geometries <= fullBefore30.geometries + 2,
      `full 24-target 30x no geometry leak: ${fullBefore30.geometries} -> ${fullAfter30.geometries}`,
    );
    assert.ok(
      fullAfter30.textures <= fullBefore30.textures + 2,
      `full 24-target 30x no texture leak: ${fullBefore30.textures} -> ${fullAfter30.textures}`,
    );

    // Apply mixed station & verify persistence across reload
    await page.click('[data-ws-style="aegean"]');
    await page.click('[data-ws-tab="structures"]');
    await page.click('[data-ws-target="motel"]');
    assert.equal(
      await page.locator('.ws-parts-list select[data-ws-part="balcony"]').count(),
      1,
      "Motel L5 must show balcony control",
    );
    await page.selectOption('.ws-parts-list select[data-ws-part="balcony"]', "anatolia");
    await page.click('[data-ws-target="diner"]');
    await page.click('[data-ws-struct-style="anatolia"]');
    await page.click('[data-ws-target="evCharger"]');
    await page.click('[data-ws-struct-style="urban"]');
    await page.click('[data-ws-target="carWash"]');
    await page.click('[data-ws-struct-style="classic"]');
    await page.click('[data-ws="apply"]');
    await page.waitForSelector(".plan-open");

    await page.reload({ waitUntil: "domcontentloaded" });
    await page.waitForFunction(() => window.__POT_DEBUG__?.getState().hasExistingSave);
    const reloadedMixed = await page.evaluate(() => window.__POT_DEBUG__.getState().architecture);
    assert.equal(reloadedMixed.style, "aegean");
    assert.equal(reloadedMixed.overrides.diner, "anatolia");
    assert.equal(reloadedMixed.overrides.evCharger, "urban");
    assert.equal(reloadedMixed.overrides.carWash, "classic");
    assert.equal(reloadedMixed.partOverrides?.motel?.balcony, "anatolia");

    assert.deepEqual(errors, []);
    await page.close();
    console.log("PASS workshop advanced + full 14-facility 9I.3-F + active delivery freeze + 30x stress + perf budget");
  }
} finally {
  await browser.close();
  await server.close();
}
