// Builds ../index.html, the browser version of the course, from the Markdown files.
//
//   cd Terraform-Zero-to-Architect/html-build
//   npm install
//   npx playwright install chromium     (once, needed to draw the diagrams)
//   npm run gifs                       (only if you changed an animation in scenes.mjs)
//   npm run build
//
// Edit the .md files, never index.html. Then run the build again.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import MarkdownIt from 'markdown-it';
import hljs from 'highlight.js/lib/common';
hljs.registerLanguage('hcl', () => ({ contains: [      // Terraform is not part of highlight.js
  { scope: 'comment', match: /(#|\/\/).*$/ },
  { scope: 'string', begin: /<<-?(\w+)/, end: /^\s*\w+$/, contains: [] },
  { scope: 'string', begin: /"/, end: /"/, contains: [{ match: /\\./ }] },
  { scope: 'keyword', match: /^\s*[a-z_]+(?=(\s+"[^"]*")*\s*\{)/ },
  { scope: 'attr', match: /[\w-]+(?=\s*=[^=>])/ },
  { scope: 'literal', match: /\b(true|false|null|for|in|if)\b/ },
  { scope: 'number', match: /\b\d+(\.\d+)?\b/ } ] }));

const require = createRequire(import.meta.url);
const here = path.dirname(fileURLToPath(import.meta.url));
const course = path.join(here, '..');
const pkg = (p) => path.join(here, 'node_modules', p);
const read = (p) => fs.readFileSync(p, 'utf8');
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const stages = [
  ['Foundations', ['00-1', '00-2', '00-3', '00-setup']],
  ['Terraform core', ['01', '02', '03', '04', '05', '06']],
  ['State and modules', ['07', '08', '09', '10', '11']],
  ['Oracle Cloud', ['12', '13', '14', '15']],
  ['Quality and teams', ['16', '17', '18', '19', '20', '21']],
  ['Architect', ['22', '23', '24', '25', '26']],
  ['Exam, interview, career', ['27', '28', '29', '30', '31', '32', '33', '34']],
  ['Reference', ['35', '36']],
];
const LAST = stages.length - 1;      // the reference has no study time

// ---------- find the modules ----------
const files = fs.readdirSync(course).filter((f) => /^\d\d-.*\.md$/.test(f));
const mods = stages.flatMap(([, keys], stage) => keys.map((key) => {
  const file = files.find((f) => f.startsWith(key + '-') || f.startsWith(key));
  if (!file) throw new Error('No file for ' + key);
  const src = read(path.join(course, file));
  const h1 = src.match(/^# (.*)$/m)[1];
  const id = /^00-\d/.test(key) ? 'foundation-' + key[3] : 'module-' + file.slice(0, 2);
  const num = /^00-\d/.test(key) ? 'F' + key[3] : String(Number(file.slice(0, 2)));
  const time = src.match(/^\*\*Total time\.\*\* First round: \*\*(?:(\d+) h)? ?(?:(\d+) min)?/m);
  const min = time ? (time[1] ?? 0) * 60 + Number(time[2] ?? 0) : 0;      // 0: second round or reference
  return { file, src, stage, id, num, min, title: h1.replace(/^(Module \d+|Foundation \d): /, '').replace(/^./, (c) => c.toUpperCase()) };
}));
const missed = files.filter((f) => !mods.some((m) => m.file === f));
if (missed.length) throw new Error('Not in a stage: ' + missed);
const byFile = Object.fromEntries(mods.map((m) => [m.file, m.id]));
byFile['README.md'] = 'home';

// ---------- Markdown to HTML ----------
const diagrams = [];
const slug = (s) => s.toLowerCase().replace(/[^\w\s-]/g, '').trim().replace(/\s/g, '-');      // the same names as on GitHub
const md = new MarkdownIt({ html: true, linkify: false });
md.renderer.rules.fence = (tokens, i) => {
  const lang = tokens[i].info.trim(); const code = tokens[i].content;
  if (lang === 'mermaid') { diagrams.push(code); return `<figure class="diagram">@@DIAGRAM${diagrams.length - 1}@@</figure>\n`; }
  const as = { text: '', powershell: '' }[lang] ?? lang;
  const body = as && hljs.getLanguage(as) ? hljs.highlight(code, { language: as }).value : esc(code);
  return `<div class="code"><button type="button" class="copy">Copy</button><pre tabindex="0"><code>${body}</code></pre></div>\n`;
};
md.renderer.rules.table_open = () => '<div class="scroll" tabindex="0"><table>\n';
md.renderer.rules.table_close = () => '</table></div>\n';
md.renderer.rules.heading_open = (tokens, i, o, env) => {
  const t = tokens[i]; let id = env.id + '-' + slug(tokens[i + 1].content);
  while (env.used.has(id)) id += '-2';
  env.used.add(id);
  return `<${t.tag} id="${id}">`;
};
md.renderer.rules.image = (tokens, i) => {      // the GIFs go into the page itself, so that it stays one file
  const src = tokens[i].attrGet('src'); const data = fs.readFileSync(path.join(course, src)).toString('base64');
  return `<span class="anim"><img src="data:image/gif;base64,${data}" width="960" height="470" alt="${esc(tokens[i].content)}. The steps are written below."></span><button type="button" class="play">Pause</button>`;
};
const badLinks = [];
md.renderer.rules.link_open = (tokens, i, o, env, self) => {
  const t = tokens[i]; const href = t.attrGet('href');
  if (/^https?:/.test(href)) { t.attrSet('target', '_blank'); t.attrSet('rel', 'noopener'); }
  else {
    const [f, h] = href.split('#');
    if (f && !byFile[f]) badLinks.push(env.id + ': ' + href);
    t.attrSet('href', '#' + (h ? (byFile[f] ?? env.id) + '-' + h : byFile[f]));
  }
  return self.renderToken(tokens, i, o);
};

const answers = (html) => {   // letter answers from the tables behind "Answers"
  const map = {};
  for (const row of html.match(/<tr>[\s\S]*?<\/tr>/g) ?? []) {
    const c = [...row.matchAll(/<td[^>]*>([\s\S]*?)<\/td>/g)].map((x) => x[1].replace(/<\/?strong>/g, '').trim());
    for (const [q, a, why] of c.length === 7 ? [[c[0], c[1], ''], [c[4], c[5], '']] : [[c[0], c[1], c[2]]]) {
      if (/^\d+$/.test(q ?? '') && /^[A-D](, [A-D])*$/.test(a)) map[q] = { a: a.replace(/, /g, ''), why };
    }
  }
  return map;
};
const quiz = (n, text, opts, key) => {
  if (!key) throw new Error('No answer for question ' + n);
  return `<fieldset class="quiz" data-a="${key.a}"><legend><b>${n}.</b> ${text}</legend>`
    + opts.map(([l, t]) => `<button type="button" data-l="${l}" aria-pressed="false"><b>${l}</b><span>${t}</span></button>`).join('')
    + `<p class="why" hidden>${key.why}</p></fieldset>`;
};

const render = (m) => {
  let src = m.src.replace(/^# .*\n/, '').replace(/^(Previous: |\[Course home\]).*Next: .*\n|^Previous: .*Course home.*\n/m, '');
  let html = md.render(src, { id: m.id, used: new Set() });
  html = html.replace(/<li>\[([ x])\] /g, '<li class="task"><label><input type="checkbox"><span>')
    .replace(/(<li class="task">[\s\S]*?)<\/li>/g, '$1</span></label></li>');
  html = html.replace(/<td>(?:\d+ h ?)?(?:\d+ min)?<\/td>/g, (s) => s.replace(/(\d) /g, '$1&nbsp;'));      // keep "10 min" on one line
  if (m.num === '29') {        // question bank: tap a question to see its answer
    html = html.replace(/<p><strong>(\d+)\. ([\s\S]*?)<\/strong>\s*([\s\S]*?)<\/p>/g,
      (_, n, q, a) => `<details class="qa"><summary><b>${n}</b><span>${q}</span></summary><p>${a}</p></details>`);
  }
  if (m.num === '28') {
    html = html.split(/(?=<h2 )/).map((part) => {
      const key = answers(part);
      return part.replace(/<p><strong>(\d+)\.<\/strong> ([\s\S]*?)<\/p>\n<ul>([\s\S]*?)<\/ul>/g, (_, n, q, o) =>
        quiz(n, q, [...o.matchAll(/<li>([A-D])\. ([\s\S]*?)<\/li>/g)].map((x) => [x[1], x[2]]), key[n]));
    }).join('');
  }
  return html;
};

for (const m of mods) m.html = render(m);
const readme = render({ id: 'home', num: '', src: read(path.join(course, 'README.md')).replace(/^## Modules\n[\s\S]*?(?=^## How each)/m, '').replace(/^> \*\*Browser version[\s\S]*?\n\n/m, '') });
if (badLinks.length) throw new Error('Broken links:\n' + badLinks.join('\n'));

// ---------- draw the diagrams once, so that the page works offline ----------
const font = (p, f) => fs.readFileSync(pkg(`@fontsource-variable/${p}/files/${f}`)).toString('base64');
const inter = font('inter', 'inter-latin-wght-normal.woff2');
const grotesk = font('space-grotesk', 'space-grotesk-latin-wght-normal.woff2');
const fonts = `@font-face{font-family:Inter;font-weight:100 900;src:url(data:font/woff2;base64,${inter}) format("woff2")}
@font-face{font-family:"Space Grotesk";font-weight:300 700;src:url(data:font/woff2;base64,${grotesk}) format("woff2")}`;
const { chromium } = require('playwright');
const browser = await chromium.launch();
const page = await browser.newPage();
await page.setContent(`<style>${fonts}</style><p style="font-family:Inter">x</p>`);
await page.addScriptTag({ path: pkg('mermaid/dist/mermaid.min.js') });
const svgs = await page.evaluate(async (list) => {
  await document.fonts.load('16px Inter'); await document.fonts.ready;
  mermaid.initialize({ startOnLoad: false, theme: 'base', fontFamily: 'Inter, sans-serif', themeVariables: {
    fontSize: '15px', primaryColor: '#ffffff', primaryBorderColor: '#5b2bd9', primaryTextColor: '#0b1020', lineColor: '#3d4660',
    secondaryColor: '#e6dcff', tertiaryColor: '#f3efff', clusterBkg: '#f3efff', clusterBorder: '#b9a2f0', edgeLabelBackground: '#ffffff',
    actorBkg: '#ffffff', actorBorder: '#5b2bd9', signalColor: '#3d4660', signalTextColor: '#0b1020' } });
  const out = [];
  for (const [i, code] of list.entries()) out.push((await mermaid.render('dgm' + i, code)).svg);
  return out;
}, diagrams);
await browser.close();
const draw = (h) => h.replace(/@@DIAGRAM(\d+)@@/g, (_, i) => svgs[i].replace('<svg ', '<svg role="img" aria-label="Diagram" ')
  .replace(/max-width: ([\d.]+)px;/, (s, w) => `${s} min-width: ${Math.round(Math.min(w, Math.max(320, w * 0.8)))}px;`));

// ---------- put the page together ----------
const link = (m) => `<a href="#${m.id}" data-m="${m.id}"><b>${m.num}</b><span>${esc(m.title)}</span></a>`;
const clock = (x) => [x >= 60 && Math.floor(x / 60) + ' h', x % 60 && (x % 60) + ' min'].filter(Boolean).join(' ');
const stop = (m) => link(m).replace('</span>', `</span><small>${m.min ? clock(m.min) : m.stage === LAST ? 'Look up' : 'Second round'}</small>`)
  .replace('<a ', `<a data-min="${m.min}" data-s="${m.stage}" `);
const nav = stages.map(([name], s) => `<h2>${s < LAST ? `Stage ${s + 1}: ` : ''}${name}</h2>${mods.filter((m) => m.stage === s).map(link).join('')}`).join('');
const map = stages.map(([name], s) => `<section class="line"><h2>${name}</h2><div class="stops">${mods.filter((m) => m.stage === s).map(stop).join('')}</div></section>`).join('');
const articles = mods.map((m, i) => {
  const p = mods[i - 1]; const n = mods[i + 1];
  return `<article id="${m.id}" data-t="${esc(m.title)}" data-n="${m.num}" hidden><header><p>${m.num[0] === 'F' ? 'Foundation ' + m.num[1] : 'Module ' + m.num}, ${stages[m.stage][0]}</p><h1 tabindex="-1">${esc(m.title)}</h1></header>
<div class="body">${m.num === '29' ? '<p class="tools"><button type="button" id="openall">Show all answers</button></p>' : ''}${draw(m.html)}
<p class="finish"><button type="button" class="done" data-d="${m.id}" aria-pressed="false">Mark as finished</button></p>
<nav class="turn" aria-label="Previous and next module">${p ? `<a href="#${p.id}"><small>Previous</small>${esc(p.title)}</a>` : '<a href="#home"><small>Previous</small>Course map</a>'}${n ? `<a href="#${n.id}"><small>Next</small>${esc(n.title)}</a>` : ''}</nav></div></article>`;
}).join('\n');

const out = read(path.join(here, 'template.html'))
  .replace('/*FONTS*/', () => fonts).replace('<!--NAV-->', () => nav).replace('<!--MAP-->', () => map)
  .replace('<!--README-->', () => draw(readme)).replace('<!--ARTICLES-->', () => articles);
const ids = new Set([...out.matchAll(/ id="([^"]+)"/g)].map((x) => x[1]));
const lost = [...new Set([...out.matchAll(/ href="#([^"]+)"/g)].map((x) => x[1]))].filter((h) => !ids.has(h));
if (lost.length) throw new Error('Links to a missing section:\n' + lost.join('\n'));
fs.writeFileSync(path.join(course, 'index.html'), out);
console.log(`index.html: ${mods.length} modules, ${svgs.length} diagrams, ${(out.length / 1e6).toFixed(1)} MB`);
