import assert from "node:assert/strict";
import {createServer} from "vite";
import {chromium} from "playwright-core";
const server=await createServer({server:{host:"127.0.0.1",port:0}, logLevel:"error"});
await server.listen();
const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||"msedge",args:["--enable-unsafe-swiftshader"]});
try{
  const page=await browser.newPage({hasTouch:true});
  const errors=[];
  page.on("pageerror",e=>errors.push(e.message));
  page.setDefaultTimeout(9000);
  await page.goto(server.resolvedUrls.local[0]+"?view=3d");
  await page.click(".btn-start");
  const act=action=>page.click("[data-do="+action+"]");
  for(const [width,height] of [[390,844],[844,390],[768,1024],[1280,800]]){
    await page.setViewportSize({width,height});
    await page.waitForTimeout(400);
    const controls=await page.evaluate(()=>[...document.querySelectorAll(".scene-tools button")].map(el=>{
      const r=el.getBoundingClientRect();
      return [r.y,r.width,r.height,el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))];
    }));
    assert.equal(controls.length,2);
    assert.deepEqual(controls[0],controls[1]);
    assert.deepEqual(controls[0].slice(1),[44,44,true]);
    await act("open");
    await act("free");
    for(let i=0;i<4;i++)await act("down");
    for(let i=0;i<6;i++)await act("out");
    await page.waitForTimeout(600);
    // Invert the live screen projection to recover all four corners on the ground.
    const radius=await page.evaluate(()=>{
      const [[x,y],[u,v],[w,z]]=window.__POT_DEBUG__.getSceneSnapshot().groundProjection;
      const det=(u-x)*(z-y)-(w-x)*(v-y);
      return Math.max(...[[0,0],[0,1],[1,0],[1,1]].map(([a,b])=>
        Math.hypot(((a-x)*(z-y)-(b-y)*(w-x))/det,((b-y)*(u-x)-(a-x)*(v-y))/det)));
    });
    assert.ok(radius<580, String(radius));
    console.log(width,"icons aligned, farthest corner",radius.toFixed(1));
    await act("stop");
  }
  await act("open");
  await page.click(".sound-mix summary");
  assert.equal(await page.locator(".sound-mix input").count(),3);
  assert.deepEqual(errors,[]);
}finally{
  await browser.close();
  await server.close();
}
