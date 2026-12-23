// Turns an uploaded file into something Claude can read: PDFs and pictures go as they are,
// Word, PowerPoint, Excel and CSV files are turned into plain text.
import { unzipSync, strFromU8 } from 'fflate';

const MAX_TEXT = 120000;              // characters kept from one document
const MAX_UNZIPPED = 40 * 1024 * 1024; // stops a small file that unpacks into a huge one

const plain = s => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&#(\d+);/g, (m, n) => String.fromCodePoint(+n)).replace(/&amp;/g, '&');
const runs = (xml, tag) => [...xml.matchAll(new RegExp(`<${tag}(?:\\s[^>]*)?>([^<]*)</${tag}>`, 'g'))].map(m => plain(m[1])).join('');

function unzip(bytes, wanted) {
  let total = 0;
  const files = unzipSync(bytes, { filter: f => {
    if (!wanted.test(f.name)) return false;
    total += f.originalSize;
    if (total > MAX_UNZIPPED) throw new Error('too large when unpacked');
    return true;
  } });
  const number = n => +(n.match(/(\d+)\.xml$/) || [0, 0])[1];
  return Object.keys(files).sort((a, b) => number(a) - number(b)).map(name => ({ name, xml: strFromU8(files[name]) }));
}

const word = bytes => unzip(bytes, /^word\/document\.xml$/)
  .flatMap(f => f.xml.split('</w:p>').map(p => runs(p, 'w:t'))).filter(Boolean).join('\n');

const slides = bytes => unzip(bytes, /^ppt\/slides\/slide\d+\.xml$/)
  .map((f, i) => `Slide ${i + 1}\n` + f.xml.split('</a:p>').map(p => runs(p, 'a:t')).filter(Boolean).join('\n')).join('\n\n');

function sheets(bytes) {
  const files = unzip(bytes, /^xl\/(sharedStrings|workbook|worksheets\/sheet\d+)\.xml$/);
  const xml = end => files.find(f => f.name.endsWith(end))?.xml || '';
  const shared = xml('sharedStrings.xml').split('</si>').map(s => runs(s, 't'));
  const names = [...xml('workbook.xml').matchAll(/<sheet [^>]*?name="([^"]*)"/g)].map(m => plain(m[1]));
  const column = ref => [...ref.replace(/\d/g, '')].reduce((n, c) => n * 26 + c.charCodeAt(0) - 64, 0) - 1;
  return files.filter(f => f.name.includes('/worksheets/')).map((f, i) => {
    const rows = f.xml.split('</row>').map(r => {
      const out = [];
      for (const [, attrs, body] of r.matchAll(/<c ([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
        if (!body) continue;
        const ref = (attrs.match(/r="([A-Z]+\d+)"/) || [])[1], value = plain((body.match(/<v[^>]*>([^<]*)<\/v>/) || [])[1] || '');
        const at = ref ? column(ref) : out.length;
        if (at > 200) continue;
        out[at] = /t="s"/.test(attrs) ? shared[+value] : /t="inlineStr"/.test(attrs) ? runs(body, 't') : value;
      }
      return Array.from(out, v => v ?? '').join('\t').trimEnd();
    }).filter(Boolean);
    return `Sheet: ${names[i] || i + 1}\n${rows.join('\n')}`;
  }).join('\n\n');
}

const READERS = { docx: word, pptx: slides, xlsx: sheets, csv: b => strFromU8(b), txt: b => strFromU8(b) };
const PICTURES = { png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg' };
export const ALLOWED = ['pdf', ...Object.keys(READERS), ...Object.keys(PICTURES)];
export const extension = name => (String(name).toLowerCase().match(/\.([a-z]+)$/) || [])[1];

export function toContent(name, kind, bytes) {
  const type = extension(name), title = `${kind}: ${name}`;
  const base64 = () => Buffer.from(bytes).toString('base64');
  if (type === 'pdf') return [{ type: 'document', title, source: { type: 'base64', media_type: 'application/pdf', data: base64() } }];
  if (PICTURES[type]) return [{ type: 'text', text: `Picture. ${title}` }, { type: 'image', source: { type: 'base64', media_type: PICTURES[type], data: base64() } }];
  const content = READERS[type](bytes).trim();
  if (!content) throw new Error('no text found');
  const cut = content.length > MAX_TEXT;
  return [{ type: 'document', title, source: { type: 'text', media_type: 'text/plain', data: content.slice(0, MAX_TEXT) + (cut ? '\n[The rest of this document was left out because of its length.]' : '') } }];
}
