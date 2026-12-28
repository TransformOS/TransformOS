// Makes a report TransformOS runs itself, from a data file in the shape of example.js:
//   node build.cjs data.cjs output-folder
// Writes index.html (one self-contained page), snapshot.pdf and snapshot.json, and lists any page that is too full.
// Each report gets a private portal code, used by its links. The links to the company's own page work once snapshot.json
// has been added in clients/all.html and approved. Building again into the same folder keeps the same code.
// Needs Playwright with Chromium.
const fs = require('fs'), path = require('path'), { chromium } = require('playwright');
const [data, out] = process.argv.slice(2).map(p => path.resolve(p));
const read = f => fs.readFileSync(path.join(__dirname, f), 'utf8'), image = f => 'data:image/svg+xml;base64,' + Buffer.from(read(f)).toString('base64');
const { randomInt } = require('crypto');
const d = require(data), letters = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', kept = path.join(out, 'snapshot.json');
const code = () => 'SNAP' + [0, 1, 2].map(() => '-' + Array.from({ length: 4 }, () => letters[randomInt(letters.length)]).join('')).join('');
if (!d.example) d.portal ||= fs.existsSync(kept) ? JSON.parse(fs.readFileSync(kept, 'utf8')).portal : code();
const report = require('./report.js')(d, { light: image('../assets/logo-light.svg'), dark: image('../assets/logo.svg') });
const title = `TransformOS Insight: ${d.company}`.replace(/[<&]/g, '');

fs.mkdirSync(out, { recursive: true });
fs.writeFileSync(path.join(out, 'index.html'), `<!DOCTYPE html><html lang="en-GB"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title}</title><style>${read('fonts.css')}@page{size:A4;margin:0}body{margin:0;background:#D9D6CE}@media print{body{background:none}}${read('report.css')}</style></head><body>${report}</body></html>`);
(async () => {
  const browser = await chromium.launch(), page = await browser.newPage({ viewport: { width: 1000, height: 1200 } });
  await page.goto('file://' + path.join(out, 'index.html'));
  await page.evaluate(() => document.fonts.ready);
  const spare = await page.evaluate(() => [...document.querySelectorAll('.page:not(.cover)')].map(s => Math.round((s.querySelector('footer').getBoundingClientRect().top - s.querySelector('footer').previousElementSibling.getBoundingClientRect().bottom) / 3.78)));
  const tall = await page.evaluate(() => [...document.querySelectorAll('.page')].map((s, i) => s.offsetHeight > 1124 ? i + 1 : 0).filter(Boolean));
  await page.pdf({ path: path.join(out, 'snapshot.pdf'), preferCSSPageSize: true, printBackground: true });
  if (d.portal) { fs.writeFileSync(kept, JSON.stringify(d)); console.log('Portal code:', d.portal); }
  console.log('Spare space on each page after the cover, in mm:', spare.join(', '));
  if (tall.length) console.log('Too full for one A4 page, so shorten the text on page', tall.join(', '));
  await browser.close();
})();
