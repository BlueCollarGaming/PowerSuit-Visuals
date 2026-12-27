// Renders the README images from the viewer.
const fs = require('fs');
const path = require('path');
const { openViewer, ROOT } = require('./page');

const SHOTS = {
  'three-quarter': { view: 'three-quarter' }, back: { cam: [[-1.9, 1.75, -3.9], [0, 0.95, 0], 28] },
  exploded: { view: 'three-quarter', explode: true }, crouch: { pose: 'crouch', cam: [[2.9, 1.1, 2.6], [0, 0.72, 0], 28] },
  pack: { cam: [[1.2, 1.75, -1.3], [0.05, 1.38, -0.1], 28] }, 'first-person': { view: 'fpp' },
};
(async () => {
  const { browser, page } = await openViewer({ width: 1250, height: 900, scale: 1.25 });
  await page.addStyleTag({ content: '.stage-top,.stage-bottom{display:none!important}' });
  const dir = path.join(ROOT, 'images'); fs.mkdirSync(dir, { recursive: true });
  for (const [name, s] of Object.entries(SHOTS)) {
    await page.evaluate((s) => { const v = window.__viewer; v.state.explode = !!s.explode; v.syncVisibility(); v.setPose(s.pose || 'stand', true); v.setView(s.view || 'three-quarter', true); }, s);
    await page.waitForTimeout(500);
    if (s.cam) await page.evaluate(([p, t, f]) => { const v = window.__viewer; v.camera.position.set(...p); v.controls.target.set(...t); v.camera.fov = f; v.camera.updateProjectionMatrix(); v.redraw(); }, s.cam);
    await page.waitForTimeout(500);
    await page.locator('.stage').screenshot({ path: path.join(dir, name + '.jpg'), type: 'jpeg', quality: 86 });
  }
  await browser.close();
})();
