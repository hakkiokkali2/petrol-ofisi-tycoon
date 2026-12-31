import { createServer } from "vite";
import { chromium } from "playwright-core";
import assert from "node:assert/strict";

const server = await createServer({server:{host:"127.0.0.1",port:0},logLevel:"error"});
let browser;
try {
  await server.listen();
  browser = await chromium.launch({channel:"msedge",args:["--enable-unsafe-swiftshader","--mute-audio"]});
  for (const [width,height,mode] of [[390,844,"3d"],[844,390,"3d"],[1280,720,"classic"]]) {
    const p = await browser.newPage({viewport:{width,height},hasTouch:true,serviceWorkers:"block"});
    p.setDefaultTimeout(10000);
    const errors = [];
    p.on("pageerror",e=>errors.push(e.message));
    await p.goto(server.resolvedUrls.local[0]+"?view="+mode);
    await p.tap(".btn-start");
    if (mode==="3d") await p.evaluate(()=>{
      window.__POT_DEBUG__.getState().vehicleGallery3d = { taxi:{unlocked:true,count:16,firstSeenDay:1} };
    });
    await p.tap("[data-tab=stats]");
    if (mode==="classic") {
      await p.waitForSelector(".catalog-card");
      assert.equal(await p.locator(".catalog-card").count(),16);
    } else {
      const ids = [];
      for (let i=0;i<8;i++) {
        await p.waitForSelector(".garage-tile");
        ids.push(...await p.locator(".garage-tile").evaluateAll(nodes=>nodes.map(n=>n.dataset.vehicleId)));
        assert.ok(await p.locator(".garage").evaluate(el=>el.scrollWidth<=el.clientWidth+1));
        if (i<7) await p.tap('.garage [data-page="1"]');
      }
      assert.equal(new Set(ids).size,61);
      assert.equal(ids.length,61);
      await p.selectOption("#gallery-group","4");
      assert.equal(await p.locator(".garage-tile").count(),7);
      await p.selectOption("#gallery-group","-1");
      await p.tap(".garage [data-filter=found]");
      await p.waitForSelector(".garage-tile[data-vehicle-id=taxi].seen");
      await p.tap(".garage [data-filter=missing]");
      assert.equal(await p.locator(".garage-tile.seen").count(),0);
    }
    assert.deepEqual(errors,[]);
    console.log(mode,width,"PASS");
    await p.close();
  }
} finally {
  await browser?.close();
  await server.close();
}
