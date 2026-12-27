// Writes world-space matrices for every pose plus an arm-raise sweep; clearance.py reads them.
const fs = require('fs');
const path = require('path');
const { openViewer } = require('./page');

(async () => {
  const { browser, page } = await openViewer();
  const data = await page.evaluate(() => {
    const v = window.__viewer, meshes = {}, poses = {};
    const all = []; v.root.traverse((o) => { if (o.isMesh && /^(SM_|REF_)/.test(o.name)) all.push(o); });
    all.forEach((m) => { meshes[m.name] = { p: Array.from(m.geometry.attributes.position.array), i: Array.from(m.geometry.index.array) }; });
    const snap = (name, pose) => {
      v.applyPose(pose); v.root.updateMatrixWorld(true);
      poses[name] = {}; all.forEach((m) => { poses[name][m.name] = Array.from(m.matrixWorld.elements); });
    };
    for (const n of ['stand', 'stride', 'crouch', 'reach']) snap(n, v.POSES[n]);
    for (let a = 0; a <= 140; a += 10) {
      const r = a * Math.PI / 180, clavL = Math.max(0, (a - 40) / 100) * 0.30; // collarbone lifts with the arm
      snap('forward ' + a, Object.assign({}, v.POSES.stand, { aLx: -r, aLz: 0.28 - 0.55 * Math.min(1, a / 90), clavL }));
      snap('sideways ' + a, Object.assign({}, v.POSES.stand, { aLx: 0, aLz: r, clavL }));
    }
    return JSON.stringify({ meshes, poses });
  });
  const cache = path.join(__dirname, '.cache');
  fs.mkdirSync(cache, { recursive: true });
  fs.writeFileSync(path.join(cache, 'poses.json'), data);
  await browser.close();
})();
