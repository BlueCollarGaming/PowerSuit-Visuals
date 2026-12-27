// Writes blender/PowerSuit_T1_Rev3.glb (suit in the stand pose, each mesh under its SKT_* empty) and tools/.cache/meta.json.
const fs = require('fs');
const path = require('path');
const { openViewer, ROOT, THREE_DIR } = require('./page');

(async () => {
  const { browser, page } = await openViewer();
  await page.addScriptTag({ path: path.join(THREE_DIR, 'examples/js/exporters/GLTFExporter.js') });
  const result = await page.evaluate(async () => {
    const v = window.__viewer, T = v.THREE, M = v.MAT;
    v.applyPose(v.POSES.stand); v.setExplode(0); v.root.updateMatrixWorld(true);
    // These share a slot name in the viewer but are separate textures, so give them distinct material names.
    const names = { hazardTube: 'Decal_Hazard_Tube', label: 'Decal_Label_Pack', tag: 'Decal_Label_Chest', tagS: 'Decal_Label_Gauntlet' };
    for (const k in names) { if (!M[k]) throw new Error('missing material ' + k); M[k].name = names[k]; }
    const out = new T.Group(); out.name = 'PowerSuit_T1_Biofuel';
    const meta = {}, sockets = {};
    const copy = (m, parent, world) => {
      const c = new T.Mesh(m.geometry, m.material); c.name = m.name; parent.add(c);
      if (world) m.matrixWorld.decompose(c.position, c.quaternion, c.scale);
    };
    v.MODULES.forEach((m) => m.meshes.forEach((me) => {
      const s = me.userData.socket;
      if (!sockets[s]) {
        const g = sockets[s] = new T.Group(); g.name = 'SKT_' + s;
        me.matrixWorld.decompose(g.position, g.quaternion, g.scale); out.add(g);
      }
      copy(me, sockets[s]);
      meta[me.name] = { module: m.name, layer: m.layer, socket: s, tris: m.tris, dims: m.dims, slots: m.slots, upgrade: m.note.replace(/<[^>]+>/g, '') };
    }));
    v.BODY.forEach((o) => copy(o, out, true));
    copy(v.FLEX.mesh, out, true);
    const buf = await new Promise((ok, no) => new T.GLTFExporter().parse(out, ok, no, { binary: true, onlyVisible: false }));
    const u = new Uint8Array(buf); let s = '';
    for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode.apply(null, u.subarray(i, i + 32768));
    return { glb: btoa(s), meta };
  });
  const cache = path.join(__dirname, '.cache');
  fs.mkdirSync(cache, { recursive: true });
  const file = path.join(ROOT, 'blender', 'PowerSuit_T1_Rev3.glb');
  fs.writeFileSync(file, Buffer.from(result.glb, 'base64'));
  fs.writeFileSync(path.join(cache, 'meta.json'), JSON.stringify(result.meta, null, 1));
  console.log('wrote', file, Object.keys(result.meta).length, 'suit meshes');
  await browser.close();
})();
