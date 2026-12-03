// Usage : node render.mjs c1 c2 ...   [--preview 0,1.5,3] [--fps 30]
import { createRequire } from 'module';
import http from 'http'; import fs from 'fs'; import path from 'path'; import { execFileSync } from 'child_process';
const { chromium } = createRequire(import.meta.url)(execFileSync('npm', ['root', '-g']).toString().trim() + '/playwright');
const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args.splice(i, 2)[1] : d; };
const preview = opt('--preview', null), fps = +opt('--fps', 30), port = +opt('--port', 8100 + Math.floor(Math.random() * 800));
const clips = args;
const root = process.cwd();
const types = { '.js': 'text/javascript', '.html': 'text/html' };
const srv = http.createServer((q, s) => { const p = path.join(root, decodeURIComponent(q.url.split('?')[0])); fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': types[path.extname(p)] ?? 'application/octet-stream' }); s.end(d); }); }).listen(port);
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const pg = await b.newPage({ viewport: { width: 1080, height: 1920 } });
pg.on('console', m => { const t = m.text(); if (!t.includes('GL Driver')) console.log('C:', t); });
pg.on('pageerror', e => { console.log('ERREUR:', e.message); process.exitCode = 1; });
await pg.goto(`http://localhost:${port}/index.html`); await pg.waitForFunction('window.ready');
const grab = (t) => pg.evaluate(t => { renderFrame(t); return document.querySelector('canvas').toDataURL('image/jpeg', 0.95); }, t);
for (const c of clips) {
  const { t0, dur } = await pg.evaluate(c => loadClip(c), c);
  if (preview) {
    fs.mkdirSync('scratch/preview', { recursive: true });
    for (const tt of preview.split(',').map(Number)) {
      const d = await grab(t0 + tt); fs.writeFileSync(`scratch/preview/${c}_${tt}.jpg`, Buffer.from(d.split(',')[1], 'base64'));
      console.log('aperçu', c, tt);
    }
    continue;
  }
  const dir = `scratch/frames/${c}`; fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
  const n = Math.round(dur * fps), st = Date.now();
  for (let i = 0; i < n; i++) {
    const d = await grab(t0 + i / fps);
    fs.writeFileSync(`${dir}/${String(i).padStart(4, '0')}.jpg`, Buffer.from(d.split(',')[1], 'base64'));
    if (i % 30 === 0) console.log(c, i, '/', n, ((Date.now() - st) / (i + 1) / 1000).toFixed(2) + 's/img');
  }
  fs.mkdirSync('clips', { recursive: true });
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(fps), '-i', `${dir}/%04d.jpg`, '-c:v', 'libx264', '-preset', 'slow', '-crf', '14', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', `clips/${c}.mp4`]);
  console.log('OK', c, ((Date.now() - st) / 1000).toFixed(0) + 's');
}
await b.close(); srv.close();
