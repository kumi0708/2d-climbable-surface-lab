// 静的サーバと Chrome を立ち上げる。playwright-core は環境変数 PLAYWRIGHT か node_modules から探す
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { createRequire } from 'node:module';
const root = join(import.meta.dirname, '..', 'docs'), MIME = { '.html': 'text/html', '.mjs': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml' };
export async function open(ctx = {}, hash = '', path = '/') {
  const srv = createServer(async (q, r) => { const p = normalize(new URL(q.url, 'http://x').pathname); if (p === '/blank') { r.writeHead(200, { 'content-type': 'text/html' }); return r.end('<!doctype html>'); } try { const b = await readFile(join(root, p === '/' ? 'index.html' : p)); r.writeHead(200, { 'content-type': MIME[extname(p === '/' ? '.html' : p)] ?? 'text/html' }); r.end(b); } catch { r.writeHead(404); r.end(); } });
  await new Promise(r => srv.listen(0, '127.0.0.1', r));
  const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT || 'playwright-core'), browser = await chromium.launch({ channel: 'chrome' });
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 }, locale: 'ja-JP', ...ctx }), errors = [];
  page.on('console', m => m.type() === 'error' && errors.push(m.text())); page.on('pageerror', e => errors.push(e.stack));
  await page.goto(`http://127.0.0.1:${srv.address().port}${path}?debug${hash}`); await page.evaluate(() => document.fonts.ready); await page.waitForTimeout(400);
  return { page, errors, close: async () => { await browser.close(); srv.close(); } };
}
