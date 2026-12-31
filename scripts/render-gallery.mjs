// Run from the repository root when changing models or their gallery order.
import { createServer } from "vite";
import { chromium } from "playwright-core";
import { writeFile } from "node:fs/promises";

const server = await createServer({server:{host:"127.0.0.1",port:0},logLevel:"error"});
await server.listen();
const browser = await chromium.launch({channel:"msedge",args:["--enable-unsafe-swiftshader"]});
try {
  const page = await browser.newPage();
  await page.goto(server.resolvedUrls.local[0]+"src/game/three/kit.js");
  const image = await page.evaluate(async () => {
    const {kit} = await import("./kit.js");
    const {vehicle,models} = await import("./vehicles.js");
    const {getBodyVariant} = await import("./bodyVariants.js");
    const {makeHeavyLoad} = await import("./heavyLoads.js");
    const {galleryIds} = await import("../../core/vehicleGallery.ts");
    const T = await import("/node_modules/three/build/three.module.js");
    const renderer = new T.WebGLRenderer({alpha:true,antialias:true});
    const scene = new T.Scene(), parts = kit(scene);
    const sun = new T.DirectionalLight(0xfff5dc,2.25);
    sun.position.set(4,7,5);
    scene.add(sun,new T.HemisphereLight(0xf1f8ff,0xdbe6ee,1.85));
    const sheet = document.createElement("canvas"), ctx = sheet.getContext("2d");
    sheet.width = 8*256;
    sheet.height = 8*144;
    renderer.setSize(256,144);
    const paints = [0xe5523f,0x2695bd,0xf1ad39,0x439681,0x7085cf,0xeba65a,0xc45874];
    for (const [i,id] of galleryIds.entries()) {
      const body = getBodyVariant(id), base = body?.base ?? id;
      const load = makeHeavyLoad("gallery-"+i,id);
      parts.begin();
      vehicle(parts,base,0,0,0,0,true,0.06,{lod:2,bodyId:body?.id,
        paint:body?paints[i%paints.length]:models[base][0],load});
      parts.end();
      const camera = new T.OrthographicCamera(-1,1,1,-1,0.1,100);
      camera.position.set(9,4,6);
      camera.lookAt(0,0,0);
      camera.updateMatrixWorld();
      const bounds = new T.Box3(), m = new T.Matrix4(), v = new T.Vector3();
      for (const layer of scene.children.filter(o=>o.isInstancedMesh)) {
        const attr = layer.geometry.attributes.position;
        for (let j=0;j<layer.count;j++) {
          layer.getMatrixAt(j,m);
          m.premultiply(camera.matrixWorldInverse);
          for (let q=0;q<attr.count;q++) bounds.expandByPoint(v.fromBufferAttribute(attr,q).applyMatrix4(m));
        }
      }
      const center = bounds.getCenter(v), size = bounds.getSize(new T.Vector3());
      const h = Math.max(size.y,size.x*9/16)*0.56, w=h*16/9;
      camera.left=center.x-w; camera.right=center.x+w;
      camera.top=center.y+h; camera.bottom=center.y-h;
      camera.updateProjectionMatrix();
      renderer.render(scene,camera);
      ctx.drawImage(renderer.domElement,(i%8)*256,Math.floor(i/8)*144);
    }
    renderer.dispose();
    return sheet.toDataURL("image/webp",0.92);
  });
  await writeFile("src/ui/vehicle-gallery.webp",Buffer.from(image.split(",")[1],"base64"));
} finally {
  await browser.close();
  await server.close();
}
