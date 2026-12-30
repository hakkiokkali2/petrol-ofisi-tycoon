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

try {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.setDefaultTimeout(20000);

  const baseUrl = server.resolvedUrls.local[0];
  const prevUrl = baseUrl + "?prev=landing";
  const gameUrl = baseUrl + "?view=3d&keep=yes#yard";

  const openWorkshop = async () => {
    await page.tap(".plan-open");
    await page.tap('.build-strip:not(.build-place-strip) [data-action="appearance"]');
    await page.waitForSelector(".workshop-root:not([hidden])");
  };

  // Navigate from a real previous page into the 3D game with existing history.state & URL params
  await page.goto(prevUrl);
  await page.goto(gameUrl);
  await page.evaluate(() => {
    history.replaceState({ ...(history.state || {}), customMarker: "preserved-9i21" }, "", location.href);
  });
  await page.tap(".btn-start");
  await page.evaluate(() => {
    window.__POT_DEBUG__.getState().settings.reduceMotion = true;
  });

  // Scenario 1: Open workshop, make NO changes, press real browser Back -> closes workshop, stays on gameUrl
  await openWorkshop();
  await page.goBack();
  await page.waitForSelector(".plan-open");
  assert.equal(page.url(), gameUrl, "Clean back must stay on game URL and close workshop");
  assert.equal(await page.evaluate(() => history.state?.customMarker), "preserved-9i21");

  // Scenario 2 & 3: Dirty back -> shows 3-option confirm dialog -> Düzenlemeye dön keeps draft
  await openWorkshop();
  await page.tap('[data-ws-style="urban"]');
  await page.goBack();
  await page.waitForSelector(".ws-confirm:not([hidden])");
  assert.equal(page.url(), gameUrl, "Dirty back must not leave game page");
  assert.equal(await page.locator(".ws-confirm-actions button").count(), 3, "Must show 3 options");
  assert.equal(await page.locator('[data-ws-confirm="apply-exit"]').count(), 1);
  assert.equal(await page.locator('[data-ws-confirm="discard"]').count(), 1);
  assert.equal(await page.locator('[data-ws-confirm="stay"]').count(), 1);

  await page.tap('[data-ws-confirm="stay"]');
  await page.waitForSelector(".ws-confirm[hidden]", { state: "attached" });
  assert.equal(await page.getAttribute('[data-ws-style="urban"]', "aria-pressed"), "true");

  // Scenario 3B (9I.3-A): Open confirm via Escape -> Tab & Shift+Tab MUST stay trapped inside .ws-confirm,
  // never reaching background [data-ws="apply"], and Enter on safe default must NOT save!
  await page.keyboard.press("Escape");
  await page.waitForSelector(".ws-confirm:not([hidden])");
  const initialFocusInConfirm = await page.evaluate(() => {
    const a = document.activeElement;
    return {
      inside: Boolean(a?.closest?.(".ws-confirm")),
      confirmId: a?.getAttribute?.("data-ws-confirm") || null,
    };
  });
  assert.equal(initialFocusInConfirm.inside, true, "Focus must move into confirm dialog on open");
  assert.equal(initialFocusInConfirm.confirmId, "stay", "Initial focus should land on safe option (Düzenlemeye dön)");

  // Cycle Tab 10 times and Shift+Tab 10 times -> focus must NEVER escape .ws-confirm
  for (let i = 0; i < 10; i++) {
    await page.keyboard.press("Tab");
    const inside = await page.evaluate(() => Boolean(document.activeElement?.closest?.(".ws-confirm")));
    assert.equal(inside, true, `Tab #${i + 1} escaped confirm dialog!`);
  }
  for (let i = 0; i < 10; i++) {
    await page.keyboard.press("Shift+Tab");
    const inside = await page.evaluate(() => Boolean(document.activeElement?.closest?.(".ws-confirm")));
    assert.equal(inside, true, `Shift+Tab #${i + 1} escaped confirm dialog!`);
  }
  // Background controls must be inert and clicking background apply programmatically must not save
  const bgLocked = await page.evaluate(() => {
    const footer = document.querySelector(".ws-footer");
    const body = document.querySelector(".ws-body");
    const applyBtn = document.querySelector('[data-ws="apply"]');
    applyBtn?.click();
    return {
      inert: Boolean(footer?.inert && body?.inert),
      style: window.__POT_DEBUG__.getState().architecture.style,
      confirmStillOpen: !document.querySelector(".ws-confirm")?.hidden,
    };
  });
  assert.equal(bgLocked.inert, true, "Background workshop regions must be inert while confirm is open");
  assert.equal(bgLocked.style, "classic", "Programmatic click on background apply must be blocked while confirm is open");
  assert.equal(bgLocked.confirmStillOpen, true, "Confirm dialog must remain open after blocked background click");
  // Pressing Enter while focused on safe default (stay) must close confirm without saving
  await page.evaluate(() => document.querySelector('[data-ws-confirm="stay"]')?.focus());
  await page.keyboard.press("Enter");
  await page.waitForSelector(".ws-confirm[hidden]", { state: "attached" });
  assert.equal(await page.evaluate(() => window.__POT_DEBUG__.getState().architecture.style), "classic", "Enter on stay must NOT save");

  // Scenario 4: Press Back while confirm dialog is ALREADY open -> closes ONLY confirm dialog
  await page.goBack();
  await page.waitForSelector(".ws-confirm:not([hidden])");
  await page.goBack();
  await page.waitForSelector(".ws-confirm[hidden]", { state: "attached" });
  assert.equal(await page.isVisible(".ws-panel"), true, "Second back must keep workshop open");
  assert.equal(await page.getAttribute('[data-ws-style="urban"]', "aria-pressed"), "true");

  // Scenario 5: Quota failure during Uygula ve çık keeps draft & back protection alive
  await page.goBack();
  await page.waitForSelector(".ws-confirm:not([hidden])");
  await page.evaluate(() => {
    window.__restoreSetItem = Storage.prototype.setItem;
    Storage.prototype.setItem = () => {
      throw new Error("quota");
    };
  });
  await page.tap('[data-ws-confirm="apply-exit"]');
  assert.match(await page.innerText(".ws-status"), /Kaydedilemedi/);
  assert.equal(await page.isVisible(".ws-panel"), true);
  assert.equal(await page.evaluate(() => window.__POT_DEBUG__.getState().architecture.style), "classic");
  // Back protection must STILL work after failed save
  await page.goBack();
  await page.waitForSelector(".ws-confirm:not([hidden])");
  await page.evaluate(() => {
    Storage.prototype.setItem = window.__restoreSetItem;
  });

  // Scenario 6: Uygula ve çık succeeds -> saves urban, closes workshop cleanly
  await page.tap('[data-ws-confirm="apply-exit"]');
  await page.waitForSelector(".plan-open");
  assert.equal(page.url(), gameUrl);
  assert.equal(await page.evaluate(() => window.__POT_DEBUG__.getState().architecture.style), "urban");

  // Scenario 7: Dirty back -> Değişikliklerden vazgeç restores saved urban & closes cleanly
  await openWorkshop();
  await page.tap('[data-ws-style="anatolia"]');
  await page.goBack();
  await page.waitForSelector(".ws-confirm:not([hidden])");
  await page.tap('[data-ws-confirm="discard"]');
  await page.waitForSelector(".plan-open");
  assert.equal(page.url(), gameUrl);
  assert.equal(await page.evaluate(() => window.__POT_DEBUG__.getState().architecture.style), "urban");

  // Scenario 7B (9I.4.1): Uncommitted station name edit while input is focused -> mobile Back opens confirm & preserves draft
  await openWorkshop();
  await page.locator('[data-ws-tab="identity"]').scrollIntoViewIfNeeded();
  await page.tap('[data-ws-tab="identity"]');
  const mobileNameInput = page.locator('[data-ws-role="station-name-input"]');
  await mobileNameInput.focus();
  await mobileNameInput.fill("Mobil Geri Testi");
  await page.goBack();
  await page.waitForSelector(".ws-confirm:not([hidden])");
  assert.equal(page.url(), gameUrl);
  await page.tap('[data-ws-confirm="stay"]');
  await page.waitForSelector(".ws-confirm[hidden]", { state: "attached" });
  assert.equal(await mobileNameInput.inputValue(), "Mobil Geri Testi");
  await page.tap('.ws-footer [data-ws="close"]');
  await page.waitForSelector(".ws-confirm:not([hidden])");
  await page.tap('[data-ws-confirm="discard"]');
  await page.waitForSelector(".plan-open");

  // Scenario 8: 20x open/close cycle -> zero history bloat, then real browser back leaves to prevUrl
  for (let i = 0; i < 20; i++) {
    await openWorkshop();
    await page.tap('.ws-footer [data-ws="close"]');
    await page.waitForSelector(".plan-open");
  }
  await page.waitForTimeout(150);
  assert.equal(page.url(), gameUrl);
  assert.equal(await page.evaluate(() => history.state?.customMarker), "preserved-9i21");

  // Normal browser back when workshop is CLOSED must go directly back to prevUrl in ONE step!
  await page.goBack();
  await page.waitForURL(prevUrl);
  assert.equal(page.url(), prevUrl, "Single back after closed workshop must return to previous page");

  // Scenario 10: 3D <-> 2D (?view=classic) transition stays intact
  await page.goto(baseUrl + "?view=3d");
  await page.waitForSelector(".btn-start");
  await page.goto(baseUrl + "?view=classic");
  await page.waitForSelector(".btn-start");
  assert.ok(page.url().includes("view=classic"));

  assert.deepEqual(errors, []);
  await page.close();
  console.log("PASS workshop-back (10 real browser history scenarios)");
} finally {
  await browser.close();
  await server.close();
}
