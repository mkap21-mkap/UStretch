// Draws the small Lock Screen pictures in assets/lock/ from src/figures.ts, and keeps src/pictures.ts in step.
// Usage: node scripts/make-pictures.mjs [--all] [--sheet out.png]   (needs Chrome and puppeteer-core: npm i --no-save puppeteer-core)
import fs from 'node:fs';
import puppeteer from 'puppeteer-core';
import { STRETCHES } from '../src/data.ts';
import { figure } from '../src/figures.ts';
import { C, POS_COLOR, tint } from '../src/theme.ts';

const all = process.argv.includes('--all'), sheetAt = process.argv.indexOf('--sheet');
const svg = (id, w, h) => {
  const s = STRETCHES.find((x) => x.id === id), bg = POS_COLOR[s.pos];
  const ink = { near: C.ink, far: tint(bg, 0.52), prop: tint(bg, 0.3), hot: C.white, bg };
  const el = figure(id).map((x) => {
    const t = x.rot ? ` transform="rotate(${x.rot.join(' ')})"` : '';
    if (x.c) return `<circle cx="${x.c[0]}" cy="${x.c[1]}" r="${x.c[2]}" fill="${ink[x.f]}"${t}/>`;
    if (x.f) return `<path d="${x.d}" fill="${ink[x.f]}"${t}/>`;
    return `<path d="${x.d}" fill="none" stroke="${ink[x.s]}" stroke-width="${x.w}" stroke-linecap="round" stroke-linejoin="round"${t}/>`;
  }).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="-7 -2 214 156" style="background:${bg};display:block">${el}</svg>`;
};
const exe = ['/usr/bin/google-chrome', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].find((p) => fs.existsSync(p));
const b = await puppeteer.launch({ executablePath: exe, args: ['--no-sandbox'] });
const p = await b.newPage();
const todo = STRETCHES.filter((s) => all || !fs.existsSync(`assets/lock/${s.id}.png`));
for (const s of todo) {
  await p.setViewport({ width: 186, height: 156 });
  await p.setContent(`<body style="margin:0">${svg(s.id, 186, 156)}</body>`);
  await p.screenshot({ path: `assets/lock/${s.id}.png`, clip: { x: 0, y: 0, width: 186, height: 156 } });
  console.log('drew', s.id);
}
if (sheetAt > 0) {
  const ids = process.argv.slice(sheetAt + 2);
  await p.setViewport({ width: 4 * 380, height: Math.ceil(ids.length / 4) * 340 });
  await p.setContent(`<body style="margin:0;display:flex;flex-wrap:wrap;font:16px sans-serif">${ids.map((id) => `<div style="width:372px;margin:4px">${svg(id, 372, 300)}<div>${id}</div></div>`).join('')}</body>`);
  await p.screenshot({ path: process.argv[sheetAt + 1], fullPage: true });
}
fs.writeFileSync('src/pictures.ts', `// Made from src/figures.ts by scripts/make-pictures.mjs. Small pictures of each stretch for the Lock Screen.\nexport const PICTURES: Record<string, number> = {\n${STRETCHES.map((s) => `  ${s.id}: require('../assets/lock/${s.id}.png'),`).join('\n')}\n};\n`);
await b.close();
