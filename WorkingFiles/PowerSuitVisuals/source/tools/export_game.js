// Writes the full and low-poly versions of each module to tools/.cache/game/<id>.glb for bake_game.py.
// Usage: node tools/export_game.js [ModuleId ...]   (default: every module)
const fs = require('fs');
const path = require('path');
const { openViewer, THREE_DIR } = require('./page');

(async () => {
  const { browser, page } = await openViewer();
  await page.addScriptTag({ path: path.join(THREE_DIR, 'examples/js/exporters/GLTFExporter.js') });
  const dir = path.join(__dirname, '.cache', 'game');
  fs.mkdirSync(dir, { recursive: true });
  const ids = process.argv.length > 2 ? process.argv.slice(2) : await page.evaluate(() => window.__viewer.MODULES.map((m) => m.id));
  for (const id of ids) {
    const glb = await page.evaluate(async (id) => {
      const v = window.__viewer, T = v.THREE, M = v.MAT, m = v.MODULES.find((x) => x.id === id);
      if (!m) throw new Error('unknown module ' + id);
      Object.assign(M.hazardTube, { name: 'Decal_Hazard_Tube' }); Object.assign(M.label, { name: 'Decal_Label_Pack' });
      Object.assign(M.tag, { name: 'Decal_Label_Chest' }); Object.assign(M.tagS, { name: 'Decal_Label_Gauntlet' });
      const { high, low } = v.buildPair(m), g = new T.Group();
      high.name = 'HIGH'; low.name = 'LOW'; g.add(high, low);
      // the mannequin in the same frame, so the baker knows which surfaces face the body
      v.applyPose(v.POSES.stand); v.root.updateMatrixWorld(true);
      const inv = m.meshes[0].matrixWorld.clone().invert();
      v.BODY.forEach((b) => { const c = new T.Mesh(b.geometry, b.material); c.name = 'BODY_' + b.name; inv.clone().multiply(b.matrixWorld).decompose(c.position, c.quaternion, c.scale); g.add(c); });
      const buf = await new Promise((ok, no) => new T.GLTFExporter().parse(g, ok, no, { binary: true, onlyVisible: false }));
      const u = new Uint8Array(buf); let s = '';
      for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode.apply(null, u.subarray(i, i + 32768));
      return btoa(s);
    }, id);
    fs.writeFileSync(path.join(dir, id + '.glb'), Buffer.from(glb, 'base64'));
    console.log(id);
  }
  await browser.close();
})();
