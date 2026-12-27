// Opens the built viewer in headless Chromium, serving three.js from node_modules so it works offline.
const path = require('path');
const { pathToFileURL } = require('url');
const { chromium } = require('playwright');

const ROOT = path.join(__dirname, '..', '..');
const THREE_DIR = path.join(__dirname, '..', 'node_modules', 'three');
const VIEWER = path.join(ROOT, 'viewer', 'index.html');

async function openViewer({ width = 300, height = 300, scale = 1 } = {}) {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: scale });
  page.on('pageerror', (e) => { console.error('page error:', e.message); process.exitCode = 1; });
  await page.route('**/*', (route) => {
    const url = route.request().url();
    const m = url.match(/three@0\.147\.0\/(.*)$/);
    if (m) return route.fulfill({ path: path.join(THREE_DIR, m[1]), contentType: 'application/javascript' });
    return url.startsWith('file:') || url.startsWith('blob:') || url.startsWith('data:') ? route.continue() : route.abort();
  });
  await page.goto(pathToFileURL(VIEWER).href);
  await page.waitForFunction(() => window.__viewer, null, { timeout: 40000 });
  return { browser, page };
}
module.exports = { openViewer, ROOT, THREE_DIR };
