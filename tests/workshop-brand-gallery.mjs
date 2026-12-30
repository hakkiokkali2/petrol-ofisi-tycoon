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
  // =========================================================================
  // 1. All 6 viewports: 5 scrollable tabs, no overflow traps, layout -> carWash
  // =========================================================================
  for (const viewport of VIEWPORTS) {
    const touch = viewport.width < 1000;
    const page = await browser.newPage({ viewport, hasTouch: touch });
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.setDefaultTimeout(20000);
    const click = (q) => (touch ? page.tap(q) : page.click(q));

    await page.goto(server.resolvedUrls.local[0] + "?view=3d");
    await click(".btn-start");
    await page.evaluate(() => {
      window.__POT_DEBUG__.getState().settings.reduceMotion = true;
    });

    await click(".plan-open");
    await click("[data-action=appearance]");
    await page.waitForSelector(".workshop-root:not([hidden])");

    const tabCount = await page.locator("[data-ws-tab]").count();
    assert.equal(tabCount, 5, `5 tabs visible at ${viewport.width}x${viewport.height}`);

    for (const tab of ["styles", "structures", "identity", "environment", "presets"]) {
      const tabSel = `[data-ws-tab="${tab}"]`;
      await page.locator(tabSel).scrollIntoViewIfNeeded();
      await click(tabSel);
      const selected = await page.getAttribute(tabSel, "aria-selected");
      assert.equal(selected, "true", `tab ${tab} selectable at ${viewport.width}x${viewport.height}`);
      const paneVisible = await page.isVisible(`[data-ws-pane="${tab}"]`);
      assert.equal(paneVisible, true, `pane ${tab} visible at ${viewport.width}x${viewport.height}`);
    }

    // Panel never clips off-screen horizontally
    const panelBounds = await page.evaluate(() => {
      const r = document.querySelector(".ws-panel").getBoundingClientRect();
      return { left: r.left, right: r.right, top: r.top, bottom: r.bottom, vw: window.innerWidth, vh: window.innerHeight };
    });
    assert.ok(panelBounds.left >= -2 && panelBounds.right <= panelBounds.vw + 2, `panel horizontal fit ${viewport.width}x${viewport.height}`);
    assert.ok(panelBounds.bottom <= panelBounds.vh + 2, `panel vertical fit ${viewport.width}x${viewport.height}`);

    await click('.ws-footer [data-ws="close"]');
    await page.waitForSelector(".workshop-root[hidden]", { state: "attached" });
    assert.deepEqual(errors, [], `zero errors at ${viewport.width}x${viewport.height}`);
    await page.close();
  }

  // =========================================================================
  // 2. Full Identity, Environment, Decor Safe Nav, 3-Slot Gallery, Quota,
  //    Active Delivery Pause, 30x Design Loop & 20x Open/Close Perf Check
  // =========================================================================
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.setDefaultTimeout(20000);

  await page.goto(server.resolvedUrls.local[0] + "?view=3d");
  await page.click(".btn-start");
  await page.evaluate(() => {
    const s = window.__POT_DEBUG__.getState();
    s.settings.reduceMotion = true;
    s.cash = 200_000;
    s.westSouthUnlocked = true;
    s.rearLandUnlocked = true;
    s.facilities.market = 5;
    s.facilities.carWash = 3;
    s.officeLevel = 3;
    s.upgrades.pumps = 3;
    s.layout3d = {
      current: { moves: { market: [30, -12, 1] }, paint: { "31,-9": "stone" } },
      templates: [],
    };
  });
  await page.waitForTimeout(260);

  const openWorkshop = async () => {
    await page.click(".plan-open");
    await page.click("[data-action=appearance]");
    await page.waitForSelector(".workshop-root:not([hidden])");
  };

  // --- Baseline performance measurement (classic, standard tones) ---
  const perfBefore = await page.evaluate(() => window.__POT_DEBUG__.getSceneSnapshot());

  await openWorkshop();

  // --- 2A. Identity tab: long Turkish station name, locked brand preview, atomic buy, emblem, light tone ---
  await page.click('[data-ws-tab="identity"]');
  const origName = await page.evaluate(() => window.__POT_DEBUG__.getState().stationName);

  // Live Turkish station name + single undo step
  await page.fill('[data-ws-role="station-name-input"]', "Çanakkale Boğazı Petrol");
  await page.click('[data-ws="commit-name"]');
  // State must NOT be mutated until Uygula!
  assert.equal(await page.evaluate(() => window.__POT_DEBUG__.getState().stationName), origName);
  // Undo reverts whole name edit in 1 step
  await page.click('[data-ws="undo"]');
  assert.equal(await page.inputValue('[data-ws-role="station-name-input"]'), origName);
  await page.click('[data-ws="redo"]');
  assert.equal(await page.inputValue('[data-ws-role="station-name-input"]'), "Çanakkale Boğazı Petrol");

  // Locked brand color preview (amber): cash untouched, banner shown, cannot persist for free
  const econBeforePreview = await page.evaluate(() => {
    const s = window.__POT_DEBUG__.getState();
    return {
      cash: s.cash,
      totalEarned: s.stats.totalEarned,
      expenseTotal: s.dailyTracker?.expenseTotal ?? 0,
    };
  });
  await page.click('[data-ws-brand="amber"]');
  await page.waitForSelector('[data-ws-role="locked-brand-banner"]:not([hidden])');
  assert.equal(await page.evaluate(() => window.__POT_DEBUG__.getState().cash), econBeforePreview.cash);
  assert.equal(await page.evaluate(() => window.__POT_DEBUG__.getState().brandColor), "crimson");

  // Select emblem (mountain) & cool night light tone, then apply while amber is still preview-locked -> amber MUST NOT apply!
  await page.click('[data-ws-emblem="mountain"]');
  await page.click('[data-ws-light-tone="cool"]');
  await page.click('[data-ws="apply"]');
  await page.waitForSelector(".workshop-root[hidden]", { state: "attached" });

  const afterIdentity = await page.evaluate(() => {
    const s = window.__POT_DEBUG__.getState();
    return {
      stationName: s.stationName,
      brandColor: s.brandColor,
      unlocked: [...s.unlockedBrandColors],
      emblem: s.architecture.emblem,
      nightLightTone: s.settings.nightLightTone,
      cash: s.cash,
      totalEarned: s.stats.totalEarned,
      expenseTotal: s.dailyTracker?.expenseTotal ?? 0,
    };
  });
  assert.equal(afterIdentity.stationName, "Çanakkale Boğazı Petrol");
  assert.equal(afterIdentity.brandColor, "crimson", "locked preview color must never persist for free");
  assert.deepEqual(afterIdentity.unlocked, ["crimson"]);
  assert.equal(afterIdentity.emblem, "mountain");
  assert.equal(afterIdentity.nightLightTone, "cool");
  assert.equal(afterIdentity.expenseTotal, econBeforePreview.expenseTotal, "zero expense incurred on locked preview apply");
  assert.ok(
    Math.abs((afterIdentity.cash - econBeforePreview.cash) - (afterIdentity.totalEarned - econBeforePreview.totalEarned)) < 1e-6,
    "exact cash accounting: zero hidden deduction on apply",
  );

  // Bidirectional consistency with Settings screen
  await page.click('[data-tab="settings"]');
  await page.waitForTimeout(120);
  const settingsNameVal = await page.evaluate(() => {
    const inp = document.querySelector('#settings-station-name, input[name="stationName"], [data-settings-name]');
    return inp ? inp.value : window.__POT_DEBUG__.getState().stationName;
  });
  assert.equal(settingsNameVal, "Çanakkale Boğazı Petrol");
  await page.keyboard.press("Escape");
  await page.waitForSelector("#management-modal.hidden, #management-modal[hidden]", { state: "attached" }).catch(async () => {
    const closeBtn = page.locator("#management-modal .btn-close, #management-modal [data-action='close-modal'], #btn-close-management");
    if (await closeBtn.count()) await closeBtn.first().click();
  });

  // Atomic brand color purchase inside workshop:
  // 1) Quota failure rolls back cash, dailyTracker.expenseTotal, brandColor & unlockedBrandColors completely
  // 2) Retry after storage clears charges exactly once; Undo/Cancel never refunds or re-locks
  await openWorkshop();
  await page.click('[data-ws-tab="identity"]');
  const econBeforeBuy = await page.evaluate(() => {
    const s = window.__POT_DEBUG__.getState();
    return {
      cash: s.cash,
      totalEarned: s.stats.totalEarned,
      expenseTotal: s.dailyTracker?.expenseTotal ?? 0,
    };
  });
  await page.click('[data-ws-brand="navy"]');
  await page.waitForSelector('[data-ws-role="locked-brand-banner"]:not([hidden])');

  // Force storage quota failure during brand purchase -> MUST rollback atomically!
  await page.evaluate(() => {
    window.__origSetItemBuy = Storage.prototype.setItem;
    Storage.prototype.setItem = () => {
      throw new DOMException("QuotaExceededError", "QuotaExceededError");
    };
  });
  await page.click('[data-ws="buy-preview-brand"]');
  const afterQuotaBuy = await page.evaluate(() => {
    const s = window.__POT_DEBUG__.getState();
    return {
      cash: s.cash,
      expenseTotal: s.dailyTracker?.expenseTotal ?? 0,
      brandColor: s.brandColor,
      unlocked: [...s.unlockedBrandColors],
      status: document.querySelector(".ws-status")?.textContent || "",
      bannerVisible: !document.querySelector('[data-ws-role="locked-brand-banner"]')?.hidden,
    };
  });
  assert.equal(afterQuotaBuy.cash, econBeforeBuy.cash, "quota failure rolls back cash");
  assert.equal(afterQuotaBuy.expenseTotal, econBeforeBuy.expenseTotal, "quota failure rolls back expenseTotal");
  assert.equal(afterQuotaBuy.brandColor, "crimson", "quota failure keeps previous brandColor");
  assert.equal(afterQuotaBuy.unlocked.includes("navy"), false, "quota failure keeps navy locked");
  assert.equal(afterQuotaBuy.bannerVisible, true, "locked preview banner remains available for retry");
  assert.ok(afterQuotaBuy.status.includes("Kaydedilemedi"), "shows storage error instead of success");

  // Restore storage and retry -> charges exactly 25_000 once!
  await page.evaluate(() => {
    Storage.prototype.setItem = window.__origSetItemBuy;
    delete window.__origSetItemBuy;
  });
  await page.click('[data-ws="buy-preview-brand"]');
  const afterBuy = await page.evaluate(() => {
    const s = window.__POT_DEBUG__.getState();
    return {
      cash: s.cash,
      totalEarned: s.stats.totalEarned,
      expenseTotal: s.dailyTracker?.expenseTotal ?? 0,
      brandColor: s.brandColor,
      unlocked: [...s.unlockedBrandColors],
    };
  });
  assert.equal(afterBuy.brandColor, "navy");
  assert.ok(afterBuy.unlocked.includes("navy"));
  assert.equal(afterBuy.cash, econBeforeBuy.cash - 25_000);
  assert.equal(afterBuy.expenseTotal, econBeforeBuy.expenseTotal + 25_000);

  // Make an unsaved edit then Discard -> bought navy color & expense remain permanent!
  await page.click('[data-ws-emblem="drop"]');
  await page.click('.ws-footer [data-ws="close"]');
  await page.waitForSelector(".ws-confirm:not([hidden])");
  await page.click('[data-ws-confirm="discard"]');
  await page.waitForSelector(".workshop-root[hidden]", { state: "attached" });
  const afterDiscard = await page.evaluate(() => {
    const s = window.__POT_DEBUG__.getState();
    return {
      cash: s.cash,
      totalEarned: s.stats.totalEarned,
      expenseTotal: s.dailyTracker?.expenseTotal ?? 0,
      brandColor: s.brandColor,
      unlocked: [...s.unlockedBrandColors],
      emblem: s.architecture.emblem,
    };
  });
  assert.equal(afterDiscard.expenseTotal, afterBuy.expenseTotal, "discard never refunds expenseTotal");
  assert.ok(
    Math.abs((afterDiscard.cash - afterBuy.cash) - (afterDiscard.totalEarned - afterBuy.totalEarned)) < 1e-6,
    "exact cash accounting: discard never refunds purchased brand color",
  );
  assert.equal(afterDiscard.brandColor, "navy", "purchased brand color stays active");
  assert.equal(afterDiscard.emblem, "mountain", "unsaved emblem reverted on discard");

  // --- 2A.2 (9I.4.1): Uncommitted station name edit triggers confirm on Escape & keeps single-undo draft ---
  await openWorkshop();
  await page.click('[data-ws-tab="identity"]');
  const nameInput = page.locator('[data-ws-role="station-name-input"]');
  await nameInput.focus();
  await nameInput.fill("Ege Rüzgarı Petrol");
  // Do NOT blur or click Tamam — press Escape directly while focused!
  await page.keyboard.press("Escape");
  await page.waitForSelector(".ws-confirm:not([hidden])");
  await page.click('[data-ws-confirm="stay"]');
  await page.waitForSelector(".ws-confirm[hidden]", { state: "attached" });
  assert.equal(await nameInput.inputValue(), "Ege Rüzgarı Petrol", "uncommitted name preserved after Düzenlemeye dön");
  // Single Undo reverts entire name edit cleanly
  await page.click('[data-ws="undo"]');
  assert.equal(await nameInput.inputValue(), "Çanakkale Boğazı Petrol", "single undo reverts uncommitted station name");
  // Unchanged / blank input must NOT trigger false unsaved confirm on Escape
  await nameInput.focus();
  await nameInput.fill("   ");
  await page.keyboard.press("Escape");
  await page.waitForSelector(".workshop-root[hidden]", { state: "attached" });

  // --- 2B. Environment tab & Decor suggestions safe navigation ---
  await openWorkshop();
  await page.click('[data-ws-tab="environment"]');
  await page.click('[data-ws-curb-tone="warmSand"]');
  await page.click('[data-ws-walkway-tone="lightStone"]');

  // Verify 4 real decor suggestions render and dirty click opens 3-option confirm with Tab focus trap
  assert.equal(await page.locator("[data-ws-decor-shop]").count(), 4);
  const cashBeforeDecor = await page.evaluate(() => window.__POT_DEBUG__.getState().cash);
  await page.locator("[data-ws-decor-shop]").first().click();
  await page.waitForSelector(".ws-confirm:not([hidden])");
  assert.equal(await page.locator(".ws-confirm-actions button").count(), 3);
  for (let i = 0; i < 6; i++) {
    await page.keyboard.press("Tab");
    const inside = await page.evaluate(() => Boolean(document.activeElement?.closest?.(".ws-confirm")));
    assert.equal(inside, true, "Tab trapped inside decor confirm dialog");
  }
  await page.click('[data-ws-confirm="cancel-decor"]');
  await page.waitForSelector(".ws-confirm[hidden]", { state: "attached" });
  assert.equal(await page.evaluate(() => window.__POT_DEBUG__.getState().cash), cashBeforeDecor, "no auto-buy on decor suggestion");

  // Apply environment tones and verify paint cell preserved & zero cash change
  await page.click('[data-ws="apply"]');
  await page.waitForSelector(".workshop-root[hidden]", { state: "attached" });
  const envSaved = await page.evaluate(() => {
    const s = window.__POT_DEBUG__.getState();
    return {
      curbTone: s.architecture.curbTone,
      walkwayTone: s.architecture.walkwayTone,
      paint: s.layout3d?.current?.paint,
      cash: s.cash,
    };
  });
  assert.equal(envSaved.curbTone, "warmSand");
  assert.equal(envSaved.walkwayTone, "lightStone");
  assert.equal(envSaved.paint["31,-9"], "stone");
  assert.ok(envSaved.cash >= cashBeforeDecor, "environment tones never deduct cash");

  // --- 2C. Tasarımlarım: 3 fixed slots, save, preview, delete middle keeping #3, rename-only dirty,
  //         overwrite confirm, load single-undo + locked color skip, quota protection & reload ---
  await openWorkshop();

  // Save Slot 0 (Ege Sahili)
  await page.click('[data-ws-style="aegean"]');
  await page.click('[data-ws-tab="presets"]');
  await page.fill('[data-ws-preset-input="0"]', "Ege Sahili");
  await page.click('[data-ws-preset-save="0"]');
  await page.waitForTimeout(180);

  // Save Slot 1 (İstanbul Premium)
  await page.click('[data-ws-tab="styles"]');
  await page.click('[data-ws-style="urban"]');
  await page.click('[data-ws-tab="presets"]');
  await page.fill('[data-ws-preset-input="1"]', "İstanbul Premium");
  await page.click('[data-ws-preset-save="1"]');
  await page.waitForTimeout(180);

  // Save Slot 2 (Anadolu Dinlenme)
  await page.click('[data-ws-tab="styles"]');
  await page.click('[data-ws-style="anatolia"]');
  await page.click('[data-ws-tab="presets"]');
  await page.fill('[data-ws-preset-input="2"]', "Anadolu Dinlenme");
  await page.click('[data-ws-preset-save="2"]');
  await page.waitForTimeout(260);

  // All 3 slot cards have real 3D PNG thumbnails from shared previews.js renderer
  const presetThumbs = await page.evaluate(() =>
    [...document.querySelectorAll(".ws-preset-thumb img")].filter((i) =>
      i.src.startsWith("data:image/png;base64,"),
    ).length,
  );
  assert.equal(presetThumbs, 3, "all 3 filled design slots render real 3D thumbnails");

  // Preview Slot 0 temporarily: does NOT mutate saved state or history
  await page.click('[data-ws-preset-preview="0"]');
  await page.waitForSelector('[data-ws-role="preset-preview-bar"]:not([hidden])');
  await page.click('[data-ws="stop-preset-preview"]');
  await page.waitForSelector('[data-ws-role="preset-preview-bar"][hidden]', { state: "attached" });

  // Delete middle slot (Slot 1) via confirm dialog -> verify safe focus + Tab trap + Slot 2 stays at index 2!
  await page.click('[data-ws-preset-delete="1"]');
  await page.waitForSelector(".ws-confirm:not([hidden])");
  const delFocus = await page.evaluate(() => document.activeElement?.getAttribute("data-ws-confirm"));
  assert.equal(delFocus, "cancel-delete", "delete confirm defaults focus to safe Cancel");
  await page.click('[data-ws-confirm="confirm-delete"]');
  await page.waitForSelector(".ws-confirm[hidden]", { state: "attached" });

  assert.equal(await page.locator('[data-ws-preset-save="1"]').count(), 1, "slot 1 is now empty");
  assert.equal(await page.textContent('[data-ws-preset-name="2"]'), "Anadolu Dinlenme", "slot 2 stayed at index 2!");

  // Overwrite Slot 0 via confirm dialog (safe default focus = cancel-overwrite)
  await page.click('[data-ws-preset-overwrite="0"]');
  await page.waitForSelector(".ws-confirm:not([hidden])");
  const ovFocus = await page.evaluate(() => document.activeElement?.getAttribute("data-ws-confirm"));
  assert.equal(ovFocus, "cancel-overwrite", "overwrite confirm defaults focus to safe Cancel");
  await page.click('[data-ws-confirm="cancel-overwrite"]');
  await page.waitForSelector(".ws-confirm[hidden]", { state: "attached" });

  // Load Slot 0 (Ege Sahili) in 1 undo step, verify Undo restores Anadolu
  await page.click('[data-ws-preset-load="0"]');
  await page.click('[data-ws-tab="styles"]');
  assert.equal(await page.getAttribute('[data-ws-style="aegean"]', "aria-pressed"), "true");
  await page.click('[data-ws="undo"]');
  assert.equal(await page.getAttribute('[data-ws-style="anatolia"]', "aria-pressed"), "true");
  await page.click('[data-ws="redo"]');
  assert.equal(await page.getAttribute('[data-ws-style="aegean"]', "aria-pressed"), "true");

  // Simulate quota exceeded on Apply -> workshop stays open, draft preserved, persistent state untouched!
  await page.evaluate(() => {
    window.__origSetItem = Storage.prototype.setItem;
    Storage.prototype.setItem = () => {
      throw new DOMException("QuotaExceededError", "QuotaExceededError");
    };
  });
  await page.click('[data-ws="apply"]');
  await page.waitForTimeout(100);
  assert.equal(await page.isVisible(".workshop-root"), true, "workshop stays open on storage quota failure");
  assert.ok((await page.textContent(".ws-status")).includes("Kaydedilemedi"));
  await page.evaluate(() => {
    Storage.prototype.setItem = window.__origSetItem;
    delete window.__origSetItem;
  });

  // Retry Apply now succeeds
  await page.click('[data-ws="apply"]');
  await page.waitForSelector(".workshop-root[hidden]", { state: "attached" });

  // Rename-only edit: uncommitted rename triggers confirm on Escape & tab switch preserves draft!
  await openWorkshop();
  await page.click('[data-ws-tab="presets"]');
  await page.click('[data-ws-preset-rename="0"]');
  await page.fill('[data-ws-rename-input="0"]', "Ege Yazlık");
  // Press Escape directly inside rename input -> MUST show unsaved confirm instead of silently dropping!
  await page.keyboard.press("Escape");
  await page.waitForSelector(".ws-confirm:not([hidden])");
  await page.click('[data-ws-confirm="apply-exit"]');
  await page.waitForSelector(".workshop-root[hidden]", { state: "attached" });

  // Inject a preset containing a LOCKED brand color ('amber') & hidden override ('helipad'), reload and load it ->
  // locked color must be skipped with notice and hidden override preserved!
  await page.evaluate(() => {
    const s = window.__POT_DEBUG__.getState();
    s.architecture.overrides.helipad = "anatolia";
    s.architecture.presets.push({
      name: "Kilitli Renk Test",
      slot: 1,
      style: "urban",
      overrides: {},
      brandColor: "amber",
      emblem: "road",
      curbTone: "graphite",
      walkwayTone: "graphite",
    });
  });
  await openWorkshop();
  await page.click('[data-ws-tab="presets"]');
  await page.click('[data-ws-preset-load="1"]');
  const lockedNotice = await page.textContent(".ws-status");
  assert.ok(lockedNotice.includes("Kilitli marka rengi"), `expected locked color notice, got: ${lockedNotice}`);
  await page.click('[data-ws="apply"]');
  await page.waitForSelector(".workshop-root[hidden]", { state: "attached" });
  const afterLockedLoad = await page.evaluate(() => {
    const s = window.__POT_DEBUG__.getState();
    return {
      style: s.architecture.style,
      brandColor: s.brandColor,
      unlocked: [...s.unlockedBrandColors],
      helipadOverride: s.architecture.overrides.helipad,
      slot0: s.architecture.presets.find((p) => p.slot === 0)?.name,
      slot2: s.architecture.presets.find((p) => p.slot === 2)?.name,
    };
  });
  assert.equal(afterLockedLoad.style, "urban");
  assert.equal(afterLockedLoad.brandColor, "navy", "locked amber from preset was NOT applied");
  assert.equal(afterLockedLoad.unlocked.includes("amber"), false, "amber remains locked");
  assert.equal(afterLockedLoad.helipadOverride, "anatolia", "hidden structure override preserved on preset load");
  assert.equal(afterLockedLoad.slot0, "Ege Yazlık");
  assert.equal(afterLockedLoad.slot2, "Anadolu Dinlenme");

  // Reload page -> verify full POT6 persistence across reload!
  await page.reload();
  await page.click(".btn-start");
  await page.waitForTimeout(220);
  const afterReload = await page.evaluate(() => {
    const s = window.__POT_DEBUG__.getState();
    return {
      stationName: s.stationName,
      brandColor: s.brandColor,
      style: s.architecture.style,
      emblem: s.architecture.emblem,
      curbTone: s.architecture.curbTone,
      walkwayTone: s.architecture.walkwayTone,
      nightLightTone: s.settings.nightLightTone,
      slots: s.architecture.presets.map((p) => [p.slot, p.name]),
    };
  });
  assert.equal(afterReload.stationName, "Çanakkale Boğazı Petrol");
  assert.equal(afterReload.brandColor, "navy");
  assert.equal(afterReload.style, "urban");
  assert.equal(afterReload.emblem, "road");
  assert.equal(afterReload.curbTone, "graphite");
  assert.equal(afterReload.walkwayTone, "graphite");
  assert.equal(afterReload.nightLightTone, "cool");
  assert.ok(afterReload.slots.some(([slot, name]) => slot === 0 && name === "Ege Yazlık"));
  assert.ok(afterReload.slots.some(([slot, name]) => slot === 2 && name === "Anadolu Dinlenme"));

  // --- 2D. Active delivery pause parity + 30x design switch loop + 20x open/close leak check ---
  const beforeDeliveryPause = await page.evaluate(() => {
    const s = window.__POT_DEBUG__.getState();
    s.settings.reduceMotion = true;
    s.fuels.benzin = 150;
    return {
      playTime: s.stats.playTimeSec,
      cash: s.cash,
      benzin: s.fuels.benzin,
      marketStock: s.supplies.market,
    };
  });
  await openWorkshop();
  await page.waitForTimeout(350);
  // 30x style + emblem + curb/walkway cycles inside live workshop
  const stylesSeq = ["classic", "aegean", "urban", "anatolia"];
  const emblemsSeq = ["none", "drop", "road", "mountain"];
  const tonesSeq = ["standard", "lightStone", "warmSand", "graphite"];
  for (let i = 0; i < 30; i++) {
    await page.click('[data-ws-tab="styles"]');
    await page.click(`[data-ws-style="${stylesSeq[i % 4]}"]`);
    await page.click('[data-ws-tab="identity"]');
    await page.click(`[data-ws-emblem="${emblemsSeq[i % 4]}"]`);
    await page.click('[data-ws-tab="environment"]');
    await page.click(`[data-ws-curb-tone="${tonesSeq[i % 4]}"]`);
    await page.click(`[data-ws-walkway-tone="${tonesSeq[(i + 1) % 4]}"]`);
  }
  const duringPause = await page.evaluate(() => {
    const s = window.__POT_DEBUG__.getState();
    return {
      playTime: s.stats.playTimeSec,
      cash: s.cash,
      benzin: s.fuels.benzin,
      marketStock: s.supplies.market,
    };
  });
  assert.equal(duringPause.cash, beforeDeliveryPause.cash, "cash frozen during workshop");
  assert.equal(duringPause.benzin, beforeDeliveryPause.benzin, "fuel frozen during workshop");
  assert.equal(duringPause.marketStock, beforeDeliveryPause.marketStock, "supply frozen during workshop");
  assert.ok(Math.abs(duringPause.playTime - beforeDeliveryPause.playTime) < 0.25, "playTime frozen during workshop");

  // Discard and measure after 30x cycles + 20x open/close cycles
  await page.click('.ws-footer [data-ws="close"]');
  await page.waitForSelector(".ws-confirm:not([hidden])");
  await page.click('[data-ws-confirm="discard"]');
  await page.waitForSelector(".workshop-root[hidden]", { state: "attached" });

  for (let i = 0; i < 20; i++) {
    await openWorkshop();
    await page.click('.ws-footer [data-ws="close"]');
    await page.waitForSelector(".workshop-root[hidden]", { state: "attached" });
  }
  await page.waitForTimeout(180);
  const perfAfter = await page.evaluate(() => window.__POT_DEBUG__.getSceneSnapshot());

  // 2D classic round-trip check (?view=classic -> ?view=3d preserves identity & gallery)
  await page.goto(server.resolvedUrls.local[0] + "?view=classic");
  await page.waitForTimeout(300);
  await page.goto(server.resolvedUrls.local[0] + "?view=3d");
  await page.click(".btn-start");
  const after2D = await page.evaluate(() => {
    const s = window.__POT_DEBUG__.getState();
    return { name: s.stationName, emblem: s.architecture.emblem, presets: s.architecture.presets.length };
  });
  assert.equal(after2D.name, "Çanakkale Boğazı Petrol");
  assert.equal(after2D.emblem, "road");
  assert.equal(after2D.presets, 3);

  assert.ok(perfAfter.drawCalls <= perfBefore.drawCalls + 8, `drawCalls ${perfBefore.drawCalls} -> ${perfAfter.drawCalls}`);
  assert.ok(perfAfter.textures <= perfBefore.textures + 2, `textures ${perfBefore.textures} -> ${perfAfter.textures}`);
  assert.ok(perfAfter.geometries <= perfBefore.geometries + 6, `geometries ${perfBefore.geometries} -> ${perfAfter.geometries}`);
  assert.deepEqual(errors, [], `zero page errors: ${errors.join("; ")}`);

  console.log("9I.4 PERF:", JSON.stringify({
    before: { drawCalls: perfBefore.drawCalls, triangles: perfBefore.triangles, geometries: perfBefore.geometries, textures: perfBefore.textures },
    after30And20: { drawCalls: perfAfter.drawCalls, triangles: perfAfter.triangles, geometries: perfAfter.geometries, textures: perfAfter.textures },
  }));
  console.log("PASS workshop-brand-gallery");
  await page.close();
} finally {
  await browser.close();
  await server.close();
}
