// Draws the animated workflows in ../images from the scenes in scenes.mjs.
//   npm run gifs            all scenes
//   npm run gifs -- apply   only this scene
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import gifenc from 'gifenc';
import { PNG } from 'pngjs';
import { scenes } from './scenes.mjs';

const { GIFEncoder, quantize, applyPalette } = gifenc;
const { chromium } = createRequire(import.meta.url)('playwright');
const here = path.dirname(fileURLToPath(import.meta.url));
const out = path.join(here, '../images');
fs.mkdirSync(out, { recursive: true });
const W = 960, H = 470, MOVE = 10;
const font = fs.readFileSync(path.join(here, 'node_modules/@fontsource-variable/inter/files/inter-latin-wght-normal.woff2')).toString('base64');
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const look = {
  normal: ['#ffffff', '#5b2bd9', '#0b1020'], hot: ['#5b2bd9', '#5b2bd9', '#ffffff'], ok: ['#dff5e7', '#0b6b3a', '#0b3d22'],
  bad: ['#fde4e1', '#b3261e', '#7a150f'], off: ['#f1f3f8', '#a8b0c4', '#6b7489'],
};
const box = (n) => ({ w: 150, h: 66, ...n });
const edgeOf = (a, b) => {         // from the border of a to the border of b
  const cut = (p, q) => {
    const dx = q.x - p.x, dy = q.y - p.y;
    const k = Math.min(dx ? (p.w / 2 + 6) / Math.abs(dx) : 9, dy ? (p.h / 2 + 6) / Math.abs(dy) : 9);
    return [p.x + dx * k, p.y + dy * k];
  };
  return [cut(a, b), cut(b, a)];
};
const lines = (text, max) => text.split(' ').reduce((l, w) => {
  if ((l.at(-1) + ' ' + w).trim().length > max) l.push(w); else l[l.length - 1] = (l.at(-1) + ' ' + w).trim();
  return l;
}, ['']);

const svg = (sc, nodes, step, i, t) => {
  const moves = step.move ?? [];
  const same = (e, m) => (e[0] === m[0] && e[1] === m[1]) || (e[0] === m[1] && e[1] === m[0]);
  let s = `<rect width="${W}" height="${H}" fill="#fff"/><rect width="${W}" height="92" fill="#f3efff"/>`;
  s += `<text x="28" y="30" font-size="15" fill="#4a536b">${esc(sc.title)}, step ${i + 1} of ${sc.steps.length}</text>`;
  const cap = lines(step.t, 82);
  if (cap.length > 2) throw new Error(`Caption too long: ${step.t}`);
  s += cap.map((l, k) => `<text x="28" y="${54 + k * 25}" font-size="20" font-weight="600" fill="#0b1020">${esc(l)}</text>`).join('');
  s += (sc.zones ?? []).map(([x, y, w, h, l]) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="10" fill="#faf8ff" stroke="#b9a2f0"/><text x="${x + 12}" y="${y + 21}" font-size="15" fill="#4a536b">${esc(l)}</text>`).join('');
  for (const e of sc.edges) {
    const a = nodes[e[0]], b = nodes[e[1]]; if (a.hide || b.hide) continue;
    const [[x1, y1], [x2, y2]] = edgeOf(a, b); const on = moves.some((m) => same(e, m));
    s += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${on ? '#5b2bd9' : '#c3cbe0'}" stroke-width="${on ? 4 : 2}"/>`;
  }
  for (const n of Object.values(nodes)) {
    if (n.hide) continue;
    const [fill, line, ink] = look[n.c ?? 'normal']; const l = n.l.split('\n');
    s += `<rect x="${n.x - n.w / 2}" y="${n.y - n.h / 2}" width="${n.w}" height="${n.h}" rx="8" fill="${fill}" stroke="${line}" stroke-width="2.5"${n.c === 'off' ? ' stroke-dasharray="6 5"' : ''}/>`;
    s += l.map((x, k) => `<text x="${n.x}" y="${n.y + 6 + (k - (l.length - 1) / 2) * 21}" font-size="${k ? 15 : 17}" font-weight="${k ? 400 : 600}" text-anchor="middle" fill="${ink}">${esc(x)}</text>`).join('');
  }
  if (t < 1) for (const m of moves) {
    const [[x1, y1], [x2, y2]] = edgeOf(nodes[m[0]], nodes[m[1]]); const k = t * t * (3 - 2 * t);
    s += `<circle cx="${x1 + (x2 - x1) * k}" cy="${y1 + (y2 - y1) * k}" r="11" fill="#ff6f59" stroke="#fff" stroke-width="3"/>`;
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" font-family="Inter">${s}</svg>`;
};

const browser = await chromium.launch();
const only = process.argv.slice(2);
await Promise.all(Object.entries(scenes).filter(([id]) => !only.length || only.includes(id)).map(async ([id, sc]) => {
  const page = await browser.newPage({ viewport: { width: W, height: H } });
  await page.setContent(`<style>@font-face{font-family:Inter;font-weight:100 900;src:url(data:font/woff2;base64,${font})}body{margin:0}</style><div id="s" style="font-family:Inter">x</div>`);
  await page.evaluate(() => Promise.all([document.fonts.load('400 16px Inter'), document.fonts.load('600 16px Inter')]));
  const nodes = Object.fromEntries(Object.entries(sc.nodes).map(([k, n]) => [k, box(n)]));
  const frames = [];
  const shot = async (html, delay) => {
    await page.evaluate((h) => { document.getElementById('s').innerHTML = h; }, html);
    frames.push({ data: PNG.sync.read(await page.screenshot()).data, delay });
  };
  for (const [i, step] of sc.steps.entries()) {
    for (const [k, v] of Object.entries(step.before ?? {})) Object.assign(nodes[k], v);
    if (step.move) for (let f = 0; f < MOVE; f++) await shot(svg(sc, nodes, step, i, f / MOVE), 90);
    for (const [k, v] of Object.entries(step.after ?? {})) Object.assign(nodes[k], v);
    await shot(svg(sc, nodes, step, i, 1), 1400 + step.t.length * 32 + (i === sc.steps.length - 1 ? 2500 : 0));
  }
  await page.close();
  // One palette for all frames. Pixels that did not change stay transparent, which keeps the file small.
  const sample = new Uint8Array(frames.filter((f) => f.delay > 100).flatMap((f) => [...f.data.filter((_, p) => (p >> 2) % 7 === 0)]));
  const colours = quantize(sample, 63); const palette = [[255, 0, 255], ...colours];
  const gif = GIFEncoder(); let prev;
  for (const f of frames) {
    const now = applyPalette(f.data, colours).map((x) => x + 1);
    const idx = prev ? now.map((x, p) => (x === prev[p] ? 0 : x)) : now;
    gif.writeFrame(idx, W, H, { palette: prev ? undefined : palette, delay: f.delay, transparent: !!prev, transparentIndex: 0, dispose: 1, repeat: 0 });
    prev = now;
  }
  gif.finish(); fs.writeFileSync(path.join(out, id + '.gif'), gif.bytes());
  console.log(id + '.gif', frames.length, 'frames', Math.round(gif.bytes().length / 1024) + ' KB');
}));
await browser.close();
